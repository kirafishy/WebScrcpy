import type { AgentAction, AgentActionImageBounds, AgentKeyName, AgentPoint, ValidatedAgentAction } from './action-types'

const INPUT_TEXT_LIMIT = 512
const CLIPBOARD_TEXT_LIMIT = 2000
const WAIT_MIN_MS = 250
const WAIT_MAX_MS = 5000
const PACKAGE_NAME_PATTERN = /^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/

let nextActionId = 1

export function validateAgentAction(raw: unknown, bounds: AgentActionImageBounds): ValidatedAgentAction {
  const action = readAction(raw, bounds)
  return { id: `act_${nextActionId++}`, action }
}

function readAction(raw: unknown, bounds: AgentActionImageBounds): AgentAction {
  if (!raw || typeof raw !== 'object') throw new Error('action 必须是对象')
  const record = raw as Record<string, unknown>
  const type = record.type
  if (typeof type !== 'string') throw new Error('action.type 必须是字符串')

  switch (type) {
    case 'tap':
      assertPointInBounds({ x: readInteger(record.x, 'x'), y: readInteger(record.y, 'y') }, bounds)
      return {
        type,
        x: readInteger(record.x, 'x'),
        y: readInteger(record.y, 'y'),
        reason: readRequiredString(record.reason, 'reason'),
        risk: readRisk(record.risk),
      }
    case 'swipe': {
      const from = readPoint(record.from, 'from')
      const to = readPoint(record.to, 'to')
      assertPointInBounds(from, bounds)
      assertPointInBounds(to, bounds)
      return {
        type,
        from,
        to,
        durationMs: readOptionalInteger(record.durationMs, 'durationMs'),
        reason: readRequiredString(record.reason, 'reason'),
        risk: readRisk(record.risk),
      }
    }
    case 'input_text': {
      const text = readRequiredString(record.text, 'text')
      if (text.length > INPUT_TEXT_LIMIT) throw new Error('input_text 最多 512 字符')
      return { type, text, reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    }
    case 'set_clipboard': {
      const text = readRequiredString(record.text, 'text')
      if (text.length > CLIPBOARD_TEXT_LIMIT) throw new Error('set_clipboard 最多 2000 字符')
      return { type, text, paste: readOptionalBoolean(record.paste), reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    }
    case 'paste':
    case 'back':
    case 'home':
      return { type, reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    case 'key':
      return { type, key: readKey(record.key), reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    case 'open_url':
      return { type, url: readHttpUrl(record.url), reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    case 'launch':
      return { type, packageName: readPackageName(record.packageName), reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    case 'wait': {
      const durationMs = readInteger(record.durationMs, 'durationMs')
      if (durationMs < WAIT_MIN_MS || durationMs > WAIT_MAX_MS) throw new Error('wait 时长必须在 250 到 5000 ms 之间')
      return { type, durationMs, reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    }
    case 'note':
      return { type, message: readRequiredString(record.message, 'message'), reason: readRequiredString(record.reason, 'reason'), risk: readRisk(record.risk) }
    case 'take_over':
      return { type, reason: readRequiredString(record.reason, 'reason') }
    case 'done':
      return { type, summary: readRequiredString(record.summary, 'summary') }
    default:
      throw new Error('不支持的 action')
  }
}

function readPoint(value: unknown, field: string): AgentPoint {
  if (!value || typeof value !== 'object') throw new Error(`${field} 必须是坐标对象`)
  const record = value as Record<string, unknown>
  return { x: readInteger(record.x, `${field}.x`), y: readInteger(record.y, `${field}.y`) }
}

function readInteger(value: unknown, field: string): number {
  if (!Number.isInteger(value)) throw new Error(`${field} 必须是整数`)
  return value as number
}

function readOptionalInteger(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined
  return readInteger(value, field)
}

function readRequiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) throw new Error(`${field} 必须是非空字符串`)
  return value
}

function readOptionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'boolean') throw new Error('paste 必须是 boolean')
  return value
}

function readRisk(value: unknown) {
  if (value === undefined) return undefined
  if (value === 'low' || value === 'medium' || value === 'sensitive') return value
  throw new Error('risk 不合法')
}

function readKey(value: unknown): AgentKeyName {
  const key = readRequiredString(value, 'key')
  if (['enter', 'search', 'delete', 'tab', 'volume_up', 'volume_down', 'power'].includes(key)) return key as AgentKeyName
  throw new Error('key 不受支持')
}

function readHttpUrl(value: unknown): string {
  const url = readRequiredString(value, 'url')
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad protocol')
    if (url.includes('\n') || url.includes('\r')) throw new Error('bad chars')
    return url
  } catch {
    throw new Error('open_url 只允许 http/https URL')
  }
}

function readPackageName(value: unknown): string {
  const packageName = readRequiredString(value, 'packageName')
  if (!PACKAGE_NAME_PATTERN.test(packageName)) throw new Error('packageName 格式不合法')
  return packageName
}

function assertPointInBounds(point: AgentPoint, bounds: AgentActionImageBounds): void {
  if (point.x < 0 || point.y < 0 || point.x >= bounds.imageWidth || point.y >= bounds.imageHeight) {
    throw new Error('坐标超出截图范围')
  }
}
