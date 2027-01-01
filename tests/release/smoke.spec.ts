import { mockDirector } from '../fixtures/director'
import { hash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { defaultSong } from '../../src/story/songs'
import { fps } from '../../src/story/timeline'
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
  const home = await readFile(assets + 'index.html')
  const files = [
    'example.html',
    'gitdiff.mjs',
    'opening.webp',
    'social.png',
    'ridge.svg',
    ...(await readdir(assets + 'logos')).map((file) => 'logos/' + file),
    ...(await readdir(assets + 'icons')).map((file) => 'icons/' + file),
    'story.m4a',
    ...(await readdir(assets + '_astro')).map((file) => '_astro/' + file),
    ...(await readdir(assets + 'music')).map((file) => 'music/' + file),
  ]
  const expected = await Promise.all(
    files.map(async (file) => ({
      path: '/' + file.replace(/\.html$/, ''),
      digest: hash('sha256', await readFile(assets + file)),
    })),
  )
  if (target.production)
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }))

  // Check the same browser connection that will import the renderer and encoder.
  await expect(async () => {
    const response = await page.goto(origin + '/', { timeout: 15000 })
    expect(response?.ok()).toBe(true)
    expect(home.equals(await response!.body()), 'Chrome received stale HTML').toBe(true)
    await expect(page.getByRole('button', { name: 'Copy command' })).toBeEnabled()
    const mismatches = await page.evaluate(async (files) => {
      const results = await Promise.all(
        files.map(async ({ path, digest }) => {
          const asset = await fetch(path, {
            cache: 'reload',
            redirect: 'error',
            signal: AbortSignal.timeout(10000),
          })
          if (!asset.ok) return path + ' ' + asset.status
          const data = await crypto.subtle.digest('SHA-256', await asset.arrayBuffer())
          return new Uint8Array(data).toHex() === digest ? null : path
        }),
      )
      return results.filter(Boolean)
    }, expected)
    expect(mismatches, 'Waiting for exact release assets').toEqual([])
  }).toPass({ timeout: 110000, intervals: [1000, 2000, 4000] })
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
  const missing = await request.get(origin + '/recap-000000000000')
  expect(missing.status()).toBe(404)
  expect(missing.headers()['x-robots-tag']).toContain('noindex')
  expect(await missing.text()).toContain('Video not found')
  const invalid = await request.post(origin + '/api/calendar', {
    headers: { Origin: origin },
    data: { username: 'not/valid', year: 2025 },
  })
  expect(invalid.status()).toBe(400)
  expect(invalid.headers()['cache-control']).toBe('private, no-store')
  const received: string[] = []
  const actionTimes: string[] = []
  const responses: Promise<number>[] = []
  page.on('request', (request) => {
    if (request.url() === origin + '/api/event') {
      const data = request.postDataJSON()
      expect(Object.keys(data).sort()).toEqual(['at', 'event', 'visit'])
      received.push(data.event)
      actionTimes.push(new Date(data.at).toISOString())
      responses.push(request.response().then((response) => response?.status() ?? 0))
    }
  })
  // Playwright aborts favicon.ico requests while interception is active.
  await mockDirector(page)
  await page.getByRole('button', { name: 'Use my username' }).click()
  await page.getByLabel('GitHub username').fill('torvalds')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const activity = page.waitForResponse('**/api/calendar', { timeout: 20000 })
  await page.getByRole('button', { name: 'Create my video' }).click()
  expect((await activity).status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2025 video', {
    timeout: 15000,
  })
  await page.getByRole('button', { name: 'Export full MP4' }).click()
  const result = page.getByRole('status', { name: 'Video status' })
  await expect(result).not.toHaveText('Creating your MP4…', { timeout: 85000 })
  await expect(result).toHaveText('Your video is ready.')
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download MP4' }).click()
  const file = await pending
  try {
    inspectVideo(await file.path(), defaultSong.id, {
      start: 0,
      frames: Math.round(Number(await page.getByRole('slider').getAttribute('max')) * fps),
    })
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
    console.info('Staging actions in UTC', JSON.stringify(actionTimes))
  } else expect(received).toEqual([])
})
