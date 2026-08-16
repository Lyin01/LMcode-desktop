import type {
  OpenCodeGoUsagePeriod,
  OpenCodeGoUsageSnapshot,
  OpenCodeGoUsageWindow,
} from '../../shared/opencode-go'

export const OPEN_CODE_GO_USAGE_WINDOWS: readonly {
  readonly id: OpenCodeGoUsageWindow
  readonly label: string
  readonly shortLabel: string
}[] = [
  { id: 'rolling', label: '5 小时', shortLabel: '5h' },
  { id: 'weekly', label: '本周', shortLabel: '周' },
  { id: 'monthly', label: '本月', shortLabel: '月' },
]

export function mostConstrainedUsage(snapshot: OpenCodeGoUsageSnapshot): {
  readonly window: OpenCodeGoUsageWindow
  readonly shortLabel: string
  readonly period: OpenCodeGoUsagePeriod
} {
  let selected = OPEN_CODE_GO_USAGE_WINDOWS[0]!
  for (const candidate of OPEN_CODE_GO_USAGE_WINDOWS.slice(1)) {
    if (snapshot.usage[candidate.id].percent > snapshot.usage[selected.id].percent) {
      selected = candidate
    }
  }
  return {
    window: selected.id,
    shortLabel: selected.shortLabel,
    period: snapshot.usage[selected.id],
  }
}

export function usageProgressWidth(percent: number): number {
  return Math.min(100, Math.max(0, percent))
}

export function formatUsagePercent(percent: number): string {
  return `${Math.round(percent)}%`
}

export function formatResetTime(resetsAt: string, now = new Date()): string {
  const reset = new Date(resetsAt)
  const remainingMs = reset.getTime() - now.getTime()
  if (remainingMs <= 60_000) return '即将重置'

  const remainingMinutes = Math.ceil(remainingMs / 60_000)
  if (remainingMinutes < 24 * 60) {
    const hours = Math.floor(remainingMinutes / 60)
    const minutes = remainingMinutes % 60
    if (hours === 0) return `${minutes} 分钟后重置`
    if (minutes === 0) return `${hours} 小时后重置`
    return `${hours} 小时 ${minutes} 分后重置`
  }

  return `${new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(reset)} 重置`
}

export type UsageTone = 'normal' | 'warning' | 'critical'

export function usageTone(percent: number, status: string): UsageTone {
  const normalizedStatus = status.toLowerCase()
  if (percent >= 90 || normalizedStatus === 'exceeded' || normalizedStatus === 'blocked') {
    return 'critical'
  }
  if (percent >= 75 || normalizedStatus === 'warning') return 'warning'
  return 'normal'
}
