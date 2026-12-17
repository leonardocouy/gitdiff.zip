import { mkdir, writeFile } from 'node:fs/promises'
import { launch } from 'chrome-launcher'
import lighthouse, { desktopConfig, type Flags } from 'lighthouse'

const pages = ['/', '/example', '/how-it-works', '/privacy']
const categories = ['performance', 'accessibility', 'best-practices', 'seo', 'agentic-browsing']
const base = process.env.BASE_URL
if (!base) throw new Error('Run bun run lighthouse after building the site.')
const iterations = process.argv.includes('--sample') ? 1 : 3
const directory = '.lighthouse'
await mkdir(directory, { recursive: true })
const chrome = await launch({
  chromeFlags: ['--headless=new', '--disable-extensions', '--no-first-run'],
})
const failures: string[] = []
const results = []
try {
  for (const path of pages) {
    const url = base + path
    const response = await fetch(url, { redirect: 'error' })
    if (!response.ok) throw new Error('Preview failed for ' + path)
    if ((await response.text()).includes('name="robots" content="noindex'))
      throw new Error('Audit a local or production build. Staging intentionally blocks indexing.')
    for (const device of ['mobile', 'desktop']) {
      const runs = []
      for (let iteration = 1; iteration <= iterations; iteration++) {
        const flags: Flags = {
          port: chrome.port,
          output: 'html',
          onlyCategories: categories,
          logLevel: 'error',
        }
        const run = await lighthouse(url, flags, device === 'desktop' ? desktopConfig : undefined)
        if (!run) throw new Error('Lighthouse returned no result for ' + path)
        const { lhr } = run
        if (lhr.runtimeError) throw new Error(lhr.runtimeError.message)
        const name = [path === '/' ? 'home' : path.slice(1), device, iteration].join('-')
        const report = Array.isArray(run.report) ? run.report.join('') : run.report
        await writeFile(directory + '/' + name + '.html', report)
        const scores: Record<string, number> = {}
        const misses: string[] = []
        for (const key of categories) {
          const category = lhr.categories[key]
          if (category?.score == null) throw new Error('Missing Lighthouse score for ' + key)
          const score = Math.round(category.score * 100)
          scores[key] = score
          if (score === 100) continue
          if (key !== 'performance') failures.push(name + ' ' + key + ' ' + score)
          for (const ref of category.auditRefs) {
            const audit = lhr.audits[ref.id]
            if (ref.weight > 0 && audit && (audit.score ?? 1) < 1)
              misses.push(ref.id + ' ' + (audit.displayValue ?? ''))
          }
        }
        const lcp = lhr.audits['largest-contentful-paint']?.numericValue
        const cls = lhr.audits['cumulative-layout-shift']?.numericValue
        if (lcp == null || cls == null) throw new Error('Missing web vitals in ' + name)
        if (lcp > 2500 || cls > 0.1) failures.push(name + ' exceeded LCP or CLS budget')
        const summary = { name, scores, lcp: Math.round(lcp), cls, misses }
        runs.push(summary)
        console.log(JSON.stringify(summary))
      }
      const median = runs.map((run) => run.scores.performance!).sort((a, b) => a - b)[
        Math.floor(iterations / 2)
      ]!
      if (median < 95) failures.push(path + ' ' + device + ' median performance ' + median)
      results.push({ path, device, median, runs })
    }
  }
} finally {
  chrome.kill()
}
await writeFile(directory + '/results.json', JSON.stringify(results, null, 2) + '\n')
if (failures.length) throw new Error(failures.join('\n'))
