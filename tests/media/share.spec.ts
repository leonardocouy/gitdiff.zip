import { test, mockDirector } from '../fixtures/director'
import { expect } from '@playwright/test'
import { fps } from '../../src/story/timeline'
import { inspectVideo } from '../../scripts/inspect-video'
import { openReview } from '../fixtures/profile'

test('cancelled native sharing preserves the file until the profile changes', async ({
  page,
}, testInfo) => {
  test.setTimeout(150000)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      value: (data: ShareData) => data.files?.[0]?.type === 'video/mp4',
    })
    Object.defineProperty(navigator, 'share', {
      value: (data: ShareData) => {
        if (data.files?.[0]?.type !== 'video/mp4') throw new Error('Missing MP4')
        return Promise.reject(new DOMException('Cancelled', 'AbortError'))
      },
    })
  })
  await mockDirector(page, { song: 'vinyl' })
  await openReview(page)
  await page.getByRole('button', { name: 'Export full MP4' }).click()
  await page
    .getByRole('button', { name: 'Share full video', exact: true })
    .click({ timeout: 90000 })
  const download = page.getByRole('link', { name: 'Download MP4' })
  await expect(download).toBeVisible()
  await expect(page.getByText('Your video is ready.')).toBeVisible()
  const saved = page.waitForEvent('download')
  await download.click()
  const mixed = testInfo.outputPath('custom.mp4')
  await (await saved).saveAs(mixed)
  inspectVideo(mixed, 'vinyl', {
    start: 0,
    frames: Math.round(Number(await page.getByRole('slider').getAttribute('max')) * fps),
  })
  const url = await download.getAttribute('href')
  await page.getByRole('button', { name: 'Next scene', exact: true }).click()
  await page.getByRole('button', { name: 'Export scene 2', exact: true }).click()
  const sceneLink = page.getByRole('link', { name: 'Download scene 2', exact: true })
  await page.getByRole('button', { name: 'Share scene 2' }).click({ timeout: 30000 })
  await expect(page.getByRole('status', { name: 'Video status' })).toHaveText('Scene 2 is ready.')
  await expect(sceneLink).toHaveAttribute('download', 'gitdiff-2025-scene-02.mp4')
  const sceneURL = await sceneLink.getAttribute('href')
  expect(sceneURL).not.toBe(url)
  await page.getByRole('button', { name: 'Previous scene' }).click()
  await expect(sceneLink).toHaveCount(0)
  await expect(download).toHaveAttribute('href', url!)
  await page.getByRole('button', { name: 'Next scene', exact: true }).click()
  await expect(sceneLink).toHaveAttribute('href', sceneURL!)
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(download).toHaveCount(0)
  for (const href of [url, sceneURL])
    expect(
      await page.evaluate(
        async (url) =>
          fetch(url!).then(
            () => true,
            () => false,
          ),
        href,
      ),
    ).toBe(false)
  await page.getByLabel('GitHub username').fill('another-user')
  await page.getByRole('button', { name: 'Create my video' }).click()
  await expect(page.getByRole('button', { name: 'Export full MP4' })).toBeEnabled()
  await expect(download).toHaveCount(0)
})
