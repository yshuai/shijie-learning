import assert from 'node:assert/strict'

export const semesters = {
  junior: [
    '七年级上学期',
    '七年级下学期',
    '八年级上学期',
    '八年级下学期',
    '九年级上学期',
    '九年级下学期',
  ],
  senior: ['高一上学期', '高一下学期', '高二上学期', '高二下学期', '高三上学期', '高三下学期'],
}

// A school book interleaves the 1.0 lessons (by permanent id) with new ones.
// Never infer prerequisites from order. Only an explicit edge allows the
// planner to introduce an earlier lesson, even across subjects and stages.
export function school(tracks, read, key, asks, partial = false) {
  const chapters = [],
    topics = new Map(),
    units = tracks.filter((t) => semesters[t.id]).flatMap((t) => t.units)
  const root = (id) => id.split('.')[0]
  const counts = {}
  for (const u of units) {
    let text
    try {
      text = read('school/' + u.id)
    } catch (error) {
      if (partial && error.code === 'ENOENT') continue
      throw error
    }
    const old = new Map(u.topics.map((t) => [t.id, t]))
    const local = (id) => (id.includes('.') ? id : u.id + '.' + id)
    u.topics = []
    let chapter,
      lesson,
      n = 0,
      book = ''
    const checkLesson = () => {
      if (lesson) assert.equal(lesson.items.length, 2, lesson.id)
    }
    const checkChapter = () => {
      if (!chapter) return
      checkLesson()
      const target = u.topics.filter((t) => t.chapter === chapter.id)
      assert(target.length && target.some((t) => t.id === chapter.id), '检查章节锚点 ' + chapter.id)
    }
    const input = text.trim().split(/\r?\n/)
    for (const [line, body] of input.entries()) {
      const raw = body.trim()
      if (!raw || raw.startsWith('//')) continue
      const parts = raw.split('|').map((e) => e.trim())
      const [first, b, c, d, e, f, g] = parts
      const context = u.id + ' line ' + (line + 1) + ' ' + raw
      const expect = (v) => assert(v, context)
      const useAsk = (ask) => {
        expect(!asks.has(ask))
        asks.add(ask)
      }
      expect(parts.every(Boolean) && !/\{\{[A-Z_]{3,}/.test(raw))
      if (first.startsWith('! ')) {
        checkChapter()
        chapter = lesson = null
        const value = +first.slice(2)
        expect(parts.length === 2 && value > n && value <= 6 && Number.isInteger(value))
        book = b
        n = value
      } else if (first.startsWith('# ')) {
        checkChapter()
        expect(parts.length === 7 && n && new Set([d, e, f]).size === 3 && g.length >= 7)
        useAsk(c)
        chapter = {
          id: local(b),
          term: n,
          book,
          name: first.slice(2),
          ask: c,
          options: [d, e, f],
          why: g,
        }
        chapters.push(chapter)
        lesson = null
      } else if (first.startsWith('@ ')) {
        checkLesson()
        expect(chapter)
        const id = local(first.slice(2)),
          needs = b === '-' ? [] : b.split(',').map(local)
        expect(!topics.has(id) && needs.length === new Set(needs).size && needs.length <= 3)
        if (parts.length === 2) {
          expect(old.has(id))
          lesson = old.get(id)
          old.delete(id)
        } else {
          expect(parts.length === 6 && c.length >= 2 && d.length >= 8 && e.length >= 4 && f.length >= 4)
          lesson = { id: key(id), name: c, lesson: d, example: e, hint: f, items: [] }
        }
        Object.assign(lesson, { chapter: chapter.id, needs })
        u.topics.push(lesson)
        topics.set(id, lesson)
      } else {
        const fill = b?.startsWith('=')
        expect(lesson && lesson.items.length < 2 && parts.length === (fill ? 4 : 5))
        useAsk(first)
        const answers = fill ? b.slice(1).split(';') : [b]
        const traps = {}
        const options = fill ? [] : [b]
        for (const field of parts.slice(2, -1)) {
          const [mistake, advice, extra] = field.split('~')
          expect(mistake && advice?.length >= 5 && !extra)
          for (const label of fill ? mistake.split(';') : [mistake]) {
            expect(label && !answers.includes(label) && !Object.hasOwn(traps, label))
            traps[label] = advice
            if (!fill) options.push(label)
          }
        }
        const why = parts.at(-1)
        expect(answers.every(Boolean) && new Set(answers).size === answers.length && why.length >= 10)
        lesson.items.push({
          id: key(lesson.id + '.' + (lesson.items.length + 1)),
          ask: first,
          answers,
          options,
          why,
          traps,
        })
      }
    }
    checkChapter()
    assert.equal(old.size, 0, '未安置旧课 ' + [...old.keys()].join(' '))
    counts[u.id] = u.topics.length
    const start = { 'junior.physics': 3, 'junior.chemistry': 5 }[u.id] || 1
    const end = ['junior.biology', 'junior.geography'].includes(u.id) ? 4 : 6
    for (let term = start; term <= end; term++) {
      const list = chapters.filter((ch) => ch.id.startsWith(u.id + '.') && ch.term === term)
      assert(list.length >= 2, '请核对学期与章节数量 ' + u.id + ' ' + term)
    }
  }
  assert.equal(new Set(chapters.map((c) => c.id)).size, chapters.length)
  const seen = new Set(),
    path = []
  function visit(t) {
    if (seen.has(t.id)) return
    assert(!path.includes(t.id), '循环依赖 ' + [...path, t.id].join(' → '))
    path.push(t.id)
    for (const id of t.needs) {
      const before = topics.get(id)
      if (partial && !before && !counts[id.split('.').slice(0, 2).join('.')]) continue
      assert(before, '前置知识不存在 ' + t.id + ' → ' + id)
      const order = (topic) =>
        chapters.find((x) => x.id === topic.chapter).term + (root(topic.id) === 'senior' ? 6 : 0)
      assert(order(before) <= order(t), '前置知识晚于本课 ' + t.id + ' → ' + id)
      visit(before)
    }
    path.pop()
    seen.add(t.id)
  }
  for (const t of topics.values()) visit(t)
  if (partial)
    console.log(
      '已校验',
      Object.keys(counts).length,
      '科',
      topics.size,
      '知识点',
      chapters.length,
      '章节',
    )
  return { chapters, semesters }
}
export function extensions(units, byId) {
  // Preserve authored transfer prompts first. New lessons also point back
  // to their nearest foundation or to a worked application.
  const pair = (a, b) => {
    if (!a || !b || a.id === b.id || a.related.some((r) => r.id === b.id)) return
    const ask = b.needs?.includes(a.id)
      ? '解决「' + b.name + '」的问题时，哪一步用到了「' + a.name + '」？试着在例题中指出来。'
      : '比较「' + a.name + '」和「' + b.name + '」的例题。判断时分别要抓住什么条件？'
    a.related.push({ id: b.id, ask })
    b.related.push({ id: a.id, ask })
  }
  for (const u of units)
    for (const t of u.topics) {
      if (!t.needs || t.related.length) continue
      const next = u.topics.find((x) => x.needs?.includes(t.id))
      if (t.needs.length) pair(byId.get(t.needs[0]), t)
      else if (next) pair(t, next)
      else
        pair(t, u.topics.find((x) => x !== t && x.chapter === t.chapter) || u.topics.find((x) => x !== t))
    }
}
