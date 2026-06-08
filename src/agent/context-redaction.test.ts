import { describe, expect, it } from 'vitest'
import { buildAgentPromptContext } from './context-builder'
import { redactSensitiveText } from './context-redaction'

describe('redactSensitiveText', () => {
  it('脱敏邮箱、手机号、验证码、长数字和敏感字段', () => {
    const input = '邮箱 a@example.com 手机 13812345678 验证码 123456 token: abcdefgh password=secret 订单 1234567890123'

    expect(redactSensitiveText(input)).toBe('邮箱 [已脱敏] 手机 [已脱敏] 验证码 [已脱敏] token: [已脱敏] password=[已脱敏] 订单 [已脱敏]')
  })
})

describe('buildAgentPromptContext', () => {
  const baseInput = {
    task: '检查页面并输入验证码 123456',
    latestUserMessage: '我的邮箱是 a@example.com',
    currentApp: 'Chrome',
    packageName: 'com.android.chrome',
    activity: 'Main',
    screenshot: { imageWidth: 540, imageHeight: 960 },
    recentSteps: ['点击登录，手机号 13812345678'],
    safetyRules: ['不要自动处理验证码'],
    screenTree: 'EditText text="123456" password="true" Button text="登录"',
  }

  it('默认不包含 screenTree，并脱敏文本上下文', () => {
    const context = buildAgentPromptContext({ ...baseInput, includeScreenTree: false })

    expect(context).toContain('任务：检查页面并输入验证码 [已脱敏]')
    expect(context).toContain('最新用户消息：我的邮箱是 [已脱敏]')
    expect(context).toContain('最近步骤：点击登录，手机号 [已脱敏]')
    expect(context).toContain('输出格式：只返回一个顶层 JSON object，顶层必须包含字符串字段 type')
    expect(context).toContain('禁止返回 {"action": ...}、{"actions": ...}、数组、Markdown 或自然语言解释')
    expect(context).toContain('{"type":"note","message":"观察结果","reason":"说明原因"}')
    expect(context).not.toContain('screenTree')
    expect(context).not.toContain('EditText')
  })

  it('开启 screenTree 时只加入脱敏摘要', () => {
    const context = buildAgentPromptContext({ ...baseInput, includeScreenTree: true })

    expect(context).toContain('控件摘要：EditText text="[已脱敏]" password="true" Button text="登录"')
    expect(context).not.toContain('123456')
  })
})
