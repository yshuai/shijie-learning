// Generated deep links let readers of the repository open any lesson directly.
export function directory(catalog) {
  const link = (route, label) =>
    '[' + label + '](https://yshuai.github.io/shijie-learning/#academy/' + route + ')'
  const outline = [
    '# 拾阶课程目录',
    '',
    '点击知识点即可打开网页版。也可以在离线客户端内搜索标题。进度保存在打开课程的设备上。',
    '',
    link('diagnostic', '入门摸底') +
      '　·　' +
      link('review', '课程复习') +
      '　·　' +
      link('week', '近 7 天报告') +
      '　·　[课程资料与通过标准](../CURRICULUM.md)',
  ]
  for (const tr of catalog.tracks) {
    outline.push(
      '',
      '## ' + tr.name,
      '',
      tr.intro + ' ' + link('check/' + tr.id, '本方向摸底') + '　' + link('track/' + tr.id, '查看进度'),
      '',
    )
    for (const u of tr.units) {
      outline.push('### ' + link('unit/' + u.id, u.name), '', u.goal, '')
      for (const t of u.topics) outline.push('- ' + link('lesson/' + t.id, t.name))
      outline.push('')
    }
  }
  for (const [label, list, route] of [
    ['真值表实验室', catalog.proofs, 'proof'],
    ['哲学短论', catalog.prompts, 'essay'],
  ]) {
    outline.push('## ' + label, '')
    for (const p of list) outline.push('- ' + link(route + '/' + p.id, p.name) + '　' + p.ask)
    outline.push('')
  }
  outline.push('目录由 `node src/build.mjs` 生成，课程内容维护在 [curriculum](../curriculum)。', '')
  return outline.join('\n').replace(/\n{3,}/g, '\n\n')
}
