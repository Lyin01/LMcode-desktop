import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from '../src/renderer/stores/session-store'

/**
 * 流式回合的有序 segments：text 与工具调用按事件到达顺序交错，
 * 是「思考 → 调用工具 → 输出」逐步渲染的数据基础。
 */
describe('desktop session stream segments', () => {
  beforeEach(() => {
    useSessionStore.setState({
      currentSessionId: 'session-a',
      sessions: [
        {
          id: 'session-a',
          workDir: 'C:/repo-a',
          createdAt: 1,
          updatedAt: 1,
          thinkingLevel: 'medium',
          permission: 'manual',
          contextTokens: 0,
          maxContextTokens: 1_000,
          isStreaming: false,
        },
      ],
      messages: [],
      isStreaming: false,
      streamStatus: null,
      bg: {},
    })
  })

  const startTurn = (): void => {
    useSessionStore.getState().handleEvent('session-a', {
      type: 'turn.started',
      turnId: 1,
      origin: { kind: 'user' },
      agentId: 'main',
      sessionId: 'session-a',
    })
  }

  const delta = (text: string): void => {
    useSessionStore.getState().handleEvent('session-a', {
      type: 'assistant.delta',
      turnId: 1,
      delta: text,
      agentId: 'main',
      sessionId: 'session-a',
    })
  }

  const toolStarted = (id: string): void => {
    useSessionStore.getState().handleEvent('session-a', {
      type: 'tool.call.started',
      turnId: 1,
      toolCallId: id,
      name: 'Bash',
      args: { command: 'pwd' },
      agentId: 'main',
      sessionId: 'session-a',
    })
  }

  const toolResult = (id: string): void => {
    useSessionStore.getState().handleEvent('session-a', {
      type: 'tool.result',
      turnId: 1,
      toolCallId: id,
      output: 'ok',
      agentId: 'main',
      sessionId: 'session-a',
    })
  }

  const lastMessage = () => useSessionStore.getState().messages.at(-1)!

  it('interleaves text and tool segments in arrival order', () => {
    startTurn()
    delta('先看看代码')
    toolStarted('t1')
    toolResult('t1')
    delta('找到问题了')
    toolStarted('t2')
    toolResult('t2')
    delta('总结')

    const msg = lastMessage()
    expect(msg.segments).toEqual([
      { kind: 'text', id: expect.any(String), content: '先看看代码' },
      { kind: 'tool', toolCallId: 't1' },
      { kind: 'text', id: expect.any(String), content: '找到问题了' },
      { kind: 'tool', toolCallId: 't2' },
      { kind: 'text', id: expect.any(String), content: '总结' },
    ])
    // 扁平 content 保持累积，复制/搜索不受影响。
    expect(msg.content).toBe('先看看代码找到问题了总结')
    expect(msg.toolCalls).toHaveLength(2)
    expect(msg.toolCalls![0]!.status).toBe('completed')
  })

  it('merges adjacent deltas into a single text segment', () => {
    startTurn()
    delta('你')
    delta('好')
    delta('！')

    expect(lastMessage().segments).toEqual([
      { kind: 'text', id: expect.any(String), content: '你好！' },
    ])
  })

  it('keeps segment order stable while a tool finishes mid-stream', () => {
    startTurn()
    toolStarted('t1')
    toolResult('t1')
    delta('完成')

    const msg = lastMessage()
    expect(msg.segments).toEqual([
      { kind: 'tool', toolCallId: 't1' },
      { kind: 'text', id: expect.any(String), content: '完成' },
    ])
    expect(msg.toolCalls![0]!.status).toBe('completed')
  })

  it('builds segments for messages that were added without any (historical)', () => {
    useSessionStore.setState({
      messages: [
        { id: 'hist-1', role: 'assistant', content: 'old', timestamp: 0, toolCalls: [] },
      ],
    })
    delta('new')

    const msg = lastMessage()
    expect(msg.segments).toEqual([
      { kind: 'text', id: expect.any(String), content: 'new' },
    ])
    expect(msg.content).toBe('oldnew')
  })

  it('leaves segments untouched by non-content events', () => {
    startTurn()
    delta('你好')
    useSessionStore.getState().handleEvent('session-a', {
      type: 'tool.progress',
      turnId: 1,
      toolCallId: 'ghost',
      update: { kind: 'status', text: '50%' },
      agentId: 'main',
      sessionId: 'session-a',
    })

    expect(lastMessage().segments).toEqual([
      { kind: 'text', id: expect.any(String), content: '你好' },
    ])
  })
})
