const S = require('../../study')

// Send only the visible labels and ids through setData. Neither persistent
// responses nor the nested prerequisite graph belong in the view model.
module.exports = function curriculum(p, b, v, tile, kind) {
  const { screen, id } = p
  const nPass = (ids) => ids.filter((k) => v.progress[k].pass).length
  const label = (t) => (t.unit ? t.label + ' · ' + S.unit[t.unit].name : t.label + ' · 全科')
  function book(t, byGrade) {
    const m = S.report(b, t.id)
    const state = m.full ? '摸底完成' : m.list.length ? '已测 ' + m.list.length + ' 章' : '可逐章摸底'
    return tile(
      byGrade ? S.unit[t.unit].name : t.label,
      t.book + ' · ' + t.chapters.length + ' 章 · ' + state,
      'term',
      t.id,
      nPass(t.topics) + '/' + t.topics.length,
    )
  }
  function route(plan) {
    p.path = plan.path.map(({ s, base, parent, blocked }) => ({
      id: s.id,
      risk: s.risk,
      name: (base ? (s.clear ? '已有依据' : s.risk ? '建议补练' : '待确认') : '目标') + ' · ' + s.t.name,
      sub:
        S.locationOf(s.id) +
        '\n' +
        s.label +
        (blocked ? ' · 等前置复测' : s.issue && s.issue.wait ? ' · 明天复测' : '') +
        (parent ? '\n用于「' + S.topic[parent].name + '」' : ''),
    }))
  }
  const task = (x, i) =>
    tile(
      i + 1 + '　' + x.row.t.name + ' · ' + kind(x.row.q),
      x.type + (x.conditional ? ' · 随前题调整' : '') + '\n' + S.locationOf(x.row.t.id) + '\n' + x.reason,
      'quiz',
      x.row.q.id,
    )
  if (screen === 'school') {
    p.title = '按教材选课'
    p.desc =
      '选学期抽测各科，或进入学科逐章摸底。初中物理从八年级开始，化学从九年级开始。高中选修与复习按建议进度分学期。'
    p.rows = Object.values(S.grades).map((g) => {
      const m = S.report(b, g.id)
      return tile(
        g.label,
        g.terms.length + ' 科 · ' + g.topics.length + ' 个知识点',
        'grade',
        g.id,
        m.full ? '已摸底' : m.list.length ? '已测 ' + m.list.length + ' 科' : '',
      )
    })
  } else if (screen === 'grade' || screen === 'term') {
    const t = S.surveys[id],
      m = S.report(b, id)
    p.title = screen === 'term' ? label(t) : t.label
    p.desc =
      (t.book || t.terms.length + ' 门学科') +
      ' · 已通过 ' +
      nPass(t.topics) +
      ' / ' +
      t.topics.length +
      ' 个知识点'
    p.target = t.target
    p.focusText = screen === 'grade' ? '按全科排课' : '按本册排课'
    p.scanText = m.full
      ? '查看摸底报告'
      : (m.list.length ? '继续摸底' : screen === 'grade' ? '全科摸底' : '章节摸底') +
        ' · ' +
        (m.list.length ? m.list.length + '/' : '') +
        t.chapters.length +
        ' 题'
    if (t.terms) p.rows = t.terms.map((x) => book(S.terms[x], true))
    else {
      p.unitId = t.unit
      p.sections = t.chapters.map((k) => {
        const c = S.chapters[k],
          r = m.list.find((x) => x.c.id === k)
        return {
          id: k,
          title: c.name,
          target: c.target,
          summary:
            (r ? '摸底 · ' + r.label + '　' : '') + nPass(c.topics) + '/' + c.topics.length + ' 通过',
          topics: c.topics.map((key) => ({
            id: key,
            title: S.topic[key].name,
            score: v.progress[key].score,
          })),
        }
      })
    }
  } else if (screen === 'unit') {
    const u = S.unit[id]
    p.title = S.track[S.parent(id)].name.slice(0, 2) + u.name
    p.desc = u.goal
    p.target = 'unit-' + id
    p.focusText = '按这门课排课'
    p.rows = S.termsOf[id].map((t) => book(S.terms[t], false))
  } else if (screen === 'scan') {
    const t = S.surveys[id],
      m = S.report(b, id),
      n = t.chapters.length
    p.full = m.full
    if (!m.full) {
      p.title = t.unit ? '章节摸底' : '全科摸底'
      p.desc = '第 ' + (m.list.length + 1) + ' / ' + n + ' 题 · ' + S.locationOf(m.next.id)
      p.ask = m.next.ask
      p.options = S.shuffle(m.next.options)
      p.pick = ''
      p.sure = false
      p.explain =
        '提交或跳过会保存，并把「' +
        label(t) +
        '」设为目标。全科与分册共用相同题目的记录，摸底不计入每日题数。'
    } else {
      p.title = label(t) + ' · 摸底报告'
      p.desc =
        '答对 ' +
        m.right +
        ' / ' +
        n +
        ' 题，跳过 ' +
        m.list.filter((x) => !x.e.input).length +
        ' 题。每章抽查一个知识点，点下方题目看前置依据。'
      p.target = t.target
      p.focusText = '用本次报告排课'
      p.rows = m.list
        .slice()
        .sort((a, b) => a.rank - b.rank)
        .map((r) =>
          tile(
            S.topic[r.c.id].name + ' · ' + r.label,
            S.locationOf(r.c.id) +
              '\n' +
              r.c.ask +
              '\n你的答案　' +
              (r.e.input || '跳过') +
              '\n参考答案　' +
              r.c.options[0] +
              '\n' +
              r.c.why,
            'route',
            r.c.id,
          ),
        )
    }
  } else if (screen === 'route') {
    const local = S.plan(b, v, id)
    route(local)
    p.title = S.topic[id].name + ' · 学习路线'
    p.desc = '依据摸底和独立作答回查前置知识。预览不会改动已有目标。'
    p.target = 'topic-' + id
    p.focusText = '专练这个知识点'
    if (local.pool.length) p.rows = [task(local.pool[0], 0)]
    p.empty = '暂时没有可练题目，下一次到期再独立检验。'
  } else if (screen === 'outlook') {
    p.title = '未来 7 天学习安排'
    p.desc =
      v.plan.title +
      ' · 每天最多 ' +
      b.goal +
      ' 题。假设从今天起每天按首轮安排完成，未用提示的题都独立答对。预览不写入进度，实际安排会随作答更新。'
    p.calendar = S.outlook(b).map(({ at, n, list, reviews }) => {
      const when = new Date(at)
      const label =
        (n === 1 ? '明天 · ' : '') +
        (when.getMonth() + 1) +
        ' 月 ' +
        when.getDate() +
        ' 日 · 周' +
        '日一二三四五六'[when.getDay()]
      return {
        n,
        label,
        count: list.length ? list.length + ' 题 · 复习 ' + reviews + ' 题' : '当天暂无任务',
        lessons: list.map(({ id, type, review }) => {
          const t = S.topic[S.parent(id)]
          return {
            id,
            topic: t.id,
            title: t.name + ' · ' + kind(S.item[id]),
            status:
              type +
              (review && type === '补前置' ? ' · 到期复习' : '') +
              ' · ' +
              S.unit[S.parent(t.id)].name,
          }
        }),
      }
    })
  } else if (screen === 'plan') {
    const a = v.plan
    route(a)
    p.title = '我的学习路线'
    p.desc = a.title + ' · 通过 ' + a.passed + ' / ' + a.total + ' 个知识点'
    p.heading = '今日已练 ' + a.done.length + ' / ' + b.goal + ' 题'
    p.explain = a.message
    p.leader = a.leader.t.name + ' · ' + a.leader.label
    p.rows = a.tasks.map(task)
    p.empty = a.done.length >= b.goal ? '今日目标已完成。' : '今天没有其他待办。'
    p.forecast = a.future.map((f) => ({
      n: f.n,
      label: (f.n === 1 ? '明天' : f.n + ' 天后') + ' · ' + f.rows.length + ' 题到期',
      summary: [...new Set(f.rows.map((r) => r.t.name))].slice(0, 6).join('、'),
    }))
    p.outside = a.outside
    p.after = a.later.map((x) => tile(x.row.t.name + ' · ' + kind(x.row.q), x.type, 'lesson', x.row.t.id))
    p.today = a.done.map((r) => tile(r.t.name + ' · ' + kind(r.q), r.label, 'lesson', r.t.id))
    p.weak = a.trouble
      .filter((s) => s.id !== a.leader.id)
      .map((s) => tile(s.t.name, s.label, 'route', s.id))
    p.follow = !a.tasks.length && a.nextGroup ? { key: a.nextGroup.key, label: a.nextGroup.label } : null
  }
}
