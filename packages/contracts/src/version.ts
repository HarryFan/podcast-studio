export const CONTRACT_VERSION = '1.0.0'

const VERSION_PATTERN = /^(\d+)\.(\d+)\.\d+$/

function parseVersion(version: unknown) {
  if (typeof version !== 'string') return null
  const match = VERSION_PATTERN.exec(version)
  return match ? { major: Number(match[1]), minor: Number(match[2]) } : null
}

/**
 * 主版號要相同，子站的次版號不能比主站新，因為它可能用到主站還沒有的功能。
 * 子站的值來自另一個部署，所以不假設它一定是合法的版本字串。
 */
export function isContractCompatible(hostVersion: string, remoteVersion: unknown): boolean {
  const host = parseVersion(hostVersion)
  const remote = parseVersion(remoteVersion)
  if (!host || !remote) return false
  return host.major === remote.major && remote.minor <= host.minor
}
