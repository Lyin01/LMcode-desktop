import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'
import type { ToolCallInfo } from '@/types'
import { pruneToolOutput, formatCharCount } from '@/lib/tool-pruner'
import { getToolMeta } from '@/lib/tool-meta'
import {
  Loader2,
  XCircle,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  FileText,
} from 'lucide-react'

interface ToolCallBlockProps {
  toolCall: ToolCallInfo
}

const statusConfig = {
  pending: { label: '等待中', color: 'text-[var(--lm-text-muted)]' },
  running: { label: '运行中', color: 'text-[var(--lm-accent-text)]' },
  completed: { label: '已完成', color: 'text-[var(--lm-success)]' },
  failed: { label: '失败', color: 'text-[var(--lm-error)]' },
} as const

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function ToolCallBlock({ toolCall }: ToolCallBlockProps) {
  const cfg = statusConfig[toolCall.status]
  const [expanded, setExpanded] = useState(false)
  const [showFullResult, setShowFullResult] = useState(false)
  const [copied, setCopied] = useState(false)

  // DSH 风格：按工具类型推断图标/标题/参数摘要
  const meta = useMemo(() => getToolMeta(toolCall.toolName, toolCall.args), [toolCall.toolName, toolCall.args])
  const ToolIcon = meta.icon

  const duration =
    toolCall.startedAt !== undefined && toolCall.endedAt !== undefined
      ? formatDuration(toolCall.endedAt - toolCall.startedAt)
      : null

  const pruneInfo = useMemo(() => {
    return pruneToolOutput(toolCall.result)
  }, [toolCall.result])

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    const contentToCopy = toolCall.result ?? ''
    void navigator.clipboard.writeText(contentToCopy)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const resultText = showFullResult ? pruneInfo.rawContent : pruneInfo.displayContent

  return (
    <div className="group/tool overflow-hidden rounded-md transition-colors duration-150 hover:bg-[var(--lm-bg-hover)]/60">
      {/* DSH ToolRow：chevron + 变体图标 + 工具名 + 参数摘要（+ 耗时/状态） */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-1.5 px-1.5 py-1 text-left"
      >
        {expanded ? (
          <ChevronDown size={13} className="shrink-0 text-[var(--lm-text-muted)] transition-transform duration-150" />
        ) : (
          <ChevronRight size={13} className="shrink-0 text-[var(--lm-text-muted)] transition-transform duration-150" />
        )}
        <ToolIcon size={14} className="shrink-0 text-[var(--lm-text-secondary)]" />

        <span
          className={cn(
            'shrink-0 text-[12.5px] font-medium',
            toolCall.status === 'running' ? 'text-[var(--lm-accent-text)]' : 'text-[var(--lm-text-secondary)]',
          )}
        >
          {meta.title}
        </span>

        {meta.summary && (
          <span className="min-w-0 truncate font-mono text-[11.5px] text-[var(--lm-text-muted)]">
            {meta.summary}
          </span>
        )}

        <span className="ml-auto flex shrink-0 items-center gap-2 pl-2">
          {toolCall.status === 'running' ? (
            <span className={cn('flex items-center gap-1 text-[11px] font-medium', cfg.color)}>
              <Loader2 size={12} className="lm-spin" />
              {cfg.label}
            </span>
          ) : toolCall.status === 'failed' ? (
            <span className={cn('flex items-center gap-1 text-[11px] font-medium', cfg.color)}>
              <XCircle size={12} />
              {cfg.label}
            </span>
          ) : toolCall.status === 'completed' ? (
            <span className={cn('flex items-center gap-1 text-[11px] font-medium', cfg.color)}>
              <Check size={12} />
              {cfg.label}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[var(--lm-text-muted)]">{cfg.label}</span>
          )}
          {duration && toolCall.status !== 'running' && (
            <span className="font-mono text-[10.5px] text-[var(--lm-text-muted)]">{duration}</span>
          )}
        </span>
      </button>

      {/* 展开区：参数 + 输出（DSH ioCard 风格） */}
      {expanded && (
        <div className="mt-1 mb-1.5 ml-[30px] space-y-1.5">
          {toolCall.args && (
            <div className="overflow-hidden rounded-xl border border-[var(--lm-border)] bg-[var(--lm-bg-code)]">
              <div className="flex items-center justify-between border-b border-[var(--lm-border)] px-2.5 py-1">
                <span className="text-[10.5px] font-medium text-[var(--lm-text-muted)]">参数</span>
              </div>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all p-2.5 font-mono text-[11px] leading-relaxed text-[var(--lm-text-secondary)]">
                {toolCall.args}
              </pre>
            </div>
          )}

          {toolCall.result && (
            <div className="overflow-hidden rounded-xl border border-[var(--lm-border)] bg-[var(--lm-bg-code)]">
              <div className="flex items-center justify-between border-b border-[var(--lm-border)] px-2.5 py-1">
                <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--lm-text-muted)]">
                  <FileText size={11} />
                  执行结果
                  {pruneInfo.isPruned && (
                    <span className="text-[10px] text-[var(--lm-accent-text)]">
                      {showFullResult ? '(已展示全部)' : `(已精简 ${formatCharCount(pruneInfo.prunedChars)})`}
                    </span>
                  )}
                </span>

                <div className="flex items-center gap-1">
                  {pruneInfo.isPruned && (
                    <button
                      onClick={() => setShowFullResult(!showFullResult)}
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-[var(--lm-text-secondary)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]"
                      title={showFullResult ? '切换为精简视图' : '展开完整输出'}
                    >
                      {showFullResult ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
                      <span>{showFullResult ? '精简' : '完整'}</span>
                    </button>
                  )}

                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-[var(--lm-text-secondary)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]"
                    title="复制完整结果"
                  >
                    {copied ? <Check size={11} className="text-[var(--lm-success)]" /> : <Copy size={11} />}
                    <span>{copied ? '已复制' : '复制'}</span>
                  </button>
                </div>
              </div>

              <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-all p-2.5 font-mono text-[11px] leading-relaxed text-[var(--lm-text-secondary)]">
                {resultText}
              </pre>
            </div>
          )}
        </div>
      )}

      {toolCall.progress && toolCall.status === 'running' && (
        <div className="ml-[30px] px-1.5 pb-1">
          <span className="animate-pulse text-[11px] text-[var(--lm-text-muted)]">{toolCall.progress}</span>
        </div>
      )}
    </div>
  )
}
