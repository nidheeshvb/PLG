// Serves the static HTML prototype (repo root) for visual comparison: node scripts/serve-prototype.mjs [port]
// Used by the "plg-site" launch configuration (port 8000). No dependencies.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const port = Number(process.argv[2] ?? 8000)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
}

createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  let file = path.join(root, url === '/' ? 'index.html' : url)
  if (!file.startsWith(root)) return void res.writeHead(403).end()
  let stat
  try {
    stat = statSync(file)
    if (stat.isDirectory()) stat = statSync((file = path.join(file, 'index.html')))
  } catch {
    return void res.writeHead(404).end('Not found')
  }
  const type = types[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
  // videos need range requests to play and loop in Chrome
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/)
  if (range) {
    const start = range[1] ? Number(range[1]) : 0
    const end = range[2] ? Number(range[2]) : stat.size - 1
    res.writeHead(206, {
      'Content-Type': type,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
    })
    return void createReadStream(file, { start, end }).pipe(res)
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' })
  createReadStream(file).pipe(res)
}).listen(port, () => console.log(`Prototype on http://localhost:${port}`))
