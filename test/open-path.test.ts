import { describe, expect, it } from 'vitest'
import { isSafeExternalUrl, resolveOpenablePath } from '../src/renderer/lib/open-path'

describe('resolveOpenablePath', () => {
  it('accepts Windows absolute paths (backslash and slash drive forms)', () => {
    expect(resolveOpenablePath('E:\\repo\\report.html')).toBe('E:\\repo\\report.html')
    expect(resolveOpenablePath('C:/work/out.txt')).toBe('C:/work/out.txt')
  })

  it('trims surrounding whitespace before matching', () => {
    expect(resolveOpenablePath('  D:/a.txt  ')).toBe('D:/a.txt')
  })

  it('accepts POSIX absolute paths', () => {
    expect(resolveOpenablePath('/home/user/a.txt')).toBe('/home/user/a.txt')
  })

  it('parses file:// URLs into local paths', () => {
    expect(resolveOpenablePath('file:///E:/a%20b.txt')).toBe('E:/a b.txt')
    expect(resolveOpenablePath('file:///home/user/a.txt')).toBe('/home/user/a.txt')
  })

  it('rejects relative paths, commands and plain text', () => {
    expect(resolveOpenablePath('report.html')).toBeNull()
    expect(resolveOpenablePath('./a.txt')).toBeNull()
    expect(resolveOpenablePath('../a.txt')).toBeNull()
    expect(resolveOpenablePath('npm run build')).toBeNull()
    expect(resolveOpenablePath('ls -la')).toBeNull()
    expect(resolveOpenablePath('')).toBeNull()
    expect(resolveOpenablePath('   ')).toBeNull()
    expect(resolveOpenablePath('E:relative.txt')).toBeNull()
  })
})

describe('isSafeExternalUrl', () => {
  it('accepts plain https links', () => {
    expect(isSafeExternalUrl('https://example.com/a')).toBe(true)
    expect(isSafeExternalUrl('https://example.com')).toBe(true)
    expect(isSafeExternalUrl('https://sub.example.com/x?q=1#frag')).toBe(true)
  })

  it('rejects http, embedded credentials, and non-URL strings', () => {
    expect(isSafeExternalUrl('http://example.com')).toBe(false)
    expect(isSafeExternalUrl('https://user:pass@example.com')).toBe(false)
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeExternalUrl('data:text/plain,hi')).toBe(false)
    expect(isSafeExternalUrl('not a url')).toBe(false)
    expect(isSafeExternalUrl('')).toBe(false)
  })
})
