import { useEffect, useState, useRef, useCallback, type ReactNode } from 'react'
import {
  X,
  Sun,
  Moon,
  Monitor,
  Minimize2,
  Download,
  Check,
  Settings,
  Brain,
  Blocks,
  Rabbit,
  FileCog,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'
import { useConfigStore } from '@/stores/config-store'
import type { ThemePref } from '@/lib/theme'
import { THINKING_OPTIONS, type ThinkingEffort } from '@/lib/thinking'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
  theme: ThemePref
  onThemeChange: (theme: ThemePref) => void
  onOpenExtensions?: () => void
}

const PERMISSION_MODES = [
  { value: 'manual', label: '手动审批' },
  { value: 'auto', label: '自动允许' },
  { value: 'yolo', label: 'YOLO 模式' },
]

const THEME_OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor },
]

type SettingsTab = 'general' | 'model' | 'extensions' | 'agent'

const NAV_ITEMS: { id: SettingsTab; label: string; icon: typeof Settings }[] = [
  { id: 'general', label: '通用设置', icon: Settings },
  { id: 'model', label: '模型', icon: Brain },
  { id: 'extensions', label: '插件', icon: Blocks },
  { id: 'agent', label: 'Agent 预设', icon: Rabbit },
]

const selectClass =
  'w-full rounded-lg border border-[var(--lm-border-strong)] bg-[var(--lm-bg-surface)] px-3 py-2 text-[14px] text-[var(--lm-text-primary)] outline-none transition-colors focus:border-[var(--lm-accent)] disabled:cursor-not-allowed disabled:opacity-50'

export function SettingsPanel({
  open,
  onClose,
  theme,
  onThemeChange,
  onOpenExtensions,
}: SettingsPanelProps) {
  const currentSessionId = useSessionStore((s) => s.currentSessionId)
  const sessionThinkingLevel = useSessionStore((s) => s.thinkingLevel)
  const sessionPermission = useSessionStore((s) => s.permission)
  const setThinkingPreference = useSessionStore((s) => s.setThinkingPreference)
  const config = useConfigStore((s) => s.config)
  const updateConfig = useConfigStore((s) => s.updateConfig)

  const providerIds = Object.keys(config?.providers ?? {})
  const currentProvider = config?.defaultProvider ?? ''

  const [tab, setTab] = useState<SettingsTab>('general')
  const [permission, setPermission] = useState('manual')
  const [version, setVersion] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [compacting, setCompacting] = useState(false)
  const [compactSuccess, setCompactSuccess] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState(false)

  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPermission(sessionPermission)
  }, [sessionPermission])

  useEffect(() => {
    if (!open || version) return
    void window.lmcodeAPI.getVersion().then(setVersion).catch(() => {})
  }, [open, version])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (open && panelRef.current) panelRef.current.focus()
  }, [open])

  const handleSessionSettingChange = useCallback(
    async (key: string, value: string, sessionMethod: (id: string, val: string) => Promise<void>) => {
      setSaving(key)
      try {
        if (currentSessionId) await sessionMethod(currentSessionId, value)
      } catch (err) {
        console.error(`Failed to update ${key}:`, err)
      } finally {
        setSaving(null)
      }
    },
    [currentSessionId],
  )

  const handleThinkingChange = async (value: ThinkingEffort) => {
    setSaving('thinkingLevel')
    try {
      await setThinkingPreference(value)
    } catch (err) {
      console.error('Failed to update thinkingLevel:', err)
    } finally {
      setSaving(null)
    }
  }

  const handleProviderChange = useCallback(
    async (value: string) => {
      if (!value) return
      setSaving('provider')
      try {
        await updateConfig({ defaultProvider: value })
      } catch (err) {
        console.error('Failed to update provider:', err)
      } finally {
        setSaving(null)
      }
    },
    [updateConfig],
  )

  const handlePermissionChange = async (value: string) => {
    setPermission(value)
    await handleSessionSettingChange('permission', value, window.lmcodeAPI.setPermission)
  }

  const handleCompact = async () => {
    if (!currentSessionId || compacting) return
    setCompacting(true)
    try {
      await window.lmcodeAPI.compactSession(currentSessionId)
      setCompactSuccess(true)
      setTimeout(() => setCompactSuccess(false), 2000)
    } catch (err) {
      console.error('Failed to compact session:', err)
    } finally {
      setCompacting(false)
    }
  }

  const handleExport = async () => {
    if (!currentSessionId || exporting) return
    setExporting(true)
    try {
      await window.lmcodeAPI.exportSession(currentSessionId)
      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 2000)
    } catch (err) {
      console.error('Failed to export session:', err)
    } finally {
      setExporting(false)
    }
  }

  const handleOpenConfigFile = useCallback(async () => {
    try {
      const home = await window.lmcodeAPI.getHomeDir()
      const configPath = `${home.replace(/[\\/]+$/, '')}/.lmcode/config.toml`
      await window.lmcodeAPI.openPath(configPath)
    } catch (err) {
      console.error('Failed to open config file:', err)
    }
  }, [])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-6"
      ref={panelRef}
      tabIndex={-1}
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 flex h-[min(560px,90vh)] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-[var(--lm-border)] bg-[var(--lm-bg-base)] shadow-[var(--lm-shadow-pop)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--lm-border)] px-4 py-3">
          <h2 className="text-[15px] font-semibold text-[var(--lm-text-primary)]">设置</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => void handleOpenConfigFile()}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] text-[var(--lm-text-secondary)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]"
            >
              <FileCog size={14} />
              打开配置文件
            </button>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-[var(--lm-text-muted)] transition-colors hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Sidebar navigation */}
          <nav className="w-[172px] shrink-0 space-y-0.5 border-r border-[var(--lm-border)] p-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                    active
                      ? 'bg-[var(--lm-bg-hover)] text-[var(--lm-text-primary)]'
                      : 'text-[var(--lm-text-secondary)] hover:bg-[var(--lm-bg-hover)] hover:text-[var(--lm-text-primary)]',
                  )}
                >
                  <Icon size={15} className={active ? 'text-[var(--lm-accent-text)]' : ''} />
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Content */}
          <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-5 py-4">
            {tab === 'general' && (
              <div>
                <SectionRow
                  label="外观主题"
                  description="选择 LMCODE 的显示主题"
                >
                  <div className="flex gap-1.5 rounded-xl bg-[var(--lm-bg-hover)] p-1">
                    {THEME_OPTIONS.map((opt) => {
                      const Icon = opt.icon
                      const active = theme === opt.value
                      return (
                        <button
                          key={opt.value}
                          onClick={() => onThemeChange(opt.value)}
                          className={cn(
                            'flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors',
                            active
                              ? 'bg-[var(--lm-bg-surface)] text-[var(--lm-text-primary)] shadow-[var(--lm-shadow-soft)]'
                              : 'text-[var(--lm-text-muted)] hover:text-[var(--lm-text-secondary)]',
                          )}
                        >
                          <Icon size={14} />
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </SectionRow>

                <Divider />

                <SectionRow label="常用快捷键" description="对话与命令的快捷操作">
                  <div className="space-y-1.5 text-[12px]">
                    <KbdRow label="发送消息" keys="Ctrl + Enter" />
                    <KbdRow label="斜杠命令菜单" keys="/" />
                    <KbdRow label="取消生成 / 关闭弹窗" keys="Esc" />
                  </div>
                </SectionRow>

                <div className="mt-6 border-t border-[var(--lm-border)] pt-3 text-[11px] text-[var(--lm-text-muted)]">
                  LMCODE Desktop{version ? ` v${version}` : ''} · Enterprise Edition
                </div>
              </div>
            )}

            {tab === 'model' && (
              <div>
                <SectionRow
                  label="提供商"
                  description="设置新会话默认使用的 AI 服务提供商"
                >
                  <select
                    value={currentProvider}
                    disabled={saving === 'provider'}
                    onChange={(e) => void handleProviderChange(e.target.value)}
                    className={cn(selectClass, 'w-[180px]')}
                  >
                    <option value="" disabled>
                      未设置默认提供商
                    </option>
                    {providerIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </select>
                </SectionRow>

                <Divider />

                <SectionRow
                  label="思考深度"
                  description="控制模型在回答前的推理强度"
                >
                  <select
                    value={sessionThinkingLevel}
                    disabled={saving === 'thinkingLevel'}
                    onChange={(e) => handleThinkingChange(e.target.value as ThinkingEffort)}
                    className={cn(selectClass, 'w-[180px]')}
                  >
                    {THINKING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </SectionRow>

                <Divider />

                <SectionRow
                  label="权限执行模式"
                  description="模型可在输入框左下角快捷切换"
                >
                  <select
                    value={permission}
                    disabled={saving === 'permission'}
                    onChange={(e) => handlePermissionChange(e.target.value)}
                    className={cn(selectClass, 'w-[180px]')}
                  >
                    {PERMISSION_MODES.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </SectionRow>
              </div>
            )}

            {tab === 'extensions' && (
              <div>
                <SectionRow
                  label="插件与扩展"
                  description="技能（Skills）与 MCP 服务器管理"
                >
                  <button
                    onClick={() => {
                      onClose()
                      onOpenExtensions?.()
                    }}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-3 py-2 text-[13px] text-[var(--lm-text-primary)] transition-colors hover:bg-[var(--lm-bg-hover)]"
                  >
                    <Blocks size={14} className="text-[var(--lm-accent-text)]" />
                    打开扩展面板
                  </button>
                </SectionRow>
                <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--lm-text-muted)]">
                  管理可复用的技能模块、MCP 服务器连接与授权状态。
                </p>
              </div>
            )}

            {tab === 'agent' && (
              <div>
                <SectionRow
                  label="会话维护与管理"
                  description="压缩可提取长会话核心记忆并清理冗余历史，释放上下文空间"
                >
                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      onClick={handleCompact}
                      disabled={!currentSessionId || compacting}
                      className="flex items-center gap-2 rounded-lg border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-3 py-2 text-[12.5px] text-[var(--lm-text-primary)] transition-colors hover:bg-[var(--lm-bg-hover)] disabled:opacity-50"
                    >
                      <Minimize2 size={14} className="text-[var(--lm-accent-text)]" />
                      <span>压缩上下文 (/compact)</span>
                      {compactSuccess ? (
                        <span className="flex items-center gap-1 text-[11px] text-[var(--lm-success)]">
                          <Check size={12} /> 已压缩
                        </span>
                      ) : compacting ? (
                        <span className="text-[11px] text-[var(--lm-text-muted)]">压缩中…</span>
                      ) : null}
                    </button>
                    <button
                      onClick={handleExport}
                      disabled={!currentSessionId || exporting}
                      className="flex items-center gap-2 rounded-lg border border-[var(--lm-border)] bg-[var(--lm-bg-surface)] px-3 py-2 text-[12.5px] text-[var(--lm-text-primary)] transition-colors hover:bg-[var(--lm-bg-hover)] disabled:opacity-50"
                    >
                      <Download size={14} className="text-[var(--lm-text-muted)]" />
                      <span>导出当前会话历史</span>
                      {exportSuccess && (
                        <span className="flex items-center gap-1 text-[11px] text-[var(--lm-success)]">
                          <Check size={12} /> 已导出
                        </span>
                      )}
                    </button>
                  </div>
                </SectionRow>

                <Divider />

                <SectionRow
                  label="繁忙时 Enter 键行为"
                  description="仅在智能体运行时生效；Ctrl + Enter 用于转向新方向"
                >
                  <span className="shrink-0 rounded-lg bg-[var(--lm-bg-hover)] px-3 py-2 text-[12.5px] text-[var(--lm-text-secondary)]">
                    排队发送
                  </span>
                </SectionRow>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Divider() {
  return <div className="border-t border-[var(--lm-border)]" />
}

function SectionRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium text-[var(--lm-text-primary)]">{label}</div>
        {description && (
          <div className="mt-0.5 text-[11px] leading-relaxed text-[var(--lm-text-muted)]">
            {description}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center">{children}</div>
    </div>
  )
}

function KbdRow({ label, keys }: { label: string; keys: string }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <span className="text-[var(--lm-text-secondary)]">{label}</span>
      <kbd className="rounded bg-[var(--lm-bg-code)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lm-text-muted)]">
        {keys}
      </kbd>
    </div>
  )
}
