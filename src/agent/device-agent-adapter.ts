import type { ScrcpyControllerInterface, ScrcpyState } from '../scrcpy/types'
import type { ValidatedAgentAction } from './action-types'
import { mapImagePointToDevice, type DeviceResolution } from './coordinate-mapper'
import { redactSensitiveText } from './context-redaction'
import { captureCanvasScreenshot, type AgentScreenshot } from './screenshot'
import { buildInputSwipeCommand, buildInputTapCommand, buildLaunchPackageCommand, buildOpenUrlCommand } from './shell-args'

export interface AgentDeviceSession {
  readonly state: ScrcpyState
  getResolution(): DeviceResolution | null
  getController(): ScrcpyControllerInterface | null
  pressKey(keycode: number): void | Promise<void>
  setDeviceClipboard(text: string, paste: boolean): void | Promise<void>
}

export interface AgentDeviceConnection {
  shell(command: string): Promise<string>
}

export interface AgentDeviceTarget {
  serial: string
  label: string
  session: AgentDeviceSession
  canvas: HTMLCanvasElement
  connection: AgentDeviceConnection
}

export interface AgentDeviceSnapshot {
  serial: string
  label: string
  screenshot: AgentScreenshot
  device: DeviceResolution
  currentApp: string
  packageName: string
  activity: string
  screenTree?: string
}

export interface AgentSnapshotOptions {
  includeScreenTree?: boolean
}

const KEYCODES = {
  back: 4,
  home: 3,
  enter: 66,
  search: 84,
  delete: 67,
  tab: 61,
  volume_up: 24,
  volume_down: 25,
  power: 26,
} as const

const DEFAULT_SWIPE_DURATION_MS = 300

export class DeviceAgentAdapter {
  constructor(private readonly target: AgentDeviceTarget) {}

  async snapshot(options: AgentSnapshotOptions = {}): Promise<AgentDeviceSnapshot> {
    const device = this.requireStreamingResolution()
    const screenshot = captureCanvasScreenshot(this.target.canvas)
    const windowDump = await this.target.connection.shell('dumpsys window')
    const currentWindow = parseCurrentWindow(windowDump)
    const screenTree = options.includeScreenTree ? await this.readScreenTreeSummary() : undefined

    return {
      serial: this.target.serial,
      label: this.target.label,
      screenshot,
      device,
      currentApp: currentWindow.packageName,
      packageName: currentWindow.packageName,
      activity: currentWindow.activity,
      screenTree,
    }
  }

  async execute(step: ValidatedAgentAction): Promise<string> {
    const { action } = step

    switch (action.type) {
      case 'tap': {
        this.requireStreamingResolution()
        const inputDevice = await this.readInputResolution()
        const screenshot = captureCanvasScreenshot(this.target.canvas)
        const point = mapImagePointToDevice({ x: action.x, y: action.y }, screenshot, inputDevice)
        await this.target.connection.shell(buildInputTapCommand(point.x, point.y))
        return `tap executed at ${point.x},${point.y}`
      }
      case 'swipe': {
        this.requireStreamingResolution()
        const inputDevice = await this.readInputResolution()
        const screenshot = captureCanvasScreenshot(this.target.canvas)
        const from = mapImagePointToDevice(action.from, screenshot, inputDevice)
        const to = mapImagePointToDevice(action.to, screenshot, inputDevice)
        await this.target.connection.shell(buildInputSwipeCommand(from.x, from.y, to.x, to.y, action.durationMs ?? DEFAULT_SWIPE_DURATION_MS))
        return `swipe executed from ${from.x},${from.y} to ${to.x},${to.y}`
      }
      case 'back':
        this.requireStreamingResolution()
        await this.target.session.pressKey(KEYCODES.back)
        return 'back executed'
      case 'home':
        this.requireStreamingResolution()
        await this.target.session.pressKey(KEYCODES.home)
        return 'home executed'
      case 'key':
        this.requireStreamingResolution()
        await this.target.session.pressKey(KEYCODES[action.key])
        return 'key executed'
      case 'input_text':
        this.requireStreamingResolution()
        await this.requireController().injectText(action.text)
        return 'input_text executed'
      case 'set_clipboard':
        this.requireStreamingResolution()
        await this.target.session.setDeviceClipboard(action.text, action.paste ?? false)
        return 'set_clipboard executed'
      case 'paste':
        throw new Error('paste 暂不支持直接执行')
      case 'open_url':
        this.requireStreamingResolution()
        await this.target.connection.shell(buildOpenUrlCommand(action.url))
        return 'open_url executed'
      case 'launch':
        this.requireStreamingResolution()
        await this.target.connection.shell(buildLaunchPackageCommand(action.packageName))
        return 'launch executed'
      case 'wait':
        await delay(action.durationMs)
        return 'wait executed'
      case 'note':
        return action.message
      case 'take_over':
        return 'take_over requested'
      case 'done':
        return action.summary
    }
  }

  private requireStreamingResolution(): DeviceResolution {
    if (this.target.session.state !== 'streaming') throw new Error('设备未处于投屏状态')
    const resolution = this.target.session.getResolution()
    if (!resolution) throw new Error('设备分辨率未就绪')
    return resolution
  }

  private requireController(): ScrcpyControllerInterface {
    const controller = this.target.session.getController()
    if (!controller) throw new Error('设备控制通道未就绪')
    return controller
  }

  private async readInputResolution(): Promise<DeviceResolution> {
    const fallback = this.requireStreamingResolution()
    try {
      return parseWmSize(await this.target.connection.shell('wm size')) ?? fallback
    } catch {
      return fallback
    }
  }

  private async readScreenTreeSummary(): Promise<string> {
    await this.target.connection.shell('uiautomator dump --compressed /sdcard/window_dump.xml')
    try {
      const xml = await this.target.connection.shell('cat /sdcard/window_dump.xml')
      return summarizeScreenTree(xml)
    } finally {
      await this.target.connection.shell('rm /sdcard/window_dump.xml')
    }
  }
}

function parseWmSize(output: string): DeviceResolution | null {
  const overrideMatch = output.match(/Override size:\s*(\d+)x(\d+)/i)
  const physicalMatch = output.match(/Physical size:\s*(\d+)x(\d+)/i)
  const match = overrideMatch ?? physicalMatch
  if (!match) return null

  return {
    width: Number(match[1]),
    height: Number(match[2]),
  }
}

function parseCurrentWindow(dumpsysWindow: string): { packageName: string; activity: string } {
  const match = dumpsysWindow.match(/mCurrentFocus=Window\{[^\s]+\s+[^\s]+\s+([^\s/}]+)(\/[^\s}]+)?/)
  if (!match) return { packageName: 'unknown', activity: 'unknown' }

  return {
    packageName: match[1] ?? 'unknown',
    activity: match[2]?.slice(1) ?? 'unknown',
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function summarizeScreenTree(xml: string): string {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const nodes = Array.from(doc.getElementsByTagName('node')).slice(0, 50)

  return nodes
    .map((node) => summarizeNode(node))
    .filter((summary) => summary.length > 0)
    .join('\n')
}

function summarizeNode(node: Element): string {
  const fields = [
    ['class', node.getAttribute('class')],
    ['text', readSafeNodeText(node)],
    ['content-desc', readSafeAttribute(node, 'content-desc')],
    ['bounds', node.getAttribute('bounds')],
    ['clickable', node.getAttribute('clickable')],
    ['password', node.getAttribute('password')],
  ]

  return fields
    .filter(([, value]) => value && value.length > 0)
    .map(([key, value]) => `${key}=${value}`)
    .join(' ')
}

function readSafeNodeText(node: Element): string | null {
  const text = node.getAttribute('text')
  if (!text) return null
  if (node.getAttribute('password') === 'true') return '[已脱敏]'
  return redactSensitiveText(text)
}

function readSafeAttribute(node: Element, attribute: string): string | null {
  const value = node.getAttribute(attribute)
  return value ? redactSensitiveText(value) : null
}
