// Shared by the standalone site and the WeChat client. Keep data portable:
// the Flutter client replays the same small event format in lib/academy.dart.
const Study = (() => {
  const data = typeof Syllabus !== 'undefined' ? Syllabus : require('./catalog')
  const tracks = data.tracks,
    units = [],
    topics = [],
    items = []
  const map = (list) => Object.fromEntries(list.map((x) => [x.id, x]))
  for (const tr of tracks)
    for (const u of tr.units) {
      units.push(u)
      for (const t of u.topics) {
        topics.push(t)
        items.push(...t.items)
      }
    }
  const track = map(tracks),
    unit = map(units),
    topic = map(topics),
    item = map(items),
    prompt = map(data.prompts),
    proof = map(data.proofs)
  const parent = (id) => id.split('.').slice(0, -1).join('.')
  const day = (at) => {
    const d = new Date(at)
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
  }
  const untilTomorrow = (at = Date.now()) => {
    const d = new Date(at)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - at + 250
  }
  const periods = [1, 3, 7, 14, 30, 60]
  const causes = ['概念混淆', '漏看条件', '推理断步', '计算或拼写', '拿不准，猜的']
  const key = 'shijie.study.v1'
  const planner = (typeof createPlanner !== 'undefined' ? createPlanner : require('./planner'))({
    data,
    track,
    unit,
    topic,
    topics,
    parent,
    day,
  })
  const blank = () => ({
    format: key,
    events: [],
    marks: [],
    proofs: [],
    notes: {},
    writing: {},
    hints: {},
    checks: {},
    scans: {},
    focus: '',
    current: '',
    scope: '',
    goal: 5,
  })
  function summary(d) {
    const probes = Object.keys(d.checks).reduce((n, id) => n + d.checks[id].length, 0)
    return (
      d.events.length +
      ' 条作答、' +
      (probes + Object.keys(d.scans).length) +
      ' 道摸底、' +
      d.proofs.length +
      ' 组推理、' +
      d.marks.length +
      ' 个收藏、' +
      Object.keys(d.notes).length +
      ' 篇笔记、' +
      Object.keys(d.writing).length +
      ' 篇短论'
    )
  }
  const normalize = typeof normalizeAnswer !== 'undefined' ? normalizeAnswer : require('./answers')
  const accepted = new WeakMap()
  const correct = (q, value) => {
    if (q.options.length) return q.answers.includes(value)
    const words = q.id.includes('.english.')
    if (!accepted.has(q)) {
      const forms = q.answers.concat(data.aliases[q.id] || [])
      accepted.set(q, new Set(forms.map((a) => normalize(a, words))))
    }
    return accepted.get(q).has(normalize(value, words))
  }
  const shuffle = (list) => {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const temp = a[i]
      a[i] = a[j]
      a[j] = temp
    }
    return a
  }
  function signals(text) {
    return data.rubric.map((r) => {
      const match = r.markers.find((m) => {
        let pos = text.indexOf(m)
        while (pos >= 0) {
          const tail = text.slice(pos + m.length).split(/[。！？；\n.!?;]/)[0]
          if (tail.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '').length >= 3) return true
          pos = text.indexOf(m, pos + m.length)
        }
        return false
      })
      return { ...r, match: match || '' }
    })
  }
  function validate(source) {
    const has = (m, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(m, id)
    const check = (value) => {
      if (!value) throw new Error('文件格式、题目编号或内容不符合拾阶学习档案 v1。')
    }
    const str = (s, n) => typeof s === 'string' && s.length <= n
    const whole = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max
    const d = blank()
    check(source && source.format === key && [3, 5, 10, 15, 20].includes(source.goal))
    check(source.scope === '' || has(track, source.scope))
    check(source.current === '' || has(topic, source.current))
    d.goal = source.goal
    d.scope = source.scope
    d.current = source.current
    const focus = source.focus === undefined ? '' : source.focus
    check(focus === '' || (has(planner.groups, focus) && planner.groups[focus].scope === d.scope))
    d.focus = focus
    const scans = source.scans === undefined ? {} : source.scans
    check(scans && typeof scans === 'object' && !Array.isArray(scans))
    for (const [id, e] of Object.entries(scans)) {
      check(
        has(planner.chapters, id) &&
          e &&
          whole(e.at, 4102444800000) &&
          typeof e.sure === 'boolean' &&
          (e.input === '' ? !e.sure : planner.chapters[id].options.includes(e.input)),
      )
      d.scans[id] = { input: e.input, sure: e.sure, at: e.at }
    }
    const list = (arr, dictionary) => {
      check(
        Array.isArray(arr) &&
          arr.length <= Object.keys(dictionary).length &&
          arr.every((id) => has(dictionary, id)),
      )
      return [...new Set(arr)]
    }
    d.marks = list(source.marks, topic)
    d.proofs = list(source.proofs, proof)
    const checks = source.checks === undefined ? {} : source.checks
    check(checks && typeof checks === 'object' && !Array.isArray(checks))
    for (const id of Object.keys(checks)) {
      check(has(track, id) && Array.isArray(checks[id]) && checks[id].length <= track[id].units.length)
      d.checks[id] = checks[id].map((e, i) => {
        const u = track[id].units[i]
        check(
          e &&
            u.id === e.id &&
            (e.input === '' || u.check.options.includes(e.input)) &&
            typeof e.sure === 'boolean' &&
            (!e.sure || e.input !== ''),
        )
        return { id: e.id, input: e.input, sure: e.sure }
      })
    }
    check(Array.isArray(source.events) && source.events.length <= Math.max(6000, items.length * 7))
    for (const e of source.events) {
      check(
        e &&
          has(item, e.id) &&
          whole(e.at, 4102444800000) &&
          str(e.input, 160) &&
          e.input.trim() &&
          typeof e.hint === 'boolean' &&
          typeof e.sure === 'boolean' &&
          (e.cause === '' || causes.includes(e.cause)),
      )
      const q = item[e.id]
      check(!q.options.length || q.options.includes(e.input))
      check(e.drill === undefined || typeof e.drill === 'boolean')
      const saved = { id: e.id, at: e.at, input: e.input, hint: e.hint, sure: e.sure, cause: e.cause }
      if (e.drill) saved.drill = true
      if (e.carry !== undefined) {
        check(
          (e.hint || !correct(q, e.input)) &&
            Array.isArray(e.carry) &&
            e.carry.length <= 2 &&
            e.carry.every((x) => whole(x, 4) && x > 0),
        )
        saved.carry = e.carry.slice()
      }
      d.events.push(saved)
    }
    for (const field of ['notes', 'writing', 'hints']) {
      const dict = source[field]
      check(dict && typeof dict === 'object' && !Array.isArray(dict))
      for (const id of Object.keys(dict)) {
        const v = dict[id]
        if (field === 'notes') {
          check(has(topic, id) && str(v, 800))
          d.notes[id] = v
        } else if (field === 'hints') {
          check(has(item, id) && whole(v, 50000))
          d.hints[id] = v
        } else {
          check(has(prompt, id) && v && str(v.text, 2500))
          d.writing[id] = { text: v.text, ticks: list(v.ticks, map(data.rubric)) }
        }
      }
    }
    return d
  }
  function diagnostic(d, id) {
    const tr = track[id],
      log = d.checks[id] || []
    const list = log
      .map((e) => {
        const u = unit[e.id],
          q = u.check,
          t = topic[q.topic]
        const ok = e.input === q.options[0]
        const rank = ok ? (e.sure ? 4 : 3) : e.input === '' ? 2 : e.sure ? 0 : 1
        return {
          u,
          q,
          t,
          e,
          ok,
          rank,
          label: ['有把握却答错', '答错', '暂时不会', '答对但没把握', '有把握且答对'][rank],
        }
      })
      .sort((a, b) => a.rank - b.rank)
    return {
      list,
      at: log.length,
      full: tr.units.length === log.length,
      next: tr.units[log.length],
      right: list.filter((r) => r.ok).length,
      skip: list.filter((r) => !r.e.input).length,
      blind: list.filter((r) => r.rank === 0).length,
    }
  }
  function probe(d, id, input, sure) {
    const u = diagnostic(d, id).next
    if (!u || !(input === '' || u.check.options.includes(input))) throw new Error('无效的摸底答案')
    if (!d.checks[id]) d.checks[id] = []
    d.checks[id].push({ id: u.id, input, sure: !!input && !!sure })
  }
  const rotation = (typeof createRotation !== 'undefined' ? createRotation : require('./rotation'))({
    tracks,
    periods,
    correct,
    day,
  })
  function view(d, now = Date.now()) {
    const today = day(now)
    const { rows, by, events } = rotation.replay(d, today)
    const seen = new Set(),
      good = new Set()
    let totalWrong = 0,
      confidentWrong = 0,
      independent = 0
    for (const e of events) {
      if (!e.ok) {
        totalWrong++
        if (e.sure) confidentWrong++
      }
      if (e.own) independent++
      if (e.when === today) {
        seen.add(e.id)
        if (e.own) good.add(e.id)
      }
    }
    const progress = {}
    for (const [i, t] of topics.entries()) {
      const bands = rows.slice(i * 3, i * 3 + 3)
      const core = bands.slice(0, 2)
      const score = core.filter((r) => r.level > 0).length
      const touched = bands.reduce((n, r) => n + r.used, 0)
      const pass = score === 2
      const stable = core.every((r) => r.level >= 2)
      const verified = core.every((r) => r.proof)
      const challenge = bands[2]
      const next =
        bands.find((r) => r.repair && r.ready) ||
        bands.find((r) => r.ready) ||
        core.find((r) => !r.anchor) ||
        core.find((r) => r.repair) ||
        (pass && !challenge.anchor ? challenge : null) ||
        bands.filter((r) => r.anchor).sort((a, b) => a.due - b.due)[0]
      progress[t.id] = { score, touched, pass, stable, verified, challenge, next, bands }
    }
    const stats = {}
    for (const u of units) {
      const pass = u.topics.filter((t) => progress[t.id].pass).length,
        target = Math.ceil(u.topics.length * 0.8)
      const visited = u.topics.some((t) => progress[t.id].touched)
      stats[u.id] = { pass, target, visited, done: pass >= target }
    }
    const due = rows
      .filter((r) => r.ready)
      .sort((a, b) => Number(b.repair) - Number(a.repair) || a.due - b.due)
    const repairs = rows
      .filter((r) => r.repair)
      .sort((a, b) => Number(b.problem.sure) - Number(a.problem.sure) || b.problem.at - a.problem.at)
    let planned
    return {
      today,
      by,
      rows,
      events,
      progress,
      verified: topics.filter((t) => progress[t.id].verified).length,
      challenge: topics.filter((t) => progress[t.id].challenge.level > 0).length,
      stats,
      due,
      repairs,
      get plan() {
        if (!planned) planned = planner.plan(d, this)
        return planned
      },
      get next() {
        const p = this.plan
        return p.pool.length ? p.pool[0].row : progress[p.leader.id].next
      },
      seen: seen.size,
      good: good.size,
      independent,
      totalWrong,
      confidentWrong,
      pass: topics.filter((t) => progress[t.id].pass).length,
      stable: topics.filter((t) => progress[t.id].stable).length,
      completed: units.filter((u) => stats[u.id].done).length,
    }
  }
  function submit(d, id, input, hint, sure, at = Date.now(), drill = false) {
    const q = item[id]
    if (
      !q ||
      typeof input !== 'string' ||
      !input.trim() ||
      input.length > 160 ||
      (q.options.length && !q.options.includes(input))
    )
      throw new Error('请先填写答案')
    const e = {
      id,
      input: input.trim(),
      at,
      hint: !!hint || rotation.hinted(d, id, day(at)),
      sure: !!sure,
      cause: '',
    }
    if (drill) e.drill = true
    d.current = parent(id)
    d.events.push(e)
    delete d.hints[id]
    const n = d.events.length
    if (n > 6000 && (n % 500 === 1 || n > items.length * 7)) d.events = rotation.compact(d, day(at))
    return rotation.latest(d, id, day(at))
  }
  // A read-only, day-by-day projection. Keep hypothetical evidence out of the
  // notebook, including on long histories where submit() would compact records.
  // Use local calendar boundaries, also on 23- and 25-hour days.
  function outlook(d, at = Date.now()) {
    const base = new Date(at)
    const date = (n, hour) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n, hour)
    const shadow = { ...d, events: d.events.slice(), hints: { ...d.hints } }
    const days = []
    for (let n = 0; n <= 7; n++) {
      const dateAt = date(n, 12).getTime()
      const v = view(shadow, dateAt)
      const tasks = v.plan.tasks
      if (n) {
        const list = tasks.map(({ row, type }) => ({
          id: row.q.id,
          type,
          review: row.ready,
        }))
        days.push({ n, at: dateAt, list, reviews: list.filter((x) => x.review).length })
      }
      if (n < 7) {
        const end = date(n + 1, 0).getTime()
        tasks.forEach(({ row }, i) => {
          const q = row.q
          shadow.events.push({
            id: q.id,
            at: end - tasks.length + i,
            input: q.answers[0],
            hint: rotation.hinted(shadow, q.id, v.today),
            sure: true,
            cause: '',
          })
          delete shadow.hints[q.id]
        })
      }
    }
    return days
  }
  // Both snapshots are read from the historical events. Subsequent retries
  // can change the schedule, never the answer shown in a comparison.
  function comparison(v, event) {
    const r = v.by[event.id]
    const status = event.adjacent
      ? event.ok
        ? '同层新题答对'
        : '同层新题答错'
      : event.correctedBefore
        ? event.ok
          ? '订正后答对'
          : '订正后仍出错'
        : event.ok
          ? '换题答对'
          : '换题出错'
    const steps = [v.events[event.baseline], event].map((e, i) => {
      const q = item[e.id]
      const date = new Date(e.at)
      const label = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('/')
      return {
        id: e.id,
        title: label + ' · ' + (i ? '复测' : '原题') + ' · ' + rotation.kind(q),
        ask: q.ask,
        input: e.input,
        answer: q.answers[0],
        why: q.why,
        cause: e.cause,
      }
    })
    return {
      index: event.i,
      status,
      topic: r.t.id,
      name: r.t.name,
      ok: event.ok,
      steps,
      contrast: contrast(event),
    }
  }
  // The graph measures activity. Accuracy uses lifetime first encounters
  // only. Delayed tests are a separate subset with their own denominator.
  function week(d, v = view(d)) {
    const first = [],
      units = new Map(),
      foundations = new Set()
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date((v.today - 6 + i) * 86400000)
      return { label: date.getUTCMonth() + 1 + '/' + date.getUTCDate(), count: 0 }
    })
    const tests = { n: 0, hits: 0 },
      afterMiss = { n: 0, hits: 0 },
      adjacent = { n: 0, hits: 0 },
      afterCorrection = { n: 0, hits: 0 },
      rotated = { n: 0, hits: 0 },
      recent = []
    let echoes = 0,
      hits = 0,
      misses = 0,
      assisted = 0,
      sure = 0,
      blind = 0
    for (const event of v.events) {
      const i = event.when - v.today + 6
      if (i < 0 || i > 6) continue
      days[i].count++
      if (event.swap && !event.hint) {
        if (event.echo) echoes++
        const sample = event.fresh ? tests : rotated
        sample.n++
        if (event.ok) sample.hits++
        if (event.fresh && (event.afterMiss || event.echo)) recent.push(event)
        if (event.fresh && event.adjacent) {
          adjacent.n++
          if (event.ok) adjacent.hits++
        } else if (event.fresh && event.afterMiss) {
          afterMiss.n++
          if (event.ok) afterMiss.hits++
          if (event.correctedBefore) {
            afterCorrection.n++
            if (event.ok) afterCorrection.hits++
          }
        }
      }
      if (!event.fresh) continue
      const row = v.by[event.id]
      const independent = !event.hint && event.ok
      const miss = !event.ok && !event.hint
      if (independent) {
        hits++
        if (row.q.tier === 1) foundations.add(row.t.id)
      }
      if (miss) misses++
      if (event.hint) assisted++
      if (!event.hint && event.sure) {
        sure++
        if (!event.ok) blind++
      }
      first.push({ row, event, independent, miss })
      if (!units.has(row.u.id))
        units.set(row.u.id, { id: row.u.id, name: row.tr.name + ' · ' + row.u.name, good: 0, n: 0 })
      const stat = units.get(row.u.id)
      stat.n++
      if (independent) stat.good++
    }
    const focus = []
    for (const { row, event, independent, miss } of first) {
      if (independent) continue
      const gap = miss && row.q.tier === 2 && foundations.has(row.t.id)
      const rank = gap ? 0 : miss && event.sure ? 1 : miss ? 2 : 3
      const label = ['基础答对，迁移出错', '很有把握却答错', '首答出错', '首答用过提示'][rank]
      const why = event.hint ? row.t.hint : diagnosis(row.q, event.input) || row.t.hint
      const s = row.band
      const recovered = row.recovery
      const result = recovered && recovered.fresh ? '后来已通过隔日新题' : '已通过旧题轮换'
      focus.push({
        id: row.q.id,
        topic: row.t.id,
        name: row.t.name,
        label,
        rank,
        why,
        at: event.at,
        next: s.q.id,
        recovered: !!recovered,
        action: recovered
          ? result + (s.repair ? '，同层还有待复测的题' : '')
          : s.proof
            ? '后来已通过隔日新题'
            : s.level
              ? '已通过旧题轮换'
              : s.another || (s.anchor && s.anchor.own && s.anchor.adjacent)
                ? s.label
                : s.wait
                  ? s.corrected
                    ? '已订正，明日换题'
                    : '今天可订正，明日换题'
                  : '到期复测 · ' + s.type,
      })
    }
    focus.sort((a, b) => Number(a.recovered) - Number(b.recovered) || a.rank - b.rank || b.at - a.at)
    const gaps = new Set(focus.filter((f) => f.rank === 0).map((f) => f.topic)).size
    const total = days.reduce((a, x) => a + x.count, 0)
    const active = days.filter((x) => x.count > 0).length
    return {
      days,
      active,
      total,
      n: first.length,
      hits,
      misses,
      assisted,
      sure,
      blind,
      gaps,
      focus,
      tests,
      echoes,
      afterMiss,
      adjacent,
      afterCorrection,
      comparisons: recent
        .slice(-5)
        .reverse()
        .map((e) => comparison(v, e)),
      rotated,
      units: [...units.values()],
    }
  }
  function diagnosis(q, input) {
    if (Object.prototype.hasOwnProperty.call(q.traps, input)) return q.traps[input]
    if (q.options.length || correct(q, input)) return ''
    const words = q.id.includes('.english.')
    const err = normalize(input, words)
    const key = Object.keys(q.traps).find((value) => normalize(value, words) === err)
    if (key) return q.traps[key]
    if (words && q.answers.some((a) => normalize(a) === normalize(input)))
      return '检查单词之间的空格，按英语短语的正常写法分词。'
    return ''
  }
  function evidence(e) {
    if (e.hint) return e.ok ? '借助提示答对' : '看过提示仍答错'
    if (e.swap) {
      if (!e.fresh) return e.ok ? '旧题轮换答对' : '旧题轮换答错'
      if (e.adjacent) return e.ok ? '同层新题答对' : '同层新题答错'
      return e.ok ? (e.afterMiss ? '错后换新题答对' : '隔日新题答对') : '隔日新题答错'
    }
    if (!e.ok) return e.sure ? '很有把握，仍有偏差' : '这一步需要回看'
    if (e.own) return '独立答对'
    if (e.correction) return '原题已订正'
    return e.same || !e.fresh ? '原题练习答对' : '同层加练答对'
  }
  function preview(r) {
    const s = r.band
    if (r.assisted) return '提示练习'
    if (!s.anchor) return '首次练习'
    if (r.eligible) return r.last ? '旧题轮换' : r.adjacent ? '同层新题' : s.repair ? '新题复测' : '新题复习'
    if (r.issue || (s.problem && s.problem.id === r.q.id)) return '原题订正'
    return r.last ? '原题练习' : '同层加练'
  }
  // These helpers return only labels and stable IDs. Never put the future
  // test prompt, its previous solution or the full cyclic band in page data.
  function variant(r) {
    const s = r.band
    const reserved = r.saved || (!!s.anchor && !s.ready && s.next === r && s.fresh)
    const status = reserved
      ? '留待复测'
      : s.ready && s.next === r
        ? preview(r)
        : r.corrected
          ? '已订正'
          : r.recovery && !r.pending
            ? r.recovery.fresh
              ? '新题通过'
              : '轮换通过'
            : r.label
    return { id: r.q.id, form: r.q.form, format: rotation.formatOf(r.q), reserved, status }
  }
  function guide(r) {
    if (r.assisted) return '本题已用提示，或同层今天看过提示。这次只记练习，明天换题再试。'
    if (!r.band.anchor) return '先独立作答。答错或看提示后，明天会换一道同层题。'
    if (r.eligible) {
      if (r.last) return '可用的同类题都练过了。本次用旧题轮换，单独统计。'
      if (r.adjacent) return '原做法的配对题已经练过。先换一道同层新题，原做法保留到下次复测。'
      return '这道题还没做过。先回忆方法，独立作答后再看解析。'
    }
    if (r.saved) return '同层还有另一处错题，已为它留好这道新题。请先做当前推荐的题。'
    if (r.ready && r.other) return '这道题练的是另一种做法，只算加练。要复测上次的错题，请做本层推荐的题。'
    if (variant(r).reserved) return '这是为到期复测预留的新题。现在提交只算加练，可先换另一题。'
    return r.ready
      ? '这道题练过了。想检验能否独立运用，请做本层安排的复测题。'
      : '可以订正或加练。到期后要换题独立答对，才会推进本层复习。'
  }
  function step(s) {
    const r = s.practice
    const action =
      s.ready || (s.problem && s.problem.id === r.q.id) ? preview(r) : s.anchor ? '同层加练' : '开始练习'
    return { id: r.q.id, action, label: action + ' · ' + s.name + ' ' + r.q.form + '/4' }
  }
  function mastery(p) {
    if (p.verified) return '基础与迁移均已在到期时独立做对新题。'
    const core = p.bands.slice(0, 2)
    if (core.some((s) => s.repair)) {
      return '先订正，再隔天换题。只改对原题，还不能判断是否会用。'
    }
    if (p.pass) {
      if (core.some((s) => !s.proof && s.used === s.forms.length))
        return '两层都已通过。部分题组已做完，旧题轮换和新题验证分开统计。'
      const missing = core
        .filter((s) => !s.proof)
        .map((s) => s.name)
        .join('、')
      return '两层都已通过。' + missing + '还需在到期时换新题验证。'
    }
    return '基础、迁移各独立答对一题即可通过。挑战选做，不影响后续学习。'
  }
  function contrast(e) {
    const shared = e && e.method ? '两题的共同步骤是「' + e.method + '」。' : ''
    if (e && e.adjacent && e.fresh && !e.hint) {
      const lead = e.echo ? '这次答的是原题的正确答案。先核对这次的问题。' : ''
      return (
        lead +
        (shared ? shared + '两题的作答形式不同。' : '两题考查的步骤不同。') +
        '这次只检验同层应用，原来的错处还需单独复测。'
      )
    }
    if (e && e.echo)
      return (
        (e.correctedBefore ? '原题已改对，换题后又出错。' : '') +
        '这次答的是原题的正确答案。你可能记住了上次的结果。' +
        (shared ? shared + '按新条件再做一次。' : '先核对两题分别在问什么，再按新条件重做。')
      )
    if (!(e && e.afterMiss && e.swap && e.fresh && !e.hint)) return ''
    if (e.ok) return shared + '换了条件和答案，你仍能独立解出。下次到期再试，看看能否保持。'
    return (
      (e.correctedBefore ? '原题已改对，换题后又出错。' : '上次和这次都答错了。') +
      (shared
        ? shared + '对照两次解法，圈出发生变化的条件。'
        : '试着找出两题共用的规则，再圈出发生变化的条件。')
    )
  }
  function feedback(r, now = Date.now()) {
    const e = r.last,
      s = r.band
    const days = Math.max(0, s.due - day(now))
    const title = evidence(e)
    const next =
      (days ? (days === 1 ? '明天' : days + ' 天后') : '现在可以') +
      '换一道' +
      s.name +
      '题' +
      (s.repair ? '复测' : '复习') +
      '。'
    const note = s.another
      ? '这层有两处错题，会分开复测。'
      : s.assisted
        ? '本层有未提交的提示题，答题前请留意提示标记。'
        : s.fresh
          ? ''
          : '可用的同类题已练完，旧题轮换不计入新题验证。'
    if (!e.ok) {
      const why = diagnosis(r.q, e.input)
      const clue = why && why !== r.q.why ? why : r.t.hint
      return { title, body: clue + ' 今天可以订正。' + next + note }
    }
    if (!e.own) {
      const reason = e.hint
        ? '看过提示后，需要再独立作答。'
        : e.other
          ? '这道题练的是另一种做法，原来的错题仍待复测。'
          : e.due
            ? '这道题练过，需要换题才能通过复测。'
            : '这次计入练习，不提前增加复习进度。'
      return { title, body: reason + next + note }
    }
    if (e.adjacent) return { title, body: '这次答对了，原来的做法还要再试。' + next + note }
    if (s.repair) return { title, body: '这一处换题答对了。同层还有一处错题，继续保留。' + next }
    const intro =
      e.swap && e.fresh
        ? '这次换了题，没用提示，已记入新题验证。'
        : e.swap
          ? '这道题以前做过，只计入间隔复习。'
          : ''
    return {
      title,
      body:
        intro +
        (e.sure ? '' : '这次拿不准但答对了，试着复述理由。') +
        next +
        (e.swap && !e.fresh ? '' : note),
    }
  }
  return {
    ...planner,
    tierName: rotation.tierName,
    kind: rotation.kind,
    formatOf: rotation.formatOf,
    hinted: rotation.hinted,
    data,
    tracks,
    units,
    topics,
    items,
    track,
    unit,
    topic,
    item,
    prompt,
    proof,
    parent,
    day,
    untilTomorrow,
    periods,
    causes,
    key,
    blank,
    summary,
    normalize,
    correct,
    shuffle,
    signals,
    validate,
    view,
    submit,
    outlook,
    feedback,
    evidence,
    preview,
    variant,
    guide,
    step,
    mastery,
    contrast,
    diagnosis,
    diagnostic,
    probe,
    week,
  }
})()
if (typeof module !== 'undefined') module.exports = Study
