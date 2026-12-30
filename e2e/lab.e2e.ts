import { expect, test } from '@playwright/test'

test('ask first, remember the original condition, replay and return, then transfer', async ({
  page,
}, info) => {
  const button = (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' })
  await page.goto('/')
  await button('问题实验室').click()
  await page.getByRole('link', { name: '单题练习' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('少走几站')
  await expect(page.getByRole('link', { name: /回放/ })).toHaveCount(0)
  await expect(button('验证预测')).toBeDisabled()
  await page.getByRole('radio', { name: /直达更快/ }).press('Space')
  await button('验证预测').click()
  await expect(page.getByText('再看一眼你的判断')).toBeVisible()
  await button('午间').click()
  await expect(page.getByText('再看一眼你的判断')).toHaveCount(0)
  await button('恢复条件').click()
  await button(/Dijkstra/).click()
  await expect(button(/Dijkstra/)).toContainText('5 分钟')
  await page.screenshot({
    path: info.outputPath('routes-desktop.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('link', { name: '回放Dijkstra关键步骤' }).click()
  await expect(page.getByRole('heading', { name: /更新顶点 C/ })).toBeVisible()
  await button('下一步').click()
  const slider = page.getByRole('slider', { name: '播放进度' })
  const value = await slider.inputValue()
  await page.reload()
  await expect(slider).toHaveValue(value)
  await page.goBack()
  await expect(button(/Dijkstra/)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('再看一眼你的判断')).toBeVisible()
  await page.getByRole('link', { name: '回放Dijkstra关键步骤' }).click()
  await button('下一步').click()
  await page.reload()
  await button('返回问题实验室').click()
  await expect(page.getByText('再看一眼你的判断')).toBeVisible()
  await button('换个情境试试').click()
  await expect(page.getByRole('slider')).toHaveCount(0)
  await page.getByRole('radio', { name: /必须用 Dijkstra/ }).press('Space')
  await button('检查答案').click()
  await expect(page.getByText('再试一次')).toBeVisible()
  await page.getByRole('radio', { name: /每少走/ }).press('Space')
  await button('检查答案').click()
  await expect(page.getByText('新题已通过')).toBeVisible()
  await page.getByRole('link', { name: /下一题/ }).click()
  await expect(page.getByText(/新题通过 1/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('单价最高')
})

test('the native quiz button owns Space and paused player positions survive reload', async ({
  page,
}) => {
  await page.goto('/#/max-subarray?step=77')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await btn('下一步').click()
  await expect(page).toHaveURL(/step=78/)
  await page.reload()
  await expect(page.getByRole('slider', { name: '播放进度' })).toHaveValue('78')
  await btn('小测验').click()
  await page.getByRole('button', { name: /左边最大前缀/ }).press('Space')
  await expect(page.getByText('再试一次')).toBeVisible()
  await expect(btn('小测验')).toHaveAttribute('aria-pressed', 'true')
})

test('small screens fit all problem diagrams and the mobile comparison can be operated', async ({
  page,
}, info) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 })
    for (const id of ['routes', 'pipes', 'market', 'cutting']) {
      await page.goto('/#/problems/' + id)
      const submit = page.getByRole('button', { name: '验证预测' })
      await expect(submit).toBeDisabled()
      await page.getByRole('radio').last().check()
      await submit.click()
      const methods = page.getByRole('group', { name: '选择策略查看图解' })
      await methods.getByRole('button').last().click()
      await expect(methods.getByRole('button').last()).toHaveAttribute('aria-pressed', 'true')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (width === 390 && id === 'cutting')
        await page.screenshot({
          path: info.outputPath('cutting-mobile.png'),
          fullPage: true,
          animations: 'disabled',
        })
    }
  }
})
