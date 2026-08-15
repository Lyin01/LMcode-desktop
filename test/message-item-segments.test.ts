import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MessageItem } from '@/components/MessageItem'
import type { Message } from '@/types'

/**
 * 渲染层验证：有 segments 时 text / tool 按到达顺序交错输出；
 * 无 segments（历史消息）回退到 toolCalls → content；内联路径渲染为可点击。
 */
function renderMessage(message: Message): string {
  return renderToStaticMarkup(createElement(MessageItem, { message }))
}

function makeToolCall(id: string, toolName = 'Bash') {
  return { id, toolName, args: '{}', status: 'completed' as const }
}

describe('MessageItem segment rendering', () => {
  it('renders text and tool segments in arrival order (text → tool → text)', () => {
    const message: Message = {
      id: 'm1',
      role: 'assistant',
      content: '先看看代码找到问题了',
      timestamp: 0,
      toolCalls: [makeToolCall('t1')],
      segments: [
        { kind: 'text', id: 's1', content: '先看看代码' },
        { kind: 'tool', toolCallId: 't1' },
        { kind: 'text', id: 's2', content: '找到问题了' },
      ],
    }
    const html = renderMessage(message)
    const firstText = html.indexOf('先看看代码')
    const toolName = html.indexOf('Bash')
    const secondText = html.indexOf('找到问题了')
    expect(firstText).toBeGreaterThanOrEqual(0)
    expect(toolName).toBeGreaterThan(firstText)
    expect(secondText).toBeGreaterThan(toolName)
  })

  it('falls back to toolCalls-first order when segments are absent (historical)', () => {
    const message: Message = {
      id: 'm2',
      role: 'assistant',
      content: '总结',
      timestamp: 0,
      toolCalls: [makeToolCall('t1')],
    }
    const html = renderMessage(message)
    expect(html.indexOf('Bash')).toBeLessThan(html.indexOf('总结'))
  })

  it('renders an inline absolute path as a clickable open button', () => {
    const message: Message = {
      id: 'm3',
      role: 'assistant',
      content: '报告在 `E:/out/report.html`',
      timestamp: 0,
      segments: [
        { kind: 'text', id: 's1', content: '报告在 `E:/out/report.html`' },
      ],
    }
    const html = renderMessage(message)
    expect(html).toContain('report.html')
    expect(html).toContain('aria-label="打开文件 E:/out/report.html"')
  })

  it('does not turn ordinary inline code into an open button', () => {
    const message: Message = {
      id: 'm4',
      role: 'assistant',
      content: '运行 `npm run build` 即可',
      timestamp: 0,
      segments: [
        { kind: 'text', id: 's1', content: '运行 `npm run build` 即可' },
      ],
    }
    const html = renderMessage(message)
    expect(html).toContain('npm run build')
    expect(html).not.toContain('打开文件')
  })
})
