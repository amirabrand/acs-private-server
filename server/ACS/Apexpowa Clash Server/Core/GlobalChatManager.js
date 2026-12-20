const PlayerManager = require('./PlayerManager')
const GlobalChatLineMessage = require('../Protocol/Messages/Server/GlobalChatLineMessage')
const Debug = require('../Utilities/Debug')

class GlobalChatManager {
  async process(entry) {
    // added debug: global chat broadcast summary
    Debug.log(null, 'CHAT', `broadcasting message from ${entry.name || 'unknown'}: "${String(entry.message || '').slice(0, 60)}"`)
    let delivered = 0
    for (const client of PlayerManager.getAll()) {
      if (!client.player) continue

      await new GlobalChatLineMessage(client, entry).send()
      delivered++
    }
    Debug.log(null, 'CHAT', `delivered global chat to ${delivered} clients`)
  }
}

module.exports = new GlobalChatManager()