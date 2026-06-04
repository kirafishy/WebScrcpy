import { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createCompanionServer } from './server'

const servers: ReturnType<typeof createCompanionServer>[] = []

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error: Error | undefined) => (error ? reject(error) : resolve()))
        }),
    ),
  )
})

describe('createCompanionServer', () => {
  it('响应 /healthz', async () => {
    const server = createCompanionServer()
    servers.push(server)
    const baseUrl = await listen(server)

    const response = await fetch(`${baseUrl}/healthz`)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      service: 'webscrcpy-companion',
    })
  })

  it('未知路径返回 404', async () => {
    const server = createCompanionServer()
    servers.push(server)
    const baseUrl = await listen(server)

    const response = await fetch(`${baseUrl}/missing`)

    expect(response.status).toBe(404)
  })
})

function listen(server: ReturnType<typeof createCompanionServer>) {
  return new Promise<string>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo
      resolve(`http://127.0.0.1:${address.port}`)
    })
  })
}
