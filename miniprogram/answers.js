// Keep in sync with mobile/lib/academy.dart. The curriculum validator also
// uses this exact normalization when comparing accepted answers within a tier.
function normalizeAnswer(value, words = false) {
  const compact = String(value)
    .trim()
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .replace(/[‘’]/g, "'")
    .replace(/[−–﹣]/g, '-')
    .replace(/(\d)\s+(?=\d)/g, '$1·')
    .replace(/\s+/g, words ? ' ' : '')
  // Never conflate bit and byte symbols, including rates and binary prefixes.
  const text = !words && /^[+-]?[\d.]+(?:[kKMGT]i?)?[bB](?:\/s|ps)?$/i.test(compact)
    ? compact
    : compact.toLowerCase()
  return text
    .replace(/^([+-]?)\./, '$10.')
    .replace(/^\+(\d)/, '$1')
    .replace(/^(-?\d+)\.0+(?=$|[^\d.])/, '$1')
    .replace(/^(-?\d+\.\d*?[1-9])0+(?=$|[^\d.])/, '$1')
}
if (typeof module !== 'undefined') module.exports = normalizeAnswer
