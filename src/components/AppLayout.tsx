import type { ReactNode } from 'react'

interface AppLayoutProps {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}

/** 三栏布局：左=设备/选项，中=投屏，右=标签页（文件/AI） */
export function AppLayout({ left, center, right }: AppLayoutProps) {
  return (
    <div className="app-layout">
      <aside className="app-layout-left">{left}</aside>
      <section className="app-layout-center">{center}</section>
      <aside className="app-layout-right">{right}</aside>
    </div>
  )
}
