import type { SongId } from '../../src/story/songs'
import { maxScenes, sceneSeconds } from '../../src/story/timeline'
import { scores } from './scores'
import type { Synth } from './synth'

// Each row of the arrangement spans two scenes. Numbers refer to bars in the original score.
const bars = {
  8: [
    [0, 1, 2, 3],
    [0, 1, 4, 3],
    [2, 3, 0, 1],
    [4, 3, 2, 3],
    [0, 1, 2, 3],
    [2, 3, 4, 5],
  ],
  10: [
    [0, 1, 2, 3, 4],
    [5, 2, 3, 4, 5],
    [6, 7, 0, 1, 2],
    [3, 4, 5, 2, 3],
    [4, 5, 6, 0, 1],
    [3, 4, 5, 6, 7],
  ],
  12: [
    [0, 1, 2, 3, 4, 5],
    [6, 7, 8, 9, 2, 3],
    [0, 1, 6, 7, 4, 5],
    [2, 3, 4, 5, 6, 7],
    [8, 9, 0, 1, 2, 3],
    [4, 5, 6, 7, 8, 9],
  ],
}

export function arrange(synth: Synth, id: SongId) {
  const beats = Math.round(sceneSeconds / synth.beat)
  if (beats !== 8 && beats !== 10 && beats !== 12) throw new Error('Missing score arrangement')
  const quiet = id === 'bloom' || id === 'orbit'
  const total = maxScenes * beats
  const plan = bars[beats]
  for (const [part, section] of plan.entries()) {
    const offset = part * 2 * beats
    const breakdown = part === 2
    function place(beat: number, play: (at: number) => void) {
      for (const [i, source] of section.entries()) {
        if (source === Math.floor(beat / 4)) play(offset + i * 4 + (beat % 4))
      }
    }
    scores[id]({
      note(voice, beat, length, pitch, volume, pan = 0) {
        place(beat, (at) => {
          const lead = pitch >= 66 && voice !== 'pad'
          const softer = breakdown && (voice === 'drive' || voice === 'bass')
          const tone =
            breakdown && lead ? 'electric' : part === 3 && voice === 'brass' ? 'string' : voice
          const width = part % 2 ? -pan : pan
          synth.note(tone, at, length, pitch, volume * (softer ? 0.51 : 1), width)
          if (!lead || length < 0.3) return
          if (part === 1 || part === 4)
            synth.note('glass', at + 0.75, length * 0.74, pitch - 12, volume * 0.34, -width - 0.16)
          if (part === 5 && at < total - 2)
            synth.note('pad', at, length + 0.51, pitch - 12, volume * 0.34, -width)
        })
      },
      hit(voice, beat, volume, pan = 0) {
        place(beat, (at) => {
          if (at > total - 1.5) return
          if (breakdown && ['open', 'snare', 'clap', 'crash'].includes(voice)) return
          const intro = part === 0 && at < 4 && voice !== 'kick'
          const soft = breakdown || intro
          synth.hit(voice, at, volume * (soft ? 0.45 : 1), part % 2 ? -pan : pan)
        })
      },
    })
    if (part > 0) synth.hit('crash', offset, quiet ? 0.041 : 0.115)
    if (part > 0 && part !== 2) synth.hit('rise', offset - 1.5, quiet ? 0.064 : 0.12)
    if (part === 3 || part === 4) {
      for (let n = 0; n < 2 * beats; n += 2) {
        synth.hit('shaker', offset + n + 0.75, quiet ? 0.04 : 0.082, -0.55)
        synth.hit('rim', offset + n + 1.75, quiet ? 0.025 : 0.061, 0.46)
      }
    }
  }
  if (!quiet) {
    for (let i = 0; i < 8; ++i)
      synth.hit('snare', 10 * beats - 2 + i / 4, 0.045 + i * 0.021, i % 2 ? -0.24 : 0.24)
    synth.hit('kick', total - 2, 0.49)
    synth.hit('crash', total - 2, 0.19)
  }
}
