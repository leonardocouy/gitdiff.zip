import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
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
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0)
}
for (const width of [320, 390, 768, 820, 1024, 1440]) {
  test('form and preview fit at ' + width + ' CSS pixels', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
    await enterProfile(page)
    await page.evaluate(() => document.fonts.ready)
    await fits(page)
    await page.getByRole('button', { name: 'Import my calendar' }).click()
    await page.getByText('How to export your calendar').click()
    await fits(page)
    await page.getByLabel('Calendar file').setInputFiles(ownerFile)
    await page.getByRole('button', { name: 'Make my video' }).click()
    await expect(page.getByRole('slider')).toBeVisible()
    await fits(page)
    await expect(page.getByRole('button', { name: 'Save MP4' })).toBeInViewport({ ratio: 0.9 })
  })
}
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
  await page.getByRole('button', { name: 'Import my calendar' }).press('Enter')
  await expect(page.getByLabel('Calendar file')).toBeFocused()
  await page.getByText('How to export your calendar').click()
  await accessible(page)
  await page.getByRole('button', { name: 'Use my username' }).click()
  await expect(page.getByLabel('GitHub username')).toBeFocused()
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Save MP4' })).toBeVisible()
  await accessible(page)
})
test('a doubled text size keeps controls readable', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 760 })
  await openReview(page)
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  await expect(page.getByText('Video transcript')).toBeVisible()
  await fits(page)
  await page.getByRole('button', { name: 'Change year' }).click()
  await fits(page)
})
