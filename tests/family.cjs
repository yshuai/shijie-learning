const assert = require('node:assert/strict')
const { stateMachine } = require('../family/server.cjs')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const withBrowser = require('./browser.cjs')
const base =
  process.env.SHIJIE_URL || require('node:url').pathToFileURL(path.resolve(__dirname, '../index.html')).href
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'creek-'))
function cas() {
  const file = path.join(dir, 'world.json')
  const run = stateMachine(file)
  const a = { op: 'paint', cell: 0, was: 0, tile: 3 }
  assert.equal(run(a, 0).rev, 1)
  assert(run(a, 1).conflict)
  assert(run({ ...a, was: 1, tile: 0 }, 1).conflict)
  assert.equal(run({ ...a, cell: 1 }, 1).rev, 2)
  const cmd = { op: 'visit', trade: 0, n: 2 }
  assert.equal(run(cmd, 1).trade, 1)
  assert(run(cmd, 0).conflict)
  assert.equal(stateMachine(file)({ op: 'poll' }, 1).town.job.site, 2)
}
async function test(browser, engine) {
  const file = path.join(dir, engine + '.json')
  const sent = []
  let run = stateMachine(file),
    offline = false
  const pair = async (seat) => {
    const c = await browser.newContext({ viewport: { width: 375, height: 860 } })
    const page = await c.newPage()
    page.setDefaultTimeout(process.env.SHIJIE_URL ? 40000 : 11000)
    await page.exposeFunction('dispatch', (body) =>
      offline ? '' : (sent.push(body), JSON.stringify({ ...run(body, seat), seat })),
    )
    await page.addInitScript(() => {
      window.CreekPhotoPicker = {
        postMessage: () => {
          const c = document.createElement('canvas')
          c.width = 500
          c.height = 320
          const ctx = c.getContext('2d')
          ctx.fillStyle = 'white'
          ctx.fillRect(0, 0, 500, 320)
          ctx.fillStyle = '#329366'
          ;[1, 2, 4, 2, 1].forEach((h, i) => ctx.fillRect(100 + i * 60, 300 - h * 60, 60, h * 60))
          window.creekPhotoReply(c.toDataURL())
        },
      }
      window.CreekHost = {
        postMessage: async (str) => window.creekReply(await window.dispatch(JSON.parse(str).body)),
      }
    })
    await page.goto(base + '#academy/town')
    const act = (name, n) =>
      page
        .locator('[data-town="' + name + '"]' + (n == null ? '' : '[data-v="' + n + '"]'))
        .first()
        .click()
    await act('family')
    await page.fill('#ctInvite', 'unit')
    await act('join')
    await page.waitForSelector('.ctPlots')
    return { act, page, c }
  }
  const a = await pair(0),
    b = await pair(1)
  await Promise.all([a.act('place', 1), b.act('place', 2)])
  await Promise.all([a.page.waitForSelector('.ctFriend'), b.page.waitForSelector('.ctFriend')])
  await a.act('brush', 0)
  await a.act('place', 2)
  assert.equal(await a.page.locator('.ctFriend').count(), 1)
  await a.act('studio')
  await a.act('scan')
  await a.act('scanMode', 1)
  await a.act('selectScan', 1)
  await a.page.waitForSelector('.phEdit')
  assert(!sent.some((q) => q.kind === 'scan'))
  await a.act('acceptScan')
  await a.page.waitForSelector('[data-town=example]')
  const q = sent.find((q) => q.kind === 'scan')
  assert.deepEqual(Object.keys(q).sort(), ['cell', 'kind', 'op', 'split', 'value'])
  assert.equal(
    q.value.reduce((a, b) => a + b),
    10,
  )
  assert(!JSON.stringify(sent).includes('base64'))
  await b.act('studio')
  await b.page.waitForSelector('[data-town=example]')
  assert((await b.page.locator('.bkStudio').innerText()).includes('图纸 10 块'))
  await b.page.locator('[data-town=brick][data-v="40"] path').first().click()
  await a.page.waitForFunction(() => document.querySelector('.bkStats')?.textContent.includes('体积 1'))
  await b.act('yard')
  await a.c.close()
  await b.act('brush', 4)
  await b.act('place', 11)
  await b.page.waitForSelector('[data-v="11"].ctMine')
  run = stateMachine(file)
  await b.page.reload()
  await b.page.waitForSelector('[data-v="11"].ctMine')
  offline = true
  await b.act('place', 0)
  await b.page.waitForSelector('#ctSignal:not(:empty)')
  offline = false
  await b.page.waitForSelector('#ctSignal:empty', { state: 'attached' })
  assert.equal(run({ op: 'poll' }, 0).town.land[0][0], 0)
  await b.act('close')
  await b.act('visit', 0)
  await b.page.waitForSelector('.ctField')
  await b.c.close()
  console.log(engine, '两席同时建造、归属保护、重启、断网重连与共享订单通过')
}
;(async () => {
  cas()
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(','))
    await withBrowser(engine, (b) => test(b, engine))
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => fs.rmSync(dir, { recursive: true, force: true }))
