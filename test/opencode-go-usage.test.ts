import { describe, expect, it, vi } from 'vitest'
import type { LmcodeConfig } from '@lmcode-cli/lmcode-sdk'
import {
  fetchOpenCodeGoUsage,
  parseOpenCodeGoUsageResponse,
  resolveOpenCodeGoProvider,
} from '../src/main/opencode-go-usage'
import { isOpenCodeGoBaseUrl } from '../src/shared/opencode-go'

const responseBody = {
  usage: {
    rolling: {
      status: 'ok',
      percent: 3,
      resetsAt: '2026-08-16T06:24:32.707Z',
    },
    weekly: {
      status: 'ok',
      percent: 63,
      resetsAt: '2026-08-17T00:00:00.707Z',
    },
    monthly: {
      status: 'ok',
      percent: 33,
      resetsAt: '2026-09-07T16:09:24.707Z',
    },
  },
}

function makeConfig(overrides: Partial<LmcodeConfig> = {}): LmcodeConfig {
  return {
    providers: {
      other: {
        type: 'openai',
        apiKey: 'other-key',
        baseUrl: 'https://api.example.com/v1',
      },
      'opencode-go': {
        type: 'openai',
        apiKey: 'go-key',
        baseUrl: 'https://opencode.ai/zen/go/v1',
      },
    },
    defaultProvider: 'other',
    ...overrides,
  }
}

describe('OpenCode Go usage client', () => {
  it('recognizes only the official Go API base URL', () => {
    expect(isOpenCodeGoBaseUrl('https://opencode.ai/zen/go/v1')).toBe(true)
    expect(isOpenCodeGoBaseUrl('https://opencode.ai/zen/go/v1/')).toBe(true)
    expect(isOpenCodeGoBaseUrl('http://opencode.ai/zen/go/v1')).toBe(false)
    expect(isOpenCodeGoBaseUrl('https://opencode.ai.evil.test/zen/go/v1')).toBe(false)
    expect(isOpenCodeGoBaseUrl('https://opencode.ai/zen/v1')).toBe(false)
  })

  it('prefers the configured default Go provider and supports provider env keys', () => {
    const config = makeConfig({
      providers: {
        first: {
          type: 'openai',
          apiKey: 'first-key',
          baseUrl: 'https://opencode.ai/zen/go/v1',
        },
        preferred: {
          type: 'openai_responses',
          baseUrl: 'https://opencode.ai/zen/go/v1',
          env: { OPENAI_API_KEY: 'env-key' },
        },
      },
      defaultProvider: 'preferred',
    })

    expect(resolveOpenCodeGoProvider(config)).toEqual({ id: 'preferred', apiKey: 'env-key' })
  })

  it('parses all three usage windows', () => {
    expect(parseOpenCodeGoUsageResponse(responseBody)).toEqual(responseBody.usage)
  })

  it('rejects incomplete or invalid provider data', () => {
    expect(() => parseOpenCodeGoUsageResponse({ usage: {} })).toThrow(/无法识别/)
    expect(() =>
      parseOpenCodeGoUsageResponse({
        ...responseBody,
        usage: {
          ...responseBody.usage,
          weekly: { ...responseBody.usage.weekly, percent: Number.NaN },
        },
      }),
    ).toThrow(/无法识别/)
  })

  it('requests usage with the provider key and returns no credential data', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const snapshot = await fetchOpenCodeGoUsage(makeConfig(), {
      fetchImpl,
      now: () => new Date('2026-08-16T05:00:00.000Z'),
    })

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://opencode.ai/zen/go/v1/usage',
      expect.objectContaining({
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer go-key',
        },
        redirect: 'error',
      }),
    )
    expect(snapshot).toEqual({
      providerId: 'opencode-go',
      fetchedAt: '2026-08-16T05:00:00.000Z',
      usage: responseBody.usage,
    })
    expect(JSON.stringify(snapshot)).not.toContain('go-key')
  })

  it('returns null when Go is not configured and reports auth failures clearly', async () => {
    const fetchImpl = vi.fn<typeof fetch>()
    await expect(
      fetchOpenCodeGoUsage(
        makeConfig({
          providers: {
            other: {
              type: 'openai',
              apiKey: 'key',
              baseUrl: 'https://api.example.com/v1',
            },
          },
        }),
        { fetchImpl },
      ),
    ).resolves.toBeNull()
    expect(fetchImpl).not.toHaveBeenCalled()

    fetchImpl.mockResolvedValue(new Response('{}', { status: 401 }))
    await expect(fetchOpenCodeGoUsage(makeConfig(), { fetchImpl })).rejects.toThrow(
      /API Key 无效或已过期/,
    )
  })
})
