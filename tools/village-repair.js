#!/usr/bin/env node
// Village Repair — auto-fix a stored village to the known-good format
// Handles: char-split objects (corrupted by saving an object into a String schema),
// missing per-type fields (res_time / units / storage_type), respawnVars as array.
// Usage: node village-repair.js <dbhost> <lowID> [--map <mapJson>] [--dry]
const { MongoClient } = require(process.env.ACS_HOME ? process.env.ACS_HOME + '/node_modules/mongodb' : '/root/ACS/Apexpowa Clash Server/node_modules/mongodb')
const fs = require('fs')

const dbhost = process.argv[2]
const lowID = Number(process.argv[3])
const dry = process.argv.includes('--dry')
const mapIdx = process.argv.indexOf('--map')
const mapPath = mapIdx > -1 ? process.argv[mapIdx + 1] : null
if (!dbhost || !lowID) { console.error('usage: node village-repair.js <dbhost> <lowID> [--map <mapJson>] [--dry]'); process.exit(2) }

function isCharSplitObject (v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const ks = Object.keys(v)
  return ks.length > 10 && ks.every(k => /^\d+$/.test(k))
}

function parseVillage (v) {
  if (typeof v === 'string') return JSON.parse(v)
  if (isCharSplitObject(v)) {
    const ks = Object.keys(v).sort((a, b) => Number(a) - Number(b))
    let s = ''
    for (const k of ks) s += v[k]
    return JSON.parse(s)
  }
  return v
}

function normalize (v) {
  const buildings = (v.buildings || []).map(b => {
    const nb = { data: b.data, lvl: b.lvl || 0, x: b.x, y: b.y }
    if (b.data === 1000002 || b.data === 1000004) nb.res_time = b.res_time || 0
    if (b.data === 1000000) { nb.units = Array.isArray(b.units) ? b.units : []; nb.storage_type = b.storage_type || 0 }
    return nb
  })
  return {
    buildings,
    obstacles: (v.obstacles || []).map(o => ({ data: o.data, x: o.x, y: o.y })),
    traps: (v.traps || []).map(t => ({ data: t.data, x: t.x, y: t.y })),
    decos: (v.decos || []).map(d => ({ data: d.data, x: d.x, y: d.y })),
    respawnVars: (v.respawnVars && !Array.isArray(v.respawnVars)) ? v.respawnVars : { secondsFromLastRespawn: 0, respawnSeed: 1529463799, obstacleClearCounter: 0 },
    cooldowns: v.cooldowns || []
  }
}

;(async () => {
  const c = new MongoClient('mongodb://' + dbhost + ':27017')
  await c.connect()
  const col = c.db('MagicDatabase').collection('players')
  const p = await col.findOne({ lowID })
  if (!p) { console.error('player not found: lowID=' + lowID); process.exit(2) }

  let v = parseVillage(p.village)
  if (mapPath) {
    const map = JSON.parse(fs.readFileSync(mapPath, 'utf8'))
    const merged = normalize(map)
    // keep any extra buildings that exist in db but not in map (progress the player made)
    const mapKeys = new Set(map.buildings.map(b => `${b.data}:${b.x},${b.y}`))
    for (const b of (v.buildings || [])) {
      if (!mapKeys.has(`${b.data}:${b.x},${b.y}`)) merged.buildings.push(normalize({ buildings: [b] }).buildings[0])
    }
    v = merged
  } else {
    v = normalize(v)
  }
  const out = JSON.stringify(v)
  console.log(`repaired: buildings=${v.buildings.length} obstacles=${v.obstacles.length} traps=${v.traps.length} decos=${v.decos.length} bytes=${out.length}`)
  if (!dry) {
    await col.updateOne({ lowID }, { $set: { village: out } })
    console.log('SAVED to db (player lowID=' + lowID + ')')
  } else console.log('DRY RUN — nothing saved')
  await c.close()
})().catch(e => { console.error('ERR:' + e.message); process.exit(1) })
