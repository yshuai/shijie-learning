// The office shares the town clock, seat and persistence. Only unposted drafts
// and UI preferences are local to a particular screen.
function createCreekOffice({ T, btn, esc, players, model, context, commit, repaint, leave, scan }) {
  const M = T.missions
  const nine = Array.from({ length: 9 }, (_, i) => i)
  const letters = 'ABCDEFGHI'
  const dateText = (day) => {
    const delta = day - T.today()
    if (delta <= 0) return '今天'
    if (delta === 1) return '明天'
    const date = new Date(day * 86400000)
    return date.getUTCMonth() + 1 + ' 月 ' + date.getUTCDate() + ' 日'
  }
  let page,
    local,
    slot,
    id,
    report,
    editable,
    undo,
    brush,
    remove,
    layer,
    focus,
    angle,
    reference,
    confirm,
    feedback,
    tv,
    menu,
    gridMode,
    cut,
    suggest,
    spatial,
    proposal,
    scanRev
  function reset() {
    page = 'home'
    local = 0
    tv = false
    editable = null
    undo = []
    init()
  }
  function init() {
    report = 0
    cut = 6
    suggest = 0
    layer = 1
    focus = 40
    brush = 1
    remove = false
    angle = 0
    reference = 0
    confirm = ''
    feedback = ''
    gridMode = false
    spatial = false
    proposal = null
    menu = 0
  }
  reset()
  const seat = () => context().fixed ?? local
  const role = (k) => players[k] + ' · ' + (k ? '小升初' : '四年级')
  const town = () => context().town
  const office = () => town().office
  const active = (k) => office()?.jobs[k]
  const past = (k) => office()?.logs[k] || []
  const find = (k, n) => (active(k)?.id === n ? active(k) : past(k).find((j) => j.id === n))
  const ready = (k) => M.route(office(), k)[0]
  const due = (k) => !!ready(k) && ready(k).due <= T.today()
  const heading = (k, j) => (k >= 2 ? M.skills[j.mode] + ' · 变式' : M.names[j.name])
  const short = (s) => {
    const m = M.measures(s)
    return m.volume + ' 块 · 占地 ' + m.base + ' 格 · 最高 ' + m.height + ' 层'
  }
  const b = (code, label, n = '', style = 'egSoft', disabled = false, attr = '') =>
    btn('of' + code, label, n, style, (disabled ? 'disabled ' : '') + attr)
  const main = (code, label, n, disabled = false) => b(code, label, n, 'ctMain', disabled)
  const toggle = (code, label, n, on) => b(code, label, n, on ? 'on' : '', false, 'aria-pressed="' + on + '"')
  const pair = (items) => '<div class="bkTabs">' + items.join('') + '</div>'
  function entry() {
    const seats = context().fixed == null ? [0, 1] : [seat()]
    const waiting = seats.find((k) => active(k))
    const practice = seats.find((k) => active(k + 2) || due(k))
    const hint =
      waiting != null
        ? players[waiting] + (active(waiting).taken ? '施工中' : '有新图纸')
        : practice != null
          ? players[practice] + '有练习'
          : '互出图纸'
    return b('Home', '<span class="egBadge">✉</span> 工程信箱 <b>' + hint + ' ›</b>', '', 'egEntry')
  }
  function enter(fromTV = false, who = 0) {
    tv = fromTV
    if (fromTV) local = who
    else if (!context().family) {
      const saved = localStorage.getItem('creek.builder.' + town().seed)
      if (saved === '0' || saved === '1') local = Number(saved)
      else if (active(1) && !active(0)) local = 1
    }
    page = 'home'
    init()
  }
  function redraw(top = false) {
    repaint()
    if (top) document.querySelector('#creek')?.scrollIntoView({ block: 'start' })
  }
  function homeBanner() {
    const k = seat(),
      out = active(1 - k)
    return `<div class="egBanner"><div><span>溪湾镇　/　工程信箱</span>
      <h2>${out ? '图纸已交给' + players[1 - k] : '给' + players[1 - k] + '出个工程'}</h2>
      <p>${out ? (out.taken ? '对方正在还原，你可以去看看。' : '图纸已封好，等对方接单。') : '你画图，搭档来还原。搭对后交换角色。'}</p>
      ${out ? b('View', '看发出的图纸', 1 - k, 'egGold') : b('Design', '画图出任务　→', '', 'egGold')}</div>
      <svg viewBox="0 0 180 160" aria-hidden="true">
       <path d="M27 113l82-34 62 30-79 40Z" fill="#103f55" opacity=".5"/>
       <g transform="rotate(12 95 78)"><rect x="47" y="16" width="98" height="122" rx="6" fill="#fff6cf"/>
       <path d="M56 28h80v97H56Z" fill="#dcf5f1" stroke="#68b9b5" stroke-dasharray="4 3"/>
       <path d="M58 48h76M58 68h76M58 88h76M58 108h76M76 29v94M96 29v94M116 29v94" stroke="#aed5db" />
       <path d="M68 91l28-15 27 15v18H68Z" fill="#69b6b2" stroke="#22626f" stroke-width="2"/>
       <path d="M95 90V53l14-8 15 8v37l-15 8Z" fill="#ef8651" stroke="#944338" stroke-width="2"/>
       <path d="M95 53l14 8 15-8-15-8Z" fill="#ffcf8e"/><path d="M109 61v37" stroke="#944338" stroke-width="2"/>
       <path d="M66 38l4 5 9-11" fill="none" stroke="#26887d" stroke-width="4"/></g>
       <g transform="rotate(-19 58 110)"><path fill="#e88144" d="M16 73h82v62H16Z"/>
       <path fill="#ffd477" d="M16 73l41 32 41-32Z"/><path fill="#f9b74d" d="M16 135l41-34 41 34z"/>
       <circle cx="57" cy="104" r="10" fill="#d6593c"/><path d="M53 104l3 3 6-7" fill="none" stroke="white" stroke-width="2"/></g>
      </svg></div>`
  }
  function inbox() {
    const k = seat(),
      j = active(k)
    const last = past(k)[0]
    return `<div class="egCard"><div class="egKicker">收到的工程　·　${players[1 - k]}设计</div>
      ${
        j
          ? `<h2>${M.names[j.name]}</h2><p>${M.modes[j.mode]} · ${M.measures(j.goal).base} 格占地</p>
       ${main(j.taken ? 'View' : 'Take', j.taken ? '继续搭建 · 已搭 ' + M.measures(j.work).volume + ' 块' : '接单还原', k)}
       ${!j.taken ? b('View', '先读图纸', k, 'ctLink') : ''}`
          : last
            ? `<h2>上次工程已通过</h2><p>${M.names[last.name]} · ${last.tries ? '修正后吻合' : '一次吻合'}</p>${b('History', '查看验收单', k * 4)}`
            : '<h2>等搭档来出图</h2><p>可以同时给对方出图。每人一张在建图纸，工程不会占用自由建造的街区。</p>'
      }
     </div>`
  }
  function reviews(k) {
    const list = M.route(office(), k),
      j = active(k + 2),
      t = list[0]
    const actions = k === seat()
    let head = '先完成一张图纸'
    if (j) head = M.skills[j.mode] + ' · 练习中'
    else if (t) head = dateText(t.due) + ' · ' + M.skills[t.skill]
    return `<div class="egCard egPractice"><div class="egKicker">${players[k]}的复习安排</div><h2>${head}</h2>
      <p>${t ? M.tips[j ? j.mode : t.skill] : '验收后按还原情况安排新图。两人分开记录，休息后可以接着搭。'}</p>
      ${actions ? (j ? main('View', '接着练习', k + 2) : due(k) ? main('Practice', '开始新图练习', t.skill) : '') : ''}
      ${list.map((p) => `<div class="egLine"><b>${M.skills[p.skill]}</b><span>初验偏差 ${p.errors} 次 · 独立练成 ${p.passes} 次</span><strong>${j?.mode === p.skill ? '进行中' : dateText(p.due)}</strong></div>`).join('')}
      ${t && t.level >= 2 ? '<p>「' + M.skills[t.skill] + '」已连续独立完成至少 ' + t.level + ' 张新图。</p>' : ''}
      ${t ? '<small>每项每天最多一份变式。独立通过后，间隔 1、3、7、14、30 天再练。用提示或修正后通过，明天再试。</small>' : ''}
    </div>`
  }
  function history() {
    const k = seat()
    const cards = [k, 1 - k, k + 2].map((s) => past(s).map((j, n) => ({ s, j, n }))).flat()
    cards.sort((a, b) => b.j.day - a.j.day)
    if (!cards.length) return ''
    return `<section class="egCard"><h3>验收单 · 每类保留最近 4 份</h3><div class="egLog">
      ${cards.map(({ s, j, n }) => b('History', `<span>${s >= 2 ? '我的练习' : s === k ? '我还原' : '我设计'} · ${heading(s, j)}</span><small>${j.tries ? '修正后通过' : j.help ? '借助提示' : '独立通过'}　›</small>`, s * 4 + n, 'egReceipt')).join('')}
    </div></section>`
  }
  function home() {
    const k = seat()
    return `${
      context().fixed == null
        ? pair(players.slice(0, 2).map((_, i) => toggle('Seat', role(i), i, k === i)))
        : '<p>' + role(k) + ' · 家庭镇已固定席位</p>'
    }
      ${homeBanner()}
      ${!active(1 - k) && past(1 - k).length ? b('History', '✓ ' + players[1 - k] + '还原了「' + M.names[past(1 - k)[0].name] + '」 · 看验收单', (1 - k) * 4, 'egDelivered') : ''}
      <div class="egPair">${inbox()}${reviews(k)}</div>
      ${history()}`
  }
  const draftKey = () =>
    'creek.design.1.' + (context().family ? 'family' : 'local') + '.' + town().seed + '.' + seat()
  function design() {
    page = 'design'
    init()
    undo = []
    editable = { goal: M.empty, name: 0, mode: 0, turn: 2 }
    const raw = localStorage.getItem(draftKey())
    if (!raw) return
    try {
      const { goal, name, mode, turn = 2 } = JSON.parse(raw)
      if (
        M.grid(goal) &&
        Number.isInteger(name) &&
        M.names[name] &&
        Number.isInteger(mode) &&
        M.modes[mode] &&
        Number.isInteger(turn) &&
        M.directions[turn]
      )
        editable = { goal, name, mode, turn }
    } catch {}
  }
  function change(fields) {
    undo.push(editable)
    if (undo.length > 50) undo.shift()
    editable = { ...editable, ...fields }
    layer = 1
    localStorage.setItem(draftKey(), JSON.stringify(editable))
  }
  function importPhoto(goal, work = false) {
    if (work) {
      if (office().rev[slot] !== scanRev) feedback = '这期间工地有变化，已保留新进度，请重新核对。'
      else if (M.plan(goal)) proposal = goal
      return
    }
    if (page !== 'design') design()
    if (M.plan(goal)) change({ goal })
    feedback = '照片已转为高度草稿。核对后再发给搭档。'
  }
  function preview(s) {
    return `<div class="egModel">${model(s, angle)}</div><div class="egModelBar"><b>${short(s)}</b>${b('Spin', '↻ 转动')}</div>`
  }
  function matrix(values, kind, axes = null) {
    const glyph = kind === 'sheet'
    const canFix = kind === 'diff' && slot % 2 === seat() && find(slot, id)?.day == null
    let html = '<span class="egAxis">' + (axes?.north || '↑') + '</span>'
    html += nine.map((i) => '<span class="egAxis">' + (axes?.xLabels[i] || letters[i]) + '</span>').join('')
    for (let i = 0; i < 81; i++) {
      if (i % 9 === 0) html += '<span class="egAxis">' + (axes?.yLabels[i / 9] || i / 9 + 1) + '</span>'
      const v = values[i]
      if (glyph) html += '<span class="egSquare ' + (v ? 'egMark' : '') + '">' + v + '</span>'
      else if (kind === 'diff') {
        const a = +v
        if (a && !canFix)
          html += '<span class="' + (a > 0 ? 'egNeed' : 'egOver') + '">' + (a > 0 ? '+' : '') + a + '</span>'
        else
          html += a
            ? b(
                'Fix',
                (a > 0 ? '+' : '') + a,
                i,
                a > 0 ? 'egNeed' : 'egOver',
                false,
                'aria-label="' + M.label(i) + (a > 0 ? ' 加 ' : ' 拆 ') + Math.abs(a) + ' 块"',
              )
            : '<span class="egSquare"></span>'
      } else {
        html += b(
          'Cell',
          +v || '',
          i,
          (+v ? 'egH' + v : '') + (i === focus ? ' egFocus' : ''),
          false,
          'aria-label="' + M.label(i) + ' ' + v + ' 层"',
        )
      }
    }
    return '<div class="egGrid eg' + kind + '">' + html + '</div>'
  }
  function bars(label, axis, values) {
    return `<div class="egBars"><b>${label}</b>${values.map((h, i) => `<span><em style="--h:${h}">${h || ''}</em>${axis[i]}</span>`).join('')}</div>`
  }
  function sheet(j, mode = j.mode) {
    const s = j.goal,
      v = M.drawing(s, mode, layer, j.turn)
    const legend = M.legend(v, mode, j.turn)
    return `<section class="egSheet"><div class="ctFlex"><h3>${M.modes[mode]}</h3><small>${'北 ' + v.north}</small></div>
      <p>${legend}</p>
      ${mode === 2 ? pair(nine.slice(0, v.height).map((i) => toggle('Layer', i + 1 + '层', i + 1, layer === i + 1))) : ''}
      ${matrix(v.ink, 'sheet', v)}
      ${mode === 3 ? bars('正面', letters, v.front) + bars('右侧', '987654321', v.right.slice().reverse()) + '<small>从第 9 行看正面，从 I 列看右侧。每条取最高值。</small>' : ''}
    </section>`
  }
  function editor() {
    const j = editable,
      k = seat(),
      m = M.measures(j.goal),
      area = context().area,
      g = T.geometry(town(), area)
    const t = ready(1 - k)
    return `<div class="egPair"><section class="egCard">
       <div class="ctFlex"><h2>${M.names[j.name]}</h2>${b('Name', '换个名字')}</div>
       <p>先选高度，再点格子画。0 擦除，草稿留在本机。</p>
       ${pair(nine.slice(0, 7).map((i) => toggle('Brush', i, i, i === brush)))}
       ${matrix(j.goal, 'design')}
       ${pair([b('Works', '货桥例图', 0), b('Works', '水塔例图', 1)])}
       ${pair([b('Undo', '撤笔', '', '', !undo.length), b('Clear', '清空', '', '', !m.volume), b('Sample', '试试例图'), tv ? '' : b('Photo', '用照片')])}
       ${g.target || g.volume ? pair([g.target ? b('Copy', '用街区图纸', 0) : '', g.volume ? b('Copy', '用街区实物', 1) : '']) : ''}
       ${t ? '<p>搭档在练「' + M.skills[t.skill] + '」。' + b('Suggest', '试一张相关底稿') + '</p>' : ''}
       <small>${m.volume > 45 ? '这份工程较大，建议分几次完成。' : '建议先出 5 到 15 块的小工程，方便搭档试一试。'}</small>
     </section><section class="egCard">
      <div class="ctFlex"><h3>交给${players[1 - k]}的图纸</h3>${b('Ref', reference ? '看模型' : '预览图纸')}</div>
      ${pair(M.modes.map((v, i) => toggle('Mode', v, i, j.mode === i)))}
      ${j.mode === 1 ? b('Direction', M.directions[j.turn] + ' · 换方向', '', 'ctLink') : ''}
      ${reference ? sheet(j) : preview(j.goal)}
      <p>${M.tips[j.mode]}</p>
      ${active(1 - k) ? '<p class="egAlert">对方还有在建工程，这张草稿已留在本机。</p>' : ''}
      ${main('Post', '发给' + players[1 - k] + ' · ' + m.volume + ' 块', '', !m.volume || !!active(1 - k))}
      <small>发出后图纸锁定，搭档接单前可撤回。只验位置与高度。</small>
     </section></div>`
  }
  function jobTitle(k, j) {
    const builder = k % 2
    return `<div class="egJobHead"><div><div class="egKicker">${k >= 2 ? players[builder] + '的专项练习' : players[1 - builder] + '设计　→　' + players[builder] + '还原'}</div>
      <h2>${heading(k, j)} <small>· ${M.modes[j.mode]}</small></h2></div>
      <b class="egSeal">${j.day != null ? '验收通过' : !j.taken ? '待接单' : report ? '验收单' : '施工中'}</b></div>`
  }
  function askReturn(j) {
    if (slot >= 2 || j.day != null) return ''
    const my = seat() === slot
    if (!my && j.taken) return ''
    const action = my ? '退回' : '撤回'
    if (!confirm) return b('Ask', action + '图纸', '', 'ctLink')
    return `<div class="egCaution">确定${action}这张图纸？${my ? '本次施工进度会清除。' : '搭档将不能接单。'}
      ${pair([b('Keep', '先保留'), b('Return', '确认' + action)])}</div>`
  }
  function offlineButtons(work = false) {
    if (tv) return ''
    return pair([b('Save', '导出纸上工单'), work ? b('Camera', '拍照交作品') : ''])
  }
  function observe(j) {
    const k = seat(),
      owner = slot === k
    return `<div class="egPair">${sheet(j)}
      <div class="egCard">
        ${
          j.taken
            ? '<h3>搭档的工地 · 实时进度</h3>' + preview(j.work)
            : owner
              ? '<h3>图纸已送达</h3><p>从空地开始，一格一格搭。只对照位置和高度。</p>'
              : '<h3>图纸已发给' + players[slot] + '</h3>' + preview(j.goal)
        }
        ${
          owner
            ? main('Take', '接单还原', slot)
            : context().fixed == null
              ? main('Pass', '交给' + players[slot] + ' · 切换席位', slot)
              : '<p>请搭档打开家庭镇的「工程信箱」。这块工地由对方操作。</p>'
        }
        ${offlineButtons()}
        ${j.last ? b('Report', '查看最近验收单', 1) : ''}
        ${askReturn(j)}
      </div></div>`
  }
  function building(j) {
    const v = M.measures(j.work)
    const assist = j.help || j.tries > 0
    const mismatch = Array.from(j.work).findIndex((h, i) => j.goal[i] !== h)
    const point = M.label(mismatch)
    const showTip = reference === 2 && assist
    const clue =
      '先看 ' +
      point[0] +
      ' 列和第 ' +
      point[1] +
      ' 行的交点。' +
      point +
      ' 应有 ' +
      j.goal[mismatch] +
      ' 层，现在有 ' +
      j.work[mismatch] +
      ' 层。'
    const delta = +j.goal[focus] - j.work[focus]
    return `<div class="egPair egBuild">
      <div>${!reference ? sheet(j) : reference === 1 ? '<section class="egCard"><h3>我的模型</h3>' + preview(j.work) + '</section>' : sheet(j, 0)}
        ${pair([
          toggle('Show', '读图纸', 0, !reference),
          toggle('Show', '看模型', 1, reference === 1),
          assist ? toggle('Show', '查高度', 2, reference === 2) : b('Help', '要提示'),
        ])}
        ${confirm === 'help' ? '<div class="egCaution">会标记本次用了提示，仍可以完成工程。' + pair([b('Keep', '自己想'), b('ConfirmHelp', '查看提示')]) + '</div>' : ''}
        ${showTip ? '<div class="egReason"><b>' + clue + '</b><p>' + M.tips[j.mode] + '</p></div>' : ''}
      </div>
      <section class="egCard egWork"><div class="ctFlex"><h3>我的工地 · ${spatial ? ['北在右上', '北在右下', '北在左下', '北在左上'][angle] : '北向上'}</h3><b>已搭 ${v.volume} 块</b></div>
        ${pair([toggle('Tool', '＋ 加一块', 0, !remove), toggle('Tool', '− 拆一块', 1, remove), b('Spatial', spatial ? '换俯视格' : '立体搭建')])}
        ${spatial ? model(j.work, angle, 6, focus) + pair([b('Spin', '↻ 转动工地'), b('North', '恢复朝向')]) : matrix(j.work, 'work')}
        <div class="egCellText" role="status"><b>${M.label(focus)}</b>　${j.work[focus]} 层${assist ? ' · ' + (delta === 0 ? '高度吻合' : delta > 0 ? '还要加 ' + delta + ' 块' : '需要拆 ' + -delta + ' 块') : ''}</div>
        ${j.last === j.work ? main('Report', '查看验收单', 1) : main('Check', '交给工地验收', '', !v.volume)}
        <small>搭对自动通过。确认搭完再交验，第一次偏差会用于安排练习。中途离开保留进度。</small>
        ${offlineButtons(true)}
        ${j.tries && j.last !== j.work ? b('Report', '上次验收单', 1, 'ctLink') : ''}
        ${askReturn(j)}
      </section></div>`
  }
  let permit = ''
  function commission(j) {
    if (slot >= 2) return ''
    const d = town(),
      s = d.utilities,
      names = ['溪口货桥', '山坡水塔']
    const found = s?.plots.findIndex((p) => p && p.slot === slot && p.id === j.id)
    if (found >= 0)
      return (
        '<p class="egPass">已投入运营 · ' +
        names[found] +
        ' · 累计服务 ' +
        s.plots[found].total +
        (found ? ' 格' : ' 份') +
        '</p>'
      )
    if (d.job) return '<p>本单结束并回到地图后，从工程记录投用建筑。</p>'
    return (
      '<h3>把作品放进小镇</h3><p>按最大连续等高矩形计算。每 3 份货赚 1 镇币，每 3 格灌溉收 1 鲜果，不足 3 也计一次。每件作品选一处。</p><div class="egPair">' +
      names
        .map((name, k) => {
          const base = M.utility(j.goal, k, 0)
          return (
            '<section class="egCard"><h3>' +
            name +
            '</h3><p>' +
            base.detail +
            '</p>' +
            (base.cap
              ? M.materials
                  .map((mat, m) => {
                    const { cost, cap } = M.utility(j.goal, k, m)
                    const n = k * 3 + m,
                      ready = permit === [slot, j.id, n, s?.rev || 0].join('/')
                    return (
                      '<p>' +
                      main(
                        'Install',
                        (ready
                          ? '确认' + (s?.plots[k] ? '替换旧建筑（不退料）' : '投用')
                          : mat + (cost ? ' −' + cost + '（有 ' + d.stock[m] + '）' : ' · 免费')) +
                          ' · ' +
                          cap +
                          (k ? ' 格/单' : ' 份/单'),
                        n,
                        cost > d.stock[m],
                      ) +
                      '</p>'
                    )
                  })
                  .join('')
              : '<small>试试从设计台的工程例图开始。</small>') +
            '</section>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function inspection(j) {
    const passed = j.day != null
    const before = passed ? (report === 1 ? j.last : j.first) : report === 2 ? j.first : j.last
    const r = M.diagnose(j.goal, before || j.work)
    const my = slot % 2 === seat(),
      k = slot % 2
    const deltas = Array(81).fill(0)
    r.diff.forEach((a) => (deltas[a.i] = a.delta))
    const primary = j.first ? M.diagnose(j.goal, j.first).skill : j.mode
    const record = office().tracks[k][primary]
    const repair = my && !passed
    const outcome = j.tries ? '修正后通过' : j.help ? '借助提示通过' : '独立通过'
    const multiple = j.tries > 1
    const detail = `<section class="egCard">
      <div class="egKicker">${j.photo ? '含照片交验 · ' : ''}${before ? (before === j.first ? '首次交验' : '最近一次未通过') : '竣工核对'}</div>
      <h2>${r.title}</h2>
      <p>${before ? r.why : '全部 81 格与图纸一致，包含所有要留空的位置。'}</p>
      ${
        before
          ? `<div class="egReason"><b>可以再练 · ${M.skills[r.skill]}</b>
      <p>${r.tip}</p><small>根据这张交验图推测，也可能是手滑。只用首次偏差安排练习。</small></div>`
          : '<div class="egReason"><b>' + M.skills[j.mode] + '</b><p>' + M.tips[j.mode] + '</p></div>'
      }
      ${multiple ? pair([toggle('Report', '首次交验', 2, before === j.first), toggle('Report', '最近交验', 1, before === j.last)]) : ''}
      ${
        before
          ? `<p>这次相差 ${r.diff.length} 格 · 少 ${r.need} 块 · 多 ${r.extra} 块</p>
        <div class="egExamples">${r.diff
          .slice(0, 4)
          .map((a) => '<span>' + M.label(a.i) + '　' + before[a.i] + ' → ' + j.goal[a.i] + ' 层</span>')
          .join('')}</div>`
          : ''
      }
      ${record && j.tries ? '<p>首次交验涉及「' + M.skills[primary] + '」，最近的练习安排在' + dateText(record.due) + '。</p>' : ''}
      ${
        !passed
          ? main('Resume', my ? '回工地修正' : '继续看进度') +
            (my && due(k) && slot < 2 && !active(k + 2)
              ? b('Practice', '先练一张小图', ready(k).skill, 'ctLink')
              : '')
          : ''
      }
    </section>`
    const maxLayer = Math.max(r.want.height, r.have.height)
    const z = Math.min(cut, maxLayer)
    const picture = `<section class="egCard">
      ${before ? pair([toggle('Show', '修正图', 0, reference === 0), toggle('Show', '模型对照', 1, reference === 1)]) : '<h3>竣工模型</h3>'}
      ${
        !before
          ? preview(j.goal) +
            '<p>从底往上每层 ' +
            r.want.layers.slice(0, r.want.height).join('、') +
            ' 块，合计 ' +
            r.want.volume +
            ' 块。</p>'
          : reference === 0
            ? `<p><b class="egPlus">＋ 要加的块数</b>　<b class="egMinus">− 要拆的块数</b></p>
        ${matrix(deltas, 'diff')}
        <small>${repair ? '点有数字的格子，回到该位置。工地保留当前进度。' : '图上只标当时的差异，空白处已对齐。'}</small>`
            : `<div class="egCompare"><div>交验时${model(before, angle, z)}</div><div>设计图${model(j.goal, angle, z)}</div></div>
        ${pair([b('Spin', '↻ 一起转动')])}
        <p>只看到第 ${z} 层</p>
        ${pair(nine.slice(0, maxLayer).map((i) => toggle('Cut', i + 1, i + 1, z === i + 1)))}
        <div class="egCompare"><b>这层 ${r.have.layers[z - 1]} 块</b><b>这层 ${r.want.layers[z - 1]} 块</b></div>
        <small>从第一层往上看。块数相同，还要对照位置。</small>`
      }
    </section>`
    return `${passed ? `<div class="egPass"><b>✓　${outcome} · ${r.want.volume} 块</b><span>所有位置与高度都已吻合</span></div>` : ''}
      ${passed ? commission(j) : ''}
      <div class="egPair">${detail}${picture}</div>
      ${
        passed
          ? `<div class="egPair">${reviews(k)}<div class="egCard"><h3>${my ? '换我来设计' : '搭档已经完成'}</h3>
        <p>把图纸转个方向，讲讲你会先搭哪里。换一张图再交给对方。</p>
        ${
          context().fixed == null && !my
            ? main('Seat', '交给' + players[k] + '出图', k)
            : active(1 - seat())
              ? main('View', '看发出的图纸', 1 - seat())
              : main('Design', '画图出任务')
        }
      </div></div>`
          : ''
      }`
  }
  function job() {
    const j = find(slot, id)
    if (!j)
      return (
        '<section class="egCard"><h2>这张图纸已撤回或退回</h2>' + main('Back', '回工程信箱') + '</section>'
      )
    if (proposal && j.day == null) {
      const changed = office().rev[slot] !== scanRev
      return (
        jobTitle(slot, j) +
        `<section class="egCard ctSingle"><h2>最后核对 · 照片还原</h2>
      ${preview(proposal)}
      <p>工地原有 ${M.measures(j.work).volume} 块。确认后换成上面的作品并立即验收，结果会用于安排练习。原照片不会上传。</p>
      ${changed ? '<p class="ctWarn">工地进度有变化，请先回去查看。</p>' : proposal === j.last ? '<p>与上次交验相同，请回工地修正。</p>' : main('SubmitPhoto', '确认替换并交验')}
      ${b('Reject', '保留原进度，回工地', '', 'ctLink')}</section>`
      )
    }
    if (j.day != null || (report && j.last)) return jobTitle(slot, j) + inspection(j)
    if (slot % 2 !== seat() || !j.taken) return jobTitle(slot, j) + observe(j)
    return jobTitle(slot, j) + building(j)
  }
  function render() {
    const c = context()
    const side = page === 'home' ? b('Exit', tv ? '回同屏' : '回小镇') : b('Back', '回信箱')
    const notice = c.signal || feedback
    return `<div class="egOffice ${tv ? 'egTV' : ''}"><div class="egFrame">
      <div class="ctFlex egTop">${side}<div><b>${players[seat()]} · ${page === 'home' ? '工程信箱' : page === 'design' ? '设计台' : '工程现场'}</b>
      <small id="bkTime">${c.clock}</small></div></div>
      ${tv ? '<div class="egPad">P' + (seat() + 1) + '　' + (gridMode ? '方向移动 · A 加 · B 拆 · X 换层 · Y 回选项' : '上下选项 · A 确定 · B 返回 · Y 进网格') + '</div>' : ''}
      <div id="ctSignal" role="status">${esc(notice)}</div>
      ${page === 'home' ? home() : page === 'design' ? editor() : job()}
    </div></div>`
  }
  function open(k, n = active(k)?.id) {
    init()
    slot = k
    id = n
    page = 'job'
  }
  function send(kind, k, fields = {}) {
    const c = context()
    feedback = ''
    commit({
      op: 'mission',
      kind,
      slot: k,
      id: active(k)?.id,
      was: office()?.rev[k] || 0,
      player: seat(),
      ...fields,
    })
  }
  function acknowledged(q) {
    const k = q.slot
    if (q.player !== seat()) return false
    if (q.kind === 'post' && page === 'design') {
      open(k, q.was + 1)
      return true
    }
    if (['practice', 'take'].includes(q.kind)) {
      open(k, q.kind === 'take' ? q.id : q.was + 1)
      return true
    }
    if (page !== 'job' || slot !== k || q.id !== id) return false
    if (q.kind === 'return' || q.kind === 'recall') {
      page = 'home'
      init()
      feedback = q.kind === 'return' ? '已退回这张图纸。' : '已撤回，草稿还在本机。'
      return true
    }
    if (q.kind === 'help') {
      confirm = ''
      reference = 2
      return true
    }
    if (q.kind === 'check' || q.kind === 'photo' || find(k, id)?.day != null) {
      init()
      report = find(k, id)?.day == null ? 1 : 2
      return true
    }
    return false
  }
  function click(code, n) {
    if (code !== 'Install') permit = ''
    const k = seat()
    const j = page === 'job' ? find(slot, id) : null
    feedback = ''
    if (!['Ask', 'Help', 'Return', 'ConfirmHelp'].includes(code)) confirm = ''
    if (code === 'Exit') return leave(tv)
    if (!context().family && !tv && ['Seat', 'Pass'].includes(code))
      localStorage.setItem('creek.builder.' + town().seed, String(n))
    if (code === 'Back' || code === 'Seat') {
      if (code === 'Seat' && context().fixed == null) local = n
      page = 'home'
      init()
    } else if (code === 'Design') design()
    else if (code === 'History') {
      const s = Math.floor(n / 4)
      open(s, past(s)[n % 4]?.id)
    } else if (code === 'View') open(n)
    else if (code === 'Pass' && context().fixed == null) {
      local = n
      open(n)
    } else if (code === 'Take') return send('take', k)
    else if (code === 'Practice') return send('practice', k + 2, { mode: n })
    else if (code === 'Report') {
      report = n
      reference = 0
      gridMode = false
    } else if (code === 'Resume' || code === 'Fix') {
      if (!j || j.day != null || (code === 'Fix' && slot % 2 !== k)) return
      report = 0
      reference = 0
      if (code === 'Fix') {
        focus = n
        spatial = false
        remove = +j.work[n] > +j.goal[n]
        gridMode = tv
      }
    } else {
      switch (code) {
        case 'Post':
          return send('post', 1 - k, editable)
        case 'Install': {
          const version = town().utilities?.rev || 0
          const key = [slot, j.id, n, version].join('/')
          if (permit !== key) {
            permit = key
            break
          }
          permit = ''
          return send('install', slot, { id: j.id, site: Math.floor(n / 3), mat: n % 3, version })
        }
        case 'Works': {
          const a = Array(81).fill(0)
          for (const i of n ? [30, 31, 39, 40] : [38, 39, 40, 41, 42]) a[i] = n ? 3 : 1
          change({ goal: a.join(''), name: n ? 1 : 2 })
          break
        }
        case 'Save':
          try {
            saveCreekOrder(j, heading(slot, j), players[slot % 2])
          } catch {
            feedback = '没有导出成功，请检查设备是否允许保存图片。'
          }
          break
        case 'Camera':
          scanRev = office().rev[slot]
          return scan('work')
        case 'Reject':
          proposal = null
          break
        case 'SubmitPhoto':
          if (proposal && office().rev[slot] === scanRev) return send('photo', slot, { value: proposal })
          break
        case 'Photo':
          return scan('design')
        case 'Name':
          change({ name: (editable.name + 1) % M.names.length })
          break
        case 'Direction':
          change({ turn: (editable.turn + 1) % 7 })
          reference = 1
          break
        case 'Suggest': {
          const t = ready(1 - k)
          if (!t) break
          const goal = M.variant(
            town().seed + 257,
            1 - k,
            t.skill,
            Math.min(3, Math.floor(t.level / 2)),
            suggest++,
          )
          change({ mode: t.skill, turn: t.turn, goal, name: t.skill })
          reference = 1
          break
        }
        case 'Mode':
          change({ mode: n })
          reference = 1
          break
        case 'Sample':
          change({ goal: M.sample, name: 1 })
          break
        case 'Clear':
          change({ goal: M.empty })
          break
        case 'Copy': {
          const g = T.geometry(town(), context().area)
          change({ goal: n ? g.h.join('') : g.cols.map((c) => c[1]).join('') })
          break
        }
        case 'Undo':
          if (undo.length) {
            editable = undo.pop()
            layer = 1
            localStorage.setItem(draftKey(), JSON.stringify(editable))
          }
          break
        case 'Ref':
          reference = reference ? 0 : 1
          break
        case 'Show':
          reference = n
          break
        case 'Brush':
          brush = n
          break
        case 'Cut':
          cut = n
          break
        case 'Layer':
          layer = n
          break
        case 'Spatial':
          spatial = !spatial
          angle = 0
          break
        case 'North':
          angle = 0
          break
        case 'Spin':
          angle = (angle + 1) % 4
          break
        case 'Tool':
          remove = !!n
          break
        case 'Cell':
          focus = n
          if (page === 'design') {
            if (+editable.goal[n] !== brush) change({ goal: M.put(editable.goal, n, brush) })
          } else if (j?.taken && j.day == null && slot % 2 === k && !report) {
            if (!context().queued && ((remove && j.work[n] === '0') || (!remove && j.work[n] === '6')))
              feedback = remove ? '这里已是空地。' : '每格最多六层。'
            else return send('brick', slot, { cell: n, delta: remove ? -1 : 1 })
          }
          break
        case 'Ask':
          confirm = 'return'
          break
        case 'Return':
          if (confirm === 'return') return send(slot === k ? 'return' : 'recall', slot)
          break
        case 'Help':
          confirm = 'help'
          break
        case 'ConfirmHelp':
          if (confirm === 'help') return send('help', slot)
          break
        case 'Check':
          return send('check', slot)
      }
      redraw()
      return
    }
    redraw(true)
  }
  // TV menus and both keyboards share the same actions as touch. Only the
  // builder's controller edits their current worksite.
  const root = () => document.querySelector('#creek .egTV')
  const controls = () =>
    Array.from(root()?.querySelectorAll('button:not(:disabled):not([data-town="ofCell"])') || [])
  function mark() {
    if (!root()) return
    const list = controls()
    if (menu >= list.length) menu = 0
    const el =
      gridMode && spatial
        ? root().querySelector('.egWork .bkScene')
        : gridMode
          ? root().querySelector('[data-town=ofCell][data-v="' + focus + '"]')
          : list[menu]
    if (el) {
      root().querySelector('.egPadFocus')?.classList.remove('egPadFocus')
      el.classList.add('egPadFocus')
      const rect = el.getBoundingClientRect()
      if (rect.top < 52 || rect.bottom > innerHeight - 8) el.scrollIntoView({ block: 'center' })
    }
  }
  function pad(k, n) {
    if (!root()) return
    if (n !== 10 && seat() !== k && page === 'home') {
      click('Seat', k)
      return
    }
    if (n === 10) {
      if (page === 'home') click('Exit')
      else click('Back')
      return
    }
    if (seat() !== k) return
    if (n === 7 && root().querySelector('[data-town=ofCell]')) {
      gridMode = !gridMode
      redraw()
      return
    }
    if (!gridMode) {
      const list = controls()
      if (n < 4) menu = (menu + list.length + ([0, 3].includes(n) ? -1 : 1)) % list.length
      if (n === 4) list[menu]?.click()
      if (n === 5) click(page === 'home' ? 'Exit' : 'Back')
      mark()
      return
    }
    if (n < 4) {
      if (spatial) n = (n - angle + 4) % 4
      const next = focus + [-9, 1, 9, -1][n]
      if (next >= 0 && next < 81 && (n % 2 === 0 || Math.floor(focus / 9) === Math.floor(next / 9)))
        focus = next
    } else if (n === 4 || n === 5) {
      if (page === 'design') brush = Math.min(6, Math.max(0, +editable.goal[focus] + (n === 4 ? 1 : -1)))
      remove = n === 5
      return click('Cell', focus)
    } else if (n === 6) {
      const count = root().querySelectorAll('[data-town=ofLayer]').length
      if (count) layer = (layer % count) + 1
      else reference = reference === 1 ? 0 : 1
    } else if (n === 8 || n === 9) angle = (angle + (n === 8 ? 3 : 1)) % 4
    redraw()
  }
  return { reset, entry, enter, click, render, importPhoto, acknowledged, pad, mark }
}
