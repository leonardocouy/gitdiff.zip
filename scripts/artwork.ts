import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { fps, stillFrame } from '../src/story/timeline'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ baseURL: process.env.BASE_URL, reducedMotion: 'reduce' })
  await page.goto('/example')
  await page.getByRole('button', { name: 'Export full MP4' }).waitFor()
  await page.locator('#save:enabled').waitFor()
  const still = () =>
    page.evaluate(() => {
      const frame = document.querySelector('canvas')!
      const poster = document.createElement('canvas')
      poster.width = 720
      poster.height = 1280
      const p = poster.getContext('2d')!
      p.imageSmoothingQuality = 'high'
      p.drawImage(frame, 0, 0, 720, 1280)
      return poster.toDataURL()
    })
  const slider = page.getByRole('slider')
  await slider.evaluate((input: HTMLInputElement, t) => {
    input.value = String(t)
    input.dispatchEvent(new Event('input'))
  }, stillFrame / fps)
  await page.locator('#poster').waitFor({ state: 'hidden' })
  const opening = await still()
  await sharp(Buffer.from(opening.split(',')[1]!, 'base64'))
    .webp({ lossless: true, effort: 6 })
    .toFile('public/opening.webp')
} finally {
  await browser.close()
}
