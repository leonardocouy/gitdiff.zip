import { test } from '../fixtures/director'
import { expect, type Page } from '@playwright/test'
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
  ['font', '**/ibmplexmono.*.woff2'],
  ['renderer', '**/render.*.js'],
] as const) {
  test('delayed ' + asset + ' preserves the first scene and music', async ({ page }) => {
    const gate = await holdRequest(page, pattern)
    await page.goto('/example', { waitUntil: 'domcontentloaded' })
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
  const save = page.getByRole('button', { name: 'Export full MP4' })
  await save.click()
  await gate.started
  await page.getByRole('button', { name: /Cancel/ }).click()
  try {
    await expect(save).toBeVisible({ timeout: 1500 })
    await expect(page.getByRole('status', { name: 'Video status' })).toHaveText('Export cancelled.')
  } finally {
    gate.release()
  }
  await expect(save).toBeEnabled()
})

test('keyboard skip focuses the main form and URL fragments cannot change the score', async ({
  page,
}) => {
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.goto('/#radar/skyline')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await skip.focus()
  await skip.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.getByRole('button', { name: 'Use my username' }).click()
  await page.getByLabel('GitHub username').fill('octocat')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.locator('#score')).toHaveText('Full Tilt · Drum & bass')
})

async function finalFrame(page: Page, year: number, length: number, active: number[]) {
  const days = fixture(
    year,
    Array.from({ length }, (_, i) => (active.includes(i) ? 1 : 0)),
  )
  await page.route('**/api/calendar', (route) =>
    route.fulfill({ json: { days, total: active.length } }),
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Use my username' }).click()
  await page.getByLabel('GitHub username').fill('octocat')
  await page.getByLabel('Year', { exact: true }).selectOption(String(year))
  await page.getByRole('button', { name: 'Create my video' }).click()
  await page.getByRole('slider').evaluate((slider: HTMLInputElement) => {
    slider.value = String(Number(slider.max) - 2)
    slider.dispatchEvent(new Event('input'))
  })
  return page.locator('#film')
}

test('the final Skyline shows a lone contribution on December 18', async ({ page }) => {
  const canvas = await finalFrame(page, 2025, 365, [351])
  const activePixels = await canvas.evaluate((node: HTMLCanvasElement) => {
    const data = node.getContext('2d')!.getImageData(0, 960, node.width, node.height - 960).data
    let lit = 0
    for (let i = 0; i < data.length; i += 4) {
      const green = data[i + 1]!
      if (green > 65 && green > data[i]! * 2 && green > data[i + 2]! * 1.5) lit++
    }
    return lit
  })
  expect(activePixels).toBeGreaterThan(1500)
})

test('a 54-week calendar keeps both dates and a weekend story requires full pairs', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2028-12-31T12:00:00Z'))
  await finalFrame(page, 2028, 366, [0, 1])
  await expect(page.locator('#transcript')).toContainText('2 days active on GitHub')
  await expect(page.locator('#transcript')).not.toContainText('weekend')
  await expect(page.getByRole('img', { name: 'GitHub recap video' })).toHaveAccessibleDescription(
    /2 days in a row. Jan 1 – Jan 2/,
  )
})

test('a scene chosen while the score loads starts on its own beat', async ({ page }) => {
  const gate = await holdRequest(page, '**/music/rally.m4a')
  await page.goto('/example')
  await page.getByRole('button', { name: 'Play with music' }).click()
  await gate.started
  try {
    const next = page.getByRole('button', { name: 'Next scene', exact: true })
    await next.click()
    await next.click()
    await expect(page.locator('#scene-label')).toHaveText('Streak')
  } finally {
    gate.release()
  }
  const time = () => page.locator('audio').evaluate((node: HTMLAudioElement) => node.currentTime)
  await expect.poll(time).toBeGreaterThan(9.65)
  expect(await time()).toBeLessThan(11.2)
  await expect(page.locator('#scene-label')).toHaveText('Streak')
})
