#!/usr/bin/env node
// Account Seed/Reset — create or reset a player account with a custom map
// Usage: node account-seed.js <dbhost> <lowID> <token> <name> [--map <mapJson>] [--starter]
// The token must match what the client sends in LoginMessage (26-28 hex chars),
// otherwise the server creates a duplicate account on next login.
const { MongoClient } = require(process.env.ACS_HOME ? process.env.ACS_HOME + '/node_modules/mongodb' : '/root/ACS/Apexpowa Clash Server/node_modules/mongodb')
const fs = require('fs')

const [dbhost, lowID, token, name] = process.argv.slice(2)
const mapIdx = process.argv.indexOf('--map')
const mapPath = mapIdx > -1 ? process.argv[mapIdx + 1] : null
const starter = process.argv.includes('--starter')
if (!dbhost || !lowID || !token || !name) {
  console.error('usage: node account-seed.js <dbhost> <lowID> <token> <name> [--map <mapJson>] [--starter]')
  process.exit(2)
}

function buildStarter () {
  // mirrors Gamefiles/level/starting_home.json — known-good format
  return {
    buildings: [
      { data: 1000001, lvl: 0, x: 21, y: 20 },
      { data: 1000004, lvl: 0, x: 20, y: 16, res_time: 8992 },
      { data: 1000000, lvl: 0, x: 26, y: 19, units: [], storage_type: 0 },
      { data: 1000015, lvl: 0, x: 18, y: 20 },
      { data: 1000014, lvl: 0, locked: true, x: 25, y: 32 }
    ],
    obstacles: [
      { data: 8000007, x: 5, y: 13 }, { data: 8000007, x: 15, y: 29 }, { data: 8000008, x: 7, y: 7 },
      { data: 8000005, x: 29, y: 4 }, { data: 8000006, x: 15, y: 37 }, { data: 8000000, x: 20, y: 4 },
      { data: 8000008, x: 15, y: 22 }, { data: 8000005, x: 37, y: 18 }, { data: 8000007, x: 6, y: 4 },
      { data: 8000003, x: 26, y: 10 }, { data: 8000004, x: 21, y: 9 }, { data: 8000008, x: 32, y: 21 },
      { data: 8000005, x: 20, y: 36 }, { data: 8000003, x: 29, y: 34 }, { data: 8000005, x: 5, y: 29 },
      { data: 8000005, x: 8, y: 10 }, { data: 8000005, x: 5, y: 17 }, { data: 8000002, x: 4, y: 33 },
      { data: 8000002, x: 5, y: 21 }, { data: 8000002, x: 10, y: 32 }, { data: 8000008, x: 5, y: 37 },
      { data: 8000001, x: 9, y: 4 }, { data: 8000001, x: 13, y: 31 }, { data: 8000001, x: 7, y: 35 },
      { data: 8000007, x: 4, y: 9 }, { data: 8000004, x: 9, y: 23 }, { data: 8000004, x: 6, y: 26 },
      { data: 8000003, x: 35, y: 21 }, { data: 8000005, x: 32, y: 28 }, { data: 8000005, x: 34, y: 13 },
      { data: 8000001, x: 14, y: 18 }, { data: 8000001, x: 35, y: 5 }, { data: 8000012, x: 24, y: 30 },
      { data: 8000012, x: 31, y: 10 }, { data: 8000010, x: 26, y: 38 }, { data: 8000010, x: 14, y: 5 },
      { data: 8000013, x: 34, y: 33 }, { data: 8000013, x: 13, y: 9 }, { data: 8000014, x: 10, y: 17 },
      { data: 8000014, x: 24, y: 7 }, { data: 8000006, x: 36, y: 26 }, { data: 8000011, x: 23, y: 34 },
      { data: 8000011, x: 24, y: 37 }, { data: 8000000, x: 27, y: 35 }, { data: 8000000, x: 25, y: 35 },
      { data: 8000000, x: 26, y: 30 }, { data: 8000007, x: 23, y: 32 }, { data: 8000001, x: 28, y: 31 },
      { data: 8000014, x: 28, y: 29 }
    ],
    traps: [], decos: [],
    respawnVars: { secondsFromLastRespawn: 0, respawnSeed: 1529463799, obstacleClearCounter: 0 },
    cooldowns: []
  }
}

;(async () => {
  const c = new MongoClient('mongodb://' + dbhost + ':27017')
  await c.connect()
  const col = c.db('MagicDatabase').collection('players')

  let village
  if (mapPath) {
    const map = JSON.parse(fs.readFileSync(mapPath, 'utf8'))
    const buildings = map.buildings.map(b => {
      const nb = { data: b.data, lvl: b.lvl || 0, x: b.x, y: b.y }
      if (b.data === 1000002 || b.data === 1000004) nb.res_time = 0
      if (b.data === 1000000) { nb.units = []; nb.storage_type = 0 }
      return nb
    })
    village = {
      buildings,
      obstacles: map.obstacles || [], traps: map.traps || [], decos: map.decos || [],
      respawnVars: { secondsFromLastRespawn: 0, respawnSeed: 1529463799, obstacleClearCounter: 0 },
      cooldowns: []
    }
  } else {
    village = buildStarter()
  }

  const army = []
  for (let u = 4000000; u <= 4000007; u++) army.push({ unitID: u, count: 20 })

  const doc = {
    highID: 0, lowID: Number(lowID), token, name, nameChangesCount: 1,
    village: JSON.stringify(village), facebookID: null,
    trophies: 0, highestTrophies: 0, shieldDurationSeconds: 0, guardDurationSeconds: 0,
    personalDurationSeconds: 0, attackRating: 0, attackKFactor: 0, cumulativePurchasedDiamonds: 0,
    attackWinCount: 0, attackLoseCount: 0, defendWinCount: 0, defendLoseCount: 0,
    allianceCastleGold: 0, allianceCastleMana: 0, allianceCastleDarkMana: 0,
    league: 0, level: 1, xpPoints: 0, gold: 1000000, mana: 1000000, darkMana: 10000,
    diamonds: 50000, victories: 0, tutorialSteps: 35, heroes: 0, inClan: 0,
    clan: { ClanHighID: 0, ClanLowID: 1, ClanRole: 0 },
    army: starter ? [] : army, spells: []
  }

  await col.updateOne({ lowID: Number(lowID) }, { $set: doc }, { upsert: true })
  console.log(`SEEDED lowID=${lowID} name=${name} buildings=${JSON.parse(doc.village).buildings.length} army=${doc.army.length} tokenLen=${token.length}`)
  console.log('NOTE: make sure no other player rows share this token (duplicates cause login matching issues).')
  await c.close()
})().catch(e => { console.error('ERR:' + e.message); process.exit(1) })
