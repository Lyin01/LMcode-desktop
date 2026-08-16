import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ExternalLink, Gauge, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  OPEN_CODE_GO_USAGE_WINDOWS,
  formatResetTime,
  formatUsagePercent,
  mostConstrainedUsage,
  usageProgressWidth,
  usageTone,
  type UsageTone,
} from '@/lib/opencode-go-usage'
import { useConfigStore } from '@/stores/config-store'
import { useSessionStore } from '@/stores/session-store'
import {
  OPEN_CODE_GO_CONSOLE_URL,
  isOpenCodeGoBaseUrl,
  type OpenCodeGoUsageSnapshot,
} from '../../shared/opencode-go'

const AUTO_REFRESH_MS = 5 * 60_000
const OPEN_REFRESH_AGE_MS = 60_000

function toneClasses(tone: UsageTone): {
  readonly text: string
  readonly bar: string
  readonly surface: string
} {
  if (tone === 'critical') {
    return {
      text: 'text-[var(--lm-error)]',
      bar: 'bg-[var(--lm-error)]',
      surface: 'bg-[var(--lm-error)]/10',
    }
  }
  if (tone === 'warning') {
    return {
      text: 'text-[var(--lm-warning)]',
      bar: 'bg-[var(--lm-warning)]',
      surface: 'bg-[var(--lm-warning)]/10',
    }
  }
  return {
    text: 'text-[var(--lm-accent-text)]',
    bar: 'bg-[var(--lm-accent)]',
    surface: 'bg-[var(--lm-accent-soft)]',
  }
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+':\s*/i, '')
}

export function OpenCodeGoUsage() {
  const config = useConfigStore((state) => state.config)
  const isStreaming = useSessionStore((state) => state.isStreaming)
  const configured = useMemo(
    () =>
      Object.values(config?.providers ?? {}).some(
        (provider) => provider.enabled !== false && isOpenCodeGoBaseUrl(provider.baseUrl),
      ),
    [config],
  )
  const [snapshot, setSnapshot] = useState<OpenCodeGoUsageSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const mountedRef = useRef(true)
  const requestRef = useRef<Promise<void> | null>(null)
  const wasStreamingRef = useRef(isStreaming)

  const refresh = useCallback((): Promise<void> => {
    if (requestRef.current !== null) return requestRef.current

    setLoading(true)
    const request = window.lmcodeAPI.getOpenCodeGoUsage().then(
      (next) => {
        if (!mountedRef.current) return
        setSnapshot(next)
        setError(null)
      },
      (reason: unknown) => {
        if (!mountedRef.current) return
        setError(errorMessage(reason))
      },
    ).finally(() => {
      requestRef.current = null
      if (mountedRef.current) setLoading(false)
    })
    requestRef.current = request
    return request
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!configured) {
      setSnapshot(null)
      setError(null)
      return
    }

    void refresh()
    const interval = window.setInterval(() => void refresh(), AUTO_REFRESH_MS)
    return () => window.clearInterval(interval)
  }, [configured, config, refresh])

  useEffect(() => {
    if (configured && wasStreamingRef.current && !isStreaming) void refresh()
    wasStreamingRef.current = isStreaming
  }, [configured, isStreaming, refresh])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen)
      if (
        nextOpen &&
        (snapshot === null || Date.now() - Date.parse(snapshot.fetchedAt) >= OPEN_REFRESH_AGE_MS)
      ) {
        void refresh()
      }
    },
    [refresh, snapshot],
  )

  if (!configured) return null

  const constrained = snapshot === null ? null : mostConstrainedUsage(snapshot)
  const summaryTone = constrained === null
    ? 'normal'
    : usageTone(constrained.period.percent, constrained.period.status)
  const summaryClasses = toneClasses(summaryTone)
  const summary = constrained === null
    ? 'Go 用量'
    : `Go ${constrained.shortLabel} ${formatUsagePercent(constrained.period.percent)}`

  return (
    <DropdownMenu.Root open={open} onOpenChange={handleOpenChange}>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'relative flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-colors hover:bg-[var(--lm-bg-hover)]',
            error !== null ? 'text-[var(--lm-error)]' : summaryClasses.text,
          )}
          title={error ?? `OpenCode Go 套餐用量：${summary.replace('Go ', '')}`}
          aria-label="查看 OpenCode Go 套餐用量"
        >
          {loading && snapshot === null ? (
            <LoaderCircle size={15} className="lm-spin" />
          ) : error !== null && snapshot === null ? (
            <TriangleAlert size={15} />
          ) : (
            <Gauge size={15} />
          )}
          <span className="hidden whitespace-nowrap xl:inline">{summary}</span>
          <span
            className={cn(
              'absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full xl:hidden',
              error !== null ? 'bg-[var(--lm-error)]' : summaryClasses.bar,
            )}
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="bottom"
          align="end"
          sideOffset={8}
          className="z-50 w-[292px] overflow-hidden rounded-lg border border-[var(--lm-border)] bg-[var(--lm-bg-elevated)] shadow-[var(--lm-shadow-pop)]"
        >
          <div className="flex items-start justify-between border-b border-[var(--lm-border)] px-3.5 py-3">
            <div>
              <div className="text-[13px] font-semibold text-[var(--lm-text-primary)]">
                OpenCode Go
              </div>
              <div className="mt-0.5 text-[10px] text-[var(--lm-text-muted)]">
                套餐额度已使用
              </div>
            </div>
            {loading ? <LoaderCircle size={14} className="lm-spin text-[var(--lm-text-muted)]" /> : null}
          </div>

          {snapshot !== null ? (
            <div className="space-y-3 px-3.5 py-3">
              {OPEN_CODE_GO_USAGE_WINDOWS.map((item) => {
                const period = snapshot.usage[item.id]
                const classes = toneClasses(usageTone(period.percent, period.status))
                return (
                  <div key={item.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-3">
                      <span className="text-[12px] font-medium text-[var(--lm-text-secondary)]">
                        {item.label}
                      </span>
                      <span className={cn('font-mono text-[12px] font-semibold', classes.text)}>
                        {formatUsagePercent(period.percent)}
                      </span>
                    </div>
                    <div className={cn('h-1.5 overflow-hidden rounded-full', classes.surface)}>
                      <div
                        className={cn('h-full rounded-full transition-[width] duration-300', classes.bar)}
                        style={{ width: `${usageProgressWidth(period.percent)}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[10px] text-[var(--lm-text-muted)]">
                      {formatResetTime(period.resetsAt)}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="px-3.5 py-5 text-center text-[11px] text-[var(--lm-text-muted)]">
              {error ?? '正在读取套餐用量…'}
            </div>
          )}

          {error !== null && snapshot !== null ? (
            <div className="border-t border-[var(--lm-border)] bg-[var(--lm-error)]/5 px-3.5 py-2 text-[10px] text-[var(--lm-error)]">
              {error}
            </div>
          ) : null}

          <div className="flex border-t border-[var(--lm-border)] p-1">
            <DropdownMenu.Item
              onSelect={(event) => {
                event.preventDefault()
                void refresh()
              }}
              className="flex flex-1 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-2 text-[11px] text-[var(--lm-text-secondary)] outline-none transition-colors data-[highlighted]:bg-[var(--lm-bg-hover)] data-[highlighted]:text-[var(--lm-text-primary)]"
            >
              <RefreshCw size={13} />
              刷新
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => void window.lmcodeAPI.openExternal(OPEN_CODE_GO_CONSOLE_URL)}
              className="flex flex-1 cursor-pointer items-center justify-end gap-1.5 rounded-md px-2.5 py-2 text-[11px] text-[var(--lm-text-secondary)] outline-none transition-colors data-[highlighted]:bg-[var(--lm-bg-hover)] data-[highlighted]:text-[var(--lm-text-primary)]"
            >
              控制台
              <ExternalLink size={13} />
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
