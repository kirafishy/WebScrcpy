import { describe, expect, it } from 'vitest'
import { buildLaunchPackageCommand, buildOpenUrlCommand, quoteAndroidShellArg } from './shell-args'

describe('shell args', () => {
  it('安全转义 Android shell 单引号参数', () => {
    expect(quoteAndroidShellArg("https://example.com/a?b=1&c='x'")).toBe("'https://example.com/a?b=1&c='\\''x'\\'''")
  })

  it('构造 open_url 白名单命令', () => {
    expect(buildOpenUrlCommand('https://example.com/a')).toBe("am start -a android.intent.action.VIEW -d 'https://example.com/a'")
  })

  it('构造 launch 白名单命令', () => {
    expect(buildLaunchPackageCommand('com.android.settings')).toBe("monkey -p 'com.android.settings' -c android.intent.category.LAUNCHER 1")
  })
})
