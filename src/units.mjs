import assert from 'node:assert/strict'

// Only expand a unit already present in a reference answer. Do not strip
// arbitrary suffixes, convert quantities, or guess a unit from the number.
const families = [
  ['米', 'm'],
  ['厘米', 'cm'],
  ['毫米', 'mm'],
  ['千米', 'km', '公里'],
  ['平方米', 'm²', 'm^2', 'm2'],
  ['米每秒', '米/秒', 'm/s'],
  ['米每二次方秒', 'm/s²', 'm/s^2', 'm/s2'],
  ['秒', 's'],
  ['小时', 'h'],
  ['克', 'g'],
  ['毫升', 'mL'],
  ['g/cm³', 'g/cm^3', 'g/cm3', '克/立方厘米', '克每立方厘米'],
  ['°', '度'],
  ['℃', '°C', '摄氏度'],
  ['牛', '牛顿', 'N'],
  ['帕', '帕斯卡', 'Pa'],
  ['焦', '焦耳', 'J'],
  ['千焦', '千焦耳', 'kJ'],
  ['牛秒', '牛·秒', 'N·s', 'Ns'],
  ['安', '安培', 'A'],
  ['伏', '伏特', 'V'],
  ['瓦', '瓦特', 'W'],
  ['欧', '欧姆', 'Ω'],
  ['千瓦时', 'kWh', 'kW·h'],
  ['赫兹', 'Hz'],
  ['摩尔', 'mol'],
  ['mol/L', '摩尔/升'],
  ['字节', 'B'],
  ['兆比特', 'Mb'],
]
const lookup = new Map(families.flatMap((list) => list.map((unit) => [unit, list])))
const manual = {
  'junior.computing.storage.1': ['3B', '3字节'],
  'junior.computing.storage.2': ['3072B', '3072字节'],
  'senior.chemistry.rate.2': ['0.4mol/(L·s)', '0.4mol/(L*s)', '0.4mol/L/s'],
}

// Keep aliases separate so answer text, stable ids and original choices
// round-trip exactly across releases.
export function extraAnswers(questions) {
  const out = {}
  for (const q of questions) {
    if (q.options.length) continue
    const more = new Set(manual[q.id] || [])
    const power = q.answers.some((a) => a.endsWith('千瓦时'))
    for (const a of q.answers) {
      const match = a.match(/^([+-]?\d+(?:\.\d+)?)([^\d.].*)$/)
      if (match) {
        const [, number, unit] = match
        if (power && unit === '度') continue
        for (const u of lookup.get(unit) || []) more.add(number + u)
        if (unit === '千瓦时') more.add(number + '度')
      }
      if (q.ask.includes('几倍') && /^\d+(?:[./]\d+)?$/.test(a)) more.add(a + '倍')
    }
    for (const a of q.answers) more.delete(a)
    for (const a of more) assert(!Object.hasOwn(q.traps, a), q.id + ' ' + a)
    if (more.size) out[q.id] = [...more]
  }
  return out
}
