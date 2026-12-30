const assert = require('node:assert/strict')
const path = require('node:path'),
  fs = require('node:fs')
require('./browser.cjs')('chromium', async (browser) => {
  const p = await browser.newPage({ viewport: { width: 380, height: 810 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.setDefaultTimeout(6000)
  await p.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href)
  await p.getByText('练数独', { exact: true }).first().click()
  await p.locator('.board').first().waitFor()
  await p.evaluate(() => {
    session.value = task(getCourse('logic'), session.qid).answer
    submitAnswer()
  })
  await p.getByText('5 道数独变式 · Anki', { exact: true }).first().click()
  async function save(name) {
    const saved = p.waitForEvent('download')
    await p.click('#cardSave')
    await p.waitForTimeout(500)
    console.log(await p.locator('#cardMsg').innerText())
    const file = await saved
    const filename = process.env.ANKI_DIR
      ? path.resolve(process.env.ANKI_DIR, name + '.apkg')
      : await file.path()
    if (process.env.ANKI_DIR) await file.saveAs(filename)
    const zip = require('fflate').unzipSync(fs.readFileSync(filename))
    const sql = await require('sql.js')()
    const db = new sql.Database(zip['collection.anki2'])
    assert.equal(db.exec('select count(distinct guid) from notes')[0].values[0][0], 5)
    assert.equal(db.exec('select count(*) from cards')[0].values[0][0], 5)
    db.close()
  }
  await save('sudoku')
  await p.click('#cardClose')
  await p.goto(
    require('node:url').pathToFileURL(path.resolve('index.html')).href +
      '#academy/quiz/logic.statements.claim.1',
  )
  await p.getByText('海王星有卫星', { exact: true }).click()
  await p.click('#acQuiz button[type=submit]')
  await p.getByText('5 道变式 · Anki', { exact: true }).click()
  await save('lesson')
  await p.getByText('用 AI 新编 5 题').click()
  await p.fill('#cardJson', fs.readFileSync('docs/anki-logic.json', 'utf8'))
  await p.click('#cardRead')
  assert.equal(await p.locator('#recall14 input').count(), 5)
  await p.click('#cardSave')
  assert.match(await p.innerText('#cardMsg'), /核对/)
  for (const d of await p.locator('#recall14 details').all()) {
    const control = d.locator('input')
    if (await control.count()) {
      await d.locator('summary').click()
      await control.check()
    }
  }
  await save('logic-ai')
  assert.deepEqual(errors, [])
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
