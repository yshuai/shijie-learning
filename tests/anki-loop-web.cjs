const assert = require('node:assert/strict'),
  fs = require('node:fs')
require('./browser.cjs')('chromium', async (browser) => {
  const p = await browser.newPage({ viewport: { width: 375, height: 820 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(8000)
  const root = 'https://yshuai.github.io/shijie-learning/'
  const token = require('node:crypto').randomBytes(24).toString('hex')
  await p.route(root + '**', (r) => r.fulfill({ path: 'index.html', contentType: 'text/html' }))
  let offline = false,
    sent = 0
  const endpoint = 'http://127.0.0.1:39464/recall'
  await p.route(endpoint, async (r) => {
    if (offline) return r.abort()
    const req = r.request()
    assert.equal(req.headers().authorization, 'Bearer ' + token)
    const { batch } = req.postDataJSON()
    if (batch) {
      assert.equal(batch.cards.length, 5)
      assert.equal(batch.id, 'logic.statements.claim.1')
      sent++
    }
    return r.fulfill({
      json: {
        added: batch ? 5 : 0,
        topics: {
          'junior.math.expand': {
            at: Date.now() - 300,
            status: 'risk',
            days: 1,
            distinct: 1,
            cards: 5,
            misses: 2,
            seen: {},
          },
        },
      },
    })
  })
  await p.goto(root + '#academy/anki')
  await p.fill('#loopKey', token)
  await p.getByText('连接本机 Anki', { exact: true }).click()
  await p.getByText('立即同步', { exact: true }).waitFor()
  await p.goto(root + '#academy/plan')
  await p
    .getByText(/Anki 首次回想失败/)
    .first()
    .waitFor()
  await p.evaluate(() => Recall.course('logic.statements.claim.1'))
  await p.getByText('用 AI 新编 5 题').click()
  await p.fill('#cardJson', fs.readFileSync('docs/anki-logic.json', 'utf8'))
  await p.click('#cardRead')
  offline = true
  const checks = await p.locator('#recall14 input').all()
  for (let i = 0; i < 5; i++) {
    await p.locator('#recall14 details summary').nth(i).click()
    await checks[i].check()
    if (i < 4) assert.equal(await p.evaluate(() => localStorage.getItem('shijie.loop.queue')), null)
  }
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('shijie.loop.queue'))?.length === 1)
  await p.click('#cardClose')
  offline = false
  await p.goto(root + '#academy/anki')
  await p.reload()
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('shijie.loop.queue'))?.length === 0)
  assert.equal(sent, 1)
  p.once('dialog', (d) => d.accept())
  await p.getByText('断开', { exact: true }).click()
  await p.waitForSelector('#loopKey')
  assert.deepEqual(errors, [])
  console.log('网页配对、计划调整、逐卡核对、断网持久化、重启补发与断开通过')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
