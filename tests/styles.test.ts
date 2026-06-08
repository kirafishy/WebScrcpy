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

  it('Unity 左栏收起后只保留区块图标', () => {
    expect(styles).toMatch(/\[data-theme="unity"\] \.device-section > h2,[\s\S]*display:\s*flex;/)
    expect(styles).toMatch(/\[data-theme="unity"\] \.device-section > h2,[\s\S]*align-items:\s*center;/)
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell\[data-left='closed'\] \.device-section > h2,[\s\S]*font-size:\s*0;/)
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell\[data-left='closed'\] \.left-activity-bar-item > svg\s*\{[\s\S]*width:\s*18px;/)
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell\[data-left='closed'\] \.device-section > :not\(h2\),[\s\S]*display:\s*none;/)
  })

  it('Unity 折叠栏按钮沿用右栏 activity bar 形状', () => {
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell\[data-left='closed'\] \.left-activity-bar-item\s*\{[\s\S]*width:\s*36px;/)
    expect(styles).toMatch(/\[data-theme="unity"\]\.app-layout--unity-shell\[data-left='closed'\] \.left-activity-bar-item\s*\{[\s\S]*border-radius:\s*8px;/)
    expect(styles).toMatch(/\[data-theme="unity"\] \.right-activity-bar \{[\s\S]*box-sizing:\s*border-box;/)
  })
})
