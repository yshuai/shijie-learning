const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const withBrowser = require('./browser.cjs')
const T = require('../miniprogram/town')
const { stateMachine } = require('../family/server.cjs')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'town-design-'))
const phone = { width: 375, height: 840 }
function device(p) {
  const errors = []
  p.on('pageerror', (e) => {
    console.warn(e.message)
    errors.push(e.message)
  })
  p.setDefaultTimeout(process.env.SHIJIE_URL ? 35000 : 8000)
  const button = (code, n) =>
    p.locator('button[data-town="' + code + '"]' + (n == null ? '' : '[data-v="' + n + '"]')).first()
  const tap = (code, n) => button(code, n).click()
  const act = (code, n) => tap('of' + code, n)
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  const shot = async (name) => {
    await p.waitForTimeout(80)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflow')
    if (process.env.SHOTS)
      await p.locator('.egOffice').screenshot({ path: path.join(process.env.SHOTS, name + '.png') })
  }
  const cell = async (i, n = 1) => {
    for (let a = 0; a < n; a++) await act('Cell', i)
  }
  return { act, tap, read, shot, cell, button, errors }
}
async function local(browser) {
  const p = await browser.newPage({ viewport: phone })
  const { act, tap, read, shot, cell, button, errors } = device(p)
  await p.goto(base + '#academy/town')
  await act('Home')
  await shot('home')
  await act('Design')
  await act('Brush', 2)
  await cell(30)
  await act('Brush', 1)
  await cell(31)
  await act('Brush', 3)
  await cell(39)
  await act('Name')
  await act('Mode', 3)
  await shot('views')
  await act('Mode', 0)
  await act('Ref')
  await shot('design')
  await p.reload()
  await act('Home')
  await act('Design')
  assert.equal(await button('ofCell', 39).innerText(), '3')
  await act('Clear')
  assert(await button('ofPost').isDisabled())
  await act('Undo')
  await act('Post')
  const initial = (await read()).office.jobs[1]
  assert.equal(initial.goal[39], '3')
  assert.equal(initial.taken, false)
  await act('Pass', 1)
  await act('Take', 1)
  await shot('build')
  await act('Spatial')
  await act('Spin')
  await p.locator('.egWork [data-town=ofCell][data-v="40"] path').first().click()
  assert.equal((await read()).office.jobs[1].work[40], '1')
  await act('North')
  await act('Spatial')
  await act('Tool', 1)
  await cell(40)
  await act('Tool', 0)
  await cell(32, 2)
  await cell(31)
  await cell(41, 3)
  await act('Show', 1)
  await shot('model')
  assert.equal((await read()).office.jobs[1].tries, 0)
  await act('Check')
  await p.waitForSelector('.egReason')
  assert((await p.locator('.egOffice').innerText()).includes('左右镜像'))
  await shot('check')
  await p.setViewportSize({ width: 1100, height: 840 })
  await shot('report-wide')
  await act('Show', 1)
  await act('Spin')
  await act('Cut', 2)
  await shot('compare')
  await act('Show', 0)
  await act('Fix', 41)
  await cell(41, 3)
  await cell(32, 2)
  await act('Tool', 0)
  await cell(30, 2)
  await cell(39, 3)
  await p.waitForSelector('.egPass')
  const d = await read()
  assert.equal(d.office.jobs[1], null)
  assert.equal(d.office.logs[1][0].work, initial.goal)
  assert.equal(d.office.tracks[1][1].errors, 1)
  assert(!d.columns)
  await shot('pass')
  await act('Practice', 1)
  const j = (await read()).office.jobs[3]
  assert.notEqual(j.goal, initial.goal)
  assert.equal(j.turn, 0)
  await shot('drill')
  await act('Help')
  await act('ConfirmHelp')
  for (let i = 0; i < 81; i++) await cell(i, +j.goal[i])
  await p.waitForSelector('.egPass')
  const t = (await read()).office.tracks[1][1]
  assert.equal(t.level, 0)
  assert.equal(t.due, T.today() + 1)
  await act('Back')
  await act('History', 4)
  await p.waitForSelector('.egPass')
  await act('Design')
  await act('Sample')
  await act('Mode', 2)
  await act('Post')
  await act('Back')
  await act('Seat', 0)
  await shot('mail')
  await act('Take', 0)
  await act('Layer', 2)
  assert.equal(await p.locator('.egMark').count(), 2)
  await p.setViewportSize({ width: 320, height: 670 })
  await shot('small')
  await cell(31)
  await p.reload()
  await act('Home')
  await act('View', 0)
  assert.equal(await button('ofCell', 31).innerText(), '1')
  await act('Ask')
  await act('Return')
  assert.equal((await read()).office.jobs[0], null)
  await act('Design')
  await act('Suggest')
  assert((await p.locator('.egSheet').innerText()).includes('左右镜像'))
  await act('Mode', 0)
  await act('Photo')
  const chooser = p.waitForEvent('filechooser')
  await tap('selectScan', 0)
  await (await chooser).setFiles(path.resolve(__dirname, '../docs/images/photo-castle.png'))
  await tap('useScan')
  await act('Post')
  const photo = await read()
  assert.equal(T.missions.measures(photo.office.jobs[1].goal).volume, 69)
  assert(!JSON.stringify(photo).includes('base64'))
  await act('Ask')
  await act('Return')
  assert.equal((await read()).office.jobs[1], null)
  assert.deepEqual(errors, [])
  await p.close()
}
async function paper(browser) {
  const p = await browser.newPage({ viewport: phone })
  const { act, tap, read, button, errors } = device(p)
  await p.goto(base + '#academy/town')
  await act('Home')
  await act('Design')
  await act('Sample')
  await act('Mode', 3)
  await act('Post')
  const downloaded = p.waitForEvent('download')
  await act('Save')
  const file = await downloaded
  const png = fs.readFileSync(await file.path())
  assert.equal(png.readUInt32BE(16), 1240)
  assert.equal(png.readUInt32BE(20), 1754)
  if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, 'order.png'), png)
  // A synthetic black-dot response drawn on a copy of the real exported A4 form.
  const reply = await p.evaluate(
    async (url) => {
      const pic = new Image()
      await new Promise((ok, no) => {
        pic.onload = ok
        pic.onerror = no
        pic.src = url
      })
      const c = document.createElement('canvas')
      c.width = 850
      c.height = 820
      const x = c.getContext('2d')
      x.drawImage(pic, -195, -930)
      x.fillStyle = '#222'
      for (const [col, row, n] of [
        [3, 3, 2],
        [4, 3, 1],
        [3, 4, 3],
      ])
        for (let i = 0; i < n; i++) {
          x.beginPath()
          x.arc(137 + col * 72 + (i - (n - 1) / 2) * 18, 131 + row * 72, 6.8, 0, 2 * Math.PI)
          x.fill()
        }
      return c.toDataURL('image/jpeg', 0.83).split(',')[1]
    },
    'data:image/png;base64,' + png.toString('base64'),
  )
  await act('Pass', 1)
  await act('Take', 1)
  await act('Cell', 0)
  const scan = async (bad) => {
    await act('Camera')
    const chooser = p.waitForEvent('filechooser')
    await tap('selectScan', 0)
    await (
      await chooser
    ).setFiles({ name: 'work.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(reply, 'base64') })
    await p.waitForSelector('.phEdit')
    assert.equal(await button('changeHeight', 39).innerText(), '3')
    if (bad) {
      await tap('height', 2)
      await tap('changeHeight', 39)
    }
    await tap('useScan')
    await p.waitForSelector('[data-town=ofSubmitPhoto]')
  }
  await scan(false)
  await act('Reject')
  assert.equal((await read()).office.jobs[1].work[0], '1')
  await scan(true)
  await act('SubmitPhoto')
  await p.waitForSelector('.egReason')
  const j = (await read()).office.jobs[1]
  assert.equal(j.tries, 1)
  assert.equal(j.first[39], '2')
  assert(j.photo)
  await act('Resume')
  await scan(false)
  await act('SubmitPhoto')
  await p.waitForSelector('.egPass')
  const saved = await read()
  assert(!JSON.stringify(saved).includes('base64'))
  assert.equal(saved.office.logs[1][0].work, T.missions.sample)
  assert.deepEqual(errors, [])
  await p.close()
}

async function family(browser, engine) {
  const file = path.join(tmp, engine + '.json')
  let run = stateMachine(file),
    offline = false
  const commandLog = []
  async function pair(k) {
    const p = await browser.newPage({ viewport: phone })
    const deviceUI = device(p)
    await p.exposeFunction('flight', async (q) => {
      if (offline) return ''
      if (q.op === 'mission') commandLog.push(q)
      if (q.kind === 'brick') await new Promise((r) => setTimeout(r, 65))
      return JSON.stringify({ ...run(q, k), seat: k })
    })
    await p.addInitScript(() => {
      window.CreekHost = {
        postMessage: async (raw) => window.creekReply(await window.flight(JSON.parse(raw).body)),
      }
    })
    await p.goto(base + '#academy/town')
    await deviceUI.tap('family')
    await p.fill('#ctInvite', 'pair')
    await deviceUI.tap('join')
    await p.waitForSelector('.ctPlots')
    await deviceUI.act('Home')
    assert.equal(await p.locator('[data-town=ofSeat]').count(), 0)
    const refresh = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    return { p, refresh, ...deviceUI }
  }
  const a = await pair(0),
    b = await pair(1)
  const send = async (c) => {
    await c.act('Design')
    await c.act('Sample')
    await c.act('Post')
    await c.p.waitForSelector('.egSeal')
    assert.equal(await c.p.locator('[data-town=ofPass]').count(), 0)
    await c.act('Back')
    await c.refresh()
  }
  await Promise.all([send(a), send(b)])
  await Promise.all([a.act('Take', 0), b.act('Take', 1)])
  await Promise.all([a.p.waitForSelector('.egWork'), b.p.waitForSelector('.egWork')])
  await a.cell(31)
  await b.p.evaluate(() => {
    for (const i of [32, 32, 31, 41, 41, 41])
      document.querySelector('[data-town=ofCell][data-v="' + i + '"]').click()
  })
  await b.p.waitForFunction(() => document.querySelector('.egWork h3+b')?.textContent.includes('6 块'))
  await b.act('Check')
  await b.p.waitForSelector('.egReason')
  await a.act('Back')
  await a.refresh()
  await a.act('View', 1)
  await a.act('Report', 1)
  assert.equal(await a.p.locator('[data-town=ofFix]').count(), 0)
  assert.equal(await a.p.locator('[data-town=ofCell]').count(), 0)
  assert((await a.p.locator('.egOffice').innerText()).includes('左右镜像'))
  run = stateMachine(file)
  await b.p.reload()
  await b.act('Home')
  await b.act('View', 1)
  await b.act('Tool', 1)
  await b.p.evaluate(() => {
    const hit = (op, n) => document.querySelector('[data-town=of' + op + '][data-v="' + n + '"]').click()
    for (const i of [41, 41, 41, 32, 32]) hit('Cell', i)
    hit('Tool', 0)
    for (const i of [30, 30, 39, 39, 39, 39]) hit('Cell', i)
  })
  await b.p.waitForSelector('.egPass')
  await a.refresh()
  await a.p.waitForSelector('.egPass')
  let state = run({ op: 'poll' }, 0).town
  assert.equal(state.office.logs[1].length, 1)
  assert.equal(state.office.jobs[0].work[31], '1')
  assert.equal(state.office.tracks[0].filter(Boolean).length, 0)
  assert.equal(state.office.tracks[1][1].errors, 1)
  assert(!JSON.stringify(commandLog).includes('base64'))
  assert(commandLog.every((q) => q.kind === 'post' || !q.goal))
  await b.act('Practice', 1)
  await b.p.waitForSelector('.egWork')
  const goal = run({ op: 'poll' }, 1).town.office.jobs[3].goal
  await a.act('Back')
  await a.act('View', 0)
  offline = true
  await a.cell(30)
  await a.p.waitForSelector('#ctSignal:not(:empty)')
  offline = false
  await a.refresh()
  await a.p.waitForSelector('#ctSignal:empty', { state: 'attached' })
  assert.equal(run({ op: 'poll' }, 0).town.office.jobs[0].work[30], '0')
  assert.equal(run({ op: 'poll' }, 1).town.office.jobs[3].goal, goal)
  await a.act('Back')
  await a.act('Design')
  await a.act('Works', 0)
  await a.act('Post')
  await a.p.waitForSelector('.egSeal')
  await b.act('Back')
  await b.refresh()
  await b.act('Take', 1)
  await b.p.waitForSelector('.egWork')
  for (const i of [38, 39, 40, 41, 42]) await b.cell(i)
  await b.act('Install', 0)
  await b.act('Install', 0)
  await b.p
    .getByText(/已投入运营/)
    .first()
    .waitFor()
  await a.refresh()
  await a.act('Back')
  await a.act('Exit')
  await a.p
    .getByText(/溪口货桥 · 通车/)
    .first()
    .waitFor()
  await b.act('Back')
  await b.act('Exit')
  await a.tap('netToggle')
  await a.tap('netStart', 1)
  await a.button('netCell', 22).waitFor()
  await b.refresh()
  await b.tap('netToggle')
  await b.tap('netLayer', 1)
  await b.tap('netTool', 1)
  await b.tap('netCell', 7)
  await b.p.getByText('水管 0/3', { exact: true }).waitFor()
  await a.refresh()
  await a.p.getByText('水管 0/3', { exact: true }).waitFor()
  await a.tap('netLayer', 1)
  await a.tap('netCell', 7)
  await a.p.getByText('水管 3/3', { exact: true }).waitFor()
  await b.refresh()
  await b.p.getByText('水管 3/3', { exact: true }).waitFor()
  await a.tap('netDemand', 1)
  await a.p.getByText('更新基准', { exact: true }).waitFor()
  await b.refresh()
  await b.tap('netLayer', 2)
  await b.tap('netTool', 4)
  await b.tap('netCell', 43)
  await b.p.getByText(/37 kPa → 41 kPa/).waitFor()
  await a.refresh()
  await a.tap('netLayer', 2)
  await a.p.getByText(/37 kPa → 41 kPa/).waitFor()
  assert.deepEqual(a.errors.concat(b.errors), [])
  await a.p.close()
  await b.p.close()
}
async function television(browser) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const { tap, act, read, shot, errors } = device(p)
  await p.addInitScript(() => {
    window.pair = [0, 1].map((index) => ({
      index,
      mapping: 'standard',
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      axes: [0, 0],
      connected: true,
    }))
    Object.defineProperty(navigator, 'getGamepads', { value: () => window.pair })
  })
  const pad = async (k, n) => {
    await p.evaluate(([k, n]) => (window.pair[k].buttons[n].pressed = true), [k, n])
    await p.waitForTimeout(130)
    await p.evaluate(([k, n]) => (window.pair[k].buttons[n].pressed = false), [k, n])
    await p.waitForTimeout(100)
  }
  const key = (k) => p.keyboard.press(k)
  const select = async (k, code) => {
    const next = k ? 'ArrowDown' : 's',
      ok = k ? 'k' : 'f'
    for (let i = 0; i < 35; i++) {
      const current = await p.locator('.egPadFocus').getAttribute('data-town')
      if (current === 'of' + code) {
        await key(ok)
        return
      }
      await key(next)
    }
    throw Error('Cannot select ' + code)
  }
  await p.goto(base + '#academy/town')
  await tap('yard')
  await tap('tv')
  await key('Space')
  await key('w')
  await key('f')
  await p.waitForSelector('.egTV')
  await select(0, 'Design')
  await key('t')
  await key('f')
  await key('d')
  await key('f')
  await key('f')
  await key('t')
  await select(0, 'Post')
  await select(0, 'Pass')
  await select(1, 'Take')
  await pad(0, 0)
  await pad(1, 0)
  await pad(1, 3)
  await pad(0, 0)
  assert.equal((await read()).office.jobs[1].work, T.missions.empty)
  await pad(1, 0)
  await pad(1, 15)
  await shot('tv')
  await pad(1, 0)
  await pad(1, 0)
  await p.waitForSelector('.egPass')
  await key('Space')
  await key('Space')
  await p.waitForSelector('.bkTV')
  await key('f')
  assert.equal(T.geometry(await read(), 0).volume, 1)
  assert.equal((await read()).office.logs[1][0].goal[41], '2')
  assert.deepEqual(errors, [])
  await p.close()
}

;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(','))
    await withBrowser(engine, async (b) => {
      await paper(b)
      await local(b)
      await family(b, engine)
      await television(b)
      console.log(engine, '设计、交接、主动交验、修正、自动通过、换人、照片、变式、双手机同步与同屏手柄通过')
    })
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => fs.rmSync(tmp, { recursive: true, force: true }))
