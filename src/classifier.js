// A three-class centroid classifier learned locally from short, authored Chinese examples.
// Compare character bi/trigrams after normalizing the two topic-specific concepts.
const examples = [
  [
    '材料只说明甲无法说明乙',
    '甲和乙不是一回事',
    '只能反映甲不代表乙',
    '甲并不意味着乙',
    '甲不等于乙',
    '只能证明甲不能证明乙',
    '仅反映甲不能推出乙',
    '没有测量乙',
    '没有乙的数据',
    '还需要乙的数据',
    '缺少乙的证据',
    '没有对比乙',
    '缺乏乙的记录',
    '材料并未涉及乙',
    '甲与乙没有必然联系',
    '只问了甲没问乙',
    '没有考察乙',
    '因为甲不能证明乙',
    '只能说明甲并没有比较乙',
    '甲和乙是两个不同的指标',
    '无法从甲判断乙',
    '甲与乙无关',
    '甲和乙是两码事',
    '甲不一定会带来乙',
    '甲并不能表明乙',
    '只统计了甲没有统计乙',
    '只给出了甲没有提到乙',
    '乙没有被测量',
    '甲不能说明乙',
    '甲与乙并不相同',
    '并没有提供乙的证据',
    '未提及乙',
    '甲跟乙不是一回事',
    '不能从甲推断出乙',
    '不能直接得出乙',
    '没有关于乙的数据',
    '甲不表示乙',
    '未测量乙',
    '但没有测量是否乙',
    '没测乙',
    '没有询问乙',
    '甲不能确定乙',
    '没有统计乙',
    '没有提供任何有关乙的证据',
    '甲无法证明乙',
    '甲不能推导出乙',
    '甲不足以说明乙',
    '没有办法说明乙',
    '数据没有体现乙',
    '未比较乙',
    '没有提到任何有关乙的信息',
    '没有对乙的比较',
    '没有涉及到乙',
    '甲不等同于乙',
    '甲不能直接推导出乙',
    '乙与甲并非同一指标',
    '甲并不等于乙',
    '甲和乙无关',
    '甲不一定能提高乙',
    '即使甲也未必乙',
    '甲无法代表乙',
    '甲不能代替乙',
    '甲没法说明乙',
    '甲并不能反映乙',
    '不能说明乙',
    '没有乙',
    '甲多不代表乙提高',
    '甲与乙是不同概念',
    '甲是主观感受乙是客观结果',
    '没有实测乙的数据',
  ],
  [
    '所以乙提高了',
    '甲说明乙',
    '甲证明了乙',
    '因为甲所以乙',
    '甲代表乙',
    '有甲就一定有乙',
    '甲等于乙',
    '越甲就越乙',
    '甲会提高乙',
    '甲意味着乙',
    '甲就会乙',
    '甲可以证明乙',
    '甲当然能带来乙',
    '甲肯定会乙',
    '甲就能说明乙',
    '有甲自然就会乙',
    '甲就说明了乙',
    '甲表明乙',
    '甲就是乙',
    '甲就代表乙',
    '甲就一定乙',
    '甲所以乙会提高',
  ],
  [
    '甲占多数',
    '甲超过一半',
    '甲大于一半',
    '甲已经过半',
    '甲占了半数以上',
    '甲比一半多',
    '甲除以总数',
    '甲比半数要多',
    '甲占比正好是四分之三',
    '比例是四分之三',
    '甲占百分之七十五',
    '甲占到了七成',
    '甲是总数的四分之三',
    '甲超过了半数',
    '甲比一半还多',
    '甲人超过了六十人',
    '多数受访者选择甲',
    '甲多于一半',
    '甲刚好是四分之三',
    '甲占了六成',
    '统计范围一致',
    '甲大于总数的一半',
  ],
]
function features(text) {
  // Keep negated relations distinct from positive ones before n-gram extraction.
  text = text.replace(
    /(?:并不|不能|无法|没法|不可以|不足以|未能|不)(?:直接)?(?:说明|等同于|等于|意味着|反映|表明|代表|推断|推导|证明|表示|确定|得出|推出|支持)/g,
    '否证',
  )
  const v = new Map()
  for (let n = 2; n <= 3; n++)
    for (let i = 0; i <= text.length - n; i++) {
      let k = text.slice(i, i + n)
      v.set(k, n === 3 ? 1.3 : 1)
    }
  return v
}
function unit(v) {
  let norm = Math.hypot(...v.values()) || 1
  for (let [k, w] of v) v.set(k, w / norm)
  return v
}
const docs = examples.map((set) => set.map(features)),
  freq = new Map()
for (let v of docs.flat()) for (let k of v.keys()) freq.set(k, (freq.get(k) || 0) + 1)
const docsCount = docs.flat().length
const weight = (v) => {
  for (let [k, w] of v) {
    if (!freq.has(k)) v.delete(k)
    else v.set(k, w * Math.log(1 + docsCount / (1 + freq.get(k))))
  }
  return unit(v)
}
const centers = docs.map((set) => {
  let mean = new Map()
  for (let d of set) for (let [k, w] of weight(d)) mean.set(k, (mean.get(k) || 0) + w)
  return unit(mean)
})
function assess(q, text) {
  const cleaned = text
    .normalize('NFKC')
    .replace(new RegExp(q.ra, 'g'), '甲')
    .replace(new RegExp(q.rb, 'g'), '乙')
    .replace(/[\s，。？！、：；,.:;!?“”]/g, '')
  const x = weight(features(cleaned)),
    scores = centers
      .map((c, i) => ({ i, s: [...x].reduce((a, [k, w]) => a + w * (c.get(k) || 0), 0) }))
      .sort((a, b) => b.s - a.s)
  const a = cleaned.includes('甲'),
    b = cleaned.includes('乙')
  const ambiguous = /不|没|未|无法|缺|无关|不同|难以/.test(cleaned)
  const label = scores[0].s > 0.07 && scores[0].s - scores[1].s > 0.015 ? scores[0].i : -1
  const supported = q.yes
    ? label === 2 && a && !ambiguous
    : label === 0 && a && b && ambiguous && cleaned.length >= 6
  const note = supported
    ? q.yes
      ? '你的理由像是在用材料中的数量或比例支持结论。'
      : '你似乎区分了“' + q.a + '”与“' + q.b + '”。'
    : !a
      ? '我还没识别出材料实际记录的指标。可以直接引用一句材料。'
      : !q.yes && !b
        ? '你提到了“' + q.a + '”。再解释它与“' + q.b + '”之间的关系。'
        : !q.yes && label === 1 && !ambiguous
          ? '这句话可能把两个指标直接联系起来了。材料提供了这层联系的证据吗？'
          : '暂时无法可靠判断这段理由。请对照下方标准，自己核对。'
  return { supported, note }
}
