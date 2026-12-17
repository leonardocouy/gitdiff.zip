import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

import { audioPath, type Soundtrack } from '../src/story/styles'

function decodedAudio(path: string) {
  return execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      path,
      '-map',
      '0:a:0',
      '-t',
      '15',
      '-c:a',
      'pcm_s16le',
      '-f',
      'hash',
      '-',
    ],
    { encoding: 'utf8' },
  ).trim()
}

export function inspectVideo(path: string, track?: Soundtrack) {
  const file = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], {
      encoding: 'utf8',
    }),
  )
  const [video, audio] = file.streams
  assert.equal(video.codec_name, 'h264')
  assert.equal(video.width, 1080)
  assert.equal(video.height, 1920)
  assert.match(video.pix_fmt, /^yuvj?420p$/)
  if (video.pix_fmt === 'yuvj420p') assert.equal(video.color_range, 'pc')
  assert.equal(Number(video.nb_frames), 450)
  assert.equal(video.avg_frame_rate, '30/1')
  assert.equal(audio.codec_name, 'aac')
  assert.equal(audio.channels, 2)
  assert.equal(Number(audio.sample_rate), 48000)
  for (const track of [video, audio, file.format])
    assert.ok(
      Math.abs(Number(track.duration) - 15) < 0.001,
      'unexpected duration ' + track.duration,
    )
  if (track)
    assert.equal(
      decodedAudio(path),
      decodedAudio('public' + audioPath(track)),
      'Exported audio differs from ' + track,
    )
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', path, '-f', 'null', '-'])
}
if (import.meta.main) inspectVideo(process.argv[2]!)
