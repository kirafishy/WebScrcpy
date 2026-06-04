import { createCompanionServer } from './server'

const port = Number(process.env.PORT || 8081)
const host = process.env.HOST || '127.0.0.1'

createCompanionServer().listen(port, host, () => {
  console.log(`WebScrcpy Companion listening on http://${host}:${port}`)
})
