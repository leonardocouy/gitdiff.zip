import { test as base, type Page } from '@playwright/test'
import { defaultSong } from '../../src/story/songs'
import type { Brief, Decision } from '../../src/story/director'

export function mockDirector(page: Page, pick: Partial<Decision> = {}) {
  return page.route('**/api/direct', (route) => {
    const { surprises, favorites, previousSong } = route.request().postDataJSON() as Brief
    const json: Decision = {
      title: 'Calendar Captain',
      favorite: favorites.languages
        ? 'languages'
        : (Object.keys(favorites)[0] as Decision['favorite']),
      surprise: Object.keys(surprises)[0] as Decision['surprise'],
      tone: 'warm',
      song: previousSong === defaultSong.id ? 'arcade' : defaultSong.id,
      ...pick,
    }
    return route.fulfill({ json })
  })
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await mockDirector(page)
    await use(page)
  },
})
