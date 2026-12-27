export * from './types'
export * from './version'

/** 契約會分別打包進每個 app，用 Symbol.for 才能讓大家拿到同一個 key。 */
export const HOST_CONTEXT_KEY = Symbol.for('podcast-studio:host-context')
