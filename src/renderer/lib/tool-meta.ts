import {
  KeyRound,
  Terminal,
  FileText,
  SquarePen,
  Search,
  ListChecks,
  Users,
  GitBranch,
  type LucideIcon,
} from 'lucide-react'

export interface ToolMeta {
  variant: 'terminal' | 'read' | 'write' | 'edit' | 'search' | 'todo' | 'subagent' | 'other'
  title: string
  icon: LucideIcon
  /** 一句话摘要：命令首词 / 文件路径 / 查询内容 */
  summary?: string
}

function firstStringValue(args: Record<string, unknown>, keys: string[]): string | undefined {
  if (!args) return undefined
  for (const key of keys) {
    const v = args[key]
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return undefined
}

/** 只保留路径的最后两级，Windows 盘符前缀去掉，便于单行展示 */
function shortPath(p: string): string {
  return p.replace(/^[a-zA-Z]:[/\\]/, '').split(/[/\\]/).slice(-2).join('/')
}

/**
 * 根据工具名 + 参数推断显示元信息（图标/标题/摘要），对齐 DeepSeek-Harness
 * 的工具卡片风格。未知工具回退为 GitBranch + 原始名称。
 */
export function getToolMeta(toolName: string, argsRaw?: string): ToolMeta {
  const name = (toolName ?? '').toLowerCase()
  let args: Record<string, unknown> | null = null
  if (argsRaw) {
    try {
      args = JSON.parse(argsRaw)
    } catch {
      args = null
    }
  }
  const pick = (keys: string[]): string | undefined =>
    firstStringValue(args ?? {}, keys)

  if (name.includes('command') || name.includes('bash') || name.includes('pwsh') || name.includes('terminal') || name.includes('exec')) {
    const cmd = pick(['CommandLine', 'command', 'cmd', 'script'])
    const summary = cmd ? cmd.split(' ')[0]?.slice(0, 50) : undefined
    return { variant: 'terminal', title: 'Bash', icon: Terminal, summary }
  }
  if (name.includes('view_file') || name.includes('read_file') || name.includes('read_url') || name.startsWith('read')) {
    const target = pick(['AbsolutePath', 'TargetFile', 'path', 'filePath', 'Url', 'url'])
    return { variant: 'read', title: 'Read', icon: FileText, summary: target ? shortPath(target) : undefined }
  }
  if (name.includes('write_to_file') || name.includes('write_file') || name.includes('create_file') || name.startsWith('write')) {
    const target = pick(['TargetFile', 'AbsolutePath', 'path', 'filePath'])
    return { variant: 'write', title: 'Write', icon: KeyRound, summary: target ? shortPath(target) : undefined }
  }
  if (name.includes('replace_file') || name.includes('multi_replace') || name.includes('edit_file') || name.startsWith('edit')) {
    const target = pick(['TargetFile', 'AbsolutePath', 'path', 'filePath'])
    return { variant: 'edit', title: 'Edit', icon: SquarePen, summary: target ? shortPath(target) : undefined }
  }
  if (name.includes('search') || name.includes('grep') || name.includes('list_dir') || name.includes('glob') || name.includes('find')) {
    const query = pick(['Query', 'query', 'pattern', 'DirectoryPath', 'path'])
    return { variant: 'search', title: 'Search', icon: Search, summary: query ? `"${query.slice(0, 40)}"` : undefined }
  }
  if (name.includes('todo') || name.includes('task')) {
    const prompt = pick(['Prompt', 'title', 'task', 'description'])
    return { variant: 'todo', title: 'TodoList', icon: ListChecks, summary: prompt ? prompt.slice(0, 40) : undefined }
  }
  if (name.includes('subagent') || name.includes('agent')) {
    const role = pick(['Role', 'role', 'name', 'Prompt'])
    return { variant: 'subagent', title: 'Subagent', icon: Users, summary: role ? role.slice(0, 40) : undefined }
  }
  const fallback = args
    ? Object.values(args).find((v): v is string => typeof v === 'string' && v.trim() !== '')
    : undefined
  return {
    variant: 'other',
    title: toolName || 'Tool',
    icon: GitBranch,
    summary: typeof fallback === 'string' && fallback ? fallback.slice(0, 40) : undefined,
  }
}
