import { duration, sceneSeconds } from '../../src/story/timeline'

const tau = 2 * Math.PI
const rate = 48000
const frames = rate * duration
const chapter = rate * sceneSeconds
const { sin, exp, tanh, min, max, pow } = Math
type Instrument =
  | 'pad'
  | 'electric'
  | 'bass'
  | 'glass'
  | 'string'
  | 'lead'
  | 'chip'
  | 'reed'
  | 'brass'
  | 'drive'
type Hit = 'kick' | 'snare' | 'clap' | 'hat' | 'open' | 'shaker' | 'crash' | 'rise' | 'rim'

function timbre(kind: Instrument, t: number, p: number) {
  switch (kind) {
    case 'pad':
      return (
        (sin(p + 0.2 * sin(4 * t)) + sin(p * 1.004) + sin(p * 0.997) + 0.15 * sin(p * 2.003)) * 0.39
      )
    case 'electric':
      return (
        (sin(p + 1.45 * exp(-6 * t) * sin(p * 2 + 0.2)) +
          0.21 * sin(p * 2.002) +
          0.08 * sin(p * 3.994)) *
        exp(-2.7 * t)
      )
    case 'bass':
      return (
        tanh(1.4 * sin(p) + 0.44 * sin(p * 2) + 0.28 * sin(p * 3 + 0.5) + 0.15 * sin(p * 4)) *
        exp(-1.6 * t)
      )
    case 'glass':
      return (
        (sin(p) +
          0.34 * sin(p * 2.01) * exp(-3.7 * t) +
          0.1 * sin(p * 4.04) +
          0.06 * sin(p * 5.3) * exp(-8 * t)) *
        exp(-3.15 * t)
      )
    case 'string':
      return (
        (sin(p + 0.22 * sin(p * 2) * exp(-7 * t)) +
          0.43 * sin(p * 2.001 + 0.31) +
          0.2 * sin(p * 3.005) * exp(-4 * t) +
          0.12 * sin(p * 4.005) * exp(-8 * t)) *
        exp(-3.3 * t)
      )
    case 'lead':
      return (
        (sin(p + 0.24 * exp(-4 * t) * sin(p * 3)) +
          sin(p * 1.006 + 0.1) +
          0.42 * sin(p * 2.01) +
          0.15 * sin(p * 3)) *
        exp(-1.1 * t) *
        0.49
      )
    case 'chip':
      return 0.85 * (sin(p) + sin(3 * p) / 3 + sin(5 * p) / 5 + sin(7 * p) / 7 + sin(9 * p) / 9)
    case 'reed':
      return (sin(p + 0.075 * sin(34 * t)) + 0.24 * sin(2 * p + 0.1) + 0.22 * sin(p * 3)) * 0.91
    case 'brass':
      return (
        tanh(
          (sin(p) +
            sin(p * 1.005) +
            0.58 * sin(p * 1.997) +
            0.38 * sin(p * 3) +
            0.21 * sin(p * 4)) *
            0.68,
        ) * exp(-1.6 * t)
      )
    case 'drive':
      return (
        tanh(
          1.42 * sin(p + 0.52 * sin(p * 2 + 0.2)) +
            sin(p * 1.014) +
            0.46 * sin(p * 2) +
            0.23 * sin(p * 4),
        ) * exp(-1.2 * t)
      )
  }
}

export class Synth {
  private left = new Float32Array(frames)
  private right = new Float32Array(frames)
  private space = new Float32Array(frames)
  private kickGain = new Float32Array(frames).fill(1)
  private random = 4923253
  readonly beat: number
  constructor(bpm: number) {
    this.beat = 60 / bpm
  }

  private noise() {
    this.random = (Math.imul(this.random, 1664525) + 1013904223) | 0
    return this.random / 2147483648
  }
  note(kind: Instrument, beat: number, len: number, key: number, volume: number, pan = 0) {
    const start = Math.round(beat * this.beat * rate)
    const seconds = len * this.beat
    const hz = 440 * pow(2, (key - 69) / 12)
    const attack =
      kind === 'pad' ? 0.135 : kind === 'reed' ? 0.052 : kind === 'brass' ? 0.017 : 0.005
    const release = min(
      seconds * 0.54,
      kind === 'pad'
        ? 0.4
        : kind === 'chip'
          ? 0.015
          : kind === 'bass' || kind === 'drive'
            ? 0.04
            : 0.13,
    )
    const wet =
      kind === 'bass' || kind === 'drive' ? 0 : kind === 'glass' || kind === 'pad' ? 0.36 : 0.18
    const l = Math.sqrt(1 - pan),
      r = Math.sqrt(1 + pan)
    const end = min(frames, start + Math.round(seconds * rate))
    for (let i = start; i < end; i++) {
      const t = (i - start) / rate
      const gate = max(0, min(1, t / attack, (seconds - t) / release))
      const p = t * hz * tau
      const s = timbre(kind, t, p) * volume * gate
      this.left[i]! += s * l
      this.right[i]! += s * r
      this.space[i]! += s * wet
    }
  }
  hit(kind: Hit, beat: number, volume: number, pan = 0) {
    const start = Math.round(beat * this.beat * rate)
    const length =
      kind === 'kick'
        ? 0.43
        : kind === 'crash'
          ? 1.3
          : kind === 'rise'
            ? this.beat * 1.5
            : kind === 'open'
              ? 0.26
              : kind === 'hat'
                ? 0.067
                : kind === 'shaker'
                  ? 0.13
                  : 0.25
    const end = min(frames, start + Math.round(length * rate))
    let lp = 0,
      bp = 0
    for (let i = start; i < end; i++) {
      const t = (i - start) / rate
      const x = t / length
      const n = this.noise()
      lp += 0.57 * (n - lp)
      bp += 0.14 * (n - bp)
      const high = n - lp
      const mid = lp - bp
      let s: number
      switch (kind) {
        case 'kick':
          s =
            sin(tau * (51 * t + 2.82 * (1 - exp(-53 * t)) + 0.38 * (1 - exp(-450 * t)))) *
              exp(-10 * t) +
            0.17 * high * exp(-215 * t)
          this.kickGain[i] = min(this.kickGain[i]!, 1 - 0.32 * exp(-16 * t))
          break
        case 'snare':
          s =
            sin(tau * (171 * t + 0.75 * (1 - exp(-103 * t)))) * 0.54 * exp(-24 * t) +
            1.55 * mid * exp(-16 * t) +
            0.6 * high * exp(-21 * t)
          break
        case 'clap':
          s =
            mid * (x < 0.18 ? exp(-165 * (t % 0.011)) : exp(-19 * (t - 0.045))) +
            0.28 * high * exp(-15 * t)
          break
        case 'hat':
          s = high * exp(-68 * t)
          break
        case 'open':
          s = high * exp(-13 * t)
          break
        case 'shaker':
          s = high * min(1, t / 0.021) * exp(-32 * t)
          break
        case 'crash':
          s = (high + 0.28 * mid) * exp(-3.1 * t)
          break
        case 'rise':
          s = (high * x + mid) * x * x * min(1, (1 - x) * 20)
          break
        case 'rim':
          s = (sin(tau * 433 * t) + 0.4 * sin(tau * 1284 * t) + 0.9 * mid) * exp(-43 * t)
          break
      }
      s *= volume * max(0, min(1, t * 1450, (length - t) * 230))
      this.left[i]! += s * (1 - pan)
      this.right[i]! += s * (1 + pan)
      this.space[i]! += s * (kind === 'kick' ? 0 : 0.105)
    }
  }
  mix() {
    const out = new Float32Array(frames * 2)
    const delays = [0.0313, 0.0437, 0.0612, 0.0993, this.beat * 0.75, this.beat].map(
      (t) => new Float32Array(Math.round(rate * t)),
    )
    for (let i = 0; i < frames; i++) {
      let l = this.left[i]!,
        r = this.right[i]!
      for (const [index, delay] of delays.entries()) {
        const slot = i % delay.length
        const tail = delay[slot]!
        delay[slot] = this.space[i]! + tail * (index < 4 ? 0.53 : 0.24)
        const gain = index < 4 ? 0.25 : 0.46
        if (index % 2) l += tail * gain
        else r += tail * gain
      }
      const inScene = i % chapter
      // Leave the downbeat clear and let an isolated scene end without a click.
      const fade = min(1, (frames - i) / (rate * 0.38), inScene / 110, (chapter - inScene) / 630)
      const gain = this.kickGain[i]! * fade
      out[i * 2] = tanh(l * gain * 1.25)
      out[i * 2 + 1] = tanh(r * gain * 1.25)
    }
    return out
  }
}
