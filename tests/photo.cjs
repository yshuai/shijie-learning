const assert = require('node:assert/strict')
const P = require('../src/photo')
const T = require('../miniprogram/town')
const { stateMachine } = require('../family/server.cjs')
function pixels(w, h, fn) {
  const arr = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w)
    const color = fn(x, y) || [249, 247, 242]
    for (let k = 0; k < 3; k++) arr[4 * i + k] = color[k] + Math.sin(x * y) * 4 - (10 * x) / w
    arr[4 * i + 3] = 255
  }
  return P.raster({ data: arr, width: w, height: h })
}
const board = Array(81).fill(0)
for (let i = 0; i < 6; i++) board[i + 9] = board[i + 36] = i + 1
const sheet = pixels(600, 600, (x, y) => {
  if (Math.abs(Math.abs(x - 300) - 250) < 10 && Math.abs(Math.abs(y - 300) - 250) < 10) return [30, 30, 30]
  const i = Math.floor((x - 75) / 50),
    j = Math.floor((y - 75) / 50)
  if (i < 0 || i > 5) return
  if (j === 4 && (x - 75) % 50 > 6 && (x - 75) % 50 < 44 && (y - 75) % 50 > 6 && (y - 75) % 50 < 44)
    return [
      [221, 32, 49],
      [230, 150, 32],
      [238, 203, 54],
      [44, 190, 92],
      [62, 132, 242],
      [166, 83, 214],
    ][i]
  if (j === 1)
    for (let k = 0; k <= i; k++) {
      if (Math.hypot(((x - 75) % 50) - 12 - (k % 3) * 13, y - 141 - 17 * Math.floor(k / 3)) < 4)
        return [26, 25, 19]
    }
})
const corners = P.locate(sheet, true)
assert(corners.auto)
assert.deepEqual(P.paper(sheet, corners.corners).heights, board)
assert.throws(() =>
  P.project([
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 0],
  ]),
)
const physical = pixels(500, 320, (x, y) =>
  x >= 100 && x < 400 && y < 260 && y >= 260 - 60 * [1, 2, 4, 2, 1][Math.floor((x - 100) / 60)]
    ? [33, 145, 186]
    : null,
)
const front = P.sample(physical, P.locate(physical, false).corners)
assert.deepEqual(front.size, [5, 4])
const one = P.elevation(front, 5, 4)
assert.deepEqual(one.heights.slice(38, 43), [1, 2, 4, 2, 1])
const above = pixels(500, 320, (x, y) =>
  x >= 100 && x < 400 && y < 220 && y >= 100 && (y >= 160 || (x >= 220 && x < 280)) ? [236, 150, 42] : null,
)
const top = P.sample(above, P.locate(above, false).corners)
const two = P.elevation(front, 5, 4, top, 2)
assert.equal(
  two.heights.reduce((a, b) => a + b),
  14,
)
assert.equal(two.check.length, 6)
const blank = pixels(100, 100, () => null)
assert(!P.locate(blank, true).auto)
assert(!P.paper(blank, P.locate(blank, true).corners).heights.some(Boolean))
const d = T.blank()
const q = { op: 'construct', kind: 'scan', cell: 81, value: board, split: 0 }
for (const value of [[], Array(81).fill(0), Array(81).fill(7), [...board, 1], Array(81).fill(1.5)])
  assert(!T.construct(d, { ...q, value }, 0))
assert(!T.construct(d, { ...q, cell: 82 }, 0))
assert(T.construct(d, q, 0))
const g = T.geometry(d, 1)
assert.equal(g.volume, 0)
assert.deepEqual(g.todo, [21, 21, 0])
assert(!T.construct(d, q, 1))
for (let i = 0; i < 81; i++)
  for (let z = 0; z < board[i]; z++)
    assert(T.construct(d, { kind: 'add', cell: i + 81, value: 0, was: z + 1 }, g.cols[i][3]))
assert(T.geometry(d, 1).complete)
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-'))
try {
  const run = stateMachine(path.join(tmp, 'demo.json'))
  const first = run(q, 0)
  assert.equal(first.rev, 1)
  const other = run({ ...q, value: two.heights }, 1)
  assert(other.conflict)
  assert.equal(other.rev, first.rev)
  assert.deepEqual(first.town, other.town)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
console.log('图纸六色、点数、正面与俯视合成、空白图、分工、还原、并发保护通过')
