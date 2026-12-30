// One note per retrieval cue. Only public exercise content goes into the package.
const Recall = (() => {
  const text = (s) => esc(s).replace(/\n/g, '<br>')
  const normalize = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s。，？！、,.?!]/g, '')
  const pick = (n) => Math.floor(Math.random() * n)
  const shuffle = (a) => {
    a = a.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = pick(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const question = (q) => q.ask + (q.options?.length ? '\n' + q.options.join(' ／ ') : '')
  // Sudoku automorphisms preserve the solution count. Recompute all blockers
  // and require the target to be the only legal placement in its region.
  function sudoku(q) {
    const order = () => shuffle([0, 1, 2]).flatMap((b) => shuffle([0, 1, 2]).map((i) => 3 * b + i))
    const rows = order(),
      cols = order(),
      digits = ['0', ...shuffle([...'123456789'])]
    const board = rows.flatMap((r) => cols.map((c) => digits[q.board[9 * r + c]])).join('')
    const type = q.type,
      answer = 9 * rows.indexOf(Math.floor(q.answer / 9)) + cols.indexOf(q.answer % 9)
    const x = { board, type, answer, d: +digits[q.d], h: sector(answer, type) }
    const valid = [...board].flatMap((v, i) =>
      v === '0' && sector(i, type) === x.h && !blockers(x, i).length ? [i] : [],
    )
    if (valid.length !== 1 || valid[0] !== answer) throw Error('盘面未通过唯一位置校验')
    const y = boardTask(x, 0)
    return { front: y.prompt, board, back: pos(answer), why: y.why }
  }
  // Store only the last five public item IDs, never responses or model output.
  function previous(id) {
    if (typeof window === 'undefined') return []
    try {
      const ids = JSON.parse(localStorage.getItem('shijie.variants.' + id) || '[]')
      return Array.isArray(ids) ? ids : []
    } catch {
      return []
    }
  }
  function build(ctx) {
    const { q, t } = ctx,
      cards = [],
      seen = new Set([normalize(q.ask || q.board)])
    function add(card) {
      const key = normalize(card.board || card.front)
      if (!seen.has(key) && cards.length < 5) {
        cards.push(card)
        seen.add(key)
      }
    }
    if (!t) {
      const answers = new Set([pos(q.answer)])
      for (let i = 0; i < 100 && cards.length < 5; i++) {
        const candidate = sudoku(q)
        if (!answers.has(candidate.back)) {
          answers.add(candidate.back)
          add(candidate)
        }
      }
      return { cards, label: '数独变式 · 逐格复核' }
    }
    const { key } = Forge.method(t, q)
    if (!key.startsWith('pair/')) {
      const rule = key.split('@')[0]
      for (let i = 0; i < 100 && cards.length < 5; i++) {
        const item = Forge.compile(rule, pick(0x7fffffff))
        if (Forge.audit(item) && !q.answers.includes(item.answer))
          add({ front: question(item), back: item.answer, why: item.why })
      }
    }
    const made = cards.length
    const last = new Set(previous(q.id))
    for (const x of shuffle(t.items).sort(
      (a, b) =>
        Number(last.has(a.id)) - Number(last.has(b.id)) ||
        Number(b.method === q.method) - Number(a.method === q.method) ||
        Math.abs(a.tier - q.tier) - Math.abs(b.tier - q.tier),
    )) {
      if (x.id !== q.id && normalize(x.ask) !== normalize(q.ask))
        add({ source: x.id, front: question(x), back: x.answers[0], why: x.why })
    }
    return {
      cards,
      label:
        made === 5 ? '本地生成 · 规则复算' : made ? '本地生成 + 同知识点题库' : '同知识点题库 · 优先避开上组',
    }
  }
  function frontHTML(c) {
    if (!c.board) return text(c.front)
    return (
      text(c.front) +
      '<table style="margin:8px auto;border-collapse:collapse">' +
      c.board
        .match(/.{9}/g)
        .map(
          (row, r) =>
            '<tr>' +
            [...row]
              .map(
                (v, i) =>
                  '<td style="text-align:center;width:28px;border:1px solid #99a;border-right-width:' +
                  (i % 3 === 2 ? 3 : 1) +
                  'px;border-bottom-width:' +
                  (r % 3 === 2 ? 3 : 1) +
                  'px">' +
                  (v === '0' ? '·' : esc(v)) +
                  '</td>',
              )
              .join('') +
            '</tr>',
        )
        .join('') +
      '</table>'
    )
  }
  function check(cards, q) {
    if (!Array.isArray(cards) || cards.length !== 5) throw Error('需要恰好 5 张卡。')
    const keys = new Set([normalize(q.ask || q.board), normalize(q.ask ? question(q) : q.board)])
    for (const c of cards) {
      if (
        !c ||
        !['front', 'back', 'why'].every(
          (k) =>
            typeof c[k] === 'string' &&
            c[k].trim() &&
            c[k].length <= 1400 &&
            !/[\x00-\x09\x0b-\x1f]/.test(c[k]),
        )
      )
        throw Error('每题需包含题面、答案和解析。')
      const key = normalize(c.board || c.front)
      if (!key || keys.has(key)) throw Error('题面重复或与原题相同。')
      keys.add(key)
    }
  }
  function parseAI(raw, q) {
    const rows = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?/i, '')
        .replace(/```$/, ''),
    )
    if (!Array.isArray(rows)) throw Error('应为数组')
    const cards = rows.map(({ front, back, why }) => ({ front, back, why }))
    check(cards, q)
    return { cards, ai: true, label: 'AI 草稿 · 请逐张核对' }
  }
  async function pack(cards, name, id) {
    const sql = await initSqlJs(),
      db = new sql.Database()
    const now = Date.now(),
      sec = Math.floor(now / 1000)
    try {
      db.run(ankiSchema)
      for (const [index, c] of cards.entries()) {
        const cue = frontHTML(c),
          plain = c.front + (c.board || '')
        const hash = async (s) => {
          if (!crypto.subtle) throw Error('请在 HTTPS、离线文件或应用里导出。')
          return new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))
        }
        const guid = Array.from((await hash(cue)).slice(0, 10), (n) => n.toString(16).padStart(2, '0')).join(
          '',
        )
        const checksum = new DataView((await hash(plain)).buffer).getUint32(0)
        const nid = now + index
        db.run("INSERT INTO notes VALUES(?,?,1916201422,?,-1,?,?,?,?,0,'')", [
          nid,
          guid,
          sec,
          ' 拾阶 ' + id.replace(/[^a-z0-9.]/gi, '_') + ' ',
          [cue, text(c.back), text(c.why), text(name)].join('\x1f'),
          plain,
          checksum,
        ])
        db.run("INSERT INTO cards VALUES(?,?,1916201421,0,?,-1,0,0,?,0,0,0,0,0,0,0,0,'')", [
          nid,
          nid,
          sec,
          index + 1,
        ])
      }
      return fflate.zipSync({ 'collection.anki2': db.export(), media: fflate.strToU8('{}') })
    } finally {
      db.close()
    }
  }
  function show(state, batch) {
    check(batch.cards, state.q)
    const { q, t } = state
    if (t && !batch.ai)
      try {
        localStorage.setItem(
          'shijie.variants.' + q.id,
          JSON.stringify(batch.cards.map((c) => c.source).filter(Boolean)),
        )
      } catch {}
    const old = document.getElementById('recall14')
    if (old) old.remove()
    const box = document.createElement('dialog')
    box.id = 'recall14'
    const prompt = t
      ? '请只输出一个 JSON 数组，生成恰好 5 道中文短答变式，知识点「' +
        t.name +
        '」，方法「' +
        (q.method || t.name) +
        '」。与原题同难度，换情境和数据，不能仅换选项顺序。逐题独立验算，题面条件完整，答案明确。每项仅含 front、back、why 三个字符串，分别为题面、答案、推理过程。原题：' +
        question(q) +
        '；参考答案：' +
        q.answers[0] +
        '；依据：' +
        q.why
      : ''
    box.innerHTML =
      '<div class="row"><h2>五张回忆卡</h2><button class="btn text" id="cardClose">关闭</button></div><p>' +
      esc(state.name) +
      ' · ' +
      batch.label +
      '</p><p>先回想，再点题目核对。导入 Anki 后由牌组安排复习，不会写入原题成绩。</p>' +
      batch.cards
        .map(
          (c, i) =>
            '<details style="border-top:1px solid #9995;padding:12px 0;overflow-wrap:anywhere"><summary style="cursor:pointer">' +
            (i + 1) +
            '　' +
            frontHTML(c) +
            '</summary><p><b>' +
            text(c.back) +
            '</b></p><p>' +
            text(c.why) +
            '</p>' +
            (batch.ai ? '<label><input type="checkbox" style="width:auto"> 已核对本题</label>' : '') +
            '</details>',
        )
        .join('') +
      '<button id="cardSave" class="btn primary wide">保存 Anki 卡包 · .apkg</button><p role="status" id="cardMsg"></p><button id="cardNew" class="btn outline">换一组</button>' +
      (t
        ? '<details style="margin-top:16px"><summary style="cursor:pointer;font-weight:bold">用 AI 新编 5 题</summary><p>可调用已就绪的浏览器本地模型，或复制下方要求给你使用的 AI，再粘贴结果。只包含教材内容。系统检查格式和题面重复，答案须自行核对。</p><button class="btn outline" id="cardModel">用本机 AI 生成</button><textarea readonly rows="4">' +
          esc(prompt) +
          '</textarea><button class="btn text" id="cardCopy">复制出题要求</button><textarea id="cardJson" rows="4" maxlength="30000" placeholder="粘贴 AI 返回的 JSON 数组"></textarea><button class="btn outline" id="cardRead">预览 AI 卡片</button><p id="cardError" role="status"></p></details>'
        : '')
    document.body.append(box)
    const at = (id) => box.querySelector('#card' + id)
    at('Close').onclick = () => box.close()
    box.onclose = () => box.remove()
    at('New').onclick = () => show(state, build(state))
    if (t) {
      at('Copy').onclick = async () => {
        const el = box.querySelector('textarea')
        el.select()
        try {
          await navigator.clipboard.writeText(prompt)
          at('Error').textContent = '已复制'
        } catch {
          at('Error').textContent = '已选中，请手动复制。'
        }
      }
      at('Read').onclick = () => {
        try {
          show(state, parseAI(at('Json').value, q))
        } catch (e) {
          at('Error').textContent = '未通过检查。请保留完整 JSON 数组，确保五题各不相同。'
        }
      }
      at('Model').onclick = async () => {
        let model
        at('Model').disabled = true
        at('Error').textContent = '正在检查本地模型…'
        try {
          if (!window.LanguageModel || (await LanguageModel.availability()) !== 'available') throw Error()
          model = await LanguageModel.create()
          at('Error').textContent = '正在本机生成…'
          const raw = await model.prompt(prompt)
          if (box.isConnected) {
            at('Json').value = raw
            at('Read').click()
          }
        } catch {
          at('Error').textContent = '本地模型未就绪或生成失败。可以复制要求给 AI，或使用上方离线卡片。'
        } finally {
          model?.destroy()
          at('Model').disabled = false
        }
      }
    }
    if (typeof AnkiLoop !== 'undefined' && AnkiLoop.enabled()) {
      const send = document.createElement('button')
      send.className = 'btn primary wide'
      send.id = 'loopSend'
      send.textContent = batch.ai ? '核对全部五张后自动发送至 Anki' : '发送到 Anki · 5 张'
      send.disabled = !!batch.ai
      at('Save').before(send)
      let queued = false
      function submit() {
        if (queued || (batch.ai && box.querySelectorAll('input:checked').length !== 5)) return
        try {
          AnkiLoop.enqueue({ id: q.id, name: state.name, cards: batch.cards })
          queued = true
          send.disabled = true
          send.textContent = '已提交同步 · 进度见今日任务 → Anki'
        } catch {
          at('Msg').textContent = '无法加入队列，请先同步或保存卡包。'
        }
      }
      send.onclick = submit
      if (batch.ai) box.addEventListener('change', submit)
    }
    at('Save').onclick = async () => {
      if (batch.ai && box.querySelectorAll('input:checked').length !== 5) {
        at('Msg').textContent = '请展开五题，分别核对答案和解析。'
        return
      }
      at('Save').disabled = true
      at('Msg').textContent = '正在本地打包…'
      try {
        const bytes = await pack(batch.cards, state.name, q.id)
        if (window.ShijieFiles) {
          let raw = ''
          for (const b of bytes) raw += String.fromCharCode(b)
          ShijieFiles.postMessage(JSON.stringify({ type: 'anki', body: btoa(raw) }))
        } else {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
          a.download = '拾阶-' + q.id + '.apkg'
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 60000)
        }
        at('Msg').textContent = '保存后用 Anki 或 AnkiDroid 打开文件，选择导入。牌组为「拾阶 · 变式回忆」。'
      } catch (e) {
        at('Msg').textContent = '打包失败。' + e.message
      } finally {
        at('Save').disabled = false
      }
    }
    box.showModal()
  }
  function open(q, t) {
    const state = { q, t, name: t ? t.name : '数独 · ' + q.label }
    show(state, build(state))
  }
  function course(id, topics = Study.topic) {
    const t = topics[id.slice(0, id.lastIndexOf('.'))]
    open(
      t.items.find((x) => x.id === id),
      t,
    )
  }
  return { course, logic: (id) => open(sd.find((q) => q.id === id)), build, check, parseAI, pack }
})()
