import {
  ArrowLeft,
  Camera,
  Circle,
  ClipboardCopy,
  ClipboardPaste,
  Home,
  LayoutGrid,
  Menu,
  MonitorOff,
  Power,
  RotateCw,
  Square,
  Sun,
  Volume1,
  Volume2,
} from 'lucide-react'

interface MirrorToolbarProps {
  onOpenScreen: () => void
  onCloseScreen: () => void
  onPower: () => void
  onVolumeUp: () => void
  onVolumeDown: () => void
  onAppSwitch: () => void
  onHome: () => void
  onBack: () => void
  onMenu: () => void
  onRotate: () => void
  onScreenshot: () => void
  onPullClipboard?: () => void
  onPushClipboard?: () => void
  recording?: boolean
  onToggleRecord?: () => void
}

export function MirrorToolbar({
  onOpenScreen,
  onCloseScreen,
  onPower,
  onVolumeUp,
  onVolumeDown,
  onAppSwitch,
  onHome,
  onBack,
  onMenu,
  onRotate,
  onScreenshot,
  onPullClipboard,
  onPushClipboard,
  recording,
  onToggleRecord,
}: MirrorToolbarProps) {
  const items = [
    { label: '打开屏幕', icon: Sun, onClick: onOpenScreen },
    { label: '关闭屏幕', icon: MonitorOff, onClick: onCloseScreen },
    { label: '电源键', icon: Power, onClick: onPower },
    { label: '音量+', icon: Volume2, onClick: onVolumeUp },
    { label: '音量-', icon: Volume1, onClick: onVolumeDown },
    { label: '切换应用', icon: LayoutGrid, onClick: onAppSwitch },
    { label: 'HOME', icon: Home, onClick: onHome },
    { label: '后退', icon: ArrowLeft, onClick: onBack },
    { label: '菜单', icon: Menu, onClick: onMenu },
    { label: '旋转屏幕', icon: RotateCw, onClick: onRotate },
    { label: '截图', icon: Camera, onClick: onScreenshot },
    ...(onPullClipboard ? [{ label: '拉取设备剪贴板', icon: ClipboardCopy, onClick: onPullClipboard }] : []),
    ...(onPushClipboard ? [{ label: '推送本机剪贴板', icon: ClipboardPaste, onClick: onPushClipboard }] : []),
    ...(onToggleRecord
      ? [{ label: recording ? '停止录屏' : '开始录屏', icon: recording ? Square : Circle, onClick: onToggleRecord }]
      : []),
  ]

  return (
    <div className="mirror-toolbar" role="toolbar" aria-label="设备控制">
      {items.map(({ label, icon: Icon, onClick }) => (
        <button
          key={label}
          type="button"
          className="mirror-toolbar-btn"
          aria-label={label}
          title={label}
          onClick={onClick}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
