import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

import { fps, frames, movieRange, maxScenes } from '../src/story/timeline'
import { audioPath, songs, type Soundtrack } from '../src/story/songs'

type Range = { start: number; frames: number }

function decodedAudio(path: string, start: number, length: number) {
  const samplesPerFrame = 48000 / fps
  return execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      path,
      '-map',
      '0:a:0',
      '-af',
      'atrim=start_sample=' +
        start * samplesPerFrame +
        ':end_sample=' +
        (start + length) * samplesPerFrame,
      '-c:a',
      'pcm_s16le',
      '-f',
      'hash',
      '-',
    ],
    { encoding: 'utf8' },
  ).trim()
}

export function inspectVideo(
  path: string,
  track?: Soundtrack,
  range: Range = { start: 0, frames },
) {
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
  assert.equal(Number(video.nb_frames), range.frames)
  assert.equal(video.avg_frame_rate, '30/1')
  assert.equal(audio.codec_name, 'aac')
  assert.equal(audio.channels, 2)
  assert.equal(Number(audio.sample_rate), 48000)
  for (const track of [video, audio, file.format])
    assert.ok(
      Math.abs(Number(track.duration) - range.frames / fps) < 0.001,
      'unexpected duration ' + track.duration,
    )
  if (track)
    assert.equal(
      decodedAudio(path, 0, range.frames),
      decodedAudio('public' + audioPath(track), range.start, range.frames),
      'Exported audio differs from ' + track,
    )
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', path, '-f', 'null', '-'])
}
if (import.meta.main) {
  const [path, id, number] = process.argv.slice(2)
  assert.ok(path, 'Usage: bun scripts/inspect-video.ts file.mp4 [song [scene]]')
  const track = songs.find((song) => song.id === id)
  assert.ok(!id || track, 'Unknown score')
  const range = movieRange(maxScenes, number === undefined ? undefined : Number(number) - 1)
  inspectVideo(path, track?.id, range)
}
