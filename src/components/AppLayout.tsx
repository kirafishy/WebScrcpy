import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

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
      <aside className={`app-layout-left${leftOpen ? '' : ' app-layout-panel--collapsed'}`}>
        {leftOpen && <div className="app-layout-panel-body">{left}</div>}
      </aside>
      <button
        type="button"
        className="app-layout-toggle app-layout-toggle--left"
        onClick={() => setLeftOpen((v) => !v)}
        aria-label={leftOpen ? '折叠左栏' : '展开左栏'}
        aria-expanded={leftOpen}
      >
        {leftOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      <section className="app-layout-center">{center}</section>

      <button
        type="button"
        className="app-layout-toggle app-layout-toggle--right"
        onClick={() => setRightOpen((v) => !v)}
        aria-label={rightOpen ? '折叠右栏' : '展开右栏'}
        aria-expanded={rightOpen}
      >
        {rightOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
      <aside className={`app-layout-right${rightOpen ? '' : ' app-layout-panel--collapsed'}`}>
        {rightOpen && <div className="app-layout-panel-body">{right}</div>}
      </aside>
    </div>
  )
}
