import type { Event } from '@lmcode-cli/lmcode-sdk'
import type { ThinkingEffort } from '@/lib/thinking'

export type {
  ApprovalRequestPayload,
  ApprovalResponsePayload,
  InteractionSettledPayload,
  PendingInteraction,
  QuestionRequestPayload,
  QuestionResponsePayload,
  SessionEventPayload,
} from '../../shared/ipc-types'

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  timestamp: number
  thinking?: string
  thinkingState?: 'streaming' | 'complete' | 'hidden'
  toolCalls?: ToolCallInfo[]
  /**
   * 流式回合内按事件到达顺序排列的渲染片段（text / tool 交错）。
   * 由 session-store reducer 在 `assistant.delta` / `tool.call.started`
   * 时维护；MessageItem 有它时按序渲染，否则回退到旧的
   * thinking → toolCalls → content 顺序（历史消息等无顺序信息的场景）。
   */
  segments?: MessageSegment[]
  /** Visual flavor for system notices: an error (red) or a neutral notice. */
  variant?: 'error' | 'notice'
  attachments?: readonly UserAttachment[]
}

/** 一条 assistant 消息内的有序渲染片段，text 与工具调用按真实发生顺序交错。 */
export type MessageSegment =
  | { readonly kind: 'text'; readonly id: string; readonly content: string }
  | { readonly kind: 'tool'; readonly toolCallId: string }

export interface UserAttachment {
  readonly id: string
  readonly kind: 'text' | 'image'
  readonly name: string
  readonly filePath?: string
  readonly sizeBytes?: number
  readonly truncated?: boolean
  readonly previewUrl?: string
}

export interface ToolCallInfo {
  id: string
  toolName: string
  args: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  result?: string
  progress?: string
  startedAt?: number
  endedAt?: number
}

export interface TokenUsageSummary {
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
}

export interface SessionInfo {
  id: string
  title?: string
  workDir: string
  createdAt: number
  updatedAt: number
  model?: string
  thinkingLevel: ThinkingEffort
  permission: string
  contextTokens: number
  maxContextTokens: number
  usage?: TokenUsageSummary
  isStreaming: boolean
}

export interface QueuedUserMessage {
  readonly id: string
  readonly text: string
  readonly createdAt: number
  readonly attachments: readonly UserAttachment[]
}

export type AgentEvent = Event
