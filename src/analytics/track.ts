import { canMeasure, type EventName } from './events'

let visit: string | undefined

export function track(event: EventName) {
  if (
    !import.meta.env.DEPLOYED ||
    import.meta.env.DEV ||
    !canMeasure(location.origin, new URL(import.meta.env.SITE).origin, navigator)
  )
    return
  visit ??= crypto.randomUUID()
  void fetch('/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: JSON.stringify({ event, visit, at: Date.now() }),
    keepalive: true,
  }).catch(() => {})
}
