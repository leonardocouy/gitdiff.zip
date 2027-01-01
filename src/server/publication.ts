import { z } from 'astro/zod'
import { families } from '../calendar/evidence'
import { songs } from '../story/songs'
import { maxScenes } from '../story/timeline'
import { titleLimit, titlePattern } from '../story/director'
import type { Publication } from '../story/publication'

const text = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[\p{L}\p{M}\p{N} .,!?'"’“”():+#%&/×−→–—·-]+$/u)
const count = z.int().nonnegative()
const positive = z.int().positive()
const year = z.string().regex(/^(?:20(?:0[89]|[1-9]\d)|21\d{2})$/)
const family = z.enum(families)
const metric = z.strictObject({ label: text, count, before: count.optional() })
const marks = z.strictObject({
  before: count,
  after: count,
  first: family.optional(),
  second: family.optional(),
  bins: z.array(count).length(7).optional(),
  fixes: z.strictObject({ fix: count, hotfix: count, peak: text.optional() }).optional(),
  previousReviews: text.optional(),
})
const angle = z
  .strictObject({
    kind: z.enum([
      'breakout',
      'guest',
      'repair',
      'weekend',
      'duet',
      'review',
      'streak',
      'busiest',
      'first',
    ]),
    marks,
  })
  .refine(({ kind, marks }) => {
    if (kind === 'repair') return !!marks.fixes && !!marks.bins && marks.bins.some(Boolean)
    return marks.after > 0
  })
const feature = z.strictObject({
  kind: z.enum(['languages', 'month', 'projects', 'weekendActivity']),
  count: positive,
  ranks: z
    .array(z.strictObject({ name: text, count: positive, family: family.optional() }))
    .min(1)
    .max(5)
    .optional(),
  weekends: z.array(z.boolean()).min(1).max(53).optional(),
})
const art = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.enum(['opening', 'days', 'skyline']) }),
  z.strictObject({
    kind: z.literal('date'),
    day: z.strictObject({ date: z.iso.date(), count: positive }),
  }),
  z
    .strictObject({
      kind: z.literal('chart'),
      period: z.enum(['month', 'weekday']),
      values: z.array(count).max(12),
      peak: count,
    })
    .refine(
      ({ values, peak, period }) =>
        values.length === (period === 'month' ? 12 : 7) &&
        !!values[peak] &&
        values[peak] === Math.max(...values),
    ),
  z.strictObject({ kind: z.literal('milestone'), target: positive }),
  z.strictObject({ kind: z.literal('feature'), feature }),
  z.strictObject({ kind: z.literal('angle'), angle }),
  z
    .strictObject({
      kind: z.enum(['changes', 'comparison']),
      year,
      rows: z.array(metric).min(1).max(3),
    })
    .refine(
      ({ kind, rows }) => kind !== 'comparison' || rows.every((row) => row.before !== undefined),
    ),
  z.strictObject({
    kind: z.literal('card'),
    title: z.string().max(titleLimit).regex(new RegExp(titlePattern)),
    weeks: positive.max(54),
    showRun: z.boolean(),
  }),
])
const lead = z.union([text, count])
const slide = z.union([z.tuple([lead, text]), z.tuple([lead, text, text])])
const scene = z.strictObject({ label: text, slide, question: slide.optional(), art })

const publication = z
  .strictObject({
    year,
    levels: z
      .string()
      .min(1)
      .max(366)
      .regex(/^[0-4]+$/),
    run: z.tuple([count, positive]),
    scenes: z.array(scene).min(4).max(maxScenes),
    song: z.enum(songs.map((s) => s.id)),
  })
  .refine(({ year, levels, run: [start, length], scenes }) => {
    if (scenes.length < 4) return false
    const last = new Date(Date.UTC(Number(year), 0, levels.length))
    const active = levels.replaceAll('0', '').length
    const final = scenes.at(-1)!
    const total = final.slide[0]
    return (
      last.getUTCFullYear() === Number(year) &&
      last.getTime() <= Date.now() &&
      start + length <= levels.length &&
      !levels.slice(start, start + length).includes('0') &&
      !!scenes.at(-3)!.question &&
      ['angle', 'changes', 'comparison', 'feature'].includes(scenes.at(-3)!.art.kind) &&
      scenes[0]!.art.kind === 'opening' &&
      scenes.at(-2)!.art.kind === 'card' &&
      final.art.kind === 'skyline' &&
      typeof total === 'number' &&
      total >= active &&
      !!final.slide[2] &&
      scenes.slice(1, -2).every(({ art }) => !['opening', 'card', 'skyline'].includes(art.kind))
    )
  })

export function readPublication(input: unknown): Publication | null {
  const result = publication.safeParse(input)
  return result.success ? result.data : null
}
