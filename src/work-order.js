// Print-sized local worksheet. Render clues only, never the finished model or learner record.
function creekWorkOrder(j, title, builder) {
  const M = Town.missions
  const board = document.createElement('canvas')
  board.width = 1240
  board.height = 1754
  const ctx = board.getContext('2d')
  const ink = '#17496f',
    teal = '#196e64',
    rule = '#65908e'
  function text(t, x, y, size = 27, color = ink, align = 'left', bold = false, max = 1100) {
    ctx.fillStyle = color
    ctx.font = (bold ? 'bold ' : '') + size + 'px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(String(t), x, y, max)
  }
  function block(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function grid(x, y, unit, view) {
    const h = 9 * unit
    for (let i = 0; i < 9; i++) {
      const size = Math.max(16, Math.round(unit * 0.43))
      text(
        view?.xLabels[i] || 'ABCDEFGHI'[i],
        x + (i + 0.5) * unit,
        y - size * 0.76,
        size,
        teal,
        'center',
        true,
      )
      text(view?.yLabels[i] || i + 1, x - size * 0.85, y + (i + 0.5) * unit, size, teal, 'center', true)
    }
    if (view) {
      view.ink.forEach((v, i) => {
        if (!v) return
        const a = x + (i % 9) * unit,
          b = y + Math.floor(i / 9) * unit
        block(a, b, unit, unit, '#dceee8')
        text(v, a + unit / 2, b + unit / 2, unit * 0.64, ink, 'center', true)
      })
    }
    for (let i = 0; i <= 9; i++) {
      const thick = i % 3 ? 1 : 2
      block(x + i * unit, y, thick, h, rule)
      block(x, y + i * unit, h, thick, rule)
    }
  }
  block(0, 0, 1240, 1754, 'white')
  text('溪湾镇　/　工程委托单', 64, 84, 44, teal, 'left', true)
  text(title + '　·　' + M.modes[j.mode] + '　/　' + builder + '还原', 1170, 85, 30, ink, 'right', true, 630)
  block(65, 130, 1110, 3, teal)
  const v = M.drawing(j.goal, j.mode, 1, j.turn)
  text(j.mode === 2 ? '每个 ■ 代表这一层的一块。按图逐层搭建。' : M.legend(v, j.mode, j.turn), 65, 176, 27)
  if (j.mode === 2) {
    const wide = v.height <= 2,
      u = wide ? 51 : 29
    for (let z = 0; z < v.height; z++) {
      const x = wide ? 112 + z * 572 : 117 + 376 * (z % 3),
        y = wide ? 296 : 270 + 318 * Math.floor(z / 3)
      text('第 ' + (z + 1) + ' 层', x + 4.5 * u, y - (wide ? 63 : 44), wide ? 26 : 21, teal, 'center', true)
      grid(x, y, u, M.drawing(j.goal, 2, z + 1))
    }
  } else {
    grid(124, 266, 60, v)
    text('施工提示', 745, 270, 34, teal, 'left', true)
    const lines = [
      ['把 A1 放在左上角。', '先按字母找列，再找行。', '搭好底层，再往上叠。'],
      ['看看 A1 在图上哪一角。', '在下方答图区，北朝上。', '相同的地址应有相同的高度。'],
      [],
      [
        '正面　A 到 I，每列取最高值',
        v.front.join('   '),
        '右侧　第 9 到 1 行，每行取最高值',
        v.right.slice().reverse().join('   '),
        '空格留空，数字为已知高度。',
      ],
      ['先把图上的数字加起来。', '总数减去已知用料，', '剩余的块都在 ? 这一格。'],
    ][j.mode]
    lines.forEach((line, i) => text(line, 745, 344 + i * 57, 25, ink, 'left', false, 435))
    text('先估一估', 745, 672, 31, teal, 'left', true)
    text('占地  ______  格　　 最高  ______  层', 745, 738, 25)
  }
  block(65, 876, 1110, 3, teal)
  text('还原区　/　北朝上 ↑', 65, 925, 34, teal, 'left', true)
  text('每层画一个分开的黑实心点。空格留白，不写数字。', 1170, 925, 25, ink, 'right')
  // The four square centres are exactly half a cell outside the grid.
  grid(296, 1025, 72, null)
  for (const x of [260, 980]) for (const y of [989, 1709]) block(x - 16, y - 16, 32, 32, '#101010')
  text('拍答图区', 1035, 1090, 25, teal, 'left', true)
  ;['拍全四个', '黑方块。', '核对高度', '再交验。'].forEach((s, i) => text(s, 1035, 1146 + 40 * i, 23))
  text('画点示例', 68, 1090, 25, teal, 'left', true)
  for (let n = 1; n <= 6; n++) {
    const y = 1155 + (n - 1) * 74
    text(n + ' 层', 68, y, 22)
    for (let m = 0; m < n; m++) {
      ctx.beginPath()
      ctx.arc(139 + (m % 3) * 22, y + (n > 3 ? -11 : 0) + Math.floor(m / 3) * 22, 7, 0, 2 * Math.PI)
      ctx.fillStyle = ink
      ctx.fill()
    }
  }
  return board.toDataURL('image/png')
}
function saveCreekOrder(j, title, builder) {
  const url = creekWorkOrder(j, title, builder)
  if (window.ShijieFiles) {
    window.ShijieFiles.postMessage(JSON.stringify({ type: 'townSheet', body: url.split(',')[1] }))
    return
  }
  const link = document.createElement('a')
  link.href = url
  link.download = '溪湾镇-' + title + '-' + Town.missions.modes[j.mode] + '.png'
  document.body.appendChild(link)
  link.click()
  link.remove()
}
