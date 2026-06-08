import { redactSensitiveText } from './context-redaction'

export interface AgentPromptContextInput {
  task: string
  latestUserMessage: string
  currentApp: string
  packageName?: string
  activity?: string
  screenshot: { imageWidth: number; imageHeight: number }
  recentSteps: string[]
  safetyRules: string[]
  screenTree?: string
  includeScreenTree?: boolean
}

export function buildAgentPromptContext(input: AgentPromptContextInput): string {
  const lines = [
    `任务：${redactSensitiveText(input.task)}`,
    `最新用户消息：${redactSensitiveText(input.latestUserMessage)}`,
    `当前 app：${input.currentApp}`,
    `package：${input.packageName ?? 'unknown'}`,
    `activity：${input.activity ?? 'unknown'}`,
    `截图尺寸：${input.screenshot.imageWidth}x${input.screenshot.imageHeight}`,
    `最近步骤：${input.recentSteps.map(redactSensitiveText).join('；') || '无'}`,
    `安全规则：${input.safetyRules.join('；')}`,
    '输出格式：只返回一个顶层 JSON object，顶层必须包含字符串字段 type',
    '禁止返回 {"action": ...}、{"actions": ...}、数组、Markdown 或自然语言解释',
    '坐标规则：tap/swipe 坐标使用当前截图像素坐标，不使用设备分辨率坐标',
    '可用 action type：tap、swipe、input_text、set_clipboard、paste、key、back、home、open_url、launch、wait、note、take_over、done',
    '低风险观察示例：{"type":"note","message":"观察结果","reason":"说明原因"}',
    '点击示例：{"type":"tap","x":100,"y":200,"reason":"点击按钮","risk":"medium"}',
    '完成示例：{"type":"done","summary":"已完成"}',
  ]

  if (input.includeScreenTree && input.screenTree) {
    lines.push(`控件摘要：${redactSensitiveText(input.screenTree)}`)
  }

  return lines.join('\n')
}
