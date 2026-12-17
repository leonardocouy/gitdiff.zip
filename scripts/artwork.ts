import { chromium } from '@playwright/test'
import { site } from '../src/config/site'
import { styles, posterPath } from '../src/story/styles'
import { theme } from '../src/story/theme'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ baseURL: process.env.BASE_URL, reducedMotion: 'reduce' })
  await page.goto('/example')
  await page.getByRole('button', { name: 'Save MP4' }).waitFor()
  await page.locator('#save:enabled').waitFor()
  for (const style of styles) {
    await page.getByRole('radio', { name: style.name }).check()
    await page.getByRole('slider').press('End')
    await page.locator('#poster').waitFor({ state: 'hidden' })
    const { cover, thumb } = await page.evaluate(({ id }) => {
      const frame = document.querySelector('canvas')!
      const poster = document.createElement('canvas')
      poster.width = 720
      poster.height = 1280
      const p = poster.getContext('2d')!
      p.imageSmoothingQuality = 'high'
      p.drawImage(frame, 0, 0, 720, 1280)
      const cover = poster.toDataURL('image/webp', 0.94)
      poster.width = poster.height = 160
      p.imageSmoothingQuality = 'high'
      const edge = id === 'rally' ? 776 : 900
      const start = id === 'skyline' ? 926 : id === 'rally' ? 961 : 852
      p.drawImage(frame, (1080 - edge) / 2, start, edge, edge, 0, 0, 160, 160)
      return { cover, thumb: poster.toDataURL('image/webp', 0.9) }
    }, style)
    await Bun.write('public' + posterPath(style.id), Buffer.from(cover.split(',')[1]!, 'base64'))
    await Bun.write(
      'public/posters/' + style.id + '-thumb.webp',
      Buffer.from(thumb.split(',')[1]!, 'base64'),
    )
  }
  await page.getByRole('radio', { name: 'Skyline' }).check()
  await page.getByRole('slider').press('End')
  await page.locator('#poster').waitFor({ state: 'hidden' })
  const social = await page.evaluate(
    async ({ name, theme }) => {
      await document.fonts.ready
      const frame = document.querySelector('canvas')!
      const hero = document.createElement('canvas')
      hero.width = 1200
      hero.height = 630
      const c = hero.getContext('2d')!
      c.fillStyle = theme.background
      c.fillRect(0, 0, 1200, 630)
      c.fillStyle = '#26362f'
      for (let x = 700; x < 1200; x += 23) for (let y = 8; y < 630; y += 23) c.fillRect(x, y, 3, 3)
      const mark = document.querySelector<HTMLImageElement>('.brand img')!
      await mark.decode()
      c.drawImage(mark, 82, 66, 40, 40)
      c.fillStyle = theme.ink
      c.font = '720 30px StoryInter'
      c.letterSpacing = '-1.4px'
      c.fillText(name, 136, 98)
      c.font = '740 94px StoryInter'
      c.letterSpacing = '-5.4px'
      c.fillText('Your year', 80, 250)
      c.fillText('on GitHub,', 80, 350)
      c.fillStyle = theme.bright
      c.fillText('in 15 seconds.', 80, 450)
      c.font = '500 23px StoryMono'
      c.letterSpacing = '0px'
      c.fillStyle = theme.gray
      c.fillText('1080 × 1920  /  MP4', 85, 550)
      c.beginPath()
      c.roundRect(775, 30, 321, 570, 24)
      c.lineWidth = 3
      c.strokeStyle = '#304e3d'
      c.stroke()
      c.clip()
      c.imageSmoothingQuality = 'high'
      c.drawImage(frame, 775, 30, 321, 570)
      return hero.toDataURL('image/png')
    },
    { name: site.name, theme },
  )
  await Bun.write('public/social.png', Buffer.from(social.split(',')[1]!, 'base64'))
} finally {
  await browser.close()
}
