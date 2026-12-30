import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })

test('the shared distribution, mixture and trial survive replay and return', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await button(page, '问题实验室').click()
  await button(page, '16').click()
  await button(page, '原数组写入').click()
  await button(page, /^完全逆序/).click()
  await page.getByRole('combobox', { name: '另一种数据分布' }).selectOption({ label: '完全升序' })
  const ratio = page.getByRole('slider', { name: '完全逆序占比' })
  const insertion = page.locator('.mix-estimates > div').filter({ hasText: '插入' }).locator('b')
  await ratio.press('Home')
  await expect(insertion).toHaveText('0')
  await ratio.press('ArrowRight')
  // 10% of 240 writes in reverse order and 90% of zero in ascending order.
  await expect(insertion).toHaveText('24')
  await button(page, /换一批/).click()
  await button(page, '下一个样本').click()
  await expect(page.getByText('样本 2 / 10')).toBeVisible()
  const preview = page.getByRole('img', { name: /到达顺序/ })
  const label = (await preview.getAttribute('aria-label'))!
  const data = label.match(/\d+/g)!
  expect(data).toHaveLength(16)
  await page.screenshot({
    path: info.outputPath('distribution-desktop.png'),
    fullPage: true,
    animations: 'disabled',
  })
  const shared = page.url()
  await button(page, '分享实验').click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(shared)
  await page.reload()
  await expect(preview).toHaveAttribute('aria-label', label)
  await page.getByRole('link', { name: '回放插入排序当前样本' }).click()
  await button(page, '下一步').click()
  const replay = new URLSearchParams(new URL(page.url()).hash.split('?')[1])
  expect(replay.get('data')).toBe(data.join(' '))
  expect(replay.get('from')).toBe(new URL(shared).hash)
  await button(page, '返回问题实验室').click()
  await expect(page).toHaveURL(shared)
  await expect(ratio).toHaveValue('10')
  await expect(insertion).toHaveText('24')
  await expect(preview).toHaveAttribute('aria-label', label)
})

test('all three studies fit narrow screens and allow row and sample selection', async ({
  page,
}, info) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/#/problems/bench')
    for (const [name, size, row] of [
      ['订单排序', '16', '大量重复'],
      ['最近点对', '12', '双列交错'],
      ['管网供水', '4', '局部调水'],
    ]) {
      await page.getByRole('link', { name, exact: true }).click()
      await button(page, size).click()
      const select = page
        .getByRole('group', { name: '选择数据分布' })
        .getByRole('button', { name: new RegExp('^' + row + '，') })
      await select.click()
      await expect(select).toHaveAttribute('aria-pressed', 'true')
      await button(page, row + ' · 查看样本').click()
      await expect(page.getByRole('heading', { name: row, exact: true })).toBeInViewport()
      await button(page, '下一个样本').click()
      await expect(page.getByText('样本 2 / 10')).toBeVisible()
      await expect(page.getByRole('table')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (width === 390 && name === '管网供水')
        await page.screenshot({
          path: info.outputPath('distribution-mobile.png'),
          fullPage: true,
          animations: 'disabled',
        })
    }
  }
})
