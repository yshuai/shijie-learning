// Deterministic teaching model for one logical attempt. No network or user data.
const faults = [
  ['正常提交', '客户端发起一次请求，全部依赖正常。'],
  ['AI 暂停服务', '点评不可用，请求超时。直到提交结束后 AI 才恢复。'],
  ['响应丢失', '第一次已经写入，成功回复没到。客户端用同一作答号重试一次。'],
  ['保存后进程退出', '第一次提交在数据库提交后、发送任务或回复前停止。工作进程恢复，客户端稍后重试。'],
]
const safeguards = [
  ['先保存，后点评', 'AI 退出交卷的必经路径，点评放到后台。'],
  ['按作答号去重', '服务端用用户和作答号唯一定位已保存的记录。'],
  ['事务内登记待办', '保存与待点评事件同时提交。仅在后台点评时生效。'],
]
function simulate(mode, { defer, dedupe, outbox }) {
  const data = [],
    pending = [],
    events = []
  const log = (title, desc, error = false) => events.push({ title, desc, error })
  let ack = false
  function attempt(retry) {
    log(retry ? '重新提交' : '发起作答', '作答号 A-42，用户只完成了一次练习。')
    if (dedupe && data.length) {
      log('识别重试', '返回已存在的第 1 条记录，不再插入。')
      ack = true
      return
    }
    if (!defer) {
      if (mode === 1) {
        log('点评超时', '同步调用失败，根本没有走到保存步骤。', true)
        return
      }
      log('同步点评', '拿到反馈后才允许进入数据库。')
    }
    const id = data.length
    data.push({ feedback: !defer })
    if (defer && outbox) pending.push(id)
    log(
      '写入数据库',
      '新增记录 ' + (id + 1) + (defer && outbox ? '，待办也在同一事务中提交。' : '。'),
      id > 0,
    )
    if (!retry && mode === 3) {
      log(
        '进程退出',
        defer && !outbox ? '记录已存，发任务的那行代码没有机会运行。' : '未发出成功响应。',
        true,
      )
      return
    }
    if (defer && !outbox) {
      pending.push(id)
      log('发送点评任务', '保存和发任务分两次完成。')
    }
    if (!retry && mode === 2) {
      log('响应丢失', '服务端已执行完成，客户端仍显示未确认。', true)
      return
    }
    ack = true
  }
  attempt(false)
  if (!ack && (mode === 2 || mode === 3)) attempt(true)
  if (mode === 1 && defer) log('AI 恢复', '等待期间已提交，后台可以继续处理待办。')
  for (const id of pending) {
    data[id].feedback = true
    log('后台点评', '记录 ' + (id + 1) + ' 已补写反馈。')
  }
  const feedback = data.filter((x) => x.feedback).length
  const pass = ack && data.length === 1 && feedback === 1
  const tip = !data.length
    ? '同步点评拖垮了保存。先保证核心记录入库。'
    : data.length > 1
      ? '同一次作答新增了多条记录。重试必须命中同一业务键。'
      : !feedback
        ? '重试不会再插入，但已保存的记录没有待办。让待办和作答一起提交。'
        : '该场景下满足约定。再看其他故障是否改变结论。'
  return { events, rows: data.length, ack, feedback, pass, tip }
}
let simulationMode = 1,
  guard = { defer: false, dedupe: false, outbox: false }
function sandbox() {
  const run = simulate(simulationMode, guard)
  const checks = faults.map((_, i) => simulate(i, guard).pass)
  return `<div class="toolPage">${workHead('交卷故障演练', '验收目标：一次提交只存一条，客户端能确认，服务恢复后这条记录最终有一份点评。')}
 <div class="sandbox"><section class="panel">
 <h3>01　选择故障</h3>
 <div class="faults">${faults.map(([name, desc], i) => `<button aria-pressed="${simulationMode === i}" onclick="changeFault(${i})" class="${simulationMode === i ? 'on' : ''}"><b>${name}</b><span>${checks[i] ? '通过' : '未通过'}</span></button>`).join('')}</div>
 <p>${faults[simulationMode][1]}</p>
 <h3>02　调整架构</h3>
 ${Object.keys(guard)
   .map(
     (k, i) =>
       `<label class="guard"><input type="checkbox" ${guard[k] && (i < 2 || guard.defer) ? 'checked' : ''} ${i === 2 && !guard.defer ? 'disabled' : ''} onchange="changeGuard('${k}',this.checked)"><span>${safeguards[i][0]}<small>${safeguards[i][1]}</small></span></label>`,
   )
   .join('')}
 ${btn('resetSimulation()', '还原初始方案', 'text muted')}</section>
 <section class="panel"><div class="row"><h3>03　故障回放</h3>${chip('通过 ' + checks.filter(Boolean).length + ' / 4', checks.every(Boolean) ? '' : 'gold')}</div>
 <div class="flowMetrics">${[
   ['记录', run.rows + ' 条'],
   ['客户端', run.ack ? '已确认' : '未确认'],
   ['点评', run.feedback + ' 份'],
 ]
   .map(([k, v]) => `<span>${k}<b>${v}</b></span>`)
   .join('')}</div>
 <div class="timeline">${run.events.map((e, i) => `<div><b class="${e.error ? 'warn' : ''}">${i + 1} · ${e.title}</b><p>${e.desc}</p></div>`).join('')}</div>
 <div class="note ${run.pass ? '' : 'attention'}" role="status"><b>${run.pass ? '当前情境通过' : '当前情境未通过'}</b><p>${run.tip}</p></div>
 ${btn('saveSimulation()', icon('down', 16) + '保存实验记录', 'outline wide')}</section></div>
 <p class="foot">这是一个确定性教学模型，假设数据库可用、客户端至多重试一次、后台最终恢复、每个已登记待办只消费一次。四项通过不能替代真实服务里的并发、重放和恢复测试。</p></div>`
}
function changeFault(i) {
  simulationMode = i
  go('sandbox', true)
}
function changeGuard(k, value) {
  guard[k] = value
  if (!guard.defer) guard.outbox = false
  go('sandbox', true)
}
function resetSimulation() {
  simulationMode = 1
  guard = { defer: false, dedupe: false, outbox: false }
  go('sandbox', true)
}
function saveSimulation() {
  fileReport(
    '交卷故障演练',
    [
      '# 单次作答的保存与点评 · 模拟记录',
      '前提：数据库可用，客户端至多重试一次，后台恢复后每项待办消费一次。',
      ...Object.values(guard).map((v, i) => safeguards[i][0] + ' · ' + (v ? '开' : '关')),
      ...faults.map(([name], i) => {
        const r = simulate(i, guard)
        return (
          '## ' +
          name +
          ' · ' +
          (r.pass ? '通过' : '未通过') +
          '\n\n' +
          r.events.map((e) => '- ' + e.title + '：' + e.desc).join('\n') +
          '\n\n' +
          r.tip
        )
      }),
    ].join('\n\n'),
  )
}
