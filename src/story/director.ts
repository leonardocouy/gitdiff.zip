import { isRecord } from '../calendar/validate'
import { songs, type SongId } from './songs'

const favorites = ['overview', 'languages', 'projects', 'month', 'weekendActivity'] as const
const surprises = [
  'leader',
  'pulls',
  'comparison',
  'breakout',
  'guest',
  'repair',
  'weekend',
  'duet',
  'review',
  'streak',
  'busiest',
  'first',
] as const
export const tones = ['dry', 'warm', 'playful'] as const
export type Favorite = (typeof favorites)[number]
export type Surprise = (typeof surprises)[number]
export type Count = {
  count: number
  of?: number
  before?: number
  priorOf?: number
  peak?: number
  pool?: number
  opened?: number
  merged?: number
  issues?: number
}
export type Brief = {
  active: number
  restricted?: number
  previousSong?: SongId
  days: number
  total: number
  favorites: Partial<Record<Favorite, Count>>
  surprises: Partial<Record<Surprise, Count>>
}
export const titlePattern = "^[A-Za-z][A-Za-z'-]*( [A-Za-z][A-Za-z'-]*){1,3}$"
export const titleLimit = 26
export type Decision = {
  title: string
  favorite: Favorite
  surprise: Surprise
  song: SongId
  tone: (typeof tones)[number]
}

function count(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
}
function options<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is Partial<Record<T, Count>> {
  if (!isRecord(value) || !Object.keys(value).length) return false
  return Object.entries(value).every(
    ([topic, stats]) =>
      allowed.some((k) => k === topic) &&
      isRecord(stats) &&
      count(stats.count) &&
      stats.count > 0 &&
      Object.entries(stats).every(
        ([key, n]) =>
          (['count', 'of', 'before', 'priorOf', 'peak', 'pool'].includes(key) ||
            (topic === 'pulls' && ['opened', 'merged', 'issues'].includes(key))) &&
          count(n),
      ) &&
      (!count(stats.of) || stats.of >= stats.count) &&
      (!count(stats.pool) || (count(stats.of) && stats.pool >= stats.of)) &&
      (!count(stats.peak) || stats.peak <= stats.count) &&
      (!count(stats.priorOf) || (count(stats.before) && stats.priorOf >= stats.before)),
  )
}

export function anotherBrief(brief: Brief, choice: Pick<Decision, 'surprise' | 'song'>): Brief {
  const surprises = { ...brief.surprises }
  if (Object.keys(surprises).length > 1) delete surprises[choice.surprise]
  return { ...brief, surprises, previousSong: choice.song }
}

export function readBrief(value: unknown): Brief | null {
  if (!isRecord(value)) return null
  const previousSong = songs.find((song) => song.id === value.previousSong)?.id
  if ('previousSong' in value && !previousSong) return null
  if (Object.keys(value).length !== 5 + Number('restricted' in value) + Number(!!previousSong))
    return null
  const { active, days, total, favorites: top, surprises: twist, restricted } = value
  if (
    !count(active) ||
    !count(days) ||
    !count(total) ||
    active < 1 ||
    active > days ||
    days > 366 ||
    total < active ||
    (restricted !== undefined && (!count(restricted) || restricted > total)) ||
    !options(top, favorites) ||
    !options(twist, surprises)
  )
    return null
  return {
    active,
    days,
    total,
    favorites: top,
    surprises: twist,
    ...(restricted !== undefined ? { restricted } : {}),
    ...(previousSong && { previousSong }),
  }
}
export function readDecision(value: unknown, brief: Brief): Decision | null {
  if (!isRecord(value) || Object.keys(value).length !== 5) return null
  const { title } = value
  if (
    typeof title !== 'string' ||
    title.length > titleLimit ||
    !new RegExp(titlePattern).test(title)
  )
    return null
  const favorite = favorites.find((k) => k === value.favorite && brief.favorites[k])
  const surprise = surprises.find((k) => k === value.surprise && brief.surprises[k])
  const song = songs.find((s) => s.id === value.song && s.id !== brief.previousSong)
  const tone = tones.find((t) => t === value.tone)
  return favorite && surprise && song && tone
    ? { title, favorite, surprise, song: song.id, tone }
    : null
}
