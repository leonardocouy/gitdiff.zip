import { expect } from '@playwright/test'
import { test } from '../fixtures/director'
test('the example waits for a gesture, plays music and keeps sound in sync', async ({ page }) => {
  const audioRequests: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('.m4a')) audioRequests.push(req.url())
  })
  await page.goto('/example#orbit')
  await expect(page.locator('#save')).toBeEnabled()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await expect(page.getByRole('combobox')).toHaveCount(0)
  expect(audioRequests).toEqual([])
  await page.getByRole('button', { name: 'Play with music' }).click()
  const audio = page.locator('audio')
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeGreaterThan(0.12)
  await expect(audio).toHaveJSProperty('muted', false)
  expect(audioRequests.map((url) => new URL(url).pathname)).toEqual(['/music/rally.m4a'])
  await page.getByRole('button', { name: 'Mute', exact: true }).click()
  await expect(audio).toHaveJSProperty('muted', true)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await page.getByRole('slider').press('End')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '58 of 58 seconds')
  await page.getByRole('button', { name: 'Unmute', exact: true }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeLessThan(2)
})

test('a temporary music failure can resume the chosen scene without a reload', async ({ page }) => {
  await page.route('**/music/rally.m4a', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('/example')
  await page.getByRole('button', { name: 'Next scene', exact: true }).click()
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await play.click()
  await expect(page.getByRole('status', { name: 'Video status' })).toContainText(
    'The video didn’t play',
  )
  await play.click()
  await expect
    .poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(4.9)
  await expect(page.getByRole('status', { name: 'Video status' })).toBeEmpty({ timeout: 1000 })
  await expect(page.locator('#scene-label')).toHaveText('Active days')
})
