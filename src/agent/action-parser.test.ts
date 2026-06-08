import { describe, expect, it } from 'vitest'
import { parseAgentAction } from './action-parser'

describe('parseAgentAction', () => {
  it('解析纯 canonical JSON action', () => {
    expect(parseAgentAction('{"type":"done","summary":"完成"}')).toEqual({
      type: 'done',
      summary: '完成',
    })
  })

  it('解析 Markdown code fence 内的 JSON action', () => {
    const output = '```json\n{"type":"note","message":"观察","reason":"说明"}\n```'

    expect(parseAgentAction(output)).toEqual({
      type: 'note',
      message: '观察',
      reason: '说明',
    })
  })

  it('拒绝非法 JSON 和多个 JSON 块', () => {
    expect(() => parseAgentAction('not json')).toThrow('无法解析 action JSON')
    expect(() => parseAgentAction('{"type":"done","summary":"a"}\n{"type":"done","summary":"b"}')).toThrow('只能返回一个 action JSON')
  })
})
