import { isRecord, todayUTC, validateCalendar, yearRange, type Range } from '../calendar/validate'
import { previousRange } from '../calendar/evidence'
import { reply } from './http'
import { namePattern } from '../story/links'

type Lookup = { username: string; range: Range }

export function lookupInput(input: unknown, today = todayUTC()): Lookup | null {
  if (!isRecord(input) || typeof input.username !== 'string' || typeof input.year !== 'number')
    return null
  const username = input.username.trim().replace(/^@/, '')
  if (username.length > 39 || !namePattern.test(username)) return null
  try {
    return { username, range: yearRange(input.year, today) }
  } catch {
    return null
  }
}

export async function readProfile(response: Response, range: Range) {
  let header = ''
  let current = ''
  const labels = new Map<string, string>()
  const cells: { id: string; date: string; level: number }[] = []
  const rewriter = new HTMLRewriter()
    .on('#js-contribution-activity-description', {
      text(chunk) {
        header += chunk.text
      },
    })
    .on('td[data-date]', {
      element(el) {
        const level = el.getAttribute('data-level')
        const date = el.getAttribute('data-date')!
        if (date <= range.end)
          cells.push({ id: el.getAttribute('id') ?? '', date, level: level ? Number(level) : NaN })
      },
    })
    .on('tool-tip[for]', {
      element(el) {
        current = el.getAttribute('for')!
      },
      text(chunk) {
        labels.set(current, (labels.get(current) ?? '') + chunk.text)
      },
    })
  await rewriter.transform(response).arrayBuffer()
  const heading = /^([\d,]+)\s+contributions?\s+in\s+(\d{4})$/.exec(header.trim())
  if (heading?.[2] !== range.start.slice(0, 4)) throw new Error('Unexpected calendar heading')
  const total = Number(heading[1]!.replaceAll(',', ''))
  const days = cells
    .map(({ id, date, level }) => {
      const value = labels
        .get(id)
        ?.trim()
        .match(/^(No|[\d,]+) contributions? on /)?.[1]
      const count = value === 'No' ? 0 : Number(value?.replaceAll(',', ''))
      return { date, count, level }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
  return validateCalendar(days, total, range)
}

function calendarRequest(username: string, start: string, timeout: number) {
  const url = new URL('https://github.com/users/' + username + '/contributions')
  url.searchParams.set('from', start)
  url.searchParams.set('to', start.slice(0, 4) + '-12-31')
  return new Request(url, {
    redirect: 'manual',
    headers: {
      'User-Agent': 'gitdiff.zip calendar reader',
      'Accept-Language': 'en-US',
      Accept: 'text/html',
    },
    signal: AbortSignal.timeout(timeout),
  })
}

async function comparison(
  { username, range }: Lookup,
  send: (request: Request) => Promise<Response>,
) {
  const prior = previousRange(range)
  if (!prior) return
  try {
    const res = await send(calendarRequest(username, prior.start, 4500))
    if (!res.ok) return
    const fullYear = await readProfile(res, { ...prior, end: prior.start.slice(0, 4) + '-12-31' })
    const days = fullYear.filter((day) => day.date <= prior.end)
    return {
      ...prior,
      total: days.reduce((sum, d) => sum + d.count, 0),
      active: days.filter((day) => day.count).length,
    }
  } catch {
    // An unavailable comparison must not erase a complete selected year.
    return
  }
}

export async function requestCalendar(
  { username, range }: Lookup,
  send: (request: Request) => Promise<Response> = fetch,
) {
  const request = calendarRequest(username, range.start, 8000)
  try {
    const response = await send(request)
    if (response.status === 404) return reply({ error: 'missing' }, 404)
    if (response.status === 429 || (response.status === 403 && response.headers.has('retry-after')))
      return reply({ error: 'limited' }, 429, response.headers.get('retry-after') ?? '60')
    if (!response.ok) return reply({ error: 'unavailable' }, 502)
    const days = await readProfile(response, range)
    const prior = await comparison({ username, range }, send)
    return reply({ days, range, prior, total: days.reduce((sum, day) => sum + day.count, 0) })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError')
      return reply({ error: 'timeout' }, 504)
    return reply({ error: 'unavailable' }, 502)
  }
}
