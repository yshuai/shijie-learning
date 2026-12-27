let labTrack = null
const isLab = (r) => Engineering.courses.some((c) => c.id === r.cid)
function labState(c) {
  const history = records(c)
  const rows = c.questions.map((q) => ({ q, last: history.find((r) => r.qid === q.id) }))
  const ready = rows.filter((x) => x.last?.ok).length
  const next =
    active(c)?.qid ||
    rows.find((x) => x.last && !x.last.ok)?.q.id ||
    rows.find((x) => !x.last)?.q.id ||
    chooseTask(c).id
  return { rows, ready, next }
}
function labPlan() {
  const groups = Engineering.courses.map((c) => ({ c, ...labState(c) }))
  const focused =
    groups.find((g) => active(g.c)) ||
    groups.find((g) => g.rows.some((x) => x.last && !x.last.ok)) ||
    groups.find((g) => g.ready < g.rows.length) ||
    groups[0]
  return { groups, focused, total: groups.reduce((n, g) => n + g.ready, 0) }
}
function entryBand() {
  const { total, focused } = labPlan()
  return `<button class="entry row" onclick="go('lab')"><span class="inline"><span class="codeIcon">&lt;/&gt;</span><span><b>工程实战</b><span class="labMeta">TypeScript 手写练习 · AI 验收台 · 代码审核 · 微信小程序</span></span></span><span class="inline"><span class="deskOnly">已通过 ${total} / 32</span>进入实战 ${icon('arrow', 17)}</span></button>`
}
function engineeringSummary() {
  const history = db.records.filter((r) => isLab(r) && !r.repeat && !r.retry && !r.hint)
  if (!history.length) return ''
  const decisions = history.filter((r) => r.a === 0).length,
    verified = history.filter((r) => r.b === 0).length
  const sample = history.find((r) => r.a !== 0 || r.b !== 0)
  const text =
    decisions > verified
      ? '更多问题出在验收证据。先写出“旧版本应该怎样失败”，再决定测什么。'
      : decisions < verified
        ? '方案判断容易失分。试着先画出受影响的调用方，再看改动位置。'
        : '下一次评审时，先写明必须满足的条件，再考虑怎么复现。'
  return `<section class="engSummary"><div class="row"><b>工程诊断 · ${history.length} 次无提示首答</b>${sample ? btn("detail('" + sample.id + "')", '回看一题' + icon('right', 14), 'text') : ''}</div>
 <div class="metrics">${[
   ['方案判断', decisions],
   ['证据选择', verified],
 ]
   .map(
     ([t, n]) =>
       `<div>${t}　<b>${n} / ${history.length}</b><div class="bar"><i style="width:${(100 * n) / history.length}%"></i></div></div>`,
   )
   .join('')}</div><p>${text}</p></section>`
}
function lab() {
  if (labTrack) return lessonList(getCourse(labTrack))
  let { total, focused, groups } = labPlan(),
    q = task(focused.c, focused.next)
  return `<section class="labHero"><div><small>工程实战　 /　${total} / 32 已通过</small><h1>从读懂代码到独立验收</h1><p>${active(focused.c) ? '继续上次' : '推荐练习'} · ${esc(q.label)}</p>${btn("start('" + focused.c.id + "','" + q.id + "')", (active(focused.c) ? '继续练习' : '开始实战') + icon('arrow'))}</div>
 <div class="editorArt" aria-hidden="true"><div><i></i><i></i><i></i>　 review.ts</div><pre><span>type</span> Review = {
  impact: <em>string</em>
  evidence: <em>Test[]</em>
  decision: <em>"ship" | "hold"</em>
}</pre><b>${icon('check', 20)}</b></div></section>
 <div class="toolDeck">${[
   ['compiler', 'TS', '写 TypeScript', '在浏览器内做类型检查'],
   ['bench', 'AI', '运行 AI 验收', '用真实分类结果检查误判'],
   ['checklist', '✓', '我的项目验收单', '填证据并导出 Markdown'],
   ['sandbox', '↯', '故障演练', '切换架构，复现故障'],
 ]
   .map(
     ([p, m, t, d]) =>
       `<button class="tool" onclick="go('${p}')"><strong>${m}</strong><span><b>${t}</b><small>${d}</small></span>${icon('right', 17)}</button>`,
   )
   .join('')}</div>
 ${engineeringSummary()}
 <div class="sectionHead"><h2>技能路线</h2><span class="small">8 个专题 · 每题约 4 分钟</span></div>
 <div class="tracks">${groups.map(({ c, ready }, i) => `<button class="panel track" onclick="openTrack('${c.id}')"><div class="row"><span class="monogram">${c.mark}</span><span class="small">${c.tag}</span></div><h3>${c.name}</h3><p>${c.summary}</p><div class="row"><span class="bar"><i style="width:${ready * 25}%"></i></span><span class="small">${ready}/4</span>${icon('arrow', 17)}</div></button>`).join('')}</div>
 <p class="foot">每个案例先做决策，再选能证明决策的测试。通过数按每题最近一次作答统计，能力诊断只看无提示首次作答。四个独立工具不计入案例通过数。</p>`
}
function openTrack(id) {
  go('lab')
  labTrack = id
  $('app').innerHTML = lessonList(getCourse(id))
}
function backLab() {
  return btn("labTrack=null;go('lab')", icon('left', 16) + '工程实战', 'text muted')
}
function lessonList(c) {
  const { rows, ready } = labState(c)
  return `<div class="lessonList">${backLab()}${heading(c.name, c.summary, chip(ready + ' / 4 已通过'))}
 <div class="primer"><div><b>${icon('book')}　${c.reading[0]}</b><p>${c.reading[1]}</p><strong>${c.reading[3]}</strong></div><pre>${esc(c.reading[2])}</pre></div>
 <div class="logs">${rows.map(({ q, last }, i) => `<button class="log row" onclick="start('${c.id}','${q.id}')"><span class="inline"><span class="monogram">0${i + 1}</span><span><b>${q.label}</b><p class="small">${q.lang}</p></span></span><span class="inline">${active(c)?.qid === q.id ? chip('继续作答') : last ? chip(outcome(last), last.ok ? '' : 'gold') : ''}${icon('right')}</span></button>`).join('')}</div>
 ${{ ts: btn("go('compiler')", '打开 TypeScript 练习台' + icon('arrow')), accept: btn("go('bench')", '进入 AI 验收台' + icon('arrow')), arch: btn("go('sandbox')", '模拟交卷故障' + icon('arrow')), review: btn("go('checklist')", '创建项目验收单' + icon('arrow')) }[c.id] || ''}</div>`
}
function markLab(k, i) {
  if (session.phase !== 'answer') return
  session[k] = i
  document.querySelectorAll('[data-pick="' + k + '"]').forEach((el) => {
    const on = +el.dataset.n === i
    el.setAttribute('aria-pressed', String(on))
    el.classList.toggle('pickOn', on)
  })
  $('send').disabled = !valid()
  document.querySelector('.submitRow .small').textContent =
    '已选 ' + [session.a, session.b].filter((n) => n !== null).length + ' / 2'
  save()
}
function engineeringProblem(q, s, locked) {
  const pick = (k, title, list, order) =>
    `<div class="pick"><b>${title}</b>${order.map((n, i) => `<button data-pick="${k}" data-n="${n}" class="${s[k] === n ? 'pickOn' : ''}" aria-pressed="${s[k] === n}" onclick="markLab('${k}',${n})"><span>${'ABC'[i]}</span>${esc(list[n])}</button>`).join('')}</div>`
  return `<p class="scenario">${esc(q.scene)}</p><div class="snippet"><small>${esc(q.lang)}</small><pre>${esc(q.code)}</pre></div>${locked ? '' : pick('a', '01　你会怎么处理？', q.actions, s.order) + pick('b', '02　哪项证据最能验证要求？', q.checks, s.orderB) + `<label>你的审查意见 <small>选填，仅供复盘</small><textarea rows="3" maxlength="800" oninput="session.note=this.value;save()" placeholder="当……时，会导致……。建议用……复现。">${esc(s.note)}</textarea></label>`}`
}
function feedbackEvidence(q, r) {
  return `<div class="evidence">${[
    ['方案', r.a, q.actions],
    ['证据', r.b, q.checks],
  ]
    .map(
      ([title, v, items]) =>
        `<section class="${v ? 'miss' : ''}"><b>${icon(v ? 'x' : 'check', 16)} ${title} · ${v ? '待改进' : '符合'}</b><p>${esc(items[0])}</p></section>`,
    )
    .join('')}</div>`
}
function engineeringFeedback(c, q, r) {
  const next = labState(c).next
  return `<h3>${r.ok ? '本题通过' : '还有一步要核对'}</h3><p>${Engineering.grade(r.a, r.b).reason}</p>
 ${feedbackEvidence(q, r)}
 <div class="analysis"><b>影响路径</b><p>${esc(q.chain)}</p></div><p>${esc(q.why)}</p>
 <b>建议改法</b><p class="solution">${esc(q.fix)}</p>
 ${r.ok ? (next === q.id || labState(c).ready === 4 ? btn("go('lab')", '返回技能路线', 'primary wide') : btn("start('" + c.id + "','" + next + "')", '下一案例' + icon('arrow'), 'primary wide')) : btn("start('" + c.id + "','" + q.id + "',true)", '原题重试', 'primary wide')}
 ${btn("openTrack('" + c.id + "')", '查看本专题', 'outline wide')}${btn("detail('" + r.id + "')", '查看审查记录', 'text wide')}`
}
