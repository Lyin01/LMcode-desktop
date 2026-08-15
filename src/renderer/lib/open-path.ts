/**
 * 从对话文本/链接中解析「可以交给系统打开」的本地路径或外链。
 * 纯函数，便于单元测试；渲染层调用它们决定点击行为。
 */

/** Windows 绝对路径：盘符后跟 `\` 或 `/`（如 `E:\a\b.txt`、`C:/x/y`）。 */
function isWindowsAbsolutePath(input: string): boolean {
  return /^[A-Za-z]:[\\/]/.test(input)
}

/** POSIX 绝对路径：以 `/` 开头（如 `/home/user/a.txt`）。 */
function isPosixAbsolutePath(input: string): boolean {
  return input.startsWith('/')
}

/**
 * `file://` URL → 本地文件系统路径。
 * - `file:///E:/a%20b.txt` → `E:/a b.txt`（Windows）
 * - `file:///home/user/a.txt` → `/home/user/a.txt`（POSIX）
 * 解析失败或协议不是 file 时返回 null。
 */
function fileUrlToPath(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== 'file:') return null
  const pathname = decodeURIComponent(parsed.pathname)
  // Windows 形式 `file:///C:/...` 的 pathname 是 `/C:/...`，去掉前导 `/`。
  if (/^\/[A-Za-z]:[\\/]/.test(pathname)) return pathname.slice(1)
  return pathname
}

/**
 * 判断一段文本是否指向本地文件/目录并返回可交给 `shell.openPath` 的绝对路径。
 * 支持：`file://` 链接、Windows 绝对路径、POSIX 绝对路径。
 * 相对路径、命令串、普通文本一律返回 null（不做猜测，避免误开）。
 */
export function resolveOpenablePath(input: string): string | null {
  const trimmed = input.trim()
  if (trimmed.length === 0) return null
  if (trimmed.startsWith('file://')) return fileUrlToPath(trimmed)
  if (isWindowsAbsolutePath(trimmed)) return trimmed
  if (isPosixAbsolutePath(trimmed)) return trimmed
  return null
}

/**
 * 是否为可以安全交给系统浏览器打开的 https 外链（与 main 进程导航策略一致：
 * 仅 https、有主机名、无内嵌凭证）。
 */
export function isSafeExternalUrl(input: string): boolean {
  if (!/^https?:\/\//i.test(input)) return false
  let parsed: URL
  try {
    parsed = new URL(input)
  } catch {
    return false
  }
  return (
    parsed.protocol === 'https:' &&
    parsed.hostname.length > 0 &&
    parsed.username.length === 0 &&
    parsed.password.length === 0
  )
}
