export type LeaveGuard = () => Promise<boolean>

/** 子站登記「離開前要先問」的檢查，主站切換畫面前統一詢問。 */
export function createLeaveGuards() {
  const guards = new Set<LeaveGuard>()
  let pending: Promise<boolean> | null = null
  let skipping = false

  async function askAll(): Promise<boolean> {
    for (const guard of [...guards]) {
      try {
        if (!(await guard())) return false
      } catch (error) {
        // 子站的檢查壞掉時，不能把使用者困在這個畫面。
        console.error('離開檢查發生錯誤', error)
      }
    }
    return true
  }

  return {
    register(guard: LeaveGuard): () => void {
      guards.add(guard)
      return () => guards.delete(guard)
    },

    /** 詢問期間又切換畫面時共用同一次詢問，不會跳出兩個視窗。 */
    canLeave(): Promise<boolean> {
      if (skipping) return Promise.resolve(true)
      pending ??= askAll().finally(() => {
        pending = null
      })
      return pending
    },

    /** 執行期間不詢問，用在使用者已經確認過的動作。 */
    async withoutAsking(action: () => Promise<unknown>) {
      skipping = true
      try {
        await action()
      } finally {
        skipping = false
      }
    },
  }
}

export const leaveGuards = createLeaveGuards()
