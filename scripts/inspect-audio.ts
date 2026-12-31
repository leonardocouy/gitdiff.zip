import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { duration } from '../src/story/timeline'
import { songs, audioPath } from '../src/story/songs'

for (const { id } of songs) {
  const path = 'public' + audioPath(id)
  const meta = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path], {
      encoding: 'utf-8',
    }),
  ).streams[0]
  assert.equal(meta.codec_name, 'aac')
  assert.equal(meta.channels, 2)
  assert.equal(meta.sample_rate, '48000')
  assert.ok(Math.abs(Number(meta.duration) - duration) < 0.001)
  const { stderr } = Bun.spawnSync([
    'ffmpeg',
    '-hide_banner',
    '-i',
    path,
    '-af',
    'ebur128=peak=true',
    '-f',
    'null',
    '-',
  ])
  const stats = stderr.toString().split('Summary:').at(-1)!
  const loudness = Number(stats.match(/I:\s+(-?[\d.]+) LUFS/)?.[1])
  const peak = Number(stats.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])
  console.log(id, loudness, 'LUFS', peak, 'dBTP')
  assert.ok(loudness >= -16 && loudness <= -13 && peak <= -0.5, 'Check the level of ' + id)
  const pcm = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', path, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'],
    { maxBuffer: Math.ceil(duration) * 16000 * 4 },
  )
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4)
  for (let second = 0; second < duration; second++) {
    const one = samples.subarray(second * 16000, (second + 1) * 16000)
    const rms = Math.sqrt(one.reduce((sum, v) => sum + v * v, 0) / one.length)
    assert.ok(rms > 0.005, id + ' has a quiet gap at ' + second + ' seconds')
  }
}
