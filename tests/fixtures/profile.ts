import { exampleDays } from '../../src/story/example'
import { summarize } from '../../src/calendar/summarize'
import { yearRange } from '../../src/calendar/validate'
import type { Page } from '@playwright/test'

export const days = exampleDays()
export const profile = { days, total: summarize(days).total, range: yearRange(2025) }

export function fileOf(data: unknown) {
  return {
    name: 'calendar.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  }
}
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']
export const ownerFile = fileOf({
  totalContributions: profile.total,
  weeks: Array.from({ length: Math.ceil(days.length / 7) }, (_, index) => ({
    contributionDays: days.slice(index * 7, index * 7 + 7).map((day) => ({
      date: day.date,
      contributionCount: day.count,
      contributionLevel: levels[day.level],
    })),
  })),
})

export async function enterProfile(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Use my username' }).click()
  await page.getByLabel('GitHub username').fill('octocat')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
}
export async function openReview(page: Page) {
  await page.route('**/api/calendar', (route) => route.fulfill({ json: profile }))
  await enterProfile(page)
  await page.getByRole('button', { name: 'Create my video' }).click()
}
