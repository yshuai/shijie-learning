import assert from 'node:assert/strict'

// Only expand a unit already present in a reference answer. Do not strip
// arbitrary suffixes, convert quantities, or guess a unit from the number.
const families = [
  ['米', 'm'],
  ['厘米', 'cm'],
  ['毫米', 'mm'],
  ['千米', 'km', '公里'],
  ['平方米', 'm²', 'm^2', 'm2'],
  ['平方千米', '平方公里', 'km²', 'km^2', 'km2'],
  ['立方米', 'm³', 'm^3', 'm3'],
  ['平方厘米', 'cm²', 'cm^2', 'cm2'],
  ['立方厘米', 'cm³', 'cm^3', 'cm3'],
  ['升', 'L'],
  ['米每秒', '米/秒', 'm/s'],
  ['千米每小时', '千米/小时', '公里每小时', '公里/小时', 'km/h'],
  ['米每二次方秒', 'm/s²', 'm/s^2', 'm/s2'],
  ['秒', 's'],
  ['分钟', 'min'],
  ['小时', 'h'],
  ['克', 'g'],
  ['千克', '公斤', 'kg'],
  ['吨', 't'],
  ['毫秒', 'ms'],
  ['kg/m³', 'kg/m^3', 'kg/m3', '千克/立方米', '千克每立方米'],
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
  ['毫安', 'mA'],
  ['百帕', 'hPa'],
  ['韦伯', 'Wb'],
  ['电子伏特', 'eV'],
  ['牛每库仑', '牛/库仑', 'N/C'],
  ['瓦时', 'Wh', 'W·h'],
  ['伏', '伏特', 'V'],
  ['瓦', '瓦特', 'W'],
  ['欧', '欧姆', 'Ω'],
  ['千瓦时', 'kWh', 'kW·h'],
  ['赫兹', 'Hz'],
  ['兆赫', '兆赫兹', 'MHz'],
  ['微秒', 'μs', 'µs', 'us'],
  ['开尔文', 'K'],
  ['纳焦', '纳焦耳', 'nJ'],
  ['摩尔', 'mol'],
  ['mol/L', '摩尔/升'],
  ['mol/(L·s)', 'mol/(L*s)', 'mol/L/s', '摩尔/(升·秒)'],
  ['字节', 'B'],
  ['比特', 'bit', 'b'],
  ['兆字节', 'MB'],
  ['兆比特', 'Mb'],
  ['兆比特每秒', '兆比特/秒', 'Mb/s', 'Mbps'],
  ['兆字节每秒', '兆字节/秒', 'MB/s', 'MBps'],
]
const lookup = new Map(families.flatMap((list) => list.map((unit) => [unit, list])))

// For authoring checks only. Keep the runtime grader strict about units.
// A new question should not keep the old number just by switching from a
// symbol to a word, from a decimal to a fraction or from a ratio to percent.
export function reviewQuantity(text) {
  const s = text.normalize('NFKC').trim().replace(/[−–﹣]/g, '-')
  const m = s.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*\/\s*(\d+))?\s*(.*)$/)
  if (!m) return null
  const [, numerator, denominator, unit] = m
  if (unit && unit !== '%' && !lookup.has(unit)) return null
  const value = Number(numerator) / Number(denominator ?? 1) / (unit === '%' ? 100 : 1)
  return Number.isFinite(value) ? String(value) : null
}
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
