import { expect, type Page } from '@playwright/test'
import { test } from '../fixtures/director'
import { openReview, ownerFile, profile } from '../fixtures/profile'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function publish(page: Page) {
  await button(page, 'Share video').click()
  await button(page, 'Publish link').click()
  const field = page.getByLabel('Public video link')
  await expect(field).toBeVisible()
  return field.inputValue()
}

test('private cuts, explicit publication and independent viewing at a stable link', async ({
  page,
  browser,
}) => {
  const writes: string[] = []
  const choices: unknown[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/api/recaps')) writes.push(request.method())
    if (request.url().endsWith('/api/direct')) choices.push(request.postDataJSON())
  })
  await openReview(page)
  await expect(button(page, 'Try another cut')).toBeVisible()
  const original = await page.locator('#transcript').textContent()
  await button(page, 'Try another cut').click()
  await expect(page.locator('#score')).toContainText('New High')
  const alternative = await page.locator('#transcript').textContent()
  expect(alternative).not.toEqual(original)
  expect(choices).toHaveLength(2)
  expect(JSON.stringify(choices)).not.toMatch(/octocat|2025-|Calendar Captain/)
  const cuts = page.getByRole('group', { name: 'Compare cuts' }).getByRole('button')
  await expect(cuts.last()).toBeFocused()
  await cuts.first().click()
  await expect(page.locator('#transcript')).toHaveText(original!)
  await button(page, 'Share video').click()
  await expect(page.getByLabel('Username for the link')).toHaveValue('octocat')
  await page.keyboard.press('Escape')
  expect(writes).toEqual([])
  const href = await publish(page)
  expect(new URL(href).pathname).toMatch(/^\/octocat-[A-Za-z0-9]{12}$/)
  await button(page, 'Close').click()
  const guest = await browser.newPage()
  const posts: string[] = []
  guest.on('request', (r) => {
    if (r.method() !== 'GET') posts.push(r.url())
  })
  try {
    const response = await guest.goto(href)
    expect(response?.status()).toEqual(200)
    expect(response?.headers()['cache-control']).toContain('no-store')
    await expect(button(guest, 'Share link')).toBeVisible()
    await expect(guest.locator('#transcript')).toHaveText(original!)
    await expect(button(guest, 'Try another cut')).toBeHidden()
    await button(guest, 'Share link').click()
    await expect(guest.getByText('Manage link')).toBeHidden()
    await expect(guest.getByLabel('Public video link')).toHaveValue(href)
    await button(guest, 'Close').click()
    await button(guest, 'Next scene').click()
    await expect(guest.locator('#counter')).toHaveText(/^2\//)
    await button(guest, 'Share link').click()
    await guest.getByRole('checkbox', { name: /Start at scene 2/ }).check()
    await expect(guest.getByLabel('Public video link')).toHaveValue(href + '#scene=2')
    await expect(guest.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /scene%3D2/)
    await guest.goto('about:blank')
    await guest.goto(href + '#scene=2')
    await expect(guest.locator('#counter')).toHaveText(/^2\//)
    await expect(guest.locator('audio')).toHaveJSProperty('paused', true)
    expect(posts).toEqual([])
    await cuts.last().click()
    await expect(page.locator('#transcript')).toHaveText(alternative!)
    await guest.reload()
    await expect(guest.locator('#transcript')).toHaveText(original!)
    await button(page, 'Update link').click()
    await button(page, 'Replace published video').click()
    await expect(page.getByLabel('Public video link')).toHaveValue(href)
    await guest.reload()
    await expect(guest.locator('#transcript')).toHaveText(alternative!)
    await expect(guest.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/2\.png$/)
    await button(page, 'Close').click()
    await button(page, 'Change year').click()
    await expect(button(page, 'Start a new link')).toBeVisible()
    await button(page, 'Create my video').click()
    await button(page, 'Update link').click()
    await expect(page.getByText(/Replace the video at/)).toBeVisible()
    await page.goto(href)
    await button(page, 'Try another cut').click()
    await expect(page.locator('#score')).toContainText('Full Tilt')
    await expect(page.getByRole('group', { name: 'Compare cuts' })).toBeVisible()
    await cuts.first().click()
    await button(page, 'Share link').click()
    await page.getByText('Manage link').click()
    await button(page, 'Unpublish').click()
    await button(page, 'Keep video').click()
    await button(page, 'Unpublish').click()
    await button(page, 'Remove link').click()
    await expect(page).toHaveURL('/')
    expect((await guest.reload())?.status()).toBe(404)
    await expect(guest.getByRole('heading', { name: 'Video not found' })).toBeVisible()
    expect(writes).toEqual(['POST', 'PUT', 'DELETE'])
  } finally {
    await guest.close()
  }
})

test('an imported calendar stays private until the author accepts an anonymous link', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByLabel('Calendar file').setInputFiles(ownerFile)
  await button(page, 'Create my video').click()
  const request = page.waitForRequest('**/api/recaps')
  const href = await publish(page)
  expect(new URL(href).pathname).toMatch(/^\/recap-[A-Za-z0-9]{12}$/)
  const body = (await request).postDataJSON()
  expect(JSON.stringify(body.cut)).not.toMatch(
    /calendar\.json|contributionDays|contributionCount|"days":|evidence|edit_hash/,
  )
  const result = await page.request.get(href)
  expect(await result.text()).not.toContain(body.key)
  expect(result.headers()['referrer-policy']).toBe('no-referrer')
  expect(result.headers()['x-robots-tag']).toContain('noindex')
  await page.reload()
  await page.getByText('My published videos').click()
  await page.getByRole('link', { name: new URL(href).pathname.slice(1) }).click()
  await expect(button(page, 'Try another cut')).toBeVisible()
})

test('keep the current video on AI failure and fetch fresh activity only on request', async ({
  page,
}) => {
  await openReview(page)
  await expect(button(page, 'Try another cut')).toBeVisible()
  const text = await page.locator('#transcript').textContent()
  await page.route('**/api/calendar', (route) =>
    route.fulfill({
      json: {
        ...profile,
        total: profile.total + 1,
        days: profile.days.map((d, i) => (i === 0 ? { ...d, count: d.count + 1, level: 1 } : d)),
      },
    }),
  )
  await page.route('**/api/direct', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await button(page, 'Try another cut').click()
  await expect(page.getByText(/AI is unavailable/)).toBeVisible()
  await expect(page.locator('#transcript')).toHaveText(text!)
  await button(page, 'Refresh activity').click()
  await expect(page.locator('#summary')).toContainText('7,948')
  await page.getByRole('group', { name: 'Compare cuts' }).getByRole('button').first().click()
  await expect(page.locator('#summary')).toContainText('7,947')
})

test('the private link transfers edit access even if storage and clipboard are blocked', async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError')
      },
    })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
    Object.defineProperty(navigator, 'share', {
      value: async (data: ShareData) => {
        document.title = data.url!
      },
    })
  })
  await openReview(page)
  const href = await publish(page)
  await expect(page.getByText(/Save your edit link now/)).toBeVisible()
  await button(page, 'Copy private edit link').click()
  const edit = await page.getByLabel('Private edit link', { exact: true }).inputValue()
  expect(edit).toMatch(/^https?:\/\/.+#edit=[0-9a-f-]{36}$/)
  await button(page, 'Share…').click()
  await expect(page).toHaveTitle(href)
  for (const name of ['LinkedIn', 'X', 'WhatsApp']) {
    const address = await page.getByRole('link', { name, exact: true }).getAttribute('href')
    expect(decodeURIComponent(address!)).toContain(href)
    expect(decodeURIComponent(address!)).not.toContain('#edit')
  }
  const other = await browser.newPage()
  try {
    await other.goto(edit)
    await expect(other).toHaveURL(href)
    await expect(button(other, 'Try another cut')).toBeVisible()
    await other.reload()
    await button(other, 'Share link').click()
    await other.getByText('Manage link').click()
    const fresh = await other.getByRole('link', { name: 'Use new activity' }).getAttribute('href')
    await other.goto(new URL(fresh!, href).href)
    await expect(other.getByLabel('GitHub username')).toHaveValue('octocat')
    await expect(other.getByRole('link', { name: new URL(href).pathname.slice(1) })).toBeVisible()
    await button(other, 'Start a new link').click()
    await expect(other.getByText('Updating', { exact: false })).toBeHidden()
  } finally {
    await other.close()
  }
})
