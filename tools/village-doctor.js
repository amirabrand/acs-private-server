#!/usr/bin/env node
// Village Doctor — diagnose a stored village JSON against the known-good format
// Usage: node village-doctor.js <dbhost> <lowID> [mapJson]
// Exit code 0 = healthy, 1 = problems found (printed)
const { MongoClient } = require(process.env.ACS_HOME ? process.env.ACS_HOME + '/node_modules/mongodb' : '/root/ACS/Apexpowa Clash Server/node_modules/mongodb')
const fs = require('fs')

const [dbhost, lowID, mapJson] = process.argv.slice(2)
if (!dbhost || !lowID) { console.error('usage: node village-doctor.js <dbhost> <lowID> [mapJson]'); process.exit(2) }

const KNOWN_BUILDINGS = {
  1000000: { name: 'Army Camp', needs: ['units', 'storage_type'] },
  1000001: { name: 'Town Hall' },
  1000002: { name: 'Elixir Pump', needs: ['res_time'] },
  1000003: { name: 'Elixir Storage' },
  1000004: { name: 'Gold Mine', needs: ['res_time'] },
  1000005: { name: 'Gold Storage' },
  1000006: { name: 'Barracks' },
  1000007: { name: 'Laboratory' },
  1000008: { name: 'Cannon' },
  1000009: { name: 'Archer Tower' },
  1000010: { name: 'Wall' },
  1000011: { name: 'Wizard Tower' },
  1000012: { name: 'Air Defense' },
  1000013: { name: 'Mortar' },
  1000014: { name: 'Alliance Castle' },
  1000015: { name: 'Worker Building' }
}

function isCharSplitObject (v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const ks = Object.keys(v)
  return ks.length > 10 && ks.every(k => /^\d+$/.test(k))
}

function diagnoseVillage (v, label) {
  const problems = []
  if (typeof v === 'string') {
    try { v = JSON.parse(v) } catch (e) { console.log(`[${label}] FATAL: village string is not valid JSON: ${e.message}`); return { problems: ['invalid-json'] } }
  }
  if (isCharSplitObject(v)) { console.log(`[${label}] FATAL: village is a char-split object (${Object.keys(v).length} numeric keys) -> run village-repair.js`); return { problems: ['char-split'] } }
  if (!Array.isArray(v.buildings)) problems.push('buildings is not an array')
  for (const b of v.buildings || []) {
    const meta = KNOWN_BUILDINGS[b.data]
    if (!meta) { problems.push(`unknown building data=${b.data}`); continue }
    if (b.x === undefined || b.y === undefined) problems.push(`${meta.name}: missing x/y`)
    if (meta.needs) for (const f of meta.needs) if (b[f] === undefined) problems.push(`${meta.name}: missing field ${f}`)
  }
  for (const o of v.obstacles || []) if (o.data === undefined || o.x === undefined) problems.push('obstacle missing data/x/y')
  for (const t of v.traps || []) if (t.data === undefined || t.x === undefined) problems.push('trap missing data/x/y')
  for (const d of v.decos || []) if (d.data === undefined || d.x === undefined) problems.push('deco missing data/x/y')
  if (v.respawnVars === undefined) problems.push('respawnVars missing')
  else if (Array.isArray(v.respawnVars)) problems.push('respawnVars is an array — must be object {secondsFromLastRespawn, respawnSeed, obstacleClearCounter}')
  if (v.cooldowns === undefined) problems.push('cooldowns missing')
  console.log(`[${label}] buildings=${(v.buildings || []).length} obstacles=${(v.obstacles || []).length} traps=${(v.traps || []).length} decos=${(v.decos || []).length}`)
  if (problems.length) { console.log(`[${label}] PROBLEMS (${problems.length}):`); problems.slice(0, 20).forEach(p => console.log('  - ' + p)); } else console.log(`[${label}] HEALTHY`)
  return { problems, village: v }
}

;(async () => {
  const c = new MongoClient('mongodb://' + dbhost + ':27017')
  await c.connect()
  const col = c.db('MagicDatabase').collection('players')
  const p = await col.findOne({ lowID: Number(lowID) })
  if (!p) { console.error('player not found: lowID=' + lowID); process.exit(2) }
  console.log(`player lowID=${p.lowID} name=${p.name} tokenLen=${(p.token || '').length} nameChangesCount=${p.nameChangesCount} tutorialSteps=${p.tutorialSteps} armyUnits=${(p.army || []).length}`)
  const { problems, village } = diagnoseVillage(p.village, 'db')
  if (mapJson && fs.existsSync(mapJson)) {
    const map = JSON.parse(fs.readFileSync(mapJson, 'utf8'))
    diagnoseVillage(map, 'mapfile')
    const dbB = new Set((village.buildings || []).map(b => `${b.data}:${b.x},${b.y}`))
    const inMapNotInDb = (map.buildings || []).filter(b => !dbB.has(`${b.data}:${b.x},${b.y}`)).length
    console.log(`[diff] map buildings not present in db village: ${inMapNotInDb}`)
  }
  await c.close()
  process.exit(problems.length ? 1 : 0)
})().catch(e => { console.error('ERR:' + e.message); process.exit(2) })
