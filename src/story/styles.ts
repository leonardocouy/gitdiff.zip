export const styles = [
  {
    id: 'skyline',
    name: 'Skyline',
    lead: 'One green square.',
    track: 'Green Lights',
    genre: 'Synth pop',
    bpm: 128,
    typeface: 'StoryInter',
  },
  {
    id: 'orbit',
    name: 'Orbit',
    lead: 'One star.',
    track: 'Night Flight',
    genre: 'Ambient',
    bpm: 128,
    typeface: 'StoryInter',
  },
  {
    id: 'arcade',
    name: 'Arcade',
    lead: 'One pixel.',
    track: 'New High',
    genre: 'Chiptune',
    bpm: 128,
    typeface: 'StoryPixel',
  },
  {
    id: 'vinyl',
    name: 'Vinyl',
    lead: 'One groove.',
    track: 'Side A',
    genre: 'Funk',
    bpm: 96,
    typeface: 'StoryCondensed',
  },
  {
    id: 'bloom',
    name: 'Bloom',
    lead: 'One petal.',
    track: 'First Light',
    genre: 'Acoustic',
    bpm: 96,
    typeface: 'StorySerif',
  },
  {
    id: 'rally',
    name: 'Rally',
    lead: 'One lap.',
    track: 'Full Tilt',
    genre: 'Drum & bass',
    bpm: 160,
    typeface: 'StoryCondensed',
  },
] as const
export type Style = (typeof styles)[number]
export type StyleId = Style['id']
export type Soundtrack = StyleId | 'effects'

export function audioPath(id: Soundtrack) {
  return id === 'effects' ? '/story.m4a' : '/music/' + id + '.m4a'
}
export function styleFor(id: string) {
  return styles.find((style) => style.id === id) ?? styles[0]
}
export const posterPath = (id: StyleId) =>
  id === 'skyline' ? '/example.webp' : '/posters/' + id + '.webp'
