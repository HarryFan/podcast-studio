import { expect, test, type Locator, type Page } from '@playwright/test'
import { button, stepLink, tabTo, textbox } from './helpers'

interface Input {
  press(target: Locator): Promise<void>
  type(target: Locator, text: string): Promise<void>
}

/** 用示範 02 從查核走到提詞機。滑鼠和鍵盤走同一套步驟。 */
async function walkThrough(page: Page, { press, type }: Input) {
  await page.goto('/')
  await press(page.getByRole('link', { name: '會自己走路的公車站牌' }))

  // 前一步沒做完也能先看後面的步驟，只會顯示提醒。
  await press(stepLink(page, '提詞機'))
  await expect(page.getByRole('listitem').filter({ hasText: '事實查核還有 2 則沒查完。' })).toBeVisible()
  await press(stepLink(page, '事實查核'))

  await press(button(page, '查核：站牌底下裝了輪子'))
  await expect(page.getByText('示範資料，不是真的查核結果')).toBeVisible()
  await press(button(page, '確認'))

  // 示範 02 的第三則第一次會查核失敗，重試才有結果。
  await press(button(page, '查核：乘客平均多走十分鐘'))
  await expect(page.getByText('查核失敗，請重試，或自己選擇結果。')).toBeVisible()
  await press(button(page, '查核：乘客平均多走十分鐘'))
  await expect(page.getByText('示範資料，不是真的查核結果')).toBeVisible()
  await press(button(page, '確認'))
  await expect(stepLink(page, '事實查核')).toContainText('已完成')

  await press(stepLink(page, '口播稿'))
  const reminders = page.getByRole('list', { name: '提醒' })
  await expect(textbox(page, '開場')).toBeVisible()
  await expect(reminders).toHaveCount(0)
  await type(textbox(page, '站牌底下裝了輪子'), '站牌底座是水泥，沒有輪子。')
  await press(button(page, '定稿'))
  await expect(stepLink(page, '口播稿')).toContainText('已完成')

  await press(stepLink(page, '提詞機'))
  await press(button(page, '開始'))
  const screen = page.getByRole('region', { name: '提詞中' })
  await expect(screen).toContainText('你有沒有過這種經驗')
  await page.keyboard.press('ArrowRight')
  await expect(screen).toContainText('站牌底座是水泥，沒有輪子。')
  await page.keyboard.press('r')
  await expect(page.getByText(/^已標記重錄 \d+:\d\d$/)).toBeVisible()
  await press(button(page, '結束'))

  await expect(page.getByRole('heading', { name: '重錄清單' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^刪除：.* 站牌底下裝了輪子$/ })).toHaveCount(1)
  await press(button(page, '錄完了'))
  await expect(stepLink(page, '提詞機')).toContainText('已完成')
}

test('用示範集數從查核走到提詞機，重新整理後進度還在', async ({ page }) => {
  await walkThrough(page, {
    press: (target) => target.click(),
    type: (target, text) => target.fill(text),
  })

  await page.reload()
  for (const step of ['事實查核', '口播稿', '提詞機']) {
    await expect(stepLink(page, step)).toContainText('已完成')
  }
})

test('只用鍵盤也能走完', async ({ page }) => {
  await walkThrough(page, {
    press: async (target) => {
      await tabTo(page, target)
      await page.keyboard.press('Enter')
    },
    type: async (target, text) => {
      await tabTo(page, target)
      await page.keyboard.insertText(text)
    },
  })
})
