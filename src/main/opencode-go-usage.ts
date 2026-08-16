import type { LmcodeConfig } from '@lmcode-cli/lmcode-sdk'
import {
  OPEN_CODE_GO_API_BASE_URL,
  isOpenCodeGoBaseUrl,
  type OpenCodeGoUsagePeriod,
  type OpenCodeGoUsageSnapshot,
  type OpenCodeGoUsageWindow,
} from '../shared/opencode-go.js'

const REQUEST_TIMEOUT_MS = 10_000
const USAGE_WINDOWS: readonly OpenCodeGoUsageWindow[] = ['rolling', 'weekly', 'monthly']

interface OpenCodeGoProvider {
  readonly id: string
  readonly apiKey: string | undefined
}

type FetchImplementation = typeof globalThis.fetch

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed === undefined || trimmed.length === 0 ? undefined : trimmed
}

export function resolveOpenCodeGoProvider(config: LmcodeConfig): OpenCodeGoProvider | undefined {
  const orderedProviderIds: string[] = []
  const seen = new Set<string>()
  const append = (providerId: string | undefined): void => {
    if (providerId === undefined || seen.has(providerId)) return
    seen.add(providerId)
    orderedProviderIds.push(providerId)
  }

  append(config.defaultProvider)
  if (config.defaultModel !== undefined) append(config.models?.[config.defaultModel]?.provider)
  for (const providerId of Object.keys(config.providers)) append(providerId)

  for (const providerId of orderedProviderIds) {
    const provider = config.providers[providerId]
    if (
      provider === undefined ||
      provider.enabled === false ||
      !isOpenCodeGoBaseUrl(provider.baseUrl)
    ) {
      continue
    }

    return {
      id: providerId,
      apiKey: nonEmpty(provider.apiKey) ?? nonEmpty(provider.env?.['OPENAI_API_KEY']),
    }
  }

  return undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseUsagePeriod(value: unknown): OpenCodeGoUsagePeriod {
  if (!isRecord(value)) throw new Error('OpenCode Go 返回了无法识别的用量数据')

  const status = value['status']
  const percent = value['percent']
  const resetsAt = value['resetsAt']
  if (
    typeof status !== 'string' ||
    status.length === 0 ||
    typeof percent !== 'number' ||
    !Number.isFinite(percent) ||
    percent < 0 ||
    typeof resetsAt !== 'string' ||
    !Number.isFinite(Date.parse(resetsAt))
  ) {
    throw new Error('OpenCode Go 返回了无法识别的用量数据')
  }

  return { status, percent, resetsAt }
}

export function parseOpenCodeGoUsageResponse(
  value: unknown,
): Readonly<Record<OpenCodeGoUsageWindow, OpenCodeGoUsagePeriod>> {
  if (!isRecord(value) || !isRecord(value['usage'])) {
    throw new Error('OpenCode Go 返回了无法识别的用量数据')
  }

  const rawUsage = value['usage']
  const parsed = {} as Record<OpenCodeGoUsageWindow, OpenCodeGoUsagePeriod>
  for (const window of USAGE_WINDOWS) parsed[window] = parseUsagePeriod(rawUsage[window])
  return parsed
}

function requestError(status: number): Error {
  if (status === 401 || status === 403) {
    return new Error('OpenCode Go API Key 无效或已过期')
  }
  if (status === 429) return new Error('OpenCode Go 用量查询过于频繁，请稍后重试')
  return new Error(`读取 OpenCode Go 用量失败（HTTP ${status}）`)
}

export async function fetchOpenCodeGoUsage(
  config: LmcodeConfig,
  options: {
    readonly fetchImpl?: FetchImplementation
    readonly now?: () => Date
    readonly timeoutMs?: number
  } = {},
): Promise<OpenCodeGoUsageSnapshot | null> {
  const provider = resolveOpenCodeGoProvider(config)
  if (provider === undefined) return null
  if (provider.apiKey === undefined) throw new Error('OpenCode Go API Key 未配置')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS)

  try {
    const response = await (options.fetchImpl ?? globalThis.fetch)(
      `${OPEN_CODE_GO_API_BASE_URL}/usage`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        redirect: 'error',
        signal: controller.signal,
      },
    )

    if (!response.ok) throw requestError(response.status)

    return {
      providerId: provider.id,
      fetchedAt: (options.now ?? (() => new Date()))().toISOString(),
      usage: parseOpenCodeGoUsageResponse(await response.json()),
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('读取 OpenCode Go 用量超时')
    }
    if (error instanceof TypeError) throw new Error('无法连接 OpenCode Go 用量接口')
    throw error
  } finally {
    clearTimeout(timeout)
  }
}
