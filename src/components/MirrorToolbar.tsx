import {
  ArrowLeft,
  Camera,
  Clipboard,
  Home,
  LayoutGrid,
  Menu,
  MonitorOff,
  Power,
  RotateCw,
  Square,
  Sun,
  Video,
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
  onOpenScreen, onCloseScreen, onPower,
  onVolumeUp, onVolumeDown, onAppSwitch,
  onHome, onBack, onMenu, onRotate, onScreenshot,
  onPullClipboard, onPushClipboard,
  recording, onToggleRecord,
}: MirrorToolbarProps) {
  const items = [
    { label: '屏幕开', icon: Sun, onClick: onOpenScreen },
    { label: '屏幕关', icon: MonitorOff, onClick: onCloseScreen },
    { label: '电源', icon: Power, onClick: onPower },
    { label: '音量+', icon: Volume2, onClick: onVolumeUp },
    { label: '音量-', icon: Volume1, onClick: onVolumeDown },
    { label: '应用切换', icon: LayoutGrid, onClick: onAppSwitch },
    { label: '主页', icon: Home, onClick: onHome },
    { label: '返回', icon: ArrowLeft, onClick: onBack },
    { label: '菜单', icon: Menu, onClick: onMenu },
    { label: '旋转屏幕', icon: RotateCw, onClick: onRotate },
    { label: '截图', icon: Camera, onClick: onScreenshot },
    ...(onPullClipboard || onPushClipboard
      ? [{ label: '剪贴板', icon: Clipboard, onClick: onPullClipboard ?? onPushClipboard! }]
      : []),
    ...(onToggleRecord
      ? [{ label: recording ? '停止' : '录制', icon: recording ? Square : Video, onClick: onToggleRecord, danger: true }]
      : []),
  ]

  return (
    <div className="mirror-toolbar" role="toolbar" aria-label="设备控制">
      {items.map(({ label, icon: Icon, onClick, danger }) => (
        <button
          key={label}
          type="button"
          className={`mirror-toolbar-btn${danger ? ' mirror-toolbar-btn--danger' : ''}`}
          aria-label={label}
          onClick={onClick}
        >
          <Icon size={20} aria-hidden="true" />
          <span className="mirror-toolbar-label">{label}</span>
        </button>
      ))}
    </div>
  )
}
