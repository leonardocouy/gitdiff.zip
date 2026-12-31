import { expect, type Page } from '@playwright/test'
import { test, mockDirector } from '../fixtures/director'
import { ownerFile, fileOf, enterProfile, profile } from '../fixtures/profile'
import { syntheticPeriod, syntheticPrevious } from '../fixtures/evidence'

async function importFile(page: Page, file = ownerFile) {
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByLabel('Calendar file').setInputFiles(file)
  await expect(page.locator('#file-info')).toContainText('Local file')
}
test('an enriched import shares only numerical comparisons once and plays an automatic cut', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST') requests.push(req.postData()!)
  })
  await mockDirector(page, {
    favorite: 'languages',
    surprise: 'repair',
    tone: 'dry',
    song: 'radar',
  })
  const data = JSON.parse(ownerFile.buffer.toString())
  data.insights = { version: 1, current: syntheticPeriod, previous: syntheticPrevious }
  await importFile(page, fileOf(data))
  await expect(page.getByRole('link', { name: 'What OpenRouter sees' })).toHaveAttribute(
    'href',
    '/privacy#ai',
  )
  expect(requests).toHaveLength(0)
  const sent = page.waitForRequest('**/api/direct')
  await page.getByRole('button', { name: 'Create my video' }).click()
  const request = await sent
  expect(request.headers().referer).toBeUndefined()
  expect(request.headers().cookie).toBeUndefined()
  expect(request.postDataJSON()).toEqual({
    total: 7947,
    active: 294,
    days: 365,
    favorites: {
      month: { count: 31, of: 31 },
      weekendActivity: { count: 42, of: 52 },
      languages: { count: 51, of: 100 },
    },
    surprises: {
      streak: { count: 67, of: 365 },
      weekend: { count: 22, of: 52 },
      breakout: { count: 48, of: 100, before: 4, priorOf: 100 },
      guest: { count: 5, of: 100, before: 0, priorOf: 100 },
      repair: { count: 12, of: 100, peak: 7 },
    },
  })
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeEnabled()
  await expect(page.locator('#review select,#review input[type=radio]')).toHaveCount(0)
  await expect(page.locator('#transcript')).toContainText(
    /294 days.*TypeScript.*12 of 100 merged changes.*7 on Thursdays.*7,947.*My toolbox/,
  )
  await expect(page.locator('#score')).toHaveText('Sweep · Electro')
  const song = page.waitForRequest('**/music/radar.m4a')
  await page.getByRole('slider').press('End')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await song
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByText('Check the numbers').click()
  await expect(page.locator('#evidence')).toContainText('7 landed on Thursdays')
  expect(new URL(page.url()).hash).toBe('')
  expect(requests).toHaveLength(1)
})
test('username lookup sends no identity or calendar to the director', async ({ page }) => {
  await page.route('**/api/calendar', (r) => r.fulfill({ json: profile }))
  await mockDirector(page, {
    favorite: 'month',
    surprise: 'weekend',
    song: 'weekend',
    tone: 'playful',
  })
  await enterProfile(page)
  const sent = page.waitForRequest('**/api/direct')
  await page.getByRole('button', { name: 'Create my video' }).click()
  const data = (await sent).postData()!
  expect(data).not.toMatch(/octocat|2025|date|username|level|weeks|TypeScript/)
  expect(JSON.parse(data).surprises.weekend).toEqual({ count: 22, of: 52 })
  await expect(page.locator('#transcript')).toContainText('How about next year?')
  await expect(page.locator('#score')).toContainText('Call Back')
  await page.getByText('Check the numbers').click()
  await expect(page.locator('#evidence')).toContainText('complete weekends')
  await expect(page.locator('#evidence')).not.toContainText('TypeScript')
})
test('the visitor can retry after an outage or unsupported choice without another paste', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByLabel('Paste command output').fill(ownerFile.buffer.toString())
  const make = page.getByRole('button', { name: 'Create my video' })
  for (const [status, pattern] of [
    [502, /AI couldn’t choose your highlights.*Try again with the same data/],
    [503, /AI is unavailable.*Try again later/],
    [429, /1 minute/],
    [200, /Try again with the same data/],
  ] as const) {
    await page.route(
      '**/api/direct',
      (r) =>
        r.fulfill({
          status,
          headers: { 'Retry-After': '60' },
          json: {
            title: 'Weekend Regular',
            favorite: 'languages',
            surprise: 'repair',
            song: 'radar',
            tone: 'dry',
          },
        }),
      { times: 1 },
    )
    await make.click()
    await expect(page.getByRole('alert')).toContainText(pattern)
    await expect(make).toBeEnabled()
    await expect(page.locator('#file-info')).toContainText('GitHub CLI')
    await expect(page.locator('#review')).toBeHidden()
  }
  await make.click()
  await expect(page.locator('#review')).toBeVisible()
  await expect(page.locator('#transcript')).not.toContainText('repair')
})
test('replacing the year cancels a pending decision and clears the import', async ({ page }) => {
  const hold = Promise.withResolvers<void>()
  await page.route('**/api/direct', async (r) => {
    await hold.promise
    await r.fulfill({
      json: {
        title: 'Weekend Regular',
        favorite: 'month',
        surprise: 'weekend',
        song: 'weekend',
        tone: 'warm',
      },
    })
  })
  await importFile(page)
  const sent = page.waitForRequest('**/api/direct')
  await page.locator('#create').click()
  await sent
  await expect(page.getByRole('button', { name: 'Choosing highlights…' })).toBeDisabled()
  await expect(page.getByText('AI is choosing highlights and music…')).toBeAttached()
  await page.getByLabel('Year', { exact: true }).selectOption('2024')
  hold.resolve()
  await expect(page.locator('#create')).toBeDisabled()
  await expect(page.locator('#file-info')).toBeEmpty()
  await expect(page.locator('#review')).toBeHidden()
})
test('example playback and making a fresh video do not trigger paid inference', async ({
  page,
}) => {
  const posts: string[] = []
  page.on('request', (req) => {
    if (req.url().endsWith('/api/direct')) posts.push(req.url())
  })
  await page.goto('/example')
  await expect(page.locator('#transcript')).toContainText(
    /Which language took off.*294 days.*TypeScript.*12×.*4 in 2024 → 48 in 2025.*7,947/,
  )
  await page.getByRole('slider').press('End')
  await page.locator('#film[aria-busy=false]').waitFor()
  await page.getByRole('link', { name: 'Create my video' }).click()
  await expect(page.locator('#quick')).toHaveValue(/^gh api graphql/)
  expect(posts).toEqual([])
})
