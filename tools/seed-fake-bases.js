const { MongoClient } = require('/root/ACS/Apexpowa Clash Server/node_modules/mongodb')
const fs = require('fs')
const MHOST = JSON.parse(fs.readFileSync('/root/ACS/Apexpowa Clash Server/config.json', 'utf8')).Database.Host
const startingHome = JSON.parse(fs.readFileSync('/root/ACS/Apexpowa Clash Server/Gamefiles/level/starting_home.json', 'utf8'))

const WALL = 1000010, TH = 1000001, CASTLE = 1000014, CANNON = 1000008, ARCH = 1000009, WIZ = 1000011, MORTAR = 1000013, AIRDEF = 1000012, GOLDMINE = 1000004, PUMP = 1000002, GSTOR = 1000005, ESTOR = 1000003, BARRACK = 1000006, WORKER = 1000015, LAB = 1000007, HOUSING = 1000000

function rngFor (seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

function ringShape (kind, cx, cy, rr) {
  const cells = []
  if (kind === 0) {
    for (let x = cx - rr; x <= cx + rr; x++) { cells.push([x, cy - rr]); cells.push([x, cy + rr]) }
    for (let y = cy - rr + 1; y < cy + rr; y++) { cells.push([cx - rr, y]); cells.push([cx + rr, y]) }
  } else if (kind === 1) {
    for (let d = 0; d <= rr; d++) {
      cells.push([cx + d, cy - rr + d]); cells.push([cx - d, cy - rr + d])
      cells.push([cx + d, cy + rr - d]); cells.push([cx - d, cy + rr - d])
    }
  } else if (kind === 2) {
    const w = rr + 2, h = rr - 1
    for (let x = cx - w; x <= cx + w; x++) { cells.push([x, cy - h]); cells.push([x, cy + h]) }
    for (let y = cy - h + 1; y < cy + h; y++) { cells.push([cx - w, y]); cells.push([cx + w, y]) }
  } else if (kind === 3) {
    for (let x = cx - rr; x <= cx + rr; x++) { if (Math.abs(x - cx) !== rr - 1) { cells.push([x, cy - rr]); cells.push([x, cy + rr]) } }
    for (let y = cy - rr + 1; y < cy + rr; y++) { if (Math.abs(y - cy) !== rr - 1) { cells.push([cx - rr, y]); cells.push([cx + rr, y]) } }
  } else if (kind === 4) {
    for (let x = cx - rr; x <= cx + rr; x++) { cells.push([x, cy - rr]); cells.push([x, cy + rr]) }
    for (let y = cy - rr + 1; y < cy + rr; y++) { cells.push([cx - rr, y]); cells.push([cx + rr, y]) }
    const r2 = Math.max(2, rr - 3)
    for (let x = cx - r2; x <= cx + r2; x++) { cells.push([x, cy - r2]); cells.push([x, cy + r2]) }
    for (let y = cy - r2 + 1; y < cy + r2; y++) { cells.push([cx - r2, y]); cells.push([cx + r2, y]) }
  } else {
    for (let x = cx - rr; x <= cx + rr; x++) { cells.push([x, cy - rr]); cells.push([x, cy + rr]) }
    for (let y = cy - rr + 1; y < cy + rr; y++) { cells.push([cx - rr, y]); cells.push([cx + rr, y]) }
    cells.push([cx, cy - rr - 1]); cells.push([cx, cy + rr + 1]); cells.push([cx - rr - 1, cy]); cells.push([cx + rr + 1, cy])
  }
  return cells.filter(([x, y]) => x >= 4 && x <= 40 && y >= 4 && y <= 40)
}

function buildVillage (p, R) {
  const v = JSON.parse(JSON.stringify(startingHome))
  v.buildings = []; v.traps = []; v.decos = []
  const put = (data, lvl, x, y) => v.buildings.push({ data, lvl, x, y })
  const power = Math.max(8, Math.min(12, 4 + Math.floor((p.level || 20) / 6) + Math.floor((p.trophies || 1000) / 400)))
  const kind = Math.floor(R() * 6)
  const cx = 13 + Math.floor(R() * 6), cy = 13 + Math.floor(R() * 6)
  const r = 8 + Math.floor(R() * 4)
  put(TH, Math.min(7, Math.max(2, power)), cx + Math.floor(R() * 3) - 1, cy + Math.floor(R() * 3) - 1)
  put(CASTLE, Math.min(4, 1 + Math.floor(power / 4)), cx + 3, cy - 3)
  if (power > 6) put(LAB, Math.min(5, power - 2), cx - 3, cy + 3)
  const defs = [[CANNON, power], [CANNON, Math.max(1, power - 1)], [ARCH, Math.max(1, power - 1)], [ARCH, Math.max(1, power - 2)], [WIZ, Math.max(1, power - 3)], [MORTAR, Math.max(1, power - 3)], [AIRDEF, Math.max(1, power - 2)], [CANNON, Math.max(1, power - 2)], [ARCH, Math.max(1, power - 2)], [WIZ, Math.max(1, power - 4)], [CANNON, Math.max(1, power - 3)], [ARCH, Math.max(1, power - 3)], [MORTAR, Math.max(1, power - 4)]]
  const nDefs = Math.min(defs.length, 8 + Math.floor(power / 2))
  const startAng = R() * Math.PI * 2
  for (let i = 0; i < nDefs; i++) {
    const [d, lv] = defs[i]
    const ang = startAng + (i * 2 * Math.PI / nDefs) + (R() - 0.5)
    const rr = r - 1 + (R() < 0.3 ? 1 : 0)
    const x = Math.round(cx + rr * Math.cos(ang)), y = Math.round(cy + rr * Math.sin(ang))
    const cap = d === WIZ || d === MORTAR || d === AIRDEF ? 6 : 10
    if (x >= 5 && x <= 39 && y >= 5 && y <= 39) put(d, Math.min(cap, lv), x, y)
  }
  const eco = [[GOLDMINE, power], [GOLDMINE, Math.max(1, power - 1)], [GOLDMINE, Math.max(1, power - 2)], [PUMP, power], [PUMP, Math.max(1, power - 1)], [PUMP, Math.max(1, power - 2)], [GSTOR, Math.max(1, power - 2)], [ESTOR, Math.max(1, power - 2)], [GSTOR, Math.max(1, power - 3)], [ESTOR, Math.max(1, power - 3)]]
  for (const [d, lv] of eco) {
    put(d, Math.min(10, lv), cx - 5 + Math.floor(R() * 11), cy - 5 + Math.floor(R() * 11))
  }
  put(BARRACK, Math.min(10, Math.max(2, power)), cx + 2, cy + 4)
  if (power > 5) put(BARRACK, Math.min(10, power - 2), cx - 2, cy - 4)
  if (power > 7) put(BARRACK, Math.min(10, power - 3), cx - 4, cy + 1)
  if (power > 8) put(HOUSING, Math.min(5, power - 4), cx + 4, cy + 1)
  if (power > 10) put(HOUSING, Math.min(5, power - 5), cx - 1, cy + 5)
  const cells = ringShape(kind, cx, cy, r)
  const wallLv = Math.min(7, Math.max(2, power))
  const frac = 0.85 + R() * 0.15
  const shuffled = cells.slice().sort(() => R() - 0.5)
  shuffled.slice(0, Math.floor(cells.length * frac)).forEach(([x, y]) => put(WALL, wallLv, x, y))
  const corners = [[5, 5], [38, 5], [5, 38], [38, 38]]
  corners.slice(0, 2 + Math.floor(power / 5)).forEach(([x, y]) => put(WORKER, 0, x, y))
  const trapIds = [12000000, 12000001, 12000002, 12000005]
  for (let i = 0; i < 4 + Math.floor(R() * 4); i++) {
    v.traps.push({ data: trapIds[Math.floor(R() * trapIds.length)], lvl: 1 + Math.floor(R() * 3), x: cx - r + Math.floor(R() * (2 * r + 1)), y: cy - r + Math.floor(R() * (2 * r + 1)) })
  }
  for (let i = 0; i < 3 + Math.floor(R() * 4); i++) v.decos.push({ data: 18000001 + Math.floor(R() * 2), x: 3 + Math.floor(R() * 38), y: 3 + Math.floor(R() * 38) })
  v.obstacles = (startingHome.obstacles || []).slice(0, 2).map(o => ({ ...o, x: 2 + Math.floor(R() * 40), y: 2 + Math.floor(R() * 40) }))
  return v
}

async function main() {
  const c = new MongoClient('mongodb://' + MHOST + ':27017')
  await c.connect()
  const players = c.db('MagicDatabase').collection('players')
  const fake = await players.find({ lowID: { $gte: 100 } }).toArray()
  let n = 0
  const lens = []
  for (const p of fake) {
    const R = rngFor(p.lowID * 7919 + 13)
    const v = buildVillage(p, R)
    const s = JSON.stringify(v)
    lens.push(s.length)
    await players.updateOne({ _id: p._id }, { $set: { village: s } })
    n++
  }
  lens.sort((a, b) => a - b)
  console.log('REBUILT:', n, 'minLen:', lens[0], 'maxLen:', lens[lens.length - 1], 'uniqueLens:', new Set(lens).size)
  await c.close()
}
main().catch(e => console.log('ERR', e.message))
