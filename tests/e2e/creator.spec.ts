import { expect, test } from '@playwright/test'
import { enterProfile, fileOf, openReview, ownerFile, profile } from '../fixtures/profile'

test('reviews the selected dates, preserves inputs and restores focus', async ({ page }) => {
  await openReview(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2025 video')
  await expect(page.getByText('Public profile', { exact: true })).toBeVisible()
  await expect(page.getByText(/Jan 1 – Dec 31, 2025/)).toBeVisible()
  await page.getByText('Video transcript').click()
  await expect(page.getByText(/294 days out of 365/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save MP4' })).toBeEnabled()
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(page.getByLabel('Year', { exact: true })).toBeFocused()
  await expect(page.getByLabel('GitHub username')).toHaveValue('octocat')
  await expect(page.getByRole('button', { name: 'Save MP4' })).toHaveCount(0)
  expect(new URL(page.url()).search).toBe('')
})
test('keeps the calendar local, validates it, then asks for review', async ({ page }) => {
  const posts: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') posts.push(request.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Import my calendar' }).click()
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const file = page.getByLabel('Calendar file')
  await file.setInputFiles(fileOf({}))
  await expect(page.getByRole('alert')).toContainText('GitHub calendar')
  await file.setInputFiles(ownerFile)
  await expect(page.getByText(/Jan 1 – Dec 31, 2025/)).toBeVisible()
  await page.getByRole('button', { name: 'Make my video' }).click()
  await expect(page.getByText('Local file', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save MP4' })).toBeEnabled()
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(file).toHaveValue('')
  expect(posts).toEqual([])
})
test('discards stale responses after the visitor edits a lookup', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/calendar', async (route) => {
    await wait
    await route.fulfill({ json: profile })
  })
  await enterProfile(page)
  const pending = page.waitForRequest('**/api/calendar')
  await page.getByRole('button', { name: 'Make my video' }).click()
  await pending
  await page.getByLabel('GitHub username').fill('new-user')
  release()
  await expect(page.getByRole('button', { name: 'Make my video' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Save MP4' })).toHaveCount(0)
})
test('uses an actionable error for each failure, then allows a retry', async ({ page }) => {
  await enterProfile(page)
  const submit = page.getByRole('button', { name: 'Make my video' })
  for (const [status, pattern] of [
    [400, /username/],
    [404, /find/],
    [429, /wait/i],
    [504, /time/i],
    [502, /GitHub/],
  ] as const) {
    await page.route(
      '**/api/calendar',
      (route) => route.fulfill({ status, json: { error: 'failed' } }),
      { times: 1 },
    )
    await submit.click()
    await expect(page.getByRole('alert')).toContainText(pattern)
  }
  const empty = {
    ...profile,
    total: 0,
    days: profile.days.map((day) => ({ ...day, count: 0, level: 0 })),
  }
  await page.route('**/api/calendar', (route) => route.fulfill({ json: empty }), { times: 1 })
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('No activity visible')
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }), { times: 1 })
  await submit.click()
  await expect(page.getByRole('button', { name: 'Save MP4' })).toBeVisible()
})
test('respects reduced motion and permits keyboard playback and seeking', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openReview(page)
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeVisible()
  await play.focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await page.keyboard.press('Space')
  await page.getByRole('slider').press('End')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '15 of 15 seconds')
})
test('a missing encoder keeps the transcript and preview intact', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'VideoEncoder', { value: undefined })
  })
  await openReview(page)
  await page.getByRole('button', { name: 'Save MP4' }).click()
  await expect(page.getByText(/cannot save H.264/)).toBeVisible()
  await expect(page.getByText('Video transcript')).toBeVisible()
  await expect(page.getByRole('slider')).toBeVisible()
})

test('a retired editor chunk leaves the form intact with reload instructions', async ({ page }) => {
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.route('**/review.*.js', (route) => route.fulfill({ status: 404 }))
  await enterProfile(page)
  await page.getByRole('button', { name: 'Make my video' }).click()
  await expect(page.getByRole('alert')).toContainText(/reload the page/i)
  await expect(page.getByLabel('GitHub username')).toHaveValue('octocat')
  await expect(page.getByLabel('Year', { exact: true })).toHaveValue('2025')
})
test('explains the wait supplied by the server for a limited lookup', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T11:00:00Z'))
  await enterProfile(page)
  for (const [retry, wait] of [
    ['300', '5 minutes'],
    ['Thu, 17 Dec 2026 11:00:17 GMT', '17 seconds'],
  ] as const) {
    await page.route(
      '**/api/calendar',
      (route) =>
        route.fulfill({
          status: 429,
          headers: { 'Retry-After': retry },
          json: { error: 'limited' },
        }),
      { times: 1 },
    )
    await page.getByRole('button', { name: 'Make my video' }).click()
    await expect(page.getByRole('alert')).toContainText(wait)
  }
})
