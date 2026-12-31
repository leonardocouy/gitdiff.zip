import { expect, test } from 'bun:test'
import { compose } from '../../src/story/compose'
import { exampleDays, exampleFilm, exampleInsights } from '../../src/story/example'
import { finishFilm, prepareFilm } from '../../src/story/film'
import { describe } from '../../src/story/transcript'
import { readDecision, type Decision } from '../../src/story/director'
import { fps, movieRange, sceneFrames } from '../../src/story/timeline'
import { fixture } from '../fixtures/calendar'

const choice = {
  title: 'Side Quest Specialist',
  favorite: 'languages',
  surprise: 'breakout',
  song: 'rally',
  tone: 'playful',
} as const

test('the extended story builds to one reveal, a personalized card and the original skyline', () => {
  const film = exampleFilm()
  const text = describe(film).transcript
  expect(film.scenes.map((scene) => scene.label)).toEqual([
    'Opening',
    'Active days',
    'Streak',
    'Weekends',
    'Pull requests',
    'Reviews',
    'Languages',
    'Fixes',
    'Year over year',
    'Breakout',
    'Year card',
    'Skyline',
  ])
  expect(text).toContain('Changes proposed — 186 in 2024, 413 in 2025.')
  expect(text).toContain('Changes merged — 172 in 2024, 348 in 2025.')
  expect(text).toContain('Issues opened — 19 in 2024, 58 in 2025.')
  expect(text).toContain('316 code reviews across 246 proposed changes. 155 reviews in 2024.')
  expect(text).toContain('My top 5 languages across 348 code changes.')
  expect(text).toContain('TypeScript, 134. Python, 48. JavaScript, 16. Rust, 5. Go, 2.')
  expect(text).toContain('2.6× as many contributions as in 2024.')
  expect(text).toContain('Active days — 196 in 2024, 294 in 2025.')
  expect(text).toContain('24 projects')
  expect(text).toContain('83 of 348 merged changes were marked as fixes. fix: 79. hotfix: 4.')
  expect(text).toContain('12× as many Python changes')
  expect(text).toContain(film.title)
  expect(text).toContain('7,947 GitHub contributions')
  expect(text.match(/12×/g)).toHaveLength(1)
})

test('two supported themes can change the lead without repeating a category', () => {
  const input = prepareFilm(compose(exampleDays()), { insights: exampleInsights })
  for (const favorite of Object.keys(input.brief.favorites) as Decision['favorite'][]) {
    for (const surprise of Object.keys(input.brief.surprises) as Decision['surprise'][]) {
      const film = finishFilm(input, { ...choice, favorite, surprise })
      const labels = film.scenes.map((scene) => scene.label)
      expect(new Set(labels).size).toBe(labels.length)
      expect(film.scenes.at(-3)?.slide).toEqual(
        input.twists.find((t) => t.kind === surprise)!.reveal,
      )
      expect(labels.length).toBeLessThanOrEqual(12)
    }
  }
})

test('a public calendar fills a long year without inventing developer activity', () => {
  const film = finishFilm(prepareFilm(compose(exampleDays())), {
    ...choice,
    favorite: 'month',
    surprise: 'streak',
    title: 'Day By Day',
  })
  expect(film.scenes.length).toBeGreaterThanOrEqual(10)
  const text = describe(film).transcript
  expect(text).toContain('Jan 1. My first contribution')
  expect(text).toContain('67 days in a row')
  expect(text).not.toMatch(/projects|TypeScript|review|marked fix/)
  const sparse = finishFilm(prepareFilm(compose(fixture(2025, [0, 0, 3, 0]))), {
    ...choice,
    favorite: 'month',
    surprise: 'first',
    title: 'First Spark',
  })
  expect(sparse.scenes.length).toBeLessThanOrEqual(4)
  expect(describe(sparse).transcript).not.toMatch(/streak|weekends|projects|busiest|×/)
})

test('a director can name a year but cannot add a count, a link or a multiline title', () => {
  const { brief } = prepareFilm(compose(exampleDays()), { insights: exampleInsights })
  expect(readDecision(choice, brief)?.title).toBe(choice.title)
  for (const title of [
    '9000 hours',
    'www.fake',
    'Tiny\nBreak',
    '<svg>',
    ' ',
    'An absurdly long title that cannot fit on a phone',
  ]) {
    expect(readDecision({ ...choice, title }, brief)).toBeNull()
  }
})

test('isolated clips partition the entire video exactly on frame and AAC boundaries', () => {
  for (const length of [4, 9, 12]) {
    let total = 0
    for (let i = 0; i < length; i++) {
      const part = movieRange(length, i)
      expect(part.start).toBe(total)
      expect(part.frames).toBe(sceneFrames)
      expect(((part.frames / fps) * 48000) / 1024).toBe(225)
      total += part.frames
    }
    expect(movieRange(length)).toEqual({ start: 0, frames: total })
    expect(() => movieRange(length, length)).toThrow()
  }
  expect(movieRange(12).frames / fps).toBe(57.6)
})

test('the current streak and year card distinguish an ongoing run from an earlier record', () => {
  const story = compose(fixture(2026, [1, 1, 1, 0, 1, 1]), '2026-01-06')
  const film = finishFilm(prepareFilm(story), { ...choice, favorite: 'month', surprise: 'streak' })
  const { transcript } = describe(film)
  expect(transcript).toContain('2 days in a row so far. Jan 5 – Jan 6.')
  expect(transcript).toContain('Longest streak · 3 days.')
})

test('weekly context uses the actual calendar span and keeps an occasional day distinct', () => {
  const line = (n: number) => {
    const input = prepareFilm(
      compose(
        fixture(
          2026,
          Array.from({ length: 352 }, (_, i) => (i < n ? 1 : 0)),
        ),
        '2026-12-18',
      ),
    )
    return describe(finishFilm(input, { ...choice, favorite: 'month', surprise: 'streak' }))
      .transcript
  }
  expect(line(309)).toContain('About 6 days a week.')
  expect(line(352)).toContain('Every single day.')
  expect(line(351)).toContain('Almost every day.')
  expect(line(2)).not.toContain('0 days a week')
})

test('year comparisons omit missing baselines and report ties and decreases without a false growth claim', () => {
  const story = compose(exampleDays())
  function line(total: number) {
    const prior = { start: '2024-01-01', end: '2024-12-31', active: Math.min(total, 300), total }
    const film = finishFilm(prepareFilm(story, { prior }), {
      ...choice,
      favorite: 'month',
      surprise: 'streak',
    })
    return describe(film).lines.find((l) => l.includes('Active days —'))
  }
  expect(line(0)).toBeUndefined()
  expect(line(7947)).toContain('A tie.')
  expect(line(7948)).toContain('−1 contribution compared with 2024.')
  expect(line(7942)).toContain('+5 contributions compared with 2024.')
  expect(line(1500)).toContain('5.3× as many contributions')
})

test('quick search shows five named languages, distinct reviewed changes and a bounded title sample', () => {
  const story = compose(exampleDays())
  const work = { opened: 7, issues: 1, reviewed: 18 }
  const extra = { commits: 100, repos: 7, reviews: 3, opened: 2, issues: 0, restricted: 1000 }
  const input = prepareFilm(story, {
    work,
    extras: extra,
    prior: {
      start: '2024-01-01',
      end: '2024-12-31',
      total: 500,
      active: 10,
      work: { opened: 6, issues: 0, reviewed: 4 },
    },
    activity: {
      languages: [
        ['Go', 16],
        [null, 24],
        ['C++', 17],
        ['TypeScript', 21],
        ['Python', 9],
        ['Ruby', 8],
        ['Java', 5],
      ],
      merged: 167,
      checked: 100,
      fix: 13,
      hotfix: 2,
      weekdays: [1, 2, 4, 0, 0, 4, 4],
      previous: { commits: 0, repos: 0, languages: [], merged: 8 },
    },
  })
  const film = finishFilm(input, { ...choice, surprise: 'streak' })
  const text = describe(film).transcript
  expect(text).toContain(
    'My top 5 project languages across 100 visible commits. TypeScript, 21. C++, 17. Go, 16. Python, 9. Ruby, 8.',
  )
  expect(text).not.toContain('Java, 5.')
  expect(text).toContain('Changes merged — 8 in 2024, 167 in 2025.')
  expect(text).toContain('18 changes proposed in 2025 that I reviewed. 4 changes proposed in 2024.')
  expect(text).toContain('15 of 100 sampled changes were marked as fixes.')
  expect(text).not.toMatch(/15 of 167|reviews\. Across|on Fridays/)
  expect(JSON.stringify(input.brief)).not.toMatch(/TypeScript|Ruby|2024|2025/)
  expect(film.evidence).toContain('A review may have happened later.')
})

test('new scenes never duplicate a review, repair or project chosen as the reveal or favorite', () => {
  const input = prepareFilm(compose(exampleDays()), {
    insights: exampleInsights,
    work: { opened: 119, issues: 5, reviewed: 34, reviews: 36 },
    prior: { start: '2024-01-01', end: '2024-12-31', active: 220, total: 940 },
  })
  for (const favorite of input.features)
    for (const twist of input.twists) {
      const film = finishFilm(input, { ...choice, favorite: favorite.kind, surprise: twist.kind })
      const labels = film.scenes.map((s) => s.label)
      expect(new Set(labels).size).toBe(labels.length)
      for (const title of ['Pull requests', 'Reviews', 'Languages', 'Fixes', 'Year over year'])
        expect(labels).toContain(title)
      expect(labels).not.toContain('Projects')
      expect(film.scenes.at(-3)?.slide).toEqual(twist.reveal)
    }
})

test('one measured language gets a singular caption instead of empty ranks', () => {
  const data = { ...exampleInsights.current, files: { python: 14 }, duets: [] }
  const film = finishFilm(
    prepareFilm(compose(exampleDays()), {
      insights: { version: 1, current: data, previous: null },
    }),
    { ...choice, surprise: 'streak' },
  )
  expect(describe(film).lines).toContain('My top language across 348 code changes. Python, 14.')
})

test('one fix and one review read naturally without implying a bug count', () => {
  const input = prepareFilm(compose(exampleDays()), {
    work: { opened: 1, reviewed: 1, reviews: 1, issues: 0 },
    insights: {
      version: 1,
      current: {
        ...exampleInsights.current,
        matched: 1,
        projects: 1,
        merged: 1,
        fix: 1,
        hotfix: 0,
        repairWeekdays: [0, 0, 0, 1, 0, 0, 0],
        files: { python: 1 },
        duets: [],
      },
      previous: null,
    },
  })
  const { transcript } = describe(
    finishFilm(input, { ...choice, favorite: 'month', surprise: 'repair' }),
  )
  expect(transcript).toContain('1 code review on 1 proposed change.')
  expect(transcript).toContain('My merged change was marked as a fix.')
  expect(transcript).not.toMatch(/1 of 1 |1 bugs?|1 reviews|1 changes/)
})
