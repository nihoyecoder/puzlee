// Path planning for "Free the Arrow": RRT-Connect over the poses of one or more tiles, with the
// other tiles held still. Pure JS, deterministic for a given seed.
//
// Used by the offline solver (tools/solveArrowEscape.mjs) and by the hints (arrowEscapeHints.js,
// run in a web worker) to bring tiles back onto the solution path.
//
// A "config" is an array of poses, one per moving tile: [[x, y, angleDeg], ...].

// Turning by 1° moves a tile's ends about 0.6 mm, so that is how angles weigh against distance.
const DEG_WEIGHT = 0.6

/** Small seeded random generator (mulberry32), so every run of the solver is repeatable. */
export function createRng(seed = 1) {
  let a = seed >>> 0
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function configDistance(a, b) {
  let s = 0
  for (let m = 0; m < a.length; m++) {
    const dx = a[m][0] - b[m][0]
    const dy = a[m][1] - b[m][1]
    const da = (a[m][2] - b[m][2]) * DEG_WEIGHT
    s += dx * dx + dy * dy + da * da
  }
  return Math.sqrt(s)
}

function lerpConfig(a, b, t) {
  return a.map((p, m) => [p[0] + (b[m][0] - p[0]) * t, p[1] + (b[m][1] - p[1]) * t, p[2] + (b[m][2] - p[2]) * t])
}

/** Everything the planner needs to test configs of the moving tiles against the fixed ones. */
export function createSpace(rules, layout, moving) {
  const probe = layout.map((p) => p.slice())
  function configValid(q) {
    for (let m = 0; m < moving.length; m++) probe[moving[m]] = q[m]
    for (let m = 0; m < moving.length; m++) {
      if (!rules.poseValid(probe, moving[m], q[m])) return false
    }
    return true
  }
  function edgeValid(a, b) {
    return rules.jointMoveValid(layout, moving, a, b)
  }
  return { configValid, edgeValid, moving, layout }
}

/**
 * RRT-Connect from config `start` to config `goal`.
 * Options: rng, maxNodes, step (mm-equivalent per extension), angleRanges ([[lo, hi]] per tile),
 * xRange, yRange, goalBias, nearBias (fraction of samples drawn near the tree), deadline (ms),
 * sampler (optional (rng, sample) => config, to aim samples, e.g. along a "turn together" diagonal).
 * Returns the list of configs (start … goal) or null.
 */
export function rrtConnect(space, start, goal, opts = {}) {
  const {
    rng = createRng(1),
    maxNodes = 40000,
    step = 3,
    angleRanges = start.map(() => [-180, 180]),
    xRange = [5, 96],
    yRange = [5, 96],
    goalBias = 0.05,
    nearBias = 0.3,
    nearSpread = 6,
    deadline = Infinity,
    sampler = null,
  } = opts
  if (!space.configValid(start) || !space.configValid(goal)) return null
  if (space.edgeValid(start, goal)) return [start, goal]

  const k = start.length
  const dims = 3 * k
  const t0 = Date.now()
  // Each tree keeps its configs twice: as pose arrays (for the path) and packed into one flat
  // array with angles pre-weighted (for a fast nearest-node scan).
  const makeTree = (root) => {
    const tree = { nodes: [], parent: [], flat: new Float64Array(dims * 1024), size: 0 }
    add(tree, root, -1)
    return tree
  }
  function add(tree, q, parent) {
    if ((tree.size + 1) * dims > tree.flat.length) {
      const bigger = new Float64Array(tree.flat.length * 2)
      bigger.set(tree.flat)
      tree.flat = bigger
    }
    const o = tree.size * dims
    for (let m = 0; m < k; m++) {
      tree.flat[o + 3 * m] = q[m][0]
      tree.flat[o + 3 * m + 1] = q[m][1]
      tree.flat[o + 3 * m + 2] = q[m][2] * DEG_WEIGHT
    }
    tree.nodes.push(q)
    tree.parent.push(parent)
    tree.size++
  }
  let A = makeTree(start)
  let B = makeTree(goal)
  let aIsStart = true

  const sample = () => {
    const q = []
    for (let m = 0; m < k; m++) {
      const [lo, hi] = angleRanges[m]
      q.push([
        xRange[0] + rng() * (xRange[1] - xRange[0]),
        yRange[0] + rng() * (yRange[1] - yRange[0]),
        lo + rng() * (hi - lo),
      ])
    }
    return q
  }
  const gauss = () => {
    const u = Math.max(rng(), 1e-12)
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
  }
  const sampleNear = (tree) => {
    const base = tree.nodes[Math.floor(rng() * tree.nodes.length)]
    return base.map((p) => [p[0] + gauss() * nearSpread, p[1] + gauss() * nearSpread, p[2] + (gauss() * nearSpread) / DEG_WEIGHT])
  }
  const target = new Float64Array(dims)
  const nearest = (tree, q) => {
    for (let m = 0; m < k; m++) {
      target[3 * m] = q[m][0]
      target[3 * m + 1] = q[m][1]
      target[3 * m + 2] = q[m][2] * DEG_WEIGHT
    }
    let best = 0
    let bestD = Infinity
    const f = tree.flat
    for (let n = 0, o = 0; n < tree.size; n++, o += dims) {
      let d = 0
      for (let c = 0; c < dims && d < bestD; c++) {
        const e = f[o + c] - target[c]
        d += e * e
      }
      if (d < bestD) {
        bestD = d
        best = n
      }
    }
    return [best, Math.sqrt(bestD)]
  }
  const steer = (from, to, d) => (d <= step ? to : lerpConfig(from, to, step / d))

  // Try one step from the nearest node towards q. Returns 'reached', 'advanced' or 'trapped'.
  const extend = (tree, q) => {
    const [n, d] = nearest(tree, q)
    const next = steer(tree.nodes[n], q, d)
    if (!space.configValid(next) || !space.edgeValid(tree.nodes[n], next)) return 'trapped'
    add(tree, next, n)
    return d <= step ? 'reached' : 'advanced'
  }
  const branch = (tree, n) => {
    const out = []
    for (; n !== -1; n = tree.parent[n]) out.push(tree.nodes[n])
    return out
  }

  while (A.size + B.size < maxNodes) {
    if (Date.now() - t0 > deadline) return null
    const r = rng()
    const q =
      r < goalBias ? B.nodes[0] : r < goalBias + nearBias ? sampleNear(A) : sampler ? sampler(rng, sample) : sample()
    if (extend(A, q) !== 'trapped') {
      const qNew = A.nodes[A.nodes.length - 1]
      let status
      do status = extend(B, qNew)
      while (status === 'advanced')
      if (status === 'reached') {
        const fromA = branch(A, A.nodes.length - 1).reverse()
        const fromB = branch(B, B.nodes.length - 1)
        const path = fromA.concat(fromB.slice(1))
        return aIsStart ? path : path.reverse()
      }
    }
    ;[A, B] = [B, A]
    aIsStart = !aIsStart
  }
  return null
}

/** Shorten a path by replacing stretches with straight moves wherever those are valid. */
export function shortcut(space, path, { rng = createRng(7), rounds = 400 } = {}) {
  let p = path.slice()
  // Greedy pass first: from each point, jump to the furthest point reachable in a straight line.
  const greedy = [p[0]]
  let i = 0
  while (i < p.length - 1) {
    let j = p.length - 1
    while (j > i + 1 && !space.edgeValid(p[i], p[j])) j--
    greedy.push(p[j])
    i = j
  }
  p = greedy
  // Then random shortcuts between points along the segments.
  for (let r = 0; r < rounds && p.length > 2; r++) {
    const a = Math.floor(rng() * (p.length - 1))
    const b = a + 1 + Math.floor(rng() * (p.length - 1 - a))
    if (b - a < 1) continue
    const ta = rng()
    const tb = rng()
    const qa = lerpConfig(p[a], p[a + 1], ta)
    const qb = b + 1 < p.length ? lerpConfig(p[b], p[b + 1], tb) : p[b]
    if (!space.edgeValid(qa, qb)) continue
    // The two leftover pieces of the old segments get checked again too: moves are checked at
    // 0.5 mm / 1° steps, so a piece of a valid move is checked at different points than the whole.
    if (!space.edgeValid(p[a], qa)) continue
    if (b + 1 < p.length && !space.edgeValid(qb, p[b + 1])) continue
    const before = configDistance(p[a], qa) + configDistance(qb, b + 1 < p.length ? p[b + 1] : p[b])
    // Keep only if it really shortens the path.
    let oldLen = configDistance(p[a], p[a + 1])
    for (let s = a + 1; s < b + 1 && s + 1 < p.length; s++) oldLen += configDistance(p[s], p[s + 1])
    const newLen = before + configDistance(qa, qb)
    if (newLen >= oldLen - 1e-6) continue
    const next = p.slice(0, a + 1)
    if (ta > 0) next.push(qa)
    next.push(qb)
    if (b + 1 < p.length) next.push(...p.slice(b + 1))
    p = next.filter((q, n) => n === 0 || configDistance(q, next[n - 1]) > 1e-9)
  }
  return p
}

/** Insert points so consecutive configs are at most `spacing` apart (for splitting joint paths). */
export function densify(path, spacing = 1) {
  const out = [path[0]]
  for (let n = 1; n < path.length; n++) {
    const d = configDistance(path[n - 1], path[n])
    const parts = Math.max(1, Math.ceil(d / spacing))
    for (let s = 1; s <= parts; s++) out.push(lerpConfig(path[n - 1], path[n], s / parts))
  }
  return out
}

/** Plan one tile's path from where it is in `layout` to pose `target`, others held still. */
export function planSingle(rules, layout, tile, target, opts = {}) {
  const space = createSpace(rules, layout, [tile])
  const start = [layout[tile].slice()]
  const goal = [target.slice()]
  const lo = Math.min(start[0][2], target[2]) - 100
  const hi = Math.max(start[0][2], target[2]) + 100
  const path = rrtConnect(space, start, goal, { angleRanges: [[lo, hi]], ...opts })
  if (!path) return null
  return shortcut(space, path, { rng: opts.rng, rounds: opts.rounds ?? 200 }).map((q) => q[0])
}

/**
 * The shortest path found for one tile from where it is to pose `target`, the others held still:
 * the straight move if that works, else RRT-Connect (at most `maxNodes` nodes, and giving up at
 * `until`, a Date.now() time), then shortened. Returns the poses after the start, or null.
 */
export function reachPose(rules, layout, tile, target, rng, maxNodes = 3000, until = Infinity) {
  if (!rules.poseValid(layout, tile, target)) return null
  if (rules.moveValid(layout, tile, layout[tile], target)) return [target.slice()]
  const S = rules.traySize
  const space = createSpace(rules, layout, [tile])
  const a = layout[tile][2]
  const lo = Math.min(a, target[2]) - 60
  const hi = Math.max(a, target[2]) + 60
  const path = rrtConnect(space, [layout[tile].slice()], [target.slice()], {
    rng,
    maxNodes,
    step: 3,
    angleRanges: [[lo, hi]],
    xRange: [5, S - 5],
    yRange: [5, S - 5],
    deadline: until === Infinity ? Infinity : Math.max(0, until - Date.now()),
  })
  if (!path) return null
  return shortcut(space, path, { rng, rounds: 150 })
    .slice(1)
    .map((q) => q[0])
}
