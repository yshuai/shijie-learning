// One private household, two seats. State changes run serially in one Node process.
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const https = require('node:https'),
  http = require('node:http')
const T = require(fs.existsSync(path.join(__dirname, 'town.js')) ? './town.js' : '../miniprogram/town.js')
const file = path.join(__dirname, 'world.json')
function write(name, obj) {
  const tmp = name + '.new'
  fs.writeFileSync(tmp, JSON.stringify(obj), { mode: 0o600, flush: true })
  fs.renameSync(tmp, name)
}
function stateMachine(name = file) {
  let world = fs.existsSync(name)
    ? JSON.parse(fs.readFileSync(name, 'utf8'))
    : { rev: 0, trade: 0, town: T.blank() }
  T.read(JSON.stringify(world.town))
  if (!fs.existsSync(name)) write(name, world)
  return function run(q, seat) {
    if (q.op === 'poll') return q.rev === world.rev ? { same: true } : world
    const next = structuredClone(world)
    const conflict = () => ({ ...world, conflict: true })
    if (q.op === 'paint') {
      if (!T.paint(next.town, q.cell, q.tile, seat, q.was)) return conflict()
    } else {
      if (
        q.trade !== world.trade ||
        typeof q.op !== 'string' ||
        !Number.isSafeInteger(q.n) ||
        !T.step(next.town, q.op, q.n)
      )
        return conflict()
      next.trade++
    }
    next.rev++
    T.read(JSON.stringify(next.town))
    write(name, next)
    world = next
    return world
  }
}
function privateIP(ip) {
  return /^(127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(ip)
}
function start() {
  process.umask(0o077)
  const run = stateMachine()
  const keys = JSON.parse(fs.readFileSync('seats.json'))
  const page = fs
    .readFileSync('island.html', 'utf8')
    .replace('</body>', '<script>enterTown()</script></body>')
  function handle(req, res) {
    const stop = (n) => {
      res.writeHead(n)
      res.end()
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Frame-Options', 'DENY')
    if (!privateIP(req.socket.remoteAddress)) return stop(403)
    if (req.url === '/' && req.method === 'GET' && req.socket.remoteAddress === '127.0.0.1') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return res.end(page)
    }
    if (req.url !== '/town' || req.method !== 'POST') return stop(404)
    const seat = keys.findIndex((k) => req.headers.authorization === 'Bearer ' + k)
    if (seat < 0) return stop(401)
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
      if (body.length > 2048) req.destroy()
    })
    req.on('end', () => {
      try {
        const answer = run(JSON.parse(body), seat)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ...answer, seat }))
      } catch {
        stop(400)
      }
    })
  }
  https
    .createServer(
      { cert: fs.readFileSync('server.crt'), key: fs.readFileSync('server.key'), requestTimeout: 10000 },
      handle,
    )
    .listen(39461, '0.0.0.0')
  http.createServer(handle).listen(39462, '127.0.0.1')
}
if (require.main === module) start()
module.exports = { stateMachine, privateIP }
