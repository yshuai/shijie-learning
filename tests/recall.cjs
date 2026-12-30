const fs = require('node:fs'),
  assert = require('node:assert/strict')
const Study = require('../miniprogram/study'),
  Forge = require('../miniprogram/forge')
const { Recall, sd } = new Function(
  'Forge',
  fs.readFileSync('src/content.js', 'utf8') +
    '\n' +
    fs.readFileSync('src/recall.js', 'utf8') +
    '\nreturn {Recall,sd}',
)(Forge)
let count = 0
for (const t of Study.topics)
  for (const q of t.items) {
    try {
      const batch = Recall.build({ q, t })
      Recall.check(batch.cards, q)
      count++
    } catch (e) {
      console.error(q.id, e.message)
      throw e
    }
  }
for (const q of sd) for (let i = 0; i < 30; i++) Recall.check(Recall.build({ q }).cards, q)
const q = Study.items[0]
assert.throws(() => Recall.parseAI('[]', q))
assert.throws(() =>
  Recall.parseAI(JSON.stringify(Array(5).fill({ front: '一样', back: '2', why: '原因' })), q),
)
console.log(count, '道原题和', sd.length, '个数独盘面，五张卡校验通过')
