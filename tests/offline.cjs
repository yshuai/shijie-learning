// Check an actual subdirectory deployment. Cut off the local server's
// resources after saving, including on engines with no offline emulation.
const assert = require('node:assert/strict')
const { createServer } = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { tmpdir } = require('node:os')
const browsers = require('playwright-core')
const mount = '/shijie-learning/'
const files = [
  'index.html',
  'review.html',
  'manifest.webmanifest',
  'study-worker.js',
  ...[180, 192, 512].map((n) => 'pwa/icon-' + n + '.png'),
  ...['zh.js', 'stdlib.js', 'typescript.js', 'LICENSE.txt', 'ThirdPartyNoticeText.txt'].map(
    (n) => 'vendor/typescript/' + n,
  ),
]
const mime = {
  '.js': 'application/javascript',
  '.html': 'text/html; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.txt': 'text/plain',
}
const remote = process.env.SHIJIE_URL
let online = true,
  fail = '',
  edition = 1,
  server
async function launch() {
  if (remote) return remote
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const rel = url.pathname.slice(mount.length) || 'index.html'
    if (!online) {
      res.writeHead(503)
      res.end('unavailable')
      return
    }
    if (req.method !== 'GET' || !url.pathname.startsWith(mount) || !files.includes(rel) || rel === fail) {
      res.writeHead(404)
      res.end('not found')
      return
    }
    const file = path.join(__dirname, '..', rel)
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)], 'Cache-Control': 'no-store' })
    if (rel === 'study-worker.js' && edition !== 1) {
      res.end(
        fs
          .readFileSync(file, 'utf8')
          .replace("const revision = '", "const revision = 'test-" + edition + '-'),
      )
    } else fs.createReadStream(file).pipe(res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return 'http://127.0.0.1:' + server.address().port + mount
}
async function check(type, base) {
  // Firefox's macOS application directory is separate from its profile.
  // Put both under test control without touching a local Firefox account.
  const isolatedHome =
    type === 'firefox' && process.platform === 'darwin'
      ? fs.mkdtempSync(path.join(tmpdir(), 'shijie-offline-'))
      : null
  try {
    if (isolatedHome) {
      // Create these first so the system doesn't provision home-folder ACLs.
      for (const directory of ['Library/Application Support', 'Downloads'])
        fs.mkdirSync(path.join(isolatedHome, directory), { recursive: true, mode: 0o700 })
    }
    const options = isolatedHome ? { env: { ...process.env, CFFIXED_USER_HOME: isolatedHome } } : {}
    const browser = await browsers[type].launch(options)
    try {
      await exercise(browser, type, base)
    } finally {
      await browser.close()
    }
  } finally {
    if (isolatedHome)
      await fs.promises.rm(isolatedHome, { force: true, recursive: true, maxRetries: 6, retryDelay: 100 })
  }
}
async function exercise(browser, type, base) {
  const errors = []
  const context = await browser.newContext({ viewport: { width: 375, height: 814 } })
  const p = await context.newPage()
  p.setDefaultTimeout(remote ? 75000 : 18000)
  p.on('pageerror', (e) => errors.push(e.message))
  const status = async (pattern) =>
    p.locator('#acCacheStatus').filter({ hasText: pattern }).waitFor({ state: 'visible' })
  const save = async () => p.click('#acCacheSave')
  try {
    online = true
    fail = ''
    edition = 1
    await p.goto(base + '#academy/install')
    await status(/尚未保存/)
    const manifest = await p.evaluate(async () => {
      const l = document.querySelector('link[rel=manifest]')
      return (await fetch(l.href)).json()
    })
    assert.equal(new URL(manifest.start_url, base).href, base + '#academy')
    assert(manifest.icons.some((x) => x.sizes === '512x512'))
    assert.equal(await p.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    assert(!(await p.evaluate(() => navigator.serviceWorker.getRegistration().then((reg) => !!reg))))
    await p.evaluate(async () => {
      await caches.open('unrelated')
      localStorage.setItem('other.sample', '保留')
    })
    if (!remote) {
      fail = 'vendor/typescript/zh.js'
      await save()
      await status(/未能完成/)
      fail = ''
    }
    await save()
    await status(/已保存，可以/)
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    const keys = async () =>
      p.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('shijie-offline/')))
    const known = await keys()
    assert.equal(known.length, 1)
    if (!remote) {
      edition++
      fail = 'vendor/typescript/zh.js'
      await save()
      await status(/未能完成/)
      assert((await keys()).includes(known[0]))
      fail = ''
    }
    if (remote || type === 'chromium') await context.setOffline(true)
    online = false
    await p.reload({ waitUntil: 'domcontentloaded' })
    await status(/已保存，可以/)
    await p.goto(base + '#academy/lesson/logic.statements.claim')
    await p.fill('#acNote', '离线笔记')
    await p.reload({ waitUntil: 'domcontentloaded' })
    assert.equal(await p.inputValue('#acNote'), '离线笔记')
    await p.goto(base + '#compiler')
    await p.click('#runTS')
    await p.getByText('还需要调整').first().waitFor()
    await p.fill('#typed', 'number | null')
    await p.click('#runTS')
    await p.getByText('类型检查通过').first().waitFor()
    await p.goto(base + 'review.html')
    assert((await p.title()).includes('数独'))
    await p.goto(base + 'index.html?test=offline#academy/install')
    await status(/已保存，可以/)
    online = true
    await context.setOffline(false)
    if (!remote) {
      edition++
      await save()
      await status(/已保存，可以/)
      const changed = await keys()
      assert.equal(changed.length, 1)
      assert.notEqual(changed[0], known[0])
      await p.evaluate(async (name) => {
        const c = await caches.open(name)
        await c.delete(new URL('review.html', location.href))
      }, changed[0])
      await p.reload({ waitUntil: 'domcontentloaded' })
      await status(/不完整/)
      await save()
      await status(/已保存，可以/)
    }
    await p.click('#acCacheRemove')
    await p.click('dialog [data-school="cancel"]')
    assert.equal((await keys()).length, 1)
    await p.click('#acCacheRemove')
    await p.click('#acCacheConfirm')
    await status(/已移除/)
    assert.deepEqual(await keys(), [])
    assert(await p.evaluate(() => caches.has('unrelated')))
    assert.equal(await p.evaluate(() => localStorage.getItem('other.sample')), '保留')
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem('shijie.study.v1')).notes['logic.statements.claim'],
      ),
      '离线笔记',
    )
    assert.deepEqual(errors, [])
    console.log(type, '离线加载、档案保存、TypeScript、数独、移除副本与存储隔离通过')
  } catch (error) {
    console.error(
      type,
      await p
        .locator('body')
        .innerText()
        .then((t) => t.slice(0, 280))
        .catch(() => ''),
      errors,
    )
    throw error
  }
}
;(async () => {
  const base = await launch()
  try {
    for (const type of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) await check(type, base)
  } finally {
    if (server) {
      server.close()
      server.closeAllConnections()
    }
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
