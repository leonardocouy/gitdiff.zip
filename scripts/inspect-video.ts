import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

export function inspectVideo(path: string) {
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
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', path, '-f', 'null', '-'])
}
if (import.meta.main) inspectVideo(process.argv[2]!)
