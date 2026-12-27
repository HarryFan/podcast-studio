import { expect, type Locator, type Page } from '@playwright/test'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

export const textbox = (page: Page, name: string) =>
  page.getByRole('textbox', { name, exact: true })

export const stepLink = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '製作步驟' }).getByRole('link', { name })

/** 一直按 Tab，直到焦點移到目標。按了一百次還沒到，就代表鍵盤到不了。 */
export async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let i = 0; i < 100; i += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`按 Tab 到不了 ${target}`)
}

export async function setFault(page: Page, step: string, mode: string) {
  const select = page.getByRole('combobox', { name: `${step}的狀態` })
  if (!(await select.isVisible())) await button(page, '容錯示範').click()
  await select.focus()
  await page.keyboard.press('Enter')
  await page
    .getByRole('listbox', { name: `${step}的狀態` })
    .getByRole('option', { name: mode, exact: true })
    .click()
}
