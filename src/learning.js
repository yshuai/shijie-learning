// Textbook navigation and adaptive reviews live next to the existing courses.
// This renderer is stateless. Academy owns the archive and event handlers.
function learningViews(S, d, v, ui) {
  const { link, act, pill, bar, title, panel, card, section, glyph, basic, lead } = ui
  const number = (i) => `<span class="acNumber">${String(i + 1).padStart(2, '0')}</span>`
  const goal = (key, text = '按此目标排课', css = 'btn primary') =>
    d.focus === key
      ? link('plan', '查看今日任务' + icon('arrow', 16), css)
      : act('focus:' + key, text, css)
  const count = (ids) => ids.filter((id) => v.progress[id].pass).length
  const progress = (ids) =>
    `<span class="acProgress">${bar(count(ids), ids.length, '已通过')}${count(ids)} / ${ids.length} 通过</span>`
  const targetUrl = (key) => {
    const [kind, id] = key.split('-')
    return kind === 'chapter'
      ? 'term/' + S.chapters[id].termId
      : kind === 'topic'
        ? 'lesson/' + id
        : kind + '/' + id
  }
  const semesterGuide =
    '初中参考人教版、统编版与课标选编。物理从八年级开始，化学从九年级开始。高中必修、选择性必修与总复习按建议进度分学期，可直接选册或选章。'
  const bookName = (t) => (t.book === t.label ? '' : t.book)
  const levelName = (stage) => (stage === 'junior' ? '初中' : '高中')
  const destination = (x) => (x.unit ? x.label + ' · ' + S.unit[x.unit].name : x.label + ' · 全科')
  function gradeLinks(stage) {
    return `<div class="acSemesters ac-${stage}">${Object.values(S.grades)
      .filter((g) => g.stage === stage)
      .map((g) => {
        const info = S.report(d, g.id)
        return link(
          'grade/' + g.id,
          `<b>${g.label}</b><small>${g.terms.length} 科 · ${info.list.length ? (info.full ? '已摸底' : '已测 ' + info.list.length + ' 科') : g.topics.length + ' 个知识点'}</small>`,
          'acSemester',
        )
      })
      .join('')}</div>`
  }
  function school() {
    const ids = Object.keys(d.scans)
    const recent =
      ids.length && S.terms[S.chapters[ids.sort((x, y) => d.scans[y].at - d.scans[x].at)[0]].termId]
    return (
      title('按教材选课', semesterGuide, link('plan', icon('calendar', 18) + '我的路线')) +
      (d.focus
        ? card(
            targetUrl(d.focus),
            '当前目标 · ' + S.groups[d.focus].label,
            '查看教材位置或切换目标',
            glyph('target'),
          )
        : recent
          ? card('term/' + recent.id, '上次摸底 · ' + destination(recent), recent.book, glyph('history'))
          : '') +
      ['junior', 'senior']
        .map(
          (stage) =>
            section(
              levelName(stage) + '学期',
              link('track/' + stage, '按学科浏览' + icon('right', 16), 'acInline'),
            ) + gradeLinks(stage),
        )
        .join('') +
      `<div class="acSpace">${panel('不知道从哪一章开始？', '选一个学期做全科摸底，每科一题。也可以只选一科，按章节逐题摸底。两份报告共用相同题目的结果。')}</div>`
    )
  }
  function termCard(id, all = false) {
    const t = S.terms[id],
      u = S.unit[t.unit]
    const info = S.report(d, id)
    const name = all ? u.name : t.label
    const mark = info.full
      ? '摸底已完成'
      : info.list.length
        ? '摸底 ' + info.list.length + '/' + t.chapters.length
        : ''
    return link(
      'term/' + t.id,
      `<span class="acStretch"><b>${name}${mark ? ' ' + pill(mark) : ''}</b><small>${esc(bookName(t))} · ${t.chapters.length} 章</small>${progress(t.topics)}</span>${icon('right')}`,
      'acLink',
    )
  }
  function surveyButton(t) {
    const info = S.report(d, t.id)
    return link(
      'scan/' + t.id,
      icon('target', 18) +
        (info.full
          ? '查看摸底报告'
          : (info.list.length ? '继续摸底' : t.unit ? '章节摸底' : '全科摸底') +
            ' · ' +
            (info.list.length ? info.list.length + '/' : '') +
            t.chapters.length +
            ' 题'),
      'btn primary',
    )
  }
  function header(t, heading, sub) {
    return `<div class="acBanner ac-${t.stage}"><div>${title(heading, sub)}<div class="acActions">${surveyButton(t)}${goal(t.target, t.unit ? '按本册排课' : '按全科排课', 'btn outline')}</div></div>${subjectArt(t.stage)}</div>`
  }
  function grade(g) {
    return (
      lead('school', '按教材选课') +
      header(
        g,
        g.label,
        g.terms.length +
          ' 门学科 · ' +
          g.topics.length +
          ' 个知识点。先抽测各科，或选一本教材逐章摸底。',
      ) +
      section('选择学科', pill(count(g.topics) + ' 个知识点已通过')) +
      `<div class="acGrid">${g.terms.map((id) => termCard(id, true)).join('')}</div>`
    )
  }
  function unit(u) {
    const tr = S.track[S.parent(u.id)]
    return (
      lead('track/' + tr.id, tr.name) +
      title(levelName(tr.id) + u.name, u.goal, goal('unit-' + u.id, '按这门课排课')) +
      `<div class="acGrid">${S.termsOf[u.id].map((id) => termCard(id)).join('')}</div><p class="acMeta">${semesterGuide}</p>`
    )
  }
  function term(t) {
    const u = S.unit[t.unit],
      info = S.report(d, t.id)
    const statuses = new Map(info.list.map((r) => [r.c.id, r]))
    return (
      lead('grade/' + t.grade, t.label) +
      header(
        t,
        destination(t),
        t.book +
          ' · ' +
          t.chapters.length +
          ' 章 · ' +
          t.topics.length +
          ' 个知识点' +
          (t.stage === 'senior' ? '。学期为建议进度。' : ''),
      ) +
      section('章节目录', link('unit/' + t.unit, u.name + '全部分册' + icon('right', 15), 'acInline')) +
      `<div class="acChapters">${t.chapters
        .map((id) => {
          const c = S.chapters[id],
            r = statuses.get(id)
          return `<section class="acChapter"><header><div><h3>${esc(c.name)}</h3><small>${r ? '摸底 · ' + r.label + ' · ' : ''}${count(c.topics)}/${c.topics.length} 通过</small></div>${goal(c.target, '按本章学', 'btn outline')}</header>
          ${c.topics
            .map((tid) => {
              const p = v.progress[tid]
              return `<div class="acLessonLine">${link('lesson/' + tid, `<span>${esc(S.topic[tid].name)}</span>${icon('right', 16)}`, 'acInline')}<small>${p.next.ready ? '复习到期' : p.verified ? '新题已验证' : p.stable ? '轮换巩固' : p.pass ? '已通过' : p.score + ' / 2 必练层通过'}</small></div>`
            })
            .join('')}</section>`
        })
        .join('')}</div>`
    )
  }
  function scan(t) {
    const info = S.report(d, t.id),
      n = t.chapters.length,
      c = info.next
    const back = lead((t.unit ? 'term/' : 'grade/') + t.id, destination(t))
    if (c)
      return `${back}${title(t.unit ? '章节摸底' : '全科摸底', '第 ' + (info.list.length + 1) + ' / ' + n + ' 题 · ' + S.locationOf(c.id))}
      <div class="acSplit"><form class="acPaper" id="acScan" data-survey="${t.id}" aria-labelledby="acScanQuestion">
      ${bar(info.list.length, n, '摸底进度')}<fieldset><legend id="acScanQuestion">${esc(c.ask)}</legend>
      ${S.shuffle(c.options)
        .map(
          (o, i) =>
            `<div class="acOption"><input type="radio" name="answer" id="sc${i}" value="${esc(o)}" required><label for="sc${i}">${esc(o)}</label></div>`,
        )
        .join('')}
      </fieldset><div class="acCheck"><input type="checkbox" name="sure" id="acScanSure"><label for="acScanSure">我很有把握</label></div>
      <div class="acActions"><button type="submit" class="btn primary">${info.list.length + 1 === n ? '提交并查看报告' : '提交并继续'}</button>${act('defer:' + t.id, '暂时不会，跳过', 'btn text')}</div></form>
      <aside class="acStack">${panel('边测边安排', '每次提交或跳过都会保存，并将「' + destination(t) + '」设为学习目标。摸底不计入每日题数。全部答完后可看解析。')}${info.list.length ? link('plan', '先看当前路线') : ''}</aside></div>`
    const sorted = info.list.slice().sort((a, b) => a.rank - b.rank)
    const nWeak = sorted.filter((r) => r.rank < 2).length
    return `${back}${title(destination(t) + ' · 摸底报告', '答对 ' + info.right + ' / ' + n + ' 题，答错 ' + nWeak + ' 题，跳过 ' + (n - info.right - nWeak) + ' 题。每题只代表该章抽查的知识点。', act('rescan:' + t.id, '重新摸底'))}
      <div class="acActions acSpace">${goal(t.target, '用这份报告排课')}${link('plan', '我的路线', 'btn text')}</div>
      <div class="acGrid">${sorted
        .map(
          ({
            c,
            e,
            rank,
            label,
          }) => `<article class="acPaper"><small>${esc(S.locationOf(c.id))}</small><div class="acActions"><b>${esc(S.topic[c.id].name)}</b>${pill(label, rank < 3)}</div>
      <h3>${esc(c.ask)}</h3><p>你的答案　${esc(e.input || '跳过')}</p>${rank < 3 ? '<b class="acCorrect">参考答案　' + esc(c.options[0]) + '</b>' : ''}<p>${esc(c.why)}</p>${link('route/' + c.id, '查看前置与路线' + icon('right', 16), 'acInline')}</article>`,
        )
        .join('')}</div>`
  }
  function path(p) {
    return `<section class="acPaper acRoute" id="acPlanPath" tabindex="-1"><h2>${esc(p.leader.t.name)} · 学习路线</h2><p>${esc(p.missing.length ? '有 ' + p.missing.length + ' 个前置知识需要回看。' : p.untested.length ? '有 ' + p.untested.length + ' 个前置知识待确认。' : '当前没有需要补练的前置信号。')} 依据会随作答更新。</p>
      <ol class="acPath">${p.path
        .map(
          ({
            s,
            parent,
            base,
            blocked,
          }) => `<li class="${s.risk ? 'acAtRisk' : s.clear ? 'acReady' : ''}">
      <small>${base ? (s.clear ? '已有依据' : s.risk ? '建议补练' : '待确认') + ' · ' + esc(S.locationOf(s.id)) : '目标知识 · ' + esc(S.locationOf(s.id))}</small>
      ${link('lesson/' + s.id, esc(s.t.name) + icon('right', 16), 'acInline')}
      <small>${esc(s.label)}${blocked ? ' · 等前置复测' : s.issue && s.issue.wait ? ' · 明天复测' : ''}</small>
      ${parent ? '<small>用于「' + esc(S.topic[parent].name) + '」</small>' : ''}</li>`,
        )
        .join('')}</ol></section>`
  }
  const task = (x, i) =>
    link(
      'quiz/' + x.row.q.id,
      `${number(i)}<span class="acStretch"><small>${esc(S.locationOf(x.row.t.id))}</small><b>${esc(x.row.t.name)} · ${basic(x.row.q)}</b><span class="acKind">${x.type}${x.conditional ? ' · 随前题调整' : ''}</span><small>${esc(x.reason)}</small></span>${icon('right')}`,
      'acLink acTask',
    )
  function route(t) {
    const p = S.plan(d, v, t.id)
    return `${lead('lesson/' + t.id, '返回知识点')}${title(t.name, '预览这节课的先修关系。只有选择排课才会更改当前目标。', goal('topic-' + t.id, '专练这个知识点'))}
      <div class="acSplit">${path(p)}<aside class="acStack">${p.pool[0] ? task(p.pool[0], 0) : panel('等待复习', '今天已经练过，先看讲解，等复习到期后再独立检验。')}${link('lesson/' + t.id, '查看讲解与例题')}${t.chapter ? link('term/' + S.chapters[t.chapter].termId, '回教材目录') : ''}</aside></div>`
  }
  function future(p) {
    if (!p.future.length) return ''
    const labels = Array.from({ length: 7 }, (_, i) => {
      const when = new Date((v.today + i + 1) * 86400000)
      const rows = p.future.find((x) => x.n === i + 1)?.rows || []
      return `<div class="${rows.length ? 'acHasDue' : ''}"><small>${i ? when.getUTCMonth() + 1 + '/' + when.getUTCDate() : '明天'}</small><b>${rows.length || '·'}</b></div>`
    })
    return `<section class="acPaper"><h2>已安排的复习日期</h2><small>每个已练的难度层独立排期，到期时优先换一道新题。</small><div class="acForecast">${labels.join('')}</div>
    ${p.future.map((x) => `<details><summary>${x.n === 1 ? '明天' : x.n + ' 天后'} · ${x.rows.length} 题到期</summary>${[...new Set(x.rows.map((r) => r.t.id))].map((id) => link('lesson/' + id, esc(S.topic[id].name), 'acInline')).join(' ')}</details>`).join('')}</section>`
  }
  function outlook() {
    const calendar = S.outlook(d)
    const total = calendar.reduce((count, entry) => count + entry.list.length, 0)
    const reviews = calendar.reduce((count, entry) => count + entry.reviews, 0)
    function forecastTask({ id, type, review }) {
      const t = S.topic[S.parent(id)]
      return `<div class="acLessonLine">${link('lesson/' + t.id, esc(t.name) + ' · ' + basic(S.item[id]), 'acInline')}<small>${type}${review && type === '补前置' ? ' · 到期复习' : ''} · ${esc(S.unit[S.parent(t.id)].name)}</small></div>`
    }
    function forecastDay({ n, at, list, reviews }) {
      const when = new Date(at)
      const name =
        (n === 1 ? '明天 · ' : '') +
        (when.getMonth() + 1) +
        ' 月 ' +
        when.getDate() +
        ' 日 · 周' +
        '日一二三四五六'[when.getDay()]
      const count = list.length ? list.length + ' 题 · 复习 ' + reviews + ' 题' : '暂无任务'
      return `<details class="acPaper acOutlook"${n === 1 ? ' open' : ''}><summary>${name}　${count}</summary>
         ${list.length ? list.map(forecastTask).join('') : '<p>当前目标当天没有待办。可以休息，或选择其他章节。</p>'}</details>`
    }
    return `${lead('plan', '返回今日任务')}${title('未来 7 天学习安排', v.plan.title + ' · 每天最多 ' + d.goal + ' 题', link('settings', '调整每日题量', 'btn outline'))}
      <section class="acPaper"><h2>预计练习 ${total} 题次，其中复习 ${reviews} 题次</h2>
      <p>假设从今天起每天按首轮安排顺利完成，未用提示的题都独立答对。下面从明天起算，点日期查看题目。预览不写入进度，实际任务会按新答案调整。</p></section>
      <div class="acStack acSpace">${calendar.map(forecastDay).join('')}</div>`
  }
  function plan() {
    const p = v.plan,
      date = new Date()
    const controls = `<div class="acActions">${link('anki','Anki 双向复习')}${link('outlook', icon('calendar', 16) + '未来 7 天安排', 'btn outline')}${link('school', '按教材选课')}${link('settings', '每日题量', 'btn text')}</div>`
    const flags = p.trouble.filter((s) => s.id !== p.leader.id)
    return `${title('我的学习路线', date.getMonth() + 1 + ' 月 ' + date.getDate() + ' 日 · 根据摸底与练习自动更新', controls)}
    ${AnkiLoop.enabled()?'<div class="acPaper"><b>先回想 · Anki 到期 '+AnkiLoop.due()+' 张</b><p>按上次同步统计。在 Anki 完成到期卡，再来做下面的新题。卡片不占课程题数。</p>'+link('anki','同步与查看证据')+'</div>':''}
    <section class="acPlanHead"><div><small>当前学习目标</small><h2>${esc(p.title)}</h2>
      <div class="acActions">${d.focus ? link(targetUrl(d.focus), '查看选课', 'acInline') : link('diagnostic', '入门摸底', 'acInline')}${d.focus || d.scope ? act('unfocus', '恢复全部方向', 'btn text') : ''}</div></div>
      <div class="acPlanStat"><b>今天已练 ${p.done.length} / ${d.goal} 题</b>${bar(p.done.length, d.goal, '今日进度')}<small>目标范围内已通过 ${p.passed} / ${p.total} 个知识点</small></div>
    </section>
    <div class="acSplit acSpace"><div class="acStack">
      <div class="acPaper acTodayHead"><h2>${p.tasks.length ? '今日任务 · ' + p.tasks.length + ' 题' : p.done.length >= d.goal ? '今日目标已完成' : '今天可以先到这里'}</h2><p>${esc(p.leader.t.name)} · ${esc(p.leader.label)}</p><small>${esc(p.message)}</small><div class="acActions">
      ${p.tasks[0] ? link('quiz/' + p.tasks[0].row.q.id, '开始练习' + icon('arrow', 17), 'btn primary') : p.nextGroup ? goal(p.nextGroup.key, '接着学 · ' + esc(p.nextGroup.label)) : link('review', '查看全部复习')}${act('inspect', '看前置依据', 'btn text')}</div>
      </div>
      ${p.tasks.map(task).join('')}
      ${v.totalWrong ? link('island', '按错题自动换题 · 额外练习', 'btn outline') : ''}
      ${p.done.length ? `<details class="acPaper"><summary>今天已练 · ${p.done.length} 道不同题目</summary>${p.done.map((r) => `<div class="acLessonLine">${link('lesson/' + r.t.id, esc(r.t.name) + ' · ' + basic(r.q), 'acInline')}<small>${r.label}</small></div>`).join('')}</details>` : ''}
      ${p.later.length ? `<details class="acPaper"><summary>后续候选 · 随答题调整</summary>${p.later.map((x) => `<div class="acLessonLine">${link('lesson/' + x.row.t.id, esc(x.row.t.name) + ' · ' + basic(x.row.q), 'acInline')}<small>${x.type}</small></div>`).join('')}</details>` : ''}
    </div><aside class="acStack">${path(p)}${future(p)}
      ${flags.length ? `<details class="acPaper"><summary>其他待补知识 · ${flags.length} 个</summary>${flags.map((s) => `<div class="acLessonLine">${link('route/' + s.id, esc(s.t.name), 'acInline')}<small>${esc(s.label)}</small></div>`).join('')}</details>` : ''}
      ${p.outside ? link('review', '范围外还有 ' + p.outside + ' 道到期题') : ''}
      <details class="acPaper"><summary>任务怎样安排？</summary><p>先处理有错答或提示记录的知识和到期复习，再练未完成内容。没有证据的前置知识先试一题，已有独立答对证据时不再往前追溯。</p><p>同一天同一道题只算一次，所有方向共用每日题数。摸底不计入题数。当天错题和提示题次日优先换同层新题，原题订正不增加复习间隔。基础、迁移各独立答对一题即可通过，挑战选做。</p></details>
    </aside></div>`
  }
  return { school, grade, unit, gradeLinks, term, scan, path, plan, outlook, route, goal }
}
