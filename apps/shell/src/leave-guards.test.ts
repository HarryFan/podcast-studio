import { expect, test, vi } from 'vitest'
import { createLeaveGuards } from './leave-guards'

test('沒有登記就直接離開，取消登記後不再詢問', async () => {
  const guards = createLeaveGuards()
  expect(await guards.canLeave()).toBe(true)
  const guard = vi.fn(async () => false)
  const unregister = guards.register(guard)
  expect(await guards.canLeave()).toBe(false)
  unregister()
  expect(await guards.canLeave()).toBe(true)
  expect(guard).toHaveBeenCalledTimes(1)
})

test('詢問期間再次切換，只問一次；問完後下次會重新問', async () => {
  const guards = createLeaveGuards()
  const answers: ((leave: boolean) => void)[] = []
  guards.register(() => new Promise((resolve) => answers.push(resolve)))
  const both = [guards.canLeave(), guards.canLeave()]
  expect(answers).toHaveLength(1)
  answers[0]!(false)
  expect(await Promise.all(both)).toEqual([false, false])
  void guards.canLeave()
  expect(answers).toHaveLength(2)
})

test('檢查本身出錯時可以離開', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const guards = createLeaveGuards()
  guards.register(async () => {
    throw new Error('壞掉')
  })
  expect(await guards.canLeave()).toBe(true)
  log.mockRestore()
})

test('withoutAsking 期間不詢問，結束或出錯後恢復', async () => {
  const guards = createLeaveGuards()
  guards.register(async () => false)
  await guards.withoutAsking(async () => {
    expect(await guards.canLeave()).toBe(true)
  })
  expect(await guards.canLeave()).toBe(false)
  await expect(guards.withoutAsking(() => Promise.reject(new Error('失敗')))).rejects.toThrow('失敗')
  expect(await guards.canLeave()).toBe(false)
})
