import { expect, test } from '@playwright/test'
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
  await openReview(page)
  await page.getByLabel('Soundtrack').selectOption('vinyl')
  await page.getByRole('button', { name: 'Save MP4' }).click()
  await page.getByRole('button', { name: 'Share', exact: true }).click({ timeout: 90000 })
  const download = page.getByRole('link', { name: 'Download MP4' })
  await expect(download).toBeVisible()
  await expect(page.getByText('Your video is ready.')).toBeVisible()
  const saved = page.waitForEvent('download')
  await download.click()
  const mixed = testInfo.outputPath('custom.mp4')
  await (await saved).saveAs(mixed)
  inspectVideo(mixed, 'vinyl')
  const url = await download.getAttribute('href')
  await page.getByRole('button', { name: 'Change year' }).click()
  await expect(download).toHaveCount(0)
  expect(
    await page.evaluate(
      async (url) =>
        fetch(url!).then(
          () => true,
          () => false,
        ),
      url,
    ),
  ).toBe(false)
  await page.getByLabel('GitHub username').fill('another-user')
  await page.getByRole('button', { name: 'Make my video' }).click()
  await expect(page.getByRole('button', { name: 'Save MP4' })).toBeEnabled()
  await expect(download).toHaveCount(0)
})
