import { test, expect } from '@playwright/test'
import { ownerFile } from '../fixtures/profile'

test('the example waits for a gesture, plays music and keeps sound in sync', async ({ page }) => {
  const audioRequests: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('.m4a')) audioRequests.push(req.url())
  })
  await page.goto('/example#orbit')
  await expect(page.getByRole('radio', { name: 'Orbit' })).toBeChecked()
  await expect(page.getByLabel('Soundtrack')).toHaveValue('orbit')
  await expect(page.getByRole('radio')).toHaveCount(6)
  expect(audioRequests).toEqual([])
  await page.getByRole('button', { name: 'Play with music' }).click()
  const audio = page.locator('audio')
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeGreaterThan(0.12)
  await expect(audio).toHaveJSProperty('muted', false)
  await expect(audio).toHaveAttribute('src', '/music/orbit.m4a')
  await page.getByRole('button', { name: 'Mute', exact: true }).click()
  await expect(audio).toHaveJSProperty('muted', true)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await page.getByRole('slider').press('End')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '15 of 15 seconds')
  await page.getByRole('button', { name: 'Unmute', exact: true }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeLessThan(2)
})
test('changes style and music independently without exposing a calendar in the URL', async ({
  page,
}) => {
  await page.goto('/example')
  await page.getByRole('radio', { name: 'Arcade' }).check()
  await expect(page.getByLabel('Soundtrack')).toHaveValue('arcade')
  await expect(page).toHaveURL(/\/example#arcade$/)
  await page.getByLabel('Soundtrack').selectOption('vinyl')
  await page.getByRole('button', { name: 'Play with music' }).click()
  const audio = page.locator('audio')
  await expect(audio).toHaveAttribute('src', '/music/vinyl.m4a')
  await page.getByRole('radio', { name: 'Bloom' }).check()
  await expect(audio).toHaveAttribute('src', '/music/bloom.m4a')
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeGreaterThan(0.12)
  await page.getByLabel('Soundtrack').selectOption('effects')
  await expect(audio).toHaveAttribute('src', '/story.m4a')
  await page.getByText('Video transcript').click()
  await expect(page.getByText(/One petal/)).toContainText('294 days out of 365')
  await expect(
    page.getByRole('img', { name: 'GitHub year in review' }),
  ).toHaveAccessibleDescription(/One petal/)
  await expect(page.getByRole('main')).not.toContainText('One green square.')
})

test('carries a custom mix into a local video and resets only the calendar', async ({ page }) => {
  await page.goto('/example#bloom')
  await page.getByLabel('Soundtrack').selectOption('rally')
  await page.getByRole('link', { name: 'Make my video' }).click()
  await expect(page).toHaveURL(/\/#bloom\/rally$/)
  await page.getByRole('button', { name: 'Import my calendar' }).click()
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const file = page.getByLabel('Calendar file')
  const make = page.getByRole('button', { name: 'Make my video' })
  await file.setInputFiles(ownerFile)
  await make.click()
  await expect(page.getByRole('radio', { name: 'Bloom' })).toBeChecked()
  await expect(page.getByLabel('Soundtrack')).toHaveValue('rally')
  await page.getByRole('radio', { name: 'Orbit' }).check()
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(file).toHaveValue('')
  await file.setInputFiles(ownerFile)
  await make.click()
  await expect(page.getByRole('radio', { name: 'Orbit' })).toBeChecked()
  await expect(page.getByLabel('Soundtrack')).toHaveValue('orbit')
})
