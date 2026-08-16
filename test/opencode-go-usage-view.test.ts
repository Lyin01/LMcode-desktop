import { describe, expect, it } from 'vitest'
import type { OpenCodeGoUsageSnapshot } from '../src/shared/opencode-go'
import {
  formatResetTime,
  formatUsagePercent,
  mostConstrainedUsage,
  usageProgressWidth,
  usageTone,
} from '../src/renderer/lib/opencode-go-usage'

const snapshot: OpenCodeGoUsageSnapshot = {
  providerId: 'opencode-go',
  fetchedAt: '2026-08-16T05:00:00.000Z',
  usage: {
    rolling: { status: 'ok', percent: 3, resetsAt: '2026-08-16T06:24:32.707Z' },
    weekly: { status: 'ok', percent: 63, resetsAt: '2026-08-17T00:00:00.707Z' },
    monthly: { status: 'ok', percent: 33, resetsAt: '2026-09-07T16:09:24.707Z' },
  },
}

describe('OpenCode Go usage presentation', () => {
  it('summarizes the most constrained window', () => {
    expect(mostConstrainedUsage(snapshot)).toMatchObject({
      window: 'weekly',
      shortLabel: '周',
      period: { percent: 63 },
    })
  })

  it('formats progress, percentages, and nearby reset times', () => {
    expect(usageProgressWidth(-10)).toBe(0)
    expect(usageProgressWidth(63)).toBe(63)
    expect(usageProgressWidth(120)).toBe(100)
    expect(formatUsagePercent(62.6)).toBe('63%')
    expect(
      formatResetTime('2026-08-16T07:05:00.000Z', new Date('2026-08-16T05:00:00.000Z')),
    ).toBe('2 小时 5 分后重置')
  })

  it('uses warning and critical tones for exhausted windows', () => {
    expect(usageTone(63, 'ok')).toBe('normal')
    expect(usageTone(80, 'ok')).toBe('warning')
    expect(usageTone(95, 'ok')).toBe('critical')
    expect(usageTone(10, 'blocked')).toBe('critical')
  })
})
