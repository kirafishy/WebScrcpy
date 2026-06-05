import { useState, type ReactNode } from 'react'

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
  /** 品牌行内容（图标 + 标题 + ThemeSwitch） */
  brandRow: ReactNode
  themeMode: string
  resolvedTheme: string
  left: ReactNode
  center: ReactNode
  right: ReactNode
}

/** 三栏布局：左=设备/选项，中=投屏，右=标签页。左右栏可折叠，小屏变 overlay drawer。 */
export function AppLayout({ brandRow, themeMode, resolvedTheme, left, center, right }: AppLayoutProps) {
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)

  return (
    <div
      className="app-layout"
      data-testid="app-layout"
      data-theme-mode={themeMode}
      data-theme={resolvedTheme}
      data-left={leftOpen ? 'open' : 'closed'}
      data-right={rightOpen ? 'open' : 'closed'}
    >
      {/* 左栏 */}
      <aside className="app-layout-left">
        <div className="app-layout-brand">
          {brandRow}
          <button type="button" className="app-layout-toggle app-layout-toggle--left-inside"
            onClick={() => setLeftOpen(false)} aria-label="折叠左栏">
            <PanelCollapseIcon side="left" />
          </button>
        </div>
        <div className="app-layout-panel-body">{left}</div>
      </aside>

      {/* 中栏 */}
      <section className="app-layout-center">
        {!leftOpen && (
          <button type="button" className="app-layout-toggle app-layout-toggle--left-outside"
            onClick={() => setLeftOpen(true)} aria-label="展开左栏">
            <PanelCollapseIcon side="right" />
          </button>
        )}
        {center}
        {!rightOpen && (
          <button type="button" className="app-layout-toggle app-layout-toggle--right-outside"
            onClick={() => setRightOpen(true)} aria-label="展开右栏">
            <PanelCollapseIcon side="left" />
          </button>
        )}
        {/* 小屏 overlay 遮罩 */}
        {leftOpen && <div className="app-layout-left-scrim" style={{ display: 'none' }} onClick={() => setLeftOpen(false)} />}
        {rightOpen && <div className="app-layout-right-scrim" style={{ display: 'none' }} onClick={() => setRightOpen(false)} />}
      </section>

      {/* 右栏 */}
      <aside className="app-layout-right">
        <button type="button" className="app-layout-toggle app-layout-toggle--right-inside"
          onClick={() => setRightOpen(false)} aria-label="折叠右栏">
          <PanelCollapseIcon side="right" />
        </button>
        <div className="app-layout-panel-body">{right}</div>
      </aside>
    </div>
  )
}
