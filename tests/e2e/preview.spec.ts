import { expect, test, type Page } from '@playwright/test'
import { fixture } from '../fixtures/calendar'
import { profile } from '../fixtures/profile'

async function holdRequest(page: Page, pattern: string) {
  const pending = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.route(pattern, async (route) => {
    pending.resolve()
    await release.promise
    await route.continue()
  })
  return { started: pending.promise, release: release.resolve }
}

for (const [asset, pattern] of [
  ['font', '**/fraunces-*.woff2'],
  ['renderer', '**/render.*.js'],
] as const) {
  test('delayed ' + asset + ' preserves the first scene and music', async ({ page }) => {
    const gate = await holdRequest(page, pattern)
    await page.goto('/example#bloom')
    await page.getByRole('button', { name: 'Play with music' }).click()
    await gate.started
    const audio = page.locator('audio')
    const held = await audio.evaluate(
      (node: HTMLAudioElement) => node.paused && node.currentTime === 0,
    )
    gate.release()
    expect(held).toBe(true)
    await expect
      .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
      .toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  })
}

test('cancel unlocks the editor while the first encoder download is pending', async ({ page }) => {
  const gate = await holdRequest(page, '**/mp4.*.js')
  await page.goto('/example')
  const save = page.getByRole('button', { name: 'Save MP4' })
  await save.click()
  await gate.started
  await page.getByRole('button', { name: /Cancel/ }).click()
  try {
    await expect(save).toBeVisible({ timeout: 1500 })
    await expect(page.getByRole('status')).toHaveText('Export cancelled.')
    await page.getByRole('radio', { name: 'Vinyl' }).check()
  } finally {
    gate.release()
  }
  await expect(page.getByLabel('Soundtrack')).toHaveValue('vinyl')
  await expect(save).toBeEnabled()
})

test('keyboard skip keeps the chosen mix through a lookup', async ({ page }) => {
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.goto('/#bloom/rally')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await skip.focus()
  await skip.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.getByLabel('GitHub username').fill('octocat')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByRole('button', { name: 'Make my video' }).click()
  await expect(page.getByRole('radio', { name: 'Bloom' })).toBeChecked()
  await expect(page.getByLabel('Soundtrack')).toHaveValue('rally')
})

async function finalFrame(
  page: Page,
  style: string,
  year: number,
  length: number,
  active: number[],
) {
  const days = fixture(
    year,
    Array.from({ length }, (_, i) => (active.includes(i) ? 1 : 0)),
  )
  await page.route('**/api/calendar', (route) =>
    route.fulfill({ json: { days, total: active.length } }),
  )
  await page.goto('/#' + style)
  await page.getByLabel('GitHub username').fill('octocat')
  await page.getByLabel('Year', { exact: true }).selectOption(String(year))
  await page.getByRole('button', { name: 'Make my video' }).click()
  await page.getByRole('slider').press('End')
  return page.locator('canvas')
}

test('the final Skyline shows a lone contribution on December 18', async ({ page }) => {
  const canvas = await finalFrame(page, 'skyline', 2025, 365, [351])
  const hasActiveBlock = await canvas.evaluate((node: HTMLCanvasElement) => {
    const data = node.getContext('2d')!.getImageData(0, 960, node.width, node.height - 960).data
    for (let i = 0; i < data.length; i += 4) {
      const green = data[i + 1]!
      if (green > 65 && green > data[i]! * 2 && green > data[i + 2]! * 1.5) return true
    }
    return false
  })
  expect(hasActiveBlock).toBe(true)
})

test('Rally lights separate rev bars across Saturday and Sunday in a 54-week year', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2028-12-31T12:00:00Z'))
  const canvas = await finalFrame(page, 'rally', 2028, 366, [0, 1])
  const lit = await canvas.evaluate((node: HTMLCanvasElement) => {
    const data = node.getContext('2d')!.getImageData(112, 1755, 835, 1).data
    let bars = 0
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 2]! > 210 && (i === 0 || data[i - 2]! <= 210)) bars++
    return bars
  })
  expect(lit).toBe(2)
})
