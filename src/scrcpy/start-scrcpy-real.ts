import type { Adb } from '@yume-chan/adb'
import { AdbScrcpyClient, AdbScrcpyOptions3_3 } from '@yume-chan/adb-scrcpy'
import type { ScrcpyMediaStreamPacket } from '@yume-chan/scrcpy'
import { AndroidKeyEventAction, AndroidMotionEventAction, AndroidMotionEventButton, AndroidScreenPowerMode } from '@yume-chan/scrcpy'
import type { ScrcpyClientResult } from './adb-scrcpy-service'
import type { KeyAction, ScrcpyControllerInterface, ScrcpyStartOptions, ScrcpyVideoPacket, TouchAction } from './types'

const SCRCPY_SERVER_PATH = '/data/local/tmp/webscrcpy-server.jar'

export async function startScrcpyReal(
  adb: Adb,
  binary: ReadableStream<Uint8Array>,
  options: Required<ScrcpyStartOptions>,
): Promise<ScrcpyClientResult> {
  await AdbScrcpyClient.pushServer(adb, binary as any, SCRCPY_SERVER_PATH)

  // 客户端协议版本必须与 public/scrcpy-server.jar 二进制版本精确一致（v3.3.3）。
  // scrcpy v3.3.3 修复了 Android 16 的 SurfaceControl.createDisplay 崩溃。
  // version 默认是 "3.3"，必须显式传 "3.3.3" 与 server 完全匹配。
  const scrcpyOptions = new AdbScrcpyOptions3_3(
    {
      video: true,
      audio: options.audio,
      audioCodec: options.audioCodec,
      control: true,
      maxSize: options.maxSize,
      maxFps: options.maxFps,
      videoBitRate: options.bitRate,
      videoCodec: options.videoCodec,
      tunnelForward: false,
      sendDeviceMeta: true,
      sendDummyByte: true,
      sendCodecMeta: true,
      powerOn: true,
    },
    { version: '3.3.3' },
  )

  const client = await AdbScrcpyClient.start(adb, SCRCPY_SERVER_PATH, scrcpyOptions)

  // 消费 server 的 stdout/stderr 日志。必须消费，否则未读取的 stream
  // 会造成背压，阻塞整个 ADB 连接（表现为 "Socket closed"）。
  // 同时这是排查 server 端崩溃原因的唯一途径。
  consumeServerOutput(client.output)

  // 监听 server 进程退出，便于诊断异常退出
  client.exited
    .then(() => console.warn('[scrcpy server] 进程已退出'))
    .catch((error) => console.error('[scrcpy server] 异常退出', error))

  const videoStreamData = await client.videoStream
  if (!videoStreamData) {
    throw new Error('未获取到视频流（video stream 为 undefined）')
  }
  console.info('[scrcpy] 视频流就绪', {
    width: videoStreamData.width,
    height: videoStreamData.height,
    codec: videoStreamData.metadata.codec,
  })
  const videoIterable = createVideoIterable(videoStreamData.stream as unknown as ReadableStream<ScrcpyMediaStreamPacket>)

  const controller: ScrcpyControllerInterface | null = client.controller
    ? createControllerAdapter(client.controller, videoStreamData.width, videoStreamData.height)
    : null

  // 音频流（可能 disabled/errored/success）。success 时拿 metadata.stream。
  // 音频流也必须消费，否则背压同样会阻塞连接。
  let audioIterable: AsyncIterable<ScrcpyVideoPacket> | null = null
  try {
    const audioMeta = await client.audioStream
    if (audioMeta && audioMeta.type === 'success') {
      console.info('[scrcpy] 音频流就绪', { codec: audioMeta.codec.webCodecId })
      audioIterable = createVideoIterable(
        audioMeta.stream as unknown as ReadableStream<ScrcpyMediaStreamPacket>,
      )
    } else {
      console.info('[scrcpy] 音频流不可用', { type: audioMeta?.type ?? 'undefined' })
    }
  } catch (error) {
    console.warn('[scrcpy] 获取音频流失败', error)
  }

  // 设备剪贴板流（client.clipboard，ReadableStream<string>）。
  // 与其他流一样必须消费，否则背压阻塞连接。
  let clipboardIterable: AsyncIterable<string> | null = null
  if (client.clipboard) {
    clipboardIterable = stringStreamToIterable(
      client.clipboard as unknown as ReadableStream<string>,
    )
  }

  return {
    videoStream: videoIterable,
    audioStream: audioIterable,
    clipboardStream: clipboardIterable,
    controller: controller!,
    close: () => client.close(),
  }
}

async function consumeServerOutput(output: {
  getReader(): { read(): Promise<{ done: boolean; value?: string }>; releaseLock(): void }
}): Promise<void> {
  const reader = output.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) console.info('[scrcpy server]', value.trimEnd())
    }
  } catch (error) {
    console.error('[scrcpy server] 日志流错误', error)
  } finally {
    reader.releaseLock()
  }
}

async function* createVideoIterable(
  stream: ReadableStream<ScrcpyMediaStreamPacket>,
): AsyncIterable<ScrcpyVideoPacket> {
  const reader = stream.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      yield {
        type: value.type,
        keyframe: 'keyframe' in value ? (value as any).keyframe : undefined,
        pts: 'pts' in value ? (value as any).pts : undefined,
        data: value.data as Uint8Array,
      }
    }
  } finally {
    reader.releaseLock()
  }
}

async function* stringStreamToIterable(stream: ReadableStream<string>): AsyncIterable<string> {
  const reader = stream.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value !== undefined) yield value
    }
  } finally {
    reader.releaseLock()
  }
}

function createControllerAdapter(
  writer: any,
  _initialWidth: number,
  _initialHeight: number,
): ScrcpyControllerInterface {
  return {
    injectTouch(action: TouchAction, x: number, y: number, width: number, height: number, pointerId?: bigint) {
      // scrcpy 协议：DOWN/MOVE 时 buttons 必须置 Primary，否则 Android 忽略该触控事件
      // （左键点击无效的根因）。UP 时 buttons 为 0。
      const pressed = action !== 'up'
      writer.injectTouch({
        action: touchActionToAndroid(action),
        pointerId: pointerId ?? BigInt(-1),
        pointerX: Math.round(x),
        pointerY: Math.round(y),
        videoWidth: width,
        videoHeight: height,
        pressure: pressed ? 1 : 0,
        actionButton: AndroidMotionEventButton.Primary,
        buttons: pressed ? AndroidMotionEventButton.Primary : AndroidMotionEventButton.None,
      })
    },
    injectKeycode(action: KeyAction, keycode: number, metaState: number) {
      writer.injectKeyCode({
        action: action === 'down' ? AndroidKeyEventAction.Down : AndroidKeyEventAction.Up,
        keyCode: keycode,
        repeat: 0,
        metaState,
      })
    },
    injectScroll(x: number, y: number, dx: number, dy: number, width: number, height: number) {
      writer.injectScroll({
        pointerX: Math.round(x),
        pointerY: Math.round(y),
        videoWidth: width,
        videoHeight: height,
        scrollX: dx,
        scrollY: dy,
        buttons: 0,
      })
    },
    injectText(text: string) {
      writer.injectText(text)
    },
    setScreenPower(on: boolean) {
      writer.setScreenPowerMode(on ? AndroidScreenPowerMode.Normal : AndroidScreenPowerMode.Off)
    },
    backOrScreenOn() {
      writer.backOrScreenOn(AndroidKeyEventAction.Down)
      writer.backOrScreenOn(AndroidKeyEventAction.Up)
    },
    resetVideo() {
      writer.resetVideo()
    },
    setClipboard(text: string, paste: boolean) {
      writer.setClipboard({ content: text, paste, sequence: BigInt(0) })
    },
    rotateDevice() {
      writer.rotateDevice()
    },
  }
}

function touchActionToAndroid(action: TouchAction): AndroidMotionEventAction {
  switch (action) {
    case 'down': return AndroidMotionEventAction.Down
    case 'move': return AndroidMotionEventAction.Move
    case 'up': return AndroidMotionEventAction.Up
  }
}
