import { createServer } from 'node:http'
import { createHealthResponse } from './health'

const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' }

export function createCompanionServer() {
  return createServer(async (request, response) => {
    if (request.url === '/healthz') {
      response.writeHead(200, cors)
      response.end(JSON.stringify(createHealthResponse()))
      return
    }

    if (request.url === '/devices') {
      const { exec } = await import('node:child_process')
      const { promisify } = await import('node:util')
      const execAsync = promisify(exec)
      try {
        const { stdout } = await execAsync('adb devices')
        const devices = stdout.split('\n')
          .slice(1)
          .filter(l => l.includes(':') && l.includes('device'))
          .map(l => l.split('\t')[0].trim())
        response.writeHead(200, cors)
        response.end(JSON.stringify({ devices }))
      } catch {
        response.writeHead(200, cors)
        response.end(JSON.stringify({ devices: [] }))
      }
      return
    }

    response.writeHead(404)
    response.end()
  })
}
