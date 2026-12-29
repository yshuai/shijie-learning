// Web and the offline Flutter WebView use the identical workshop.
const Island = (() => {
  const F = Forge
  const h = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const colors = [
    ['#ffd473', '#dd953a', '#b76a25'],
    ['#a9d975', '#6cad57', '#38895a'],
    ['#ff9972', '#e26246', '#b34336'],
    ['#96e5f2', '#55b7c8', '#327e9e'],
    ['#c4e3a6', '#90bd76', '#749c64'],
  ]
  const names = ['松木', '绿叶', '红瓦', '水晶', '拆下']
  const button = (action, label, cls = '', value = '', attrs = '') =>
    `<button type="button" class="${cls}" data-is="${action}" data-value="${h(value)}" ${attrs}>${label}</button>`
  let profile = 2,
    signals = [],
    book,
    last,
    material = 0,
    row = null,
    task = null,
    result = null,
    warning = '',
    locked = false,
    notice = '',
    mode = 'hub',
    text = '',
    active = 0
  function store() {
    if (locked) return false
    try {
      const key = F.keyFor(profile)
      if (localStorage.getItem(key) !== last) throw Error()
      const raw = JSON.stringify(book)
      localStorage.setItem(key, raw)
      last = raw
      return true
    } catch (_) {
      locked = true
      warning = '存储不可用或另一页面已更改档案。未覆盖旧进度，请重新打开工坊。'
      return false
    }
  }
  function select(i) {
    profile = i
    warning = ''
    locked = false
    mode = 'hub'
    material = 0
    row = null
    task = null
    result = null
    notice = ''
    active = 0
    try {
      last = localStorage.getItem(F.keyFor(i))
      book = F.read(last)
      if (!last) store()
    } catch (_) {
      book = F.blank()
      locked = true
      warning = '无法读取本机工坊档案，已停止写入。请检查浏览器存储。'
    }
  }
  function rows() {
    return F.plan(book, profile, signals)
  }
  function start(k) {
    const list = rows()
    row = list.find((x) => x.key === k) || list[0]
    task = F.next(book, row)
    result = null
    text = ''
    notice = ''
    if (!task) {
      notice = '本次未找到通过校验的题，已跳过。请选择其他练习。'
      mode = 'hub'
      return
    }
    mode = 'quiz'
  }
  const tag = (s) => `<span class="isTag">${h(s)}</span>`
  function top() {
    return `<div class="isTop"><h1 tabindex="-1">积木岛</h1><div class="isProfiles" aria-label="独立练习档案">${F.groups.map(([name], i) => button('profile', name, '', i, 'aria-pressed="' + (i === profile) + '"')).join('')}</div></div>`
  }
  function cube(x, y, id, base = false) {
    const [a, b, c] = colors[id],
      height = base ? 9 : 18
    return `<g transform="translate(${x} ${y})" stroke="#305441" stroke-opacity=".18" stroke-linejoin="round"><path d="M-31 0 0 15 0 ${height + 15} -31 ${height}Z" fill="${b}"/><path d="M31 0 0 15 0 ${height + 15} 31 ${height}Z" fill="${c}"/><path d="M-31 0 0 -15 31 0 0 15Z" fill="${a}"/>${!base ? '<ellipse cy="-2" rx="9" ry="4.5" fill="' + b + '"/><ellipse cy="-5" rx="9" ry="4.5" fill="' + a + '"/>' : ''}</g>`
  }
  function scene(plot = book.board, preview = false) {
    const cells = plot
      .map((s, i) => {
        const u = i % 4,
          v = i >> 2,
          x = 180 + 31 * (u - v),
          y = 106 + 15 * (v + u)
        const blocks = Array.from(s, (m, j) => cube(0, -18 * (j + 1), +m)).join('')
        const surface = s ? -18 * s.length : 0
        return `<g data-is="${preview ? 'cell' : 'build'}" data-value="${i}" transform="translate(${x} ${y})" class="isCell"><title>第 ${v + 1} 行第 ${u + 1} 列，${s.length} 层</title>${cube(0, 0, 4, true)}${blocks}<path d="M-29 0 0 -14 29 0 0 14Z" transform="translate(0 ${surface})" fill="transparent" stroke="${i === active ? '#143f35' : 'transparent'}" stroke-width="2"/></g>`
      })
      .join('')
    const tree = (x, y) =>
      `<g transform="translate(${x} ${y})"><path d="M-3 0h6v-25h-6z" fill="#925731"/><path d="M0 -52l18 35 -18 7 -18 -7Z" fill="#3d956d"/><path d="M0 -52v42l-18 -7Z" fill="#75ba76"/><path d="M0 -61l13 30 -13 5 -13 -5Z" fill="#96ca73"/><path d="M0 -61v35l13 -5Z" fill="#529c67"/></g>`
    return `<svg class="isView" viewBox="0 0 360 250" aria-label="积木岛立体预览。也可以用下方俯视图选择位置。"><rect width="360" height="250" fill="#cef0ef"/><circle cx="288" cy="42" r="22" fill="#ffdd82"/><path d="M0 91 58 36 110 91 156 54 215 104 292 65 360 108V146H0Z" fill="#a4d8ce"/><path d="M0 92 Q56 58 123 112T264 101T360 96V160H0Z" fill="#81c0b2"/><path d="M0 120H360V250H0Z" fill="#89d4d9"/><path d="M12 175h19m7 0h9m230 33h44m-33 7h21M59 218h17m1 -5h14M330 141h15M24 135h26" stroke="#def9ea" stroke-width="3" stroke-linecap="round"/><path d="M28 156 180 87 332 156V170L180 245 28 170Z" fill="#b58252"/><path d="M28 156 180 87 332 156 180 230Z" fill="#edce8d"/>${tree(49, 158)}${tree(302, 150)}${tree(322, 159)}${cells}</svg>`
  }

  function puzzle() {
    const p = F.sketch(book, profile)
    const flat = (a, play) =>
      '<div class="isPad">' +
      a
        .map((n, i) =>
          play
            ? button(
                'cell',
                n || '·',
                '',
                i,
                'aria-label="第 ' +
                  (1 + (i >> 2)) +
                  ' 行第 ' +
                  (1 + (i % 4)) +
                  ' 列，' +
                  n +
                  ' 层" style="background:' +
                  colors[n ? n - 1 : 4][0] +
                  '"',
              )
            : '<span style="background:' + colors[n ? n - 1 : 4][0] + '">' + (n || '·') + '</span>',
        )
        .join('') +
      '</div>'
    return `<div class="isCard isPuzzle"><div class="isBetween">${button('home', '‹ 返回工坊', 'isText')}${tag('图纸 ' + (p.n + 1))}</div>
    <h2>${p.name}</h2><p>${p.guide}</p>
    <div class="isDraw"><div><b>原图 · 共 ${p.total} 块</b>${flat(p.base, false)}</div><div><b>你的图 · ${p.left < 0 ? '多了 ' + -p.left : '还剩 ' + p.left} 块</b>${flat(p.placed, true)}</div></div>
    ${
      p.ok
        ? `<div class="isInfo" role="status">${book.helped ? '借助提示完成了图纸。' : '全部搭对，获得一块积木！'}${button('continue', '下一张图纸', 'isPrimary')}</div>`
        : `<p>点「你的图」逐层搭建。数字是层数，点到 3 后再点就清空。这张图纸不用消耗岛上的积木。</p><div class="isBetween">${button('clue', '提示一格 · 本题不领奖', 'isText')}${button('clear', '清空重搭', 'isText')}</div><p role="status">${h(notice)}</p>`
    }
    </div><section class="isCard"><b>你的立体作品</b>${scene(
      p.placed.map((n) => '012'.slice(0, n)),
      true,
    )}<p>图纸左上角对应立体图最远的一格。相同层数只用同一个数字表示。</p></section>`
  }
  function board() {
    const m = F.mission(book)
    return `<section class="isCard isBoard"><div class="isBetween"><b>建造区 · ${m.done}/4</b><strong>可用 ${F.balance(book)} 块</strong></div>${scene()}
    ${mode === 'hub' ? '<div class="isPlay">' + button('puzzle', profile === 0 ? '玩镜像拼搭' : '玩旋转拼搭', 'isSecondary') + button('start', '练一题领积木', 'isPrimary', rows()[0].key) + '</div>' : ''}
    <div class="isBetween"><b>${m.goal[0]}</b>${button('blueprint', '看图纸', 'isText')}</div>
    <p>${m.goal[1]}</p>
    <div class="isPalette">${names.map((n, i) => button('material', '<i style="background:' + colors[i][1] + '"></i>' + n, '', i, 'aria-pressed="' + (material === i) + '"')).join('')}</div>
    <div class="isBuild"><div class="isPad">${book.board.map((s, i) => button('build', s.length || '·', '', i, `style="background:${s ? colors[s.slice(-1)][0] : '#e9f1e4'}" aria-label="第 ${1 + (i >> 2)} 行第 ${1 + (i % 4)} 列，${s.length} 层"`)).join('')}</div><p>选材料，再点左边的格子或立体图。<br>数字代表层数，每格最多 4 层。拆下会退回积木。</p></div>
    <div class="isNote" aria-live="polite">${h(notice)}</div></section>`
  }
  function recommendation(r) {
    return `<div class="isFeature"><div class="isBetween">${tag(r.pool ? '原题重组' : '本地生成')}<span>${h(r.status)}</span></div>
    <h2>${h(r.label)}</h2><p>${h(r.n ? '近 200 条课程作答中，这个步骤错了 ' + r.n + ' 次。' + (r.cause ? '上次标记为「' + r.cause + '」。' : '') : r.wrong ? '工坊里这个步骤答错过，换一组条件再试。' : F.groups[profile][2])}</p>
    ${button('start', (r.wrong ? '换题练习' : '开始任务') + '　→', 'isPrimary', r.key)}</div>`
  }
  function listing(list) {
    const first = list[0]
    const today = book.records.filter((e) => e.day === F.day())
    const correct = today.filter((e) => e.ok && !e.hint && !e.repeat).length
    return `<div class="isCard">
      <div class="isBetween"><h2>${F.groups[profile][1]}</h2>${button('history', '练习记录', 'isText')}</div>
      <p>今日已练 ${today.length} 题 · 独立答对 ${correct} 题</p>
      ${today.length >= 3 ? '<p class="isInfo">今天已完成一轮，可以去建造了。试着把刚才的做法讲给家人听。</p>' : '<p>一轮 3 题。独立答对新练习就能领一块积木，答错不扣。初始送 6 块。</p>'}
      ${recommendation(first)}
      ${profile === 2 && !signals.length ? '<p>最近没有课程错题，先从示例练起。系统课程的错题会在这里自动匹配。</p>' : ''}
      ${
        profile === 2 && signals.length
          ? '<h3>课程错题</h3>' +
            list
              .filter((r) => r.n)
              .slice(0, 6)
              .map(option)
              .join('')
          : ''
      }
      ${F.levels
        .map((s, i) => {
          const pool = list.filter((r) => r.tier === i + 1)
          return pool.length
            ? `<details ${profile !== 2 && i === 0 ? 'open' : ''}><summary>${s} · ${pool.length} 项</summary>${pool.map(option).join('')}</details>`
            : ''
        })
        .join('')}
      ${button('audit', '运行本机出题自检', 'isText')}<p id="isCheck" role="status"></p>
      <details><summary>出题、验收与记录</summary><p>本地生成题从题干读回条件，复算解析，再用另一条关系检验答案。英语题按词形规则生成，逐项核对词表和完整例句。原题重组保留原文与参考答案，仅重组判断，不算新题验证。</p><p>只在不同日期独立做对未重复的生成题，才累积跨日证据。按每份档案最近 1,000 次练习去重。重复题标记轮换。工坊与主课程分开记分。</p><p>仅“我的错题”读取最近 200 次系统练习。三份工坊档案独立保存在当前设备，不含在系统课程导出中。</p></details>
    </div>`
  }
  function option(r) {
    return button(
      'start',
      `<span><b>${h(r.label)}</b>${r.n ? '<small>' + h(r.method) + '</small>' : ''}<small>${h(r.status)} · ${h(r.evidence)}${r.wrong ? ' · 错 ' + r.wrong + ' 次' : ''}</small></span>›`,
      'isRow',
      r.key,
    )
  }
  function exercise() {
    const q = task.q
    const hint = book.hints[q.k] != null
    const after = result && rows().find((r) => r.key === row.key)
    const prompt = result
      ? `<div class="isResult ${result.ok ? '' : 'isMiss'}" role="status"><h3>${result.title}</h3><p>${h(result.note)}</p><p>你的答案　${h(result.record.input)}　·　参考答案　${h(q.answer)}</p><b>解法</b><p class="isPre">${h(q.why)}</p></div>
      ${row.before ? '<details><summary>对照上次的课程题</summary><p>' + h(row.before) + '</p><p>共同步骤 · ' + h(row.method) + '</p></details>' : ''}
      <p>${h(after.status)} · ${h(after.evidence)}</p>
      ${button('start', '再换一道同类题', 'isPrimary', row.key)}
      ${button('home', profile === 2 ? '返回变式实验室' : '去建造或选下一题', 'isSecondary')}`
      : `<form id="isForm"><div class="isInputs">${q.options ? q.options.map((a) => `<label><input type="radio" name="response" required value="${a}" ${a === text ? 'checked' : ''}>${a}</label>`).join('') : `<label for="isAnswer">${q.english ? '填写英文单词或短语' : '填写整数，负数带负号'}</label><input id="isAnswer" name="response" required autocomplete="off" inputmode="text" maxlength="36" value="${h(text)}" placeholder="你的答案">`}</div><div id="isProblem" role="alert"></div>
      ${hint ? '<p class="isInfo">提示 · ' + h(q.hint) + '</p>' : button('hint', '看提示 · 本题改为辅助练习', 'isText')}
      <button type="submit" class="isPrimary">提交答案</button></form>`
    return `<section class="isCard isExercise"><div class="isBetween">${button('home', '‹ 返回工坊', 'isText')}${tag(task.repeat ? '旧题轮换' : q.kind)}</div>
    <p>${h(row.label)}${row.n ? '' : ' · ' + row.level}　${q.options ? '题库核对通过' : q.english ? '词形与例句核对通过' : '条件、答案、解析校验通过'}</p>
    <h2 class="isPre">${h(q.ask)}</h2>${prompt}</section>`
  }
  function archive(list) {
    const history = book.records
      .slice(-30)
      .reverse()
      .map((e) => {
        const row = list.find((r) => r.key === e.k)
        const q = F.rules[e.k.split('@')[0]] ? F.compile(e.k.split('@')[0], e.seed) : null
        return `<details><summary>${new Date(e.day * 86400000).toISOString().slice(5, 10)} · ${h(row ? row.label : '原题重组')} · ${e.ok ? '答对' : '答错'}${e.hint ? '（提示）' : e.repeat ? '（轮换）' : ''}</summary>${q && F.audit(q) && q.fp === e.fp ? '<p>' + h(q.ask) + '</p><p class="isPre">' + h(q.why) + '</p>' : ''}<p>作答　${h(e.input)}　参考　${h(e.answer)}</p></details>`
      })
      .join('')
    return `<section class="isCard">${button('home', '‹ 返回工坊', 'isText')}<h2>最近 30 次练习</h2>${history || '<p>还没有作答记录。</p>'}</section>`
  }
  function html() {
    const list = rows()
    if (mode === 'puzzle')
      return (
        top() +
        (warning ? '<p role="alert">' + h(warning) + '</p>' : '') +
        '<div class="isLayout">' +
        puzzle() +
        '</div>'
      )
    const inner =
      mode === 'quiz'
        ? exercise()
        : mode === 'history'
          ? archive(list)
          : mode === 'blueprint'
            ? `<section class="isCard">${button('home', '‹ 返回工坊', 'isText')}<h2>建造图纸</h2>${F.mission(
                book,
              )
                .targets.map(([name, s, ok]) => '<h3>' + (ok ? '✓ ' : '○ ') + name + '</h3><p>' + s + '</p>')
                .join(
                  '',
                )}<p>小挑战 · 两个人轮流画一张俯视图，只写每格层数。另一人看图搭出来，再核对用了多少块。</p></section>`
            : listing(list)
    return (
      top() +
      (warning ? '<p role="alert" class="isMiss">' + h(warning) + '</p>' : '') +
      `<div class="isLayout ${profile !== 2 && mode === 'hub' ? 'isKids' : ''}">${inner}${board()}</div>`
    )
  }
  function mount(source, tab = 2, focus = false) {
    signals = source
    select(tab)
    const main = focus && signals.find((r) => r.focus)
    if (main) {
      start(main.key)
      main.focus = false
    }
    return '<div id="island">' + html() + '</div>'
  }
  function refresh(scroll = false) {
    const host = document.getElementById('island')
    if (!host) return
    host.innerHTML = html()
    if (scroll) host.scrollIntoView({ block: 'start' })
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#island [data-is]')
    if (!btn) return
    const action = btn.dataset.is,
      value = btn.dataset.value
    notice = ''
    if (action === 'profile') {
      select(+value)
    } else if (action === 'audit') {
      document.getElementById('isCheck').textContent = F.selfCheck(Date.now())
      return
    } else if (action === 'puzzle') {
      mode = 'puzzle'
    } else if (['clear', 'cell', 'clue', 'continue'].includes(action)) {
      if (locked || mode !== 'puzzle') return
      if (!F.sketchAction(book, profile, action, +value)) return
      if (action === 'clue') notice = F.sketch(book, profile).help
      store()
      refresh(action === 'continue')
      return
    } else if (action === 'home') {
      mode = 'hub'
    } else if (action === 'history' || action === 'blueprint') {
      mode = action
    } else if (action === 'start') start(value)
    else if (action === 'hint') {
      if (!task || result || locked) return
      text = new FormData(document.getElementById('isForm')).get('response') || ''
      book.hints[task.q.k] = F.day()
      store()
    } else if (action === 'material' || action === 'build') {
      if (locked) return
      if (action === 'material') material = +value
      else {
        active = +value
        if (!F.build(book, active, material))
          notice =
            material === 4
              ? '这里还没有积木。'
              : F.balance(book) === 0
                ? '积木用完了。可以拆回或去做题。'
                : '这格已经 4 层了。'
        else store()
      }
      if (!warning) {
        document.querySelector('#island .isBoard').outerHTML = board()
        return
      }
    }
    refresh(action !== 'hint')
  })
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'isForm') return
    e.preventDefault()
    if (!task || result || locked) return
    try {
      text = new FormData(e.target).get('response')
      result = F.mark(book, row, task, text)
      store()
      refresh(true)
    } catch (err) {
      document.getElementById('isProblem').textContent = err.message
    }
  })
  return { mount }
})()
