const S = require('../../study')
const curriculum = require('./learning')
const dataset = (e) => e.currentTarget.dataset
const tile = (name, sub, to, id = '', extra = '') => ({ name, sub, to, id, extra })
const kind = S.kind
const ratio = (sample) => (sample.n ? sample.hits + '/' + sample.n : '—')
const status = (title) => wx.showToast({ title, icon: 'none' })

// Write to the inactive slot first. A full item or interrupted write leaves
// the previous manifest intact. Chunk by JS characters under the item limit.
const slotKey = (slot, i) => S.key + '.' + slot + '.' + i
const maxChunks = 48
const chunkSize = 100000
function validManifest(saved) {
  return (
    saved && [0, 1].includes(saved.slot) && Number.isInteger(saved.n) && saved.n >= 1 && saved.n <= maxChunks
  )
}
function removeChunks(slot, n) {
  if (typeof wx.removeStorageSync !== 'function') return
  for (let i = 0; i < n; i++) {
    try {
      wx.removeStorageSync(slotKey(slot, i))
    } catch (_) {}
  }
}
function read() {
  const saved = wx.getStorageSync(S.key)
  if (!saved) return S.blank()
  if (saved.format) return S.validate(saved)
  if (!validManifest(saved)) throw new Error('档案清单无效')
  let raw = ''
  for (let i = 0; i < saved.n; i++) raw += wx.getStorageSync(slotKey(saved.slot, i))
  return S.validate(JSON.parse(raw))
}
function write(book) {
  const raw = JSON.stringify(book)
  if (raw.length > maxChunks * chunkSize) throw new Error('档案过大')
  const previous = wx.getStorageSync(S.key)
  const slot = previous && previous.slot === 1 ? 0 : 1
  let n = 0
  try {
    for (let i = 0; i < raw.length; ) {
      if (n >= maxChunks) throw new Error('分片过多')
      let end = Math.min(i + chunkSize, raw.length)
      if (end < raw.length && /[\uD800-\uDBFF]/.test(raw[end - 1])) end--
      wx.setStorageSync(slotKey(slot, n), raw.slice(i, end))
      n++
      i = end
    }
    wx.setStorageSync(S.key, { slot, n })
  } catch (error) {
    removeChunks(slot, n)
    throw error
  }
  if (validManifest(previous)) removeChunks(previous.slot, previous.n)
}
function labels() {
  return S.tracks.map((tr) => ({
    id: tr.id,
    name: tr.name,
    sub: tr.units.length + ' 个单元 · ' + tr.units.reduce((n, u) => n + u.topics.length, 0) + ' 个知识点',
  }))
}
Page({
  data: {
    screen: 'home',
    tracks: labels(),
    rows: [],
    warning: '',
    causes: S.causes,
    goals: [3, 5, 10, 15, 20],
    proofCount: S.data.proofs.length,
  },
  town() {
    wx.navigateTo({url:'/pages/town/index'})
  },
  island(e) {
    const focus = dataset(e).id || ''
    wx.navigateTo({url:'/pages/island/index?focus='+encodeURIComponent(focus)})
  },
  onLoad() {
    this.stack = []
    try {
      this.book = read()
    } catch (_) {
      this.book = S.blank()
      this.unreadable = true
      this.setData({ warning: '原档案无法解析，已保留。当前进度仅在内存，请及时备份。' })
    }
    this.render('home')
  },
  onHide() {
    clearTimeout(this.dayTimer)
    this.flushText()
  },
  onUnload() {
    clearTimeout(this.dayTimer)
    this.flushText()
  },
  onShow() {
    clearTimeout(this.dayTimer)
    this.dayTimer = setTimeout(() => this.onShow(), S.untilTomorrow())
    if (
      this.book &&
      (['home', 'plan', 'outlook', 'route', 'grade', 'term', 'review', 'week'].includes(this.data.screen) ||
        (this.dayShown !== S.day(Date.now()) &&
          (this.data.screen === 'lesson' ||
            this.data.screen === 'result' ||
            (this.data.screen === 'quiz' && this.data.reserved))))
    )
      this.render(this.data.screen, this.data.id)
  },
  save() {
    if (this.unreadable) return
    try {
      write(this.book)
      if (this.data.warning) this.setData({ warning: '' })
    } catch (_) {
      this.setData({ warning: '存储空间不足，未保存本次更新。请在档案页备份。' })
    }
  },
  flushText() {
    if (this.dirty) {
      this.save()
      this.dirty = false
    }
  },
  navigate(e) {
    const { to, id } = dataset(e)
    if (to === 'lab') {
      wx.navigateTo({ url: '/pages/lab/index' })
      return
    }
    this.open(to, id || '')
  },
  togglePair(e) {
    const index = Number(dataset(e).index)
    this.setData({ openPair: this.data.openPair === index ? -1 : index })
  },
  open(screen, id = '') {
    this.flushText()
    if (screen === 'home') this.stack = []
    else if (['quiz', 'result'].includes(this.data.screen)) {
      if (screen === 'lesson' && this.stack.length && this.stack[this.stack.length - 1][0] === 'lesson')
        this.stack.pop()
    } else this.stack.push([this.data.screen, this.data.id])
    this.render(screen, id)
  },
  back() {
    this.flushText()
    const [screen, id] = this.stack.pop() || ['home', '']
    this.render(screen, id)
  },
  home() {
    this.open('home')
  },
  render(screen, id = '', startEarly = false) {
    const b = this.book,
      v = S.view(b),
      p = {
        screen,
        id,
        rows: [],
        goal: b.goal,
        scope: b.scope,
        focus: b.focus,
        target: '',
        location: '',
        empty: '',
        title: '',
        desc: '',
      }
    this.dayShown = v.today
    if (
      ['school', 'grade', 'term', 'plan', 'outlook', 'route', 'scan'].includes(screen) ||
      (screen === 'unit' && S.termsOf[id])
    ) {
      curriculum(p, b, v, tile, kind)
    } else if (screen === 'home') {
      const r = v.next
      const first = v.plan.tasks[0]
      const quiz = !!((first && first.type === '确认前置') || v.progress[r.t.id].touched)
      p.seen = v.seen
      p.pass = v.pass
      p.verified = v.verified
      p.challenges = v.challenge
      p.due = v.due.length
      p.repair = v.repairs.length
      p.next = first
        ? tile(
            r.t.name,
            first.type + ' · ' + kind(r.q) + (r.ready ? ' · ' + r.type : '') + '\n' + S.locationOf(r.t.id),
            quiz ? 'quiz' : 'lesson',
            quiz ? r.q.id : r.t.id,
          )
        : tile(v.seen >= b.goal ? '今日目标已完成' : '今天可以先到这里', v.plan.message, 'plan')
      p.proofs = b.proofs.length
    } else if (screen === 'track') {
      const tr = S.track[id]
      p.title = tr.name
      p.desc = tr.intro
      p.rows = tr.units.map((u) =>
        tile(
          u.name,
          u.goal,
          'unit',
          u.id,
          v.stats[u.id].done ? '已达标' : v.stats[u.id].pass + '/' + u.topics.length,
        ),
      )
    } else if (screen === 'diagnostic') {
      p.title = '入门摸底'
      p.desc =
        '每单元抽查一个知识点。全部提交后看解析，按答错和信心推荐起点。每方向保留最近一轮，成绩不计入每日题数和练习达标。'
      p.rows = S.tracks.map((tr) => {
        const m = S.diagnostic(b, tr.id)
        return tile(
          tr.name,
          m.full ? '查看报告 · 答对 ' + m.right + ' / ' + m.at : '进度 ' + m.at + ' / ' + tr.units.length,
          'check',
          tr.id,
        )
      })
    } else if (screen === 'check') {
      const m = S.diagnostic(b, id),
        tr = S.track[id]
      p.full = m.full
      if (!m.full) {
        p.title = tr.name + ' · ' + m.next.name
        p.desc = '第 ' + (m.at + 1) + ' / ' + tr.units.length + ' 题。提交后自动保存，摸底不计入正式练习。'
        p.pick = ''
        p.sure = false
        p.ask = m.next.check.ask
        p.options = S.shuffle(m.next.check.options)
      } else {
        p.title = tr.name + ' · 摸底报告'
        p.desc =
          '答对 ' +
          m.right +
          ' / ' +
          m.at +
          ' 题，有把握却答错 ' +
          m.blind +
          ' 题，跳过 ' +
          m.skip +
          ' 题。下方按建议复习顺序排列。'
        p.rows = m.list.map((r) =>
          tile(
            r.u.name + ' · ' + r.label,
            r.q.ask +
              '\n你的答案　' +
              (r.e.input || '跳过') +
              '\n参考答案　' +
              r.q.options[0] +
              '\n' +
              r.q.why +
              '\n练习 · ' +
              r.t.name,
            'lesson',
            r.t.id,
          ),
        )
      }
    } else if (screen === 'unit') {
      const u = S.unit[id]
      p.title = u.name
      p.desc =
        u.goal + ' 基础、迁移各独立答对一题算通过。达到 ' + v.stats[id].target + ' 个知识点，本单元练习达标。'
      p.rows = u.topics.map((t) =>
        tile(
          t.name,
          v.progress[t.id].verified
            ? '新题已验证'
            : v.progress[t.id].stable
              ? '已巩固'
              : v.progress[t.id].pass
                ? '已通过'
                : v.progress[t.id].touched
                  ? '继续学习'
                  : '看讲解、做练习',
          'lesson',
          t.id,
          v.progress[t.id].score + '/2',
        ),
      )
    } else if (screen === 'lesson') {
      const t = S.topic[id]
      if (t.chapter) {
        p.location = S.locationOf(id)
        p.termId = S.chapters[t.chapter].termId
      }
      p.title = t.name
      p.desc = t.lesson
      p.example = t.example
      p.mark = b.marks.includes(id)
      p.note = b.notes[id] || ''
      const prog = v.progress[id]
      p.mastery = S.mastery(prog)
      p.done = prog.touched
      p.layers = prog.bands.map((s) => ({
        tier: s.tier,
        name: s.name,
        detail: ['辨认规则', '换情境应用', '综合推理 · 选做'][s.tier - 1],
        status: s.anchor ? s.label : '',
        pick: s.ready || (!s.anchor && prog.next === s) ? s.q.id : '',
        move: s.wait ? S.step(s) : null,
        slots: s.forms.map(S.variant),
      }))
      p.related = t.related.map((r) =>
        tile(S.track[r.id.split('.')[0]].name + ' · ' + S.topic[r.id].name, r.ask, 'lesson', r.id),
      )
      if (b.current !== id) {
        b.current = id
        this.save()
      }
    } else if (screen === 'quiz') {
      const q = S.item[id],
        r = v.by[id]
      this.q = q
      if (r.t.chapter) p.desc = S.locationOf(r.t.id)
      p.title = r.t.name + ' · ' + kind(q)
      p.reserved = !startEarly && S.variant(r).reserved
      p.purpose = S.preview(r)
      p.guide = S.guide(r)
      p.move = p.reserved || (!r.eligible && r.ready && r !== r.band.practice) ? S.step(r.band) : null
      p.ask = p.reserved ? '' : q.ask
      p.hint = p.reserved ? '' : r.t.hint
      p.help = r.assisted
      p.options = p.reserved ? [] : S.shuffle(q.options)
      p.pick = ''
      p.sure = false
      this.early = !!r.band.anchor && !r.ready
      if (b.current !== r.t.id) {
        b.current = r.t.id
        this.save()
      }
    } else if (screen === 'result') {
      const r = v.by[id],
        prog = v.progress[r.t.id],
        alt =
          prog.bands.find((s) => s !== r.band && s.ready) ||
          prog.bands.find((s) => s !== r.band && !s.anchor && (s.tier < 3 || prog.pass))
      const info = S.feedback(r)
      p.title = info.title
      p.desc = info.body
      p.ok = r.last.ok
      p.ask = r.q.ask
      p.input = r.last.input
      p.answer = r.q.answers[0]
      p.why = r.q.why
      p.cause = r.last.cause
      p.total = prog.score
      p.topicId = r.t.id
      p.move = S.step(r.band)
      p.contrast = S.contrast(r.last)
      p.afterMiss = r.last.afterMiss
      p.before = ''
      if (p.contrast) {
        const prior = v.events[r.last.baseline],
          old = S.item[prior.id]
        p.before =
          kind(old) +
          ' · ' +
          (prior.cause || '上次作答') +
          '\n' +
          old.ask +
          '\n当时答了　' +
          prior.input +
          '\n参考答案　' +
          old.answers[0] +
          '\n' +
          old.why
      }
      p.mastery = S.mastery(prog)
      p.resultKind = kind(r.q) + ' · ' + r.band.label
      p.other = alt ? tile('继续做' + kind(alt.q), '', 'quiz', alt.q.id) : null
      if (r.t.chapter) {
        p.location = S.locationOf(r.t.id)
        const task = v.plan.tasks[0]
        p.other =
          task && task.row !== r.band
            ? tile('下一题 · ' + task.row.t.name, task.type + ' · ' + task.reason, 'quiz', task.row.q.id)
            : null
      }
    } else if (screen === 'week') {
      const week = S.week(b, v)
      p.title = '近 7 天学习报告'
      p.desc =
        week.days[0].label +
        ' 至 ' +
        week.days[6].label +
        ' · 练习 ' +
        week.active +
        ' 天，提交 ' +
        week.total +
        ' 次。首答只统计每道题在档案里的第一次提交。'
      p.scores = [
        { name: '隔日新题', ratio: ratio(week.tests) },
        { name: '错后新题', ratio: ratio(week.afterMiss) },
        { name: '旧题轮换', ratio: ratio(week.rotated) },
      ]
      p.echoes = week.echoes
      p.corrections = week.afterCorrection
      p.adjacent = week.adjacent
      p.comparisons = week.comparisons
      p.openPair = -1
      p.testAdvice = !week.afterMiss.n
        ? '答错后，隔天试试同一层的另一道题。'
        : week.afterMiss.hits === week.afterMiss.n
          ? '错后新题都独立答对了。下次到期再试，看看能否保持。'
          : '错后换题仍有失误。对照两次题干，找出共同的规则。'
      p.totals =
        week.n +
        ' 题中，独立答对 ' +
        week.hits +
        ' 题，独立答错 ' +
        week.misses +
        ' 题，用过提示 ' +
        week.assisted +
        ' 题。'
      p.compare =
        '很有把握的独立首答 ' +
        week.sure +
        ' 题，其中答错 ' +
        week.blind +
        ' 题。基础答对、迁移出错 ' +
        week.gaps +
        ' 处。'
      p.weekUnits = week.units
      p.days = week.days.map((day) => ({
        ...day,
        percent: Math.round((100 * day.count) / Math.max(1, ...week.days.map((d) => d.count))),
      }))
      p.rows = week.focus.slice(0, 5).map((f) => {
        const move = S.step(v.by[f.id].band)
        return {
          ...tile(
            f.name + ' · ' + f.label,
            kind(S.item[f.id]) + '\n' + f.why + '\n' + f.action + '\n' + move.label,
            'quiz',
            f.id,
          ),
          targetId: move.id,
        }
      })
      p.empty = week.n ? '这 7 天没有首答出错或使用提示的题。' : '本周还没有新的首答记录。'
    } else if (screen === 'review') {
      p.title = '复习与订正'
      p.desc =
        '已通过 ' +
        v.pass +
        ' 个知识点，隔日巩固 ' +
        v.stable +
        ' 个，双层新题验证 ' +
        v.verified +
        ' 个。' +
        v.totalWrong +
        ' 次答错中，有 ' +
        v.confidentWrong +
        ' 次很有把握。'
      const queue = v.due.concat(v.repairs.filter((r) => !r.ready))
      p.rows = queue.map((s) => {
        const before = s.problem || s.anchor
        const move = S.step(s)
        return tile(
          s.t.name,
          s.tr.name + ' · ' + s.label + (before.cause ? ' · ' + before.cause : '') + '\n' + move.label,
          'quiz',
          move.id,
        )
      })
      p.empty = '暂时没有到期或待巩固的题。'
      p.recent = v.events
        .slice(-20)
        .reverse()
        .map((e, i) => {
          const r = v.by[e.id]
          const ok = S.correct(r.q, e.input)
          return {
            index: i,
            ask: r.q.ask,
            id: r.q.id,
            label: kind(r.q) + ' · ' + S.evidence(e),
            contrast: S.contrast(e),
            move: r.band.practice !== r ? S.step(r.band) : null,
            input: e.input,
            ok,
            why: ok
              ? r.q.why
              : '参考答案　' +
                r.q.answers[0] +
                '\n' +
                (S.diagnosis(r.q, e.input) || r.t.hint) +
                '\n' +
                r.q.why,
            cause: e.cause,
          }
        })
    } else if (screen === 'saved') {
      p.title = '收藏与笔记'
      p.rows = S.topics
        .filter((t) => b.marks.includes(t.id) || b.notes[t.id])
        .map((t) => tile(t.name, b.notes[t.id] || S.unit[S.parent(t.id)].name, 'lesson', t.id))
      p.empty = '在讲解页收藏知识点，或记下笔记。'
    } else if (screen === 'passed') {
      p.title = '通过的知识点'
      p.empty = '基础、迁移各独立答对一题后，知识点会列在这里。'
      p.rows = S.topics
        .filter((t) => v.progress[t.id].pass)
        .map((t) =>
          tile(
            t.name,
            S.unit[S.parent(t.id)].name,
            'lesson',
            t.id,
            v.progress[t.id].verified ? '新题已验证' : v.progress[t.id].stable ? '轮换巩固' : '已通过',
          ),
        )
    } else if (screen === 'search') {
      p.title = '搜索知识点'
      p.query = ''
      p.rows = this.matches('')
    } else if (screen === 'proofs') {
      p.title = '真值表实验室'
      p.desc = '寻找让前提全真而结论为假的一行。¬ 表示非，∧ 表示且，∨ 表示或，→ 表示若则，↔ 表示真假相同。'
      p.rows = S.data.proofs.map((x) =>
        tile(x.name, x.ask, 'proof', x.id, b.proofs.includes(x.id) ? '已完成' : ''),
      )
    } else if (screen === 'proof') {
      const x = S.proof[id]
      this.proof = x
      p.title = x.name
      p.desc = x.ask
      p.legend = x.legend
      p.bits = x.vars
      p.table = x.rows.map((r, i) => ({
        i,
        line:
          r.inputs.map((b) => (b ? '真' : '假')).join(' ') +
          '　前提 ' +
          r.results.map((b) => (b ? '真' : '假')).join(' ') +
          '　结论 ' +
          (r.result ? '真' : '假') +
          (r.counter ? ' · 反例' : ''),
      }))
      Object.assign(p, this.row(0))
      p.expand = false
    } else if (screen === 'essays') {
      p.title = '哲学短论'
      p.desc = '从不同立场看同一个问题，最后由你逐项自评。'
      p.rows = S.data.prompts.map((x) =>
        tile(
          x.name,
          x.ask,
          'essay',
          x.id,
          b.writing[x.id] ? '自评 ' + b.writing[x.id].ticks.length + '/4' : '',
        ),
      )
    } else if (screen === 'essay') {
      const x = S.prompt[id],
        draft = b.writing[id]
      p.title = x.name
      p.desc = x.ask
      p.prompt = x
      p.draft = draft ? draft.text : ''
      p.analysis = draft && draft.ticks.length ? this.rubric(draft) : []
    } else if (screen === 'settings') {
      p.title = '学习档案'
      p.desc = S.summary(b)
      p.raw = ''
      this.incoming = ''
    }
    this.setData(p)
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },
  matches(input) {
    const query = input.trim().toLowerCase().split(/\s+/)
    return S.topics
      .filter((t) => {
        const pos = S.locationOf(t.id)
        const text = [
          pos,
          pos.replace('年级', '').replace('学期', ''),
          t.chapter ? S.chapters[t.chapter].book : '',
          S.track[t.id.split('.')[0]].name,
          S.unit[S.parent(t.id)].name,
          t.name,
          t.lesson,
          t.example,
          ...t.items.map((q) => q.ask),
        ]
          .join(' ')
          .toLowerCase()
        return query.every((k) => text.includes(k))
      })
      .map((t) =>
        tile(
          t.name,
          t.chapter
            ? S.locationOf(t.id)
            : S.track[t.id.split('.')[0]].name + ' / ' + S.unit[S.parent(t.id)].name,
          'lesson',
          t.id,
        ),
      )
  },
  search(e) {
    this.setData({ rows: this.matches(e.detail.value), empty: '没找到相关内容，请换一个关键词。' })
  },
  mark() {
    const id = this.data.id,
      m = this.book.marks,
      i = m.indexOf(id)
    if (i >= 0) m.splice(i, 1)
    else m.push(id)
    this.save()
    this.setData({ mark: m.includes(id) })
  },
  note(e) {
    const id = this.data.id,
      s = e.detail.value
    if (s.trim()) this.book.notes[id] = s
    else delete this.book.notes[id]
    this.dirty = true
  },
  select(e) {
    this.setData({ pick: this.data.options[Number(dataset(e).idx)] })
  },
  input(e) {
    this.setData({ pick: e.detail.value })
  },
  confidence(e) {
    this.setData({ sure: e.detail.value })
  },
  probe(e) {
    const { id, pick, sure, full } = this.data
    if (full) return
    const skip = dataset(e).mode === 'skip'
    if (!skip && !pick) {
      status('请先选择一个答案')
      return
    }
    if (this.data.screen === 'scan') {
      S.scan(this.book, S.report(this.book, id).next.id, skip ? '' : pick, sure)
      S.setGoal(this.book, S.surveys[id].target)
    } else S.probe(this.book, id, skip ? '' : pick, sure)
    this.save()
    this.render(this.data.screen, id)
  },
  restart() {
    const id = this.data.id
    const scan = this.data.screen === 'scan'
    wx.showModal({
      title: '重新摸底？',
      content: scan
        ? '将重测本轮题目。全科与分册共用这些题的记录，正式练习和笔记不变。'
        : '将用相同的题目替换该方向上次的摸底报告。正式练习不变。',
      success: (res) => {
        if (res.confirm) {
          if (scan) for (const key of S.surveys[id].chapters) delete this.book.scans[key]
          else delete this.book.checks[id]
          this.save()
          this.render(scan ? 'scan' : 'check', id)
        }
      },
    })
  },
  openEarly() {
    if (this.data.screen === 'quiz' && this.data.reserved) this.render('quiz', this.data.id, true)
  },
  reveal() {
    if (this.data.screen !== 'quiz' || this.data.reserved) return
    this.book.hints[this.data.id] = S.day(Date.now())
    this.save()
    this.setData({
      help: true,
      purpose: '提示练习',
      guide: '本层已使用提示，明天再换题独立作答。',
      move: null,
    })
  },
  submit() {
    if (this.data.screen !== 'quiz' || this.data.reserved) return
    const { id, pick, help, sure } = this.data
    if (!pick.trim()) {
      status('请先填写答案')
      return
    }
    const at = Date.now()
    S.submit(this.book, id, pick, help, sure, at, this.early && this.dayShown !== S.day(at))
    this.save()
    this.render('result', id)
  },
  cause(e) {
    const v = dataset(e).value,
      last = this.book.events[this.book.events.length - 1]
    last.cause = last.cause === v ? '' : v
    this.save()
    this.setData({ cause: last.cause })
  },
  row(n) {
    const proof = this.proof,
      r = proof.rows[n]
    return {
      n,
      vars: proof.vars.map((name, i) => name + '  ' + (r.inputs[i] ? '真' : '假')),
      formulas: proof.premises
        .map((x, i) => '前提 ' + (i + 1) + '　' + x + '　' + (r.results[i] ? '真' : '假'))
        .concat(['结论　' + proof.conclusion + '　' + (r.result ? '真' : '假')]),
      message: '',
    }
  },
  bit(e) {
    this.setData(this.row(this.data.n ^ (1 << (this.proof.vars.length - 1 - Number(dataset(e).i)))))
  },
  pickRow(e) {
    this.setData(this.row(Number(dataset(e).i)))
  },
  expand() {
    this.setData({ expand: !this.data.expand })
  },
  test(e) {
    const p = this.proof,
      r = p.rows[this.data.n],
      valid = dataset(e).mode === 'valid'
    const pass = valid ? !p.rows.some((x) => x.counter) : r.counter
    if (pass && !this.book.proofs.includes(p.id)) {
      this.book.proofs.push(p.id)
      this.save()
    }
    const hint = valid
      ? '存在反例。让结论为假，再检查前提。'
      : r.results.includes(false)
        ? '这行还有前提为假。'
        : '结论也是真。试试其他行，或检查推理是否有效。'
    this.setData({ message: pass ? '判断正确。' + p.why : hint, expand: pass || this.data.expand })
  },
  edit(e) {
    const id = this.data.id,
      text = e.detail.value
    if (text) this.book.writing[id] = { text, ticks: [] }
    else delete this.book.writing[id]
    this.dirty = true
    this.setData({ analysis: [] })
  },
  rubric(draft) {
    return S.signals(draft.text).map((r) => ({
      id: r.id,
      check: r.check,
      checked: draft.ticks.includes(r.id),
      cue: r.name + ' · ' + (r.match ? '找到“' + r.match + '”这样的线索。' : '未定位到明显措辞。') + r.cue,
    }))
  },
  analyze() {
    const draft = this.book.writing[this.data.id]
    if (!draft || !draft.text.trim()) {
      status('请先写下自己的立场')
      return
    }
    this.flushText()
    this.setData({ analysis: this.rubric(draft) })
  },
  tick(e) {
    const draft = this.book.writing[this.data.id]
    draft.ticks = e.detail.value
    this.save()
  },
  goal(e) {
    this.book.goal = Number(dataset(e).n)
    this.save()
    this.setData({ goal: this.book.goal })
  },
  scope(e) {
    const id = dataset(e).id
    S.setScope(this.book, this.book.scope === id && !this.book.focus ? '' : id)
    this.save()
    this.setData({ scope: this.book.scope, focus: '' })
  },
  prioritize(e) {
    const { key, stage } = dataset(e)
    if (key) S.setGoal(this.book, key)
    else S.setScope(this.book, stage || '')
    this.save()
    if (this.data.screen === 'plan') this.render('plan')
    else this.open('plan')
  },
  archive() {
    wx.showModal({
      title: '复制私人档案？',
      content: '内容包括答案与笔记。复制后可在自己的设备保存为 JSON 文件，注意剪贴板隐私。',
      success: (res) => {
        if (res.confirm)
          wx.setClipboardData({
            data: JSON.stringify(this.book),
            fail: () => status('复制失败，档案可能过大'),
          })
      },
    })
  },
  raw(e) {
    this.incoming = e.detail.value
  },
  restore() {
    let d
    try {
      d = S.validate(JSON.parse(this.incoming || ''))
    } catch (_) {
      status('格式不匹配，记录未改动')
      return
    }
    wx.showModal({
      title: '确认替换学习档案？',
      content:
        '文件含 ' +
        S.summary(d) +
        '。\n本机现有 ' +
        S.summary(this.book) +
        '。\n整体替换系统课程记录与计划，不会合并，建议先备份。',
      success: (res) => {
        if (!res.confirm) return
        try {
          write(d)
        } catch (_) {
          status('写入失败，记录未改动')
          return
        }
        this.book = d
        this.unreadable = false
        this.incoming = ''
        this.setData({ warning: '' })
        this.home()
        status('档案已恢复')
      },
    })
  },
})
