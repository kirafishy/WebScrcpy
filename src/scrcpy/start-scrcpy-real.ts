import type { Adb } from '@yume-chan/adb'
import { AdbScrcpyClient, AdbScrcpyOptions2_3 } from '@yume-chan/adb-scrcpy'
import type { ScrcpyMediaStreamPacket } from '@yume-chan/scrcpy'
import { AndroidKeyEventAction, AndroidMotionEventAction } from '@yume-chan/scrcpy'
import type { ScrcpyClientResult } from './adb-scrcpy-service'
import type { KeyAction, ScrcpyControllerInterface, ScrcpyStartOptions, ScrcpyVideoPacket, TouchAction } from './types'

const SCRCPY_SERVER_PATH = '/data/local/tmp/webscrcpy-server.jar'

export async function startScrcpyReal(
  adb: Adb,
  binary: ReadableStream<Uint8Array>,
  options: Required<ScrcpyStartOptions>,
): Promise<ScrcpyClientResult> {
  await AdbScrcpyClient.pushServer(adb, binary as any, SCRCPY_SERVER_PATH)

  // 客户端协议版本必须与 public/scrcpy-server.jar 二进制版本一致（v2.3），
  // 否则 server 启动时校验版本号失败并立即退出
  const scrcpyOptions = new AdbScrcpyOptions2_3({
    video: true,
    audio: false,
    control: true,
    maxSize: options.maxSize,
    maxFps: options.maxFps,
    videoBitRate: options.bitRate,
    videoCodec: options.videoCodec,
    tunnelForward: false,
    sendDeviceMeta: true,
    sendDummyByte: true,
    sendCodecMeta: true,
  })

  const client = await AdbScrcpyClient.start(adb, SCRCPY_SERVER_PATH, scrcpyOptions)

  const videoStreamData = await client.videoStream
  const videoIterable = createVideoIterable(videoStreamData.stream as unknown as ReadableStream<ScrcpyMediaStreamPacket>)

  const controller: ScrcpyControllerInterface | null = client.controller
    ? createControllerAdapter(client.controller, videoStreamData.width, videoStreamData.height)
    : null

  return {
    videoStream: videoIterable,
    controller: controller!,
    close: () => client.close(),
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

function createControllerAdapter(
  writer: any,
  _initialWidth: number,
  _initialHeight: number,
): ScrcpyControllerInterface {
  return {
    injectTouch(action: TouchAction, x: number, y: number, width: number, height: number) {
      writer.injectTouch({
        action: touchActionToAndroid(action),
        pointerId: BigInt(-1),
        pointerX: Math.round(x),
        pointerY: Math.round(y),
        videoWidth: width,
        videoHeight: height,
        pressure: action === 'up' ? 0 : 1,
        actionButton: 0,
        buttons: 0,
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
  }
}

function touchActionToAndroid(action: TouchAction): AndroidMotionEventAction {
  switch (action) {
    case 'down': return AndroidMotionEventAction.Down
    case 'move': return AndroidMotionEventAction.Move
    case 'up': return AndroidMotionEventAction.Up
  }
}
