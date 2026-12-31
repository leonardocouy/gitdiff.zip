import { test } from '../fixtures/director'
import { expect } from '@playwright/test'
import { enterProfile, fileOf, openReview, ownerFile, profile } from '../fixtures/profile'

test('reviews the selected dates, preserves inputs and restores focus', async ({ page }) => {
  await openReview(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2025 video')
  await expect(page.getByText('Public profile', { exact: true })).toBeVisible()
  await expect(page.getByText(/Jan 1 – Dec 31, 2025/)).toBeVisible()
  await page.getByText('Video transcript').click()
  await expect(page.getByText(/294 days active on GitHub/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeEnabled()
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(page.getByLabel('Year', { exact: true })).toBeFocused()
  await expect(page.getByLabel('GitHub username')).toHaveValue('octocat')
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toHaveCount(0)
  expect(new URL(page.url()).search).toBe('')
})
test('keeps the calendar local, validates it, then asks for review', async ({ page }) => {
  const posts: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') posts.push(request.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'GitHub CLI', exact: true }).click()
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const file = page.getByLabel('Calendar file')
  await file.setInputFiles(fileOf({}))
  await expect(page.getByRole('alert')).toContainText('GitHub calendar')
  await file.setInputFiles(ownerFile)
  await expect(page.getByText(/Jan 1 – Dec 31, 2025/)).toBeVisible()
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.getByText('Local file', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeEnabled()
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(file).toHaveValue('')
  expect(posts.map((url) => new URL(url).pathname)).toEqual(['/api/direct'])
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
  await page.getByRole('button', { name: 'Create my video' }).click()
  await pending
  await expect(page.getByRole('button', { name: 'Loading calendar…' })).toBeDisabled()
  await page.getByLabel('GitHub username').fill('new-user')
  release()
  await expect(page.getByRole('button', { name: 'Create my video' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toHaveCount(0)
})
test('uses an actionable error for each failure, then allows a retry', async ({ page }) => {
  await enterProfile(page)
  const submit = page.getByRole('button', { name: 'Create my video' })
  for (const [status, pattern] of [
    [400, /username/],
    [404, /find/],
    [429, /try again later/i],
    [504, /too long/i],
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
  await expect(page.getByRole('alert')).toContainText('No public activity')
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }), { times: 1 })
  await submit.click()
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeVisible()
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
  const end = Math.round(Number(await page.getByRole('slider').getAttribute('max')))
  await expect(page.getByRole('slider')).toHaveAttribute(
    'aria-valuetext',
    end + ' of ' + end + ' seconds',
  )
})
test('a missing encoder keeps the transcript and preview intact', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'VideoEncoder', { value: undefined })
  })
  await openReview(page)
  await page.getByRole('button', { name: 'Export full MP4' }).click()
  await expect(page.getByText(/can’t export MP4s/)).toBeVisible()
  await expect(page.getByText('Video transcript')).toBeVisible()
  await expect(page.getByRole('slider')).toBeVisible()
})

test('a retired editor chunk leaves the form intact with reload instructions', async ({ page }) => {
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await page.route('**/review.*.js', (route) => route.fulfill({ status: 404 }))
  await enterProfile(page)
  await page.getByRole('button', { name: 'Create my video' }).click()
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
    await page.getByRole('button', { name: 'Create my video' }).click()
    await expect(page.getByRole('alert')).toContainText(wait)
  }
})

test('invalid paste stays local before sending the corrected summary', async ({ page }) => {
  const outgoing: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') outgoing.push(r.url())
  })
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const box = page.getByLabel('Paste command output')
  await box.fill(await page.getByLabel('GitHub CLI command').inputValue())
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.getByRole('alert')).toContainText('Run it in your terminal')
  await expect(page.getByRole('alert')).toContainText('paste the JSON')
  await box.fill('{"errors":[{}]}')
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.getByRole('alert')).toContainText(/calendar/i)
  expect(outgoing).toEqual([])
  await box.fill(ownerFile.buffer.toString())
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.locator('#origin')).toHaveText('GitHub CLI')
  expect(outgoing.map((url) => new URL(url).pathname)).toEqual(['/api/direct'])
})

test('a file read failure offers another input without exposing browser details', async ({
  page,
}) => {
  await page.addInitScript(() => {
    File.prototype.text = async () => {
      throw new DOMException('Private path: /local/private.json', 'NotReadableError')
    }
  })
  await page.goto('/')
  await page.getByLabel('Calendar file').setInputFiles(ownerFile)
  await expect(page.getByRole('alert')).toHaveText(
    'We couldn’t read that file. Choose it again or paste the JSON.',
  )
  await expect(page.getByLabel('Paste command output')).toBeEnabled()
})

test('changing year discards a pending private read', async ({ page }) => {
  await page.addInitScript(() => {
    const read = File.prototype.text
    File.prototype.text = async function () {
      await new Promise<void>((resolve) =>
        window.addEventListener('resume-read', () => resolve(), { once: true }),
      )
      return read.call(this)
    }
  })
  await page.goto('/')
  const year = page.getByLabel('Year', { exact: true })
  await year.selectOption('2025')
  const submit = page.getByRole('button', { name: 'Create my video' })
  await page.getByLabel('Calendar file').setInputFiles(ownerFile)
  await expect(page.getByText('Reading your file…')).toBeVisible()
  await expect(submit).toBeDisabled()
  await page.getByLabel('Paste command output').fill(ownerFile.buffer.toString())
  await submit.click()
  await expect(page.getByText('Checking command output…')).toBeVisible()
  await year.selectOption('2024')
  await page.evaluate(() => window.dispatchEvent(new Event('resume-read')))
  await expect(page.getByLabel('Paste command output')).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Create my video' })).toBeDisabled()
  await expect(page.locator('#file-info')).toBeEmpty()
})

test('January opens the completed year and still offers the current year', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-01T00:10:00Z'))
  await page.goto('/')
  const year = page.getByLabel('Year', { exact: true })
  const command = page.getByLabel('GitHub CLI command')
  await expect(page.getByRole('button', { name: 'Copy command' })).toBeEnabled()
  await expect(year).toHaveValue('2026')
  await expect(command).toHaveValue(/2026-12-31T23:59:59Z.*2025-12-31T23:59:59Z/)
  await year.selectOption('2027')
  await expect(command).toHaveValue(/2027-01-01T23:59:59Z.*2026-01-01T23:59:59Z/)
  await page.clock.setFixedTime(new Date('2027-02-01T00:10:00Z'))
  await page.reload()
  await expect(command).toHaveValue(/2027-02-01T23:59:59Z/)
})

test('the first screen offers one gh command for the selected year', async ({ page }) => {
  await page.goto('/')
  const command = page.getByLabel('GitHub CLI command')
  await expect(command).toBeVisible()
  await expect(page.getByLabel('Paste command output')).toBeVisible()
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await expect(command).toHaveValue(/^gh api graphql .*2025-12-31T23:59:59Z.*$/)
  await expect(page.getByRole('button', { name: 'Copy command' })).toBeEnabled()
})

test('pasting or choosing the same CLI output offers the same facts to the director', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') requests.push(r.url())
  })
  const raw = JSON.parse(ownerFile.buffer.toString())
  const input = fileOf({
    totalContributions: raw.totalContributions,
    days: profile.days.map((d) => [d.date, d.count, ['NO', 'FI', 'SE', 'TH', 'FO'][d.level]]),
    extras: { commits: 111, repos: 3, opened: 12, reviews: 9, issues: 4, restricted: 0 },
    work: { opened: 16, issues: 3, reviewed: 14 },
    prior: {
      start: '2024-01-01',
      end: '2024-12-31',
      total: 2032,
      active: 212,
      work: { opened: 9, issues: 1, reviewed: 6 },
    },
    activity: {
      languages: [
        ['Python', 34],
        ['TypeScript', 77],
      ],
      previous: { commits: 0, repos: 0, languages: [], merged: 7 },
      merged: 12,
      checked: 10,
      fix: 1,
      hotfix: 0,
      weekdays: [0, 0, 0, 0, 0, 1, 0],
    },
  })
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const box = page.getByLabel('Paste command output')
  await expect(box).toBeVisible()
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Choose file' }).click(),
  ])
  await chooser.setFiles(input)
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.locator('#origin')).toHaveText('Local file')
  const transcript = await page.locator('#transcript').textContent()
  await page.getByRole('button', { name: 'Change year' }).click()
  await box.fill(input.buffer.toString())
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.locator('#origin')).toHaveText('GitHub CLI')
  await expect(page.locator('#transcript')).toHaveText(transcript!)
  expect(requests.map((url) => new URL(url).pathname)).toEqual(['/api/direct', '/api/direct'])
  expect(transcript).toContain('TypeScript')
  expect(transcript).toContain('Changes merged — 7 in 2024, 12 in 2025.')
  expect(transcript).toContain('14 changes proposed in 2025 that I reviewed.')
  expect(transcript).toContain('1 of 10 sampled changes')
  await page.getByText('Check the numbers').click()
  const comparison = page.getByRole('table', { name: /2024.*2025/ })
  await expect(
    comparison.getByRole('row', { name: 'Changes I reviewed by proposal date 6 14' }),
  ).toBeVisible()
  await expect(comparison).not.toContainText('Fixes by title')
  await expect(comparison).not.toContainText('Code reviews')
})

test('the optional full scan follows the selected year and downloads only on demand', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname === '/gitdiff.mjs') requests.push(r.method())
  })
  await page.goto('/')
  await page.getByText('File and scan options').click()
  const year = page.getByLabel('Year', { exact: true })
  await year.selectOption('2024')
  await expect(page.getByText('bun gitdiff.mjs 2024', { exact: true })).toBeVisible()
  await year.selectOption('2025')
  await expect(page.getByText('calendar-2025-stories.json', { exact: true })).toBeVisible()
  expect(requests).toEqual([])
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'download gitdiff.mjs' }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('gitdiff.mjs')
  expect(await file.failure()).toBeNull()
  await page.getByRole('button', { name: 'Use my username' }).click()
  await expect(page.getByText('bun gitdiff.mjs 2025', { exact: true })).toBeHidden()
})
