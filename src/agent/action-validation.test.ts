import { describe, expect, it } from 'vitest'
import { validateAgentAction } from './action-validation'

const bounds = { imageWidth: 540, imageHeight: 960 }

describe('validateAgentAction', () => {
  it('校验 tap 坐标并返回带 id 的 validated action', () => {
    const result = validateAgentAction({ type: 'tap', x: 120, y: 240, reason: '点按钮' }, bounds)

    expect(result).toMatchObject({
      id: expect.stringMatching(/^act_/),
      action: { type: 'tap', x: 120, y: 240, reason: '点按钮' },
    })
  })

  it('拒绝越界坐标和 unsupported action', () => {
    expect(() => validateAgentAction({ type: 'tap', x: 541, y: 240, reason: '越界' }, bounds)).toThrow('坐标超出截图范围')
    expect(() => validateAgentAction({ type: 'custom_tool', name: 'x' }, bounds)).toThrow('不支持的 action')
  })

  it('限制 wait 时长和文本长度', () => {
    expect(() => validateAgentAction({ type: 'wait', durationMs: 100, reason: '太短' }, bounds)).toThrow('wait 时长必须在 250 到 5000 ms 之间')
    expect(() => validateAgentAction({ type: 'input_text', text: 'a'.repeat(513), reason: '太长' }, bounds)).toThrow('input_text 最多 512 字符')
  })

  it('校验 open_url 和 launch 参数', () => {
    expect(validateAgentAction({ type: 'open_url', url: 'https://example.com/a', reason: '打开网页' }, bounds).action).toMatchObject({
      type: 'open_url',
      url: 'https://example.com/a',
    })
    expect(() => validateAgentAction({ type: 'open_url', url: 'javascript:alert(1)', reason: '坏链接' }, bounds)).toThrow('open_url 只允许 http/https URL')
    expect(() => validateAgentAction({ type: 'open_url', url: 'https://example.com/\nwhoami', reason: '换行' }, bounds)).toThrow('open_url 只允许 http/https URL')
    expect(() => validateAgentAction({ type: 'launch', packageName: 'com.android.settings;rm', reason: '坏包名' }, bounds)).toThrow('packageName 格式不合法')
  })
})
