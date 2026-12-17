import { expect, test } from '@playwright/test'
import { inspectVideo } from '../../scripts/inspect-video'
import { deployment } from '../../src/config/deployment'

test('the deployed build reads a public calendar and exports a valid MP4', async ({
  page,
  request,
}) => {
  test.setTimeout(240000)
  const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
  if (!target.deployed) throw new Error('Set DEPLOY_TARGET and SITE_URL for the deployed Worker.')
  const origin = target.origin
  // New workers.dev routes can briefly return 1042 while the route propagates.
  await expect
    .poll(
      async () => {
        const response = await request.get(origin + '/')
        return response.status() === 404 && (await response.text()).includes('1042')
      },
      { timeout: 120000, intervals: [1000, 2000, 4000] },
    )
    .toBe(false)
  const robots = await (await request.get(origin + '/robots.txt')).text()
  expect(robots.includes('Allow: /')).toBe(target.production)
  const sitemap = await (await request.get(origin + '/sitemap-0.xml')).text()
  for (const path of ['/', '/example', '/privacy', '/how-it-works']) {
    const response = await request.get(origin + path, { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-security-policy']).toContain("default-src 'self'")
    const html = await response.text()
    expect(html).toContain('rel="canonical" href="' + origin + path + '"')
    expect(html.includes('name="robots" content="noindex')).toBe(!target.production)
    expect(sitemap).toContain('<loc>' + origin + path + '</loc>')
  }
  const invalid = await request.post(origin + '/api/calendar', {
    headers: { Origin: origin },
    data: { username: 'not/valid', year: 2025 },
  })
  expect(invalid.status()).toBe(400)
  expect(invalid.headers()['cache-control']).toBe('private, no-store')
  const received: string[] = []
  const responses: Promise<number>[] = []
  if (target.production)
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }))
  page.on('request', (request) => {
    if (request.url() === origin + '/api/event') {
      const data = request.postDataJSON()
      expect(Object.keys(data).sort()).toEqual(['at', 'event', 'visit'])
      received.push(data.event)
      responses.push(request.response().then((response) => response?.status() ?? 0))
    }
  })
  await page.goto(origin + '/')
  await page.getByLabel('GitHub username').fill('torvalds')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await expect(page.getByRole('button', { name: 'Make my video' })).toBeEnabled({ timeout: 15000 })
  const activity = page.waitForResponse('**/api/calendar', { timeout: 20000 })
  await page.getByRole('button', { name: 'Make my video' }).click()
  expect((await activity).status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2025 video', {
    timeout: 15000,
  })
  await page.getByRole('button', { name: 'Save MP4' }).click()
  const pending = page.waitForEvent('download', { timeout: 85000 })
  await page.getByRole('link', { name: 'Download MP4' }).click({ timeout: 85000 })
  const file = await pending
  try {
    inspectVideo(await file.path(), 'skyline')
  } finally {
    await file.delete()
  }
  if (!target.production) {
    await expect.poll(() => received).toContain('download_requested')
    expect(received).toEqual([
      'recap_started',
      'recap_ready',
      'export_started',
      'export_completed',
      'download_requested',
    ])
    expect(await Promise.all(responses)).toEqual(received.map(() => 202))
  } else expect(received).toEqual([])
})
