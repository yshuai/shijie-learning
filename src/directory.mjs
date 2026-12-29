// Generated deep links let readers of the repository open any lesson directly.
export function directory(catalog) {
  const link = (route, label) =>
    '[' + label + '](https://yshuai.github.io/shijie-learning/#academy/' + route + ')'
  const outline = [
    '# 拾阶课程目录',
    '',
    '点击知识点即可打开网页版。也可以在离线客户端内搜索标题。进度保存在打开课程的设备上。',
    '',
    link('school', '按教材选课') +
      '　·　' +
      link('plan', '我的路线与今日任务') +
      '　·　' +
      link('outlook', '未来 7 天安排') +
      '　·　' +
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
    const names = catalog.semesters[tr.id]
    if (names) {
      outline.push(
        '全科抽测每科一题，分册摸底每章一题。两处共用答过的题。高中选修和复习的学期为建议顺序。',
        '',
        '| 学期 | 学科 | 章节或专题 | 知识点 | 摸底 |',
        '| --- | ---: | ---: | ---: | --- |',
      )
      for (const [i, label] of names.entries()) {
        const id = tr.id + '.' + (i + 1)
        const chapters = catalog.chapters.filter((c) => c.id.startsWith(tr.id + '.') && c.term === i + 1)
        const byId = new Set(chapters.map((c) => c.id))
        const points = tr.units.flatMap((u) => u.topics.filter((t) => byId.has(t.chapter)))
        const n = tr.units.filter((u) => u.topics.some((t) => byId.has(t.chapter))).length
        outline.push(
          `| ${link('grade/' + id, label)} | ${n} | ${chapters.length} | ${points.length} | ${link('scan/' + id, '全科抽测')} |`,
        )
      }
      outline.push('')
    }
    for (const u of tr.units) {
      outline.push('### ' + link('unit/' + u.id, u.name), '', u.goal, '')
      if (!names) {
        for (const t of u.topics) outline.push('- ' + link('lesson/' + t.id, t.name))
      } else {
        const chapters = catalog.chapters.filter((c) => c.id.startsWith(u.id + '.'))
        for (const [i, label] of names.entries()) {
          const id = u.id + '.' + (i + 1)
          const items = chapters.filter((c) => c.term === i + 1)
          if (!items.length) continue
          outline.push(
            '#### ' + link('term/' + id, label + ' · ' + items[0].book),
            '',
            link('scan/' + id, '逐章摸底') + '　·　' + items.length + ' 题',
            '',
          )
          for (const c of items) {
            const links = u.topics
              .filter((t) => t.chapter === c.id)
              .map((t) => link('lesson/' + t.id, t.name))
            outline.push('- **' + c.name + '**　' + links.join(' · '))
          }
          outline.push('')
        }
      }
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
