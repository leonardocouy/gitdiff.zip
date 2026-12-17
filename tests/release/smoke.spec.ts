import { readFile, readdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { inspectVideo } from '../../scripts/inspect-video'
import { deployment } from '../../src/config/deployment'

test('the deployed build reads a public calendar and exports a valid MP4', async ({
  page,
  request,
}) => {
  test.setTimeout(330000)
  const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
  if (!target.deployed) throw new Error('Set DEPLOY_TARGET and SITE_URL for the deployed Worker.')
  const origin = target.origin
  const assets = '.cloudflare/output/v1/workers/default/assets/'
  const files = [
    'index.html',
    'example.html',
    ...(await readdir(assets + '_astro')).map((file) => '_astro/' + file),
  ]
  const expected = await Promise.all(
    files.map(async (file) => ({
      path: file === 'index.html' ? '/' : '/' + file.replace(/\.html$/, ''),
      bytes: await readFile(assets + file),
    })),
  )
  // HTML can switch versions before its lazy chunks reach the same edge.
  await expect
    .poll(
      async () => {
        const mismatches = await Promise.all(
          expected.map(async ({ path, bytes }) => {
            const response = await request.get(origin + path, {
              maxRedirects: 0,
              maxRetries: 2,
              timeout: 10000,
            })
            const match = response.ok() && bytes.equals(await response.body())
            await response.dispose()
            return match ? null : path
          }),
        )
        return mismatches.filter(Boolean)
      },
      {
        timeout: 90000,
        intervals: [1000, 2000, 4000],
        message: 'Waiting for exact release assets',
      },
    )
    .toEqual([])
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
  // Chrome can reach a different edge from the release runner's HTTP client.
  const home = expected.find(({ path }) => path === '/')!
  await expect(async () => {
    const response = await page.goto(origin + '/', { timeout: 15000 })
    expect(response?.ok()).toBe(true)
    expect(home.bytes.equals(await response!.body()), 'Chrome received stale HTML').toBe(true)
    await expect(page.getByRole('button', { name: 'Make my video' })).toBeEnabled()
  }).toPass({ timeout: 60000, intervals: [1000, 2000, 4000] })
  await page.getByLabel('GitHub username').fill('torvalds')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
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
