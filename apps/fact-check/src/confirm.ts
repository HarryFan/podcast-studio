import { ElMessageBox } from 'element-plus'

/** 按「確定」回傳 true，按「取消」、右上角或 Esc 都回傳 false。 */
export async function confirm(title: string, message: string): Promise<boolean> {
  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText: '確定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    return true
  } catch {
    return false
  }
}
