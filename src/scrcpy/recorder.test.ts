import { describe, expect, it } from 'vitest'
import { ScreenRecorder } from './recorder'

// jsdom 无 MediaRecorder / canvas.captureStream，测试验证状态管理与守卫

describe('ScreenRecorder', () => {
  it('初始 isRecording 为 false', () => {
    const recorder = new ScreenRecorder()
    expect(recorder.isRecording()).toBe(false)
  })

  it('无 MediaRecorder 环境 start 不抛错', () => {
    const recorder = new ScreenRecorder()
    const canvas = document.createElement('canvas')
    expect(() => recorder.start(canvas)).not.toThrow()
  })

  it('无 MediaRecorder 环境 start 后 isRecording 仍为 false（降级）', () => {
    const recorder = new ScreenRecorder()
    const canvas = document.createElement('canvas')
    recorder.start(canvas)
    expect(recorder.isRecording()).toBe(false)
  })

  it('未录制时 stop 返回 null', async () => {
    const recorder = new ScreenRecorder()
    const blob = await recorder.stop()
    expect(blob).toBeNull()
  })
})
