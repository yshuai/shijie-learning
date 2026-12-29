import assert from 'node:assert/strict'
import normalizeAnswer from '../miniprogram/answers.js'
import { reviewQuantity } from './units.mjs'

// Stable question ids remain in publication order. The first two entries
// are the original independent exercises in learner archives from 1.0/1.1.
const tiers = [1, 2, 1, 1, 2, 2, 3, 3, 3, 1, 2, 3]

// Keep all 12 answer sets disjoint, including accepted units and spellings.
// Three pairs already shared a result before 1.2. Keep their old answer
// keys for saved attempts and break ties in favour of other practice forms.
const archivedPairs = new Set(['junior.physics.speed', 'senior.english.whose', 'senior.geography.sun'])
const punctuation = new Map([
  ['?', '问号'], ['!', '叹号'], ['感叹号', '叹号'], ['。', '句号'],
  [',', '逗号'], ['、', '顿号'], [':', '冒号'], [';', '分号'],
])
export function checkKeys(topics, aliases, partial = false) {
  const overlaps = []
  for (const t of topics) {
    const seen = new Map()
    for (const q of t.items) {
      if (partial && !q.tier) continue
      for (const a of [...q.answers, ...(aliases[q.id] || [])]) {
        // Be conservative about spacing and compatibility forms even for
        // multiple-choice questions, which normally require exact matches.
        const quantity = reviewQuantity(a)
        const text = normalizeAnswer(a.normalize('NFKC'))
          .replace(/^(《[^》]+》)杂志$/, '$1')
          .replace(/([东南西北])方$/, '$1')
        const key = quantity == null ? punctuation.get(text) || text : '#' + quantity
        const other = seen.get(key)
        if (other && other !== q) {
          if (archivedPairs.has(t.id) && other.id === t.id + '.1' && q.id === t.id + '.2' && q.tier !== other.tier) {
            other.sharedWith = q.id
            q.sharedWith = other.id
            continue
          }
          overlaps.push([other.id, q.id, a].join(' '))
          break
        }
        seen.set(key, q)
      }
    }
  }
  if (partial && overlaps.length) console.warn('待区分的答案\n' + overlaps.join('\n'))
  if (!partial) assert.equal(overlaps.length, 0, '同一知识点的变式答案重复\n' + overlaps.join('\n'))
}

// Each problem needs a same-tier, same-format partner. An editor can
// pair all four forms or split the tier into two more specific tasks.
// Form numbers refer to the visible 1..4 within a tier, not the stored id.
// Method names are shown only AFTER submission so they cannot give away
// the operation to use on a delayed assessment.
export function methods(topics, source, partial = false) {
  let prefix = ''
  for (const line of source.split(/\r?\n/)) {
    const row = line.trim()
    if (!row || row.startsWith('//')) continue
    if (row.startsWith('# ')) {
      prefix = row.slice(2)
      continue
    }
    const [target, name, second, extra] = row.split('|')
    const [slug, tier, forms, rest] = target.split(' ')
    const t = topics.get(prefix + '.' + slug)
    assert(t && extra === undefined && rest === undefined && !row.endsWith('|'), row)
    assert(/^[123]$/.test(tier) && /^(?=.{2,4}$)1?2?3?4?$/.test(forms), row)
    const group = t.items.filter((q) => q.tier === Number(tier))
    function mark(items, label) {
      assert(label && label.trim() === label && label.length >= 3 && label.length <= 36, row)
      assert(items.length >= 2, row)
      for (const q of items) {
        assert(!q.method, row)
        assert(items.some((r) => r !== q && !!q.options.length === !!r.options.length), row)
        q.method = label
      }
    }
    mark(group.filter((q) => forms.includes(q.form)), name)
    if (second) {
      assert(name !== second && forms.length === 2, row)
      mark(group.filter((q) => !forms.includes(q.form)), second)
    }
  }
  if (partial) return
  for (const topic of topics.values()) {
    for (const q of topic.items) assert(q.method, '未配对的复测题 ' + q.id)
  }
}

export function variants(tracks, read, key, asks, partial = false) {
  const prompts = new Set([...asks].map(clean))
  function clean(s) {
    return s.normalize('NFKC').replace(/\s+|[。？?！!]+$/g, '').toLowerCase()
  }
  const groups = new Map()
  for (const tr of tracks) {
    for (const u of tr.units) {
      const id = ['logic', 'philosophy'].includes(tr.id) ? tr.id : u.id
      if (!groups.has(id)) groups.set(id, new Map())
      for (const t of u.topics) groups.get(id).set(t.id, t)
    }
  }
  let count = 0
  for (const [group, remaining] of groups) {
    let text
    try {
      text = read('variants/' + group)
    } catch (error) {
      if (partial && error.code === 'ENOENT') continue
      throw error
    }
    let topic
    const finish = () => {
      if (!topic) return
      assert(topic.items.length === tiers.length || (partial && topic.items.length === 9), '请检查题组 ' + topic.id)
      const n = [0, 0, 0]
      topic.items.forEach((q, i) => {
        q.tier = tiers[i]
        q.form = ++n[q.tier - 1]
      })
      // Every first mistake has an unseen partner with the same answer
      // format within its own skill and level, even in mixed-format sets.
      if (topic.items.length === tiers.length) {
        for (const tier of [1, 2, 3]) {
          const written = topic.items.filter((q) => q.tier === tier && !q.options.length).length
          assert(written % 2 === 0, '请补足同题型复测 ' + topic.id + ' 第 ' + tier + ' 层')
        }
      }
      count++
    }
    for (const [i, line] of text.split(/\r?\n/).entries()) {
      const raw = line.trim()
      if (!raw || raw.startsWith('//')) continue
      const context = group + ' line ' + (i + 1) + ' ' + raw
      const check = (v) => assert(v, context)
      if (raw.startsWith('@ ')) {
        finish()
        const id = group + '.' + raw.slice(2)
        topic = remaining.get(id)
        check(topic && topic.items.length === 2)
        remaining.delete(id)
        continue
      }
      const fields = raw.split('|').map((s) => s.trim())
      const [ask, answer] = fields
      const why = fields.at(-1)
      const fill = answer?.startsWith('=')
      check(topic && topic.items.length < tiers.length && fields.length === (fill ? 4 : 5))
      check(fields.every(Boolean) && !/\{\{[A-Za-z_]{3,}/.test(raw))
      check(ask.length >= 4 && !prompts.has(clean(ask)))
      prompts.add(clean(ask))
      asks.add(ask)
      const answers = fill ? answer.slice(1).split(';') : [answer]
      const options = fill ? [] : [answer]
      const traps = {}
      for (const field of fields.slice(2, -1)) {
        const [mistakes, advice = why, extra] = field.split('~')
        check(mistakes && advice.length >= 4 && extra === undefined)
        for (const mistake of fill ? mistakes.split(';') : [mistakes]) {
          check(mistake && mistake.trim() === mistake && !answers.includes(mistake))
          check(!Object.hasOwn(traps, mistake) && mistake !== '__proto__')
          traps[mistake] = advice
          if (!fill) options.push(mistake)
        }
      }
      check(why.length >= 10 && answers.every((s) => s && s.trim() === s))
      check([...answers, ...options, ...Object.keys(traps)].every((s) => s.length <= 160))
      check(new Set(answers).size === answers.length)
      if (!fill) check(answer.length < 8 + Math.max(options[1].length, options[2].length))
      const id = key(topic.id + '.' + (topic.items.length + 1))
      topic.items.push({ id, ask, answers, options, why, traps })
    }
    finish()
    if (!partial) assert.equal(remaining.size, 0, '缺少题组 ' + [...remaining.keys()].join(', '))
  }
  return count
}
