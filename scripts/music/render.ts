import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { songs, audioPath } from '../../src/story/songs'
import { duration } from '../../src/story/timeline'
import { arrange } from './arrange'
import { Synth } from './synth'

await mkdir('public/music', { recursive: true })
for (const style of songs) {
  const synth = new Synth(style.bpm)
  arrange(synth, style.id)
  const withEffects = style.id === 'skyline'
  const mix = withEffects
    ? '[1:a]atempo=1.041667,volume=0.39,adelay=43200:all=1[fx];[0:a][fx]amix=inputs=2:duration=first:normalize=0,'
    : '[0:a]'
  const master =
    'loudnorm=I=-14.5:TP=-1.7:LRA=8,aresample=48000,apad=whole_dur=' +
    duration +
    ',atrim=duration=' +
    duration +
    '[master]'
  execFileSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      'pipe:0',
      ...(withEffects ? ['-i', 'public' + audioPath('effects')] : []),
      '-filter_complex',
      mix + master,
      '-map',
      '[master]',
      '-map_metadata',
      '-1',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      'public' + audioPath(style.id),
    ],
    { input: new Uint8Array(synth.mix().buffer) },
  )
  console.log(style.id, style.track)
}
