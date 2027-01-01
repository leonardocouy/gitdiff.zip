import { readPrior } from '../calendar/evidence'
import { isRecord, validateCalendar, yearRange } from '../calendar/validate'
import { readDecision, type Brief } from '../story/director'
import { countLabel } from '../story/compose'

export class RequestError extends Error {}

export function retryMessage(header: string | null) {
  const seconds =
    header && /^\d+$/.test(header)
      ? Number(header)
      : Math.ceil((Date.parse(header ?? '') - Date.now()) / 1000)
  if (!Number.isSafeInteger(seconds) || seconds <= 0) return 'Too many requests. Try again later.'
  const unit = seconds % 60 === 0 ? 'minute' : 'second'
  const count = unit === 'minute' ? seconds / 60 : seconds
  return 'Too many requests. Try again in ' + countLabel(count, unit) + '.'
}

export async function chooseCut(brief: Brief, signal: AbortSignal) {
  const response = await fetch('/api/direct', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(brief),
    signal: AbortSignal.any([signal, AbortSignal.timeout(16_000)]),
  })
  if (response.status === 429)
    throw new RequestError(retryMessage(response.headers.get('Retry-After')))
  const choice = response.ok ? readDecision(await response.json(), brief) : null
  if (!choice)
    throw new RequestError(
      response.status === 503
        ? 'AI is unavailable. Try again later with the same data.'
        : 'AI couldn’t choose your highlights. Try again with the same data.',
    )
  return choice
}

export const errors: Record<number, string> = {
  400: 'Check your GitHub username and year.',
  404: 'We couldn’t find that public profile. Check the username or use GitHub CLI.',
  504: 'GitHub took too long to respond. Try again.',
}
export async function lookup(username: string, year: number, signal: AbortSignal) {
  const response = await fetch('/api/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, year }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  })
  if (response.status === 429)
    throw new RequestError(retryMessage(response.headers.get('Retry-After')))
  if (!response.ok)
    throw new RequestError(
      errors[response.status] ?? 'GitHub didn’t return a calendar. Try again or use GitHub CLI.',
    )
  const payload: unknown = await response.json()
  if (!isRecord(payload))
    throw new RequestError('GitHub returned an incomplete calendar. Try again.')
  const range = yearRange(year)
  return {
    days: validateCalendar(payload.days, payload.total, range),
    prior: 'prior' in payload ? readPrior(payload.prior, range) : undefined,
  }
}
