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
  const timers = name + '.time'
  const records = fs.existsSync(timers) ? JSON.parse(fs.readFileSync(timers, 'utf8')) : [null, null]
  let saved = 0
  return function run(q, seat, now = Date.now(), duo = false) {
    let limit
    for (const i of duo ? [0, 1] : [seat]) {
      const p = (records[i] = T.pace(records[i], now))
      const l = T.limits(p, now)
      if (
        !limit ||
        l.daily ||
        (!limit.daily && l.wait > limit.wait) ||
        (!limit.blocked && l.left < limit.left)
      )
        limit = l
    }
    if (now - saved >= 15000 || (limit.blocked && now - saved >= 3000)) {
      write(timers, records)
      saved = now
    }
    if (q.op === 'poll' || limit.blocked)
      return q.rev === world.rev ? { same: true, limit } : { ...world, limit }
    const next = structuredClone(world)
    const conflict = () => ({ ...world, conflict: true, limit })
    if (q.op === 'wire') {
      if (!T.wire(next.town, q, seat)) return conflict()
    } else if (q.op === 'mission') {
      if (!T.missions.act(next.town, q, seat, T.today(now))) return conflict()
    } else if (q.op === 'construct') {
      if (!T.construct(next.town, q, seat)) return conflict()
    } else if (q.op === 'paint') {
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
    return { ...world, limit }
  }
}
function privateIP(ip) {
  return /^(127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(ip)
}
function start() {
  process.umask(0o077)
  const run = stateMachine()
  const tvKey = fs.readFileSync('tv.key', 'utf8').trim()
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
    // The Anki add-on owns separate per-profile tokens. No town credentials
    // are forwarded. Only the pinned TLS client can use this fixed route.
    if (req.url === '/recall' && req.method === 'POST' && req.socket.encrypted) {
      const token = req.headers.authorization || ''
      if (
        !/^Bearer [0-9a-f]{48}$/.test(token) ||
        keys.some((k) => token === 'Bearer ' + k) ||
        token === 'Bearer ' + tvKey
      )
        return stop(403)
      const parts = []
      let n = 0
      req.on('data', (chunk) => {
        n += chunk.length
        if (n > 100000) req.destroy()
        else parts.push(chunk)
      })
      req.on('end', () => {
        const bridge = http.request(
          {
            hostname: '127.0.0.1',
            port: 39464,
            method: 'POST',
            path: '/recall',
            headers: {
              Authorization: token,
              'Content-Type': 'application/json',
              'Content-Length': n,
            },
          },
          (reply) => {
            res.writeHead(reply.statusCode, { 'Content-Type': 'application/json' })
            reply.pipe(res)
          },
        )
        bridge.setTimeout(16000, () => bridge.destroy())
        bridge.on('error', () => {
          if (!res.headersSent) stop(503)
          else res.destroy()
        })
        bridge.end(Buffer.concat(parts))
      })
      return
    }
    if (req.url !== '/town' || req.method !== 'POST') return stop(404)
    const duo =
      req.socket.remoteAddress === '127.0.0.1' &&
      req.headers.host === '127.0.0.1:39462' &&
      req.headers.authorization === 'Bearer ' + tvKey
    const seat = keys.findIndex((k) => req.headers.authorization === 'Bearer ' + k)
    if (!duo && seat < 0) return stop(401)
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
      if (body.length > 2048) req.destroy()
    })
    req.on('end', () => {
      try {
        const q = JSON.parse(body)
        const answer = run(q, duo ? (q.player === 1 ? 1 : 0) : seat, Date.now(), duo)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ...answer, seat: duo ? 0 : seat }))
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
