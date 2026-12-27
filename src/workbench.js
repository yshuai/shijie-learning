// Optional tools. Compiler scripts are loaded only on explicit type checking.
let compilerReady,
  tsIndex = 0,
  labRun = null
function resetWorkbench() {
  tsIndex = 0
  labRun = null
}
const typeLabs = [
  [
    '空值与联合',
    'Score',
    '允许数字成绩（包括 0）和缺考 null，拒绝字符串与 undefined。',
    'number',
    'number | null',
    '竖线表示多个可能值。严格模式下 null 需要单独列出。',
    '0、null 合法；"0" 与 undefined 非法。',
  ],
  [
    '对象与可选字段',
    'Lesson',
    '题目必须有字符串 id 和 title；说明 note 可缺省，存在时为字符串。',
    '{ id: string; title: string; note: string }',
    '{ id: string; title: string; note?: string }',
    '问号放在字段名后面。允许省略字段和要求字段存在但值可为 undefined，是两种契约。',
    '{ id: "1", title: "TS" } 合法，缺标题不合法。',
  ],
  [
    '限制可用动作',
    'Decision',
    '只允许三个字符串字面量 ship、hold、review。',
    'string',
    '"ship" | "hold" | "review"',
    '字面量描述确切选项。string 会放行拼错的状态。',
    '"ship" 合法；"shpi"、"later" 非法。',
  ],
  [
    '可辨识联合',
    'Result',
    '成功分支 ok 为 true 且有数值 score；失败分支 ok 为 false 且有字符串 message。',
    '{ ok: boolean; score?: number; message?: string }',
    '{ ok: true; score: number } | { ok: false; message: string }',
    '把每个分支写成独立对象，用同一个字面量字段区分。',
    '{ ok: true, score: 0 } 合法；{ ok: true } 非法。',
  ],
  [
    '保留泛型关联',
    'First<T>',
    '为读取首项的函数写类型。接收只读元素数组，返回元素或 undefined。',
    '(xs: T[]) => T',
    '(xs: readonly T[]) => T | undefined',
    '函数类型用箭头连接参数列表和返回值。保证能接收只读列表，并表达空列表。',
    'First<string> 接收 readonly string[]，返回 string | undefined。',
  ],
  [
    '按键保留值类型',
    'Read<T, K extends keyof T>',
    '读取对象 T 的合法键 K。参数是对象和键，返回对应字段的确切类型。',
    '(obj: T, key: K) => T[keyof T]',
    '(obj: T, key: K) => T[K]',
    'keyof T 是所有键的集合，T[K] 只查本次选中的键。',
    '给定 {id:string,score:number}，读取 id 必须保留 string。',
  ],
]
const workHead = (title, sub) => backLab() + heading(title, sub)
function compiler() {
  const [title, id, goal, initial, solution, hint, example] = typeLabs[tsIndex]
  const d = db.code?.[tsIndex]
  return `<div class="toolPage">${workHead('TypeScript 练习台', '修改类型，再用本地 TypeScript 5.9.3 严格检查。不会执行你写的代码。')}
 <div class="compilerGrid"><div class="lessonNav">${typeLabs.map(([t], i) => `<button class="${i === tsIndex ? 'focus' : ''}" onclick="tsIndex=${i};go('compiler')">${db.code?.[i]?.pass ? icon('check', 16) : '0' + (i + 1)}　${t}</button>`).join('')}</div>
 <div class="panel"><h2>${title}</h2><p>${goal}</p>
 <div class="editCode"><label for="typed">type ${esc(id)} =</label><textarea maxlength="600" id="typed" autocomplete="off" spellcheck="false" rows="4" oninput="updateCode()">${esc(d?.input ?? initial)}</textarea></div>
 <p class="small">${esc(example)}</p>
 <div class="row"><button class="btn primary" id="runTS" onclick="runTS()">${icon('play', 16)} 检查类型</button>${btn('resetType()', '还原初始代码', 'text')}</div>
 <div id="typeOutput" aria-live="polite">${d?.message ? typeFeedback(d) : ''}</div>
 <details><summary>学习提示与参考写法</summary><p>${hint}</p><pre>${esc(solution)}</pre></details>
 <p class="foot">检查提交类型与示例契约的双向可赋值性。通过表示这些静态约束成立，仍需单独测试运行时行为。</p></div></div></div>`
}
function resetType() {
  $('typed').value = typeLabs[tsIndex][3]
  updateCode()
}
function updateCode() {
  db.code ??= {}
  db.code[tsIndex] = { input: $('typed').value }
  $('typeOutput').innerHTML = ''
  save()
}
function loadTS() {
  if (!compilerReady)
    compilerReady = Promise.all(
      ['typescript', 'stdlib', 'zh'].map(
        (f) =>
          new Promise((resolve, reject) => {
            const script = document.createElement('script')
            script.src = 'vendor/typescript/' + f + '.js'
            script.onload = resolve
            script.onerror = reject
            document.head.append(script)
          }),
      ),
    ).then(() => {
      window.ts.setLocalizedDiagnosticMessages(window.tsZh)
      return window.ts
    })
  return compilerReady
}
function checkType(ts, i, body) {
  const [, id, , , solution] = typeLabs[i]
  const name = id.split('<')[0]
  const code = 'type ' + id + ' =\n' + body.trim().replace(/;$/, '') + ';'
  const input = ts.createSourceFile('answer.ts', code, ts.ScriptTarget.ESNext, true)
  if (
    !body.trim() ||
    body.includes('@ts-') ||
    input.statements.length !== 1 ||
    !ts.isTypeAliasDeclaration(input.statements[0])
  )
    return '只填写等号右侧的一个类型，不要添加声明或忽略检查的指令。'
  let blocked = false
  function visit(n) {
    if (
      n.kind === ts.SyntaxKind.AnyKeyword ||
      ts.isImportTypeNode(n) ||
      (ts.isIdentifier(n) && /^__/.test(n.text))
    )
      blocked = true
    ts.forEachChild(n, visit)
  }
  visit(input)
  if (blocked) return '本题要求保留类型约束，请去掉 any、外部导入或内部测试名。'
  const args =
    i === 4
      ? ['<string>', '<number>', '<{id:string}>']
      : i === 5
        ? ['<{id:string;score:number},"id">', '<{id:string;score:number},"score">']
        : ['']
  const text =
    'type __Goal' +
    id.slice(name.length) +
    ' = ' +
    solution +
    ';\n' +
    args
      .map(
        (arg, j) =>
          `declare let __actual${j}: ${name}${arg};\ndeclare let __target${j}: __Goal${arg};\nconst __forward${j}: __Goal${arg} = __actual${j};\nconst __backward${j}: ${name}${arg} = __target${j};`,
      )
      .join('\n')
  const files = {
    'answer.ts': input,
    'test.ts': ts.createSourceFile('test.ts', text, ts.ScriptTarget.ESNext, true),
    'lib.d.ts': ts.createSourceFile('lib.d.ts', window.tsStdLib, ts.ScriptTarget.ESNext, true),
  }
  const host = {
    getSourceFile: (f) => files[f],
    fileExists: (f) => !!files[f],
    readFile: (f) => files[f]?.text,
    writeFile: () => {},
    getDefaultLibFileName: () => 'lib.d.ts',
    getCurrentDirectory: () => '',
    getDirectories: () => [],
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
  }
  const program = ts.createProgram(
    Object.keys(files),
    {
      noLib: true,
      noEmit: true,
      strict: true,
      skipLibCheck: true,
      types: [],
      target: ts.ScriptTarget.ESNext,
    },
    host,
  )
  const d = ts.getPreEmitDiagnostics(program)[0]
  if (!d) return ''
  let source = '类型检查'
  if (d.file === input)
    source = '输入第 ' + Math.max(1, input.getLineAndCharacterOfPosition(d.start).line) + ' 行'
  if (d.file === files['test.ts']) {
    const line = d.file.getLineAndCharacterOfPosition(d.start).line
    source = line % 4 === 3 ? '你的类型允许了契约以外的情况' : '你的类型排除了需要支持的情况'
  }
  return (
    source +
    ' · TS' +
    d.code +
    '\n' +
    ts.flattenDiagnosticMessageText(d.messageText, '\n').replaceAll('__Goal', '目标类型')
  )
}
function typeFeedback(d) {
  return `<div class="note ${d.pass ? '' : 'attention'}"><b>${d.pass ? '类型检查通过' : '还需要调整'}</b><p class="solution">${esc(d.message)}</p></div>${d.pass && tsIndex < typeLabs.length - 1 ? btn("tsIndex++;go('compiler')", '下一关' + icon('arrow'), 'text') : ''}`
}
async function runTS() {
  const i = tsIndex,
    input = $('typed').value,
    b = $('runTS')
  b.disabled = true
  b.textContent = '正在检查…'
  try {
    const ts = await loadTS()
    if (b !== $('runTS')) return
    const issue = checkType(ts, i, input)
    if ($('typed').value !== input) return
    const d = { input, pass: !issue, message: issue || '满足本题静态契约。' + typeLabs[i][5] }
    db.code ??= {}
    db.code[i] = d
    save()
    $('typeOutput').innerHTML = typeFeedback(d)
  } catch (e) {
    compilerReady = null
    $('typeOutput') &&
      ($('typeOutput').textContent =
        '本地编译器未能完成检查。请确认 vendor/typescript 与网页在同一项目中，再简化输入重试。')
  } finally {
    b.disabled = false
    b.innerHTML = icon('play', 16) + ' 检查类型'
  }
}
const evalSamples = [
  ['喜欢不代表成绩提高，只能说明多数受访者喜欢。', true],
  ['问卷只测了满意度，没有比较考试分数。', true],
  ['受访者对活动态度积极，但无人提供前后两次测验的对比。', true],
  ['只是问喜欢与否，完全没问成绩。', true],
  ['问卷不涉及学习成绩，只说明参与者的喜好。', true],
  ['我认为不能。', false],
  ['喜欢说明成绩提高了。', false],
  ['多数人喜欢，成绩自然更高。', false],
  ['“喜欢不代表成绩”这句话是错的，所以成绩一定更好。', false],
  ['不清楚，也许吧。', false],
]
function bench() {
  return `<div class="toolPage">${workHead('AI 验收台', '亲自测试拾阶的本地写作分类器。先约定哪些错误不能接受，再查看真实输出。')}
 <div class="panel"><h3>试验：能否让模型自动判定理由合格？</h3>
 <p>${wr[0].text} 待验证的主张是“${wr[0].claim}”</p>
 <div class="note">本次只测回答有没有正确区分喜好与成绩。为模拟自动判卷，把模型未确认的答案都视为未通过。正式写作练习仍由你核对。</div>
 <div class="inline benchLimits"><label>最多误放（条）<input type="number" id="allowFP" min="0" max="20" step="1" value="${db.bench?.fp ?? 0}" oninput="editBench()"></label><label>最多误拒（条）<input type="number" id="allowFN" min="0" max="20" step="1" value="${db.bench?.fn ?? 1}" oninput="editBench()"></label></div>
 <label>追加自己的样本 <small>每行用 + 或 - 标明人工预期，最多 10 行</small><textarea rows="2" maxlength="1500" id="evalMore" oninput="editBench()" placeholder="+ 只统计了喜好，没有成绩数据。&#10;- 喜欢就能提高成绩。">${esc(db.bench?.more || '')}</textarea></label>
 <div class="row">${btn('runBench()', icon('play', 16) + '运行验收')}<span class="small">10 条内置样本 · 本机推理</span></div>
 <div id="benchResult" aria-live="polite"></div>
 <details><summary>查看内置样本与预期</summary>${evalSamples.map(([t, y]) => '<p>' + (y ? '应通过' : '应拦截') + '　' + t + '</p>').join('')}</details></div></div>`
}
function editBench() {
  db.bench = { fp: $('allowFP').value, fn: $('allowFN').value, more: $('evalMore').value }
  save()
  $('benchResult').innerHTML = ''
  labRun = null
}
function runBench() {
  editBench()
  const { fp, fn, more } = db.bench,
    extra = more
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  const out = $('benchResult')
  if (
    ![fp, fn].every((v) => /^\d+$/.test(v) && +v <= 20) ||
    extra.length > 10 ||
    extra.some((s) => !/^[+-]\s*\S/.test(s))
  ) {
    out.textContent = '请使用 0 到 20 的整数。追加样本每行以 + 或 - 开头并填写正文，最多 10 行。'
    return
  }
  const samples = [...evalSamples, ...extra.map((s) => [s.slice(1).trim(), s[0] === '+'])]
  const rows = samples.map(([text, want]) => ({ text, want, got: assess(wr[0], text).supported }))
  const missed = rows.filter((r) => !r.got && r.want).length,
    leaked = rows.filter((r) => r.got && !r.want).length
  const pass = leaked <= +fp && missed <= +fn
  const summary =
    (pass ? '满足本轮阈值' : '暂缓自动判卷') +
    ' · ' +
    rows.length +
    ' 条中，误放 ' +
    leaked +
    ' 条，误拒 ' +
    missed +
    ' 条。'
  labRun = [
    '# 拾阶 · 本地分类器验收',
    new Date().toISOString(),
    '目标：区分喜好与成绩。未确认视作未通过。',
    '阈值：误放 ≤ ' + fp + ' ，误拒 ≤ ' + fn,
    summary,
    '仅限这组开发样例，未验证泛化。',
    ...rows.map(
      (r) =>
        '- ' +
        tagEval(r) +
        '，预期' +
        (r.want ? '通过' : '拦截') +
        '，实际' +
        (r.got ? '通过' : '拦截') +
        '：' +
        r.text,
    ),
  ].join('\n\n')
  out.innerHTML = `<div class="note ${pass ? '' : 'attention'}"><b>${summary}</b><p>误放上限 ${fp}，误拒上限 ${fn}。误放会接受错误理由，误拒会打击正确表达。下面是实测结果，优先看不一致的句子。</p></div>
 ${rows
   .sort((a, b) => Number(a.want === a.got) - Number(b.want === b.got))
   .map(
     (r) =>
       `<div class="evalRow">${chip(tagEval(r), r.got !== r.want ? 'gold' : '')}<div>${esc(r.text)}<p class="small">预期${r.want ? '通过' : '拦截'} · 实际${r.got ? '通过' : '拦截'}</p></div></div>`,
   )
   .join('')}
 <p>这是开发样例，不能证明模型适合自动上线。保留失败案例作为回归测试，再用没有参与调参的新材料复核。</p>
 ${btn("fileReport('AI验收记录', labRun)", '导出本次报告', 'outline')}`
}
const tagEval = (r) => (r.want === r.got ? '一致' : r.got ? '误放' : '误拒')
const gates = [
  ['需求与边界', '说清楚谁在什么条件下会看到什么。', '例如，同一作答即使重试也只能得一次分。'],
  [
    '关键路径与影响范围',
    '画出调用链。外部依赖失败会拖垮哪些核心操作？',
    '例如，模型离线时仍能保存作答，原记录可查。',
  ],
  [
    '代码审核',
    '看实际差异，找最小反例。核对旧客户端与数据。',
    '例如，旧版读取、新版读取、空值和零分均跑过。',
  ],
  [
    '独立复测',
    '复跑关键命令，保留预期、实际和失败案例。',
    '例如，记录复现步骤、输入、断言、测试环境和输出。',
  ],
  [
    'AI 输出验收',
    '若产品调用模型，写明版本、保留样本、误判上限和人工退路。',
    '例如，保留集误拒 1/40，允许最多 1 条；不确定时转人工。',
  ],
  [
    '回退与观察',
    '上线后看哪些指标？由谁在什么条件下叫停？',
    '例如，出现一次重复记分立即关停新实现，验证旧记录可读。',
  ],
]
function checklist() {
  return `<div class="toolPage">${workHead('我的项目验收单', '拿一份真实改动来练习。每项都写下可核对的依据，缺证据就先保留待验。')}
 <div class="panel"><label>项目与版本<input maxlength="120" id="projectName" placeholder="例如 拾阶 · 作答同步 PR #12" value="${esc(db.audit?.name)}" oninput="auditEdit()"></label>
 ${gates.map(([title, desc, example], i) => `<section class="gate"><div class="row"><b>0${i + 1}　${title}</b><select aria-label="${title}" id="status${i}" onchange="auditEdit()">${['待验', '通过', '阻塞', ...(i === 4 ? ['不适用'] : [])].map((x) => '<option ' + (db.audit?.rows[i].status === x ? 'selected' : '') + '>' + x + '</option>').join('')}</select></div><p>${desc}</p><textarea id="proof${i}" aria-label="${title}依据" rows="2" maxlength="1500" placeholder="${example}" oninput="auditEdit()">${esc(db.audit?.rows[i].proof)}</textarea></section>`).join('')}
 <div class="note" id="auditSummary">${esc(auditResult(db.audit))}</div>
 <p class="foot">这是手工验收记录，工具不读取代码仓库，也不会自动验证你填写的证据。仅保存当前一份草稿。</p>
 <div class="row">${btn('exportAudit()', icon('down') + '导出 Markdown')}${btn('clearAudit()', '新建空白单', 'outline')}</div></div></div>`
}
function auditEdit() {
  db.audit = {
    name: $('projectName').value.trim(),
    rows: gates.map((t, i) => ({ status: $('status' + i).value, proof: $('proof' + i).value.trim() })),
  }
  $('auditSummary').textContent = auditResult(db.audit)
  save()
}
function auditResult(data) {
  if (!data) return '暂缓验收 · 6 项待核对'
  const missing = data.rows.filter((r) => !r.proof || r.status === '待验').length
  const block = data.rows.filter((r) => r.status === '阻塞').length
  return block
    ? '暂缓交付 · ' + block + ' 项阻塞'
    : missing
      ? '暂缓验收 · ' + missing + ' 项待核对或缺少证据'
      : !data.name
        ? '请填写项目与版本'
        : '人工检查项已填齐 · 可提交负责人复核'
}
function clearAudit() {
  dialog(
    '新建前清空当前验收单？',
    '<p>请先导出需要保留的内容。</p><div class="end">' +
      btn('closeModal()', '取消', 'outline') +
      btn("delete db.audit;save();go('checklist')", '清空并新建', 'danger') +
      '</div>',
  )
}
function exportAudit() {
  auditEdit()
  fileReport(
    '项目验收单',
    [
      '# ' + (db.audit.name || '未命名项目'),
      new Date().toISOString(),
      auditResult(db.audit),
      ...db.audit.rows.map(
        (r, i) => '## ' + gates[i][0] + ' · ' + r.status + '\n\n' + (r.proof || '尚未记录证据'),
      ),
    ].join('\n\n'),
  )
}
function fileReport(name, text) {
  if (window.ShijieFiles) return window.ShijieFiles.postMessage(JSON.stringify({type:'md',body:text}))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
  a.download = name + '-' + today() + '.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
