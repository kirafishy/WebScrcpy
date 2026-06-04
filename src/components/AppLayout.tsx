import { useState, type ReactNode } from 'react'

/** 折叠图标：矩形分割样式（左栏折叠=右侧分割线高亮，右栏折叠=左侧分割线高亮） */
function PanelCollapseIcon({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" opacity={side === 'left' ? '1' : '0.3'} />
      <line x1="15" y1="3" x2="15" y2="21" opacity={side === 'right' ? '1' : '0.3'} />
    </svg>
  )
}

interface AppLayoutProps {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}

/** 三栏布局：左=设备/选项，中=投屏，右=标签页（文件/AI）。左右栏可折叠。 */
export function AppLayout({ left, center, right }: AppLayoutProps) {
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)

  return (
    <div
      className="app-layout"
      data-left={leftOpen ? 'open' : 'closed'}
      data-right={rightOpen ? 'open' : 'closed'}
    >
      {/* 左栏：折叠按钮内嵌在右上角；折叠后在中栏左边缘显示展开按钮 */}
      <aside className="app-layout-left">
        {leftOpen && (
          <div className="app-layout-panel-body">
            <button
              type="button"
              className="app-layout-toggle app-layout-toggle--left-inside"
              onClick={() => setLeftOpen(false)}
              aria-label="折叠左栏"
            >
              <PanelCollapseIcon side="left" />
            </button>
            {left}
          </div>
        )}
      </aside>

      <section className="app-layout-center">
        {!leftOpen && (
          <button
            type="button"
            className="app-layout-toggle app-layout-toggle--left-outside"
            onClick={() => setLeftOpen(true)}
            aria-label="展开左栏"
          >
            <PanelCollapseIcon side="right" />
          </button>
        )}
        {center}
        {!rightOpen && (
          <button
            type="button"
            className="app-layout-toggle app-layout-toggle--right-outside"
            onClick={() => setRightOpen(true)}
            aria-label="展开右栏"
          >
            <PanelCollapseIcon side="left" />
          </button>
        )}
      </section>

      {/* 右栏：折叠按钮内嵌在左上角 */}
      <aside className="app-layout-right">
        {rightOpen && (
          <div className="app-layout-panel-body">
            <button
              type="button"
              className="app-layout-toggle app-layout-toggle--right-inside"
              onClick={() => setRightOpen(false)}
              aria-label="折叠右栏"
            >
              <PanelCollapseIcon side="right" />
            </button>
            {right}
          </div>
        )}
      </aside>
    </div>
  )
}
