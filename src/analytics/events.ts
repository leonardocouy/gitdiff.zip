import { isRecord } from '../calendar/validate'

const events = [
  'example_opened',
  'recap_started',
  'recap_ready',
  'lookup_failed',
  'empty_calendar',
  'export_started',
  'export_completed',
  'export_cancelled',
  'export_unsupported',
  'export_failed',
  'download_requested',
  'share_completed',
] as const

export type EventName = (typeof events)[number]
export type VisitEvent = { event: EventName; visit: string; at: number }

export function readEvent(input: unknown): VisitEvent | null {
  if (!isRecord(input) || Object.keys(input).length !== 3) return null
  const event = events.find((name) => name === input.event)
  const { visit, at } = input
  if (
    !event ||
    typeof at !== 'number' ||
    !Number.isSafeInteger(at) ||
    Math.abs(Date.now() - at) > 60_000 ||
    typeof visit !== 'string' ||
    !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(visit)
  )
    return null
  return { event, visit, at }
}

export function canMeasure(
  origin: string,
  site: string,
  privacy: { doNotTrack?: string | null; globalPrivacyControl?: boolean },
) {
  return (
    site.startsWith('https://') &&
    origin === site &&
    privacy.doNotTrack !== '1' &&
    !privacy.globalPrivacyControl
  )
}
