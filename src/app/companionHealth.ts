export type CompanionHealthStatus =
  | { status: 'online' }
  | { status: 'offline'; message: string }

type Fetcher = typeof fetch

export async function checkCompanionHealth(
  fetcher: Fetcher = fetch,
): Promise<CompanionHealthStatus> {
  try {
    const response = await fetcher('http://127.0.0.1:8081/healthz')
    if (!response.ok) {
      return { status: 'offline', message: 'Companion Service 返回异常状态' }
    }
    return { status: 'online' }
  } catch {
    return { status: 'offline', message: '无法连接 Companion Service' }
  }
}
