export function parseAgentAction(output: string): unknown {
  const trimmed = output.trim()
  const fenced = extractFencedJson(trimmed)
  const jsonText = fenced ?? trimmed

  if (containsMultipleJsonObjects(jsonText)) {
    throw new Error('只能返回一个 action JSON')
  }

  try {
    return JSON.parse(jsonText)
  } catch {
    throw new Error('无法解析 action JSON')
  }
}

function extractFencedJson(text: string): string | null {
  const match = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return match?.[1]?.trim() ?? null
}

function containsMultipleJsonObjects(text: string): boolean {
  let depth = 0
  let completed = 0
  let inString = false
  let escaped = false

  for (const char of text) {
    if (escaped) {
      escaped = false
      continue
    }
    if (char === '\\') {
      escaped = true
      continue
    }
    if (char === '"') {
      inString = !inString
      continue
    }
    if (inString) continue
    if (char === '{') depth++
    if (char === '}') {
      depth--
      if (depth === 0) completed++
    }
  }

  return completed > 1
}

