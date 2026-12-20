const fs = require('fs')
const LogicBase = require('./LogicBase')
const Debug = require('../Utilities/Debug')

const startingHome = JSON.parse(fs.readFileSync('Gamefiles/level/starting_home.json', 'utf8'))
const goblinHome = JSON.parse(fs.readFileSync('Gamefiles/level/tutorial_npc.json', 'utf8'))

let Npcs = null
try { Npcs = require('../Core/Npcs') } catch (e) { console.log('[Home] Npcs module unavailable:', e.message) }

class ClientHome {
  async encode (self, player, type, levelID) {
    switch (type) {
      case 0: // Normal
        new LogicBase().encode(self)
        self.writeLong(player.highID, player.lowID) // HighID, LowID
        if (player.village == '') {
          player.village = JSON.stringify(startingHome)
          self.writeString(player.village)
          player.markModified('village') // HomeJSON
          Debug.log(self.client, 'HOME', `new village created for lowID=${player.lowID}`)
        }
        else {
          self.writeString(player.village) // HomeJSON
          Debug.log(self.client, 'HOME', `village loaded for lowID=${player.lowID}`)
        }
        if (player.highID === self.client.player.highID && player.lowID === self.client.player.lowID) {
          const shieldDurationSeconds = Math.max(0, Math.floor(((player.shieldDurationSeconds || 0) - Date.now()) / 1000))
          self.writeInt(shieldDurationSeconds) // ShieldDurationSeconds
          Debug.log(self.client, 'HOME', `shield remaining: ${shieldDurationSeconds}s`)
          player.markModified('shieldDurationSeconds')
          player.save()
        } else {
          self.writeInt(0) // ShieldDurationSeconds
        }
        self.writeInt(player.guardDurationSeconds) // GuardDurationSeconds
        self.writeInt(player.personalDurationSeconds) // PersonalDurationSeconds
        break

      case 1: // Goblin / NPC
        new LogicBase().encode(self)
        self.writeLong(0, 0) // HighID, LowID
        let npcHome = null
        try {
          if (Npcs) npcHome = Npcs.home(levelID)
        } catch (e) { console.log('[Home] npc load error:', e.message) }
        if (!npcHome) npcHome = goblinHome
        self.writeString(JSON.stringify(npcHome)) // HomeJSON
        self.writeInt(0) // ShieldDurationSeconds
        self.writeInt(0) // GuardDurationSeconds
        self.writeInt(0) // PersonalDurationSeconds
        break
    }
  }
}

module.exports = ClientHome
