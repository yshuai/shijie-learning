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
      invite = localStorage.getItem(seatKey) || ''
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
  function report(j) {
    return `<section class="ctCard ctPad ctSingle"><b class="ctRole">两人协作完成</b><h2>货到了，小镇已入账！</h2>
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
  function yard() {
    const seat = snapshot?.seat || 0,
      land = d.land || Array.from({ length: 81 }, () => [0, 0, 0])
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
      '</div><p>自由建造 · 不花镇币　<span>● 我 ' +
      counts[0] +
      '</span>　<b>● 伙伴 ' +
      counts[1] +
      '</b></p><div class="ctPlots">' +
      land
        .map(([t, s], i) =>
          btn(
            'place',
            symbol(t),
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
      '</div><p>一起试试　建两座家，用小路把它们连起来。再围一片湖，看谁能设计出更短的环湖路线。</p></section>'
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
    const opened = ['ctWorks', 'ctRoute'].filter((k) => h.querySelector('.' + k + '[open]'))
    h.innerHTML = render()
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
    try {
      const answer = await exchange(
        code,
        command || { op: 'poll', rev: joining ? -1 : (snapshot?.rev ?? -1) },
      )
      if (answer.same && online) return
      if (answer.same) notice = ''
      if (!answer.same) {
        const state = T.read(JSON.stringify(answer.town))
        if (command && command.op !== 'paint' && !answer.conflict) {
          for (const q of queue) if (q.trade === command.trade) q.trade = answer.trade
        }
        if (joining) {
          localStorage.setItem(seatKey, code)
          invite = code
          screen = 'yard'
        }
        d = state
        snapshot = answer
        notice = answer.conflict ? '这一处已变化，已保留原作。请按最新进度再试。' : ''
      }
      online = true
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
      if (!online) queue.length = 0
      if (queue.length) setTimeout(() => sync(queue.shift()), 0)
    }
    repaint()
    if (command && prev !== d?.job?.phase)
      document.getElementById('creek')?.scrollIntoView({ block: 'start' })
  }
  function refresh() {
    if (invite && !document.hidden && document.getElementById('creek')) sync()
  }
  setInterval(refresh, 3000)
  document.addEventListener('visibilitychange', refresh)
  function community(op, n) {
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
      const cell = d.land?.[n] || [0, 0, 0]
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
        if (online) sync({ op: 'paint', cell: n, tile: brush, was: cell[2] })
        else if (!online) refresh()
      } else if (localStorage.getItem(T.key) !== last) warning = '另一个页面更新了小镇，请重新读取。'
      else if (T.paint(d, n, brush, 0, cell[2])) {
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
    if (warning)
      return (
        '<section class="ctCard ctPad" role="alert">' +
        warning +
        btn('reload', '重新读取', '', 'ctMain') +
        '</section>'
      )
    const j = d.job
    const nav =
      '<div class="ctNav">' +
      (!d.outgoing || invite
        ? btn('yard', '自由建造', '', 'ctLight') +
          btn('family', invite ? '家庭镇 · ' + (online ? '在线' : '重连中') : '家庭同步', '', 'ctLight')
        : '') +
      (!invite ? btn('relay', '接力码', '', 'ctLight') : '') +
      '</div><div id="ctSignal" role="status">' +
      esc(notice) +
      '</div>'
    if (invite && !snapshot) return nav + familyPanel()
    return (
      header() +
      nav +
      (screen === 'family'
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
