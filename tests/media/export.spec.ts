import { execFileSync } from 'node:child_process'
import { expect, type Page, type TestInfo } from '@playwright/test'
import { test, mockDirector } from '../fixtures/director'
import { ownerFile, fileOf } from '../fixtures/profile'
import { defaultSong } from '../../src/story/songs'
import { exampleInsights } from '../../src/story/example'
import type { Decision } from '../../src/story/director'
import { movieRange, sceneFrames, fps } from '../../src/story/timeline'
import { inspectVideo } from '../../scripts/inspect-video'

async function comparePreview(page: Page, path: string, range: ReturnType<typeof movieRange>) {
  const frames =
      range.frames === sceneFrames
        ? [0, 1, 72, 142, 143]
        : [45, sceneFrames - 1, sceneFrames, Math.floor(range.frames * 0.75), range.frames - 10],
    width = 1080,
    height = 1920
  const decoded = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      path,
      '-an',
      '-vf',
      "select='" + frames.map((n) => 'eq(n,' + n + ')').join('+') + "'",
      '-fps_mode',
      'passthrough',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { maxBuffer: 40_000_000 },
  )
  expect(decoded.length).toBe(frames.length * width * height * 3)
  for (const [index, n] of frames.entries()) {
    await page.getByRole('slider').evaluate((input: HTMLInputElement, frame) => {
      input.value = String(frame / 30)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, range.start + n)
    await expect(page.locator('#film')).toHaveAttribute('aria-busy', 'false')
    const sample = await page.locator('#film').evaluate((film: HTMLCanvasElement) => {
      const { width, height } = film
      const pixels = film.getContext('2d')!.getImageData(0, 0, width, height).data
      const channels: number[] = []
      for (let y = 6; y < height; y += 12)
        for (let x = 6; x < width; x += 12) {
          const i = (y * width + x) * 4
          channels.push(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!)
        }
      return btoa(String.fromCharCode(...channels))
    })
    const rgb = Buffer.from(sample, 'base64')
    let delta = 0,
      large = 0,
      i = 0
    for (let y = 6; y < height; y += 12)
      for (let x = 6; x < width; x += 12) {
        const k = ((index * height + y) * width + x) * 3
        for (let j = 0; j < 3; j++) {
          const diff = Math.abs(rgb[i++]! - decoded[k + j]!)
          delta += diff
          if (diff > 32) large++
        }
      }
    expect(delta / rgb.length, 'Mean channel difference at frame ' + n).toBeLessThan(5)
    expect(large / rgb.length, 'Large channel changes at frame ' + n).toBeLessThan(0.04)
  }
}

async function save(page: Page, testInfo: TestInfo, song: Decision['song']) {
  await page.getByRole('button', { name: 'Save full MP4' }).click()
  const link = page.getByRole('link', { name: 'Download MP4' })
  await link.waitFor({ timeout: 135000 })
  const download = page.waitForEvent('download')
  await link.click()
  const file = await download
  expect(file.suggestedFilename()).toBe('gitdiff-2025.mp4')
  const path = testInfo.outputPath(song + '.mp4')
  await file.saveAs(path)
  const range = {
    start: 0,
    frames: Math.round(Number(await page.getByRole('slider').getAttribute('max')) * fps),
  }
  inspectVideo(path, song, range)
  await comparePreview(page, path, range)
}

test('cancel a render, retry, and compare the complete example with its preview', async ({
  page,
}, info) => {
  test.setTimeout(180000)
  await page.goto('/example')
  const start = page.getByRole('button', { name: 'Save full MP4' })
  await start.click()
  await expect
    .poll(async () => Number(await page.getByRole('progressbar').getAttribute('value')), {
      timeout: 20000,
    })
    .toBeGreaterThan(100)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(start).toBeEnabled()
  await save(page, info, defaultSong.id)
})

const choices = [
  { favorite: 'languages', surprise: 'guest', song: 'arcade' },
  { favorite: 'projects', surprise: 'repair', song: 'radar' },
  { favorite: 'languages', surprise: 'duet', song: 'vinyl' },
  { favorite: 'weekendActivity', surprise: 'weekend', song: 'weekend' },
  { favorite: 'projects', surprise: 'streak', song: 'skyline' },
  { favorite: 'month', surprise: 'review', song: 'orbit' },
  { favorite: 'languages', surprise: 'breakout', song: 'bloom' },
] as const
for (const choice of choices) {
  test(
    'exports ' + choice.surprise + ' with ' + choice.song + ' without requesting a second decision',
    async ({ page }, info) => {
      test.setTimeout(180000)
      const edits: string[] = []
      page.on('request', (r) => {
        if (r.url().endsWith('/api/direct')) edits.push(r.url())
      })
      await mockDirector(page, choice)
      const data = JSON.parse(ownerFile.buffer.toString())
      data.insights = exampleInsights
      data.extras = {
        commits: 3200,
        repos: 24,
        opened: 366,
        reviews: 412,
        issues: 8,
        restricted: 0,
      }
      await page.goto('/')
      await page.getByLabel('Year', { exact: true }).selectOption('2025')
      await page.getByLabel('Calendar file').setInputFiles(fileOf(data))
      await page.getByRole('button', { name: 'Unzip my year' }).click()
      await save(page, info, choice.song)
      expect(edits).toHaveLength(1)
      await page.getByRole('button', { name: 'Change year' }).click()
      await expect(page.getByRole('link', { name: 'Download MP4' })).toHaveCount(0)
    },
  )
}

test('isolated clips match the beginning, middle and last cuts with music and reusable downloads', async ({
  page,
}, info) => {
  test.setTimeout(180000)
  await page.goto('/example')
  const tracks: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('.m4a')) tracks.push(new URL(r.url()).pathname)
  })
  await page.getByText('Video transcript').click()
  for (const scene of [1, 5, 6, 7, 8, 9, 10, 12]) {
    await page
      .getByRole('button', {
        name: new RegExp('Go to scene ' + String(scene).padStart(2, '0') + ' '),
      })
      .click()
    await page.getByRole('button', { name: 'Save scene ' + scene, exact: true }).click()
    const link = page.getByRole('link', { name: 'Download scene ' + scene, exact: true })
    await link.waitFor({ timeout: 30000 })
    const pending = page.waitForEvent('download')
    await link.click()
    const file = await pending
    expect(file.suggestedFilename()).toBe(
      'gitdiff-2025-scene-' + String(scene).padStart(2, '0') + '.mp4',
    )
    const path = info.outputPath('scene-' + scene + '.mp4')
    await file.saveAs(path)
    const range = movieRange(12, scene - 1)
    inspectVideo(path, 'rally', range)
    await comparePreview(page, path, range)
  }
  await page.getByRole('button', { name: /Go to scene 10 / }).click()
  await expect(page.getByRole('link', { name: 'Download scene 10' })).toBeVisible()
  expect(tracks).toEqual(['/music/rally.m4a'])
  await expect(page.getByRole('button', { name: 'Save full MP4' })).toBeEnabled()
})

test('a single active date exports only its four scenes with no trailing music', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const calendar = JSON.parse(ownerFile.buffer.toString())
  calendar.totalContributions = 1
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      const visible = day.date === '2025-12-18'
      day.contributionCount = Number(visible)
      day.contributionLevel = visible ? 'FIRST_QUARTILE' : 'NONE'
    }
  }
  await page.goto('/')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await page.getByLabel('Calendar file').setInputFiles(fileOf(calendar))
  await page.getByRole('button', { name: 'Unzip my year' }).click()
  await expect(page.locator('#counter')).toHaveText('1 / 4')
  await expect(page.getByRole('slider')).toHaveAttribute('max', '19.2')
  await save(page, info, defaultSong.id)
})
