// Local raster measurements. No source pixels or metadata go into a town command.
const CreekPhoto = (() => {
  function project(p) {
    const [[a, b], [c, d], [e, f], [g, h]] = p
    const x = c - e,
      y = d - f,
      u = g - e,
      v = h - f,
      m = a - c + e - g,
      n = b - d + f - h
    const det = x * v - y * u
    if (
      Math.abs(det) < 1e-6 ||
      p.some(([i, j], k) => {
        const [r, s] = p[(k + 1) % 4],
          [t, w] = p[(k + 2) % 4]
        return (r - i) * (w - s) - (s - j) * (t - r) < 0.001
      })
    )
      throw Error('请按左上、右上、右下、左下调整四角，连线不能交叉。')
    const l = (m * v - n * u) / det,
      r = (x * n - y * m) / det
    return (i, j) => {
      const z = 1 + l * i + r * j
      return [
        (a + (c - a + c * l) * i + (g - a + g * r) * j) / z,
        (b + (d - b + d * l) * i + (h - b + h * r) * j) / z,
      ]
    }
  }
  function components(mask, w, h) {
    const queue = new Int32Array(mask.length),
      out = []
    for (let k = 0; k < mask.length; k++) {
      if (!mask[k]) continue
      let n = 1,
        left = w,
        top = h,
        right = 0,
        bottom = 0
      mask[k] = 0
      queue[0] = k
      for (let j = 0; j < n; j++) {
        const i = queue[j],
          x = i % w,
          y = Math.floor(i / w)
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
        for (const a of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (mask[a]) {
            queue[n++] = a
            mask[a] = 0
          }
        }
      }
      if (n >= 3) out.push({ left, top, right, bottom, n })
    }
    return out
  }
  function raster(image) {
    const { data, width: w, height: h } = image
    if (w < 60 || h < 60) throw Error('照片太小，请靠近一些再拍。')
    const mask = new Uint8Array(w * h),
      dark = new Uint8Array(w * h)
    const pixel = (x, y) =>
      4 *
      (Math.max(0, Math.min(h - 1, Math.floor(y * h))) * w + Math.max(0, Math.min(w - 1, Math.floor(x * w))))
    const edges = [[], [], []]
    for (let i = 0; i < 60; i++)
      for (const [x, y] of [
        [0.02, i / 60],
        [0.98, i / 60],
        [i / 60, 0.02],
        [i / 60, 0.98],
      ]) {
        const j = pixel(x, y)
        for (let k = 0; k < 3; k++) edges[k].push(data[j + k])
      }
    const bg = edges.map((a) => a.sort((a, b) => a - b)[120])
    for (let i = 0; i < mask.length; i++) {
      const r = data[4 * i],
        g = data[4 * i + 1],
        b = data[4 * i + 2]
      const dr = r - bg[0],
        dg = g - bg[1],
        db = b - bg[2]
      mask[i] = Math.max(dr, dg, db) - Math.min(dr, dg, db) > 44 || Math.abs(dr + dg + db) > 202
      dark[i] = Math.max(r, g, b) < 105
    }
    return { w, h, mask, dark, pixel, data }
  }
  const rect = (x, y, u, v) => [
    [x, y],
    [u, y],
    [u, v],
    [x, v],
  ]
  function locate(im, sheet) {
    const { w, h } = im
    if (sheet) {
      const marks = components(im.dark.slice(), w, h)
        .filter((t) => {
          const x = t.right - t.left + 1,
            y = t.bottom - t.top + 1
          return (
            x / y > 0.55 && x / y < 1.8 && t.n > x * y * 0.69 && t.n > w * h * 0.00013 && t.n < w * h * 0.009
          )
        })
        .map((t) => [(t.left + t.right + 1) / 2 / w, (t.top + t.bottom + 1) / 2 / h, t.n])
      let best = 0,
        corners
      for (const a of marks.slice(0, 250)) {
        const group = marks.filter((t) => t[2] / a[2] > 0.45 && t[2] / a[2] < 2.2)
        if (group.length < 4) continue
        const p = rect(0, 0, 1, 1).map(([x, y]) =>
          group
            .reduce((v, t) => (Math.hypot(x - t[0], y - t[1]) < Math.hypot(x - v[0], y - v[1]) ? t : v))
            .slice(0, 2),
        )
        try {
          const map = project(p),
            score =
              Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % 4][1] - y * p[(i + 1) % 4][0], 0)) / 2
          if (score > Math.max(0.08, best)) {
            best = score
            corners = rect(0.05, 0.05, 0.95, 0.95).map(([x, y]) => map(x, y))
          }
        } catch {}
      }
      if (corners) return { corners, auto: true }
      const size = 0.85 * Math.min(w, h)
      return {
        corners: rect(0.5 - size / w / 2, 0.5 - size / h / 2, 0.5 + size / w / 2, 0.5 + size / h / 2),
        auto: false,
      }
    }
    const blobs = components(im.mask.slice(), w, h).filter((t) => t.n > w * h * 0.002)
    if (!blobs.length) return { corners: rect(0.05, 0.05, 0.95, 0.95), auto: false }
    let l = w,
      t = h,
      r = 0,
      b = 0
    for (const v of blobs) {
      l = Math.min(l, v.left)
      r = Math.max(r, v.right + 1)
      t = Math.min(t, v.top)
      b = Math.max(b, v.bottom + 1)
    }
    return { corners: rect(l / w, t / h, r / w, b / h), auto: true }
  }
  function hue(r, g, b) {
    const max = Math.max(r, g, b),
      d = max - Math.min(r, g, b)
    if (d < 32) return 0
    const h = ((max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360
    return h < 16 || h >= 327 ? 1 : h < 43 ? 2 : h < 77 ? 3 : h < 175 ? 4 : h < 258 ? 5 : 6
  }
  function paper(im, p) {
    const map = project(p),
      heights = [],
      check = []
    for (let i = 0; i < 81; i++) {
      const d = 28,
        inks = new Uint8Array(d * d),
        votes = Array(7).fill(0)
      let gray = 0
      for (let j = 0; j < d * d; j++) {
        const a = 0.1 + (0.8 * ((j % d) + 0.5)) / d,
          b = 0.1 + (0.8 * (Math.floor(j / d) + 0.5)) / d
        const k = im.pixel(...map(((i % 9) + a) / 9, (Math.floor(i / 9) + b) / 9))
        const r = im.data[k],
          g = im.data[k + 1],
          blue = im.data[k + 2],
          color = hue(r, g, blue)
        if (color) votes[color]++
        else if (r + g + blue < 425) {
          inks[j] = 1
          gray++
        }
      }
      const count = Math.max(...votes),
        dots = components(inks, d, d).filter((t) => t.n >= 8)
      if (count > 115) {
        heights.push(votes.indexOf(count))
        if (count < 260 || votes.reduce((a, b) => a + b, 0) > 1.25 * count) check.push(i)
      } else {
        heights.push(Math.min(6, dots.length))
        if ((gray && !dots.length) || dots.length > 6 || count > 40 || dots.some((t) => t.n < 14))
          check.push(i)
      }
    }
    return { heights, check }
  }
  function sample(im, p) {
    const map = project(p),
      n = 108,
      mask = new Uint8Array(n * n)
    for (let j = 0; j < n * n; j++)
      mask[j] = im.mask[im.pixel(...map(((j % n) + 0.5) / n, (Math.floor(j / n) + 0.5) / n)) / 4]
    const length = (a, b) => Math.hypot((p[a][0] - p[b][0]) * im.w, (p[a][1] - p[b][1]) * im.h)
    const ratio = (length(0, 1) + length(3, 2)) / (length(0, 3) + length(1, 2))
    function cells(w, h) {
      const bins = Array(w * h).fill(0),
        counts = bins.slice()
      for (let j = 0; j < mask.length; j++) {
        const i = Math.floor((((j % n) + 0.5) * w) / n) + Math.floor(((Math.floor(j / n) + 0.5) * h) / n) * w
        bins[i] += mask[j]
        counts[i]++
      }
      return bins.map((v, i) => v / counts[i])
    }
    let score = Infinity,
      size
    for (let w = 1; w <= 9; w++)
      for (let h = 1; h <= 6; h++) {
        const values = cells(w, h)
        const loss =
          values.reduce((s, v) => s + Math.min(v, 1 - v), 0) / (w * h) +
          0.19 * Math.abs(Math.log(w / h / ratio)) +
          0.003 * (w + h)
        if (loss < score) {
          score = loss
          size = [w, h]
        }
      }
    return { cells, size, ratio }
  }
  function elevation(front, w, h, top, depth = 1) {
    const rows = front.cells(w, h),
      mask = top?.cells(w, depth)
    const heights = Array(81).fill(0),
      check = [],
      missing = []
    for (let x = 0; x < w; x++) {
      const first = Array.from({ length: h }, (_, y) => rows[y * w + x]).findIndex((v) => v >= 0.38)
      if (first < 0) {
        if (mask?.some((v, i) => i % w === x && v >= 0.38)) missing.push(x)
        continue
      }
      let gap = false,
        found = false
      for (let y = first; y < h; y++) if (rows[y * w + x] < 0.68) gap = true
      for (let y = 0; y < depth; y++) {
        const v = mask ? mask[y * w + x] : 1
        const i = (Math.floor((9 - depth) / 2) + y) * 9 + Math.floor((9 - w) / 2) + x
        if (v < 0.38) continue
        found = true
        heights[i] = h - first
        if (gap || v < 0.7 || depth > 1) check.push(i)
      }
      if (!found) missing.push(x)
    }
    return { heights, check, missing }
  }
  return { raster, locate, project, paper, sample, elevation }
})()
if (typeof module !== 'undefined') module.exports = CreekPhoto
