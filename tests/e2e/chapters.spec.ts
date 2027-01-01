import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import sharp from 'sharp'
import { test } from '../fixtures/director'
import { openReview } from '../fixtures/profile'

test('left and right steps stay on the current story and update the clip before playback', async ({
  page,
}) => {
  const posts: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST') posts.push(req.url())
  })
  await page.goto('/example')
  const next = page.getByRole('button', { name: 'Next scene', exact: true })
  const previous = page.getByRole('button', { name: 'Previous scene' })
  await expect(page.getByRole('button', { name: 'Export scene 1', exact: true })).toBeEnabled()
  await next.click()
  await expect(page.locator('#scene-label')).toHaveText('Active days')
  await expect(page.getByRole('button', { name: 'Export scene 2', exact: true })).toBeEnabled()
  await expect(page.locator('audio')).toHaveJSProperty('paused', true)
  await next.press('ArrowRight')
  await expect(page.locator('#scene-label')).toHaveText('Streak')
  await previous.click()
  await expect(page.locator('#scene-label')).toHaveText('Active days')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#scene-label')).toHaveText('Opening')
  await page.getByText('Video transcript').click()
  await page.getByRole('button', { name: /Scene 10.*Breakout/ }).click()
  await expect(page.locator('#scene-label')).toHaveText('Breakout')
  await expect(page.getByRole('button', { name: 'Export scene 10', exact: true })).toBeEnabled()
  await page.getByRole('slider').press('End')
  await expect(page.locator('#scene-label')).toHaveText('Skyline')
  await page.getByRole('button', { name: 'Replay from start' }).click()
  await expect(page.locator('#scene-label')).toHaveText('Opening')
  expect(posts).toEqual([])
})

test('a tap while playing jumps to the same beat in the music and continues automatically', async ({
  page,
}) => {
  await page.goto('/example')
  await page.getByRole('button', { name: 'Mute', exact: true }).click()
  await page.getByRole('button', { name: 'Play muted' }).click()
  const audio = page.locator('audio')
  const time = () => audio.evaluate((el: HTMLAudioElement) => el.currentTime)
  await expect.poll(time).toBeGreaterThan(0.05)
  const box = (await page.locator('.movie').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.86, box.y + box.height * 0.41)
  await expect(page.locator('#scene-label')).toHaveText('Active days')
  await expect.poll(time).toBeGreaterThan(4.8)
  expect(await time()).toBeLessThan(6.3)
  await expect(audio).toHaveJSProperty('muted', true)
  await expect(page.locator('#scene-label')).toHaveText('Streak', { timeout: 6800 })
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await expect(page.locator('#scene-save')).toHaveText('Export scene 3')
})

test('a new calendar resets navigation and a scrub updates the current scene', async ({ page }) => {
  await openReview(page)
  await page.getByRole('slider').press('End')
  await expect(page.locator('#scene-label')).toHaveText('Skyline')
  await page.getByRole('button', { name: 'Change year' }).click()
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.locator('#scene-label')).toHaveText('Opening')
  await expect(page.locator('#scene-save')).toHaveText('Export scene 1')
  await page.getByRole('slider').press('ArrowRight')
  await expect(page.locator('#scene-label')).toHaveText('Opening')
})

test('a phone without H.264 can save the selected scene as a full-resolution still', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'VideoEncoder', { value: undefined }),
  )
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' || r.url().includes('.m4a') || r.url().includes('/mp4.'))
      requests.push(r.url())
  })
  await page.goto('/example')
  await page.getByText('Video transcript').click()
  await page.getByRole('button', { name: /Scene 10 / }).click()
  const save = page.getByRole('button', { name: 'Save scene 10 as PNG', exact: true })
  await expect(save).toBeVisible({ timeout: 1500 })
  const pending = page.waitForEvent('download')
  await save.click()
  const download = await pending
  expect(download.suggestedFilename()).toEqual('gitdiff-2025-scene-10.png')
  expect(new URL(download.url()).origin).toBe(new URL(page.url()).origin)
  const image = await readFile(await download.path())
  expect(image.readUInt32BE(16)).toBe(1080)
  expect(image.readUInt32BE(20)).toBe(1920)
  const preview = await page
    .locator('#film')
    .evaluate((c: HTMLCanvasElement) => c.toDataURL().split(',')[1])
  const pixels = (png: Buffer) => sharp(png).ensureAlpha().raw().toBuffer()
  const expected = await pixels(Buffer.from(preview!, 'base64'))
  expect((await pixels(image)).equals(expected)).toBe(true)
  const second = page.waitForEvent('download')
  await save.click()
  const repeat = await second
  expect(repeat.suggestedFilename()).toBe(download.suggestedFilename())
  expect((await pixels(await readFile(await repeat.path()))).equals(expected)).toBe(true)
  expect(requests).toEqual([])
})

test('the comparison image works without playback, a video encoder or an extra request', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'VideoEncoder', { value: undefined }),
  )
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' || r.url().includes('.m4a') || r.url().includes('/mp4.'))
      requests.push(r.url())
  })
  await page.goto('/example')
  await page.getByText('Check the numbers').click()
  const table = page.getByRole('table', { name: /2024.*2025/ })
  await expect(table.getByRole('row', { name: 'Code reviews 155 316' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Fixes by title 19 83' })).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save comparison PNG' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('gitdiff-2024-2025.png')
  expect(new URL(download.url()).origin).toBe(new URL(page.url()).origin)
  const png = await readFile(await download.path())
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920])
  await expect(page.locator('#scene-label')).toHaveText('Opening')
  expect(requests).toEqual([])
})

test('the local ZIP contains three correctly sized sets of share cards without audio or inference', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' || /\.m4a|\/mp4\./.test(request.url())) sent.push(request.url())
  })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'VideoEncoder', { value: undefined }),
  )
  await page.goto('/example')
  await expect(page.locator('#previews canvas')).toHaveCount(0)
  await page.locator('#cards summary').click()
  await expect(page.getByRole('img', { name: /294 active days/ })).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download ZIP' }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe('gitdiff-2025.zip')
  const path = await file.path()
  const files = execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }).trim().split('\n')
  const sizes = { story: [1080, 1920], feed: [1080, 1350], wide: [1200, 630] }
  expect(files).toHaveLength(9)
  for (const [format, size] of Object.entries(sizes)) {
    for (const part of ['01-cover', '02-activity', '03-closing']) {
      const name = format + '/' + part + '.png'
      expect(files).toContain(name)
      const png = execFileSync('unzip', ['-p', path, name])
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(size)
    }
  }
  expect(sent).toEqual([])
})
