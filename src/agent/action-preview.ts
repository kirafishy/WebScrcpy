import type { AgentAction } from './action-types'

export function previewAgentAction(action: AgentAction): string {
  switch (action.type) {
    case 'tap':
      return `点击 (${action.x}, ${action.y})`
    case 'swipe':
      return `滑动 (${action.from.x}, ${action.from.y}) -> (${action.to.x}, ${action.to.y})`
    case 'input_text':
      return `输入文本：${action.text}`
    case 'set_clipboard':
      return action.paste ? '设置剪贴板并粘贴' : '设置剪贴板'
    case 'paste':
      return '粘贴剪贴板内容'
    case 'key':
      return `按键：${action.key}`
    case 'back':
      return '返回'
    case 'home':
      return '回到桌面'
    case 'open_url':
      return `打开 URL：${action.url}`
    case 'launch':
      return `启动应用：${action.packageName}`
    case 'wait':
      return `等待 ${action.durationMs} ms`
    case 'note':
      return action.message
    case 'take_over':
      return `需要接管：${action.reason}`
    case 'done':
      return `完成：${action.summary}`
  }
}

