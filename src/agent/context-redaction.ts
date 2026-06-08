const REDACTED = '[已脱敏]'

export function redactSensitiveText(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, REDACTED)
    .replace(/\b1[3-9]\d{9}\b/g, REDACTED)
    .replace(/\b\d{12,}\b/g, REDACTED)
    .replace(/\b\d{6}\b/g, REDACTED)
    .replace(/\b(password|token|secret)\s*([:=])\s*("[^"]*"|'[^']*'|\S+)/gi, redactSensitiveField)
}

function redactSensitiveField(match: string, key: string, separator: string, rawValue: string): string {
  const unquoted = rawValue.replace(/^['"]|['"]$/g, '').toLowerCase()
  if (unquoted === 'true' || unquoted === 'false') return match
  return `${key}${separator === ':' ? ': ' : separator}${REDACTED}`
}

