import { expect, type Page } from '@playwright/test'
import { test } from '../fixtures/director'
import { fileOf, ownerFile, profile } from '../fixtures/profile'
import { syntheticPeriod, syntheticPrevious } from '../fixtures/evidence'

const complete = fileOf({
  ...JSON.parse(ownerFile.buffer.toString()),
  insights: { version: 1, current: syntheticPeriod, previous: syntheticPrevious },
  work: { opened: 122, issues: 31, reviewed: 36, reviews: 41 },
  prior: {
    start: '2024-01-01',
    end: '2024-12-31',
    total: 1806,
    active: 139,
    work: { opened: 98, issues: 17, reviewed: 27, reviews: 29 },
  },
})
function limited(reviewed: number) {
  return fileOf({
    totalContributions: profile.total,
    days: profile.days.map((d) => [d.date, d.count, ['NO', 'FI', 'SE', 'TH', 'FO'][d.level]]),
    scope: { reviews: { reviewed, before: null } },
  })
}

async function creator(page: Page) {
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.locator('#focus summary').click()
  return {
    toggle: (name: string) => page.getByRole('checkbox', { name, exact: true }),
    create: page.getByRole('button', { name: 'Create my video' }),
    command: page.getByLabel('GitHub CLI command'),
    paste: page.getByLabel('Paste command output'),
  }
}

test('the default includes all topics and a keyboard user can choose several before copying', async ({
  page,
}) => {
  const { toggle, create, command, paste } = await creator(page)
  await expect(toggle('Select all')).toBeChecked()
  const full = await command.inputValue()
  expect(full).toMatch(/primaryLanguage/)
  expect(full).toContain('reviewed-by:')
  expect(full).toContain('title')
  await toggle('Select all').press('Space')
  await expect(command).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Copy command' })).toBeDisabled()
  await paste.fill(complete.buffer.toString())
  await expect(create).toBeDisabled()
  await toggle('Code reviews').press('Space')
  await toggle('Languages').press('Space')
  await expect(toggle('Select all')).toBeChecked({ indeterminate: true })
  await expect(page.locator('#focus-name')).toHaveText('2 of 6')
  const subset = await command.inputValue()
  expect(subset).toContain('primaryLanguage')
  expect(subset).toContain('reviewed-by:')
  expect(subset).not.toMatch(/title|mergedAt|is:issue|2024-/)
  await page.getByText('Save as JSON').click()
  const fileHeading = page.getByRole('heading', { name: 'Save the output as JSON' })
  await expect(fileHeading).toBeHidden()
  await expect(page.getByRole('region', { name: 'File command' })).toContainText(subset)
  await expect(page.getByRole('link', { name: 'download gitdiff.mjs' })).toHaveCount(0)
  await toggle('Select all').press('Space')
  await expect(command).toHaveValue(full)
  await expect(fileHeading).toBeVisible()
  await expect(page.getByRole('link', { name: 'download gitdiff.mjs' })).toBeVisible()
  await page.getByLabel('Year', { exact: true }).selectOption('2008')
  await expect(toggle('Year over year')).toHaveCount(0)
  expect(await command.inputValue()).not.toContain('2007-')
  await expect(paste).toHaveValue('')
})

test('a full import makes a different second film without another paste, lookup or tracking', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const posted: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') posted.push(new URL(r.url()).pathname)
  })
  const { toggle, create, paste } = await creator(page)
  await paste.fill(complete.buffer.toString())
  const first = page.waitForRequest('**/api/direct')
  await create.click()
  expect((await first).postDataJSON().surprises).toMatchObject({
    repair: { count: 12 },
    comparison: { before: 1806 },
    review: { count: 41 },
    pulls: { opened: 122, issues: 31, merged: 100 },
  })
  await expect(page.locator('#transcript')).toContainText('TypeScript')
  await page.locator('#cards summary').click()
  await expect(page.getByRole('link', { name: 'Download ZIP' })).toBeVisible()
  await page.getByRole('button', { name: 'Change topics' }).click()
  await expect(page.locator('#focus summary')).toBeFocused()
  await expect(page.locator('#pack')).not.toHaveAttribute('href', /blob:/)
  await expect(page.locator('#previews canvas')).toHaveCount(0)
  await toggle('Select all').uncheck()
  await toggle('Fixes').check()
  await toggle('Code reviews').check()
  await expect(page.locator('#focus-hint')).toContainText('reuse')
  await expect(paste).toHaveValue('')
  const second = page.waitForRequest('**/api/direct')
  await create.click()
  const brief = (await second).postDataJSON()
  expect(brief.surprises).toEqual({
    repair: { count: 12, of: 100, peak: 7 },
    review: { count: 41 },
  })
  await expect(page.locator('#transcript')).toContainText('41 code reviews')
  await expect(page.locator('#transcript')).toContainText('marked as fixes')
  await expect(page.locator('#transcript')).not.toContainText(
    /TypeScript|streak|weekends|2024|Changes proposed/,
  )
  await expect(page.locator('#score')).toContainText('Full Tilt')
  expect(posted).toEqual(['/api/direct', '/api/direct'])
})

test('a focused upload names its topics and blocks an expanded request until the data matches', async ({
  page,
}) => {
  const { toggle, create } = await creator(page)
  const file = page.getByLabel('Calendar file')
  await file.setInputFiles(limited(22))
  await expect(page.locator('#focus-name')).toHaveText('Code reviews')
  await expect(toggle('Daily rhythm')).not.toBeChecked()
  await toggle('Languages').check()
  await expect(create).toBeDisabled()
  await expect(page.locator('#focus-hint')).toContainText(
    'Run the updated command to add Languages.',
  )
  await file.setInputFiles(complete)
  await expect(create).toBeEnabled()
  const sent = page.waitForRequest('**/api/direct')
  await create.click()
  const data = (await sent).postDataJSON()
  expect(Object.keys(data.surprises).sort()).toEqual(['leader', 'review'])
  await expect(page.locator('#transcript')).toContainText('TypeScript')
  await expect(page.locator('#transcript')).toContainText('41 code reviews')
  await expect(page.locator('#transcript')).not.toContainText(
    /hotfix|2024|busiest|Changes proposed/,
  )
})

test('no review activity gives a local explanation and a calendar-only retry', async ({ page }) => {
  const { toggle, create, paste } = await creator(page)
  const posted: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') posted.push(r.postData()!)
  })
  await paste.fill(limited(0).buffer.toString())
  await create.click()
  await expect(page.getByRole('alert')).toContainText('no review activity')
  expect(posted).toHaveLength(0)
  await toggle('Code reviews').uncheck()
  await toggle('Daily rhythm').check()
  await create.click()
  await expect(page.locator('#transcript')).toContainText('days in a row')
  expect(posted).toHaveLength(1)
  expect(posted[0]).not.toMatch(/reviews|2025|TypeScript|date|username|fixes/)
})

test('a saved command with fewer topics cannot silently override an explicit selection', async ({
  page,
}) => {
  const { toggle, create, paste } = await creator(page)
  await toggle('Languages').uncheck()
  await toggle('Languages').check()
  await paste.fill(limited(13).buffer.toString())
  await page.locator('#focus summary').click()
  await create.click()
  await expect(page.locator('#focus-hint')).toHaveText(/updated command.*Languages.*Fixes/)
  await expect(toggle('Languages')).toBeChecked()
  await expect(create).toBeDisabled()
})

test('a complete replacement clears inferred topics but preserves deliberate choices', async ({
  page,
}) => {
  const { toggle } = await creator(page)
  const file = page.getByLabel('Calendar file')
  await file.setInputFiles(limited(8))
  await expect(page.locator('#focus-name')).toHaveText('Code reviews')
  await file.setInputFiles(complete)
  await expect(toggle('Select all')).toBeChecked()
  await toggle('Select all').uncheck()
  await toggle('Code reviews').check()
  await file.setInputFiles(limited(7))
  await file.setInputFiles(complete)
  await expect(page.locator('#focus-name')).toHaveText('Code reviews')
})

test('a comparison-only cut can save both years with work categories excluded', async ({
  page,
}) => {
  const { toggle, paste, create } = await creator(page)
  await toggle('Select all').uncheck()
  await toggle('Year over year').check()
  await paste.fill(complete.buffer.toString())
  await create.click()
  await page.getByText('Check the numbers').click()
  const table = page.getByRole('table', { name: '2024 compared with 2025' })
  await expect(table.getByRole('row')).toHaveCount(3)
  await expect(table.getByRole('row', { name: 'Active days 139 294' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Contributions 1,806 7,947' })).toBeVisible()
  const ready = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save comparison PNG' }).click()
  expect((await ready).suggestedFilename()).toBe('gitdiff-2024-2025.png')
})

test('a year mismatch can reuse a file or paste without submitting it', async ({ page }) => {
  const { paste, create, command } = await creator(page)
  const year = page.getByLabel('Year', { exact: true })
  const file = page.getByLabel('Calendar file')
  const use = page.getByRole('button', { name: 'Use 2025' })
  const requests: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST') requests.push(req.url())
  })
  await year.selectOption('2024')
  await file.setInputFiles(limited(8))
  await expect(use).toBeVisible()
  await expect(year).toHaveValue('2024')
  await use.click()
  await expect(create).toBeFocused()
  await expect(command).toHaveValue(/a=2025-01-01/)
  await expect(page.locator('#focus-name')).toHaveText('Code reviews')
  await year.selectOption('2024')
  await paste.fill(complete.buffer.toString())
  await create.click()
  await use.press('Enter')
  await expect(create).toBeFocused()
  await expect(year).toHaveValue('2025')
  await expect(paste).toHaveValue('')
  await expect(page.locator('#focus-name')).toHaveText('All selected')
  expect(requests).toEqual([])
  await create.click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2025 video')
})
