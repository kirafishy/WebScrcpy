import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const styles = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')

function readRule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return styles.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
}

describe('styles.css', () => {
  it('lucide 图标在 flex 按钮中保持自身宽度', () => {
    expect(readRule('svg.lucide')).toMatch(/flex-shrink:\s*0\b/)
  })

  it('Unity 布局退役运行指标和底部状态并让中栏和右栏上移', () => {
    expect(styles).not.toMatch(/unity-metrics|unity-metric|unity-top-actions|runtimeMetrics|unity-metric-boot|unity-signal-text/)
    expect(styles).not.toMatch(/unity-footer|unity-chip/)
    expect(readRule('[data-theme="unity"].app-layout--unity-shell')).toMatch(/grid-template-rows:\s*58px\s+minmax\(0,\s*1fr\)/)
    expect(readRule('[data-theme="unity"].app-layout--unity-shell::before')).toMatch(/inset:\s*58px\s+0\s+0/)
    expect(readRule('[data-theme="unity"].app-layout--unity-shell > .app-layout-center')).toMatch(/grid-row:\s*1\s*\/\s*3/)
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell > \.app-layout-right\s*\{[^}]*grid-row:\s*1\s*\/\s*3/)
    expect(styles).toMatch(/@media \(max-width: 1180px\)[\s\S]*\[data-theme="unity"\]\.app-layout--unity-shell > \.app-layout-center\s*\{[^}]*grid-row:\s*2\b/)
    expect(styles).toMatch(/@media \(max-width: 1180px\)[\s\S]*\[data-theme="unity"\]\.app-layout--unity-shell > \.app-layout-left,[\s\S]*top:\s*58px;[\s\S]*bottom:\s*0;/)
  })
})
