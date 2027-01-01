import { test } from '../fixtures/director'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { enterProfile, openReview, profile, ownerFile } from '../fixtures/profile'

async function accessible(page: Page) {
  const result = await new AxeBuilder({ page }).analyze()
  const errors = result.violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map((n) => [n.target, n.failureSummary]),
  }))
  expect(errors).toEqual([])
}
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
}
for (const width of [320, 390, 768, 820, 1024, 1440]) {
  test('form and preview fit at ' + width + ' CSS pixels', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
    await enterProfile(page)
    await page.evaluate(() => document.fonts.ready)
    await fits(page)
    await page.getByRole('button', { name: 'GitHub CLI', exact: true }).click()
    await page.locator('#focus summary').click()
    await fits(page)
    await page.locator('#focus summary').click()
    await page.getByText('File and scan options').click()
    await fits(page)
    await page.getByLabel('Calendar file').setInputFiles(ownerFile)
    await page.getByRole('button', { name: 'Create my video' }).click()
    await expect(page.getByRole('slider')).toBeVisible()
    await fits(page)
    await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeInViewport({
      ratio: 0.9,
    })
  })
}
test('the video fits a tall, narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/example')
  await page.evaluate(() => document.fonts.ready)
  await fits(page)
})

test('the final scene count and playback controls fit with doubled text', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 560 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/example')
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  await page.getByRole('button', { name: 'Scene 12 Skyline' }).click()
  await expect(page.getByText('Scene 12 of 12. Skyline.')).toBeAttached()
  const controls = page.locator('.controls')
  expect(await controls.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await accessible(page)
})

test('the creator fits with a reserved scrollbar gutter', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.goto('/')
  await page.addStyleTag({ content: 'html { scrollbar-gutter: stable; overflow-y: scroll }' })
  await page.locator('#focus summary').click()
  await page.getByText('File and scan options').click()
  await page.evaluate(() => document.fonts.ready)
  await fits(page)
})

test('keyboard and screen reader flow through errors, local import and review', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await enterProfile(page)
  await accessible(page)
  await page.route(
    '**/api/calendar',
    (route) => route.fulfill({ status: 404, json: { error: 'missing' } }),
    { times: 1 },
  )
  await page.getByLabel('GitHub username').press('Enter')
  await expect(page.getByRole('alert')).toContainText('find')
  await accessible(page)
  await page.getByRole('button', { name: 'GitHub CLI', exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Choose file' })).toBeVisible()
  await page.locator('#focus summary').press('Enter')
  await page.getByRole('checkbox', { name: 'Fixes' }).press('Space')
  await accessible(page)
  await page.getByRole('checkbox', { name: 'Fixes' }).press('Space')
  await page.getByText('File and scan options').click()
  await accessible(page)
  await page.getByRole('button', { name: 'Use my username' }).click()
  await expect(page.getByLabel('GitHub username')).toBeFocused()
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeVisible()
  await accessible(page)
})
test('the repository link fits beside navigation and enlarged guide text stays readable', async ({
  browserName,
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/how-it-works')
  await page.evaluate(() => document.fonts.ready)
  const logo = page.getByRole('link', { name: 'gitdiff.zip', exact: true })
  const repo = page.getByRole('link', { name: /Open source on GitHub/ })
  await expect(repo).toBeInViewport({ ratio: 1 })
  expect((await repo.boundingBox())!.y).toBeCloseTo((await logo.boundingBox())!.y, 0)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  await fits(page)
  const footer = page.getByRole('contentinfo')
  await footer.getByRole('link', { name: 'Report an issue' }).focus()
  const macWebKit = browserName === 'webkit' && process.platform === 'darwin'
  await page.keyboard.press(macWebKit ? 'Alt+Tab' : 'Tab')
  const contribute = footer.getByRole('link', { name: 'Contribute' })
  await expect(contribute).toBeFocused()
  await expect(contribute).toBeInViewport({ ratio: 1 })
})

test('a doubled text size keeps controls readable', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 760 })
  await openReview(page)
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  await expect(page.getByText('Video transcript')).toBeVisible()
  await fits(page)
  await page.getByRole('button', { name: 'Change year' }).click()
  await page.getByRole('button', { name: 'GitHub CLI', exact: true }).click()
  await page.locator('#focus summary').click()
  await fits(page)
})

test('the comparison keeps both years visible with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/example')
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  await page.getByText('Check the numbers').click()
  const table = page.getByRole('table')
  await expect(table.getByRole('rowheader', { name: 'Contributions' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await fits(page)
  const years = table.getByRole('columnheader', { name: /^\d{4}$/ })
  await expect(years).toHaveCount(2)
  await years.first().scrollIntoViewIfNeeded()
  await expect(years.last()).toBeInViewport({ ratio: 1 })
})

test('the desktop player stays visible while reading the expanded transcript and evidence', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/example')
  const movie = page.getByRole('group', { name: 'Video player' })
  await expect(page.locator('#transcript')).toBeVisible()
  await expect(movie).toBeInViewport({ ratio: 0.95 })
  await page.getByText('Check the numbers').click()
  await page.keyboard.press('End')
  await expect(movie).toBeInViewport({ ratio: 0.95 })
})

test('the share dialog fits a short viewport and returns keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 480 })
  await openReview(page)
  const share = page.getByRole('button', { name: 'Share video', exact: true })
  await share.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Share video' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await dialog.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished))
  })
  await accessible(page)
  const publish = dialog.getByRole('button', { name: 'Publish link' })
  await publish.focus()
  await expect(publish).toBeInViewport({ ratio: 1 })
  await page.setViewportSize({ width: 320, height: 560 })
  await page.evaluate(() => document.fonts.ready)
  await fits(page)
  const address = dialog.locator('.link-input')
  const prefix = address.locator('span').first()
  await prefix.evaluate((el) => {
    el.textContent = 'github-wrapped-preview.example.workers.dev/'
  })
  const input = dialog.getByLabel('Username for the link')
  await input.fill('demo-hacker')
  const fieldHeight = await input.evaluate((el) => el.clientHeight)
  for (const label of await address.locator('span').all()) {
    expect(await label.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(fieldHeight)
  }
  expect(await input.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(100)
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await page.keyboard.press('Escape')
  await expect(share).toBeFocused()
})
