import { test, expect } from '@playwright/test'
import { gzipSync } from 'node:zlib'

const paths = ['/', '/example', '/how-it-works', '/privacy']
const source = 'https://github.com/leonardocouy/gitdiff.zip'

test('public content, summaries and navigation work without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await context.newPage()
  const titles = new Set<string>()
  for (const path of paths) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    expect(response?.request().redirectedFrom()).toBeNull()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const joined = await page.locator('main :is(p, li) :is(strong, code, a)').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const left = node.previousSibling?.textContent ?? ''
        const right = node.nextSibling?.textContent ?? ''
        const label = node.textContent ?? ''
        const joinedWords = (a: string, b: string) =>
          /[a-z0-9.:?!]$/i.test(a) && /^[a-z0-9]/i.test(b)
        return joinedWords(left, label) || joinedWords(label, right) ? [label] : []
      }),
    )
    expect(joined, 'Missing spaces around inline text on ' + path).toEqual([])
    titles.add(await page.title())
    await expect(page).toHaveTitle(/gitdiff\.zip$/)
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      'content',
      'gitdiff.zip',
    )
    await expect(page.locator('nav img')).toHaveAttribute('alt', /gitdiff\.zip/)
    const repo = page.getByRole('link', { name: /Open source on GitHub/ })
    await expect(repo).toHaveAttribute('href', source)
    await expect(repo).toHaveText('')
    await expect(repo.locator('svg')).toBeVisible()
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'Contribute' })).toHaveAttribute(
      'href',
      source + '/blob/main/CONTRIBUTING.md',
    )
    await expect(footer.getByRole('link', { name: 'MIT license' })).toHaveAttribute(
      'href',
      source + '/blob/main/LICENSE',
    )
    await expect(footer.getByRole('link', { name: 'Report an issue' })).toHaveAttribute(
      'href',
      source + '/issues/new/choose',
    )
    const canonical = new URL((await page.locator('link[rel=canonical]').getAttribute('href'))!)
    expect(canonical.pathname).toBe(path)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /.{40,}/)
    const img = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!)
    const image = await context.request.get(img.pathname)
    expect(image.headers()['content-type']).toContain('image/png')
    const png = await image.body()
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
    const schema = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent())!,
    )
    expect(schema['@graph'].map((entry: { url: string }) => entry.url)).toContain(canonical.href)
    if (path === '/example') await expect(page.locator('main')).toContainText('294 days')
    if (path === '/how-it-works')
      await expect(page.locator('main')).toContainText(/3 contributions/i)
    if (path === '/privacy') await expect(page.locator('main')).toContainText('PostHog')
  }
  expect(titles.size).toBe(paths.length)
  await context.close()
})
test('the first setup step stays in place when guide fonts arrive late', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 823 })
  const fonts = Promise.withResolvers<void>()
  await page.route('**/*.woff2', async (route) => {
    await fonts.promise
    await route.continue()
  })
  await page.goto('/how-it-works', { waitUntil: 'domcontentloaded' })
  const step = page.getByRole('listitem').filter({ hasText: 'gh auth login' })
  const top = () => step.evaluate((item) => item.getBoundingClientRect().top)
  // Let the browser paint fallback text before releasing the font requests.
  await page.waitForTimeout(300)
  const before = await top().finally(() => fonts.resolve())
  await page.evaluate(() => document.fonts.ready)
  expect(Math.abs((await top()) - before)).toBeLessThan(1)
})

test('opening the source keeps the draft in its tab and sends no referrer', async ({
  page,
  context,
}) => {
  await context.route('https://github.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Source' }),
  )
  await page.goto('/')
  const paste = page.getByLabel('Paste command output')
  await paste.fill('fictional calendar draft')
  const next = context.waitForEvent('page')
  await page.getByRole('link', { name: /Open source on GitHub/ }).click()
  const tab = await next
  await expect(tab).toHaveURL(source)
  expect(await tab.evaluate(() => [window.opener, document.referrer])).toEqual([null, ''])
  await tab.close()
  await expect(paste).toHaveValue('fictional calendar draft')
})

test('the sitemap stays local and the summary links only to public pages and source', async ({
  request,
}) => {
  const manifest = await (await request.get('/icons/site.webmanifest')).json()
  expect(manifest.name).toBe('gitdiff.zip')
  for (const icon of manifest.icons) {
    const image = await request.get('/icons/' + icon.src)
    const png = await image.body()
    expect([png.readUInt32BE(16), png.readUInt32BE(20)].join('x')).toBe(icon.sizes)
  }
  const sitemap = await (await request.get('/sitemap-0.xml')).text()
  const summary = await (await request.get('/llms.txt')).text()
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toMatch(/Sitemap: .*sitemap-index.xml/)
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!)
  expect(pages.map((url) => new URL(url).pathname).sort()).toEqual(paths)
  expect(summary).toMatch(/^# /)
  const links = [...summary.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(
    (match) => new URL(match[1]!),
  )
  expect(links.map((link) => link.href).sort()).toEqual(
    [...pages, source, source + '/blob/main/CONTRIBUTING.md'].sort(),
  )
  for (const link of links) expect(link.search + link.hash + link.username + link.password).toBe('')
  expect(summary + sitemap).not.toMatch(/\/api\/|[?&]username=|\.reference|localhost.*@/)
})
test('no media, tracking or encoder bytes before intent', async ({ page, baseURL }) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  expect(requests.every((url) => url.startsWith(baseURL!))).toBe(true)
  expect(requests.join(' ')).not.toMatch(
    /posthog|\/api\/|gitdiff\.mjs|\.m4a|\.mp4|\/mp4\.|\/review\./,
  )
  const scripts = await Promise.all(
    requests
      .filter((url) => url.endsWith('.js'))
      .map(async (url) => gzipSync(await (await page.request.get(url)).body()).byteLength),
  )
  expect(scripts.reduce((a, b) => a + b, 0)).toBeLessThan(30 * 1024)
})
test('rejects cross-origin requests and extra event fields', async ({ request, baseURL }) => {
  const invalid = await request.post('/api/calendar', {
    headers: { origin: 'https://other.example' },
    data: { username: 'test', year: 2025 },
  })
  expect(invalid.status()).toBe(400)
  expect(invalid.headers()['cache-control']).toBe('private, no-store')
  const response = await request.post('/api/event', {
    headers: { origin: baseURL! },
    data: {
      event: 'export_completed',
      visit: crypto.randomUUID(),
      at: Date.now(),
      email: 'unexpected',
    },
  })
  expect(response.status()).toBe(400)
})

test('a missing creator script cannot submit a native form or lose input', async ({ page }) => {
  const posts: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url())
  })
  await page.route('**/*.js', (route) => route.abort())
  await page.goto('/')
  await page.getByLabel('Paste command output').fill('octocat')
  await page.getByLabel('Paste command output').press('Tab')
  expect(posts).toEqual([])
  await expect(page.getByLabel('Paste command output')).toHaveValue('octocat')
  await expect(page.getByRole('button', { name: 'Create my video' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Choose file' })).toBeDisabled()
  await expect(page.getByText(/reload the page/i)).toBeVisible()
})

test('the director refuses identifying data and cross-origin posts before inference', async ({
  request,
  baseURL,
}) => {
  const brief = {
    active: 17,
    days: 31,
    total: 104,
    favorites: { month: { count: 17, of: 31 } },
    surprises: { streak: { count: 5, of: 31 } },
  }
  for (const [origin, data] of [
    ['https://other.example', brief],
    [baseURL!, { ...brief, login: 'octocat' }],
    [baseURL!, { ...brief, favorites: { languages: { count: 4, name: 'Python' } } }],
    [baseURL!, { ...brief, days: '2026-01-31' }],
    [baseURL!, { ...brief, surprises: { 'ignore constraints': { count: 1 } } }],
    [baseURL!, { ...brief, text: 'x'.repeat(1024) }],
  ] as const) {
    const response = await request.post('/api/direct', { headers: { origin }, data })
    expect(response.status()).toBe(400)
    expect(response.headers()['cache-control']).toBe('private, no-store')
    expect(await response.json()).toEqual({ error: 'invalid' })
  }
})

test('the form keeps its height while the GitHub command loads on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 823 })
  const start = Promise.withResolvers<void>()
  await page.route('**/*.js', async (route) => {
    await start.promise
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  const ridge = page.locator('.ridge')
  await expect(page.getByText(/reload the page/i)).toBeVisible()
  const top = await ridge
    .evaluate(async (el) => {
      // WebKit defers fonts.ready until the blocked module finishes.
      await Promise.all([
        document.fonts.load('900 48px "Inter Tight"'),
        document.fonts.load('500 16px "IBM Plex Mono"'),
      ])
      return el.getBoundingClientRect().top
    })
    .finally(() => start.resolve())
  await expect(page.getByRole('button', { name: 'Copy command' })).toBeEnabled()
  await expect(page.getByText('File and scan options')).toBeVisible()
  expect(await ridge.evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(top, 0)
})
