// The browser and the WeChat client use the same pure planner. Flutter replays
// the same evidence in mobile/lib/planner.dart, with shared scenario fixtures.
const createPlanner = ({ data, track, unit, topic, topics, parent, day }) => {
  const chapters = {},
    terms = {},
    grades = {},
    groups = {},
    termsOf = {}
  const group = (kind, id, label, scope, ids) => {
    const key = kind + '-' + id
    groups[key] = { key, label, scope, ids }
    return key
  }
  for (const [stage, names] of Object.entries(data.semesters)) {
    names.forEach((label, k) => {
      const id = stage + '.' + (k + 1)
      grades[id] = { id, label, stage, terms: [], topics: [], target: '' }
    })
  }
  for (const c of data.chapters) {
    const u = unit[parent(c.id)],
      stage = parent(u.id),
      id = u.id + '.' + c.term
    const grade = grades[stage + '.' + c.term]
    if (!terms[id]) {
      const section = {
        id,
        unit: u.id,
        grade: grade.id,
        stage,
        label: grade.label,
        book: c.book,
        chapters: [],
        topics: [],
        target: '',
      }
      grade.terms.push(id)
      if (!termsOf[u.id]) termsOf[u.id] = []
      termsOf[u.id].push(id)
      terms[id] = section
    }
    const ids = u.topics.filter((t) => t.chapter === c.id).map((t) => t.id)
    chapters[c.id] = {
      ...c,
      termId: id,
      topics: ids,
      target: group('chapter', c.id, u.name + ' · ' + c.name, stage, ids),
    }
    terms[id].chapters.push(c.id)
    terms[id].topics.push(...ids)
    grade.topics.push(...ids)
  }
  for (const term of Object.values(terms)) {
    const u = unit[term.unit]
    term.target = group('term', term.id, term.label + ' · ' + u.name, term.stage, term.topics)
  }
  for (const grade of Object.values(grades)) {
    // A short placement round samples one real chapter from each subject.
    // The book and grade reports share that answer, never double-count it.
    grade.chapters = grade.terms.map((id) => {
      const ids = terms[id].chapters
      return ids[Math.floor((ids.length - 1) / 2)]
    })
    grade.target = group('grade', grade.id, grade.label + ' · 全科学习', grade.stage, grade.topics)
  }
  const surveys = { ...grades, ...terms }
  for (const id of Object.keys(termsOf)) {
    const stage = parent(id),
      u = unit[id]
    group(
      'unit',
      id,
      track[stage].name + ' · ' + u.name,
      stage,
      u.topics.map((t) => t.id),
    )
  }
  for (const t of topics) {
    const u = unit[parent(t.id)]
    group('topic', t.id, u.name + ' · ' + t.name, parent(u.id), [t.id])
  }
  function locationOf(id) {
    const c = chapters[topic[id].chapter]
    if (!c) return unit[parent(id)].name
    const term = terms[c.termId]
    return term.label + ' · ' + unit[parent(id)].name + ' · ' + c.name
  }
  function setGoal(d, key) {
    if (key && !Object.prototype.hasOwnProperty.call(groups, key)) throw new Error('无效目标')
    d.focus = key
    if (key) d.scope = groups[key].scope
  }
  function setScope(d, scope) {
    if (scope && !Object.prototype.hasOwnProperty.call(track, scope)) throw new Error('无效方向')
    d.scope = scope
    d.focus = ''
  }
  // Keep an explicit destination until the learner selects a new one. The
  // next chapter / book is offered without moving their saved target.
  function follow(key) {
    if (!key || !groups[key]) return
    const [kind, id] = key.split('-')
    const after = (xs) => xs[xs.indexOf(id) + 1]
    if (kind === 'grade')
      return groups['grade-' + after(Object.keys(grades).filter((x) => parent(x) === parent(id)))]
    if (kind === 'term') return groups['term-' + after(termsOf[parent(id)])]
    if (kind === 'chapter')
      return groups['chapter-' + after(termsOf[parent(id)].flatMap((k) => terms[k].chapters))]
    if (kind === 'topic') return groups['topic-' + after(unit[parent(id)].topics.map((t) => t.id))]
  }
  const labels = ['有把握却答错', '答错', '暂时不会', '答对但没把握', '有把握且答对']
  const rank = (e, q) => (e.input === q.options[0] ? (e.sure ? 4 : 3) : !e.input ? 2 : e.sure ? 0 : 1)
  function scan(d, id, input, sure, at = Date.now()) {
    if (
      !Object.prototype.hasOwnProperty.call(chapters, id) ||
      !(input === '' || chapters[id].options.includes(input))
    )
      throw new Error('无效的章节答案')
    d.scans[id] = { input, sure: !!input && !!sure, at }
  }
  function report(d, termId) {
    const ids = surveys[termId].chapters
    const list = ids
      .filter((id) => d.scans[id])
      .map((id) => {
        const c = chapters[id],
          e = d.scans[id],
          i = rank(e, c)
        return { c, e, rank: i, label: labels[i] }
      })
    const next = ids.find((id) => !d.scans[id])
    return { list, full: !next, next: chapters[next], right: list.filter((r) => r.rank > 2).length }
  }

  function plan(d, v, only = '') {
    const focus = only ? groups['topic-' + only] : groups[d.focus]
    const ids = focus
      ? focus.ids
      : topics.filter((t) => !d.scope || parent(parent(t.id)) === d.scope).map((t) => t.id)
    const title = focus ? focus.label : d.scope ? track[d.scope].name : '全部方向'
    const diagnostics = {}
    for (const tr of data.tracks) {
      const rows = d.checks[tr.id]
      if (!rows || rows.length !== tr.units.length) continue
      for (const e of rows) {
        const q = unit[e.id].check
        diagnostics[q.topic] = { rank: rank(e, q), source: '入门摸底', at: 0 }
      }
    }
    for (const id of Object.keys(d.scans)) {
      const e = d.scans[id]
      diagnostics[id] = { rank: rank(e, chapters[id]), source: '章节摸底', at: e.at }
    }
    const done = new Map(),
      lastAt = {}
    for (const e of d.events) {
      const id = parent(e.id)
      lastAt[id] = e.at
      if (day(e.at) === v.today) done.set(e.id, e)
    }
    const states = {}
    function state(id) {
      if (states[id]) return states[id]
      const t = topic[id],
        p = v.progress[id],
        core = p.bands.slice(0, 2),
        rows = p.pass || p.challenge.anchor ? p.bands : core,
        probe = diagnostics[id]
      // A challenge can generate a review but never invalidates the core
      // skills used to unlock another topic.
      const issue =
        core.find((r) => r.wait && !r.problem.ok) ||
        core.find((r) => r.wait) ||
        core.find((r) => r.repair && !r.problem.ok) ||
        core.find((r) => r.repair)
      const due = rows.find((r) => r.ready && r.repair) || rows.find((r) => r.ready),
        touched = core.some((r) => r.anchor)
      let label = '尚未练习',
        priority = 12,
        risk = false,
        clear = false,
        uncertain = true,
        at = lastAt[id] || 0
      if (issue) {
        const e = issue.problem
        const wrong = !e.ok
        const gap = rows[1] === issue && rows[0].level > 0 && wrong
        const confident = wrong && e.sure && !e.hint
        risk = true
        uncertain = false
        label = gap
          ? '基础对，迁移错'
          : confident
            ? '很有把握却答错'
            : wrong
              ? '练习答错'
              : e.hint
                ? '借助提示'
                : '订正待复测'
        if (e.cause && wrong) label += ' · ' + e.cause
        if (issue.corrected) label += ' · 已订正待换题'
        priority = confident ? 0 : wrong ? 1 : 2
      } else if (touched) {
        clear = true
        uncertain = false
        label = p.verified
          ? '两层新题验证'
          : p.stable
            ? '隔日换题巩固'
            : p.pass
              ? '基础和迁移已通过'
              : '已通过一层'
        priority = due ? (due.repair ? 2 : 3) : p.pass ? (p.challenge.anchor ? 20 : 15) : 4
        if (probe && probe.at > at && probe.rank < 4) {
          // A later diagnostic can reopen a prerequisite check. It cannot
          // erase a verified answer or advance the spaced review clock.
          label += ' · 新摸底' + labels[probe.rank]
          risk = probe.rank < 2
          if (risk) {
            clear = false
            priority = Math.min(priority, 5 + probe.rank)
          }
          at = probe.at
        }
      } else if (probe) {
        label = probe.source + ' · ' + labels[probe.rank]
        priority = [5, 6, 7, 8, 14][probe.rank]
        risk = probe.rank <= 1
        clear = probe.rank === 4
        uncertain = !risk && !clear
        at = probe.at
      }
      if (p.challenge.ready && !issue) {
        priority = Math.min(priority, p.challenge.repair ? 2 : 3)
        if (p.challenge.repair) label += ' · 挑战待复测'
      }
      // Self-ratings can request a check, never award mastery or advance a due date.
      const signal = d.anki?.[id]
      if (
        signal?.at &&
        signal.at > at &&
        !issue &&
        day(signal.at) <= v.today &&
        day(signal.at) >= v.today - 30
      ) {
        at = signal.at
        if (signal.status === 'risk') {
          priority = Math.min(priority, 2)
          clear = false
          uncertain = false
          risk = true
          label = 'Anki 首次回想失败 · 先查前置，再换题验证'
        } else if (signal.status === 'slow') {
          priority = Math.min(priority, 4)
          label = 'Anki 回想费力 · 用独立练习确认'
        } else if (signal.status === 'recall' && !p.verified) {
          priority = Math.min(priority, 4)
          label = 'Anki 跨日回想成功 · 待迁移检验'
        }
      }
      return (states[id] = {
        id,
        t,
        rows,
        issue,
        due,
        clear,
        risk,
        uncertain,
        touched,
        priority,
        label,
        at,
      })
    }
    // Recent and confident errors have more weight than unattempted topics.
    // Equal signals use a stable curriculum order, independent of option shuffle.
    const active = d.events.length ? parent(parent(d.events[d.events.length - 1].id)) : ''
    // Interleave new lessons in an all-subject plan without demoting any
    // error, due review or partly completed lesson.
    const wholeGrade = focus && focus.key.startsWith('grade-'),
      positions = {}
    const sorted = ids.map((id, i) => {
      const u = parent(id)
      const place = positions[u] || 0
      positions[u] = place + 1
      return { i, s: state(id), place }
    })
    sorted.sort(
      (a, b) =>
        a.s.priority - b.s.priority ||
        (a.s.due ? a.s.due.due : 0) - (b.s.due ? b.s.due.due : 0) ||
        b.s.at - a.s.at ||
        (a.s.priority === 12
          ? wholeGrade
            ? a.place - b.place
            : Number(parent(b.s.id) === active) - Number(parent(a.s.id) === active)
          : 0) ||
        a.i - b.i,
    )
    const leader = sorted[0].s
    const path = [],
      pool = [],
      added = new Set(),
      upcoming = new Set(),
      inspected = new Set()
    const limit = d.goal + 8
    // An untested dependency gets one check. Descend further only where there
    // is negative evidence. A passed intermediate dependency closes its branch.
    const known = new Map()
    function hasGap(id) {
      if (known.has(id)) return known.get(id)
      const s = state(id)
      const value = s.risk || (!s.clear && (s.t.needs || []).some(hasGap))
      known.set(id, value)
      return value
    }
    function insert(row, type, reason, root, conditional) {
      if (added.has(row.q.id) || done.has(row.q.id) || (row.anchor && !row.ready)) return
      added.add(row.q.id)
      pool.push({ row, type, reason, root, conditional })
    }
    function visit(s, root, parentId, record, visited) {
      if (visited.has(s.id)) return visited.get(s.id)
      const base = !!parentId
      const required = base && !s.clear
      const needs = (s.t.needs || []).slice().sort((a, b) => Number(hasGap(b)) - Number(hasGap(a)))
      let blocked = false,
        conditional = false
      if ((!base && !s.clear && (focus || s.priority < 12 || needs.some(hasGap))) || required) {
        for (const req of needs) {
          const pre = state(req)
          if (base && !s.risk && !hasGap(req)) continue
          if (pre.clear) {
            if (record && !inspected.has(req)) {
              inspected.add(req)
              path.push({ s: pre, parent: s.id, base: true, blocked: false })
            }
            continue
          }
          if (visit(pre, root, s.id, record, visited)) blocked = true
          conditional = true
        }
      }
      if (record && !inspected.has(s.id)) {
        inspected.add(s.id)
        path.push({ s, parent: parentId, base, blocked })
      }
      upcoming.add(s.id)
      if (!blocked && !(s.t.chapter && s.issue && s.issue.wait)) {
        const tried = s.rows.filter((r) => !r.anchor || r.ready)
        const gate = base ? '学习「' + topic[parentId].name + '」前，' : ''
        if (base && s.uncertain) {
          if (tried.length)
            insert(
              tried[0],
              '确认前置',
              gate + '先查「' + s.t.name + '」。证据不足，暂不判为薄弱项。',
              root,
              conditional,
            )
        } else {
          const sortedRows = tried
            .slice()
            .sort((a, b) => Number(b.repair) - Number(a.repair) || Number(b.ready) - Number(a.ready))
          for (const row of sortedRows) {
            const apply = row.tier === 2
            const type = base
              ? '补前置'
              : row.repair
                ? '隔日复测'
                : row.ready
                  ? '到期复习'
                  : row.tier === 3
                    ? '综合挑战'
                    : s.risk && !apply
                      ? '针对练习'
                      : apply
                        ? '迁移检验'
                        : s.priority < 10
                          ? '独立检验'
                          : '学习新知'
            const detail = row.ready
              ? row.name + '层换题复习 · ' + row.type + '。'
              : row.tier === 3
                ? '两层已通过，尝试更复杂的条件。挑战不影响前置进度。'
                : apply
                  ? '换个情境，检验能否独立运用。'
                  : '先做基础题，检验理解。'
            const reason = gate + (s.priority < 10 || base ? s.label + '。' : '') + detail
            insert(row, type, reason, root, conditional || (apply && !s.rows[0].level))
          }
        }
      }
      const waiting = blocked || !!(s.issue && s.issue.wait)
      visited.set(s.id, waiting)
      return waiting
    }
    for (const { s } of sorted) {
      if (pool.length >= limit && path.length) break
      if (s !== leader && s.priority === 20) continue
      visit(s, s.id, '', s === leader, new Map())
    }
    const left = Math.max(0, d.goal - done.size)
    const tasks = pool.slice(0, left)
    const later = pool.slice(left, left + 6)
    const future = []
    const scope = new Set([...ids, ...upcoming])
    for (let n = 1; n <= 7; n++) {
      const rows = v.rows.filter((r) => scope.has(r.t.id) && r.anchor && r.due === v.today + n)
      if (rows.length) future.push({ n, rows })
    }
    const trouble = sorted.map((x) => x.s).filter((s) => s.risk)
    const missing = path.filter((x) => x.base && x.s.risk)
    const untested = path.filter((x) => x.base && x.s.uncertain)
    const nextGroup = follow(focus ? focus.key : '')
    const message =
      left === 0
        ? '今日目标已完成，明天会按最新记录重新安排。'
        : !tasks.length
          ? future.length
            ? '当前范围暂时没有可练的题，按下方复习日期再来。'
            : '当前范围暂无待办，可以继续下一章。'
          : missing.length
            ? '先补有答错或借助提示记录的前置知识，再回到目标。'
            : untested.length
              ? '先用一道基础题确认前置知识，答对即可继续。'
              : '先处理错题和到期复习，再练新知识。'
    return {
      title,
      leader,
      path,
      tasks,
      later,
      done: [...done.keys()].map((id) => v.by[id]),
      future,
      trouble,
      pool,
      missing,
      untested,
      nextGroup,
      message,
      passed: ids.filter((id) => v.progress[id].pass).length,
      total: ids.length,
      outside: v.due.filter((r) => !scope.has(r.t.id)).length,
    }
  }
  return {
    grades,
    terms,
    termsOf,
    chapters,
    groups,
    surveys,
    locationOf,
    scan,
    report,
    setGoal,
    setScope,
    plan,
    follow,
  }
}
if (typeof module !== 'undefined') module.exports = createPlanner
