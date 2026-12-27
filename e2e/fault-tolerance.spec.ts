import { expect, test, type Page } from '@playwright/test'
import { button, setFault, stepLink, textbox } from './helpers'

const SCRIPT_URL = '/episodes/demo-01/script'
const FIRST_NEWS = '青石夜市週六晚上停電三小時'

/** 標記重錄時會產生 id，讓下一次出錯，模擬子站的程式錯誤。 */
async function breakNextRetake(page: Page) {
  await page.evaluate(() => {
    const original = crypto.randomUUID
    crypto.randomUUID = () => {
      crypto.randomUUID = original
      throw new Error('測試用錯誤')
    }
  })
}

test('R-38 容錯示範：看得到載入失敗和版本不合，其他子站照常能用', async ({ page }) => {
  await page.goto(SCRIPT_URL)
  await expect(textbox(page, '開場')).toBeVisible()

  await setFault(page, '口播稿', '載入失敗')
  await expect(page.getByText('容錯示範中')).toBeVisible()
  await expect(page.getByRole('heading', { name: '口播稿載入失敗' })).toBeVisible()

  await stepLink(page, '事實查核').click()
  await button(page, `編輯：${FIRST_NEWS}`).click()
  await expect(page.getByLabel('新聞標題')).toHaveValue(FIRST_NEWS)
  await button(page, '取消').click()
  await stepLink(page, '提詞機').click()
  await expect(page.getByRole('heading', { name: '重錄清單' })).toBeVisible()

  await stepLink(page, '口播稿').click()
  await setFault(page, '口播稿', '版本不合')
  await expect(page.getByRole('heading', { name: '口播稿的版本不合' })).toBeVisible()
  await expect(page.getByText('主站的契約版本是 1.0.0，子站是 2.0.0。')).toBeVisible()
  await expect(button(page, '重試')).toHaveCount(0)

  await setFault(page, '口播稿', '正常')
  await expect(textbox(page, '開場')).toBeVisible()
  await expect(page.getByText('容錯示範中')).toHaveCount(0)
})

test('R-34、R-35 子站真的連不上：其他步驟能用，恢復後按重試就好', async ({ page }) => {
  const scriptApp = 'http://localhost:5002/**'
  await page.route(scriptApp, (route) => route.abort())
  await page.goto(SCRIPT_URL)
  await expect(page.getByRole('heading', { name: '口播稿載入失敗' })).toBeVisible()

  await stepLink(page, '事實查核').click()
  await expect(page.getByRole('heading', { name: FIRST_NEWS })).toBeVisible()
  await stepLink(page, '口播稿').click()
  await button(page, '重試').click()
  await expect(page.getByRole('heading', { name: '口播稿載入失敗' })).toBeVisible()

  // 在 window 上留個記號，整頁重新整理就會消失。
  await page.evaluate(() => Object.assign(window, { samePage: true }))
  await page.unroute(scriptApp)
  await button(page, '重試').click()
  await expect(textbox(page, '開場')).toBeVisible()
  expect(await page.evaluate(() => 'samePage' in window)).toBe(true)
})

test('R-37 子站執行出錯：只換掉子站區域', async ({ page }) => {
  await page.goto('/episodes/demo-02/prompter')
  await button(page, '開始').click()
  await breakNextRetake(page)
  await button(page, '標記重錄').click()
  await expect(page.getByRole('heading', { name: '提詞機發生錯誤' })).toBeVisible()
  await expect(page.getByText('其他步驟仍可使用。')).toBeVisible()

  await stepLink(page, '事實查核').click()
  await expect(page.getByRole('heading', { name: '站牌底下裝了輪子' })).toBeVisible()

  // 提詞中途出錯，回來會是結束狀態（R-22）。
  await stepLink(page, '提詞機').click()
  await expect(page.getByRole('heading', { name: '重錄清單' })).toBeVisible()
})

test('R-37 排除錯誤後按重試，子站恢復顯示', async ({ page }) => {
  await page.goto('/episodes/demo-02/prompter')
  await button(page, '開始').click()
  await breakNextRetake(page)
  await button(page, '標記重錄').click()
  await expect(page.getByRole('heading', { name: '提詞機發生錯誤' })).toBeVisible()

  await button(page, '重試').click()
  await expect(page.getByRole('heading', { name: '重錄清單' })).toBeVisible()
})
