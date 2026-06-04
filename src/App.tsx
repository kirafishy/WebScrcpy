import { Activity, MonitorSmartphone, Server } from 'lucide-react'
import { useState } from 'react'
import { checkCompanionHealth, type CompanionHealthStatus } from './app/companionHealth'
import './styles.css'

type AppProps = {
  checkHealth?: typeof checkCompanionHealth
}

export function App({ checkHealth = checkCompanionHealth }: AppProps) {
  const [health, setHealth] = useState<CompanionHealthStatus | null>(null)
  const [checking, setChecking] = useState(false)

  async function handleCheckCompanion() {
    setChecking(true)
    try {
      setHealth(await checkHealth())
    } finally {
      setChecking(false)
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-title">
          <MonitorSmartphone aria-hidden="true" size={32} />
          <h1>WebScrcpy</h1>
        </div>
        <p>当前处于工程骨架阶段，正在建设前端应用壳和 Companion Service 基线。</p>
      </section>

      <section className="status-grid" aria-label="项目状态">
        <article>
          <Activity aria-hidden="true" />
          <h2>前端</h2>
          <p>Vite + React 应用已作为浏览器控制台入口。</p>
        </article>
        <article>
          <Server aria-hidden="true" />
          <h2>Companion</h2>
          <p>{healthMessage(health)}</p>
          <button type="button" onClick={handleCheckCompanion} disabled={checking}>
            {checking ? '检查中' : '检查 Companion'}
          </button>
        </article>
      </section>
    </main>
  )
}

function healthMessage(health: CompanionHealthStatus | null) {
  if (!health) {
    return '尚未检查 Companion Service。'
  }
  if (health.status === 'online') {
    return 'Companion Service 在线'
  }
  return health.message
}
