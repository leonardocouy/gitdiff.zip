import { expect, test } from '@playwright/test'
import { inspectVideo } from '../../scripts/inspect-video'
test('save the movie, cancel another render and retry', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  await page.goto('/example')
  const save = page.getByRole('button', { name: 'Save MP4' })
  await save.click()
  await expect
    .poll(async () => Number(await page.getByRole('progressbar').getAttribute('value')), {
      timeout: 20000,
    })
    .toBeGreaterThan(100)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(save).toBeEnabled()
  await save.click()
  const download = page.waitForEvent('download', { timeout: 120000 })
  await page.getByRole('link', { name: 'Download MP4' }).click({ timeout: 120000 })
  const path = testInfo.outputPath('output.mp4')
  await (await download).saveAs(path)
  inspectVideo(path)
})
