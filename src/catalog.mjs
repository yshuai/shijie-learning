import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { workshops } from './workshops.mjs'
import { school, extensions } from './school.mjs'
import { extraAnswers } from './units.mjs'
import { checkKeys, methods, variants } from './variants.mjs'
const descriptions = [
  ['logic', '逻辑学', '从命题到因果', '拆前提、找反例，判断一条推理到底能走多远。'],
  ['philosophy', '哲学', '从先秦到当代', '从一个问题出发，比较观点，再为自己的答案辩护。'],
  ['junior', '初中复习', '七至九年级', '串联十门学科中的关键概念，用具体问题找回基础。'],
  ['senior', '高中复习', '高一至高三', '理解模型、史料和论证，练习把方法用到新情境。'],
]
const read = (id) => readFileSync(new URL('../curriculum/' + id + '.txt', import.meta.url), 'utf8')
const ids = new Set(),
  asks = new Set()
function key(id) {
  assert.match(id, /^[a-z][a-z0-9.-]+$/)
  assert(!ids.has(id), '重用编号 ' + id)
  ids.add(id)
  return id
}
function parse([id, name, tag, intro]) {
  assert(!/\{\{[A-Za-z_]{3,}/.test(read(id)), '课程内容包含未替换的占位符')
  const units = []
  let unit, topic
  for (const raw of read(id).split(/\r?\n/)) {
    if (!raw.trim()) continue
    const fields = raw
      .trim()
      .split('|')
      .map((i) => i.trim())
    assert(fields.every(Boolean), raw)
    const [first, title, detail, example, hint] = fields
    if (first.startsWith('# ')) {
      assert.equal(fields.length, 3, raw)
      unit = { id: key(id + '.' + first.slice(2)), name: title, goal: detail, topics: [] }
      units.push(unit)
      topic = null
    } else if (first.startsWith('@ ')) {
      assert.equal(fields.length, 5, raw)
      topic = {
        id: key(unit.id + '.' + first.slice(2)),
        name: title,
        lesson: detail,
        example,
        hint,
        items: [],
      }
      unit.topics.push(topic)
    } else {
      const fill = title.startsWith('=')
      assert.equal(fields.length, fill ? 3 : 5, raw)
      assert(!asks.has(first), raw)
      asks.add(first)
      const answers = fill ? title.slice(1).split(';') : [title]
      const distractors = fill ? [] : fields.slice(2, 4).map((t) => t.split('~'))
      const options = fill ? [] : [title, ...distractors.map((d) => d[0])]
      assert.equal(new Set(options).size, options.length, raw)
      assert(answers.every(Boolean) && distractors.every((d) => d.length === 2 && d[1].length > 6), raw)
      const traps = Object.fromEntries(distractors.filter((d) => d[1]))
      topic.items.push({
        id: key(topic.id + '.' + (topic.items.length + 1)),
        ask: first,
        answers,
        options,
        why: fields.at(-1),
        traps,
      })
    }
  }
  for (const u of units) {
    assert(u.topics.length >= 3, u.name)
    for (const t of u.topics) assert.equal(t.items.length, 2, t.name)
  }
  return { id: key(id), name, tag, intro, units }
}
export const catalog = { version: 1, tracks: descriptions.map(parse), ...workshops(read) }
Object.assign(catalog, school(catalog.tracks, read, key, asks, process.argv.includes('--partial')))
const diagnostic = read('diagnostic').trim().split(/\r?\n/).filter(Boolean)
const allUnits = catalog.tracks.flatMap((tr) => tr.units)
const topicById = new Map(allUnits.flatMap((u) => u.topics.map((t) => [t.id, t])))
for (const t of topicById.values()) t.related = []
for (const raw of read('connections').split(/\r?\n/)) {
  if (!raw.trim() || raw.startsWith('#')) continue
  const [a, b, ask, ...extra] = raw.split('|')
  assert(a !== b && topicById.has(a) && topicById.has(b) && ask && ask.trim() && !extra.length, raw)
  for (const [from, id] of [
    [a, b],
    [b, a],
  ]) {
    const t = topicById.get(from)
    assert(!t.related.some((x) => x.id === id), raw)
    t.related.push({ id, ask })
  }
}
extensions(allUnits, topicById)
for (const t of topicById.values()) assert(t.related.length, '缺少延伸练习 ' + t.id)
const exerciseById = new Map(
  allUnits.flatMap((u) => u.topics.flatMap((t) => t.items.map((q) => [q.id, q]))),
)
for (const raw of read('missteps').trim().split(/\r?\n/)) {
  if (!raw.trim() || raw.startsWith('#')) continue
  const [id, inputs, description, ...extra] = raw.split('|')
  const question = exerciseById.get(id)
  assert(question && description && description.length >= 10 && !extra.length, raw)
  for (const input of inputs.split(';')) {
    assert(input && !question.answers.includes(input) && !Object.hasOwn(question.traps, input), raw)
    assert(!question.options.length || question.options.includes(input), raw)
    question.traps[input] = description
  }
}
assert.equal(diagnostic.length, allUnits.length)
for (const [n, raw] of diagnostic.entries()) {
  assert(!/\{\{[A-Za-z_]{3,}/.test(raw), '摸底题包含未替换的占位符')
  const [topic, ask, answer, a, b, why] = raw.split('|')
  const u = allUnits[n]
  assert.equal(raw.split('|').length, 6)
  assert(
    u.topics.some((t) => t.id === topic),
    topic,
  )
  assert(!asks.has(ask) && why && [answer, a, b].every(Boolean))
  assert.equal(new Set([answer, a, b]).size, 3)
  asks.add(ask)
  u.check = { topic, ask, options: [answer, a, b], why }
}
export const variantTopics = variants(catalog.tracks, read, key, asks, process.argv.includes('--partial'))
methods(topicById, read('methods'), process.argv.includes('--partial'))
catalog.aliases = extraAnswers([...topicById.values()].flatMap((t) => t.items))
checkKeys(topicById.values(), catalog.aliases, process.argv.includes('--partial'))
export const totals = catalog.tracks.map((track) => {
  const topics = track.units.flatMap((u) => u.topics)
  return {
    name: track.name,
    units: track.units.length,
    topics: topics.length,
    items: topics.flatMap((t) => t.items).length,
  }
})
