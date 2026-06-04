/**
 * 下载与客户端匹配的 scrcpy-server 二进制到 public/scrcpy-server.jar
 *
 * scrcpy-server 是 GPLv3 二进制，不纳入 Git 仓库，按需通过本脚本下载。
 * 客户端 @yume-chan/scrcpy 2.3.x 对应 scrcpy server v2.3，使用 AdbScrcpyOptions2_1 协议。
 *
 * 用法: npm run fetch-server
 */
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SERVER_VERSION = '2.3'
const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(__dirname, '..')
const publicDir = resolve(projectRoot, 'public')
const targetPath = resolve(publicDir, 'scrcpy-server.jar')
const fetchedBin = resolve(projectRoot, 'node_modules/@yume-chan/fetch-scrcpy-server/server.bin')

console.log(`正在下载 scrcpy-server v${SERVER_VERSION}...`)
execSync(`npx fetch-scrcpy-server ${SERVER_VERSION}`, {
  stdio: 'inherit',
  cwd: projectRoot,
})

if (!existsSync(fetchedBin)) {
  console.error('下载失败：未找到 server.bin')
  process.exit(1)
}

if (!existsSync(publicDir)) {
  mkdirSync(publicDir, { recursive: true })
}

copyFileSync(fetchedBin, targetPath)
console.log(`已写入 ${targetPath}`)
