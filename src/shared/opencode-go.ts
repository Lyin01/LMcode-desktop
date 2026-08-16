export const OPEN_CODE_GO_API_BASE_URL = 'https://opencode.ai/zen/go/v1'
export const OPEN_CODE_GO_CONSOLE_URL = 'https://opencode.ai/zen/'

export type OpenCodeGoUsageWindow = 'rolling' | 'weekly' | 'monthly'

export interface OpenCodeGoUsagePeriod {
  readonly status: string
  readonly percent: number
  readonly resetsAt: string
}

export interface OpenCodeGoUsageSnapshot {
  readonly providerId: string
  readonly fetchedAt: string
  readonly usage: Readonly<Record<OpenCodeGoUsageWindow, OpenCodeGoUsagePeriod>>
}

export function isOpenCodeGoBaseUrl(value: string | undefined): boolean {
  if (value === undefined) return false

  try {
    const url = new URL(value)
    const pathname = url.pathname.replace(/\/+$/, '')
    return (
      url.protocol === 'https:' &&
      url.hostname === 'opencode.ai' &&
      url.port === '' &&
      url.username === '' &&
      url.password === '' &&
      pathname === '/zen/go/v1'
    )
  } catch {
    return false
  }
}
