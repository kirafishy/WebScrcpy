import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MonitorSmartphone } from 'lucide-react'

const UNITY_DRAWER_BREAKPOINT = '(max-width: 1180px)'

function PanelCollapseIcon({ side }: { side: 'left' | 'right' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" opacity={side === 'left' ? '1' : '0.3'} />
      <line x1="15" y1="3" x2="15" y2="21" opacity={side === 'right' ? '1' : '0.3'} />
    </svg>
  )
}

interface AppLayoutProps {
  /** 品牌行内容（图标 + 标题） */
  brandRow: ReactNode
  themeMode: string
  resolvedTheme: string
  left: ReactNode
  center: ReactNode
  right: ReactNode
  rightOpen?: boolean
  onRightOpenChange?: (open: boolean) => void
}

/** 三栏布局：左=设备/选项，中=投屏，右=标签页。左右栏可折叠，小屏变 overlay drawer。 */
export function AppLayout({
  brandRow,
  themeMode,
  resolvedTheme,
  left,
  center,
  right,
  rightOpen: controlledRightOpen,
  onRightOpenChange
}: AppLayoutProps) {
  const [leftOpen, setLeftOpen] = useState(true)
  const [localRightOpen, setLocalRightOpen] = useState(true)
  const didApplyNarrowUnityDefault = useRef(false)
  const isUnityTheme = resolvedTheme === 'unity'

  const isRightOpen = controlledRightOpen !== undefined ? controlledRightOpen : localRightOpen
  const toggleRightOpen = (val: boolean) => {
    if (onRightOpenChange) {
      onRightOpenChange(val)
    } else {
      setLocalRightOpen(val)
    }
  }

  useEffect(() => {
    if (!isUnityTheme) {
      didApplyNarrowUnityDefault.current = false
      return
    }
    if (didApplyNarrowUnityDefault.current) return

    const isNarrow = window.matchMedia?.(UNITY_DRAWER_BREAKPOINT).matches ?? window.innerWidth <= 1180
    if (!isNarrow) return

    didApplyNarrowUnityDefault.current = true
    setLeftOpen(false)
    if (controlledRightOpen === undefined) {
      setLocalRightOpen(false)
    } else {
      onRightOpenChange?.(false)
    }
  }, [controlledRightOpen, isUnityTheme, onRightOpenChange])

  return (
    <div
      className={`app-layout${isUnityTheme ? ' app-layout--unity-shell' : ''}`}
      data-testid="app-layout"
      data-theme-mode={themeMode}
      data-theme={resolvedTheme}
      data-left={leftOpen ? 'open' : 'closed'}
      data-right={isRightOpen ? 'open' : 'closed'}
    >
      {isUnityTheme && (
        <header className="unity-topbar" aria-label="Unity 主题状态栏">
          <section className="unity-brand" aria-label="WebScrcpy">
            <div className="unity-mark" aria-label="Unity 主题标识">
              <MonitorSmartphone size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="unity-brand-row">{brandRow}</div>
            <button
              type="button"
              className="unity-icon-btn unity-brand-toggle"
              onClick={() => setLeftOpen((open) => !open)}
              aria-label={leftOpen ? 'Unity 折叠左栏' : 'Unity 展开左栏'}
            >
              <PanelCollapseIcon side="left" />
            </button>
          </section>
        </header>
      )}

      {/* 左栏 */}
      <aside className="app-layout-left">
        {!isUnityTheme && (
          <div className="app-layout-brand">
            {brandRow}
            <button type="button" className="app-layout-toggle app-layout-toggle--left-inside"
              onClick={() => setLeftOpen(false)} aria-label="折叠左栏">
              <PanelCollapseIcon side="left" />
            </button>
          </div>
        )}
        <div className="app-layout-panel-body">{left}</div>
      </aside>

      {/* 中栏 */}
      <section className="app-layout-center">
        {!leftOpen && !isUnityTheme && (
          <button type="button" className="app-layout-toggle app-layout-toggle--left-outside"
            onClick={() => setLeftOpen(true)} aria-label="展开左栏">
            <PanelCollapseIcon side="right" />
          </button>
        )}
        {center}
        {!isRightOpen && !isUnityTheme && (
          <button type="button" className="app-layout-toggle app-layout-toggle--right-outside"
            onClick={() => toggleRightOpen(true)} aria-label="展开右栏">
            <PanelCollapseIcon side="left" />
          </button>
        )}
        {/* 小屏 overlay 遮罩 */}
        {leftOpen && <div className="app-layout-left-scrim" style={{ display: 'none' }} onClick={() => setLeftOpen(false)} />}
        {isRightOpen && <div className="app-layout-right-scrim" style={{ display: 'none' }} onClick={() => toggleRightOpen(false)} />}
      </section>

      {/* 右栏 */}
      <aside className="app-layout-right">
        {/* 垂直 Collapse Handle：仅作视觉分界线，不响应点击折叠 */}
        {isRightOpen && (
          <div className="app-layout-right-handle">
            <div className="handle-bar" />
          </div>
        )}
        {right}
      </aside>    </div>
  )
}
