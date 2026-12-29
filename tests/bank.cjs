const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const S = require('../miniprogram/study')

// The original 1.1.0 questions are still used by saved .1 and .2 attempts.
// Ignore new scheduling fields while protecting prompts, choices and keys.
// Two legacy explanations cited the first choice even after a shuffle.
// Compare against the original explanation only for these two revisions.
const oldExplanation = {
  'junior.math.function.1': '第一组每个横坐标只有一个对应的纵坐标。',
  'junior.chinese.news.1': '首句用简洁语言说明事件、时间和地点。',
}
const published = S.topics
  .flatMap((t) => t.items.slice(0, 2))
  .map(({ id, ask, options, answers, why, traps }) => ({ id, ask, options, answers, why: oldExplanation[id] || why, traps }))
assert.equal(published.length, 1246)
assert.equal(
  createHash('sha256').update(JSON.stringify(published)).digest('hex'),
  'eadb5f72c152e359278d4e6e0580276bcf6bb1692bf7f0a94a7b05e11195fe80',
  '旧题内容变更，请先核对存档兼容性。',
)
const prompts = new Set()
const archived = ['junior.physics.speed', 'senior.english.whose', 'senior.geography.sun']
const tiers = [0, 0, 0]
let written = 0
let matched = 0
for (const topic of S.topics) {
  assert.equal(topic.items.length, 12, topic.id)
  assert.deepEqual(
    topic.items.map((q) => q.tier),
    [1, 2, 1, 1, 2, 2, 3, 3, 3, 1, 2, 3],
  )
  for (const [i, q] of topic.items.entries()) {
    assert.equal(q.id, topic.id + '.' + (i + 1))
    assert.equal(q.sharedWith, archived.includes(topic.id) && i < 2 ? topic.id + '.' + (2 - i) : undefined)
    assert(!prompts.has(q.ask), q.id)
    prompts.add(q.ask)
    if (!q.options.length) written++
    if (i >= 2 && q.options.length) {
      const [answer, x, y] = q.options
      assert.equal(q.options.length, 3)
      assert(answer.length < 8 + Math.max(x.length, y.length), q.id)
    }
    tiers[q.tier - 1]++
    const peers = topic.items.filter((v) => v.tier === q.tier)
    assert(peers.some((v) => v.method), '缺少同解法变式 ' + q.id)
    if (q.method) {
      assert(
        peers.some((v) => v !== q && S.formatOf(v) === S.formatOf(q) && v.method === q.method),
        '没有同题型的配对题 ' + q.id,
      )
      matched++
    }
    assert.deepEqual(
      peers.map((v) => v.form),
      [1, 2, 3, 4],
      topic.id,
    )
    assert(peers.filter((v) => S.formatOf(v) === S.formatOf(q)).length >= 2, q.id)
    for (const answer of [...q.answers, ...(S.data.aliases[q.id] || [])]) {
      assert(S.correct(q, answer), q.id + ' ' + answer)
      for (const other of topic.items) {
        if (q !== other && other.id !== q.sharedWith)
          assert(!S.correct(other, answer), [q.id, other.id, answer].join(' '))
      }
    }
    for (const wrong of Object.keys(q.traps)) assert(!S.correct(q, wrong), q.id + ' ' + wrong)
  }
}
assert.deepEqual(tiers, [2492, 2492, 2492])
console.log(
  `三档题库通过 · ${S.items.length} 题，含 ${written} 道填空，${matched} 道有步骤配对，原版 ${published.length} 题的题干和判定一致，新增题答案无交叠`,
)
