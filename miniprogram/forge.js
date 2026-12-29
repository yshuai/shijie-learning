// Local, closed-world question compiler. No eval, network or model output.
// A rule has a forward arithmetic proof and a separately written inverse
// relation. Its source is topic:tier+representative form, never a keyword.
const Forge = (() => {
  const rules = Object.create(null)
  function rule(id, name, source, pick, ask, hint, expr, check) {
    if (rules[id]) throw Error(id)
    rules[id] = { id, name, source, pick, ask: ask.split('|'), hint, expr, check }
  }
  // U and V are independently selected integer dimensions; derived data
  // must be calculated before rendering (no hidden unknown in the question).
  const two =
    (m, n, lo = 2, start = 2) =>
    (r) => [r(lo, m), r(start, n)]
  const packs = (m, n) => (r) => {
    const a = r(3, m),
      b = r(3, n)
    return [a * b, a]
  }
  const sum = (m, n) => (r) => {
    const a = r(4, m),
      b = r(2, n)
    return [a + b, b]
  }
  const mult = (x, [a, b]) => x % a === 0 && x / a === b
  const div = (x, [a, b]) => x * b === a
  const add = (x, [a, b]) => x - b === a
  const diff = (x, [a, b]) => x + b === a
  const perim = (x, [a, b]) => x / 2 - a === b
  const missing = (x, [a, b, c]) => a * x + b === c
  const equation = (r) => {
    const a = r(2, 12),
      b = r(2, 75)
    return [a, b, a * r(3, 55) + b]
  }
  // Elementary blueprints
  rule(
    'tiles',
    '铺满地板',
    '',
    two(24, 18),
    '工坊有 A 排地砖，每排 B 块。一共需要多少块？|长方形菜地长 A 格、宽 B 格，每格种一株苗。能种几株？',
    '长方形每排一样多，用排数乘每排的数量。',
    'A×B',
    mult,
  )
  rule(
    'fence',
    '围一圈',
    '',
    two(52, 35),
    '长方形花园长 A 米、宽 B 米。沿四边围一圈要几米栅栏？|长方形屋顶长 A 米、宽 B 米，沿四周挂一圈灯带，需要几米？',
    '一圈包括两条长和两条宽，先算一长一宽。',
    '(A+B)×2',
    perim,
  )
  rule(
    'boxes',
    '整箱运送',
    '',
    packs(32, 60),
    '把 A 块砖平均分给 B 辆车。每车装几块？|有 A 颗种子，每袋装 B 颗，正好装满几袋？',
    '总数除以一份的大小或份数。',
    'A÷B',
    div,
  )
  rule(
    'left',
    '余下的材料',
    '',
    (r) => {
      const b = r(4, 19),
        c = r(3, 12)
      return [b * c + r(3, 97), b, c]
    },
    '仓库有 A 块木板，造 B 艘小船，每艘用 C 块。还剩几块？|工地运来 A 块石砖，修 B 级台阶，每级用 C 块。剩多少块？',
    '先算用掉的总数，再从库存中扣除。',
    'A−B×C',
    (x, [a, b, c]) => a - x === c * b,
  )
  rule(
    'mean',
    '平均分配',
    '',
    (r) => {
      const a = r(12, 85),
        b = r(1, 9),
        c = r(1, 8)
      return [a - b, a + c, a + b - c]
    },
    '三天分别收集 A、B、C 块矿石，平均每天几块？|三支队伍分别带来 A、B、C 根木条。重新平分，每队几根？',
    '合计三份，然后平均分成三份。',
    '(A+B+C)÷3',
    (x, [a, b, c]) => 3 * x - a - b === c,
  )
  rule(
    'edge',
    '反推边长',
    '',
    (r) => {
      const a = r(4, 43)
      return [2 * (a + r(3, 38)), a]
    },
    '长方形围栏一圈共 A 米，其中一边 B 米，和它相邻的一边长几米？',
    '半圈是一条长加一条宽，再减掉已知边。',
    'A÷2−B',
    (x, [a, b]) => x + x + b + b === a,
  )
  rule(
    'bundle',
    '凑整计算',
    '',
    (r) => {
      const a = r(2, 9) * 10,
        b = r(2, 9)
      return [a + b, r(3, 16), 100 - a - b]
    },
    '红砖每箱 A 块，蓝砖每箱 C 块，两种砖各买 B 箱。一共有几块？',
    '一红一蓝合为一组，再乘组数。',
    '(A+C)×B',
    (x, [a, b, c]) => x - a * b === c * b,
  )
  rule(
    'stair',
    '阶梯搭建',
    '',
    two(48, 12),
    '三层台阶最上层 A 块，往下每层多 B 块。三层共几块？',
    '把最下层多出的部分移给上层，三层都和中层一样多。',
    '(A+B)×3',
    (x, [a, b]) => x === a + (a + b) + (a + 2 * b),
  )
  rule(
    'crate',
    '拼成立体',
    '',
    (r) => [r(3, 15), r(2, 12), r(2, 9)],
    '用小方块搭实心长方体，每排 A 块，每层 B 排，叠 C 层。共几块？|每座塔有 A 层，每层 B 块砖，建 C 座这样的塔。需要几块砖？',
    '先算前两个数量的积，再乘第三个数量。',
    'A×B×C',
    (x, [a, b, c]) => x / a / b === c,
  )
  rule(
    'share',
    '分数配料',
    '',
    (r) => {
      const b = r(3, 12)
      return [r(3, 28) * b, b, r(1, b - 1)]
    },
    '共有 A 块砖，其中 C/B 是蓝砖。蓝砖有几块？|把 A 颗种子平均分成 B 份，种下 C 份。种下多少颗？',
    '总数除以总份数，再乘所取的份数。',
    'A÷B×C',
    (x, [a, b, c]) => x * b === a * c,
  )
  rule(
    'price',
    '折扣商店',
    '',
    (r) => [r(3, 80) * 10, r(4, 9)],
    '一套模型原价 A 元，打 B 折，实际要付几元？',
    '几折就付原价的十分之几。',
    'A×B÷10',
    (x, [a, b]) => 10 * x === b * a,
  )
  rule(
    'water',
    '混合比例',
    '',
    (r) => {
      const a = r(1, 8),
        b = r(2, 9)
      return [a, b, (a + b) * r(3, 30)]
    },
    '按蓝漆和白漆体积比 A∶B 调配 C 毫升涂料，假设体积相加。需要蓝漆几毫升？',
    '总量除以总份数，再取蓝漆的份数。',
    'C÷(A+B)×A',
    (x, [a, b, c]) => x * b === (c - x) * a,
  )
  // Anchor forms mapped by the course, including distinct operations in one tier.
  rule(
    'abs',
    '到原点的距离',
    'absolute:11',
    (r) => [r(2, 499)],
    '矿车停在数轴的 −A 处，到原点相距几个单位？|数轴上，−A 的绝对值是多少？',
    '距离非负，从负坐标向右走到零。',
    '0−(−A)',
    (x, [a]) => x >= 0 && x * x === a * a,
  )
  rule(
    'opposite',
    '相反数',
    'absolute:13',
    (r) => [r(2, 365)],
    '一个数的相反数是 A，原数是多少？|数轴上，坐标为 A 的点关于原点对称后的坐标是多少？',
    '相反数相加为零。',
    '0−A',
    (x, [a]) => x + a === 0,
  )
  rule(
    'depth',
    '跨过零点',
    'absolute:21',
    two(140, 95),
    '潜艇在海面下 A 米，气球在它正上方、海面上 B 米。两者相距几米？|洞底海拔 −A 米，塔顶海拔 B 米，高度相差几米？',
    '零点两侧的距离相加。',
    'A+B',
    add,
  )
  rule(
    'rise',
    '带符号的变化量',
    'absolute:22',
    two(62, 42),
    '气温从 −A ℃ 升到 B ℃，共升高多少摄氏度？|升降机从高度 −A 米升到 B 米，向上走了多少米？',
    '终值减初值，减去负数要变成加法。',
    'B−(−A)',
    add,
  )
  rule(
    'travel',
    '数轴反推',
    'absolute:31',
    two(67, 13),
    '矿车从 −A 出发，向右走了出发点到原点距离的 B 倍，终点坐标是多少？',
    '从负坐标出发，向右的位移取正。',
    '−A+A×B',
    (x, [a, b]) => x / a + 1 === b,
  )
  rule(
    'abseq',
    '绝对值方程',
    'absolute:32',
    (r) => {
      const a = r(2, 15)
      return [a, (a + 1) * r(3, 84)]
    },
    '若 x < 0，且 x 的绝对值为 Ax + B，求 x。',
    '负数的绝对值是其相反数，移项得到负的系数。',
    '−B÷(A+1)',
    (x, [a, b]) => x < 0 && Math.abs(x) === a * x + b,
  )
  rule(
    'subtract',
    '减负数',
    'operations:11',
    two(98, 94),
    '计算 A − (−B)。|基准高度为 −B 米，平台高度 A 米。平台比基准高几米？',
    '减去负数等于加上它的相反数。',
    'A+B',
    add,
  )
  rule(
    'move',
    '负数平移',
    'operations:13',
    sum(95, 55),
    '从 −A 出发向右移动 B 格，终点坐标是多少？',
    '向右移动加正数，移动后还在原点左边。',
    '−A+B',
    (x, [a, b]) => x < 0 && x + a === b,
  )
  rule(
    'cold',
    '负温差',
    'operations:21',
    sum(42, 33),
    '冷库温度从 −A ℃ 升到 −B ℃，上升多少摄氏度？',
    '终值和初值都为负，终值减初值。',
    '−B−(−A)',
    diff,
  )
  rule(
    'cross',
    '负数相减',
    'operations:23',
    sum(83, 26),
    '计算 −B − (−A)。',
    '减去负数后向右越过零点。',
    '−B+A',
    diff,
  )
  rule(
    'reverse',
    '倒推起点',
    'operations:31',
    two(80, 90),
    '已知 x − (−A) = B，求 x。',
    '先改写成加法，再从结果中减去加数。',
    'B−A',
    (x, [a, b]) => x - -a === b,
  )
  rule(
    'baseline',
    '相对标准',
    'operations:32',
    two(70, 84),
    '两根梁分别比标准长 A 厘米、短 B 厘米，较长的梁比另一根长几厘米？',
    '把标准长度记作零，正偏差减负偏差。',
    'A−(−B)',
    add,
  )
  rule(
    'even',
    '负数的偶次幂',
    'number:11',
    two(23, 60),
    '计算 (−A)² − B。',
    '负数自乘得到正数，再扣除常数。',
    '(−A)×(−A)−B',
    (x, [a, b]) => x + b === a ** 2,
  )
  rule(
    'odd',
    '负数的奇次幂',
    'number:12',
    two(12, 88),
    '计算 (−A)³ + B。',
    '三个负数相乘仍为负数，再加常数。',
    '−A×A×A+B',
    (x, [a, b]) => b - x === a ** 3,
  )
  rule(
    'eval',
    '代入求值',
    'expression:12 slope:11',
    (r) => [r(2, 14), r(1, 39), r(3, 28)],
    '当 x = C 时，y = Ax + B，求 y。',
    '用已知数替换 x，先乘后加。',
    'A×C+B',
    (x, [a, b, c]) => (x - b) / c === a,
  )
  rule(
    'fee',
    '固定费用',
    'expression:22',
    (r) => [r(3, 22), r(3, 23), r(1, 8)],
    '购买 A 捆木材，每捆 B 元，整单减 C 元。应付多少元？',
    '先算总价，整单的优惠只扣一次。',
    'A×B−C',
    (x, [a, b, c]) => (x + c) / a === b,
  )
  rule(
    'batch',
    '批量补给',
    'expression:21',
    (r) => [r(2, 23), r(3, 36), r(2, 43)],
    '每车 A 箱，来了 B 车，原来还有 C 箱。现在共有几箱？',
    '每车数量乘车数，再加原有数量。',
    'A×B+C',
    (x, [a, b, c]) => (x - c) / b === a,
  )
  rule(
    'linear',
    '解一元方程',
    'linear:11',
    equation,
    '解方程 Ax + B = C，求 x。|每个箱子装 x 块，A 箱加散放的 B 块共 C 块。每箱几块？',
    '先去掉固定量，再除以未知数的系数。',
    '(C−B)÷A',
    missing,
  )
  rule(
    'negative',
    '负系数方程',
    'linear:13',
    equation,
    '解方程 −Ax + B = C，求 x。',
    '两边减去常数，再除以负系数。',
    '(C−B)÷(−A)',
    (x, [a, b, c]) => -a * x + b === c,
  )
  rule(
    'rent',
    '反推数量',
    'linear:23',
    equation,
    '租一辆车起步费 B 元，另按每小时 A 元计费，共付 C 元。租了几小时？|门票 B 元，每次体验 A 元，合计 C 元。体验了几次？',
    '从总费用扣除固定费用，再除以单价。',
    '(C−B)÷A',
    missing,
  )
  rule(
    'bracket',
    '去括号解方程',
    'linear:21',
    (r) => {
      const a = r(3, 15),
        b = r(2, 23)
      return [a, b, (a - 1) * r(2, 45) + a * b]
    },
    '解方程 A(x + B) = x + C，求 x。',
    '展开左边，移项后系数减少一。',
    '(C−A×B)÷(A−1)',
    (x, [a, b, c]) => a * (x + b) === x + c,
  )
  rule(
    'fraction',
    '方程去分母',
    'linear:31',
    (r) => {
      const a = r(2, 12),
        b = r(1, 25)
      return [a, b, b + r(2, 31)]
    },
    '解方程 x/A + B = C，求 x。',
    '两边同乘分母，每一项都要乘。',
    'C×A−B×A',
    (x, [a, b, c]) => x / a + b === c,
  )
  rule(
    'transfer',
    '倒推调拨',
    'linear:32',
    (r) => [2 * r(14, 87), r(2, 12)],
    '两箱共 A 个零件。从甲箱移 B 个到乙箱后两箱一样多。甲箱原有几个？',
    '转移后各占一半，还原甲箱要把移出的加回来。',
    'A÷2+B',
    (x, [a, b]) => x - b === a - x + b,
  )

  rule(
    'right',
    '余角',
    'angle:11',
    (r) => [r(2, 88)],
    '直角被分成两个角，其中一个为 A°，另一个是多少度？',
    '两角合起来是直角。',
    '90−A',
    (x, [a]) => x + a === 90,
  )
  rule(
    'flat',
    '补角',
    'angle:13 angle:23',
    (r) => [r(2, 178)],
    '一个角为 A°，它的补角是多少度？',
    '互补的两个角合计为平角。',
    '180−A',
    (x, [a]) => x + a === 180,
  )
  rule(
    'triangle',
    '三角形内角',
    'triangle:11',
    (r) => {
      const a = r(16, 118)
      return [a, r(15, 166 - a)]
    },
    '三角形屋架的两个内角为 A° 和 B°，第三个内角是多少度？',
    '三角形内角和是平角，依次减去已知角。',
    '180−A−B',
    (x, [a, b]) => x > 0 && a + b + x === 180,
  )
  rule(
    'outside',
    '三角形外角',
    'triangle:21',
    two(85, 90),
    '三角形的两个内角为 A° 和 B°，第三个顶点处与内角相邻的外角是多少度？',
    '外角等于与它不相邻的两个内角之和。',
    'A+B',
    (x, p) => x < 180 && add(x, p),
  )
  rule(
    'offset',
    '坐标移动',
    'coordinate:21',
    two(38, 43),
    '机器人在 (−A, 4)，向右 B 格再向上 3 格。终点的横坐标是多少？',
    '横坐标只随水平移动改变，向右增加。',
    '−A+B',
    (x, [a, b]) => x + a === b,
  )
  rule(
    'legs',
    '轮数反推',
    'system:21',
    (r) => {
      const a = r(8, 70)
      return [a, 2 * a + 2 * r(1, a - 1)]
    },
    '两轮车和四轮车共 A 辆，一共 B 个轮子。四轮车有几辆？',
    '全看作两轮车，每换一辆四轮车多两个轮子。',
    '(B−2×A)÷2',
    (x, [a, b]) => x < a && 4 * x + 2 * (a - x) === b,
  )
  rule(
    'scale',
    '等比建造',
    'ratio:11',
    two(53, 19),
    '模型墙长 A 厘米，按原长的 B 倍建造。新墙长几厘米？|图纸上一条路长 A 格，每格表示 B 米。实际长几米？',
    '用已知长度乘对应倍数。',
    'A×B',
    mult,
  )
  rule(
    'shadow',
    '影长测高',
    'ratio:21',
    (r) => {
      const a = r(1, 4),
        b = r(1, 4)
      return [a * b, a, a + r(2, 29)]
    },
    '同一时刻水平地面上，竖直杆高 A 米、影长 B 米。竖直塔的影长 C 米，塔高几米？',
    '高度和影长的比相同，先求这个比。',
    'A÷B×C',
    (x, [a, b, c]) => x * b === c * a,
  )
  rule(
    'similar',
    '面积倍数',
    'similar:11 similar:31',
    (r) => {
      const a = r(2, 23)
      return [a, a * r(2, 26)]
    },
    '相似图形的对应边长分别为 A 厘米和 B 厘米，大图面积是小图的几倍？',
    '对应边长之比的平方就是面积比。',
    '(B÷A)×(B÷A)',
    (x, [a, b]) => x * a * a === b * b,
  )
  rule(
    'square',
    '平方根',
    'root:11',
    (r) => [r(3, 99) ** 2],
    'A 的算术平方根是多少？',
    '找平方等于已知数的非负数。',
    '√(A)',
    (x, [a]) => x >= 0 && x * x === a,
  )
  rule(
    'hypot',
    '求斜边',
    'geometry:11',
    (r) => {
      const a = r(3, 18)
      return [a * a - 1, 2 * a]
    },
    '直角三角形的两条直角边长 A 和 B，斜边多长？',
    '直角边的平方相加，再取非负平方根。',
    '√(A×A+B×B)',
    (x, [a, b]) => x > 0 && x * x - a * a === b * b,
  )
  rule(
    'ladder',
    '求直角边',
    'geometry:13 geometry:21',
    (r) => {
      const a = r(3, 20)
      return [5 * a, 3 * a]
    },
    '直梯长 A 分米，斜靠在与地面垂直的墙上。梯脚离墙 B 分米，梯顶离地几分米？',
    '斜边平方减水平距离的平方，再取非负平方根。',
    '√(A×A−B×B)',
    (x, [a, b]) => x > 0 && x * x + b * b === a * a,
  )
  rule(
    'axis',
    '对称轴',
    'parabola:11',
    two(99, 88),
    '抛物线 y = (x − A)² + B 的对称轴为 x = 几？',
    '括号内为零时取得最小值。',
    'A−0',
    (x, [a, b]) => (x - a) ** 2 + b === b,
  )
  rule(
    'disc',
    '判别式',
    'discriminant:11',
    two(30, 65),
    '求方程 x² + Ax + B = 0 的判别式。',
    '一次项系数的平方减四倍的二次项系数与常数项之积。',
    'A×A−4×B',
    (x, [a, b]) => x + 4 * b === a ** 2,
  )
  rule(
    'inverse',
    '反比例系数',
    'inverse:11',
    two(42, 32),
    '反比例函数 y = k/x 经过点 (A, B)。求 k。',
    '两坐标的乘积是比例系数。',
    'A×B',
    mult,
  )
  rule(
    'intercept',
    '截距',
    'intercept:11 intercept:31',
    (r) => [r(2, 15), r(3, 28), r(3, 83)],
    '直线 y = Ax + b 经过点 (B, C)，求 b。',
    '把点的坐标代入，再移项求常数项。',
    'C−A×B',
    (x, [a, b, c]) => a * b + x === c,
  )
  rule(
    'slope',
    '两点求斜率',
    'slope:21 intercept:21 senior.math.line:11',
    (r) => {
      const a = r(1, 13),
        b = r(2, 24),
        c = r(2, 22)
      return [a, b, a + c, b + c * r(2, 39)]
    },
    '直线经过 (A, B) 和 (C, D)，斜率是多少？',
    '用相同顺序的纵坐标差除以横坐标差。',
    '(D−B)÷(C−A)',
    (x, [a, b, c, d]) => x * (c - a) + b === d,
  )
  rule(
    'volume',
    '柱体体积',
    'senior.math.volume:12',
    two(73, 23),
    '直棱柱底面积 A 平方厘米，高 B 厘米。体积为多少立方厘米？',
    '柱体体积等于底面积乘高。',
    'A×B',
    mult,
  )
  rule(
    'dot',
    '向量数量积',
    'senior.math.vector:11 senior.math.vector:21',
    (r) => [r(2, 12), r(2, 13), r(2, 17), r(2, 18)],
    '向量 (A, −B) 和 (C, D) 的数量积是多少？',
    '相应分量相乘求和，注意第二项的符号。',
    'A×C−B×D',
    (x, [a, b, c, d]) => x + b * d === a * c,
  )
  rule(
    'derivative',
    '导数与斜率',
    'senior.math.derivative:11 senior.math.derivative:21',
    (r) => [r(2, 12), r(1, 34), r(2, 26)],
    '函数 f(x) = Ax² + Bx 在 x = C 处的切线斜率是多少？',
    '二次项求导，系数翻倍且次数降一。一次项求导得系数，再代入横坐标。',
    '2×A×C+B',
    (x, [a, b, c]) => 2 * x === a * ((c + 1) ** 2 - (c - 1) ** 2) + 2 * b,
  )
  rule(
    'series',
    '等差数列',
    'senior.math.series:11',
    (r) => [r(2, 32), r(2, 16), r(4, 23)],
    '等差数列首项是 A，公差为 B，第 C 项是多少？',
    '从第一项开始，增加公差的次数比项号少一。',
    'A+B×(C−1)',
    (x, [a, b, c]) =>
      x ===
      Array(c - 1)
        .fill(b)
        .reduce((t, k) => t + k, a),
  )
  rule(
    'seconds',
    '时间换算',
    'junior.physics.units:11',
    two(42, 59),
    '轨道车运行 A 分 B 秒，共多少秒？',
    '把分钟换成秒，再加零头。',
    '60×A+B',
    (x, [a, b]) => Math.floor(x / 60) === a && x % 60 === b,
  )
  rule(
    'speed',
    '平均速度',
    'junior.physics.speed:11',
    packs(83, 36),
    '矿车同向直行 A 米，用时 B 秒，平均速度为多少米每秒？',
    '总路程除以总时间。',
    'A÷B',
    div,
  )
  rule(
    'stop',
    '含停留的均速',
    'junior.physics.speed:22',
    (r) => {
      const a = r(12, 80),
        b = r(2, 12)
      return [(a + b) * r(2, 33), a, b]
    },
    '小车同向行驶 A 米，行驶用时 B 秒，另停车 C 秒。含停车的全程平均速度为多少米每秒？',
    '停车也计入总时间。',
    'A÷(B+C)',
    (x, [a, b, c]) => x * b + x * c === a,
  )
  rule(
    'density',
    '密度',
    'junior.physics.density:11',
    packs(85, 10),
    '矿石质量 A 克，体积 B 立方厘米。密度是多少克每立方厘米？',
    '单位已经统一，质量除以体积。',
    'A÷B',
    div,
  )
  rule(
    'pressure',
    '压强与压力',
    'junior.physics.pressure:11',
    two(380, 24),
    '平台受力面积 A 平方米，均匀压强为 B 帕。压力是多少牛？',
    '压力等于压强乘受力面积。',
    'B×A',
    mult,
  )
  rule(
    'lift',
    '竖直做功',
    'junior.physics.work:11',
    two(330, 35),
    '用 A 牛的竖直向上恒力将箱子提升 B 米，该力做功多少焦？',
    '力与位移同向，力乘位移。',
    'A×B',
    mult,
  )
  rule(
    'haul',
    '水平做功',
    'junior.physics.work:12',
    two(220, 35),
    '用 A 牛的水平恒力沿力方向拉车行进 B 米，该力做功多少焦？',
    '恒力乘沿力方向的位移。',
    'A×B',
    mult,
  )
  rule(
    'watt',
    '平均功率',
    'junior.physics.work:23',
    packs(38, 420),
    '机器在 B 秒内做功 A 焦。平均功率多少瓦？',
    '总功除以时间。',
    'A÷B',
    div,
  )
  rule(
    'lever',
    '杠杆平衡',
    'junior.physics.lever:11',
    (r) => {
      const c = r(2, 17)
      return [c * r(2, 15), r(3, 26), c]
    },
    '轻杠杆平衡，阻力 A 牛，阻力臂 B 厘米，动力臂 C 厘米。动力几牛？',
    '两侧力矩相等，力臂的长度单位一致即可。',
    'A×B÷C',
    (x, [a, b, c]) => x * c === a * b,
  )
  rule(
    'efficiency',
    '能量效率',
    'junior.physics.efficiency:11',
    (r) => {
      const a = r(1, 16)
      return [100 * a, r(11, 96) * a]
    },
    '输入能量 A 焦，得到有用能量 B 焦。效率为百分之几？',
    '有用能量除以输入能量，再换成百分数。',
    'B×100÷A',
    (x, [a, b]) => x < 100 && x * a === 100 * b,
  )
  rule(
    'amps',
    '欧姆定律求电流',
    'junior.physics.circuit:11',
    packs(35, 28),
    '电阻两端电压为 A 伏，电阻值为 B 欧。通过的电流是多少安？',
    '电压除以电阻。',
    'A÷B',
    div,
  )
  rule(
    'ohms',
    '反求电阻',
    'junior.physics.circuit:13',
    packs(16, 67),
    '电阻两端电压为 A 伏，通过电流 B 安。电阻为多少欧？',
    '电压除以电流。',
    'A÷B',
    div,
  )
  rule(
    'power',
    '电功率',
    'junior.physics.electricity:11',
    two(230, 19),
    '直流电路中用电器电压 A 伏、电流 B 安，功率几瓦？',
    '电压乘电流。',
    'A×B',
    mult,
  )
  rule(
    'kwh',
    '电能',
    'junior.physics.electricity:21',
    two(80, 24),
    '设备以 A 千瓦的功率运行 B 小时，耗电多少千瓦时？',
    '功率用千瓦，时间用小时，两者相乘。',
    'A×B',
    mult,
  )
  rule(
    'accel',
    '平均加速度',
    'senior.physics.acceleration:11 senior.physics.acceleration:32',
    (r) => {
      const a = r(2, 15),
        b = r(2, 11)
      return [a, a + b * r(1, 28), b]
    },
    '在直线上速度由正向 A 米每秒增至正向 B 米每秒，用时 C 秒。平均加速度为多少米每二次方秒？',
    '末速度减初速度，再除以时间。',
    '(B−A)÷C',
    (x, [a, b, c]) => x * c + a === b,
  )
  rule(
    'kinetic',
    '动能',
    'senior.physics.energy:11',
    (r) => [2 * r(1, 21), r(2, 26)],
    '质量为 A 千克的物体速率为 B 米每秒，动能为多少焦？',
    '质量乘速率的平方，再取一半。',
    'A×B×B÷2',
    (x, [a, b]) => (2 * x) / a === b ** 2,
  )
  rule(
    'mass',
    '质量守恒',
    'junior.chemistry.mass:11 junior.chemistry.mass:21',
    (r) => {
      const a = r(20, 99),
        b = r(18, 65)
      return [a, b, r(2, a + b - 1)]
    },
    '两种反应物 A 克和 B 克恰好完全反应，只得到两种产物。一种为 C 克，另一种几克？',
    '反应前后总质量相同，扣掉已经知道的产物质量。',
    'A+B−C',
    (x, [a, b, c]) => x > 0 && x + c === b + a,
  )
  rule(
    'mole',
    '物质的量',
    'senior.chemistry.mole:11',
    packs(98, 42),
    '样品质量 A 克，摩尔质量为 B 克每摩尔，物质的量为几摩尔？',
    '质量除以摩尔质量。',
    'A÷B',
    div,
  )
  rule(
    'bytes',
    '字节与比特',
    'junior.computing.transfer:11',
    (r) => [r(2, 990)],
    'A 字节等于多少比特？',
    '每个字节有八个比特。',
    'A×8',
    (x, [a]) => x / 8 === a,
  )
  rule(
    'sample',
    '传感器采样',
    'junior.computing.sample:11',
    two(180, 68),
    '传感器每秒记录 A 次，持续 B 秒，不额外采起点，共记录几次？',
    '采样频率乘以持续时间。',
    'A×B',
    mult,
  )
  rule(
    'file',
    '数据存储',
    'junior.computing.sample:21',
    (r) => [r(2, 65), r(2, 25), r(2, 18)],
    '每秒采集 A 条记录，持续 B 秒，每条 C 字节。不计其他开销，需要多少字节？',
    '先求条数，再乘每条的大小。',
    'A×B×C',
    (x, [a, b, c]) => x / b / c === a,
  )
  rule(
    'loop',
    '循环累加',
    'junior.computing.flow:11',
    (r) => [r(1, 45), r(2, 19), r(2, 16)],
    '变量初值 A，重复 B 次“加 C”。最终值是多少？',
    '每轮增量相同，初值只计一次。',
    'A+B×C',
    (x, [a, b, c]) =>
      x ===
      Array(b)
        .fill(c)
        .reduce((t, k) => t + k, a),
  )
  rule(
    'map',
    '地图比例尺',
    'junior.geography.scale:11 ratio:23',
    (r) => [r(2, 58) * 100000, r(2, 24)],
    '地图比例尺为 1∶A，两地相距 B 厘米。实际距离多少千米？',
    '先换成每厘米代表的千米数，再乘图距。',
    'A÷100000×B',
    (x, [a, b]) => x * 100000 === a * b,
  )
  rule(
    'longitude',
    '地方时差',
    'senior.geography.time:11',
    sum(96, 68),
    '两地分别位于东经 A° 和东经 B°，地方时相差几分钟？',
    '同在东经，先求经度差，每度相差四分钟。',
    '(A−B)×4',
    (x, [a, b]) => x / 4 + b === a,
  )
  rule(
    'rows',
    '真值表行数',
    'logic.connectives.table:11 logic.connectives.table:22',
    (r) => [r(2, 18)],
    'A 个彼此独立的二值命题，完整真值表有几行？',
    '每个独立命题都让已有组合数翻一倍。',
    '2^A',
    (x, [a]) =>
      x ===
      Array(a)
        .fill(2)
        .reduce((t, k) => t * k, 1),
  )

  rule(
    'tickets',
    '两种票价',
    'system:22',
    (r) => {
      const a = r(9, 65),
        b = r(4, 18),
        c = b + r(2, 12)
      return [a, b, c, a * b + r(1, a - 1) * (c - b)]
    },
    '共卖 A 张票，学生票 B 元，成人票 C 元，共收入 D 元。成人票几张？',
    '都按学生票算，超出的收入除以每张差价。',
    '(D−A×B)÷(C−B)',
    (x, [a, b, c, d]) => x > 0 && x < a && x * c + (a - x) * b === d,
  )
  rule(
    'limit',
    '预算上限',
    'inequality:23',
    (r) => {
      const a = r(2, 45),
        b = r(2, 20)
      return [a, b, a + b * r(2, 39) + r(1, b - 1)]
    },
    '先花 A 元买工具，剩余的钱买每块 B 元的板材。预算 C 元，最多买几块？',
    '总预算减固定支出，除以单价后只取整数部分。',
    '⌊(C−A)/B⌋',
    (x, [a, b, c]) => x * b + a <= c && (x + 1) * b + a > c,
  )
  rule(
    'expect',
    '估算人数',
    'sample:21',
    (r) => [r(4, 48), 50, r(2, 44) * 50],
    '随机调查 B 人，其中 A 人喜欢拼搭。按此比例估计，C 人中有多少人喜欢拼搭？',
    '样本比例乘总体数量，这只是估计值。',
    'C×A÷B',
    (x, [a, b, c]) => x * b === a * c,
  )
  rule(
    'expand',
    '平方展开',
    'expand:11',
    two(19, 21),
    '展开 (Ax + B)²，一次项的系数是多少？',
    '两个交叉项相同，系数是两数乘积的两倍。',
    '2×A×B',
    (x, [a, b]) => x === (a + b) ** 2 - a * a - b * b,
  )
  rule(
    'sumsq',
    '平方和反推',
    'expand:31',
    (r) => {
      const a = r(3, 24),
        b = r(2, 20)
      return [a + b, a * a + b * b]
    },
    '已知 x + y = A，x² + y² = B，求 xy。',
    '和的平方减去平方和，得到乘积的两倍。',
    '(A×A−B)÷2',
    (x, [a, b]) => 2 * x + b === a ** 2,
  )
  rule(
    'median',
    '偶数个数据的中位数',
    'data:13',
    (r) => {
      const a = r(2, 55),
        b = a + 2 * r(1, 22)
      return [b, a - 1, b + r(1, 12), a]
    },
    '四个数据是 A、B、C、D，中位数是多少？',
    '升序排列后，取中间两个数的平均值。',
    '(D+A)÷2',
    (x, p) => {
      const a = p.slice().sort((l, r) => l - r)
      return 2 * x === a[1] + a[2]
    },
  )
  rule(
    'meanupdate',
    '修正平均数',
    'data:21',
    (r) => {
      const a = r(3, 14),
        b = r(7, 52)
      return [a, b, a * r(1, 12)]
    },
    'A 批砖平均每批 B 块。核对后发现总数漏记 C 块，批数没错。新的平均数是多少？',
    '用原平均数还原总数，加上漏记的，再按原批数平均。',
    '(A×B+C)÷A',
    (x, [a, b, c]) => (x - b) * a === c,
  )
  rule(
    'spread',
    '方差缩放',
    'variance:33 senior.math.variance:21',
    (r) => [r(2, 38), r(2, 12), r(1, 31)],
    '一组数据的方差为 A。每个数先乘 B 再加 C，新方差是多少？',
    '平移不改变方差，缩放使方差乘以倍数的平方。',
    'A×B×B',
    (x, [a, b]) => x / a === b ** 2,
  )
  rule(
    'zero',
    '二次方程的根',
    'quadratic:11',
    (r) => {
      const a = r(2, 17)
      return [a, a * r(2, 42)]
    },
    '方程 Ax² = Bx 的非零根是多少？',
    '先移项提取公因式 x。零也是根，题目只取使另一个因式为零的解。',
    'B÷A',
    (x, [a, b]) => x !== 0 && a * x * x === b * x,
  )
  rule(
    'quarter',
    '旋转横坐标',
    'rotation:21',
    two(43, 82),
    '点 (A, B) 绕原点逆时针旋转 90°，新横坐标是多少？',
    '原纵坐标变号，作为旋转后的横坐标。',
    '0−B',
    (x, [a, b]) => x * x + a * a === a * a + b * b && x < 0,
  )
  rule(
    'clockwise',
    '旋转纵坐标',
    'rotation:23',
    two(96, 85),
    '点 (A, B) 绕原点顺时针旋转 90°，新纵坐标是多少？',
    '原横坐标变号，作为旋转后的纵坐标。',
    '0−A',
    (x, [a, b]) => x * x + b * b === a * a + b * b && x < 0,
  )
  rule(
    'length',
    '向量的模',
    'senior.math.length:11',
    (r) => {
      const a = r(1, 38)
      return [3 * a, 4 * a]
    },
    '向量 (A, −B) 的模是多少？',
    '对应坐标平方相加，取非负平方根。',
    '√(A×A+B×B)',
    (x, [a, b]) => x > 0 && x * x - b * b === a * a,
  )
  rule(
    'conjugate',
    '共轭乘积',
    'senior.math.complex:11',
    two(25, 36),
    '复数 A + Bi 与其共轭复数的乘积是多少？',
    '实部和虚部的平方相加。',
    'A×A+B×B',
    (x, [a, b]) => x - a ** 2 === b ** 2,
  )
  rule(
    'cone',
    '锥体体积',
    'senior.math.volume:11',
    (r) => [3 * r(2, 38), r(2, 35)],
    '圆锥底面积 A 平方厘米，高 B 厘米。体积是多少立方厘米？',
    '同底等高的锥体体积是柱体的三分之一。',
    'A×B÷3',
    (x, [a, b]) => (3 * x) / a === b,
  )
  rule(
    'resize',
    '立体缩放',
    'senior.math.volume:21',
    two(63, 9),
    '原模型体积 A 立方厘米，所有长度变为原来的 B 倍。新体积是多少立方厘米？',
    '三个方向同时放大，体积乘长度倍数的立方。',
    'A×B×B×B',
    (x, [a, b]) => x / a === b ** 3,
  )
  rule(
    'std',
    '标准差与方差',
    'senior.math.variance:11',
    (r) => [r(2, 95)],
    '一组数据的标准差是 A，方差是多少？',
    '方差是标准差的平方。',
    'A×A',
    (x, [a]) => Math.sqrt(x) === a,
  )
  rule(
    'spatial',
    '空间数量积',
    'senior.math.space:11',
    (r) => [r(1, 19), r(2, 37), r(2, 21)],
    '求向量 (A, 1, −2) 和 (3, B, C) 的数量积。',
    '三个方向的分量分别相乘再相加。',
    'A×3+B−2×C',
    (x, [a, b, c]) => x + 2 * c - b === 3 * a,
  )
  rule(
    'radius',
    '圆的半径',
    'senior.math.circle:11',
    (r) => [r(1, 27), r(1, 25), r(3, 62) ** 2],
    '圆 (x − A)² + (y + B)² = C 的半径是多少？',
    '右边是半径的平方，半径取正值。',
    '√(C)',
    (x, [a, b, c]) => x > 0 && (x + a - a) ** 2 + (-b + b) ** 2 === c,
  )
  rule(
    'extrema',
    '导数零点',
    'senior.math.extrema:11',
    (r) => {
      const a = r(1, 13)
      return [a, a * 2 * r(2, 45)]
    },
    '函数 f(x) = Ax² − Bx 在哪个 x 值处导数为零？',
    '二次项求导得到两倍系数乘自变量，令它等于一次项系数的绝对值。',
    'B÷(2×A)',
    (x, [a, b]) => a * (x + 1) ** 2 - b * (x + 1) === a * (x - 1) ** 2 - b * (x - 1),
  )
  rule(
    'choose',
    '无序选两人',
    'senior.math.counting:11 senior.math.binomial:11',
    (r) => [r(4, 67)],
    '从 A 个不同的因式位置中选两个，不考虑顺序，有几种选法？',
    '第一位有全部选择，第二位少一个。交换顺序算同一组，所以除以二。',
    'A×(A−1)÷2',
    (x, [a]) => x === Array.from({ length: a }, (_, i) => i).reduce((s, n) => s + n, 0),
  )
  rule(
    'order',
    '有序安排',
    'senior.math.counting:21',
    (r) => [r(4, 52)],
    '从 A 人中选不同的两人分别任队长和记录员，共几种安排？',
    '两种职务不同，先选队长，再从其余人中选记录员。',
    'A×(A−1)',
    (x, [a]) => x + a === a ** 2,
  )
  rule(
    'condition',
    '条件概率',
    'senior.math.conditional:21',
    (r) => {
      const a = r(1, 8)
      return [a * 100, a * r(2, 96)]
    },
    '在参加社团的 A 人中，B 人也参加了拼搭比赛。从社团等可能抽一人，参加过比赛的概率为百分之几？',
    '分母只数参加社团的人，分子数同时参加比赛的人。',
    'B×100÷A',
    (x, [a, b]) => x * a === b * 100 && x < 100,
  )
  rule(
    'wave',
    '波速',
    'junior.physics.wave:21 junior.physics.wave:31',
    two(51, 27),
    '一列波频率为 A 赫兹，波长 B 米。波速为多少米每秒？',
    '波速等于频率乘波长。',
    'A×B',
    mult,
  )
  rule(
    'battery',
    '闭合电路',
    'senior.physics.circuit:11',
    (r) => {
      const a = r(2, 23),
        b = r(1, 5)
      return [a, b, (a + b) * r(1, 19)]
    },
    '电源电动势为 C 伏，内阻 B 欧，接 A 欧外电阻组成闭合回路。电流多少安？',
    '内外电阻串联，总电阻相加，再用电动势除以总电阻。',
    'C÷(A+B)',
    (x, [a, b, c]) => x * a === c - x * b,
  )
  rule(
    'height',
    '相对高度',
    'junior.geography.terrain:11',
    sum(2400, 2100),
    '山峰海拔 A 米，营地海拔 B 米。山峰比营地高几米？',
    '高处海拔减低处海拔。',
    'A−B',
    diff,
  )
  rule(
    'climate',
    '气温年较差',
    'junior.geography.rainfall:11',
    two(32, 36),
    '最热月均温 A ℃，最冷月均温 −B ℃。气温年较差是多少摄氏度？',
    '最热月均温减去最冷月均温，保留负号。',
    'A−(−B)',
    add,
  )
  rule(
    'factory',
    '单位工时产量',
    'senior.history.work:21 senior.history.work:23',
    packs(87, 96),
    '某作坊产出合格零件 A 个，总工时 B 小时。平均每工时产出几件合格品？',
    '用合格产量除以总工时，才能在相同时间单位比较。',
    'A÷B',
    div,
  )
  rule(
    'protein',
    '直链连接数',
    'senior.biology.protein:11',
    (r) => [r(9, 348)],
    '一条普通直链多肽由 A 个氨基酸残基连接而成，共有几个主链肽键？',
    '直链相邻的两个残基之间有一个连接，连接数比残基数少一。',
    'A−1',
    (x, [a]) => x + 1 === a,
  )
  rule(
    'function',
    '函数返回值',
    'senior.computing.function:13',
    (r) => [r(2, 23), r(1, 36), r(2, 15)],
    '函数 f(x) 返回 A × x − B。调用 f(C)，返回值是多少？',
    '把实参替入表达式，先乘后减。',
    'A×C−B',
    (x, [a, b, c]) => x + b === a * c,
  )
  rule(
    'missing',
    '缺失与零',
    'senior.computing.mean:11 senior.computing.mean:22',
    (r) => {
      const a = r(12, 46),
        b = r(1, 20)
      return [a + b, 2 * a - b]
    },
    '记录为 A、缺失、0、B。只排除缺失项，平均值是多少？',
    '零也是一条有效观测，分母为三。',
    '(A+0+B)÷3',
    (x, [a, b]) => 3 * x - a === b,
  )

  // The answer key is curated separately from the spelling rules. Only
  // vetted verb/object combinations enter a sentence.
  const phrases = [
    'build builds built building a bridge',
    'draw draws drew drawing a map',
    'paint paints painted painting a gate',
    'carry carries carried carrying a toolbox',
    'move moves moved moving a cart',
    'repair repairs repaired repairing a bike',
    'check checks checked checking the wheels',
    'open opens opened opening the gate',
    'close closes closed closing the shop',
    'make makes made making a model',
    'wash washes washed washing the truck',
    'find finds found finding a path',
    'choose chooses chose choosing a color',
    'buy buys bought buying some bricks',
    'write writes wrote writing a plan',
    'take takes took taking a photo',
    'bring brings brought bringing some tools',
    'plant plants planted planting a tree',
    'design designs designed designing a tower',
    'pack packs packed packing a bag',
    'push pushes pushed pushing a cart',
    'fix fixes fixed fixing a clock',
    'collect collects collected collecting stones',
    'count counts counted counting the blocks',
    'read reads read reading a story',
    'send sends sent sending a message',
    'sell sells sold selling a toy',
    'clean cleans cleaned cleaning the floor',
    'hold holds held holding a flag',
    'use uses used using a ruler',
    'fly flies flew flying a kite',
    'throw throws threw throwing a ball',
  ].map((s) => s.split(' '))
  const people = ['Mia', 'Ben', 'Finn', 'Zoe', 'Nina', 'Tom', 'Lucy', 'Kai', 'Leo', 'Lily', 'Sam', 'Max']
  const pastKeys = {
    build: 'built',
    draw: 'drew',
    make: 'made',
    find: 'found',
    choose: 'chose',
    buy: 'bought',
    write: 'wrote',
    take: 'took',
    bring: 'brought',
    read: 'read',
    send: 'sent',
    sell: 'sold',
    hold: 'held',
    fly: 'flew',
    throw: 'threw',
  }
  function spell(verb, form) {
    if (form === 0) return verb
    if (form === 1)
      return /[^aeiou]y$/.test(verb) ? verb.slice(0, -1) + 'ies' : verb + (/(sh|x)$/.test(verb) ? 'es' : 's')
    if (form === 2)
      return (
        pastKeys[verb] ||
        (/[^aeiou]y$/.test(verb) ? verb.slice(0, -1) + 'ied' : verb + (/e$/.test(verb) ? 'd' : 'ed'))
      )
    return verb.replace(/e$/, '') + 'ing'
  }
  function english(id, name, source, pattern, form, hint, filter = () => true) {
    const allowed = phrases.filter(([w]) => filter(w))
    rules[id] = { id, name, source, pattern, form, hint, allowed, english: true }
  }
  english(
    'habit',
    '一般现在时',
    'junior.english.simple:11 junior.english.simple:23',
    'Every Saturday, @ ___ #.',
    1,
    '一般现在时，单个人名作主语，谓语用第三人称单数。',
  )
  english(
    'does',
    '一般疑问句',
    'junior.english.simple:21',
    'Does @ ___ # every week?',
    0,
    '助动词 does 已经表示了时态和人称，实义动词用原形。',
  )
  english(
    'regular',
    '规则过去式',
    'junior.english.past:11',
    'Yesterday, @ ___ #.',
    2,
    '昨天发生的事用一般过去时。这里用规则过去式。',
    (w) => !pastKeys[w],
  )
  english(
    'irregular',
    '不规则过去式',
    'junior.english.past:12',
    'Yesterday, @ ___ #.',
    2,
    '时间是昨天，这个动词要用不规则过去式。',
    (w) => !!pastKeys[w],
  )
  english(
    'did',
    '过去时提问',
    'junior.english.past:21 junior.english.past:23',
    'Did @ ___ # yesterday?',
    0,
    'did 已经标明过去时，后接动词原形。',
  )
  english('future', '将来时', 'junior.english.future:21', 'Tomorrow, @ will ___ #.', 0, 'will 后接动词原形。')
  english(
    'why',
    '提出建议',
    'junior.english.advice:11',
    '@, why not ___ #?',
    0,
    'why not 提出建议时后接动词原形。',
  )
  english('lets', '邀请同伴', 'junior.english.advice:12', "@, let's ___ #.", 0, "let's 后接动词原形。")
  english(
    'about',
    '建议与动名词',
    'junior.english.advice:21',
    '@, how about ___ #?',
    3,
    'about 是介词，后面用动名词。',
  )
  english(
    'enjoy',
    '动名词',
    'junior.english.gerund:11 junior.english.gerund:22',
    '@ enjoys ___ #.',
    3,
    'enjoy 后的动作写成动名词。',
  )
  english(
    'plan',
    '不定式',
    'junior.english.gerund:13 junior.english.gerund:21',
    '@ plans ___ # tomorrow.',
    4,
    'plan 后接带 to 的不定式。',
  )
  english(
    'doing',
    '将来进行时',
    'senior.english.future:11 senior.english.future:22',
    'At this time tomorrow, @ will be ___ #.',
    3,
    '将来进行时用 will be 加现在分词。',
  )
  english(
    'indef',
    '复合不定代词',
    'junior.english.indef:22 junior.english.indef:31',
    "Everyone in @'s club ___ # every week.",
    1,
    'everyone 作主语按第三人称单数处理。',
  )
  function sentence(k, seed, reference) {
    const spec = rules[k],
      r = random(seed)
    const phrase = spec.allowed[r(0, spec.allowed.length - 1)]
    const name = people[r(0, people.length - 1)]
    const line = spec.pattern.replace('@', name).replace('#', phrase.slice(4).join(' '))
    const word = phrase[0]
    const answer = spec.form === 4 ? 'to ' + word : reference ? phrase[spec.form] : spell(word, spec.form)
    const ask =
      (spec.form === 2 ? '用括号里动词的一般过去式填空。' : '用括号里的动词填空，可加必要的词。') +
      '\n' +
      line +
      ' (' +
      word +
      ')'
    const why = spec.hint + '\n' + word + ' → ' + answer + '\n' + line.replace('___', answer)
    return {
      k,
      seed,
      ask,
      answer,
      hint: spec.hint,
      why,
      fp: k + ':' + word + ':' + name,
      kind: '本地生成',
      english: true,
    }
  }
  function checkSentence(q) {
    const expected = sentence(q.k, q.seed, true)
    return (
      expected.ask === q.ask &&
      expected.answer === q.answer &&
      expected.hint === q.hint &&
      expected.why === q.why &&
      expected.fp === q.fp &&
      q.kind === expected.kind &&
      q.english === true &&
      !q.options
    )
  }

  const levels = ['基础', '迁移', '挑战']
  const groups = [
    [
      '四年级',
      '林间工坊',
      '用行和列算地砖，分清周长和面积。',
      ['tiles fence boxes', 'left bundle mean', 'edge stair crate future lets'],
    ],
    [
      '小升初',
      '山谷驿站',
      '先算比例和份数，再试坐标与方程。',
      [
        'share price water crate scale habit',
        'abs opposite depth rise offset triangle right flat did',
        'legs rent linear transfer travel map about irregular',
      ],
    ],
    ['我的错题', '变式实验室', '从课程和本地练习里，优先挑反复出错的步骤。', []],
  ]
  const own = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k)
  const exact = (x) => {
    if (!Number.isSafeInteger(x)) throw Error('非整数')
    return x
  }
  // Only the arithmetic alphabet is accepted, including at every intermediate step.
  function evaluate(text) {
    let i = 0
    const take = (s) => text[i] === s && ++i
    function atom() {
      if (take('−')) return -atom()
      if (take('⌊')) {
        const n = plus()
        if (!take('/')) throw Error('缺少分母')
        const v = atom()
        if (!take('⌋') || v <= 0) throw Error('取整')
        return Math.floor(n / v)
      }
      if (take('√')) return exact(Math.sqrt(atom()))
      if (take('(')) {
        const x = plus()
        if (!take(')')) throw Error('括号')
        return x
      }
      const digits = /^\d+/.exec(text.slice(i))
      if (!digits) throw Error('数字')
      i += digits[0].length
      const n = exact(Number(digits[0]))
      if (!take('^')) return n
      const exponent = atom()
      if (exponent < 0 || exponent > 20) throw Error('指数')
      return exact(n ** exponent)
    }
    function times() {
      let x = atom()
      while (i < text.length) {
        if (take('×')) x = exact(x * atom())
        else if (take('÷')) x = exact(x / atom())
        else break
      }
      return x
    }
    function plus() {
      let x = times()
      while (i < text.length) {
        if (take('+')) x = exact(x + times())
        else if (take('−')) x = exact(x - times())
        else break
      }
      return x
    }
    const result = plus()
    if (i !== text.length) throw Error('未知符号')
    return result
  }
  function random(seed) {
    let z = seed >>> 0
    return (a, b) => {
      z = (z + 0x6d2b79f5) >>> 0
      let t = Math.imul(z ^ (z >>> 15), z | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return a + (((t ^ (t >>> 14)) >>> 0) % (b - a + 1))
    }
  }
  const fill = (s, data) => s.replace(/[ABCD]/g, (m) => data[m.charCodeAt(0) - 65])
  const labels = ['都不符合', '只有甲符合', '只有乙符合', '都符合']
  const clean = (s) =>
    s
      .trim()
      .replace(/[−–﹣]/g, '-')
      .replace(/[０-９＋－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
  function recipe(k, seed) {
    const r = random(seed),
      spec = rules[k],
      values = spec.pick(r)
    const pattern = spec.ask[r(0, spec.ask.length - 1)]
    return { spec, values, pattern }
  }
  function compile(k, seed) {
    if (rules[k].english) return sentence(k, seed, false)
    const { spec, values, pattern } = recipe(k, seed)
    const expr = fill(spec.expr, values)
    const answer = String(evaluate(expr))
    return {
      k,
      seed,
      ask: fill(pattern, values),
      hint: spec.hint,
      answer,
      why: spec.hint + '\n' + expr + ' = ' + answer,
      fp: k + ':' + values.join(','),
      kind: '本地生成',
    }
  }
  // Recover every operand from the displayed question. Refuse edits to
  // constants, units, method, operator, proof or answer, even if plausible.
  function audit(q) {
    try {
      if (!q || !Number.isSafeInteger(q.seed) || q.seed < 0 || q.seed > 4294967295 || !own(rules, q.k))
        return false
      if (rules[q.k].english) return checkSentence(q)
      if (q.english) return false
      const { spec, values, pattern } = recipe(q.k, q.seed)
      const decoded = []
      let cursor = 0
      for (const c of pattern) {
        if (!/[ABCD]/.test(c)) {
          if (q.ask[cursor++] !== c) return false
          continue
        }
        const m = /^[1-9]\d*/.exec(q.ask.slice(cursor))
        if (!m) return false
        cursor += m[0].length
        const i = c.charCodeAt(0) - 65
        if (decoded[i] != null && decoded[i] !== +m[0]) return false
        decoded[i] = +m[0]
      }
      if (
        cursor !== q.ask.length ||
        !values.every((n, i) => decoded[i] === n && Number.isSafeInteger(n)) ||
        values.length !== decoded.length
      )
        return false
      const result = exact(Number(q.answer))
      if (
        !spec.check(result, decoded) ||
        spec.check(result - 1, decoded) ||
        spec.check(result + 1, decoded) ||
        String(result) !== q.answer
      )
        return false
      const proof = fill(spec.expr, decoded)
      return (
        q.kind === '本地生成' &&
        q.fp === q.k + ':' + decoded.join(',') &&
        q.hint === spec.hint &&
        q.why === spec.hint + '\n' + proof + ' = ' + q.answer &&
        evaluate(proof) === result &&
        !q.options
      )
    } catch (_) {
      return false
    }
  }
  // Catalogue questions stay verbatim. Never synthesize assertions about
  // texts or world facts. Only the proposed answers and their order vary.
  function pair(k, seed, pool) {
    const r = random(seed),
      list = pool.slice()
    const a = list.splice(r(0, list.length - 1), 1)[0],
      b = list[r(0, list.length - 1)]
    if (
      !a ||
      !b ||
      a.id === b.id ||
      a.method !== b.method ||
      a.tier !== b.tier ||
      a.id.split('.').slice(0, -1).join('.') !== b.id.split('.').slice(0, -1).join('.')
    )
      throw Error('不可配对')
    const parts = [a, b].map((q, i) => {
      const wrong = Object.keys(q.traps).filter(
        (s) => !q.answers.includes(s) && (!q.options.length || q.options.includes(s)),
      )
      if (!wrong.length || !q.why || !q.ask) throw Error('原题缺少对照')
      const input = r(0, 1) ? q.answers[0] : wrong[r(0, wrong.length - 1)]
      const choices = q.options.slice()
      for (let j = choices.length - 1; j > 0; j--) {
        const l = r(0, j)
        const swap = choices[l]
        choices[l] = choices[j]
        choices[j] = swap
      }
      const context = choices.length ? '\n备选项 · ' + choices.join(' ／ ') : ''
      const ok = q.answers.includes(input)
      return {
        id: q.id,
        input,
        ok,
        ask: '甲乙'[i] + ' · ' + q.ask + context + '\n提交了「' + input + '」',
        why: '甲乙'[i] + (ok ? ' ✓ ' : ' ✗ ') + q.answers[0] + '。' + q.why,
      }
    })
    const answer = labels[parts.reduce((mask, p, i) => mask + (p.ok ? 1 << i : 0), 0)]
    return {
      k,
      seed,
      ask: parts.map((p) => p.ask).join('\n\n') + '\n\n哪些提交符合原题的参考答案？',
      answer,
      options: labels.slice(),
      why: parts.map((p) => p.why).join('\n'),
      hint: a.method,
      kind: '原题重组',
      fp: JSON.stringify(parts.map((p) => [p.id, p.input]).sort()),
    }
  }
  function accepted(q, pool) {
    try {
      if (!pool) return audit(q)
      if (!Number.isSafeInteger(q.seed) || q.seed < 0 || q.seed > 4294967295 || !q.k.startsWith('pair/'))
        return false
      const expected = pair(q.k, q.seed, pool)
      const proposed = q.ask.split('\n\n').slice(0, 2)
      const verdicts = proposed.map((s, i) => {
        const origin = pool.find((x) => s.startsWith('甲乙'[i] + ' · ' + x.ask + '\n'))
        if (!origin) throw Error('题干')
        const submitted = s.split('\n提交了「')[1].slice(0, -1)
        if (origin.answers.includes(submitted)) return true
        if (!own(origin.traps, submitted)) throw Error('未知选项')
        return false
      })
      if (
        q.answer !==
        (verdicts[0] ? (verdicts[1] ? '都符合' : '只有甲符合') : verdicts[1] ? '只有乙符合' : '都不符合')
      )
        return false
      return JSON.stringify(expected) === JSON.stringify(q)
    } catch (_) {
      return false
    }
  }
  function day(ms = Date.now()) {
    const t = new Date(ms)
    return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000
  }
  const lookup = {}
  for (const spec of Object.values(rules)) {
    if (!spec.source) continue
    for (const anchor of spec.source.split(' ')) {
      const path = anchor.includes('.') ? anchor : 'junior.math.' + anchor
      if (lookup[path]) throw Error(path)
      lookup[path] = spec.id
    }
  }
  function method(topic, q) {
    const pool = topic.items.filter((x) => x.method === q.method && x.tier === q.tier)
    const form = Math.min(...pool.map((x) => x.form))
    const first = pool.find((x) => lookup[topic.id + ':' + x.tier + x.form])
    const path = first && topic.id + ':' + first.tier + first.form
    const generator = lookup[path]
    const firstPath = generator && rules[generator].source.split(' ')[0]
    const primary = firstPath && (firstPath.includes('.') ? firstPath : 'junior.math.' + firstPath)
    const key = first
      ? primary === path
        ? generator
        : generator + '@' + path
      : 'pair/' + topic.id + '/' + q.tier + form
    return { key, pool }
  }
  function source(events, topics, focus = '') {
    const out = {}
    const recent = events.slice(-200)
    // A direct lesson link can reach an older problem outside the window.
    // Include the selected method without fabricating an error.
    if (focus && !recent.some((e) => e.id === focus)) recent.push({ id: focus, ok: true })
    for (const e of recent) {
      const id = e.id.slice(0, e.id.lastIndexOf('.')),
        t = topics[id]
      if (!t || !t.items) continue
      const q = t.items.find((x) => x.id === e.id)
      if (!q) continue
      const { key, pool } = method(t, q)
      if (!out[key])
        out[key] = {
          key,
          label: t.name + ' · ' + levels[q.tier - 1],
          method: q.method,
          tier: q.tier,
          n: 0,
          skip: [],
          pool: key.startsWith('pair/') ? pool : null,
        }
      const row = out[key]
      if (!e.ok) {
        row.n++
        row.at = e.at
        row.skip = pool.flatMap((x) => x.answers.map(clean))
        row.before = q.ask
        row.old = clean(q.answers[0])
        row.cause = e.cause || ''
        row.recent = 0
      } else if (row.n && e.own) row.recent++
      if (e.id === focus) row.focus = true
    }
    return Object.values(out).filter((x) => x.n || x.focus)
  }
  function course(S, d, focus = '') {
    const events = S.view(d).events.map((e) => ({ id: e.id, ok: e.ok, own: e.own, at: e.at, cause: e.cause }))
    return source(events, S.topic, focus)
  }
  const keyFor = (i) => 'shijie.island.v1.' + i
  const blank = () => ({
    salt: Math.floor(Math.random() * 4294967296),
    serial: 0,
    records: [],
    board: Array(16).fill(''),
    hints: {},
    earned: 6,
  })
  function read(raw) {
    if (!raw) return blank()
    const d = JSON.parse(raw)
    if (
      d &&
      ((d.stage != null && (!Number.isSafeInteger(d.stage) || d.stage < 0)) ||
        (d.draft != null &&
          (!Array.isArray(d.draft) ||
            d.draft.length !== 16 ||
            !d.draft.every((n) => Number.isInteger(n) && n >= 0 && n <= 3))))
    )
      throw Error('无效图纸')
    if (
      !d ||
      !Number.isSafeInteger(d.serial) ||
      d.serial < 0 ||
      !Number.isSafeInteger(d.salt) ||
      !Array.isArray(d.records) ||
      d.records.length > 1000 ||
      !Array.isArray(d.board) ||
      d.board.length !== 16 ||
      !d.board.every((x) => typeof x === 'string' && /^[0123]{0,4}$/.test(x)) ||
      !Number.isSafeInteger(d.earned) ||
      d.earned < 0 ||
      !d.hints ||
      typeof d.hints !== 'object' ||
      Array.isArray(d.hints) ||
      !d.records.every(
        (e) =>
          e &&
          typeof e.k === 'string' &&
          Number.isSafeInteger(e.day) &&
          Math.abs(e.day) < 100000000 &&
          Number.isSafeInteger(e.seed) &&
          e.seed >= 0 &&
          e.seed < 4294967296 &&
          typeof e.input === 'string' &&
          typeof e.answer === 'string' &&
          typeof e.fp === 'string' &&
          typeof e.ok === 'boolean' &&
          typeof e.hint === 'boolean',
      )
    )
      throw Error('建造档案无法读取')
    return d
  }
  const balance = (d) => d.earned - d.board.join('').length
  function build(d, i, material) {
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= 16 ||
      !Number.isInteger(material) ||
      material < 0 ||
      material > 4
    )
      return false
    if (material === 4) {
      if (!d.board[i]) return false
      d.board[i] = d.board[i].slice(0, -1)
    } else {
      if (balance(d) <= 0 || d.board[i].length >= 4) return false
      d.board[i] += String(material)
    }
    return true
  }
  const examples = ['abs', 'linear', 'triangle', 'speed', 'map', 'sample', 'derivative', 'rows']
  function plan(d, i, signals = [], today = day()) {
    const map = new Map()
    function include(k, tier, main) {
      if (!map.has(k))
        map.set(k, {
          key: k,
          tier,
          label: rules[k] ? rules[k].name : main.label,
          method: '',
          n: 0,
          skip: [],
          ...main,
        })
    }
    if (i === 2) {
      for (const row of signals) include(row.key, row.tier, row)
      for (const k of examples) include(k, Number(rules[k].source.split(':')[1][0]))
      for (const k of Object.keys(rules))
        if (rules[k].source) include(k, Number(rules[k].source.split(':')[1][0]))
    } else groups[i][3].forEach((s, n) => s.split(' ').forEach((k) => include(k, n + 1)))
    for (const row of map.values()) {
      const history = d.records.filter((e) => e.k === row.key)
      let due = row.n ? day(row.at) + 1 : 0,
        count = 0,
        failed = 0,
        stamp = -1
      const seen = new Set()
      for (const e of history) {
        if (row.n && (e.at != null ? e.at < row.at : e.day < day(row.at))) continue
        if (!e.ok || e.hint) {
          count = 0
          due = e.day + 1
          if (!e.ok) failed++
        } else if (!e.repeat && !seen.has(e.fp) && e.day >= due && e.day > stamp) {
          stamp = e.day
          count++
          due = e.day + [1, 3, 7, 14, 30][Math.min(count - 1, 4)]
        }
        if (e.repeat && e.ok && !e.hint && e.day >= due) due = e.day + 1
        seen.add(e.fp)
      }
      const last = history[history.length - 1]
      const tried = history.filter((e) => e.day === today).length
      const wrong = failed + row.n
      const ready = !!due && due <= today
      const weight = Math.min(24, wrong * 5) - Math.min(15, (row.recent || 0) * 4)
      const rank = row.focus
        ? 1000
        : ready
          ? 100 + weight + Math.min(20, today - due)
          : !tried && !count && wrong
            ? 70 + weight
            : !history.length
              ? 50 - row.tier
              : 10 - count - tried * 5
      const status = ready
        ? '到期换题'
        : due > today
          ? due - today === 1
            ? '明天复测'
            : due - today + ' 天后复测'
          : '首次练习'
      const evidence = row.pool
        ? '原题重组'
        : count >= 2
          ? '已跨日独立答对'
          : count
            ? '独立答对 1 天'
            : '待验证'
      Object.assign(row, {
        count,
        wrong,
        rank,
        due,
        status,
        evidence,
        last,
        ready,
        tried,
        level: levels[row.tier - 1],
      })
    }
    return Array.from(map.values()).sort((a, b) => b.rank - a.rank)
  }
  // The seed stream is deterministic across restarts. A different story
  // with the same input tuple is still a repeat. Never call it fresh.
  function next(d, row) {
    const seen = new Set(d.records.map((e) => e.fp))
    const previous = row.last && row.last.answer
    let repeat = null
    for (let i = 0; i < 160; i++) {
      const seed = (d.salt + Math.imul(d.serial, 997) + i) >>> 0
      try {
        const q = row.pool ? pair(row.key, seed, row.pool) : compile(row.key.split('@')[0], seed)
        if (
          !accepted(q, row.pool) ||
          q.answer === previous ||
          row.skip.some((s) => s.toLowerCase() === q.answer)
        )
          continue
        if (seen.has(q.fp)) {
          if (!repeat && (!row.last || q.fp !== row.last.fp)) repeat = q
          continue
        }
        return { q, repeat: false }
      } catch (_) {}
    }
    return repeat ? { q: repeat, repeat: true } : null
  }
  function mark(d, row, task, input, today = day()) {
    const q = task.q
    if (
      !q ||
      row.key.split('@')[0] !== q.k ||
      !accepted(q, row.pool) ||
      task.repeat !== d.records.some((e) => e.fp === q.fp)
    )
      throw Error('验收失败，未记分')
    const value = clean(String(input)).replace(/\s+/g, ' ')
    if (
      q.options
        ? !labels.includes(value)
        : q.english
          ? !/^[a-zA-Z ]{1,36}$/.test(value)
          : !/^[-+]?\d{1,12}$/.test(value)
    )
      throw Error(
        q.options ? '请选择一个判断' : q.english ? '请填入英文单词或短语' : '请输入一个整数，负数带负号',
      )
    const ok = q.options
      ? value === q.answer
      : q.english
        ? value.toLowerCase() === q.answer
        : Number(value) === Number(q.answer)
    const hint = d.hints[q.k] != null
    delete d.hints[q.k]
    const echo =
      !q.options &&
      !ok &&
      [row.old, row.last && row.last.answer].some(
        (s) =>
          s != null && (q.english ? s.toLowerCase() === value.toLowerCase() : Number(s) === Number(value)),
      )
    const win = ok && !hint && !task.repeat
    const record = {
      k: row.key,
      seed: q.seed,
      at: Date.now(),
      day: today,
      input: value,
      answer: q.answer,
      ok,
      hint,
      fp: q.fp,
      repeat: task.repeat,
    }
    d.records.push(record)
    d.records = d.records.slice(-1000)
    if (win) d.earned++
    d.serial++
    return {
      ok,
      win,
      echo,
      record,
      title: !ok ? '再看一步' : win ? '答对了，获得一块积木' : hint ? '提示后答对' : '轮换练习答对',
      note: echo
        ? '你填了上次的结果，看看这次哪些条件变了。'
        : !ok || hint
          ? '下一题会换条件，明天再独立试一次。'
          : task.repeat
            ? '本次轮换不增加验证次数。'
            : row.pool
              ? '原题重组只作对照练习。'
              : '同一天加练只计一次独立表现。',
    }
  }

  // A sandbox separate from the player's village. The front-view heights
  // must survive an inverse transform before a blueprint can be served.
  function sketch(d, profile) {
    const n = d.stage || 0
    const turn = profile !== 0
    const r = random(d.salt + Math.imul(n + 1, 1429))
    const base = Array(16).fill(0),
      target = Array(16).fill(0)
    // A unique tall beacon guarantees neither transform is the identity.
    const beacon = r(0, 15)
    base[beacon] = 3
    const free = Array.from({ length: 16 }, (_, i) => i).filter((i) => i !== beacon)
    for (let j = 0; j < 3 + Math.min(n, 5); j++) base[free.splice(r(0, free.length - 1), 1)[0]] = r(1, 2)
    for (let i = 0; i < 16; i++) {
      const row = i >> 2,
        col = i % 4
      target[turn ? 4 * col + 3 - row : 4 * row + 3 - col] = base[i]
    }
    const sum = (a) => a.reduce((t, k) => t + k, 0)
    if (
      sum(base) !== sum(target) ||
      !target.every((v, i) => v === base[turn ? 12 - 4 * (i % 4) + (i >> 2) : i ^ 3])
    )
      throw Error('图纸无效')
    const placed = d.draft || Array(16).fill(0)
    const diff = target.findIndex((v, i) => v !== placed[i])
    return {
      n,
      base,
      target,
      placed,
      total: sum(base),
      left: sum(base) - sum(placed),
      ok: diff < 0,
      help:
        diff < 0
          ? '全部格子正确。'
          : '第 ' + (1 + (diff >> 2)) + ' 行第 ' + (1 + (diff % 4)) + ' 列应为 ' + target[diff] + ' 层。',
      name: turn ? '顺时针转 90°' : '左右镜像',
      guide: turn
        ? '把左上角转到右上角。原来第一行从左到右，变成最右一列从上到下。'
        : '像照镜子一样，行不变。左边第一列与右边第一列互换，中间两列也互换。',
    }
  }
  function sketchAction(d, profile, op, index) {
    const p = sketch(d, profile)
    if (p.ok) {
      if (op !== 'continue') return false
      d.stage = p.n + 1
      d.draft = Array(16).fill(0)
      d.helped = false
      return true
    }
    if (op === 'clue') {
      d.helped = true
      return true
    }
    if (op === 'clear') {
      d.draft = Array(16).fill(0)
      return true
    }
    if (op !== 'cell' || !Number.isInteger(index) || index < 0 || index >= 16) return false
    d.draft = p.placed.slice()
    d.draft[index] = (d.draft[index] + 1) % 4
    const after = sketch(d, profile)
    if (after.ok && !d.helped) d.earned++
    return true
  }

  function mission(d) {
    const h = d.board.map((t) => t.length)
    const targets = [
      ['小码头', '同一横排铺满 4 格。', h.some((_, i) => i % 4 === 0 && h.slice(i, i + 4).every(Boolean))],
      ['双子塔', '建两座至少 3 层的塔。', h.filter((n) => n >= 3).length >= 2],
      ['花园', '四个角都种一棵树，顶层用绿叶。', [0, 3, 12, 15].every((i) => d.board[i].endsWith('1'))],
      [
        '观景台',
        '中间四格搭成同样高的平台，至少 2 层。',
        [5, 6, 9, 10].every((i) => h[i] >= 2 && h[i] === h[5]),
      ],
    ]
    return {
      targets,
      done: targets.filter((x) => x[2]).length,
      goal: targets.find((x) => !x[2]) || ['自由建造', '四份图纸都实现了。试试用更少的积木重新设计。', true],
    }
  }
  function selfCheck(seed = 0) {
    let count = 0,
      blocked = 0
    const failed = []
    for (const k of Object.keys(rules)) {
      try {
        const q = compile(k, seed >>> 0)
        if (!audit(q)) throw Error()
        count++
        for (const field of ['ask', 'answer', 'why']) {
          if (audit({ ...q, [field]: q[field] + '?' })) throw Error()
          blocked++
        }
      } catch (_) {
        failed.push(k)
      }
    }
    return failed.length
      ? '检测到异常，请暂停使用并更新题库。' + failed.join(' / ')
      : '本机抽检通过 · ' + count + ' 组规则各复算一题，拦截 ' + blocked + ' 次故意改错的题干、答案和解析。'
  }
  return {
    selfCheck,
    sketch,
    sketchAction,
    mission,
    rules,
    lookup,
    groups,
    levels,
    compile,
    audit,
    accepted,
    evaluate,
    method,
    course,
    source,
    day,
    keyFor,
    blank,
    read,
    build,
    balance,
    plan,
    next,
    mark,
  }
})()
if (typeof module !== 'undefined') module.exports = Forge
