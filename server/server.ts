import { createServer } from 'node:http'
import { createHealthResponse } from './health'

export function createCompanionServer() {
  return createServer((request, response) => {
    if (request.url === '/healthz') {
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify(createHealthResponse()))
      return
    }

    response.writeHead(404)
    response.end()
  })
}
