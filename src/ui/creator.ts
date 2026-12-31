import {
  availableTopics,
  focuses,
  missingTopics,
  topics,
  FocusError,
  type Focus,
} from '../calendar/focus'
import { track } from '../analytics/track'
import { exportCommand, quickCommand } from '../calendar/command'
import { CalendarYearError, importCalendar } from '../calendar/import'
import { readPrior } from '../calendar/evidence'
import { CalendarError, isRecord, validateCalendar, yearRange } from '../calendar/validate'
import { compose, countLabel, shortDate } from '../story/compose'

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const root = get('creator')
const form = get<HTMLFormElement>('lookup')
const username = get<HTMLInputElement>('username')
const year = root.querySelector('select')!
const panel = get<HTMLDetailsElement>('focus')
const choices = get<HTMLFieldSetElement>('topics')
const selectAll = get<HTMLInputElement>('all-topics')
const option = (key: Focus) => get<HTMLInputElement>('focus-' + key)
let selected = focuses
let topicsEdited = false
const file = get<HTMLInputElement>('calendar-file')
const submit = get<HTMLButtonElement>('create')
const createLabel = submit.querySelector('span')!
const error = get('error')
const fileInfo = get('file-info')
const command = get('command')
const quick = get<HTMLInputElement>('quick')
const paste = get<HTMLTextAreaElement>('calendar-json')
const now = new Date()
const currentYear = now.getUTCFullYear()
if (Number(year.options[0]!.value) < currentYear) year.add(new Option(String(currentYear)), 0)
year.value = String(now.getUTCMonth() === 0 ? currentYear - 1 : currentYear)
type Method = 'cli' | 'profile'
let method: Method = 'cli'
let local: Awaited<ReturnType<typeof importCalendar>> | undefined
let operation: AbortController | undefined

type Operation = 'reading' | 'creating'

function updateSubmit(state?: Operation) {
  submit.disabled =
    state !== undefined ||
    (method === 'cli' &&
      (!selected.length ||
        (!paste.value.trim() && !local) ||
        missingTopics(selected, local?.scope).length > 0))
  const loadingCalendar = state === 'creating' && method === 'profile'
  createLabel.textContent = loadingCalendar
    ? 'Loading calendar…'
    : state === 'creating'
      ? 'Creating video…'
      : 'Create my video'
  get('loading').textContent = loadingCalendar ? 'Loading your public calendar…' : ''
}
function reset() {
  operation?.abort()
  operation = undefined
  local = undefined
  file.value = ''
  fileInfo.textContent = error.textContent = ''
  paste.value = ''
  refreshCommands()
  updateSubmit()
}
function refreshCommands() {
  const y = Number(year.value)
  const available = availableTopics(y)
  if (!topicsEdited) {
    const scope = local?.scope
    for (const key of focuses) option(key).checked = !scope || Object.hasOwn(scope, key)
  }
  option('comparison').parentElement!.hidden = !available.includes('comparison')
  selected = available.filter((key) => option(key).checked)
  const all = selected.length === available.length
  const empty = !selected.length
  selectAll.checked = all
  selectAll.indeterminate = !all && !empty
  const enabled = method === 'cli' && !empty
  quick.value = enabled ? quickCommand(y, undefined, selected) : ''
  quick.placeholder = empty ? 'Select a topic' : 'gh api graphql …'
  get<HTMLButtonElement>('copy-quick').disabled = get<HTMLButtonElement>('copy').disabled = !enabled
  get('focus-name').textContent = all
    ? 'All selected'
    : selected.length === 1
      ? topics[selected[0]!].name
      : selected.length + ' of ' + available.length
  get('file-heading').hidden = !all
  get('full-scan').hidden = !all
  get('export-label').textContent = all ? 'File and scan options' : 'Save as JSON'
  get('import-help').hidden = !enabled
  const missing = missingTopics(selected, local?.scope)
  paste.placeholder = local ? 'Paste new output to replace it' : '{"totalContributions":1280,…}'
  get('focus-hint').textContent = empty
    ? 'Select at least 1 topic to see the command.'
    : missing.length
      ? 'Run the updated command to add ' + missing.map((key) => topics[key].name).join(', ') + '.'
      : local
        ? 'You can reuse this import for the selected topics.'
        : all
          ? 'AI picks from these topics. We always include your calendar.'
          : 'Run the updated command. It includes your calendar.'
  get('scan-command').textContent = 'bun gitdiff.mjs ' + year.value
  get('scan-file').textContent = 'calendar-' + year.value + '-stories.json'
  get('copy-quick').querySelector('span')!.textContent = 'Copy'
  command.textContent = enabled ? exportCommand(y, selected) : ''
  get('copy').querySelector('span')!.textContent = 'Copy file command'
}
choices.disabled = false
choices.onchange = (event) => {
  operation?.abort()
  operation = undefined
  if (!local) {
    fileInfo.textContent = ''
    file.value = ''
  }
  topicsEdited = true
  if (event.target === selectAll) {
    for (const key of focuses) option(key).checked = selectAll.checked
  }
  error.textContent = ''
  refreshCommands()
  updateSubmit()
}
function begin(state: Operation) {
  operation?.abort()
  operation = new AbortController()
  error.textContent = ''
  updateSubmit(state)
  return operation.signal
}
function choose(next: Method) {
  method = next
  get('profile-help').hidden =
    get('profile-field').hidden =
    username.disabled =
      method !== 'profile'
  file.disabled = method !== 'cli'
  get('cli-field').hidden = paste.disabled = method !== 'cli'
  get('mode-cli').setAttribute('aria-pressed', String(method === 'cli'))
  get('mode-profile').setAttribute('aria-pressed', String(method === 'profile'))
  reset()
}
get('mode-cli').onclick = () => {
  if (method !== 'cli') choose('cli')
}
get('mode-profile').onclick = () => {
  if (method !== 'profile') choose('profile')
  username.focus()
}
get('choose-file').onclick = () => file.click()
async function copy(id: string, field: HTMLElement | HTMLInputElement) {
  const label = get(id).querySelector('span')!
  try {
    await navigator.clipboard.writeText(
      field instanceof HTMLInputElement ? field.value : field.textContent!,
    )
    label.textContent = 'Copied'
  } catch {
    if (field instanceof HTMLInputElement) field.select()
    else window.getSelection()?.selectAllChildren(field)
    label.textContent = 'Copy manually'
  }
}
get('copy-quick').onclick = () => copy('copy-quick', quick)
get('copy').onclick = () => copy('copy', command)
year.onchange = reset
username.oninput = reset
file.onchange = () => {
  const upload = file.files?.[0]
  if (!upload) return reset()
  paste.value = ''
  void readOwnerFile(upload)
}
paste.oninput = () => {
  operation?.abort()
  if (local) {
    local = undefined
    refreshCommands()
  }
  file.value = ''
  fileInfo.textContent = error.textContent = ''
  updateSubmit()
}
async function readOwnerFile(upload: File) {
  local = undefined
  refreshCommands()
  const fromFile = file.files?.length
  fileInfo.textContent = fromFile ? 'Reading your file…' : 'Checking command output…'
  const signal = begin('reading')
  const selectedYear = Number(year.value)
  try {
    const calendar = await importCalendar(upload, selectedYear)
    if (signal.aborted) return
    paste.value = ''
    local = calendar
    refreshCommands()
    const { days } = calendar
    fileInfo.textContent =
      (fromFile ? 'Local file' : 'GitHub CLI') +
      ' · ' +
      shortDate(days[0]!.date) +
      ' – ' +
      shortDate(days.at(-1)!.date) +
      ', ' +
      selectedYear
    if (missingTopics(selected, local?.scope).length) {
      panel.open = true
      panel.scrollIntoView({ block: 'nearest' })
      return false
    }
    return true
  } catch (err) {
    if (signal.aborted) return
    fileInfo.textContent = ''
    if (err instanceof CalendarYearError) {
      const useYear = document.createElement('button')
      useYear.type = 'button'
      useYear.className = 'link'
      useYear.textContent = 'Use ' + err.year
      useYear.onclick = async () => {
        year.value = String(err.year)
        if (await readOwnerFile(upload)) submit.focus()
      }
      error.replaceChildren(err.message + ' ', useYear)
    } else {
      error.textContent =
        err instanceof CalendarError
          ? err.message
          : 'We couldn’t read that file. Choose it again or paste the JSON.'
    }
  } finally {
    if (!signal.aborted) updateSubmit()
  }
}
class LookupError extends Error {}
const errors: Record<number, string> = {
  400: 'Check your GitHub username and year.',
  404: 'We couldn’t find that public profile. Check the username or use GitHub CLI.',
  504: 'GitHub took too long to respond. Try again.',
}
function retryMessage(header: string | null) {
  const seconds =
    header && /^\d+$/.test(header)
      ? Number(header)
      : Math.ceil((Date.parse(header ?? '') - Date.now()) / 1000)
  if (!Number.isSafeInteger(seconds) || seconds <= 0) return 'Too many requests. Try again later.'
  const unit = seconds % 60 === 0 ? 'minute' : 'second'
  const count = unit === 'minute' ? seconds / 60 : seconds
  return 'Too many requests. Try again in ' + countLabel(count, unit) + '.'
}
async function lookup(year: number, signal: AbortSignal) {
  const response = await fetch('/api/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.value, year }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  })
  if (response.status === 429)
    throw new LookupError(retryMessage(response.headers.get('Retry-After')))
  if (!response.ok)
    throw new LookupError(
      errors[response.status] ?? 'GitHub didn’t return a calendar. Try again or use GitHub CLI.',
    )
  const payload: unknown = await response.json()
  if (!isRecord(payload))
    throw new LookupError('GitHub returned an incomplete calendar. Try again.')
  const range = yearRange(year)
  return {
    days: validateCalendar(payload.days, payload.total, range),
    prior: 'prior' in payload ? readPrior(payload.prior, range) : undefined,
  }
}
function back(refocus = false) {
  root.hidden = false
  if (refocus) {
    operation?.abort()
    operation = undefined
    updateSubmit()
    panel.open = true
    refreshCommands()
    panel.querySelector('summary')!.focus()
    panel.scrollIntoView({ block: 'center' })
  } else {
    reset()
    year.focus()
  }
}
form.onsubmit = async (event) => {
  event.preventDefault()
  if (submit.disabled) return
  const importing = method !== 'profile'
  if (method === 'cli' && !local) {
    const ready = await readOwnerFile(
      new File([paste.value.trim()], 'calendar.json', { type: 'application/json' }),
    )
    if (!ready) return
  }
  if (importing && !local) return
  const signal = begin('creating')
  const source = importing ? (file.files?.length ? 'Local file' : 'GitHub CLI') : 'Public profile'
  if (!importing) track('recap_started')
  let data: Awaited<ReturnType<typeof lookup>> | NonNullable<typeof local>
  try {
    data = importing ? local! : await lookup(Number(year.value), signal)
  } catch (err) {
    if (signal.aborted) return
    if (!importing) track('lookup_failed')
    error.textContent =
      err instanceof DOMException && err.name === 'TimeoutError'
        ? errors[504]!
        : err instanceof TypeError
          ? 'Check your connection and try again.'
          : err instanceof LookupError
            ? err.message
            : 'We couldn’t read the public calendar. Try again or use GitHub CLI.'
    updateSubmit()
    return
  }
  if (signal.aborted) return
  const { days } = data
  if (!days.some((day) => day.count > 0)) {
    if (!importing) track('empty_calendar')
    error.textContent = importing
      ? 'This calendar has no contributions. Choose a different year or file.'
      : 'No public activity for this year. Try another year or use GitHub CLI.'
    updateSubmit()
    return
  }
  let preparing = false
  try {
    const [{ review }, { prepareFilm, finishFilm }, { readDecision }] = await Promise.all([
      import('./review'),
      import('../story/film'),
      import('../story/director'),
    ])
    if (signal.aborted) return
    preparing = true
    const input = prepareFilm(compose(days), data, importing ? selected : undefined)
    createLabel.textContent = 'Choosing highlights…'
    get('loading').textContent = 'AI is choosing highlights and music…'
    const response = await fetch('/api/direct', {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input.brief),
      signal: AbortSignal.any([signal, AbortSignal.timeout(16000)]),
    })
    if (signal.aborted) return
    if (response.status === 429) {
      error.textContent = retryMessage(response.headers.get('Retry-After'))
      updateSubmit()
      return
    }
    const choice = response.ok ? readDecision(await response.json(), input.brief) : null
    if (signal.aborted) return
    if (!choice) {
      error.textContent =
        response.status === 503
          ? 'AI is unavailable. Try again later with the same data.'
          : 'AI couldn’t choose your highlights. Try again with the same data.'
      updateSubmit()
      return
    }
    createLabel.textContent = 'Loading video…'
    get('loading').textContent = 'Your video is loading…'
    await review(finishFilm(input, choice), source, back, signal)
    if (signal.aborted) return
    root.hidden = true
    window.scrollTo(0, 0)
    if (!importing) track('recap_ready')
  } catch (err) {
    if (signal.aborted) return
    if (err instanceof FocusError) {
      error.textContent = err.message
      panel.open = true
      updateSubmit()
      error.scrollIntoView({ block: 'nearest' })
      return
    }
    error.textContent = preparing
      ? 'We couldn’t create your video. Try again with the same data.'
      : 'The video player didn’t load. Check your connection and reload the page.'
    updateSubmit()
  }
}
for (const link of document.querySelectorAll('.example-link'))
  link.addEventListener('click', () => track('example_opened'))
choose('cli')
get('stalled').hidden = true
for (const id of ['mode-cli', 'mode-profile', 'choose-file'])
  get<HTMLButtonElement>(id).disabled = false
