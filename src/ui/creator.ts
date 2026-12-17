import './skip'
import { track } from '../analytics/track'
import { exportCommand } from '../calendar/command'
import { importCalendar } from '../calendar/import'
import { isRecord, validateCalendar, yearRange, type Day } from '../calendar/validate'
import { selection, mixHash, posterPath } from '../story/styles'
import { compose, countLabel, shortDate } from '../story/compose'

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const root = get('creator')
const form = get<HTMLFormElement>('lookup')
const username = get<HTMLInputElement>('username')
const year = form.querySelector('select')!
const file = get<HTMLInputElement>('calendar-file')
const sourceSwitch = get<HTMLButtonElement>('switch-source')
const submit = get<HTMLButtonElement>('create')
const error = get('error')
const fileInfo = get('file-info')
const command = get('command')
const currentYear = new Date().getUTCFullYear()
if (Number(year.options[0]!.value) < currentYear)
  year.add(new Option(String(currentYear), String(currentYear), true, true), 0)
let importing = false
let local: Day[] | undefined
let operation: AbortController | undefined

function busy(working: boolean) {
  submit.disabled = working || (importing && !local)
  submit.querySelector('span')!.textContent = working ? 'Preparing video…' : 'Make my video'
  get('loading').textContent = working ? 'Loading your calendar.' : ''
}
function reset() {
  operation?.abort()
  operation = undefined
  local = undefined
  file.value = ''
  fileInfo.textContent = error.textContent = ''
  command.textContent = importing ? exportCommand(Number(year.value)) : ''
  get('copy').querySelector('span')!.textContent = 'Copy command'
  busy(false)
}
function begin() {
  operation?.abort()
  operation = new AbortController()
  error.textContent = ''
  busy(true)
  return operation.signal
}
function showSource() {
  get('source').textContent = importing
    ? 'Your file stays on this device.'
    : 'Uses activity visible on your GitHub profile.'
}
sourceSwitch.onclick = () => {
  importing = !importing
  get('profile-field').hidden = username.disabled = importing
  get('file-field').hidden = get('import-help').hidden = file.disabled = !importing
  showSource()
  sourceSwitch.querySelector('span')!.textContent = importing
    ? 'Use my username'
    : 'Import my calendar'
  reset()
  if (importing) file.focus()
  else username.focus()
}
get('copy').onclick = async () => {
  const label = get('copy').querySelector('span')!
  try {
    await navigator.clipboard.writeText(command.textContent!)
    label.textContent = 'Copied'
  } catch {
    window.getSelection()?.selectAllChildren(command)
    label.textContent = 'Select and copy the command'
  }
}
year.onchange = reset
username.oninput = reset
file.onchange = async () => {
  const selected = file.files?.[0]
  if (!selected) return reset()
  local = undefined
  fileInfo.textContent = 'Reading your file…'
  const signal = begin()
  const selectedYear = Number(year.value)
  try {
    const days = await importCalendar(selected, selectedYear)
    if (signal.aborted) return
    local = days
    fileInfo.textContent =
      'Local file · ' +
      shortDate(days[0]!.date) +
      ' – ' +
      shortDate(days.at(-1)!.date) +
      ', ' +
      selectedYear
  } catch (err) {
    if (signal.aborted) return
    fileInfo.textContent = ''
    error.textContent = err instanceof Error ? err.message : 'Could not read the file.'
  } finally {
    if (!signal.aborted) busy(false)
  }
}
const errors: Record<number, string> = {
  400: 'Check your GitHub username and year.',
  404: 'We could not find this public profile. Check the username or import your calendar.',
  504: 'GitHub took too much time. Try again.',
}
function retryMessage(header: string | null) {
  const seconds =
    header && /^\d+$/.test(header)
      ? Number(header)
      : Math.ceil((Date.parse(header ?? '') - Date.now()) / 1000)
  if (!Number.isSafeInteger(seconds) || seconds <= 0)
    return 'Too many requests. Wait before trying again.'
  const unit = seconds % 60 === 0 ? 'minute' : 'second'
  const count = unit === 'minute' ? seconds / 60 : seconds
  return 'Too many requests. Wait ' + countLabel(count, unit) + ' before trying again.'
}
async function lookup(year: number, signal: AbortSignal) {
  const response = await fetch('/api/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.value, year }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  })
  if (response.status === 429) throw new Error(retryMessage(response.headers.get('Retry-After')))
  if (!response.ok)
    throw new Error(
      errors[response.status] ?? 'GitHub is unavailable. Try again or import your calendar.',
    )
  const payload: unknown = await response.json()
  if (!isRecord(payload)) throw new Error('GitHub returned an incomplete calendar. Try again.')
  return validateCalendar(payload.days, payload.total, yearRange(year))
}
function syncExample() {
  const { style, track } = selection(location.hash)
  const poster = root.querySelector<HTMLImageElement>('.poster img')!
  poster.src = posterPath(style.id)
  poster.alt = style.name + ' video with an example GitHub calendar'
  for (const link of root.querySelectorAll<HTMLAnchorElement>('.example-link')) {
    link.href = '/example' + (location.hash ? mixHash(style, track) : '')
  }
}
if (location.hash) syncExample()

function back() {
  syncExample()
  reset()
  root.hidden = false
  year.focus()
}
form.onsubmit = async (event) => {
  event.preventDefault()
  if (submit.disabled) return
  const signal = begin()
  const source = importing ? 'Local file' : 'Public profile'
  if (!importing) track('recap_started')
  let days: Day[]
  try {
    days = local ?? (await lookup(Number(year.value), signal))
  } catch (err) {
    if (signal.aborted) return
    track('lookup_failed')
    error.textContent =
      err instanceof DOMException && err.name === 'TimeoutError'
        ? errors[504]!
        : err instanceof TypeError
          ? 'Check your connection and try again.'
          : err instanceof Error
            ? err.message
            : errors[400]!
    busy(false)
    return
  }
  if (signal.aborted) return
  if (!days.some((day) => day.count > 0)) {
    if (!importing) track('empty_calendar')
    error.textContent =
      'No activity visible for this year. Change the year or import another calendar.'
    busy(false)
    return
  }
  try {
    const { review } = await import('./review')
    if (signal.aborted) return
    await review(compose(days), source, back, signal)
    if (signal.aborted) return
    root.hidden = true
    window.scrollTo(0, 0)
    if (!importing) track('recap_ready')
  } catch {
    if (signal.aborted) return
    error.textContent = 'Could not load the editor. Check your connection and reload the page.'
    busy(false)
  }
}
for (const link of document.querySelectorAll('.example-link'))
  link.addEventListener('click', () => track('example_opened'))
showSource()
submit.disabled = sourceSwitch.disabled = false
