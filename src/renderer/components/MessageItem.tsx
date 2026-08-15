import type { Message } from '@/types'
import { memo, useState, type MouseEvent, type ReactNode } from 'react'
import { AlertTriangle, Copy, Check, FileText, GitBranch } from 'lucide-react'
import { ThinkingBlock } from '@/components/ThinkingBlock'
import { ToolCallBlock } from '@/components/ToolCallBlock'
import { AttachmentStrip } from '@/components/AttachmentStrip'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { isSafeExternalUrl, resolveOpenablePath } from '@/lib/open-path'

// Module-level constants: inline arrays would break React.memo's props
// comparison on every render.
const REMARK_PLUGINS = [remarkGfm]
const REHYPE_PLUGINS = [rehypeHighlight]

/** Recursively extract the plain text out of a rendered code element. */
function extractCodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractCodeText).join('')
  if (typeof node === 'object' && node !== null && 'props' in node) {
    const props = (node as { props?: { children?: ReactNode } }).props
    return extractCodeText(props?.children)
  }
  return ''
}

/**
 * 点击 markdown 链接：拦截默认导航（应用内不允许跳转），file:// 用系统默认
 * 程序打开本地文件，https 外链交给系统浏览器，其余协议一律忽略。
 */
function handleMarkdownLinkClick(event: MouseEvent<HTMLAnchorElement>, href?: string): void {
  if (!href) return
  event.preventDefault()
  if (href.startsWith('file://')) {
    const target = resolveOpenablePath(href)
    if (target) void window.lmcodeAPI.openPath(target)
    return
  }
  if (isSafeExternalUrl(href)) {
    void window.lmcodeAPI.openExternal(href)
  }
}

/** 内联代码里的本地文件路径：渲染成可点击的打开按钮。 */
const InlinePathChip = memo(function InlinePathChip({
  target,
  children,
}: {
  readonly target: string
  readonly children?: ReactNode
}) {
  return (
    <button
      type="button"
      title={`打开 ${target}`}
      aria-label={`打开文件 ${target}`}
      onClick={() => void window.lmcodeAPI.openPath(target)}
      className="inline-flex max-w-full items-baseline gap-1 rounded-md border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-1.5 py-0.5 align-baseline font-mono text-[13px] text-[var(--lm-accent-text)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:border-[var(--lm-border-strong)]"
    >
      <FileText size={11} className="shrink-0 translate-y-px text-[var(--lm-text-muted)]" />
      <span className="truncate">{children}</span>
    </button>
  )
})

const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} onClick={(event) => handleMarkdownLinkClick(event, href)}>
      {children}
    </a>
  ),
  // 代码块（rehype-highlight 会给它加 hljs/language className）由 pre 包裹，
  // 原样渲染；没有 className 的内联代码若本身是绝对文件路径，则渲染成可点击
  // 的打开按钮。
  code: ({ className, children }) => {
    if (className) return <code className={className}>{children}</code>
    const text = extractCodeText(children)
    const target = resolveOpenablePath(text)
    if (target) return <InlinePathChip target={target} children={children} />
    return <code>{children}</code>
  },
}

interface MessageItemProps {
  message: Message
}

// memoized: during streaming only the last assistant message gets a new object
// identity (see patchLastAssistant), so historical items bail out of the
// expensive markdown + highlight.js re-render.
export const MessageItem = memo(function MessageItem({ message }: MessageItemProps) {
  const { role } = message
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!message.content) return
    void navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  // ── User: right-aligned warm bubble ────────────────────────────────
  if (role === 'user') {
    return (
      <div className="group relative flex animate-fade-in justify-end">
        <div className="flex max-w-[82%] flex-col gap-2 rounded-[18px] bg-[var(--lm-bg-bubble)] px-3 py-2.5 text-[14px] leading-relaxed text-[var(--lm-text-primary)] shadow-sm">
          {message.attachments && message.attachments.length > 0 && (
            <AttachmentStrip attachments={message.attachments} />
          )}
          {message.content && <span className="whitespace-pre-wrap px-1">{message.content}</span>}

          <div className="absolute -bottom-2 left-auto right-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 rounded-md border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--lm-text-muted)] shadow-sm hover:text-[var(--lm-text-primary)]"
              title="复制消息"
            >
              {copied ? <Check size={10} className="text-[var(--lm-success)]" /> : <Copy size={10} />}
              <span>{copied ? '已复制' : '复制'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── System / tool notices ──────────────────────────────────────────
  if (role === 'system' || role === 'tool') {
    const isError = message.variant === 'error'
    return (
      <div className="flex animate-fade-in justify-center">
        <div
          className={
            isError
              ? 'flex items-center gap-2 rounded-lg border border-[var(--lm-error)]/40 bg-[var(--lm-error)]/10 px-3 py-2 text-[12px] text-[var(--lm-error)]'
              : 'rounded-lg border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-3 py-2 text-[12px] text-[var(--lm-text-muted)]'
          }
        >
          {isError && <AlertTriangle size={13} className="shrink-0" />}
          <span className="whitespace-pre-wrap">{message.content}</span>
        </div>
      </div>
    )
  }

  // ── Assistant: avatar + flowing prose ──────────────────────────────
  // 流式回合带有序 segments（text/tool 交错）；历史消息等无 segments 的
  // 场景回退到旧的 thinking → toolCalls → content 顺序。
  const hasSegments = (message.segments?.length ?? 0) > 0

  return (
    <div className="group relative flex animate-fade-in gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#4176E6] to-[#679EFE] text-white shadow-xs">
        <GitBranch size={14} />
      </div>

      <div className="min-w-0 flex-1">
        {message.thinking && (
          <ThinkingBlock content={message.thinking} state={message.thinkingState} />
        )}

        {hasSegments ? (
          <div className="space-y-2.5">
            {message.segments!.map((seg) => {
              if (seg.kind === 'tool') {
                const toolCall = message.toolCalls?.find((tc) => tc.id === seg.toolCallId)
                return toolCall ? (
                  <ToolCallBlock key={seg.toolCallId} toolCall={toolCall} />
                ) : null
              }
              return (
                <div key={seg.id} className="lm-markdown">
                  <Markdown
                    remarkPlugins={REMARK_PLUGINS}
                    rehypePlugins={REHYPE_PLUGINS}
                    components={MARKDOWN_COMPONENTS}
                  >
                    {seg.content}
                  </Markdown>
                </div>
              )
            })}
          </div>
        ) : (
          <>
            {message.toolCalls && message.toolCalls.length > 0 && (
              <div className="mb-2.5 space-y-1.5">
                {message.toolCalls.map((tc) => (
                  <ToolCallBlock key={tc.id} toolCall={tc} />
                ))}
              </div>
            )}

            {message.content ? (
              <div className="relative">
                <div className="lm-markdown">
                  <Markdown
                    remarkPlugins={REMARK_PLUGINS}
                    rehypePlugins={REHYPE_PLUGINS}
                    components={MARKDOWN_COMPONENTS}
                  >
                    {message.content}
                  </Markdown>
                </div>

                {/* Hover Action Bar */}
                <div className="mt-1 flex items-center gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--lm-text-muted)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]"
                    title="复制回答"
                  >
                    {copied ? <Check size={11} className="text-[var(--lm-success)]" /> : <Copy size={11} />}
                    <span>{copied ? '已复制' : '复制回答'}</span>
                  </button>
                </div>
              </div>
            ) : message.thinkingState === 'streaming' ? (
              <span className="lm-pulse text-[13px] text-[var(--lm-text-muted)]">思考中…</span>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
})
