import { expect, test } from '@playwright/test'
import { styles } from '../../src/story/styles'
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
  inspectVideo(path, 'skyline')
  await page.getByLabel('Soundtrack').selectOption('effects')
  await expect(page.getByRole('link', { name: 'Download MP4' })).toHaveCount(0)
  await expect(save).toBeVisible()
})
for (const style of styles.slice(1)) {
  test('saves the animated ' + style.name + ' story with its music', async ({ page }, testInfo) => {
    test.setTimeout(180000)
    await page.goto('/example#' + style.id)
    await page.getByRole('button', { name: 'Save MP4' }).click()
    await expect(page.getByLabel('Soundtrack')).toBeDisabled()
    await page.getByRole('link', { name: 'Download MP4' }).waitFor({ timeout: 135000 })
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download MP4' }).click()
    const file = await download
    expect(file.suggestedFilename()).toBe('github-wrapped-2025-' + style.id + '.mp4')
    const path = testInfo.outputPath(style.id + '.mp4')
    await file.saveAs(path)
    inspectVideo(path, style.id)
  })
}
