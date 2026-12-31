import type { SongId } from '../../src/story/songs'
import type { Synth } from './synth'

type Score = Pick<Synth, 'note' | 'hit'>

const positions = [-0.54, 0.31, -0.27, 0.56]
function skyline(s: Score) {
  const harmony = [
    [35, 54, 57, 59, 62],
    [31, 54, 57, 59, 62],
    [38, 54, 57, 62, 64],
    [33, 52, 57, 59, 61],
    [35, 54, 57, 62, 66],
    [31, 55, 59, 62, 66],
    [33, 52, 57, 61, 64],
    [38, 54, 57, 59, 62],
  ]
  const melody = [
    [78, 81, 83, 0, 81, 78],
    [79, 78, 74, 0, 71, 74],
    [78, 0, 76, 74, 0, 78],
    [76, 73, 71, 69, 0, 76],
    [78, 81, 83, 86, 85, 81],
    [79, 78, 74, 71, 74, 79],
    [81, 78, 76, 73, 76, 81],
    [86, 0, 81, 78, 0, 0],
  ]
  harmony.forEach(([bass, ...chord], bar) => {
    const t = 4 * bar
    chord.forEach((n, j) => {
      s.note('pad', t, 4.12, n, 0.067, positions[j])
      for (const k of [0, 1.5, 2.75])
        s.note('electric', t + k + j * 0.018, k === 0 ? 1.35 : 0.7, n + 12, 0.059, positions[j])
    })
    for (const [i, offset] of [0, 0.75, 1.5, 2.5, 3.5].entries()) {
      s.note(
        'bass',
        t + offset,
        i === 0 ? 0.7 : 0.46,
        bass! + (i === 2 ? 12 : 0),
        bar < 1 ? 0.14 : 0.23,
      )
    }
    melody[bar]!.forEach((note, i) => {
      if (note)
        s.note(
          i % 3 === 0 ? 'lead' : 'glass',
          t + [0, 0.5, 0.75, 1.5, 2.5, 3.25][i]!,
          i % 3 === 0 ? 1.14 : 0.7,
          note,
          0.119,
          i % 2 ? 0.19 : -0.16,
        )
    })
    if (bar === 0 || bar === 7) {
      s.hit('kick', t, 0.55)
      s.hit('crash', t, 0.14)
      return
    }
    for (let beat = 0; beat < 4; beat++) {
      if (bar !== 6 || beat < 3) s.hit('kick', t + beat, 0.63)
      if (beat % 2) s.hit('clap', t + beat, 0.38)
      s.hit('open', t + beat + 0.5, 0.134, 0.12)
      if (bar >= 3) s.hit('hat', t + beat + 0.75, 0.087, -0.33)
    }
    if (bar === 2 || bar === 5) s.hit('rise', t + 2.5, 0.15)
  })
}
function orbit(s: Score) {
  const chords = [
    [38, 53, 57, 60, 64],
    [34, 53, 57, 60, 62],
    [29, 53, 57, 60, 67],
    [36, 52, 55, 60, 62],
    [38, 53, 57, 60, 65],
    [34, 53, 57, 62, 69],
    [36, 55, 58, 62, 67],
    [38, 53, 57, 62, 64],
  ]
  chords.forEach(([root, ...notes], bar) => {
    const at = bar * 4
    s.note('pad', at, 4.7, root!, 0.24)
    notes.forEach((n, i) => s.note('pad', at + i * 0.11, 4.4, n, 0.123, positions[i]))
    const sequence = [0, 2, 1, 3, 2, 1, 0, 2]
    sequence.forEach((q, i) => {
      const pitch = notes[q]! + (i % 4 === 3 && bar > 1 ? 24 : 12)
      s.note(
        'glass',
        at + i * 0.5,
        1.7,
        pitch,
        i % 4 === 3 ? 0.097 : 0.063,
        Math.sin(i * 2 + bar) * 0.68,
      )
    })
    s.note('reed', at + 0.2, 2.7, notes[3]! + 12, 0.072, 0.13)
    if (bar > 0) s.hit('kick', at, 0.34)
    if (bar > 1 && bar < 7) {
      s.hit('kick', at + 3.25, 0.22)
      s.hit('snare', at + 2, 0.118)
      for (const offset of [0.75, 1.5, 2.75, 3.5])
        s.hit('shaker', at + offset, 0.084, offset - 2 > 0 ? 0.53 : -0.53)
    }
    if (bar === 2 || bar === 5) s.hit('rise', at + 2.5, 0.185)
  })
  s.hit('crash', 24, 0.154)
  s.note('glass', 28, 3.95, 86, 0.15)
}
function arcade(s: Score) {
  const chords = [
    [36, 60, 64, 67],
    [38, 62, 66, 69],
    [40, 64, 67, 71],
    [31, 59, 62, 67],
    [36, 60, 64, 67],
    [33, 60, 64, 69],
    [38, 62, 66, 69],
    [31, 59, 62, 67],
  ]
  const riff = [
    [76, 79, 84, 83, 79, 76, 0, 74],
    [78, 0, 81, 86, 83, 81, 78, 74],
    [79, 83, 88, 0, 86, 83, 79, 83],
    [86, 83, 79, 0, 0, 74, 76, 78],
    [79, 84, 88, 91, 88, 84, 79, 76],
    [81, 84, 88, 0, 86, 84, 81, 79],
    [78, 81, 83, 86, 83, 81, 78, 74],
    [79, 83, 86, 91, 0, 0, 0, 0],
  ]
  chords.forEach(([root, ...chord], bar) => {
    const t = bar * 4
    riff[bar]!.forEach((n, i) => {
      if (n) s.note('chip', t + i / 2, i === 3 ? 0.48 : 0.33, n, 0.099, i % 2 ? 0.18 : -0.18)
      if (bar !== 7 || i < 5) s.note('bass', t + i / 2, 0.396, root! + (i % 2 ? 12 : 0), 0.196)
      if (bar < 7) {
        s.note('chip', t + i / 2, 0.204, chord[i % 3]!, 0.061, -0.31)
        s.note('chip', t + i / 2 + 0.25, 0.19, chord[(i + 2) % 3]!, 0.054, 0.31)
        s.hit('hat', t + i / 2, 0.151, i % 2 ? 0.2 : -0.2)
      }
    })
    if (bar === 7) {
      for (const [i, n] of [67, 71, 74, 79, 83, 86, 91].entries())
        s.note('chip', t + 2 + i * 0.125, 0.38, n, 0.068)
      s.hit('crash', t, 0.15)
    } else {
      for (const k of [0, 1.5, 2, 3.5]) s.hit('kick', t + k, 0.445)
      for (const k of [1, 3]) s.hit('snare', t + k, 0.262)
    }
  })
}
function vinyl(s: Score) {
  const harmony = [
    [36, 51, 55, 58, 62],
    [29, 51, 55, 57, 60],
    [34, 50, 53, 57, 60],
    [31, 53, 55, 58, 62],
    [32, 51, 55, 58, 63],
    [36, 51, 55, 58, 62],
  ]
  harmony.forEach(([bass, ...notes], bar) => {
    const t = 4 * bar
    for (const [idx, offset] of [0, 0.79, 1.5, 1.79, 2.56, 3.52].entries()) {
      const step = [0, 12, 7, 10, 12, 7][idx]!
      s.note('bass', t + offset, idx === 0 ? 0.63 : 0.286, bass! + step, 0.305, -0.055)
    }
    notes.forEach((n, j) => {
      for (const off of [0, 1.54, 2.79]) {
        s.note(
          'electric',
          t + off + j * 0.019,
          off === 0 ? 1.49 : 0.81,
          n + 12,
          0.096,
          positions[j],
        )
      }
      for (const off of [0.54, 2.54, 3.79])
        s.note('string', t + off + j * 0.009, 0.145, n + 12, 0.073, 0.36)
    })
    const hook = [
      [72, 75, 79],
      [81, 79, 77],
      [74, 72, 69],
      [70, 74, 77],
      [75, 79, 82],
      [79, 75, 72],
    ][bar]!
    hook.forEach((n, i) =>
      s.note('brass', t + [0.79, 1.25, 3.025][i]!, i === 2 ? 0.8 : 0.43, n, 0.136, -0.12),
    )
    for (const beat of [0, 1.52, 2.78]) s.hit('kick', t + beat, 0.625)
    for (const beat of [1.02, 3.022]) {
      s.hit('snare', t + beat, 0.26)
      s.hit('clap', t + beat + 0.013, 0.21, 0.15)
    }
    for (let i = 0; i < 16; i++) {
      const offset = i * 0.25 + (i % 2 ? 0.054 : 0)
      s.hit(
        i === 6 || i === 14 ? 'open' : 'hat',
        t + offset,
        i % 4 === 2 ? 0.125 : 0.065,
        i % 2 ? 0.42 : -0.13,
      )
    }
    if (bar % 2) s.hit('rim', t + 3.78, 0.14, -0.41)
  })
  s.hit('crash', 0, 0.15)
  s.hit('rise', 18.5, 0.14)
}
function bloom(s: Score) {
  const chords = [
    [36, 48, 55, 60, 64, 67],
    [35, 50, 55, 59, 62, 67],
    [33, 48, 52, 57, 60, 64],
    [29, 48, 53, 57, 60, 67],
    [31, 50, 55, 59, 62, 69],
    [36, 48, 55, 60, 64, 67],
  ]
  chords.forEach(([bass, ...chord], bar) => {
    const t = bar * 4
    s.note('pad', t, 4.55, bass! + 12, 0.119, -0.22)
    s.note('string', t, 2.5, bass! + 12, 0.19, 0.09)
    for (const [i, idx] of [0, 2, 1, 4, 2, 3, 1, 2].entries()) {
      const key = chord[idx]!
      const at = t + i * 0.5 + Math.cos(i * 2.2) * 0.013
      s.note('string', at, 1.8, key, 0.133, Math.sin(i) * 0.47)
      if (i % 2 === 1) s.note('electric', at + 0.024, 1.9, key + 12, 0.068, -0.18)
    }
    chord
      .slice(1, 4)
      .forEach((key, i) => s.note('pad', t + 0.03 * i, 4.05, key, 0.066, positions[i]))
    const theme = [
      [76, 79, 84],
      [83, 79, 74],
      [76, 72, 69],
      [69, 72, 77],
      [74, 79, 83],
      [84, 79, 76],
    ][bar]!
    theme.forEach((n, i) =>
      s.note('glass', t + [0, 1.5, 2.54][i]!, 2.1, n, 0.105, i === 0 ? -0.12 : 0.22),
    )
    if (bar > 0 && bar < 5) {
      s.hit('kick', t, 0.22)
      s.hit('rim', t + 2.016, 0.094, 0.12)
      for (let i = 0; i < 8; i++)
        s.hit('shaker', t + i * 0.5 + 0.025, i % 2 ? 0.104 : 0.062, i % 2 ? 0.41 : -0.29)
    }
  })
  s.note('glass', 23, 1, 84, 0.065)
}
function rally(s: Score) {
  const roots = [40, 40, 36, 38, 31, 38, 40, 36, 38, 40]
  roots.forEach((bass, bar) => {
    const t = bar * 4
    const phrase = bar % 2 ? [0, 7, 12, 10, 7, 0] : [0, 0, 12, 0, 7, 12]
    const minor = bass === 40
    const voicing = [bass + 12, bass + (minor ? 15 : 16), bass + 19, bass + 26]
    voicing.forEach((p, i) => {
      s.note('pad', t, 4, p, 0.072, positions[i])
      for (const x of [0, 1.5, 3.25]) s.note('brass', t + x, 0.54, p + 12, 0.072, positions[i])
    })
    phrase.forEach((step, i) => {
      const at = t + [0, 0.75, 1.5, 2.5, 2.88, 3.5][i]!
      s.note('drive', at, i === 0 ? 0.61 : 0.345, bass + step, 0.166)
      s.note('bass', at, i === 0 ? 0.61 : 0.345, bass + step - 12, 0.118)
    })
    for (const off of [0, 1.76, 2.5]) s.hit('kick', t + off, 0.65)
    for (const off of [1, 3]) s.hit('snare', t + off, 0.44)
    if (bar === 3 || bar === 7) {
      s.hit('rise', t + 2.5, 0.185)
      s.hit('crash', t + 4, 0.28)
    }
    for (let i = 0; i < 8; i++) {
      s.hit(i % 4 === 3 ? 'open' : 'hat', t + i * 0.5, i % 2 ? 0.16 : 0.104, i % 2 ? 0.19 : -0.29)
      if (bar > 1 && i % 3 !== 2) s.hit('shaker', t + i * 0.5 + 0.25, 0.091, 0.41)
    }
    if (bar >= 4) {
      for (const [i, p] of (bar % 2 ? [76, 74, 71, 69] : [71, 74, 76, 79]).entries())
        s.note('lead', t + [0, 0.75, 2, 3.5][i]!, i === 2 ? 1.4 : 0.67, p, 0.129)
    }
  })
}

export const scores: Record<SongId, (s: Score) => void> = {
  skyline,
  orbit,
  arcade,
  vinyl,
  bloom,
  rally,
  radar,
  weekend,
}

function radar(s: Score) {
  const chords = [
    [33, 52, 55, 59, 60],
    [33, 52, 55, 59, 62],
    [29, 53, 57, 60, 64],
    [36, 52, 55, 59, 62],
    [31, 50, 55, 57, 59],
    [29, 53, 57, 60, 64],
    [31, 50, 55, 59, 62],
    [33, 52, 57, 59, 60],
  ]
  for (const [bar, chord] of chords.entries()) {
    const [bass, ...notes] = chord
    const at = bar * 4
    s.note('pad', at, 4.35, bass!, 0.127)
    notes.forEach((k, i) =>
      s.note('pad', at + 0.035 * i, 4.27, k, 0.086, [-0.47, 0.53, -0.19, 0.22][i]),
    )
    const fill = bar > 1 && bar < 7
    for (const [i, j] of [0, 2, 1, 0, 3, 1, 2, 0].entries()) {
      if ((bar === 0 && i % 2 !== 0) || (bar === 7 && i > 3)) continue
      s.note(
        'electric',
        at + i * 0.5,
        0.72,
        notes[j]! + (i % 3 === 2 ? 12 : 0),
        i % 3 === 0 ? 0.138 : 0.092,
        Math.sin(i * 1.4 + bar) * 0.43,
      )
    }
    for (const b of fill ? [0, 1.5, 2.75, 3.5] : [0, 2.75]) {
      if (bar === 7 && b > 1) continue
      s.note('bass', at + b, b === 0 ? 0.81 : 0.36, bass! + (b === 3.5 ? 12 : 0), 0.26)
    }
    if (bar < 7) {
      for (const offset of fill ? [0, 1.5, 2.75] : [0])
        s.hit('kick', at + offset, fill ? 0.52 : 0.38)
      if (bar > 0) s.hit('snare', at + 2, 0.24)
      if (bar > 0)
        for (let i = 0; i < 8; i++)
          s.hit(
            'hat',
            at + i * 0.5 + 0.01 * (i % 2),
            i % 2 ? 0.093 : 0.056,
            Math.cos(i * 0.78) * 0.38,
          )
      if (fill)
        for (const h of [0.75, 1.75, 3.25, 3.75])
          s.hit('rim', at + h, 0.067, Math.sin(at + h) * 0.5)
    } else s.hit('kick', at, 0.4)
  }
  for (const beat of [6, 12, 19, 25]) {
    s.hit('rise', beat - 1.5, 0.112)
    s.note('glass', beat, 1.65, 76, 0.195, -0.12)
    s.note('glass', beat + 0.25, 1.4, 81, 0.119, 0.26)
  }
  for (let i = 0; i < 8; i++) {
    const a = (0.215 + i) / 0.24
    if (a >= 31) break
    s.note('glass', a, 1.47, i === 5 ? 86 : 88, 0.115, 0.19)
    s.note('glass', a + 0.33, 1.1, i === 5 ? 86 : 88, 0.044, -0.36)
  }
  for (const [t, n] of [
    [24, 64],
    [24.5, 67],
    [25, 71],
    [25.75, 74],
    [26, 76],
    [27, 71],
    [28, 69],
    [30, 76],
  ]) {
    s.note('lead', t!, 1.78, n!, 0.085, 0.025)
  }
}

function weekend(s: Score) {
  const harmony = [
    [38, 54, 57, 61, 64],
    [37, 52, 56, 59, 64],
    [35, 50, 54, 57, 61],
    [33, 52, 56, 59, 61],
    [38, 54, 57, 61, 64],
    [40, 52, 56, 59, 62],
    [37, 52, 57, 59, 64],
    [33, 52, 57, 61, 64],
  ]
  for (const [bar, chord] of harmony.entries()) {
    const at = bar * 4
    const [low, ...notes] = chord
    notes.forEach((key, index) => {
      s.note(
        'pad',
        at + index * 0.025,
        bar === 7 ? 3.55 : 4.21,
        key,
        0.068,
        [-0.52, 0.43, -0.24, 0.34][index],
      )
      for (const offset of bar === 0 ? [0.12] : bar === 7 ? [0, 1.5] : [0, 1.53, 2.76]) {
        s.note('electric', at + offset + index * 0.012, 0.73, key, 0.084, index % 2 ? 0.32 : -0.32)
      }
    })
    if (bar === 0) continue
    const root = low!
    const groove = bar === 7 ? [0, 1.5] : bar === 1 ? [0, 2, 3.5] : [0, 0.78, 1.53, 2.5, 3.48]
    for (const [i, b] of groove.entries()) {
      const hit = at + b
      if (hit > 23.25 && hit < 25) continue
      s.note(
        'bass',
        hit,
        i === 0 ? 0.56 : 0.39,
        root + (i === 1 || i === 4 ? 12 : 0),
        i === 0 ? 0.34 : 0.22,
      )
    }
    for (const b of bar === 7 ? [0] : bar === 1 ? [2, 3.5] : [0, 1.52, 2.5]) {
      if (at + b < 23.5 || at + b >= 25) s.hit('kick', at + b, 0.55)
    }
    for (const b of [1, 3]) {
      if ((bar < 7 && at + b > 6 && at + b < 23.5) || at + b === 27) {
        s.hit('snare', at + b, 0.215)
        s.hit('clap', at + b + 0.025, 0.114, 0.22)
      }
    }
    if (bar < 7)
      for (let j = 0; j < 8; j++) {
        const b = at + j * 0.5 + (j % 2 ? 0.028 : 0)
        if (b > 23 && b < 25) continue
        s.hit(
          j === 7 ? 'open' : 'hat',
          b,
          j === 7 ? 0.053 : j % 2 ? 0.096 : 0.041,
          j % 2 ? 0.39 : -0.35,
        )
      }
  }
  for (const [b, key] of [
    [0.06, 76],
    [0.39, 78],
    [0.79, 81],
    [2.05, 85],
    [2.56, 83],
    [4.05, 80],
    [4.33, 83],
    [4.8, 88],
  ] as const) {
    s.note('glass', b, 1.07, key, 0.248, 0.17)
    s.note('chip', b, 0.22, key - 12, 0.038, -0.32)
    s.hit('rim', b, 0.09, -0.3)
  }
  for (const b of [6, 12, 19, 25]) {
    s.hit('rise', b - 1.5, 0.091)
    s.hit('kick', b, 0.26)
    s.note('glass', b, 1.28, b === 12 ? 81 : 88, 0.15, 0.11)
  }
  for (const [i, key] of [66, 69, 73, 78, 73, 69, 66, 69, 73, 76, 73, 69].entries()) {
    const b = 6 + i * 0.5
    s.note('chip', b, 0.28, key, 0.055, 0.31 * Math.sin(i))
    s.note('electric', b, 0.47, key, 0.1, -0.31 * Math.sin(i))
  }
  for (let turn = 3; turn <= 4; turn++) {
    const ping = (turn + 0.215) / 0.24
    s.note('glass', ping, 1.21, turn === 3 ? 81 : 85, 0.228, 0.12)
    s.note('glass', ping + 0.32, 0.72, turn === 3 ? 81 : 85, 0.083, -0.43)
  }
  for (const [b, k] of [
    [12, 69],
    [13.5, 71],
    [14, 73],
    [15.5, 76],
    [16, 78],
    [17.5, 76],
    [18.25, 73],
    [19, 69],
    [20, 71],
    [20.5, 74],
    [21, 76],
    [21.5, 78],
    [22, 80],
    [22.5, 83],
  ] as const) {
    s.note('electric', b, 0.81, k, 0.171, -0.19)
    s.note('lead', b, 0.68, k, 0.055, 0.15)
  }
  for (const [b, k] of [
    [25, 81],
    [25.33, 80],
    [25.73, 76],
    [26.5, 73],
    [27, 76],
    [28, 81],
    [28.33, 80],
    [28.73, 76],
    [29.53, 73],
    [30, 69],
  ] as const) {
    s.note('glass', b, 1.12, k, 0.206, 0.17)
    s.note('lead', b, 0.84, k, 0.075, -0.09)
  }
  s.note('bass', 25, 0.93, 33, 0.34)
  s.hit('clap', 21.16, 0.24)
  s.hit('rim', 21.25, 0.12, 0.37)
  s.hit('crash', 25, 0.083, 0.13)
  s.note('electric', 30, 1.72, 57, 0.214)
}
