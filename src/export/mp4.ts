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
import { fps, movieRange, height, width } from '../story/timeline'
import type { Film } from '../story/film'

export async function exportMovie(
  film: Film,
  mix: ArrayBuffer,
  signal: AbortSignal,
  onFrame: (frame: number) => void,
  scene?: number,
) {
  const { start, frames } = movieRange(film.scenes.length, scene)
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
  const input = new Input({
    formats: [MP4],
    source: new BufferSource(mix),
  })
  const canvas = document.createElement('canvas')
  const drawFrame = createRenderer(canvas, film)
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
    const sink = new EncodedPacketSink(track)
    const offset = start / fps
    // Include one AAC overlap packet before the cut. The MP4 edit list hides its negative time.
    const preroll = start ? await sink.getPacket(offset - 1 / decoderConfig.sampleRate) : undefined
    const packets = sink.packets(preroll ?? undefined)
    let next = await packets.next()
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      drawFrame(start + i)
      await video.add(i / fps, 1 / fps)
      while (!next.done && next.value.timestamp < (start + i + 1) / fps) {
        const packet = next.value
        await audio.add(start ? packet.clone({ timestamp: packet.timestamp - offset }) : packet, {
          decoderConfig,
        })
        next = await packets.next()
      }
      if (i % 5 === 0 || i === frames - 1) onFrame(i + 1)
    }
    await packets.return()
    video.close()
    audio.close()
    await output.finalize()
    signal.throwIfAborted()
    if (!target.buffer) throw new Error('The video file is empty')
    return target.buffer
  } finally {
    input.dispose()
    canvas.width = canvas.height = 0
    if (output.state === 'started') await output.cancel()
  }
}
