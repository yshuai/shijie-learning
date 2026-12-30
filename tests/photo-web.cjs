const assert = require('node:assert/strict')
const T = require('../miniprogram/town')
const withBrowser = require('./browser.cjs')
const { pathToFileURL } = require('node:url'),
  path = require('node:path')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 375, height: 850 } })
  p.setDefaultTimeout(process.env.SHIJIE_URL ? 45000 : 8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const act = (n, v) =>
    p
      .locator('[data-town="' + n + '"]' + (v == null ? '' : '[data-v="' + v + '"]'))
      .first()
      .click()
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  const file = async (input) => {
    const chooser = p.waitForEvent('filechooser')
    await act('selectScan', 0)
    await (await chooser).setFiles(input)
    await p.waitForSelector('.phView')
  }
  const sheet = await browser.newPage({ viewport: { width: 800, height: 1110 } })
  await sheet.goto(pathToFileURL(path.resolve(__dirname, '../docs/blueprint.html')).href)
  await sheet.evaluate(() => {
    const svg = document.querySelector('#sheet')
    for (let y = 2; y <= 6; y++)
      for (let x = 1; x <= 7; x++) {
        const corner = (x === 1 || x === 7) && (y === 2 || y === 6)
        if (!(x === 1 || x === 7 || y === 2 || (y === 6 && x !== 4))) continue
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
        for (const [k, v] of Object.entries({
          x: 115 + x * 100,
          y: 115 + y * 100,
          width: 70,
          height: 70,
          fill: corner ? '#943bb4' : '#f6d11e',
        }))
          r.setAttribute(k, v)
        svg.appendChild(r)
      }
  })
  const jpg = await sheet.screenshot({ type: 'jpeg', quality: 82 })
  await sheet.close()
  await p.goto(base + '#academy/town')
  await act('yard')
  await act('studio')
  await act('scan')
  const requests = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await file({ name: 'plan.jpg', mimeType: 'image/jpeg', buffer: jpg })
  await p.waitForSelector('.phEdit')
  const summary = await p.locator('.bkStudio').innerText()
  assert(summary.includes('共 69 块'), summary.slice(-300))
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert(!(await read()).columns)
  if (process.env.SHOTS19)
    await p.locator('.bkStudio').screenshot({ path: process.env.SHOTS19 + '/scan.png' })
  await act('height', 2)
  await act('changeHeight', 40)
  await act('splitPlan', 1)
  await act('acceptScan')
  await act('example')
  assert.equal(await p.locator('.phModel').count(), 1)
  await act('example')
  const town = await read()
  assert.equal(T.geometry(town, 0).target, 71)
  assert.equal(T.geometry(town, 0).volume, 0)
  assert.deepEqual(T.geometry(town, 0).todo, [33, 33, 5])
  assert(!JSON.stringify(town).includes('data:image'))
  assert.deepEqual(requests, [])
  await act('scan')
  await act('scanMode', 1)
  const data = await p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 500
    c.height = 360
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 500, 360)
    ctx.fillStyle = '#179f98'
    ;[1, 2, 4, 2, 1].forEach((h, i) => ctx.fillRect(100 + i * 60, 300 - h * 60, 60, h * 60))
    return c.toDataURL().split(',')[1]
  })
  await file({ name: 'front.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })
  assert((await p.locator('.bkStudio').innerText()).includes('共 10 块'))
  await act('acceptScan')
  assert.equal(T.geometry(await read(), 1).target, 10)
  await act('scan')
  await act('cancelScan')
  assert.equal(await p.locator('.phView').count(), 0)
  assert.deepEqual(errors, [])
  await p.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, run)
    console.log(engine, 'A4 图纸、实物轮廓、改图、分工、工地隔离和离线导入通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
