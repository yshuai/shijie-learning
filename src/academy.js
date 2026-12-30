// Hash routes keep lessons linkable in a single, offline-capable HTML file.
// Only stable content IDs enter routes. Notes and responses stay in storage.
const Academy = (() => {
  const S = Study
  let d = S.blank(),
    v,
    learn,
    quiz,
    truth,
    storageWarning = '',
    incoming = null,
    historyLimit = 25,
    reasonFilter = '',
    showSignals = false,
    essayId = '',
    proofId = ''
  let sourceUnreadable = false,
    lastStored = null,
    conflict = false
  try {
    const raw = localStorage.getItem(S.key)
    lastStored = raw
    if (raw) {
      try {
        d = S.validate(JSON.parse(raw))
      } catch {
        sourceUnreadable = true
        storageWarning = '原档案无法读取，已保留原文件。你可以先下载原数据，或到档案页导入有效备份。'
      }
    }
  } catch {
    storageWarning = '当前无法访问本地存储，请在关闭页面前导出学习档案。'
  }
  function conflictWarning() {
    conflict = true
    storageWarning =
      '其他标签页更新了档案。本页已暂停写入，以免覆盖进度。请先在档案页导出本页记录，再刷新读取最新档案。'
    const area = document.getElementById('acWarning')
    if (area) area.textContent = storageWarning
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== S.key) return
    try {
      const raw = localStorage.getItem(S.key)
      if (raw === lastStored || sourceUnreadable || conflict) return
      if (page === 'academy') {
        conflictWarning()
        return
      }
      d = raw ? S.validate(JSON.parse(raw)) : S.blank()
      lastStored = raw
      quiz = null
      incoming = null
      truth = null
      proofId = ''
      essayId = ''
    } catch {
      conflictWarning()
    }
  })
  function persistStudy() {
    if (sourceUnreadable || conflict) return
    try {
      if (localStorage.getItem(S.key) !== lastStored) {
        conflictWarning()
        return
      }
      const next = JSON.stringify(d)
      if (next !== lastStored) {
        localStorage.setItem(S.key, next)
        lastStored = next
      }
      storageWarning = ''
    } catch {
      storageWarning = '无法写入本机，请及时导出档案。'
      const area = document.getElementById('acWarning')
      if (area) area.textContent = storageWarning
      toast(storageWarning)
    }
  }
  const url = (route = '') => '#academy' + (route ? '/' + route : '')
  const link = (path, label, css = 'btn outline') => `<a href="${url(path)}" class="${css}">${label}</a>`
  const act = (key, label, css = 'btn outline', extra = '') =>
    `<button type="button" data-school="${key}" class="${css}" ${extra}>${label}</button>`
  const pill = (value, warm = false) => `<span class="acTag ${warm ? 'acGold' : ''}">${value}</span>`
  const bar = (n, total, title) =>
    `<progress aria-label="${title}" max="${total}" value="${Math.min(n, total)}"></progress>`
  const title = (value, body = '', aside = '') =>
    `<div class="acHeader"><div><h1 tabindex="-1">${esc(value)}</h1>${body ? `<p>${esc(body)}</p>` : ''}</div>${aside}</div>`
  const panel = (name, text, warm = false) =>
    `<section class="acTip ${warm ? 'acGold' : ''}"><h3>${esc(name)}</h3><p>${esc(text)}</p></section>`
  const card = (route, name, sub, tile = '', end = '') =>
    link(
      route,
      `${tile}<span class="acStretch"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${end}${icon('right')}`,
      'acLink',
    )
  const section = (name, after = '') => `<div class="acRow"><h2>${name}</h2>${after}</div>`
  const meta = (n, label) => `<div class="acStat"><b>${n}</b><small>${label}</small></div>`
  const glyph = (name, css = '') => `<span class="acGlyph ${css}">${icon(name, 22)}</span>`
  const basic = S.kind
  const search = (label, hint) =>
    `<search><label for="acSearch">${label}</label><input type="search" id="acSearch" name="query" placeholder="${hint}" autocomplete="off"></search>`
  const lead = (path, label) => link(path, icon('left', 17) + esc(label), 'acBack')
  const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id)
  function covers(compact = false) {
    return `<div class="acCovers">${S.tracks
      .map((tr) =>
        link(
          'track/' + tr.id,
          `<span><b>${tr.name}</b><small>${tr.units.length} 单元<span class="acDot"> · </span>${tr.units.reduce((n, u) => n + u.topics.length, 0)} 知识点</small>
  ${compact ? '' : `<span class="acDone">${tr.units.filter((u) => v.stats[u.id].done).length} 单元达标</span>`}</span>${subjectArt(tr.id)}`,
          'acTrack ac-' + tr.id,
        ),
      )
      .join('')}</div>`
  }
  function entrance() {
    const stats = S.view(d)
    return `<section class="acEntrance" aria-label="系统课程"><div class="sectionHead"><h2>系统课程</h2>${link('', (stats.due.length ? stats.due.length + ' 题到期 · ' : '') + '进入课程' + icon('right', 16), 'btn text muted')}</div>${covers(true)}<div class="acLaunch">${link('town',icon('home',18)+'双人小镇','acInline')}${link('island', icon('layers',18)+'积木岛 · 变式练习','acInline')}${link('school', icon('book', 18) + '按教材选课', 'acInline')}${link('plan', icon('calendar', 18) + '今日任务 · ' + stats.seen + '/' + d.goal, 'acInline')}</div></section>`
  }
  function hub() {
    const p = v.plan,
      first = p.tasks[0],
      r = v.next,
      atGoal = v.seen >= d.goal
    const target = !first
      ? 'plan'
      : r.ready || first.type === '确认前置' || v.progress[r.t.id].touched
        ? 'quiz/' + r.q.id
        : 'lesson/' + r.t.id
    const path = esc(p.title)
    return `${title('系统课程', '', link('settings', icon('settings') + '档案与计划'))}
   <div class="acHero"><div><div class="acKicker">${first ? first.type + '　/　' + r.tr.name + ' · ' + r.u.name : '学习进度'}</div>
   <h2>${first ? r.t.name : atGoal ? '今日目标已完成' : '今天可以先到这里'}</h2>
   <p>${first ? esc(r.t.chapter ? first.reason : r.ready ? '先从记忆中找回方法，答题后再看解析。' : r.u.goal) : esc(p.message)}</p>
   ${link(target, (!first ? '我的学习路线' : r.ready ? '开始复习' : first.type === '确认前置' ? '确认前置知识' : v.progress[r.t.id].touched ? '继续练习' : '开始学习') + icon('arrow'), 'btn primary')}</div>
   <aside><b>${atGoal ? '完成今日目标' : '今日进度'} · ${path}</b><div><strong>${v.seen}</strong> / ${d.goal} 题</div>${bar(v.seen, d.goal, '今日进度')}
   ${link('review', `${v.due.length} 道到期　·　${v.repairs.length} 道待巩固 ${icon('right', 16)}`, 'acInline')}</aside></div>
   <div class="acGrid acSpace">${card('school', '按教材选课', '选年级、学期与学科，按章摸底', glyph('book', 'ac-junior'))}${card('plan', '我的路线与今日任务', p.tasks.length ? '今天还可做 ' + p.tasks.length + ' 题 · 查看安排原因' : '查看前置知识与复习日历', glyph('calendar', 'acGold'))}</div>
   ${link('anki',AnkiLoop.enabled()?'Anki · '+esc(AnkiLoop.summary()):'连接 Anki · 根据回想安排练习')}
   ${sudokuEntry()}
   <div class="acSpace">${card('town','溪湾镇 · 双人经营','互出图纸、搭积木、看验收报告。两人一起经营小镇。',glyph('home','acGold'))}</div>
   <div class="acSpace">${card('island','积木岛 · 变式练习','我的错题自动换题  /  四年级  /  小升初 · 用积木搭一座岛',glyph('layers','acGold'))}</div>
   ${section('按方向学习', link('search', icon('list', 17) + '搜索知识点', 'btn text'))}${covers()}
   <div class="acSpace">${card('diagnostic', '入门摸底', '每个单元一题，找到适合自己的学习起点', glyph('target'))}</div>
   ${section('思考练习')}
   <div class="acGrid">${card('proofs', '真值表实验室', '找出推理反例 · 完成 ' + d.proofs.length + ' / ' + S.data.proofs.length, glyph('layers'))}${card('essays', '哲学短论', '讨论困境，用四项量表检查自己的论证', glyph('edit', 'acGold'))}</div>
   ${section('我的记录', link('review', '查看复习清单' + icon('right', 16), 'btn text'))}
   <div class="acStats">${meta(v.pass, '通过知识点')}${meta(v.verified, '双层新题验证')}${meta(v.stable, '隔日巩固')}${meta(v.challenge, '挑战通过')}</div>
   <div class="acSpace">${card('week', '近 7 天学习报告', '对比换新题、错后复测与旧题轮换的独立表现', glyph('history'))}</div>
   <div class="acGet"><p>安装 Android 应用，或将网页课程保存到这台设备。</p>${link('install', icon('down') + '下载与离线使用')}</div>`
  }
  function install() {
    return lead('', '系统课程') + title('下载与离线使用') + OfflineStudy.view()
  }
  function diagnostic() {
    return `${lead('', '系统课程')}${title('入门摸底', '每个单元单独抽查一个知识点。可以跳过或中途离开，全部完成后再看解析。')}
   ${card('school', '按教材摸底', '初高中按学期抽测各科，也可以按学科逐章测。', glyph('book'))}
   <div class="acSpace">${panel('我该从哪里开始？', '根据作答和把握程度，优先推荐有把握却答错的内容。每个方向保留最近一轮。摸底不计入每日题数或正式达标。')}</div>
   <div class="acGrid acSpace">${S.tracks
     .map((tr) => {
       const info = S.diagnostic(d, tr.id)
       return card(
         'check/' + tr.id,
         tr.name,
         info.full
           ? '查看报告 · 答对 ' + info.right + ' / ' + info.at
           : info.at
             ? '继续摸底 · 已答 ' + info.at + ' / ' + tr.units.length
             : tr.units.length + ' 道独立摸底题',
         glyph('target', 'ac-' + tr.id),
       )
     })
     .join('')}</div>`
  }
  function check(tr) {
    const id = tr.id,
      info = S.diagnostic(d, id),
      n = tr.units.length
    if (!info.full) {
      const u = info.next
      return `${lead('diagnostic', '入门摸底')}${title(tr.name + ' · ' + u.name, '第 ' + (info.at + 1) + ' / ' + n + ' 题')}
       <div class="acSplit"><form id="acProbe" data-track="${id}" class="acPaper" aria-labelledby="acProbeQuestion">
        ${bar(info.at, n, '答题进度')}
        <fieldset><legend id="acProbeQuestion">${esc(u.check.ask)}</legend>
         ${S.shuffle(u.check.options)
           .map(
             (o, i) =>
               `<div class="acOption"><input type="radio" name="answer" id="probe${i}" value="${esc(o)}" required><label for="probe${i}">${esc(o)}</label></div>`,
           )
           .join('')}
        </fieldset>
        <div class="acCheck"><input type="checkbox" name="sure" id="acProbeSure"><label for="acProbeSure">我很有把握</label></div>
        <div class="acActions"><button class="btn primary" type="submit">${info.at + 1 === n ? '提交并查看报告' : '提交并继续'}</button>${act('skip:' + id, '暂时不会，跳过', 'btn text')}</div>
       </form>
       <aside>${panel('从真实起点出发', '提交后自动保存，全部完成才显示解析。跳过会列入复习建议，摸底不计入每日题数或练习达标。')}</aside></div>`
    }
    const weak = info.list.find((r) => r.rank < 4)
    return `${lead('diagnostic', '入门摸底')}${title(tr.name + ' · 摸底报告', '按复习优先级排列。每个单元只抽查一个点，结果仅供选择起点。', act('again:' + id, '重新摸底'))}
     <div class="acStats">${meta(info.right + '/' + n, '答对')}${meta(info.blind, '有把握却答错')}${meta(info.skip, '暂时不会')}${meta(info.list.filter((r) => r.rank === 3).length, '答对但没把握')}</div>
     <div class="acActions acSpace">${act('study-track:' + id, '按本次摸底排课', 'btn primary')}${weak ? link('route/' + weak.t.id, '查看前置 · ' + weak.t.name) : ''}</div>
     ${weak ? `<div class="acSpace">${card('lesson/' + weak.t.id, '优先看 · ' + weak.t.name, weak.u.name + ' · ' + weak.label, glyph('target', 'acGold'))}</div>` : section('逐题回看')}
     <div class="acGrid">${info.list
       .map(
         (
           r,
         ) => `<article class="acPaper"><div class="acActions"><b>${r.u.name}</b>${pill(r.label, !r.ok)}</div><h3>${esc(r.q.ask)}</h3>
      <p>你的答案　${esc(r.e.input || '跳过')}</p>${r.ok ? '' : '<b class="acCorrect">参考答案　' + esc(r.q.options[0]) + '</b>'}
      <p>${esc(r.q.why)}</p>${link('lesson/' + r.t.id, '练习 · ' + r.t.name + icon('right', 16), 'btn text')}</article>`,
       )
       .join('')}</div>`
  }
  function trackPage(tr) {
    const pinned = d.scope === tr.id && !d.focus
    return `${lead('', '系统课程')}<div class="acBanner ac-${tr.id}"><div>${title(tr.name, tr.intro)}
   <div class="acActions">${act('scope:' + tr.id, pinned ? '已优先推荐 · 取消' : '设为首页推荐方向', 'btn outline')}${link(tr.id === 'logic' ? 'proofs' : tr.id === 'philosophy' ? 'essays' : 'search', tr.id === 'logic' ? '真值表实验室' : tr.id === 'philosophy' ? '哲学短论' : '搜索知识点', 'btn text')}</div></div>${subjectArt(tr.id)}</div>
   ${S.data.semesters[tr.id] ? section('按学期学习', link('school', '教材总览', 'acInline')) + learn.gradeLinks(tr.id) : ''}
   ${section('课程目录', link('check/' + tr.id, icon('target', 16) + (S.diagnostic(d, tr.id).full ? '查看摸底报告' : '入门摸底'), 'btn text'))}<div class="acGrid">${tr.units
     .map((u, i) => {
       const s = v.stats[u.id]
       return link(
         'unit/' + u.id,
         `<span class="acNumber">${String(i + 1).padStart(2, '0')}</span><span class="acStretch"><b>${u.name}</b><small>${u.goal}</small><span class="acProgress">${bar(s.pass, u.topics.length, '通过知识点')}${s.pass}/${u.topics.length} ${s.done ? '已达标' : '通过'}</span></span>${icon('right')}`,
         'acLink',
       )
     })
     .join('')}</div>
   ${['junior', 'senior'].includes(tr.id) ? '<p class="acMeta">本期按学科精选复习重点，尚未覆盖整套教材。</p>' : ''}`
  }
  function unitPage(u) {
    if (S.termsOf[u.id]) return learn.unit(u)
    const tr = S.track[S.parent(u.id)],
      status = v.stats[u.id]
    return `${lead('track/' + tr.id, tr.name)}${title(u.name, u.goal, pill(status.done ? '单元已达标' : status.pass + ' / ' + u.topics.length + ' 通过'))}
  <div class="acSplit"><div class="acStack">
  ${u.topics
    .map((t, i) => {
      const s = v.progress[t.id]
      return card(
        'lesson/' + t.id,
        t.name,
        s.score +
          ' / 2 必练层通过' +
          (s.next.ready ? ' · 复习到期' : s.verified ? ' · 新题已验证' : s.stable ? ' · 轮换巩固' : ''),
        `<span class="acNumber">${i + 1}</span>`,
        s.pass ? pill('已通过') : '',
      )
    })
    .join('')}</div><aside class="acStack">
   ${panel('怎样算达标？', '基础题和迁移题都独立答对，才通过一个知识点。本单元至少通过 ' + status.target + ' 个知识点，达到 80% 的练习目标。')}
   ${tr.id === 'logic' ? card('proofs', '试着找一个反例', '进入真值表实验室', glyph('layers')) : tr.id === 'philosophy' ? card('essays', '写一段哲学短论', '先为对方的立场辩护', glyph('edit', 'acGold')) : ''}
   ${link('review', '查看复习记录' + icon('right', 16))}
   </aside></div>`
  }
  function practiceLink(s, css = 'btn outline') {
    const move = S.step(s)
    return link('quiz/' + move.id, icon(s.ready ? 'calendar' : 'refresh', 17) + move.label, css)
  }
  function ladder(t) {
    const p = v.progress[t.id]
    return `<section class="acPaper acLadder" aria-label="分层练习">
     <header><h2>分层练习</h2>${pill(p.verified ? '新题已验证' : '已练 ' + p.touched + ' / ' + t.items.length)}</header>
     <p>${S.mastery(p)}</p>
     ${p.bands
       .map((s) => {
         const desc = ['辨认规则', '换情境应用', '综合推理 · 选做'][s.tier - 1]
         const recommended = s.ready || (!s.anchor && p.next === s)
         return `<div class="acLevel">
         <h3 id="acTier${s.tier}">${s.name}<small>${desc}</small></h3>
         ${s.anchor ? `<p class="acState${s.repair ? ' acAttention' : ''}">${s.label}</p>` : ''}
         <div role="group" aria-labelledby="acTier${s.tier}" class="acSlots">${s.forms
           .map((r) => {
             const x = S.variant(r)
             const pick = recommended && r === s.next
             return `<a class="acSlot ${pick ? 'acPick' : x.reserved ? 'acReserved' : ''}" href="${url('quiz/' + x.id)}" aria-label="${s.name}题，变式 ${x.form}，${x.format}，${x.status}${pick ? '，推荐' : ''}">
             <b>${x.form} · ${x.format}</b><small>${pick && !s.ready ? '从这里开始' : x.status}</small></a>`
           })
           .join('')}</div>
         ${s.wait ? practiceLink(s, 'acInline') : ''}
       </div>`
       })
       .join('')}
     <small>每层 4 道变式。答错或用提示后，今天可订正，明天换题复测。留一题到期再做，便于检验是否真会了。</small></section>`
  }
  function lesson(t) {
    const u = S.unit[S.parent(t.id)],
      saved = d.marks.includes(t.id)
    d.current = t.id
    persistStudy()
    const c = S.chapters[t.chapter]
    return `${lead(c ? 'term/' + c.termId : 'unit/' + u.id, c ? '教材目录 · ' + u.name : u.name)}${title(t.name, c ? S.locationOf(t.id) : '第 ' + (u.topics.indexOf(t) + 1) + ' / ' + u.topics.length + ' 节', act('bookmark:' + t.id, (saved ? icon('check') : icon('plus')) + (saved ? '已收藏' : '收藏知识点'), 'btn outline', 'aria-pressed="' + saved + '"'))}
   ${c ? `<div class="acActions acSpace">${link('route/' + t.id, icon('layers', 18) + '查看前置与路线')}${learn.goal('topic-' + t.id, '按此知识点排课', 'btn text')}</div>` : ''}
   <div class="acSplit acLessonSplit"><article class="acPaper">
   <p class="acLesson">${esc(t.lesson)}</p>${panel('看个例子', t.example)}
   <label for="acNote">我的笔记</label><textarea id="acNote" name="note" data-topic="${t.id}" maxlength="800" placeholder="用自己的话写下容易混淆的一步…">${esc(d.notes[t.id] || '')}</textarea><small>输入后自动保存在当前浏览器。</small>
   </article>${ladder(t)}<aside class="acStack">
   <h2>换个情境想一想</h2>
   ${t.related
     .map((r) => {
       const other = S.topic[r.id],
         row = v.by[other.items[0].id]
       return card(
         'lesson/' + r.id,
         row.tr.name + ' · ' + other.name,
         r.ask,
         glyph('book', 'ac-' + row.tr.id),
       )
     })
     .join('')}
   </aside></div>`
  }
  function ask(q) {
    const r = v.by[q.id],
      t = r.t
    d.current = t.id
    persistStudy()
    if (!quiz || quiz.id !== q.id) quiz = { id: q.id, options: S.shuffle(q.options), hint: r.assisted }
    if (quiz.result) return result(r)
    if (!quiz.opened && S.variant(r).reserved) {
      return `${lead('lesson/' + t.id, t.name)}${title('留一道新题给复测', basic(q))}
        <section class="acPaper" id="acReserve"><p>${S.guide(r)}</p>
        <div class="acActions">${practiceLink(r.band, 'btn primary')}${act('open-early', '现在做这道', 'btn outline')}</div></section>`
    }
    if (!quiz.opened) {
      quiz.started = v.today
      quiz.early = !!r.band.anchor && !r.ready
      quiz.opened = true
    }
    const swap =
      !r.eligible && !r.assisted && r !== r.band.practice && (r.ready || S.variant(r).reserved)
    return `${lead('lesson/' + t.id, t.name)}${title(basic(q), t.chapter ? S.locationOf(t.id) : r.tr.name + ' / ' + r.u.name, '<span id="acPurpose">' + pill(S.preview(r), !r.eligible) + '</span>')}
   <div id="acGuide" class="acGuide"><p>${S.guide(r)}</p>${swap ? practiceLink(r.band) : ''}</div>
  <div class="acSplit"><form id="acQuiz" class="acPaper" aria-labelledby="acQuestion">
    <fieldset><legend id="acQuestion">${esc(q.ask)}</legend>
    ${q.options.length ? quiz.options.map((o, i) => `<div class="acOption"><input type="radio" name="answer" id="acOpt${i}" value="${esc(o)}" required><label for="acOpt${i}">${esc(o)}</label></div>`).join('') : `<label for="acInput">你的答案</label><input id="acInput" name="answer" maxlength="160" autocomplete="off" autocapitalize="off" spellcheck="false" required>`}
    </fieldset>
    <div class="acActions"><div class="acCheck"><input type="checkbox" name="sure" id="acSure"><label for="acSure">我很有把握</label></div>
    <button class="btn primary" type="submit">提交答案 ${icon('arrow', 17)}</button></div>
   </form>
   <aside class="acStack"><div id="acHint" aria-live="polite">${quiz.hint ? panel('提示 · 本题记作辅助练习', t.hint, true) : act('hint', icon('bulb') + '看提示')}</div>
   <p>答案在本机核对。看提示会把这次作答记为辅助练习。</p></aside>
  </div>`
  }
  function reasonChoices(e, index) {
    return `<div class="acActions">${S.causes.map((reason, i) => act('cause:' + index + ':' + i, reason, 'acFilter', 'aria-pressed="' + (e.cause === reason) + '"')).join('')}</div>`
  }
  function compare(e) {
    const text = S.contrast(e)
    if (!text) return ''
    const before = v.events[e.baseline],
      old = S.item[before.id]
    return `<section class="acPaper acCompare">
     <h2>${e.afterMiss ? '对照上次错题' : '对照原题'}</h2><p>${text}</p>
     <details><summary>上次的${basic(old)}${before.cause ? ' · ' + esc(before.cause) : ''}</summary>
     <p>${esc(old.ask)}</p><p>当时答了　${esc(before.input)}</p>
     <b class="acCorrect">参考答案　${esc(old.answers[0])}</b><p>${esc(old.why)}</p></details>
    </section>`
  }
  function ankiButton(q){
    const n=d.events.filter(e=>e.id===q.id).length
    return `<button type="button" class="btn outline" onclick="Recall.course('${q.id}')">${n>1?'已遇到 '+n+' 次 · ':''}5 道变式 · Anki</button>`
  }
  function result(r) {
    const { q, t, u, band } = r,
      e = r.last,
      f = S.feedback(r),
      p = v.progress[t.id]
    const alt =
      p.bands.find((other) => other !== band && other.ready) ||
      p.bands.find((other) => other !== band && !other.anchor && (other.tier < 3 || p.pass))
    const task = v.plan.tasks[0]
    const next =
      u.topics.find((x, i) => i > u.topics.indexOf(t) && !v.progress[x.id].pass) ||
      u.topics.find((x) => x !== t && !v.progress[x.id].pass)
    return `${lead('lesson/' + t.id, t.name)}${title(f.title, basic(q) + ' · ' + r.tr.name + ' / ' + u.name)}
    <div class="acSplit"><div class="acStack">
    ${panel(e.ok ? '作答反馈' : '下一步怎么想', f.body, !e.own)}
    <div class="acPaper"><h2>${esc(q.ask)}</h2>
     <p class="acAnswer">你的答案　${esc(e.input)}</p>
     ${e.ok ? '' : `<b class="acCorrect">参考答案　${esc(q.answers[0])}</b>`}
     <p>${esc(q.why)}</p>
     ${e.ok ? '' : `<h3>哪一步卡住了？</h3>${reasonChoices(e, e.i)}`}
     <div class="acActions acMore">${e.ok ? '' : act('redo', '立即订正', 'btn primary')}
        ${practiceLink(band, e.ok && band.ready ? 'btn primary' : 'btn outline')}
        ${e.ok ? act('redo', '重做原题', 'btn text') : ''}${link('island/' + q.id,'同类变式加练','btn outline')}</div></div>
    ${ankiButton(q)}
    ${compare(e)}
    </div><aside class="acStack"><div class="acPaper">
     <h3>必练层通过 ${p.score} / 2</h3>${bar(p.score, 2, '本节必练层通过')}
     <p>${S.mastery(p)}</p>
     <div class="acActions">${p.bands.map((s) => pill(s.name + ' · ' + s.label, s.repair)).join('')}</div>
     <p>${v.stats[u.id].done ? '单元已达标' : '单元进度　' + v.stats[u.id].pass + ' / ' + u.topics.length + ' 个知识点通过'}</p></div>
     ${t.chapter ? `${task && task.row !== band ? card('quiz/' + task.row.q.id, '下一题 · ' + task.row.t.name, task.type + ' · ' + basic(task.row.q) + '\n' + task.reason, glyph('arrow')) : task ? '' : panel('今日任务', v.plan.message)}${link('plan', '查看今日任务', 'btn primary')}${link('route/' + t.id, '检查本题的前置知识')}` : alt ? link('quiz/' + alt.q.id, '继续做' + basic(alt.q) + icon('arrow'), 'btn primary') : next ? link('lesson/' + next.id, '下一节 · ' + next.name, 'btn primary') : link('unit/' + u.id, '回到本单元', 'btn primary')}
     ${link('lesson/' + t.id, '查看全部 12 道变式')}
     ${link('review', '查看复习记录', 'btn text')}
    </aside></div>`
  }
  function findTopics(query = '') {
    const k = query.trim().toLowerCase()
    const list = S.topics.filter((t) => {
      const r = v.by[t.items[0].id]
      const position = t.chapter ? S.locationOf(t.id) : ''
      const text = [
        r.tr.name,
        r.u.name,
        position,
        position.replace('年级', '').replace('学期', ''),
        S.chapters[t.chapter]?.book || '',
        t.name,
        t.lesson,
        t.example,
        ...t.items.map((a) => a.ask),
      ]
        .join(' ')
        .toLowerCase()
      return k.split(/\s+/).every((part) => text.includes(part))
    })
    return `<p role="status">找到 ${list.length} 个知识点</p><div class="acGrid">${list
      .map((t) => {
        const row = v.by[t.items[0].id]
        return card(
          'lesson/' + t.id,
          t.name,
          t.chapter ? S.locationOf(t.id) : row.tr.name + ' / ' + row.u.name,
          glyph('book', 'ac-' + row.tr.id),
        )
      })
      .join('')}</div>`
  }
  function lookup() {
    return (
      lead('', '系统课程') +
      title('搜索知识点') +
      search('输入年级、章节、概念或题目关键词', '例如 七上 数学、孔子、二进制') +
      '<div class="acResults" id="acResults">' +
      findTopics() +
      '</div>'
    )
  }
  function historyCard(e, index) {
    const row = v.by[e.id],
      q = row.q,
      graded = v.events[index],
      ok = graded.ok
    return `<article class="acPaper"><div class="acActions">${pill(S.evidence(graded), !ok || e.hint)}${e.sure ? pill('很有把握', true) : ''}<small>${esc(dateText(e.at))}</small></div>
   <small>${esc(row.t.name)} · ${basic(q)}</small>
   <h3>${esc(q.ask)}</h3><p>你的答案　${esc(e.input)}</p>
   ${ok ? '' : `<b class="acCorrect">参考答案　${esc(q.answers[0])}</b><p>${esc(S.diagnosis(q, e.input) || row.t.hint)}</p>`}
   <p>${esc(q.why)}</p>
   ${ok ? '' : reasonChoices(e, index)}
   ${S.contrast(graded) ? '<p>' + S.contrast(graded) + '</p>' : ''}
   <div class="acActions">${row.band.practice !== row ? practiceLink(row.band) : ''}
   ${ankiButton(q)}${link('quiz/' + q.id, '重做原题' + icon('right', 16), 'btn text')}</div></article>`
  }
  function weeklyComparisons(pairs) {
    if (!pairs.length) return ''
    const side = (a) => `<div class="acRetakeSide">
      <small>${esc(a.title)}</small><h3>${esc(a.ask)}</h3>
      <p>当时答了　${esc(a.input)}${a.cause ? ' · ' + esc(a.cause) : ''}</p>
      <b class="acCorrect">参考答案　${esc(a.answer)}</b><p>${esc(a.why)}</p>
    </div>`
    return `<section class="acPaper acCompare acRetakes"><h2>错题对照</h2>
      <small>错后换了新题，或答成了旧答案。展开查看最近的记录，最多 5 组。</small>
      ${pairs.map((pair) => `<details>
        <summary>${esc(pair.name)}　${pill(pair.status, !pair.ok)}</summary>
        <p>${esc(pair.contrast)}</p>
        <div class="acGrid">${pair.steps.map(side).join('')}</div>
        <div class="acActions">${link('lesson/' + pair.topic, '回到讲解与变式题', 'btn text')}</div>
      </details>`).join('')}</section>`
  }
  function week() {
    const w = S.week(d, v)
    const head =
      lead('review', '课程复习') +
      title(
        '近 7 天学习报告',
        w.days[0].label + ' 至 ' + w.days[6].label + ' · 系统课程，按设备本地时间统计',
      )
    if (!w.total)
      return (
        head +
        panel('这几天还没有练习', '从一道基础题开始，再做同一知识点的迁移题，报告会对比两题的表现。') +
        '<div class="acActions">' +
        link('lesson/' + v.next.t.id, '去练习 · ' + v.next.t.name, 'btn primary') +
        '</div>'
      )
    const max = Math.max(1, ...w.days.map((day) => day.count))
    const ratio = (sample) => (sample.n ? sample.hits + '/' + sample.n : '—')
    const message = !w.n
      ? '这周练的都是旧题，尚无新的首答记录。'
      : w.gaps
        ? '有 ' +
          w.gaps +
          ' 个知识点的基础题首答正确，换到新情境后出错。试着写出两道题共用的规则，圈出条件哪里变了。'
        : w.blind
          ? '有把握却做错时，可以先写出当时相信的规则，再找一个例子检验它。'
          : w.assisted
            ? '看提示的题单独列出。下一次先尝试自己回忆方法。'
            : w.misses
              ? '先检查下方错题对应的步骤，再找一道情境不同的题。'
              : '本周已做的题均独立首答正确。试试跨单元练习，并按期复习。'
    return (
      head +
      `<section class="acPaper acSpace"><h2>换一道还会吗？</h2>
       <div class="acTestCounts">${meta(ratio(w.tests), '隔日新题')}${meta(ratio(w.afterMiss), '错后新题')}${meta(ratio(w.rotated), '旧题轮换')}</div>
       <small>独立答对次数 / 到期换题次数。错后新题只统计与错题解题步骤和作答形式相同的新题。看提示、原题订正和提前加练都不计入。破折号表示还没有记录。</small>
       ${w.adjacent.n ? `<p>另有 ${w.adjacent.n} 道同层新题换了做法或题型，答对 ${w.adjacent.hits} 道，单独统计。</p>` : ''}
       ${w.afterCorrection.n ? `<p>原题订正后，独立复测了 ${w.afterCorrection.n} 道新题，答对 ${w.afterCorrection.hits} 道。</p>` : ''}
       ${w.echoes ? `<p class="acAttention">有 ${w.echoes} 次新题错答与原题的正确答案相同。留意变动的条件。</p>` : ''}
       <p>${w.afterMiss.n ? (w.afterMiss.hits === w.afterMiss.n ? '这周错后换的新题都答对了。下次到期再试，检查能否保持。' : '错后换新题仍有 ' + (w.afterMiss.n - w.afterMiss.hits) + ' 次失手。对照两次题干，找出共同的规则。') : '做错后，试试第二天独立解另一道同层新题。'}</p></section>
    ${weeklyComparisons(w.comparisons)}
    ${section('本周首次作答的题')}<div class="acStats">${meta(w.n, '首答题数')}${meta(w.hits, '独立答对')}${meta(w.misses, '独立答错')}${meta(w.assisted, '用过提示')}</div>
    <p class="acMeta">每题只统计档案里的第一次作答。首答发生在本周才计入这里，重做计入提交次数。摸底、推理实验和短论单独记录。</p>
    <div class="acGrid acSpace"><section class="acPaper"><h2>练了 ${w.active} 天 · 提交 ${w.total} 次</h2>
      <div class="acDays">${w.days.map((day) => `<div><b>${day.count}</b><i style="height:${Math.round((day.count / max) * 78) + 3}px"></i><small>${day.label}</small></div>`).join('')}</div></section>
      <section class="acPaper"><h2>把握与结果</h2><p>${w.sure ? '未用提示且标记“很有把握”的 ' + w.sure + ' 题中，答错 ' + w.blind + ' 题。' : '本周尚未记录有把握的独立首答。'}</p><p>${message}</p></section></div>
    ${
      w.focus.length
        ? section('优先回看 · 最多 5 题', link('review/history', '全部作答', 'btn text')) +
          '<div class="acGrid">' +
          w.focus
            .slice(0, 5)
            .map(
              (f) =>
                `<article class="acPaper">${pill(f.label, true)}<h3>${esc(f.name)} · ${basic(S.item[f.id])}</h3><p>${esc(f.why)}</p><div class="acMeta">${f.action}</div><div class="acActions">${practiceLink(v.by[f.id].band)}${link('lesson/' + f.topic, '看讲解', 'btn text')}${link('quiz/' + f.id, '重做原题', 'btn text')}</div></article>`,
            )
            .join('') +
          '</div>'
        : ''
    }
    ${w.n ? section('各单元首答表现') + '<p class="acMeta">独立答对题数 / 本周首答题数。只反映当前抽到的题目。</p>' : ''}<div class="acGrid">${w.units.map((u) => card('unit/' + u.id, u.name, u.good + ' / ' + u.n + ' 独立答对', glyph('book'))).join('')}</div>`
    )
  }
  function review(mode) {
    const saved = S.topics.filter((t) => d.marks.includes(t.id) || d.notes[t.id])
    const modes = [
      ['due', '到期复习 ' + v.due.length],
      ['repair', '待巩固 ' + v.repairs.length],
      ['saved', '收藏与笔记'],
      ['history', '作答记录'],
    ]
    const selected = modes.some(([k]) => k === mode)
      ? mode
      : v.due.length
        ? 'due'
        : v.repairs.length
          ? 'repair'
          : d.events.length
            ? 'history'
            : 'due'
    let body = ''
    if (selected === 'history') {
      const events = d.events
        .map((e, index) => ({ e, index }))
        .reverse()
        .filter(({ e }) => !reasonFilter || e.cause === reasonFilter)
      body = `<label for="acReason">按自记错因筛选</label><select id="acReason" name="reason">${['', ...S.causes].map((reason) => `<option value="${reason}" ${reason === reasonFilter ? 'selected' : ''}>${reason || '全部记录'}</option>`).join('')}</select>
      <p class="acMeta">共 ${events.length} 条作答</p><div class="acGrid">${events
        .slice(0, historyLimit)
        .map(({ e, index }) => historyCard(e, index))
        .join('')}</div>
      ${events.length > historyLimit ? act('more', '继续加载记录') : ''}`
    } else if (selected === 'saved') {
      body = saved.length
        ? `<div class="acGrid">${saved.map((t) => card('lesson/' + t.id, t.name, d.notes[t.id] || S.unit[S.parent(t.id)].name, glyph('book'))).join('')}</div>`
        : panel('还没有收藏或笔记', '在讲解页面收藏一个知识点，或者记下自己的理解。')
    } else {
      const rows = selected === 'due' ? v.due : v.repairs
      body = rows.length
        ? `<div class="acGrid">${rows
            .map((s) => {
              const prev = s.problem || s.anchor
              return `<article class="acPaper acRevision"><div class="acActions">${pill(s.label, s.repair)}<small>${s.tr.name} · ${s.name}层</small></div>
             <h3>${esc(s.t.name)}</h3>
             <p>${s.repair ? (prev.cause || (prev.ok ? '上次借助了提示' : prev.sure ? '上次很有把握却答错' : '上次答错')) + '。' : ''}${s.wait ? '先订正或加练，留一道题明天复测。' : S.guide(s.next)}</p>
             <div class="acActions">${practiceLink(s, s.ready ? 'btn primary' : 'btn outline')}${s.wait && s.practice.q.id !== prev.id ? link('quiz/' + prev.id, s.corrected ? '重做原题' : '原题订正', 'btn text') : ''}${link('lesson/' + s.t.id, '看讲解', 'btn text')}${!prev.ok || s.used === 4 ? link('island/' + prev.id, '同类变式加练', 'btn text') : ''}</div></article>`
            })
            .join('')}</div>`
        : panel(
            selected === 'due' ? '今天没有到期题' : '没有待巩固的题',
            '独立答对后分批复习。答错或用提示后，隔天换题独立答对再移出待巩固。',
          )
    }
    const why = [
      '把两个概念各写一个例子，再找出只符合其一的反例。',
      '圈出范围词、否定与单位，再复述题目。',
      '分别写出前提、目标和用到的规则，补出缺的一步。',
      '分行推算，做完代回或逐字校对。',
      '先合上讲义，复述能排除一个选项的依据。',
    ]
    const counts = S.causes
      .map((cause, i) => ({
        cause,
        times: d.events.filter((e) => e.cause === cause).length,
        tip: why[i],
      }))
      .sort((a, b) => b.times - a.times)
    const top = counts[0]
    let advice = v.totalWrong
      ? '有 ' + v.totalWrong + ' 次答错，其中 ' + v.confidentWrong + ' 次标了“很有把握”。'
      : '基础与迁移两层都在到期后独立答对新题，才记为双层新题验证。'
    if (top.times) advice += '你标记了 ' + top.times + ' 次“' + top.cause + '”。' + top.tip
    else if (v.repairs.length) advice += '建议先回看“' + v.repairs[0].t.name + '”。'
    return `${lead('', '系统课程')}${title('课程复习', advice, link('settings', '管理档案'))}
  <div class="acStats">${meta(v.good, '今日独立答对')}${meta(v.pass, '知识点通过')}${meta(v.verified, '双层新题验证')}${meta(v.stable, '隔日巩固')}</div>
  <div class="acSpace">${card('island','错题变式实验室','优先练习反复出错的步骤 · 本地生成或原题重组',glyph('layers','acGold'))}</div>
  <div class="acSpace">${card('week', '近 7 天学习报告', '首答与重做分开看，找出换个情境就容易出错的题。', glyph('history'))}</div>
  <div class="acActions acModes">${modes.map(([id, label]) => link('review/' + id, label, id === selected ? 'btn primary' : 'btn outline')).join('')}</div>${body}`
  }
  const yn = (x) => (x ? '真' : '假')
  function proofs() {
    return `${lead('', '系统课程')}${title('真值表实验室', '把所有前提变为真，同时让结论为假，就找到了反例。', pill(d.proofs.length + ' / ' + S.data.proofs.length + ' 已完成'))}
   ${panel('先读符号', '¬ 表示非，∧ 表示且，∨ 表示或。P → Q 表示若 P 则 Q，P ↔ Q 表示两者真假一致。')}
   <div class="acGrid acSpace">${S.data.proofs.map((p, i) => card('proof/' + p.id, p.name, p.ask, d.proofs.includes(p.id) ? glyph('check') : `<span class="acNumber">${i + 1}</span>`)).join('')}</div>`
  }
  function proof(p) {
    if (proofId !== p.id) {
      proofId = p.id
      truth = { row: 0, show: false }
    }
    const r = p.rows[truth.row],
      idx = S.data.proofs.indexOf(p),
      next = S.data.proofs[idx + 1]
    const table = `<table class="acTable"><caption>点行号可代入取值，反例行用文字标注。</caption><thead><tr><th scope="col">行</th>${[...p.vars, ...p.premises.map((_, i) => '前提 ' + (i + 1)), '结论', '检验'].map((s) => '<th scope="col">' + s + '</th>').join('')}</tr></thead>
    <tbody>${p.rows.map((line, i) => `<tr class="${truth.row === i ? 'activeRow' : ''}"><th scope="row">${act('row:' + i, String(i + 1), 'acFilter', 'aria-label="代入第 ' + (i + 1) + ' 行"')}</th>${[...line.inputs, ...line.results, line.result].map((b) => '<td>' + yn(b) + '</td>').join('')}<td>${line.counter ? '反例' : '—'}</td></tr>`).join('')}</tbody></table>`
    return `${lead('proofs', '真值表实验室')}${title(p.name, p.ask, d.proofs.includes(p.id) ? pill('已完成') : '')}
    <div class="acSplit"><section class="acPaper"><h2>切换真假</h2><p>${p.legend}</p>
     <div class="acActions">${p.vars.map((n, i) => act('bit:' + i, n + '　' + yn(r.inputs[i]), 'acFilter', 'aria-pressed="' + r.inputs[i] + '"')).join('')}</div>
     ${[...p.premises, p.conclusion].map((s, i) => `<div class="acEquation"><small>${i === p.premises.length ? '结论' : '前提 ' + (i + 1)}</small><b>${s}</b>${pill(yn(i === p.premises.length ? r.result : r.results[i]), !(i === p.premises.length ? r.result : r.results[i]))}</div>`).join('')}
     </section>
     <aside class="acStack" aria-live="polite">${truth.message ? panel(truth.success ? '判断正确' : '再检验一次', truth.message, !truth.success) : panel('怎样检验？', '检查当前这组取值能否让前提全真、结论为假。所有组合都不满足，才能确定推理有效。')}
      ${truth.success ? link(next ? 'proof/' + next.id : 'proofs', next ? '下一组推理' : '返回实验室', 'btn primary') : act('test:row', '这一行是反例', 'btn primary') + act('test:valid', '没有反例，推理有效')}
     ${act('table', truth.show ? '收起真值表' : '展开完整真值表', 'btn text', 'aria-expanded="' + truth.show + '"')}</aside>
     </div>${truth.show ? '<div class="acScroll acSpace" tabindex="0" role="region" aria-label="可横向滚动的真值表">' + table + '</div>' : ''}`
  }
  function essays() {
    return `${lead('', '系统课程')}${title('哲学短论', '比较两种有理由的立场，试着给出自己的答案。')}
  <div class="acGrid">${S.data.prompts
    .map((p) => {
      const draft = d.writing[p.id]
      return card(
        'essay/' + p.id,
        p.name,
        p.ask,
        glyph('edit', 'acGold'),
        draft ? pill('自评 ' + draft.ticks.length + '/4') : '',
      )
    })
    .join('')}</div>`
  }
  function essay(p) {
    const draft = d.writing[p.id] || { text: '', ticks: [] }
    if (essayId !== p.id) {
      showSignals = !!draft.ticks.length
      essayId = p.id
    }
    return `${lead('essays', '哲学短论')}${title(p.name, p.ask)}
   <div class="acGrid">${panel('思路一', p.a)}${panel('思路二', p.b, true)}</div>
   <div class="acSplit acSpace"><form id="acEssay" class="acPaper" aria-label="写作与自评">
   <h3>${esc(p.probe)}</h3>
   <label for="acDraft">我的论证</label>
   <textarea id="acDraft" name="essay" required maxlength="2500" rows="7" placeholder="我主张……因为……有人会说……如果……">${esc(draft.text)}</textarea>
   <small>自动保存在当前浏览器。改写后请重新自评。</small>
   <button class="btn primary" type="submit">检查论证结构 ${icon('arrow', 17)}</button></form>
   <aside id="acRubric" tabindex="-1" aria-live="polite">${rubric(draft)}</aside></div>`
  }
  function rubric(draft) {
    return `<div class="acPaper"><h2>自评 <span id="acCount">${draft.ticks.length}</span> / 4</h2>
    <small>用 ${S.data.examples} 条示例短句学到的表达线索可能误判。这里只提示结构，不评价立场和事实。请你核对后勾选。</small>
    ${S.signals(draft.text)
      .map(
        (
          r,
        ) => `<div class="acCriterion"><b>${r.name}</b><p>${showSignals ? (r.match ? '找到“' + esc(r.match) + '”这样的线索。' : '未定位到明确措辞。') : ''}${r.cue}</p>
     ${showSignals ? `<div class="acCheck"><input name="criterion" id="tick-${r.id}" type="checkbox" data-tick="${r.id}" ${draft.ticks.includes(r.id) ? 'checked' : ''}><label for="tick-${r.id}">${r.check}</label></div>` : ''}</div>`,
      )
      .join('')}</div>`
  }
  function settings() {
    const opt = (key, label, value) =>
      `<option value="${key}" ${key === value ? 'selected' : ''}>${esc(label)}</option>`
    return `${lead('', '系统课程')}${title('档案与计划', '新课程保存在当前浏览器。换设备前，请导出 JSON 档案。')}
   ${link('anki','Anki 双向复习')}
   <div class="acGrid"><section class="acPaper"><h2>学习计划</h2>
    <label for="acGoal">每日目标 · 不同题目数</label><select id="acGoal" name="goal">${[3, 5, 10, 15, 20].map((n) => opt(n, n + ' 题', d.goal)).join('')}</select>
    <label for="acScope">首页推荐方向</label><select id="acScope" name="scope">${opt('', '全部方向', d.scope)}${S.tracks.map((t) => opt(t.id, t.name, d.scope)).join('')}</select>
    <p id="acTarget">${d.focus ? '已选「' + esc(S.groups[d.focus].label) + '」。更换方向会取消具体目标。' : '在教材页还可选择具体学期、分册、章节或知识点。'}</p>
    <div class="acActions">${link('plan', '我的学习路线')}${link('school', '按教材选课')}</div>
    ${link('review', '查看复习记录' + icon('right', 16), 'btn text')}
    ${link('install', icon('down') + '下载与离线使用')}
    </section>
    <section class="acPaper"><h2>新课程档案</h2>
    <p>${S.summary(d)}</p>
    <p>手机和网页可手动交换档案，包含私人答案与笔记。系统课程与原有专项、工程实战单独保存。</p>
    <div class="acActions">${act('export', icon('down', 16) + '导出学习档案', 'btn primary')}${sourceUnreadable ? act('original', '下载原数据') : ''}</div>
    <label for="acFile">从文件恢复 · 先预览再确认</label><input type="file" id="acFile" name="file" accept=".json,application/json">
    ${act('clear', '清空新课程记录', 'btn text red')}</section>
   </div>
   ${section('学习与验收规则')}
   <section class="acPaper"><h3>三层练习，隔日换题验证</h3>
    <p>每个知识点共 12 题，分基础、迁移和选做挑战三层。基础和迁移各独立通过一题算初步通过。两层分别在到期时独立答对未做过的题，记为双层新题验证。出错或看提示后，本层重新验证。</p>
    <p>错后优先换一道同层、同做法、同题型的新题。配对题都做过时，可能先换个角度练习，再轮换同做法的旧题。换做法不会消除原来的错处。只订正原题或提前加练都不会延长间隔。</p>
    <p>单元内至少 80% 的知识点通过才算练习达标。这一进度只反映本题库表现。当天答错或用提示的题，重答算订正。到期独立答对会延长下次复习间隔，依次为 1、3、7、14、30、60 天，随后保持 60 天。以本地日期计算。</p>
    <p>填空只核对预设答案与常见写法。短论使用本地表达线索和四项自评，单独记录。超过 6000 条作答后，按层精简旧记录，保留首答、最近答案、关键复测和排期依据，统计按保留记录重算。</p>
    <h3>资料与继续学习</h3><p>按学段精选的练习，未覆盖所有教材章节。可联网查阅下列资源。</p>
    <div class="acActions"><a class="btn outline" href="https://basic.smartedu.cn/" rel="noopener noreferrer" target="_blank">国家中小学智慧教育平台</a><a class="btn outline" href="https://forallx.openlogicproject.org/" target="_blank" rel="noopener noreferrer">forall x 逻辑读本</a><a class="btn outline" href="https://plato.stanford.edu/" target="_blank" rel="noopener noreferrer">斯坦福哲学百科</a><a class="btn text" href="https://github.com/yshuai/shijie-learning/blob/main/CURRICULUM.md" target="_blank" rel="noopener noreferrer">查看课程来源和判题说明</a></div>
    </section>`
  }
  function render() {
    AnkiLoop.attach(d)
    v = S.view(d)
    learn = learningViews(S, d, v, {
      link,
      act,
      pill,
      bar,
      title,
      panel,
      card,
      section,
      glyph,
      basic,
      lead,
    })
    const [, view, param] = location.hash.slice(1).split('/')
    if (view !== 'quiz') quiz = null
    if (view !== 'proof') proofId = ''
    if (view !== 'essay') essayId = ''
    if (view !== 'review') {
      historyLimit = 25
      reasonFilter = ''
    }
    const subpages = {
      grade: [S.grades, learn.grade],
      term: [S.terms, learn.term],
      scan: [S.surveys, learn.scan],
      route: [S.topic, learn.route],
      track: [S.track, trackPage],
      unit: [S.unit, unitPage],
      lesson: [S.topic, lesson],
      quiz: [S.item, ask],
      proof: [S.proof, proof],
      essay: [S.prompt, essay],
      check: [S.track, check],
    }
    const pages = {
      town: () => Creek.mount(),
      island: (id)=> Island.mount(Forge.source(v.events.slice(-200), S.topic, id), id==='four'?0:id==='bridge'?1:2, !!id),
      school: learn.school,
      anki:()=>AnkiLoop.panel(v),
      plan: learn.plan,
      outlook: learn.outlook,
      review,
      week,
      settings,
      install,
      proofs,
      essays,
      search: lookup,
      diagnostic,
    }
    let html
    if (has(subpages, view) && has(subpages[view][0], param))
      html = subpages[view][1](subpages[view][0][param])
    else if (has(pages, view)) html = pages[view](param)
    else html = hub()
    return `<div class="school ${view ? '' : 'acHub'}"><div class="acTrail">${link('', '系统课程', 'acInline')}${link('school', icon('book', 16) + '教材', 'acInline')}${link('plan', icon('calendar', 16) + '任务', 'acInline')}${link('search', icon('list', 16) + '搜索', 'acInline')}${link('review', icon('history', 16) + '复习', 'acInline')}${link('settings', icon('user', 16) + '档案', 'acInline')}</div>
    <div role="status" id="acWarning">${esc(storageWarning)}</div>${html}</div>`
  }
  function redraw(top = false, action = '') {
    const y = scrollY
    $('app').innerHTML = render()
    if (top) {
      window.scrollTo(0, 0)
      document.querySelector('.school h1')?.focus({ preventScroll: true })
    } else {
      window.scrollTo(0, y)
      if (action)
        document.querySelector('[data-school="' + action + '"]')?.focus({ preventScroll: true })
    }
  }
  function archive(original = false) {
    const blob = new Blob([original ? localStorage.getItem(S.key) : JSON.stringify(d)], {
      type: 'application/json',
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'shijie-' + (original ? 'original' : 'study') + '-' + today() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  async function readFile(file) {
    if (!file) return
    try {
      if (file.size > 32 * 1024 * 1024) throw new Error('文件超过 32 MiB')
      const next = S.validate(JSON.parse(await file.text()))
      if (page !== 'academy' || !$('acFile')) return
      incoming = next
      dialog(
        '用档案替换当前记录？',
        `<p>文件含 ${S.summary(next)}。</p><p>本机现有 ${S.summary(d)}。</p><p>系统课程记录和计划会整体替换。不会合并，建议先另存备份。</p><div class="end">${act('cancel', '取消')}${act('replace', '确认替换', 'btn primary')}</div>`,
      )
    } catch {
      incoming = null
      toast('文件无效、过大或版本不兼容，原有记录未改动')
    }
  }
  function toggle(list, key) {
    const i = list.indexOf(key)
    if (i === -1) list.push(key)
    else list.splice(i, 1)
  }
  function reset(next) {
    try {
      if (conflict || localStorage.getItem(S.key) !== lastStored) {
        closeModal()
        conflictWarning()
        toast('记录已有变化，请先刷新页面')
        return
      }
      const raw = JSON.stringify(next)
      localStorage.setItem(S.key, raw)
      lastStored = raw
    } catch {
      closeModal()
      toast('无法写入浏览器，原有记录未替换')
      return
    }
    AnkiLoop.clear()
    d = next
    quiz = null
    sourceUnreadable = false
    incoming = null
    storageWarning = ''
    closeModal()
    redraw(true)
    toast('学习档案已更新')
  }
  function submitScan(id, answer, sure) {
    const t = S.surveys[id]
    const c = S.report(d, id).next
    if (!c) return
    S.scan(d, c.id, answer, sure)
    S.setGoal(d, t.target)
    persistStudy()
    redraw(true)
  }
  function newDay() {
    if (page === 'academy' && v && v.today !== S.day(Date.now()) && !$('modal').open) {
      const slots = document.querySelector('.acLadder')
      if (slots && S.topic[d.current]) {
        v = S.view(d)
        slots.outerHTML = ladder(S.topic[d.current])
        return
      }
      if (quiz && (!quiz.opened || quiz.result)) {
        redraw()
        return
      }
    }
    if (
      page === 'academy' &&
      v &&
      v.today !== S.day(Date.now()) &&
      ['', 'plan', 'outlook', 'route', 'review', 'week'].includes(location.hash.split('/')[1] || '') &&
      !$('modal').open
    )
      redraw()
  }
  let dayTimer
  function watchDate() {
    clearTimeout(dayTimer)
    dayTimer = setTimeout(() => {
      newDay()
      watchDate()
    }, S.untilTomorrow())
  }
  watchDate()
  document.addEventListener('visibilitychange', () => {
    watchDate()
    if (!document.hidden) newDay()
  })
  window.addEventListener('focus', () => {
    watchDate()
    newDay()
  })
  document.addEventListener('click', (evt) => {
    const target = evt.target.closest('button[data-school]')
    if (!target || page !== 'academy') return
    const action = target.dataset.school
    const [command, key, other] = action.split(':')
    if (command === 'inspect') {
      $('acPlanPath').focus({ preventScroll: true })
      $('acPlanPath').scrollIntoView({ block: 'start' })
      return
    }
    if (['focus', 'unfocus', 'study-track'].includes(command)) {
      if (command === 'focus') S.setGoal(d, key)
      else S.setScope(d, key || '')
      persistStudy()
      if (location.hash === url('plan')) redraw(true)
      else location.hash = url('plan')
      return
    }
    if (command === 'defer') {
      submitScan(key, '', false)
      return
    }
    if (command === 'rescan') {
      dialog(
        '重新进行摸底？',
        `<p>本轮的 ${S.surveys[key].chapters.length} 道题会重新开始。相同的题目在全科和分册报告中共用结果，练习、复习日期与笔记不变。</p><div class="end">${act('cancel', '取消')}${act('restart-scan:' + key, '重新开始', 'btn primary')}</div>`,
      )
      return
    }
    if (command === 'restart-scan') {
      for (const id of S.surveys[key].chapters) delete d.scans[id]
      closeModal()
      persistStudy()
      redraw(true)
      return
    }
    if (command === 'export' || command === 'original') {
      archive(command === 'original')
      return
    }
    if (command === 'cancel') {
      incoming = null
      closeModal()
      return
    }
    if (command === 'replace') {
      if (incoming) reset(incoming)
      return
    }
    if (command === 'clear') {
      incoming = null
      dialog(
        '清空系统课程？',
        `<p>将删除四个方向的作答、摸底、笔记、收藏、短论和推理记录。原有专项与工程训练单独保留。</p><div class="end">${act('cancel', '取消')}${act('erase', '清空档案', 'btn danger')}</div>`,
      )
      return
    }
    if (command === 'erase') {
      reset(S.blank())
      return
    }
    if (command === 'again') {
      dialog(
        '重新摸底？',
        `<p>会用相同题目重新开始，替换这个方向上一次的摸底报告。正式练习与笔记不受影响。</p><div class="end">${act('cancel', '取消')}${act('restart:' + key, '重新开始', 'btn primary')}</div>`,
      )
      return
    }
    if (command === 'restart') {
      delete d.checks[key]
      closeModal()
      persistStudy()
      redraw(true)
      return
    }
    if (command === 'skip') {
      S.probe(d, key, '', false)
      persistStudy()
      redraw(true)
      return
    }
    if (command === 'open-early') {
      quiz.opened = true
      quiz.started = S.day(Date.now())
      quiz.early = true
      redraw(true)
      return
    }
    if (command === 'hint') {
      quiz.hint = true
      d.hints[quiz.id] = S.day(Date.now())
      persistStudy()
      $('acHint').innerHTML = panel('提示 · 本题记作辅助练习', S.topic[S.parent(quiz.id)].hint, true)
      $('acPurpose').innerHTML = pill('提示练习', true)
      $('acGuide').textContent = '本层已使用提示。明天再换题独立作答。'
      return
    }
    if (command === 'redo') {
      quiz = null
      redraw(true)
      return
    }
    if (command === 'scope') S.setScope(d, d.scope === key && !d.focus ? '' : key)
    if (command === 'bookmark') toggle(d.marks, key)
    if (command === 'cause') {
      const e = d.events[Number(key)]
      e.cause = e.cause === S.causes[Number(other)] ? '' : S.causes[Number(other)]
    }
    if (command === 'more') historyLimit += 25
    if (['bit', 'row', 'table', 'test'].includes(command)) {
      const p = S.proof[proofId]
      if (command === 'table') truth.show = !truth.show
      if (command === 'bit' || command === 'row') {
        truth.row =
          command === 'row' ? Number(key) : truth.row ^ (1 << (p.vars.length - 1 - Number(key)))
        truth.message = ''
        truth.success = false
      }
      if (command === 'test') {
        const row = p.rows[truth.row]
        truth.success = key === 'row' ? row.counter : !p.rows.some((r) => r.counter)
        if (truth.success) {
          truth.message = p.why
          truth.show = true
          if (!d.proofs.includes(p.id)) d.proofs.push(p.id)
        } else if (key === 'valid')
          truth.message = '仍有让前提全真、结论为假的取值。先把结论调成假，再检查前提。'
        else if (row.results.includes(false))
          truth.message = '前提 ' + (row.results.indexOf(false) + 1) + ' 为假。反例要求所有前提都成立。'
        else truth.message = '结论也为真。再试另一组取值，或检查推理是否有效。'
      }
    }
    persistStudy()
    redraw(false, action)
  })
  document.addEventListener('input', (evt) => {
    if (page !== 'academy') return
    const el = evt.target
    if (el.id === 'acSearch') {
      $('acResults').innerHTML = findTopics(el.value)
      return
    }
    if (el.id === 'acInput' || el.id === 'acDraft') el.setCustomValidity('')
    if (el.id === 'acNote') {
      if (el.value.trim()) d.notes[el.dataset.topic] = el.value
      else delete d.notes[el.dataset.topic]
      persistStudy()
    }
    if (el.id === 'acDraft') {
      const draft = { text: el.value, ticks: [] }
      if (el.value) d.writing[essayId] = draft
      else delete d.writing[essayId]
      if (showSignals) {
        showSignals = false
        $('acRubric').innerHTML = rubric(draft)
      }
      persistStudy()
    }
  })
  document.addEventListener('change', (evt) => {
    if (page !== 'academy') return
    const el = evt.target
    if (el.id === 'acFile') {
      readFile(el.files[0])
      el.value = ''
      return
    }
    if (el.id === 'acReason') {
      reasonFilter = el.value
      historyLimit = 25
      redraw()
      return
    }
    if (el.id === 'acGoal') d.goal = Number(el.value)
    else if (el.id === 'acScope') {
      S.setScope(d, el.value)
      $('acTarget').textContent =
        '已切换到' + (S.track[d.scope]?.name || '全部方向') + '，可在教材页重新选择目标。'
    } else if (el.dataset.tick) {
      const draft = d.writing[essayId]
      toggle(draft.ticks, el.dataset.tick)
      $('acCount').textContent = draft.ticks.length
    } else return
    persistStudy()
  })
  document.addEventListener('submit', (evt) => {
    if (!['acQuiz', 'acEssay', 'acProbe', 'acScan'].includes(evt.target.id)) return
    evt.preventDefault()
    const form = evt.target
    if (form.id === 'acScan') {
      const fields = new FormData(form)
      submitScan(form.dataset.survey, fields.get('answer'), fields.has('sure'))
      return
    }
    if (form.id === 'acProbe') {
      const fields = new FormData(form)
      S.probe(d, form.dataset.track, fields.get('answer'), fields.has('sure'))
      persistStudy()
      redraw(true)
      return
    }
    const field = form.querySelector('input[type=text],input:not([type]),textarea')
    if (field && !field.value.trim()) {
      field.setCustomValidity('请先填写内容')
      field.reportValidity()
      return
    }
    if (form.id === 'acQuiz') {
      if (quiz.result) return
      const fields = new FormData(form)
      const at = Date.now()
      S.submit(
        d,
        quiz.id,
        fields.get('answer'),
        quiz.hint,
        fields.has('sure'),
        at,
        quiz.early && quiz.started !== S.day(at),
      )
      quiz.result = true
      persistStudy()
      redraw(true)
    } else {
      showSignals = true
      $('acRubric').innerHTML = rubric(d.writing[essayId])
      $('acRubric').focus()
    }
  })
  return { render, entrance,updateLoop:()=>redraw() }
})()
