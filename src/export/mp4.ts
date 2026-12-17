import {
  BufferSource,
  BufferTarget,
  CanvasSource,
  canEncodeVideo,
  EncodedAudioPacketSource,
  EncodedPacketSink,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
  Quality,
} from 'mediabunny'
import { createRenderer } from '../story/render'
import { audioPath, type Style, type Soundtrack } from '../story/styles'
import { duration, fps, frames, height, width } from '../story/timeline'
import type { Story } from '../story/compose'

export async function exportMovie(
  story: Story,
  style: Style,
  soundtrack: Soundtrack,
  signal: AbortSignal,
  onFrame: (frame: number) => void,
) {
  const quality = new Quality({ bitrate: 8_000_000 })
  if (
    typeof VideoEncoder === 'undefined' ||
    !(await canEncodeVideo('avc', { width, height, frameRate: fps, quality }))
  ) {
    throw new DOMException(
      'This browser can preview the video but cannot save H.264. Try a current version of Chrome or Safari.',
      'NotSupportedError',
    )
  }
  signal.throwIfAborted()
  const response = await fetch(audioPath(soundtrack), { signal })
  if (!response.ok) throw new Error('The sound mix could not load.')
  const input = new Input({
    formats: [MP4],
    source: new BufferSource(await response.arrayBuffer()),
  })
  const canvas = document.createElement('canvas')
  const drawFrame = createRenderer(canvas, story, style)
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  try {
    const track = await input.getPrimaryAudioTrack()
    const decoderConfig = await track?.getDecoderConfig()
    if (!track || !decoderConfig) throw new Error('Missing audio track')
    const video = new CanvasSource(canvas, { codec: 'avc', quality })
    const audio = new EncodedAudioPacketSource('aac')
    output.addVideoTrack(video, { frameRate: fps })
    output.addAudioTrack(audio, { decoderConfig })
    await output.start()
    const packets = new EncodedPacketSink(track).packets()
    let next = await packets.next()
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      drawFrame(i)
      await video.add(i / fps, 1 / fps)
      while (!next.done && next.value.timestamp < (i + 1) / fps) {
        // The last AAC packet extends beyond the edit list. Keep its samples aligned with the last frame.
        const packet = next.value
        const end = packet.timestamp + packet.duration
        await audio.add(
          end > duration ? packet.clone({ duration: duration - packet.timestamp }) : packet,
          { decoderConfig },
        )
        next = await packets.next()
      }
      if (i % 5 === 0) onFrame(i + 1)
    }
    video.close()
    audio.close()
    await output.finalize()
    signal.throwIfAborted()
    if (!target.buffer) throw new Error('The video file is empty')
    return new File([target.buffer], 'github-wrapped-' + story.year + '-' + style.id + '.mp4', {
      type: 'video/mp4',
    })
  } finally {
    input.dispose()
    canvas.width = canvas.height = 0
    if (output.state === 'started') await output.cancel()
  }
}
