// Pass-and-play co-op. Keep the active site and each decision on disk between turns.
const Creek = (() => {
  const T = Town
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const btn = (action, label, n = '', style = '', attr = '') =>
    `<button class="${style}" data-town="${action}" data-v="${n}" type="button" ${attr}>${label}</button>`
  const resources = [...T.goods, '镇币']
  const palette = ['#ec7750', '#6ca16a', '#8499ae', '#eab33a']
  const symbols = [
    '<path fill="#408c54" d="M17 10Q17 1 27 4Q25 11 17 10"/><path fill="#cc553d" d="M16 10C4 4 0 23 13 29L19 29C32 23 28 4 16 10"/><ellipse fill="#ffb26d" cx="10" cy="15" rx="2" ry="3"/>',
    '<path fill="#a5673d" d="M3 16L21 4Q29 3 30 15L13 28Z"/><circle cx="9" cy="22" r="7" fill="#e7ad67"/><circle cx="9" cy="22" r="4" fill="none" stroke="#a5673d" stroke-width="2"/><path d="M12 14L24 6" stroke="#ffda82" stroke-width="2"/>',
    '<path fill="#8997ac" d="M2 19L9 7L21 5L30 17L25 26H7Z"/><path fill="#c1d1d8" d="M2 19L9 7L21 5L15 17Z"/><path fill="#607083" d="M15 17L30 17L25 26H7Z"/>',
    '<circle cx="16" cy="16" r="13" fill="#cf8638"/><circle cx="16" cy="14" r="12" fill="#ffce56"/><path fill="#b76c20" d="M16 6L23 14L16 22L9 14Z"/>',
  ]
  const icon = (i) =>
    '<svg viewBox="0 0 32 32" width="23" height="23" aria-hidden="true">' + symbols[i] + '</svg>'
  const stock = (a) =>
    a
      .map((x, i) => (x ? x + ' ' + resources[i] : ''))
      .filter(Boolean)
      .join(' · ') || '材料已齐'
  let d, last, books, screen, warning
  function load() {
    office.reset()
    draft = null
    example = false
    window.creekPhotoReply = null
    warning = ''
    snapshot = null
    online = false
    notice = ''
    invite = ''
    cursor = -1
    screen = 'map'
    try {
      last = localStorage.getItem(T.key)
      d = T.read(last)
      hostLimit = null
      tick()
      invite = tvToken ? '|||' + tvToken : localStorage.getItem(seatKey) || ''
      duo = !!tvToken
      if (invite) {
        screen = 'yard'
        setTimeout(refresh, 0)
      }
      books = [0, 1].map((i) => {
        try {
          return Forge.read(localStorage.getItem(Forge.keyFor(i)))
        } catch {
          return Forge.blank()
        }
      })
      if (!last) {
        last = JSON.stringify(d)
        localStorage.setItem(T.key, last)
      }
    } catch {
      warning = '无法读写小镇，已保留原档。请检查本地存储，再重新打开。'
    }
  }
  function tree(x, y, k = 1, fruit = false) {
    return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="18" ry="5" fill="#376557" opacity=".22"/><path d="M-3 0V-26H4V0" fill="#965431"/><path fill="#206c57" d="M-15 -9L-7 -24H-12L0 -47L13 -24H8L17 -9Z"/><path fill="#60a960" d="M-15 -9L-7 -24H-12L0 -47L0 -9Z"/>${fruit ? '<g fill="#ffae45"><circle cx="-6" cy="-15" r="4"/><circle cx="6" cy="-23" r="4"/><circle cx="0" cy="-30" r="3"/></g>' : ''}</g>`
  }
  function house(x, y, k, color, type = 0) {
    return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="38" ry="8" fill="#275956" opacity=".24"/><path fill="#f8e9b8" d="M-26 -3V-33L-6 -56L13 -31V-3Z"/><path fill="#dba966" d="M12 -3V-31H32V-3"/><path fill="${color}" d="M-34 -29L-7 -59H13L40 -29H9L-7 -48L-24 -29Z"/><path fill="#734638" d="M-12 -3V-21H-1V-3"/><path stroke="#316357" stroke-width="7" d="M-6 -38V-30M22 -21V-12"/><path fill="none" stroke="#fff4c5" stroke-width="3" d="M-28 -28L-7 -53L11 -30H37"/>${type === 1 ? '<g transform="translate(-6 -33) rotate(30)" stroke="#fff8d5" stroke-width="6"><path d="M-28 0H28M0 -28V28"/><circle r="3" fill="#a1592f" stroke="none"/></g>' : ''}</g>`
  }
  function landscape() {
    const spots = [
      [115, 136],
      [329, 124],
      [535, 145],
      [76, 244],
      [257, 237],
      [495, 255],
    ]
    const sites = spots
      .map(([x, y], i) => {
        const level = d.levels[i],
          chosen = T.recommend(d) === i
        return `<g class="ctSite" transform="translate(${x} ${y})" data-town="visit" data-v="${i}"><ellipse rx="52" ry="16" fill="${level ? '#80ad55' : '#c2cc79'}" stroke="${chosen ? '#fff6bd' : '#729d65'}" stroke-dasharray="${level ? '0' : '5 4'}" stroke-width="3"/>
     ${level ? house(-8, 0, 0.8 + (Math.min(3, level) - 1) * 0.1, ['#d96f42', '#28776b', '#5b6e9e'][i % 3]) + tree(25, 2, 0.8, i % 3 === 0) : '<path d="M0 0V-39" stroke="#895634" stroke-width="4"/><path d="M2 -40L30 -33L2 -23Z" fill="' + (chosen ? '#ed6f3d' : '#fff7cf') + '"/>'}
     <rect x="-54" y="7" width="108" height="30" rx="12" fill="${chosen ? '#ffda78' : '#fff9df'}"/><text y="28" text-anchor="middle" font-size="18" font-weight="700" fill="#23473e">${T.sites[i][0]}${level ? ' ×' + level : ''}</text></g>`
      })
      .join('')
    return `<svg class="ctMap" viewBox="0 0 640 304" aria-label="溪湾镇地图，点旗子开工，也可从下方选址">
   <rect width="640" height="304" fill="#a8dfef"/><circle cx="490" cy="49" r="34" fill="#ffdf87"/>
   <path d="M24 39h99m-84 -10h53m227 -5h68m-47 -10h24" stroke="#effaf5" stroke-width="11" stroke-linecap="round"/>
   <path fill="#7fb4a7" d="M0 89L70 61 113 80 218 16 284 70 323 54 428 98 520 56 586 24 640 68V176H0Z"/>
   <path fill="#deeee1" d="M179 40L218 16 249 41 219 36 210 44 203 37Z"/>
   <path fill="#6eaa71" d="M0 72Q98 107 203 67T414 80T640 68V170H0Z"/>
   <path fill="#a7cc75" d="M0 92Q138 69 266 94T640 80V304H0Z"/>
   <path d="M401 79Q500 143 418 185T363 310" stroke="#ecd58a" stroke-width="65" fill="none"/>
   <path d="M401 79Q500 143 418 185T363 310" stroke="#5fb9cc" stroke-width="49" fill="none"/>
   <path d="M417 106l16 10m-10 58 15 -11m-82 92-4 14m14 -45 20 -16" stroke="#bcf0ea" stroke-width="4" stroke-linecap="round"/>
   <path d="M-5 182Q122 169 242 180T413 169L563 194 650 170M166 90L187 173 137 286M311 186L284 246" stroke="#ecd18a" stroke-width="17" fill="none"/>
   ${Array.from({ length: 22 }, (_, i) => tree(i * 32, 90 + (i % 3) * 10, 0.45 + (i % 4) * 0.08)).join('')}
   ${tree(38, 151, 1.1, true)}${tree(602, 126, 1.2)}${tree(593, 243, 0.84)}${tree(179, 266, 1.1)}
   ${house(218, 143, 1.05, '#bc603c')}
   ${d.built[0] ? house(179, 220, 0.87, '#d97743') : ''}
   ${d.built[1] ? house(334, 197, 0.85, '#538099', 1) : ''}
   ${d.built[2] ? '<path d="M397 180L497 188" stroke="#93583b" stroke-width="28"/><path d="M397 180L497 188" stroke="#f3c17d" stroke-dasharray="10 2" stroke-width="23"/>' : ''}
   ${d.built[3] ? '<path d="M391 259l8 -65h17l10 65" fill="#fff0d2"/><path d="M395 222h26m-25 -21h22" stroke="#db5c41" stroke-width="12"/><path d="M393 193l14 -15 16 15" fill="#31524a"/>' : ''}
   ${sites}</svg>`
  }
  function header() {
    return `<div class="ctHeader"><div><span>第 ${d.round + (d.job?.phase === 'report' ? 0 : 1)} 单 · ${d.built.filter(Boolean).length}/4 座公共建筑</span><h1>溪湾镇</h1></div>${btn(screen === 'journal' ? 'close' : 'journal', screen === 'journal' ? '返回小镇' : '成长手帐', '', 'ctLight')}</div>
   <div class="ctStock">${d.stock.map((x, i) => `<div>${icon(i)}<span>${resources[i]}</span><b>${x}</b></div>`).join('')}</div>`
  }
  function festival() {
    const f = T.fair(d)
    return !f.open
      ? ''
      : `<section class="ctBrief"><b>节庆第 ${d.fairs + 1} 期 · ${f.name}</b><p>四座建筑都在运转，镇民想办一场庆典。举办后将消耗物资、挂起彩旗，再轮换下一个主题。</p>
    <small>预算　${stock(f.prices)}</small>${f.can ? btn('fair', '全镇一起庆祝', '', 'ctMain') : '<p>还缺　' + stock(f.need) + '</p>'}</section>`
  }
  function goal() {
    if (d.goal === -1) return ''
    const p = T.cost(d, d.goal)
    return (
      '<p class="ctNote"><b>共同目标 · ' +
      p.name +
      '</b><br>' +
      (p.can ? '材料已齐，回镇就能开工。' : '还缺 ' + stock(p.need)) +
      '</p>'
    )
  }
  function map() {
    const i = T.recommend(d),
      pair = [0, 1].map((p) => T.profile(d, p, books)[0])
    return `<div class="ctCols"><section class="ctCard ctLand">${landscape()}
     <div class="ctPad"><div class="ctFlex"><h2>选一处开工</h2><small>支持双机接力</small></div>
     <p>一个人安排场地，一个人装车发货。留货盖建筑，卖货赚镇币。两人去议事厅选共同目标。</p>
     ${goal()}${festival()}<div class="ctLots">${T.sites.map(([name], id) => btn('visit', icon(id % 3) + '<span>' + name + '<small>' + (id === i ? '推荐开工' : T.goods[id % 3] + ' · ' + d.levels[id] + ' 单') + '</small></span>', id, id === i ? 'ctPick' : '')).join('')}</div>
     <div class="ctBrief">${pair.map((p, k) => '<p><strong>' + T.roles[k] + '</strong>　' + p.name + ' · ' + p.status + '</p>').join('')}</div>
     ${btn('visit', '一起去' + T.sites[i][0] + '　→', i, 'ctMain')}</div></section>
     <aside class="ctCard ctPad"><h2>镇民议事厅</h2><p>选定目标，地图会推荐缺料的生产区。材料够了就能施工，离开小镇不会扣物资。</p>
     ${T.districts
       .map((_, k) => {
         const p = T.cost(d, k)
         return `<div class="ctProject"><svg width="62" height="62" viewBox="0 0 82 82" aria-hidden="true">${house(40, 69, 0.98, ['#da7144', '#599f82', '#77849e', '#c45c39'][k], k === 1 ? 1 : 0)}</svg><div><h3>${p.name} ${p.built ? '· 已落成' : ''}</h3><p>${p.bonus}</p>${p.built ? '' : '<small>造价　' + stock(p.prices) + '</small>' + (p.can ? btn('build', '建造' + p.name, k, 'ctLight') : '<small class="ctNeed">还缺　' + stock(p.need) + '</small>' + btn('goal', d.goal === k ? '已定为目标 · 取消' : '设为共同目标', k, d.goal === k ? 'ctPick' : 'ctLink'))}</div></div>`
       })
       .join('')}
     ${d.built.every(Boolean) ? '<p class="ctNote">四座建筑都在运转！试试让每个生产区都完成 3 次配送。</p>' : ''}</aside></div>`
  }
  function tip(m) {
    const j = d.job
    return `${j.notice ? '<p role="alert" class="ctWarn">' + esc(j.notice) + '</p>' : ''}
    ${m.hint ? '<p class="ctNote">' + esc(m.hint) + '</p>' : ''}
    ${j.help[m.stage] === 2 ? '' : btn('hint', m.hint ? '看一种可行方案' : '需要线索 · 记为辅助完成', '', 'ctLink')}`
  }
  function controls(k, name, n, min, max) {
    return `<div class="ctCounter"><b>${name}</b>${btn(k, '−', n - 1, 'ctLight', 'aria-label="减少' + name + '" ' + (n <= min ? 'disabled' : ''))}<strong>${n}</strong>${btn(k, '+', n + 1, 'ctLight', 'aria-label="增加' + name + '" ' + (n >= max ? 'disabled' : ''))}</div>`
  }
  function field(j, frozen = false) {
    return `<div class="ctField ${j.west ? 'ctWest' : ''}" style="--size:${j.limit};--row:${palette[j.site % 3]}">${Array.from(
      { length: j.limit * j.limit },
      (_, n) => {
        const x = (n % j.limit) + 1,
          y = Math.floor(n / j.limit) + 1
        return btn(
          'cell',
          '',
          n,
          x <= j.x && y <= j.y ? ((j.west ? x === 1 : y === j.y) ? 'ctFront' : 'ctOn') : '',
          'aria-label="宽 ' + x + ' 深 ' + y + '" ' + (frozen ? 'disabled' : ''),
        )
      },
    ).join('')}</div>`
  }
  function phase(j, m) {
    return `<div class="ctFlex"><b class="ctRole">${m.role}</b><small>${m.title} · ${m.size}</small></div>`
  }
  function layout(j, m) {
    return `<div class="ctCols"><section class="ctCard ctPad">${phase(j, m)}<h2>${T.sites[j.site][2]}</h2><p>${esc(m.task)}</p>
    ${j.previous ? '<p class="ctNote">上一版产出 ' + j.previous + ' 份。换种摆法试试。</p>' : ''}${field(j)}<p>点一个格子，把它作为右下角。每格出 1 份货，临路的金色区域（${m.side}）每格额外出 1 份。</p>
    <div class="ctDims">${controls('x', '宽', j.x, 1, j.limit)}${controls('y', '深', j.y, 1, j.limit)}</div>
    ${factory(j)}${route(j)}${tip(m)}${btn('deliver', '试运行并交接　→', '', 'ctMain')}${!j.errors[0] && !j.help[0] && !j.previous ? btn('change', '换个生产区', '', 'ctLink') : ''}</section>
    <aside class="ctCard ctPad"><h2>这一单怎么分工</h2><p>${esc(m.reason)}</p>
    <div class="ctBrief"><b>01　${T.names[j.a]}</b><p>先预测产量，再试运行。换个形状，临路的格数会变吗？</p></div>
    <h3>02　${T.names[j.b]}</h3><p>把产量交给调度员。一起看看镇上更缺${m.good}还是镇币。</p>${needs(j)}</aside></div>`
  }
  function needs(j) {
    const k = j.site % 3
    if (d.goal >= 0) return goal()
    return T.districts
      .map((_, i) => T.cost(d, i))
      .filter((p) => !p.built && p.prices[k] > 0)
      .map(
        (p) =>
          '<p class="ctNote"><b>' +
          p.name +
          '</b>　' +
          (p.can ? '材料已齐，交货后就能建造。' : '还缺 ' + stock(p.need)) +
          '</p>',
      )
      .join('')
  }
  function handoff(j, m) {
    return `<section class="ctCard ctPad ctSingle"><b class="ctRole">规划师 → 调度员</b><h2>${m.title}产出 ${m.quantity} 份${m.good}</h2>
     <div class="ctMini">${field(j, true)}<div><b>${m.proof[0]}</b><p>${j.x} × ${j.y} 格，加上临路的 ${m.front} 格奖励。</p></div></div>
     <p class="ctNote">本单储电 ${T.works(j).energy} 格。把设备或接力码交给伙伴。规划师先用自己的话说说，为什么有这么多货？调度员再说说，镇里现在缺什么？</p>
     ${btn('take', '我来接货　→', '', 'ctMain')}${j.a !== 'boxes' ? btn('revise', '先商量一下，重新布局', '', 'ctLink') : ''}</section>`
  }
  function cargo(m, j) {
    const c = m.contract
    return `<div class="ctCargo"><div class="ctFlex"><strong>留镇 ${m.reserve}</strong><strong>出售 ${m.ship}</strong></div>
     <div class="ctBar"><i style="width:${(100 * m.reserve) / c.total}%"></i><i style="width:${(100 * m.ship) / c.total}%"></i></div>
     <small>${m.li ? '已安排 ' + c.count + ' 辆车 · 合计分配 ' + (m.ship + m.reserve) + ' / ' + c.total + ' 份' : '发车后将收入 ' + m.price + ' 枚镇币'}</small></div>`
  }
  function split(j, m) {
    const c = m.contract
    return `<div class="ctCols"><section class="ctCard ctPad">${phase(j, m)}<h2>这批${m.good}怎么送？</h2><p>伙伴送来 ${c.raw} 份${c.extra ? '，邻镇补给 ' + c.extra + ' 份' : ''}，共 <strong>${c.total} 份</strong>。全部分完，每卖 1 份得 1 枚镇币。</p>
   <div class="ctModes">${T.contracts(j)
     .map((p, i) =>
       btn('contract', p.name, i, i === j.choice ? 'ctPick' : '', 'aria-pressed="' + (i === j.choice) + '"'),
     )
     .join('')}</div>
   <div class="ctBrief"><b>${c.text}</b><p>先估一估，再拖动滑杆装车。</p></div>
   ${factory(j)}${route(j)}<div id="ctDispatch">${cargo(m, j)}</div>
   <label for="ctRange">${m.li ? '每车装多少份' : '留给小镇多少份'}</label>
   <input id="ctRange" type="range" min="0" max="${c.total}" step="1" value="${j.amount}">
   <div id="ctSteps">${controls('amount', m.li ? '每车' : '留镇', j.amount, 0, c.total)}</div>
   ${tip(m)}${btn('ship', '检查货单并发车　→', '', 'ctMain')}</section>
   <aside class="ctCard ctPad"><h2>调度台</h2><p>${esc(m.reason)}</p><p>两份合同都能完成。居民优先能多留货，商队优先能多赚镇币。换合同会重新装车。</p>${needs(j)}<div class="ctMini">${field(j, true)}<b>伙伴的场地<br>${j.x} × ${j.y} 格</b></div></aside></div>`
  }
  function history(l) {
    return `<article class="ctBrief"><h3>第 ${l.round} 单 · ${esc(T.sites[l.site][0])} · ${esc(l.contract)}</h3>
     <p>入库　${stock(l.gain)}</p>${l.steps.map((s, i) => '<small>' + T.roles[i] + ' · ' + esc(l.results[i]) + '</small><p>' + esc(s) + '</p>').join('')}</article>`
  }
  function compare(j) {
    const c = T.contracts(j),
      delta = c[1 - j.choice].keep - c[j.choice].keep
    return (
      '改成“' +
      c[1 - j.choice].name +
      '”，小镇会' +
      (delta > 0 ? '多' : '少') +
      '留 ' +
      Math.abs(delta) +
      ' 份' +
      T.goods[j.site % 3] +
      '，同时' +
      (delta > 0 ? '少' : '多') +
      '赚 ' +
      Math.abs(delta) +
      ' 枚镇币。你们觉得哪种更合适？'
    )
  }
  let netOpen = false,
    layerNet = 0,
    toolNet = 0,
    engineer = 0
  const netNames = ['道路', '电网', '水管'],
    weather = ['洪水冲路', '雷击断电', '冻裂水管']
  const netCoord = (i) => 'ABCDEFG'[i % 7] + (1 + Math.floor((i % 49) / 7))
  const probeNet = []
  function netPanel() {
    const g = d.net,
      k = layerNet
    const broken = g ? g.cells.flatMap((v, i) => (v % 4 === 2 ? [i] : [])) : []
    const top =
      '<section class="ctCard ctPad">' +
      btn(
        'netToggle',
        (netOpen ? '收起' : '打开') +
          '管网台 · ' +
          (broken.length ? broken.length + ' 处故障' : '道路 / 电网 / 供水'),
        '',
        'ctMain',
      )
    if (!netOpen) return top + '</section>'
    if (!g)
      return (
        top +
        '<h3>两个人，三张网</h3><p>一人把路修过河，一人接电和铺管。开启后按达标户数结算，缺少货桥或水塔时先借用容量 1 的临时设施。每第三单后可能发生灾害。</p>' +
        btn('netStart', '空地自建', 0, 'egSoft') +
        btn('netStart', '示范小镇', 1, 'ctMain') +
        '</section>'
      )
    const { routes, pump, served } = T.network(g)
    const states = g.cells.slice(k * 49, k * 49 + 49).map((v) => v % 4)
    const active = (i) => paths[i] && (k !== 2 || pump)
    const point = (i) => (i % 7) * 48 + 24 + ' ' + (Math.floor(i / 7) * 48 + 24)
    const icons = { 0: '⚡', 21: '🏭', 42: '🗼', 24: '🌉', 6: '🏡', 27: '🏠', 48: '🏘️' }
    const tabs = (action, labels, choice) =>
      labels
        .map((s, i) =>
          btn(action, s, i, choice === i ? 'ctMain' : 'egSoft', 'aria-pressed="' + (choice === i) + '"'),
        )
        .join(' ')
    const sim = T.flow(g),
      data = sim.layers[k],
      previous = g.before ? T.flow(g.before, !!g.peak).layers[k] : null
    const wide = (i) => g.wide?.includes(k * 49 + i)
    const taken = (g.wide || []).filter((n) => Math.floor(n / 49) === k).length
    const unit = ['分钟', 'kW', 'kPa'][k]
    const metric = (a, h) =>
      a.values[h] == null ? '未送达' : a.values[h] + (k === 1 ? '/' + sim.demand : '') + ' ' + unit
    const rows = T.homes
      .map(
        (h) =>
          '<div style="display:flex;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid #22483320"><b>' +
          netCoord(h) +
          '</b><span>' +
          (previous ? metric(previous, h) + ' → ' : '') +
          metric(data, h) +
          '</span><b style="color:' +
          (data.good(h) ? '#207450' : '#ac401b') +
          '">' +
          (data.good(h) ? '达标' : !data.routes[h] ? '中断' : ['延误', '缺电', '低压'][k]) +
          '</b></div>',
      )
      .join('')
    const info = [
      '每户派 ' +
        sim.demand +
        ' 辆车，每步 1 分钟。普通路段容量 4 辆，每超 1 辆多等 2 分钟。G1、G7 要在 13 分钟内到达，G4 限时 10 分钟。',
      '每段上限 4 kW，先供水泵 1 kW，再按 G1、G4、G7 分配。每户需要 ' +
        sim.demand +
        ' kW。负载率 = 请求功率 ÷ 上限。',
      '每户流量 ' +
        sim.demand +
        '，出塔 100 kPa，入户至少 40 kPa。普通管每格损失 2 + 流量，加粗后损失减半向上取整。每经过一个住户节点再减 1。',
    ][k]
    const selected = probeNet[k],
      amount = data.load[selected],
      limit = wide(selected) ? 8 : 4
    const details =
      selected == null || !states[selected] || states[selected] === 2
        ? '选「测量」再点线路读数。'
        : netCoord(selected) +
          ' · ' +
          [
            amount + ' 辆 / 容量 ' + limit + '，多等 ' + Math.max(0, amount - limit) * 2 + ' 分钟',
            amount + ' ÷ ' + limit + ' = ' + Math.round((amount * 100) / limit) + '% 负载',
            '流量 ' +
              amount +
              '，本站压降 ' +
              (amount ? Math.ceil((2 + amount) / (wide(selected) ? 2 : 1)) : 0) +
              ' kPa',
          ][k]
    let trial = ''
    if (
      toolNet === 5 &&
      selected != null &&
      states[selected] % 2 &&
      !wide(selected) &&
      taken < 6 &&
      !T.terminal(k, selected)
    ) {
      const plan = { ...g, wide: [...(g.wide || []), k * 49 + selected] }
      const result = T.flow(plan).layers[k]
      trial =
        '<details><summary>先猜一猜，扩建 ' +
        netCoord(selected) +
        ' 会帮到哪一户？</summary><p>单格试算，不改小镇</p>' +
        T.homes.map((h) => netCoord(h) + ' · ' + metric(data, h) + ' → ' + metric(result, h)).join('<br>') +
        '</details>'
    }
    const lab =
      '<div style="padding:10px;background:#eff6ea;color:#23453d;border-radius:14px;margin:10px 0">' +
      tabs('netDemand', ['日常', '高峰 ×2'], +!!g.peak) +
      ' ' +
      btn('netBase', g.before ? '更新基准' : '记录改造前', 0, 'egSoft') +
      '<p><b>' +
      ['到达时间', '实际供电 / 需求', '入户水压'][k] +
      ' · ' +
      (previous ? '原图 ' + previous.count + ' → ' : '') +
      '现在 ' +
      data.count +
      '/3</b></p>' +
      rows +
      '<small>' +
      (previous ? '两图按当前需求重算。更新基准会覆盖原图。' : '切换高峰自动记录原图。') +
      ' 高峰每项达标额外 +1 镇币。</small></div>'
    const paths = routes[k],
      ink = ['#475568', '#bb700b', '#087eaf'][k]
    let svg = ''
    for (let i = 0; i < 49; i++) {
      const x = (i % 7) * 48,
        y = Math.floor(i / 7) * 48
      svg +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="48" height="48" rx="5" fill="' +
        (i % 7 === 3 ? '#9ddbea' : (i + (i % 7)) % 3 ? '#d7ebc2' : '#c7e4b8') +
        '" stroke="#fff9"/>'
    }
    states.forEach((s, i) => {
      if (!s) return
      const color = active(i) ? ink : '#929d9e'
      for (const j of T.neighbors(i))
        if (states[j] && j > i) {
          const line = ' d="M' + point(i) + ' L' + point(j) + '"'
          svg +=
            '<path' +
            line +
            ' stroke="' +
            (s === 2 || states[j] === 2 ? '#cc5740' : color) +
            '" stroke-width="' +
            [16, 5, 10][k] +
            '"/>'
          if (!k) svg += '<path' + line + ' stroke="#ffeda6" stroke-width="2" stroke-dasharray="6 5"/>'
        }
      svg += '<circle transform="translate(' + point(i) + ')" r="7" fill="' + color + '"/>'
    })
    let controls = ''
    states.forEach((s, i) => {
      const fixed = T.terminal(k, i) || (k === 0 && i % 7 === 3)
      const mark = s === 2 ? '⛔' : s === 3 ? '🛡️' : icons[i] || ''
      svg +=
        '<text transform="translate(' +
        point(i) +
        ')" y="7" font-size="21" text-anchor="middle">' +
        mark +
        '</text>'
      svg +=
        '<text transform="translate(' +
        point(i) +
        ')" x="-21" y="-12" fill="#264952" font-size="9">' +
        netCoord(i) +
        '</text>'
      if (!fixed && s && s !== 2) {
        const v = data.load[i]
        const warn = k === 2 ? v >= 5 && !wide(i) : v > (wide(i) ? 8 : 4)
        svg +=
          '<g transform="translate(' +
          point(i) +
          ')"><rect x="0" y="5" width="22" height="16" rx="5" fill="' +
          (warn ? '#b23921' : wide(i) ? '#087567' : '#324a5d') +
          '"/><text x="11" y="17" font-size="11" fill="white" text-anchor="middle">' +
          (wide(i) ? '↑' : '') +
          v +
          '</text>' +
          (selected === i
            ? '<rect x="-22" y="-22" width="44" height="44" fill="none" stroke="#e07120" stroke-width="3"/>'
            : '') +
          '</g>'
      }
      controls += btn(
        'netCell',
        '',
        i,
        '',
        'aria-label="' +
          netCoord(i) +
          ' ' +
          ['空地', '线路', '故障', '加固'][s] +
          '" style="padding:0;margin:0;min-width:0;min-height:0;border:0;background:transparent;box-shadow:none" ' +
          (fixed ? 'disabled' : ''),
      )
    })
    ;[...T.homes, ...(k === 1 ? [42] : [])].forEach((i, z) => {
      if (!data.routes[i] || !data.values[i]) return
      const motion =
        '<animateMotion path="M' +
        data.routes[i].map(point).join(' L') +
        '" dur="' +
        (k ? data.routes[i].length : data.values[i]) * 0.47 +
        's" begin="-' +
        z +
        's" repeatCount="indefinite"/>'
      svg += k
        ? '<circle r="5" stroke="' +
          ink +
          '" stroke-width="2" fill="' +
          (k === 1 ? '#fff173' : '#bffaff') +
          '">' +
          motion +
          '</circle>'
        : '<g><rect x="-12" y="-7" width="24" height="14" rx="4" fill="#ed5538" stroke="white"/><rect x="3" y="-5" width="5" height="10" fill="#ffeda6"/>' +
          motion.replace('path=', 'rotate="auto" path=') +
          '</g>'
    })
    // Test a single outage without changing the shared town.
    let risk = 0,
      weak = ''
    states.forEach((v, i) => {
      if (v !== 1 || T.terminal(k, i) || !paths[i]) return
      const cells = g.cells.slice()
      cells[k * 49 + i] = 2
      const after = T.network({ cells }).served
      const lost = served.reduce((n, v, j) => n + v - after[j], 0)
      if (lost > risk) {
        risk = lost
        weak = netCoord(i)
      }
    })
    const advice = risk
      ? '试着给 ' + weak + ' 加固或修一条备用线。这里断开会中断 ' + risk + ' 项到户服务。'
      : '当前通路没有未加固的单点故障。'
    const errors = broken
      .map((n) =>
        btn('netLayer', weather[Math.floor(n / 49)] + ' ' + netCoord(n), Math.floor(n / 49), 'egSoft'),
      )
      .join(' ')
    const last = players[g.actor] + ' · ' + netNames[Math.floor(g.last / 49)] + ' ' + netCoord(g.last)
    const tip = [
      '从 A4 工厂经 D4 货桥到右岸。',
      '从 A1 电站接到三户和 A7 水塔。',
      '从 A7 水塔供水。' + (pump ? '水泵已通电。' : '水泵停机！先检查电网 A1 → A7。'),
    ][k]
    return (
      top +
      '<div style="max-width:500px;margin:12px auto">' +
      tabs(
        'netLayer',
        netNames.map((v, i) => v + ' ' + served[i] + '/3'),
        k,
      ) +
      '<p>' +
      tip +
      '灰线未接通。数字是' +
      ['车流', '请求功率', '流量'][k] +
      '，橙红为高负担，↑ 已扩建。</p>' +
      '<div style="position:relative"><svg style="display:block;width:100%" viewBox="0 0 336 336">' +
      svg +
      '</svg><div style="position:absolute;inset:0;display:grid;grid-template:repeat(7,1fr)/repeat(7,1fr)">' +
      controls +
      '</div></div>' +
      '<p>' +
      tabs(
        'netTool',
        [
          '铺设',
          '拆除',
          '抢修',
          '加固 ' + states.filter((v) => v === 3).length + '/3',
          '扩建 ' + taken + '/6',
          '测量',
        ],
        toolNet,
      ) +
      '</p>' +
      '<b>' +
      esc(details) +
      '</b>' +
      trial +
      '<p>' +
      info +
      '</p><small>点扩建再点线路，容量翻倍或水阻减半。再点可回收。也可另铺支线，系统按当时负载选路。</small>' +
      lab +
      '<b>连通情况 · ' +
      T.homes.map((i) => netCoord(i) + (active(i) ? ' ✓' : ' 中断')).join('　') +
      '</b><p>' +
      (errors || '无故障') +
      ' · 已修 ' +
      g.fixes +
      ' 处</p>' +
      '<p>' +
      (served[k] ? advice : '先让至少一户接通，再检查哪一格最怕断开。') +
      '</p>' +
      '<p>点故障标签切换线路，选抢修再点红标。也能绕行或加固。' +
      (invite ? '' : tabs('netSeat', players.slice(0, 2), engineer)) +
      '</p><small>最近施工 ' +
      last +
      '</small><p>' +
      btn('netStorm', '模拟' + weather[k], '', 'egSoft') +
      ' 下次发货按当前线路结算。</p><small>每户足额供电 +1 镇币。准时送达、水压达标户数分别决定货桥和水塔可用容量的比例。每层最多加固三格。</small></div></section>'
    )
  }
  function publicWorks() {
    if (!d.utilities) return ''
    return (
      '<div class="egPair">' +
      d.utilities.plots
        .map((p, k) => {
          if (!p) return ''
          const { cap, detail } = T.missions.utility(p.goal, k, p.mat)
          const cols = Array.from(p.goal, (v) => [String([0, 1, 3][p.mat]).repeat(+v), 0, 2, 2, 0])
          const unit = k ? ' 格' : ' 份'
          return (
            '<section class="ctCard ctPad"><h3>' +
            (k ? '山坡水塔 · 灌溉' : '溪口货桥 · 通车') +
            ' ' +
            cap +
            unit +
            '/单</h3><div style="max-width:210px;margin:auto">' +
            sculpture({ cols }, { passive: true, angle: 0, level: 6 }) +
            '</div><p>' +
            T.missions.materials[p.mat] +
            ' · ' +
            detail +
            '</p><b>累计' +
            (k ? '供水' : '运输') +
            ' ' +
            p.total +
            unit +
            '</b></section>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function report(j) {
    return `<section class="ctCard ctPad ctSingle"><b class="ctRole">两人协作完成</b><h2>货到了，小镇已入账！</h2>
     ${j.service ? '<p>' + esc(j.service) + '</p>' : ''}
     ${history(d.log[0])}
     ${goal()}<p>${[j.a, j.b].map((k, i) => T.roles[i].split(' · ')[0] + ' · ' + T.names[k] + ' · ' + T.profile(d, i, books).find((s) => s.k === k).status).join('<br>')}</p>
     <p>${
       T.districts
         .map((_, i) => T.cost(d, i))
         .filter((p) => p.can)
         .map((p) => p.name)
         .join('、') || ''
         ? '议事厅有建筑可以动工了。'
         : '回到地图，看看下一批需要什么材料。'
     }</p>
     <details class="ctNote"><summary>想一想，换另一份合同会怎样？</summary><p>${compare(j)}</p></details>
     ${btn('home', '回镇看变化', '', 'ctMain')}${btn('journal', '查看两人的复习安排', '', 'ctLink')}</section>`
  }
  function journal() {
    return `<div class="ctCols">${[0, 1]
      .map(
        (i) =>
          '<section class="ctCard ctPad"><h2>' +
          T.roles[i] +
          '</h2><p>' +
          (i ? '编程快递' : '引水工程') +
          ' · ' +
          T.pathStatus(d, i) +
          '</p><p>' +
          (i ? '自动化工厂' : '小镇电网') +
          ' · ' +
          T.pathStatus(d, i + 2) +
          '</p>' +
          T.profile(d, i, books)
            .map(
              (r, k) =>
                `<div class="ctBrief"><div class="ctFlex"><b>${k === 0 ? '下一单优先 · ' : ''}${r.name}</b><small>${r.status}</small></div><p>${r.attempts} 次完工 · ${r.failed} 次修正或提示 · 独立阶段 ${r.level}/5</p><small>${esc(r.reason)}</small></div>`,
            )
            .join('') +
          '</section>',
      )
      .join('')}</div>
     <section class="ctCard ctPad"><h2>复习约定</h2><p>两个角色分别安排。第一次独立完成后，按 1、3、7、14、30 天回访。做错再修正或用线索，明天换条件复习。提前加练和最近重复条件不升级。积木岛只影响初始推荐，不改变课程分数。</p><p>路线选做，撤回调整或未接通后次日再练。双机换人时请传接力码。清理应用或浏览器数据会删除小镇，课程备份不包含小镇。</p><h2>最近 30 单</h2>${d.log.map(history).join('') || '<p>还没发车，先到地图上选一个生产区。</p>'}</section>`
  }
  function factory(j) {
    const r = T.works(j),
      plan = j.phase === 'layout'
    const part = plan
      ? '<p>每班选一种电源，先满足居民。三班都够用才能开厂。每批用 3 格电，试着存够两批。</p>' +
        r.shifts
          .map(
            (s, i) =>
              '<div class="ctShift"><div class="ctFlex"><b>' +
              s.name +
              ' · 需要 ' +
              s.need +
              ' 格</b><strong>' +
              s.note +
              '</strong></div><div class="ctModes">' +
              [s.sun, s.wind]
                .map((v, k) =>
                  btn(
                    'work',
                    (k ? '风力 ' : '日照 ') + v + ' 格',
                    i * 2 + k,
                    s.value === k + 1 ? 'ctPick' : 'ctLight',
                    'aria-pressed="' + (s.value === k + 1) + '"',
                  ),
                )
                .join('') +
              '</div></div>',
          )
          .join('')
      : !r.energy
        ? '<p>这单没存够电。下次交接前，让规划师给三班接线，至少存 3 格。正常发货不受影响。</p>'
        : '<p>用回收料补库存。每步 1 格电，整批产 2 份。重复上批会执行刚完成的三步。发车时只结算成品。</p><b>木料　' +
          r.recipes[0] +
          '</b><br><b>石材　' +
          r.recipes[1] +
          '</b><div class="ctKeys">' +
          r.labels.map((v, k) => btn('work', v, k, k === 6 ? 'ctPick' : 'ctLight')).join('') +
          '</div><p>' +
          (r.code || '点工序编排生产线') +
          '</p><b>' +
          r.status +
          '</b><p>' +
          r.summary +
          ' · 剩余 ' +
          r.left +
          ' 格</p>'
    return (
      '<details class="ctWorks"><summary>' +
      (plan ? '小镇电网' : '自动化工厂') +
      ' · ' +
      T.pathStatus(d, plan ? 2 : 3) +
      '</summary><div class="ctBattery"><b>储电 ' +
      r.energy +
      '/6</b>' +
      Array.from(
        { length: 6 },
        (_, k) => '<i class="' + (k < r.left ? 'live' : k < r.energy ? 'spent' : '') + '"></i>',
      ).join('') +
      '</div>' +
      part +
      '</details>'
    )
  }
  function route(j) {
    const r = T.trail(j)
    return (
      '<details class="ctRoute"><summary>' +
      r.title +
      ' · ' +
      (r.ok ? '已接通' : T.pathStatus(d, j.phase === 'layout' ? 0 : 1)) +
      '</summary><p>' +
      r.note +
      '</p><b>' +
      r.clue +
      '</b><p>' +
      r.legend +
      '</p><div class="ctGrid" style="--cols:' +
      r.size +
      '">' +
      r.cells.map((c) => '<span class="' + c.color + '">' + c.mark + c.z + '</span>').join('') +
      '</div><p>' +
      (r.steps || '等待指令') +
      '　' +
      r.steps.length +
      '/' +
      r.max +
      '</p><b aria-live="polite">' +
      r.status +
      '</b><div class="ctArrows">' +
      ['↑', '→', '↓', '←', '撤回', '清空'].map((v, k) => btn('route', v, k, 'ctLight')).join('') +
      '</div></details>'
    )
  }
  function relay() {
    return (
      '<section class="ctCard ctPad ctSingle"><h2>双手机接力</h2><p>首次用空镇接收。两台手机轮流传整段码，含小镇、两人的学习进度和最近 5 单，只发给搭档。无需同时在线。</p>' +
      (d.outgoing
        ? '<b>本机已暂停，等伙伴传回新码</b><textarea readonly id="ctOut">' +
          esc(T.send(d)) +
          '</textarea>' +
          btn('copy', '复制接力码', '', 'ctMain') +
          '<small>复制不成功可长按全选复制。只在对方还没接收时撤销，否则将无法回传。</small>' +
          btn('cancel', '撤销未接收的交接', '', 'ctLink')
        : btn('send', '生成接力码并暂停本机', '', 'ctMain') + btn('close', '返回小镇', '', 'ctLink')) +
      '<textarea placeholder="在此粘贴伙伴发来的接力码" id="ctIn"></textarea>' +
      btn('receive', '接收并继续经营', '', 'ctLight') +
      '<p id="ctMsg" role="status"></p></section>'
    )
  }
  function transfer(op, host) {
    const msg = (v) => {
      const el = host.querySelector('#ctMsg')
      if (el) el.textContent = v
    }
    if (op === 'copy') {
      const area = host.querySelector('#ctOut')
      area.focus()
      area.select()
      area.setSelectionRange(0, area.value.length)
      try {
        if (document.execCommand('copy')) return msg('已复制，发给搭档即可')
      } catch {}
      return msg('请长按文本全选复制')
    }
    try {
      if (localStorage.getItem(T.key) !== last) throw Error()
      if (op === 'relay') screen = 'relay'
      else {
        const next = T.read(last)
        if (op === 'receive') {
          try {
            d = T.receive(next, host.querySelector('#ctIn').value)
          } catch (e) {
            return msg(e.message)
          }
        } else {
          if (op === 'cancel') {
            if (!host.querySelector('#ctConfirm')) {
              host.querySelector('[data-town=cancel]').outerHTML =
                '<div id="ctConfirm">' + btn('cancel', '确认尚未接收，恢复本机', '', 'ctLight') + '</div>'
              return
            }
            delete next.outgoing
          } else T.send(next)
          d = next
        }
        const raw = JSON.stringify(d)
        localStorage.setItem(T.key, raw)
        last = raw
        screen = 'map'
      }
    } catch {
      warning = '本地进度已变化或写入失败，请重新读取。'
    }
    host.innerHTML = render()
    host.scrollIntoView({ block: 'start' })
  }
  const seatKey = 'creek.family.1'
  const onHost = () => location.origin === 'http://127.0.0.1:39462'
  const queue = []
  let invite = '',
    snapshot = null,
    pending = false,
    notice = '',
    online = false,
    brush = 1,
    cursor = -1
  const tiles = ['清除', '红瓦屋', '蓝瓦屋', '松林', '果树', '湖水', '小路', '花圃', '风车', '灯塔']
  function symbol(t) {
    const art = [
      '',
      house(36, 62, 0.82, '#cd533e'),
      house(36, 62, 0.82, '#387ea9'),
      tree(36, 64, 1.1),
      tree(36, 64, 1, true),
      '<path fill="#72cbd8" d="M0 0H72V72H0z"/><path stroke="#d6f8ff" stroke-width="4" d="M9 22h23m7 23h24M20 54h12"/>',
      '<path fill="#edcf96" d="M0 0H72V72H0z"/><path fill="#cda978" d="M8 8h27v18H8zm29 25h26v16H37zM6 51h18v12H6z"/>',
      [18, 37, 54]
        .map(
          (x, i) =>
            '<path d="M' +
            x +
            ' 57v-23" stroke="#568b47" stroke-width="5"/><circle cx="' +
            x +
            '" cy="' +
            (i === 1 ? 20 : 34) +
            '" r="11" fill="' +
            (i === 1 ? '#fff2a1' : '#ed775b') +
            '"/>',
        )
        .join(''),
      house(36, 61, 0.78, '#b67941', 1),
      '<path fill="#fff4d7" d="M18 63L25 15H47L54 63Z"/><path fill="#dd6040" d="M20 47H52L50 35H22ZM16 16L36 3L56 16Z"/><path fill="#26566a" d="M26 17H46V28H26Z"/>',
    ]
    return '<svg viewBox="0 0 72 72" aria-hidden="true">' + art[t] + '</svg>'
  }
  const districts = ['溪畔', '松丘', '海湾', '星原']
  const colors = [
    ['#f99b79', '#d55348', '#ae3b35'],
    ['#7ac6f7', '#4588ce', '#326ba6'],
    ['#ffe28a', '#efa943', '#cc8034'],
    ['#90dbaa', '#48a982', '#2d7f69'],
    ['#d8baff', '#9a7ad6', '#7a51b7'],
  ]
  const ink = ['珊瑚', '海蓝', '金黄', '薄荷', '紫藤']
  const players = ['一号', '二号', '合作']
  const marks = ['#006e60', '#bc491c', '#647468']
  const hands = [
    { at: 38, color: 0 },
    { at: 42, color: 1 },
  ]
  let district = 0,
    turn = 0,
    tool = 'add',
    target = 2,
    team = 2,
    slice = 6,
    focus = 40,
    duo = false
  const address = (i) => String.fromCharCode(65 + (i % 9)) + (1 + Math.floor(i / 9))
  function areas() {
    return (
      '<div class="bkTabs">' +
      districts.map((n, i) => btn('area', n, i, i === district ? 'on' : '')).join('') +
      '</div>'
    )
  }
  function project(i, angle = turn) {
    let x = i % 9,
      y = Math.floor(i / 9)
    for (let r = 0; r < angle; r++) [x, y] = [8 - y, x]
    return [270 + (x - y) * 28, 151 + (x + y) * 14]
  }
  function sculpture(g, { passive = false, angle = turn, level = slice, point = null } = {}) {
    const order = g.cols.map((_, i) => i).sort((a, b) => project(a, angle)[1] - project(b, angle)[1])
    const top = 'M0 -14L28 0 0 14 -28 0Z'
    const cell = (i) => {
      const [x, y] = project(i, angle)
      const [s, goal, , assigned] = g.cols[i]
      let html =
        (passive ? '<g' : '<g data-town="' + (point == null ? 'brick' : 'ofCell') + '" data-v="' + i + '"') +
        ' transform="translate(' +
        x +
        ' ' +
        y +
        ')"><path d="' +
        top +
        '" fill="' +
        (goal ? '#fbebbc' : i % 2 ? '#a6d6a3' : '#b9dfad') +
        '" stroke="#ecf5d9" stroke-width="1.2"/>'
      for (let j = 0; j < Math.min(level, s.length); j++) {
        const [a, b, c] = colors[+s[j] % 5]
        html +=
          '<g transform="translate(0 ' +
          -22 * (j + 1) +
          ')"><path d="M-28 0L0 14V36L-28 22Z" fill="' +
          b +
          '"/><path d="M28 0L0 14V36L28 22Z" fill="' +
          c +
          '"/><path d="' +
          top +
          '" fill="' +
          a +
          '" stroke="#fff" stroke-opacity=".4"/><ellipse cy="1" rx="9" ry="5" fill="' +
          c +
          '"/><ellipse cy="-2" rx="9" ry="5" fill="' +
          a +
          '" stroke="white" stroke-opacity=".6"/></g>'
      }
      if (goal > Math.min(level, s.length) && goal <= level)
        html +=
          '<path transform="translate(0 -' +
          goal * 22 +
          ')" d="' +
          top +
          '" fill="#ffffff60" stroke="' +
          marks[assigned] +
          '" stroke-dasharray="4 3" stroke-width="2"/>'
      return html + '</g>'
    }
    const pointers =
      point != null
        ? [point]
        : passive || screen === 'scan' || example
          ? []
          : duo
            ? hands.map((h) => h.at)
            : [focus]
    return (
      '<svg class="bkScene" viewBox="0 0 540 412" aria-label="立体模型' +
      (passive ? '' : '，点击地块搭建') +
      '"><path fill="#6aaf8d" d="M18 263v12l252 126 252-126v-12Z"/>' +
      order.map(cell).join('') +
      pointers
        .map((i, k) => {
          const [x, y] = project(i, angle),
            dy = y - 22 * Math.min(level, g.h[i])
          return (
            '<g pointer-events="none" transform="translate(' +
            x +
            ' ' +
            dy +
            ')"><path d="' +
            top +
            '" stroke="' +
            marks[k] +
            '" stroke-width="4" fill="#ffffff45"/><g transform="translate(' +
            (duo && pointers[0] === pointers[1] ? (k ? 17 : -17) : 0) +
            ' -24)"><rect x="-18" y="-13" width="36" height="24" rx="9" fill="' +
            marks[k] +
            '"/><text text-anchor="middle" y="5" font-size="16" fill="white">' +
            (duo ? 'P' + (k + 1) : address(i)) +
            '</text></g></g>'
          )
        })
        .join('') +
      '</svg>'
    )
  }
  function plans(g) {
    const left = g.todo.reduce((a, b) => a + b, 0)
    return (
      '<div class="bkStats"><b>体积 ' +
      g.volume +
      '</b><b>占地 ' +
      g.base +
      '</b><b>外露面 ' +
      g.faces +
      '</b></div>' +
      (g.target
        ? '<p>' +
          (g.complete
            ? '图纸吻合！两人换个方向看看成品。'
            : '图纸 ' + g.target + ' 块 · 还差 ' + left + ' · 多搭 ' + g.extra) +
          '<br>待搭　' +
          g.todo.map((n, i) => players[i] + ' ' + n).join('　') +
          '</p>'
        : '<p>选一份起始图纸，或直接自由搭建。</p>') +
      (!g.volume && !g.target
        ? '<div class="bkTabs">' +
          ['双塔城堡', '阶梯花园', '山形墙'].map((v, i) => btn('preset', v, i)).join('') +
          '</div>'
        : '')
    )
  }
  function mathView(g) {
    const bars = g.front.map((n) => '<span style="--level:' + n + '">' + n + '</span>').join('')
    return (
      '<details class="bkLearn"><summary>几何观察室 · 从正面看有多高？</summary><p>先预测正视图，再对照每列最高的积木。正面固定在第 9 行。</p><div class="bkBars">' +
      bars +
      '</div><p>从底到顶各层块数　' +
      g.layers.join('、') +
      '。加起来是 ' +
      g.volume +
      ' 立方单位。占地只数底层，共 ' +
      g.base +
      ' 平方单位。</p><p>外露面不含贴地的底面。把两块分开再并排，少了几个外露面？</p><p>以 E 列为轴，左右' +
      (g.asym ? '有 ' + g.asym + ' 对高度不同。' : '高度对称。') +
      '试试只动一侧，让两边一样高。</p></details>'
    )
  }
  function controls3D(g) {
    const p = g.cols[focus]
    return (
      '<div class="bkTabs">' +
      [
        ['add', '加一层'],
        ['remove', '拆顶层'],
        ['plan', '改图纸'],
      ]
        .map(([v, t], i) => btn('tool', t, i, tool === v ? 'on' : ''))
        .join('') +
      '</div>' +
      (tool === 'plan'
        ? '<p>选择目标高度和分工，再点格子。0 清除目标，不拆实物。只能改自己的设计或公共图纸。</p><div class="bkTabs">' +
          Array.from({ length: 7 }, (_, i) => btn('target', i, i, target === i ? 'on' : '')).join('') +
          '</div><div class="bkTabs">' +
          players.map((v, i) => btn('assign', v, i, team === i ? 'on' : '')).join('') +
          '</div>'
        : tool === 'add'
          ? '<div class="bkTabs">' +
            ink
              .map((n, i) =>
                btn(
                  'tone',
                  '<i style="background:' + colors[i][1] + '"></i>' + n,
                  i,
                  hands[0].color === i ? 'on' : '',
                ),
              )
              .join('') +
            '</div>'
          : '<p>只能拆除自己放置的顶层积木，底层需要先请搭档移开上面的积木。</p>') +
      '<div class="bkGrid">' +
      g.cols
        .map(([s, h, , who], i) =>
          btn(
            'brick',
            (s.length || h ? s.length : '') +
              (h ? '<small style="color:' + marks[who] + '">/' + h + '</small>' : ''),
            i,
            (i === focus ? 'chosen ' : '') + (h === s.length && h ? 'finished' : ''),
            'aria-label="' +
              address(i) +
              ' 已搭' +
              s.length +
              ' 目标' +
              h +
              ' ' +
              players[who] +
              '" style="--tile:' +
              (s.length ? colors[+s.slice(-1) % 5][0] : h ? '#fff0c5' : '#e4efdf') +
              '"',
          ),
        )
        .join('') +
      '</div><p>俯视图 · 实有 / 目标　<span style="color:#006e60">一号</span>　<span style="color:#bc491c">二号</span>　灰色合作<br>' +
      address(focus) +
      ' · ' +
      p[0].length +
      ' 层' +
      (p[1] ? ' · ' + players[p[3]] + '目标 ' + p[1] : '') +
      (p[0] ? ' · 顶层由' + players[Math.floor(+p[0].slice(-1) / 5)] + '搭建' : '') +
      '</p>'
    )
  }
  // Images live only in this edit session. Only an approved height map crosses the bridge.
  let draft = null,
    example = false
  const prism = CreekPhoto
  function startDraft(fromOffice = false) {
    example = false
    draft = {
      fromOffice,
      mode: 0,
      part: 0,
      shots: [null, null],
      turn: 0,
      brush: 1,
      split: 0,
      heights: Array(81).fill(0),
      check: [],
      missing: [],
      message: '',
      w: 5,
      h: 4,
      depth: 1,
    }
    screen = 'scan'
    notice = ''
  }
  function infer(a, auto = false) {
    if (!a.shots[0]) return
    const read = (s) => prism.sample(s.im, s.corners)
    let out
    try {
      if (a.mode === 0) out = prism.paper(a.shots[0].im, a.shots[0].corners)
      else {
        const front = read(a.shots[0]),
          top = a.shots[1] ? read(a.shots[1]) : null
        if (auto && !a.part) [a.w, a.h] = front.size
        if (auto && top) a.depth = Math.min(9, Math.max(1, Math.round(a.w / top.ratio)))
        out = prism.elevation(front, a.w, a.h, top, top ? a.depth : 1)
      }
    } catch (e) {
      a.message = e.message
      a.invalid = true
      return
    }
    a.invalid = false
    a.message = out.heights.some(Boolean) ? '' : '没有看清积木，请调整四角或手动补上目标。'
    a.heights = out.heights
    a.check = out.check
    a.missing = out.missing || []
  }
  async function decodeScan(src, a) {
    const pic = new Image()
    const uri = typeof src === 'string' ? src : URL.createObjectURL(src)
    try {
      await new Promise((resolve, reject) => {
        pic.onload = resolve
        pic.onerror = reject
        pic.src = uri
      })
      if (draft !== a) return
      const c = document.createElement('canvas')
      const scale = Math.min(1, 1000 / Math.max(pic.naturalWidth, pic.naturalHeight))
      c.width = Math.round(pic.naturalWidth * scale)
      c.height = Math.round(pic.naturalHeight * scale)
      const ctx = c.getContext('2d')
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(pic, 0, 0, c.width, c.height)
      const im = prism.raster(ctx.getImageData(0, 0, c.width, c.height))
      const found = prism.locate(im, !a.mode)
      a.shots[a.part] = { im, uri: c.toDataURL('image/jpeg', 0.85), ...found }
      if (!a.part) {
        a.shots[1] = null
        a.depth = 1
      }
      infer(a, true)
    } finally {
      if (typeof src !== 'string') URL.revokeObjectURL(uri)
    }
  }
  function pickScan(a, camera) {
    if (a.busy) return
    const done = async (src) => {
      if (draft !== a) return
      a.busy = true
      try {
        if (src === 'error') throw Error()
        if (src) {
          if (
            typeof src !== 'string' &&
            (!/^image\/(png|jpeg|webp|heic|heif)$/i.test(src.type) || src.size > 24000000)
          )
            throw Error()
          await decodeScan(src, a)
        }
      } catch {
        a.message = '无法读取。请检查相机权限，或改用清晰的 JPG、PNG 照片。'
      } finally {
        a.busy = false
        if (draft === a) repaint()
      }
    }
    if (window.CreekPhotoPicker) {
      window.creekPhotoReply = (src) => {
        window.creekPhotoReply = null
        done(src)
      }
      window.CreekPhotoPicker.postMessage(camera ? 'camera' : 'album')
    } else {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/jpeg,image/png,image/webp,image/heic,image/heif'
      if (camera) input.setAttribute('capture', 'environment')
      input.onchange = () => done(input.files[0])
      input.click()
    }
  }
  function scanFigure(a, s) {
    const w = a.mode ? a.w : 9,
      h = a.mode ? (a.part ? a.depth : a.h) : 9
    let lines = ''
    const pos = ([x, y]) => x * 1000 + ',' + y * 1000
    try {
      const pt = prism.project(s.corners)
      for (let i = 0; i <= w; i++) lines += 'M' + pos(pt(i / w, 0)) + 'L' + pos(pt(i / w, 1))
      for (let i = 0; i <= h; i++) lines += 'M' + pos(pt(0, i / h)) + 'L' + pos(pt(1, i / h))
    } catch {}
    return (
      '<div class="phView"><img draggable="false" alt="本机照片" src="' +
      s.uri +
      '"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="' +
      lines +
      '" fill="none" stroke="#168272" stroke-width="3"/><polygon points="' +
      s.corners.map(pos).join(' ') +
      '" fill="none" stroke="#f9bc40" stroke-width="7"/></svg>' +
      s.corners
        .map(
          ([x, y], i) =>
            '<button type="button" aria-label="调整角点 ' +
            (i + 1) +
            '" data-corner="' +
            i +
            '" style="left:' +
            x * 100 +
            '%;top:' +
            y * 100 +
            '%">' +
            (i + 1) +
            '</button>',
        )
        .join('') +
      '</div>'
    )
  }
  function scanPage(a) {
    const s = a.shots[a.part],
      first = a.shots[0],
      top = a.shots[1]
    const tabs = (op, choices, active) =>
      '<div class="bkTabs">' +
      choices.map((v, i) => btn(op, v, i, i === active ? 'on' : '')).join('') +
      '</div>'
    const dimension = (label, v, key, max) =>
      '<div class="phDim"><b>' +
      label +
      ' ' +
      v +
      '</b>' +
      btn('dim', '−', key * 2, '', v <= 1 ? 'disabled' : '') +
      btn('dim', '＋', key * 2 + 1, '', v >= max ? 'disabled' : '') +
      '</div>'
    const guide = !a.mode
      ? '在 9×9 方格里每层画一个黑实心点，点之间留白。也可每格涂一种颜色。请拍全四角，不识别手写数字。'
      : a.part
        ? '从正上方拍，正面朝照片下边，左右与第一张一致。沿用正面宽度。'
        : '在浅色无纹理背景上，从正面平视拍一排等大方块，也可以拍涂实的正面轮廓图。保持水平，尽量别让影子盖住轮廓。'
    let preview = ''
    if (first) {
      const heights = a.heights,
        teams = T.divide(heights, a.split),
        tasks = [0, 0, 0]
      const cols = heights.map((v, i) => {
        tasks[teams[i]] += v
        return [
          a.fromOffice ? '132041'.slice(0, v) : String([3, 0, 2][teams[i]]).repeat(v),
          v,
          2,
          teams[i],
          0,
        ]
      })
      const total = tasks.reduce((x, y) => x + y, 0)
      const free = districts.map((_, i) => {
        const g = T.geometry(d, i)
        return !g.target && !g.volume
      })
      preview =
        '<div><h3>② 核对高度 · 每格 0 到 6 层</h3><p>先估一估要用几块，再看模型。选一个高度，点下面的格子改图。橙框表示需要复核。</p>' +
        (a.mode
          ? '<p class="ctNote">' +
            (top
              ? '俯视图只给出占地。同列按正面最高层填充，请逐格核对遮挡处。'
              : '单张正面只还原一排，从底部填实。可补拍俯视图。') +
            (a.missing.length ? '两张图有 ' + a.missing.length + ' 列不一致，请核对。' : '') +
            '</p>'
          : '') +
        tabs('height', [0, 1, 2, 3, 4, 5, 6], a.brush) +
        '<div class="bkGrid phEdit">' +
        heights
          .map((v, i) =>
            btn(
              'changeHeight',
              v || '',
              i,
              a.check.includes(i) ? 'phCheck' : '',
              'aria-label="' +
                address(i) +
                ' ' +
                v +
                ' 层" style="--tile:' +
                (v ? (a.fromOffice ? '#ade2d5' : ['#ade2d5', '#ffd1b0', '#ffe397'][teams[i]]) : '#eff4eb') +
                '"',
            ),
          )
          .join('') +
        '</div>' +
        '<div class="phPreview">' +
        sculpture({ cols, h: heights }) +
        '</div><div class="bkTabs">' +
        btn('look', '转动预览', 1) +
        btn('flip', '左右翻图') +
        '</div>' +
        (a.fromOffice
          ? '<p>定位　' +
            heights
              .map((v, i) => (v ? address(i) + ' × ' + v : ''))
              .filter(Boolean)
              .slice(0, 6)
              .join('、') +
            (heights.filter(Boolean).length > 6 ? '…' : '') +
            '</p>'
          : '') +
        (a.mode
          ? '<p>按原图方向移动，核对在工地上的位置。</p><div class="bkTabs">' +
            ['上移', '右移', '下移', '左移'].map((v, i) => btn('shiftScan', v, i)).join('') +
            '</div>'
          : '') +
        btn(
          'useScan',
          a.fromOffice === 'work'
            ? '带回工地核对 · ' + total + ' 块'
            : a.fromOffice
              ? '带回设计台 · ' + total + ' 块'
              : '用这张图给搭档出任务',
          '',
          'ctLight',
          !total || a.invalid || a.saving || a.busy ? 'disabled' : '',
        ) +
        (a.fromOffice
          ? ''
          : '<h3>③ 分工 · 共 ' +
            total +
            ' 块</h3>' +
            tabs('splitPlan', ['按块数均分', '左右分区', '前后分区'], a.split) +
            '<div class="bkStats"><b>一号 ' +
            tasks[0] +
            '</b><b>二号 ' +
            tasks[1] +
            '</b><b>共建 ' +
            tasks[2] +
            '</b></div><p>选一块空工地。确认后只保存高度和分工，不会自动放砖。</p>' +
            '<div class="bkTabs">' +
            districts
              .map((n, i) => btn('siteScan', n, i, i === district ? 'on' : '', !free[i] ? 'disabled' : ''))
              .join('') +
            '</div>' +
            (!free[district] ? '<p class="ctWarn">这块工地已有作品。请换空地，原作不会被覆盖。</p>' : '') +
            btn(
              'acceptScan',
              a.saving ? '正在同步…' : '确认并开工 · ' + districts[district],
              '',
              'ctMain',
              !total || !free[district] || a.invalid || a.saving || a.busy ? 'disabled' : '',
            )) +
        '</div>'
    }
    return (
      '<section class="ctCard ctPad bkStudio"><div class="ctFlex"><h2>' +
      (a.fromOffice === 'work' ? '拍照交作品' : '照片变图纸') +
      '</h2>' +
      btn('cancelScan', '退出', '', 'ctLight') +
      '</div>' +
      (a.fromOffice === 'work' ? '<p>纸上工单只拍下方还原区，拍全四角黑块。确认前不会改变工地。</p>' : '') +
      '<p>照片只在本机分析，不传到家庭主机。退出后清除预览。</p><div class="bkLayout"><div><h3>① 选择拍法</h3>' +
      (first
        ? btn('restartScan', '重新选拍法', '', 'ctLink')
        : tabs('scanMode', ['纸上图纸', '实体积木'], a.mode)) +
      (a.mode && first ? tabs('scanPart', ['正面', '俯视 · 可选'], a.part) : '') +
      '<p>' +
      guide +
      '</p>' +
      (!a.mode
        ? '<div class="phLegend">' +
          ['红', '橙', '黄', '绿', '蓝', '紫'].map((v, i) => '<b>' + v + (i + 1) + '</b>').join('') +
          '</div>'
        : '') +
      '<div class="bkTabs">' +
      btn('selectScan', '拍照', 1, 'on') +
      btn('selectScan', '选照片', 0) +
      '</div>' +
      (s
        ? scanFigure(a, s) +
          '<p>' +
          (s.auto ? '已估算边界。' : '请先校准。') +
          '拖动四角对齐' +
          (a.mode ? '积木的外接框。核对实际尺寸，单位是积木块。' : '9×9 网格的最外框，不含四个定位点。') +
          '调整范围或尺寸会重新识别。</p>'
        : '') +
      (first && a.mode
        ? '<div class="phSizes">' +
          dimension('宽', a.w, 0, 9) +
          dimension('高', a.h, 1, 6) +
          (top ? dimension('深', a.depth, 2, 9) : '') +
          '</div>' +
          (top ? btn('dropTop', '只用正面', '', 'ctLink') : '')
        : '') +
      '<p class="ctWarn" role="status">' +
      esc(a.message) +
      '</p></div>' +
      preview +
      '</div></section>'
    )
  }
  function scanEvent(op, n) {
    if (op === 'scan') {
      startDraft()
      slice = 6
      turn = 0
      const free = districts.findIndex((_, i) => {
        const g = T.geometry(d, i)
        return !g.target && !g.volume
      })
      if (free >= 0 && (T.geometry(d, district).volume || T.geometry(d, district).target)) district = free
      repaint()
      document.getElementById('creek').scrollIntoView()
      return true
    }
    if (!draft || screen !== 'scan') return false
    const a = draft
    if (a.saving || a.busy) return true
    switch (op) {
      case 'useScan':
        if (!a.fromOffice) office.enter()
        office.importPhoto(a.heights.join(''), a.fromOffice === 'work')
        screen = 'office'
        draft = null
        window.creekPhotoReply = null
        repaint()
        document.getElementById('creek')?.scrollIntoView()
        return true
      case 'cancelScan':
        screen = a.fromOffice ? 'office' : 'studio'
        draft = null
        window.creekPhotoReply = null
        break
      case 'restartScan':
        startDraft(a.fromOffice)
        break
      case 'scanMode':
        a.mode = n
        break
      case 'scanPart':
        a.part = n
        break
      case 'selectScan':
        pickScan(a, n)
        return true
      case 'dropTop':
        a.shots[1] = null
        a.part = 0
        infer(a)
        break
      case 'dim': {
        const k = ['w', 'h', 'depth'][Math.floor(n / 2)]
        a[k] = Math.max(1, Math.min(k === 'h' ? 6 : 9, a[k] + (n % 2 ? 1 : -1)))
        infer(a)
        break
      }
      case 'height':
        a.brush = n
        break
      case 'changeHeight':
        a.heights[n] = a.brush
        a.check = a.check.filter((x) => x !== n)
        a.message = ''
        break
      case 'look':
        turn = (turn + 1) % 4
        break
      case 'shiftScan': {
        const offset = [-9, 1, 9, -1][n]
        const fits = (i) =>
          i + offset >= 0 &&
          i + offset < 81 &&
          (n % 2 === 0 || Math.floor(i / 9) === Math.floor((i + offset) / 9))
        if (a.heights.some((v, i) => v && !fits(i))) {
          a.message = '到边界了，再移会丢掉一部分积木。'
          break
        }
        const shifted = Array(81).fill(0)
        a.heights.forEach((v, i) => {
          if (v) shifted[i + offset] = v
        })
        a.heights = shifted
        a.check = a.check.filter(fits).map((i) => i + offset)
        a.message = ''
        break
      }
      case 'flip': {
        const mirror = (i) => i + 8 - 2 * (i % 9)
        a.heights = a.heights.map((_, i) => a.heights[mirror(i)])
        a.check = a.check.map(mirror)
        break
      }
      case 'splitPlan':
        a.split = n
        break
      case 'siteScan':
        district = n
        break
      case 'acceptScan': {
        const q = {
          op: 'construct',
          cell: district * 81,
          kind: 'scan',
          value: a.heights.slice(),
          split: a.split,
        }
        if (invite) {
          if (!online) {
            a.message = '等家庭主机重新连接后再确认。'
            break
          }
          a.saving = true
          sync(q)
        } else if (localStorage.getItem(T.key) !== last) warning = '另一页已更新，请重新读取。'
        else if (T.construct(d, q, 0)) {
          const raw = JSON.stringify(d)
          localStorage.setItem(T.key, raw)
          last = raw
          finishScan()
          return true
        } else a.message = '未能开工，请检查高度或换空地。'
        break
      }
      default:
        return true
    }
    repaint()
    return true
  }
  function finishScan() {
    draft = null
    screen = 'studio'
    tool = 'add'
    turn = 0
    slice = 6
    window.creekPhotoReply = null
    repaint()
    document.getElementById('creek')?.scrollIntoView()
  }
  document.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('#creek [data-corner]')
    if (!handle || !draft || draft.saving || draft.busy) return
    const box = handle.parentElement.getBoundingClientRect(),
      a = draft,
      s = a.shots[a.part]
    const clamp = (v) => Math.max(0, Math.min(1, v))
    handle.setPointerCapture(e.pointerId)
    handle.onpointermove = (ev) => {
      const x = clamp((ev.clientX - box.left) / box.width),
        y = clamp((ev.clientY - box.top) / box.height)
      handle.style.left = x * 100 + '%'
      handle.style.top = y * 100 + '%'
      s.corners[+handle.dataset.corner] = [x, y]
      s.auto = false
    }
    handle.onlostpointercapture = () => {
      if (a === draft) {
        infer(a)
        repaint()
      }
    }
  })

  function exampleModel(g) {
    if (!example || !g.target) return sculpture(g)
    const cols = g.cols.map(([, v, , t]) => [String([3, 0, 2][t]).repeat(v), v, 2, t, 0])
    return '<div class="phModel">' + sculpture({ cols, h: cols.map((c) => c[1]) }) + '</div>'
  }
  function exampleButton(g) {
    return g.target ? btn('example', example ? '继续搭建' : '看成品', '', 'ctLight') : ''
  }
  function studio() {
    const g = T.geometry(d, district)
    return (
      '<section class="ctCard ctPad bkStudio"><div class="ctFlex"><h2>积木工地 · ' +
      districts[district] +
      '</h2>' +
      (!invite || tvToken ? btn('tv', '双人同屏', '', 'ctLight') : '') +
      btn('yard', '回街区', '', 'ctLight') +
      '</div>' +
      areas() +
      btn('scan', '照片变图纸 · 拍图纸或积木', '', 'ctMain') +
      '<div class="bkLayout"><div>' +
      exampleModel(g) +
      '<div class="bkTabs">' +
      exampleButton(g) +
      btn('spin', '↶ 左转', 3) +
      btn('cut', '−', -1) +
      '<b>显示至 ' +
      slice +
      ' 层</b>' +
      btn('cut', '＋', 1) +
      btn('spin', '右转 ↷', 1) +
      '</div>' +
      plans(g) +
      '</div><div>' +
      (g.target && example
        ? '<p class="ctNote">成品预览 · 绿色一号、橙色二号、黄色共建。可以旋转或逐层观察，点「继续搭建」回到工地。</p>'
        : controls3D(g)) +
      mathView(g) +
      '</div></div></section>'
    )
  }
  function submitBrick(kind, i, value, who = duo ? 0 : snapshot?.seat || 0) {
    const k = district * 81 + i,
      c = T.column(d, k)
    const q = { op: 'construct', cell: k, kind, value, team, was: c[4], player: who }
    notice = ''
    if (kind === 'add' && c[0].length >= 6) notice = '这里已经到六层了。'
    if (kind === 'remove' && (!c[0] || Math.floor(+c[0].slice(-1) / 5) !== who))
      notice = '只能拆自己的顶层积木。'
    if (kind === 'plan' && c[2] !== 2 && c[2] !== who) notice = '这是伙伴的图纸，请让对方修改。'
    if (kind === 'add' || kind === 'remove') slice = 6
    if (!notice) {
      if (invite) {
        if (online) sync(q)
        else refresh()
      } else if (localStorage.getItem(T.key) !== last) warning = '另一页已更新，请重新读取。'
      else if (T.construct(d, q, who)) {
        const raw = JSON.stringify(d)
        localStorage.setItem(T.key, raw)
        last = raw
      }
    }
    repaint()
  }

  function getTVKey() {
    if (!onHost()) return ''
    if (/^#duo=[0-9a-f]{48}$/.test(location.hash)) {
      sessionStorage.setItem('town.display', location.hash.slice(5))
      window.history.replaceState(null, '', '#duo')
    }
    return location.hash === '#duo' ? sessionStorage.getItem('town.display') || '' : ''
  }
  const tvToken = getTVKey()
  const human = ['W A S D · F 放 · G 拆 · H 色 · T 图', '方向键 · K 放 · L 拆 · J 色 · I 图']
  const keyMap = [
    ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'KeyF', 'KeyG', 'KeyH', 'KeyT'],
    ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'KeyK', 'KeyL', 'KeyJ', 'KeyI'],
  ]
  const pads = [null, null],
    keys = [[], []]
  let hold = false,
    menu = 0
  const choices = [
    '继续搭建',
    '双塔城堡',
    '阶梯花园',
    '山形墙',
    '溪畔工地',
    '松丘工地',
    '海湾工地',
    '星原工地',
    '工程信箱',
  ]
  function pausePanel() {
    return (
      '<section class="bkMenu"><h2>分工时间</h2><p>方向键选择 · A 确认 · B 返回</p>' +
      choices.map((v, i) => btn('pick', v, i, i === menu ? 'on' : '')).join('') +
      '<p>前三份图纸只能放在空白工地。四个街区各自保留作品。</p></section>'
    )
  }
  function choose(n, who = 0) {
    if (n === 8) return openOffice(true, who)
    if (n > 0 && n < 4) {
      const g = T.geometry(d, district)
      if (g.target || g.volume) {
        notice = '这块工地已经有作品，请切换到空白街区。'
        repaint()
        return
      }
      apply('preset', n - 1)
    }
    if (n >= 4) {
      district = n - 4
      turn = 0
    }
    hold = false
    notice = ''
    repaint()
  }
  function television() {
    const g = T.geometry(d, district)
    function card(k) {
      const h = hands[k],
        s = g.cols[h.at],
        top = s[0].slice(-1)
      return (
        '<section class="bkPlayer" style="--seat:' +
        marks[k] +
        '"><h2>P' +
        (k + 1) +
        ' · ' +
        address(h.at) +
        '</h2><p>' +
        (pads[k] === null ? '手柄按任意键加入' : '手柄已连接') +
        '</p><div class="bkSwatch" style="background:' +
        colors[h.color][1] +
        '">' +
        ink[h.color] +
        '</div><p>已搭 ' +
        s[0].length +
        ' 层 · ' +
        (s[1] ? players[s[3]] + '目标 ' + s[1] : '自由格') +
        '<br>' +
        (top ? '顶层 · ' + players[Math.floor(+top / 5)] : '地面') +
        '</p><b>我的作品 ' +
        g.built[k] +
        ' 块</b><p>' +
        human[k] +
        '</p></section>'
      )
    }
    return (
      '<div class="bkTV"><div class="ctFlex"><h2>溪湾镇 · ' +
      districts[district] +
      '</h2><b id="bkTime">' +
      timeLabel() +
      '</b>' +
      (!hold ? exampleButton(g) : '') +
      btn('pauseTV', hold ? '继续' : '暂停') +
      btn('fullTV', '全屏') +
      btn('exitTV', '返回图纸') +
      '</div>' +
      '<div class="bkPlay">' +
      card(0) +
      '<div class="bkMiddle">' +
      (hold ? pausePanel() : exampleModel(g)) +
      '</div>' +
      card(1) +
      '</div>' +
      '<div class="bkFooter"><b>' +
      esc(
        notice ||
          (g.complete
            ? '图纸吻合，工程完成！'
            : '体积 ' +
              g.volume +
              ' · 占地 ' +
              g.base +
              ' · 外露面 ' +
              g.faces +
              (g.target ? ' · 还差 ' + g.todo.reduce((a, b) => a + b, 0) + ' · 多搭 ' + g.extra : '')),
      ) +
      '</b><div>十字键 / 左摇杆移动　A 放置　B 拆除　X 换色　Y 标记目标高度（逐次 +1，6 后清除）</div><div>肩键切换视角　开始键菜单　' +
      (invite ? (online ? '家庭镇在线' : '连接中') : '本机双人') +
      '　' +
      (g.target
        ? example
          ? '成品预览中 · 按选择键 / V 继续'
          : '虚线为目标 · 选择键 / V 看成品'
        : '按开始键进工程信箱、选图纸或换街区') +
      '</div></div></div>'
    )
  }
  const playing = () => !document.hidden && !!document.querySelector(duo ? '#creek .bkTV' : '#creek .egTV')
  function padAction(k, n) {
    if (!playing() || blocked()) return
    if (screen === 'office') return office.pad(k, n)
    if (n === 11 && !hold) {
      apply('example', 0)
      return
    }
    if (example && [4, 5, 7].includes(n)) return
    if (n === 10) {
      example = false
      hold = !hold
      repaint()
      return
    }
    if (hold) {
      if (n < 4) menu = (menu + ([0, 3].includes(n) ? choices.length - 1 : 1)) % choices.length
      if (n === 4) return choose(menu, k)
      if (n === 5) hold = false
      repaint()
      return
    }
    const h = hands[k],
      i = h.at
    if (n < 4) {
      const x = i % 9,
        y = Math.floor(i / 9)
      const dir = (n - turn + 4) % 4
      h.at =
        dir === 0 && y
          ? i - 9
          : dir === 1 && x < 8
            ? i + 1
            : dir === 2 && y < 8
              ? i + 9
              : dir === 3 && x
                ? i - 1
                : i
    } else if (n === 4 || n === 5 || n === 7) {
      team = k
      submitBrick(
        n === 4 ? 'add' : n === 5 ? 'remove' : 'plan',
        i,
        n === 7 ? (T.column(d, district * 81 + i)[1] + 1) % 7 : h.color,
        k,
      )
      return
    } else if (n === 6) h.color = (h.color + 1) % 5
    else if (n === 8 || n === 9) turn = (turn + (n === 8 ? 3 : 1)) % 4
    repaint()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!playing() || e.altKey || e.ctrlKey || e.metaKey) return
      for (let i = 0; i < 2; i++) {
        const k = keyMap[i].indexOf(e.code)
        if (k < 0) continue
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat || k < 4) padAction(i, k)
        return
      }
      if (!e.repeat && e.code === 'KeyV') padAction(0, 11)
      if (!e.repeat && e.code === 'Space') {
        e.preventDefault()
        padAction(0, 10)
      }
      if (!e.repeat && duo && !hold && /^Digit[123]$/.test(e.code))
        apply('preset', Number(e.code.slice(-1)) - 1)
      if (!e.repeat && ['KeyQ', 'KeyE'].includes(e.code)) padAction(0, e.code === 'KeyQ' ? 8 : 9)
      if (!e.repeat && e.code === 'KeyM' && duo) openOffice(true, 0)
      if (e.code === 'Escape' && !document.fullscreenElement) {
        if (screen === 'office') office.click('Exit')
        else apply('exitTV', 0)
      }
    },
    true,
  )
  setInterval(() => {
    if (!playing() || !navigator.getGamepads) return
    let connected
    try {
      connected = Array.from(navigator.getGamepads()).filter(
        (p) => p && p.connected && p.mapping === 'standard',
      )
    } catch {
      return
    }
    for (let k = 0; k < 2; k++)
      if (pads[k] != null && !connected.some((p) => p.index === pads[k])) {
        pads[k] = null
        keys[k] = []
        repaint()
      }
    for (const p of connected) {
      const down = (i) => p.buttons[i]?.pressed
      let k = pads.indexOf(p.index)
      if (k < 0) {
        if (!p.buttons.some((b) => b.pressed)) continue
        k = pads.indexOf(null)
        if (k < 0) continue
        pads[k] = p.index
        keys[k] = Array(12).fill(Infinity)
        repaint()
      }
      const x = p.axes[0] || 0,
        y = p.axes[1] || 0,
        t = Date.now()
      const states = [
        down(12) || y < -0.6,
        down(15) || x > 0.6,
        down(13) || y > 0.6,
        down(14) || x < -0.6,
        down(0),
        down(1),
        down(2),
        down(3),
        down(4),
        down(5),
        down(9),
        down(8),
      ]
      states.forEach((pressed, i) => {
        const next = keys[k][i]
        if (!pressed) keys[k][i] = 0
        else if (!next || t >= next) {
          keys[k][i] = i < 4 ? t + (next ? 175 : 380) : Infinity
          padAction(k, i)
        }
      })
    }
  }, 40)
  function studioEvent(op, n) {
    switch (op) {
      case 'pick':
        choose(n)
        return true
      case 'example':
        if (T.geometry(d, district).target) example = !example
        break
      case 'area':
        example = false
        district = n
        cursor = -1
        focus = 40
        break
      case 'studio':
        example = false
        screen = 'studio'
        break
      case 'tv':
        duo = true
        hold = false
        slice = 6
        turn = 0
        break
      case 'exitTV':
        duo = false
        screen = 'studio'
        if (document.fullscreenElement) document.exitFullscreen()
        break
      case 'fullTV':
        document
          .getElementById('creek')
          .requestFullscreen?.()
          .catch(() => {})
        return true
      case 'pauseTV':
        example = false
        hold = !hold
        break
      case 'spin':
        turn = (turn + n) % 4
        break
      case 'cut':
        slice = Math.max(1, Math.min(6, slice + n))
        break
      case 'tool':
        tool = ['add', 'remove', 'plan'][n]
        break
      case 'tone':
        hands[0].color = n
        break
      case 'assign':
        team = n
        break
      case 'target':
        target = n
        break
      case 'preset':
        submitBrick('preset', 0, n)
        return true
      case 'brick':
        if (example) return true
        focus = n
        submitBrick(tool, n, tool === 'plan' ? target : hands[0].color)
        return true
      default:
        return false
    }
    notice = ''
    repaint()
    if (['studio', 'exitTV'].includes(op)) document.getElementById('creek').scrollIntoView({ block: 'start' })
    return true
  }

  const timeKey = 'creek.break.v1'
  let localLimit = null,
    hostLimit = null
  function tick() {
    try {
      const p = T.pace(JSON.parse(localStorage.getItem(timeKey) || 'null'))
      localStorage.setItem(timeKey, JSON.stringify(p))
      localLimit = T.limits(p)
    } catch {
      localLimit = { blocked: true, invalid: true }
    }
  }
  function limitNow() {
    const a = localLimit,
      b = invite && hostLimit
    if (!b || a?.daily || a?.invalid) return a
    if (b.daily || b.wait > a.wait || (!a.blocked && b.left < a.left)) return b
    return a
  }
  const blocked = () => limitNow()?.blocked
  function timeLabel() {
    const p = limitNow()
    return p && p.left === 1
      ? '还有 1 分钟，准备休息。'
      : p
        ? '本轮余 ' + p.left + ' 分钟 · 今日余 ' + p.remaining + ' 分钟'
        : ''
  }
  function intermission() {
    const p = limitNow()
    return (
      '<section class="ctCard ctPad bkBreak" role="status"><h2>' +
      (p.invalid
        ? '无法保存计时，请检查本机存储'
        : p.daily
          ? '今天的小镇时间用完了'
          : '休息一下，再回来搭建') +
      '</h2><p>放下设备，起身活动。试着看约 6 米外的物体 20 秒。可以用纸笔画下一层，休息后再来验证。</p><p>每次 15 分钟，休息 5 分钟。每日最多 40 分钟。已保存的作品会保留。</p><strong>' +
      (p.invalid ? '' : p.daily ? '明天见' : Math.ceil(p.wait / 60) + ' 分钟后可继续') +
      '</strong>' +
      (location.hash.startsWith('#academy') ? '<a href="#academy">离开小镇</a>' : '') +
      '</section>'
    )
  }
  setInterval(() => {
    if (document.hidden || !document.getElementById('creek')) return
    const before = blocked()
    tick()
    if (before !== blocked() || blocked()) repaint()
    else {
      const el = document.getElementById('bkTime')
      if (el && el.textContent !== timeLabel()) el.textContent = timeLabel()
    }
    if (invite && (duo || (screen === 'office' && tvToken))) refresh()
  }, 1000)

  function yard() {
    const seat = snapshot?.seat || 0,
      land = Array.from({ length: 81 }, (_, i) => d.land?.[district * 81 + i] || [0, 0, 0])
    const cell = land[cursor],
      desc = cell
        ? String.fromCharCode(65 + (cursor % 9)) +
          (1 + Math.floor(cursor / 9)) +
          ' · ' +
          (cell[0] ? tiles[cell[0]] + ' · ' + (seat === cell[1] ? '我建的' : '伙伴建的') : '空地')
        : '先选材料，再点草地。清除只对自己的作品生效。'
    const counts = [seat, 1 - seat].map((s) => land.filter((c) => c[0] && c[1] === s).length)
    return (
      '<section class="ctCard ctPad ctYard"><div class="ctFlex"><h2>溪畔新区</h2>' +
      btn('close', '去经营', '', 'ctLight') +
      '</div>' +
      areas() +
      '<div class="bkTabs">' +
      btn('studio', '立体工地 · ' + T.geometry(d, district).volume + ' 块', '', 'on') +
      (!invite || tvToken ? btn('tv', '双人同屏') : '') +
      '</div><p>自由建造 · 不花镇币　<span>● 我 ' +
      counts[0] +
      '</span>　<b>● 伙伴 ' +
      counts[1] +
      '</b></p><div class="ctPlots">' +
      land
        .map(([t, s], i) =>
          btn(
            'place',
            symbol(t) +
              (T.column(d, district * 81 + i)[0].length
                ? '<em>' + T.column(d, district * 81 + i)[0].length + '</em>'
                : ''),
            i,
            (i === cursor ? 'ctFocus ' : '') + (t ? (s === seat ? 'ctMine' : 'ctFriend') : ''),
            'aria-label="' +
              String.fromCharCode(65 + (i % 9)) +
              (1 + Math.floor(i / 9)) +
              ' ' +
              (t ? tiles[t] : '空地') +
              '"',
          ),
        )
        .join('') +
      '</div><p aria-live="polite">' +
      desc +
      '</p><div class="ctPalette">' +
      tiles
        .map((name, i) =>
          btn(
            'brush',
            (i ? symbol(i) : '<strong>×</strong>') + name,
            i,
            brush === i ? 'ctSelected' : '',
            'aria-pressed="' + (brush === i) + '"',
          ),
        )
        .join('') +
      '</div><p>四个街区各有 81 格。数字标记立体工地里的层数。街景与积木分别编辑，清除街景不会拆掉积木。</p></section>'
    )
  }
  function familyPanel() {
    return (
      '<section class="ctCard ctPad ctSingle"><h2>家庭小镇</h2><p>家庭镇与原来的本机存档分开。两台设备各用自己的配对码，只需输入一次。主机开机且在同一家庭网络时自动同步。</p>' +
      (invite
        ? '<p>退出只移除本机配对，主机上的作品和经营记录会保留。</p>' +
          btn('leave', '切回本机镇', '', 'ctLight')
        : window.CreekHost || onHost()
          ? '<textarea id="ctInvite" autocomplete="off" placeholder="粘贴主机生成的私人配对码"></textarea>' +
            btn('join', '配对并打开新区', '', 'ctMain')
          : '<p>自动同步请使用安卓安装包和家庭主机。此网页支持本机建造和接力码。</p>') +
      btn('backTown', '返回', '', 'ctLink') +
      '</section>'
    )
  }
  async function exchange(code, body) {
    if (onHost()) {
      const r = await fetch('/town', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + code.split('|')[3] },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      })
      if (!r.ok) throw Error()
      return r.json()
    }
    return new Promise((resolve, reject) => {
      window.creekReply = (text) => {
        try {
          resolve(JSON.parse(text))
        } catch {
          reject(Error())
        }
      }
      window.CreekHost.postMessage(JSON.stringify({ invite: code, body }))
    })
  }
  function repaint() {
    const h = document.getElementById('creek')
    if (!h) return
    const opened = ['ctWorks', 'ctRoute', 'bkLearn'].filter((k) => h.querySelector('.' + k + '[open]'))
    const scroll = h.querySelector('.egTV')?.scrollTop
    h.innerHTML = render()
    if (scroll && h.querySelector('.egTV')) h.querySelector('.egTV').scrollTop = scroll
    if (screen === 'office') office.mark()
    for (const k of opened) {
      const el = h.querySelector('.' + k)
      if (el) el.open = true
    }
  }
  async function sync(command, code = invite) {
    if (!code) return
    if (pending) {
      if (command) queue.push(command)
      return
    }
    const joining = code !== invite
    pending = true
    const prev = d?.job?.phase
    let jump = false
    try {
      const answer = await exchange(
        code,
        command || { op: 'poll', rev: joining ? -1 : (snapshot?.rev ?? -1) },
      )
      const prior = blocked()
      hostLimit = answer.limit || null
      if (answer.same && online && prior === blocked()) return
      if (answer.same) notice = ''
      if (!answer.same) {
        const state = T.read(JSON.stringify(answer.town))
        if (command?.op === 'construct' && !answer.conflict && command.kind !== 'preset') {
          for (const q of queue)
            if (
              q.op === 'construct' &&
              q.cell === command.cell &&
              q.was === command.was &&
              q.player === command.player
            )
              q.was = T.column(state, q.cell)[4]
        }
        if (command?.op === 'mission') {
          const k = command.slot
          const fresh = state.office?.jobs[k]
          for (let i = queue.length - 1; i >= 0; i--) {
            const q = queue[i]
            if (q.op !== 'mission' || q.slot !== k) continue
            if (answer.conflict || answer.limit?.blocked || fresh?.id !== q.id || q.player !== command.player)
              queue.splice(i, 1)
            else if (
              q.was === command.was &&
              command.kind === 'brick' &&
              ['brick', 'check', 'help'].includes(q.kind)
            )
              q.was = state.office.rev[k]
          }
        }
        if (command && !['paint', 'construct', 'mission'].includes(command.op) && !answer.conflict) {
          for (const q of queue) if (q.trade != null && q.trade === command.trade) q.trade = answer.trade
        }
        if (joining) {
          localStorage.setItem(seatKey, code)
          invite = code
          screen = 'yard'
        }
        d = state
        snapshot = answer
        if (example && !T.geometry(d, district).target) example = false
        notice = answer.conflict ? '这一处已变化，已保留原作。请按最新进度再试。' : ''
      }
      online = true
      if (command?.op === 'mission' && !answer.conflict && !answer.limit?.blocked && screen === 'office')
        jump = office.acknowledged(command)
      if (command?.kind === 'scan' && draft && !answer.conflict && !answer.limit?.blocked) {
        finishScan()
        return
      }
    } catch {
      online = false
      notice = joining
        ? '配对失败，请核对配对码和家庭网络。'
        : '连接中断，正在重连。未确认的操作请核对后再试。'
      if (joining) {
        const m = document.getElementById('ctSignal')
        if (m) m.textContent = notice
        return
      }
    } finally {
      pending = false
      if (command?.kind === 'scan' && draft) draft.saving = false
      if (!online && draft) draft.saving = false
      if (!online) queue.length = 0
      if (queue.length) queueMicrotask(() => sync(queue.shift()))
    }
    repaint()
    if (jump || (command && prev !== d?.job?.phase))
      document.getElementById('creek')?.scrollIntoView({ block: 'start' })
  }
  function refresh() {
    if (invite && !document.hidden && document.getElementById('creek')) sync()
  }
  setInterval(refresh, 3000)
  document.addEventListener('visibilitychange', refresh)
  function openOffice(fromTV = false, who = 0) {
    if (d.outgoing || (invite && !snapshot) || blocked()) return
    screen = 'office'
    hold = false
    duo = false
    notice = ''
    office.enter(fromTV, who)
    repaint()
    document.getElementById('creek')?.scrollIntoView()
  }
  const office = createCreekOffice({
    T,
    btn,
    esc,
    players,
    repaint,
    model(s, angle, height = 6, point = null) {
      const h = Array.from(s, Number)
      const cols = h.map((n) => ['13204'.repeat(2).slice(0, n), 0, 2, 2, 0])
      return sculpture({ cols, h }, { point, passive: point == null, angle, level: height })
    },
    context: () => ({
      town: d,
      area: district,
      family: !!invite,
      queued: pending || queue.length > 0,
      fixed: invite && !tvToken ? snapshot?.seat : null,
      clock: timeLabel(),
      signal: notice,
    }),
    leave(onTV) {
      duo = onTV
      hold = false
      menu = 0
      notice = ''
      screen = invite ? 'yard' : 'map'
      repaint()
      document.getElementById('creek')?.scrollIntoView()
    },
    scan(source) {
      startDraft(source)
      turn = 0
      slice = 6
      repaint()
      document.getElementById('creek')?.scrollIntoView()
    },
    commit: commitTown,
  })
  function commitTown(q) {
    notice = ''
    if (invite) {
      if (online) sync(q)
      else {
        notice = '等家庭镇重新连接后再试。'
        repaint()
        refresh()
      }
      return
    }
    if (localStorage.getItem(T.key) !== last) warning = '另一个页面更新了小镇，请重新读取。'
    else {
      const next = T.read(last)
      if (q.op === 'wire' ? T.wire(next, q, q.player) : T.missions.act(next, q, q.player, T.today())) {
        const raw = JSON.stringify(next)
        localStorage.setItem(T.key, raw)
        last = raw
        d = next
        const top = q.op === 'mission' && office.acknowledged(q)
        repaint()
        if (top) document.getElementById('creek')?.scrollIntoView()
        return
      }
      notice =
        q.op === 'wire'
          ? '检查线路和工具。每层最多扩建六格、加固三格。'
          : '这张图纸的进度有变化，请检查最新状态。'
    }
    repaint()
  }
  function community(op, n) {
    if (op.startsWith('net')) {
      if (d.outgoing) return true
      if (op === 'netToggle') netOpen = !netOpen
      else if (op === 'netLayer') layerNet = n
      else if (op === 'netSeat') engineer = n
      else if (op === 'netTool') toolNet = n
      else if (op === 'netDemand' || op === 'netBase') {
        commitTown({
          op: 'wire',
          kind: op === 'netDemand' ? 'demand' : 'baseline',
          n,
          was: d.net.serial || 0,
          player: invite ? snapshot.seat : engineer,
        })
        return true
      } else if (op === 'netCell' && toolNet === 5) probeNet[layerNet] = n
      else {
        const cell = layerNet * 49 + n
        const kind =
          op === 'netStart'
            ? 'start'
            : op === 'netStorm'
              ? 'storm'
              : ['draw', 'remove', 'repair', 'shield', 'widen'][toolNet]
        commitTown({
          op: 'wire',
          player: invite ? snapshot.seat : engineer,
          kind,
          n: kind === 'start' ? n : kind === 'storm' ? layerNet : cell,
          was: kind === 'storm' ? d.net.events : d.net?.cells[cell],
        })
        return true
      }
      notice = ''
      repaint()
      return true
    }
    if (op === 'ofHome') {
      openOffice()
      return true
    }
    if (screen === 'office' && op.startsWith('of')) {
      notice = ''
      office.click(op.slice(2), n)
      return true
    }
    if (scanEvent(op, n)) return true
    if (studioEvent(op, n)) return true
    if (op === 'join') {
      const code = document.getElementById('ctInvite').value.trim()
      if (code) sync(null, code)
      return true
    }
    if (op === 'leave') {
      if (!pending && !queue.length) {
        localStorage.removeItem(seatKey)
        load()
        repaint()
      } else {
        document.getElementById('ctSignal').textContent = '正在连接，请稍后再试。'
      }
      return true
    }
    if (['yard', 'family', 'backTown'].includes(op)) {
      screen = op === 'backTown' ? 'map' : op
      repaint()
      return true
    }
    if (op === 'brush') {
      brush = n
      repaint()
      return true
    }
    if (op === 'place') {
      const cell = d.land?.[district * 81 + n] || [0, 0, 0]
      cursor = n
      if (cell[0] && cell[1] !== (snapshot?.seat || 0)) {
        repaint()
        return true
      }
      if (invite) {
        if (cell[0] === brush) {
          repaint()
          return true
        }
        if (online) sync({ op: 'paint', cell: district * 81 + n, tile: brush, was: cell[2] })
        else if (!online) refresh()
      } else if (localStorage.getItem(T.key) !== last) warning = '另一个页面更新了小镇，请重新读取。'
      else if (T.paint(d, district * 81 + n, brush, 0, cell[2])) {
        const raw = JSON.stringify(d)
        localStorage.setItem(T.key, raw)
        last = raw
      }
      repaint()
      return true
    }
    if (invite && !['journal', 'close', 'reload'].includes(op)) {
      if (online) sync({ op, n, trade: snapshot.trade })
      else if (!online) refresh()
      return true
    }
    return false
  }
  function render() {
    if (blocked()) return intermission()
    if (duo && (!invite || snapshot) && !warning) return television()
    if (warning)
      return (
        '<section class="ctCard ctPad" role="alert">' +
        warning +
        btn('reload', '重新读取', '', 'ctMain') +
        '</section>'
      )
    const j = d.job
    const nav =
      '<div class="bkClock" id="bkTime">' +
      timeLabel() +
      '</div><div class="ctNav">' +
      (!d.outgoing || invite
        ? btn('yard', '自由建造', '', 'ctLight') +
          btn('family', invite ? '家庭镇 · ' + (online ? '在线' : '重连中') : '家庭同步', '', 'ctLight')
        : '') +
      (!invite ? btn('relay', '接力码', '', 'ctLight') : '') +
      '</div><div id="ctSignal" role="status">' +
      esc(notice) +
      '</div>'
    if (screen === 'office' && !d.outgoing) return office.render()
    if (screen === 'scan' && draft)
      return (
        '<div id="bkTime" class="bkClock">' +
        timeLabel() +
        '</div><div id="ctSignal">' +
        esc(notice) +
        '</div>' +
        scanPage(draft)
      )
    if (invite && !snapshot) return nav + (tvToken ? '<p>正在打开家庭工地…</p>' : familyPanel())
    return (
      header() +
      nav +
      (!d.outgoing && ['map', 'studio', 'yard'].includes(screen) ? office.entry() : '') +
      (!d.outgoing && ['map', 'yard'].includes(screen) ? netPanel() : '') +
      (['map', 'yard'].includes(screen) ? publicWorks() : '') +
      (screen === 'studio' && !d.outgoing
        ? studio()
        : screen === 'family'
          ? familyPanel()
          : screen === 'yard' && !d.outgoing
            ? yard()
            : screen === 'relay' || d.outgoing
              ? relay()
              : screen === 'journal'
                ? journal()
                : !j
                  ? map()
                  : { layout, handoff, split, report }[j.phase](j, T.describe(d)))
    )
  }
  function mount() {
    load()
    return '<div id="creek">' + render() + '</div>'
  }
  function apply(op, n) {
    const host = document.getElementById('creek')
    if (!host) return
    tick()
    if (blocked()) {
      repaint()
      return
    }
    try {
      if (community(op, n)) return
    } catch {
      warning = '保存失败，请重新读取本机记录。'
      repaint()
      return
    }
    const prev = d?.job?.phase
    if (op === 'relay' || op === 'send' || op === 'receive' || op === 'cancel' || op === 'copy')
      return transfer(op, host)
    if (op === 'reload') load()
    else if (op === 'journal' || op === 'close') screen = op === 'journal' ? 'journal' : 'map'
    else
      try {
        if (localStorage.getItem(T.key) !== last) throw Error()
        if (!T.step(d, op, n, books)) return
        const raw = JSON.stringify(d)
        localStorage.setItem(T.key, raw)
        last = raw
      } catch {
        warning = '保存失败或另一个页面更新了小镇。请重新读取本机进度。'
      }
    if (op === 'amount' && !warning) {
      const j = d.job,
        m = T.describe(d)
      document.getElementById('ctDispatch').innerHTML = cargo(m, j)
      document.getElementById('ctSteps').innerHTML = controls(
        'amount',
        m.li ? '每车' : '留镇',
        j.amount,
        0,
        m.contract.total,
      )
      document.getElementById('ctRange').value = j.amount
      host.querySelector('.ctWarn')?.remove()
      return
    }
    host.innerHTML = render()
    if (op === 'work') host.querySelector('.ctWorks').open = true
    if (op === 'route') host.querySelector('.ctRoute').open = true
    if (prev !== d?.job?.phase || ['journal', 'close', 'build', 'reload', 'fair', 'goal'].includes(op))
      host.scrollIntoView({ block: 'start' })
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#creek [data-town]')
    if (b) apply(b.dataset.town, +b.dataset.v)
  })
  document.addEventListener('input', (e) => {
    if (e.target.id === 'ctRange') apply('amount', +e.target.value)
  })
  return { mount }
})()
