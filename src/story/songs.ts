export const defaultSong = {
  id: 'rally',
  track: 'Full Tilt',
  genre: 'Drum & bass',
  bpm: 150,
} as const

export const songs = [
  defaultSong,
  { id: 'skyline', track: 'Green Lights', genre: 'Synth pop', bpm: 125 },
  { id: 'radar', track: 'Sweep', genre: 'Electro', bpm: 125 },
  { id: 'arcade', track: 'New High', genre: 'Chiptune', bpm: 125 },
  { id: 'vinyl', track: 'Side A', genre: 'Funk', bpm: 100 },
  { id: 'orbit', track: 'Night Flight', genre: 'Ambient', bpm: 125 },
  { id: 'weekend', track: 'Call Back', genre: 'Synth pop', bpm: 125 },
  { id: 'bloom', track: 'First Light', genre: 'Acoustic', bpm: 100 },
] as const
export type SongId = (typeof songs)[number]['id']
export type Soundtrack = SongId | 'effects'
export const audioPath = (id: Soundtrack) =>
  id === 'effects' ? '/story.m4a' : '/music/' + id + '.m4a'
