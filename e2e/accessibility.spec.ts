import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { button, setFault, textbox } from './helpers'

const episode = (id: string, step: string) => `/episodes/demo-${id}/${step}`

/** 每個畫面要看的狀態。同一份清單拿來檢查文字對比和手機寬度。 */
const screens: Record<string, (page: Page) => Promise<void>> = {
  集數列表: async (page) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '集數列表' })).toBeVisible()
  },
  還原確認視窗: async (page) => {
    await page.goto('/')
    await button(page, '還原示範資料').click()
    await expect(page.getByRole('dialog')).toBeVisible()
  },
  還原完成的提示: async (page) => {
    await page.goto('/')
    await button(page, '還原示範資料').click()
    await button(page, '確定').click()
    await expect(page.getByText('已還原示範資料')).toBeVisible()
  },
  '事實查核：各種結果': async (page) => {
    await page.goto(episode('02', 'fact-check'))
    await button(page, '查核：站牌底下裝了輪子').click()
    await expect(page.getByText('示範資料，不是真的查核結果')).toBeVisible()
    await button(page, '確認').click()
    await expect(page.getByText('錯誤', { exact: true })).toBeVisible()
    await expect(page.getByText('未查核', { exact: true })).toBeVisible()
  },
  '事實查核：已完成': async (page) => {
    await page.goto(episode('01', 'fact-check'))
    await expect(page.getByText('部分正確', { exact: true })).toBeVisible()
    await expect(page.getByText('證據不足', { exact: true })).toBeVisible()
  },
  '事實查核：表單錯誤': async (page) => {
    await page.goto(episode('03', 'fact-check'))
    await button(page, '新增新聞').click()
    await button(page, '儲存').click()
    await expect(page.locator('.el-form-item__error').first()).toBeVisible()
  },
  '口播稿：對照查核結果': async (page) => {
    await page.goto(episode('01', 'script'))
    await expect(textbox(page, '開場')).toBeVisible()
  },
  '口播稿：不能定稿': async (page) => {
    await page.goto(episode('03', 'script'))
    await button(page, '定稿').click()
    await expect(page.getByText('稿子還是空白，不能定稿。')).toBeVisible()
  },
  '提詞機：準備': async (page) => {
    await page.goto(episode('02', 'prompter'))
    await expect(button(page, '開始')).toBeVisible()
  },
  '提詞機：提詞中': async (page) => {
    await page.goto(episode('02', 'prompter'))
    await button(page, '開始').click()
    await button(page, '標記重錄').click()
    await expect(page.getByText(/^已標記重錄/)).toBeVisible()
  },
  '提詞機：重錄清單': async (page) => {
    await page.goto(episode('01', 'prompter'))
    await expect(page.getByRole('heading', { name: '重錄清單' })).toBeVisible()
  },
  '容錯示範：載入失敗': async (page) => {
    await page.goto(episode('01', 'script'))
    await setFault(page, '口播稿', '載入失敗')
    await expect(page.getByRole('heading', { name: '口播稿載入失敗' })).toBeVisible()
  },
}

/** 淡入淡出時顏色是半透明的，要等動畫跑完再量。 */
async function waitForAnimations(page: Page) {
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  )
}

for (const [name, open] of Object.entries(screens)) {
  test(`文字對比至少 4.5:1：${name}`, async ({ page }) => {
    await open(page)
    await waitForAnimations(page)
    const { violations, passes } = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .analyze()

    expect(passes.length, '沒有檢查到任何文字').toBeGreaterThan(0)
    const problems = violations.flatMap(({ nodes }) =>
      nodes.map(({ target, any }) => `${target.join(' ')}：${any[0]?.message}`),
    )
    expect(problems).toEqual([])
  })
}

test('滑鼠移到按鈕上時，文字對比也夠', async ({ page }) => {
  await page.goto(episode('02', 'fact-check'))
  for (const name of ['新增新聞', '還原示範資料']) {
    await button(page, name).hover()
    await waitForAnimations(page)
    const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
    expect(violations, name).toEqual([])
  }
})

test.describe('手機寬度 375px', () => {
  test.use({ viewport: { width: 375, height: 667 } })

  for (const [name, open] of Object.entries(screens)) {
    test(`整頁不會左右捲動：${name}`, async ({ page }) => {
      await open(page)
      await waitForAnimations(page)
      const width = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(width).toBeLessThanOrEqual(375)
    })
  }
})
