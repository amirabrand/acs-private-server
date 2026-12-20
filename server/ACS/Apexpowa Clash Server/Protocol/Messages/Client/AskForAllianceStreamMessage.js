const PiranhaMessage = require('../../PiranhaMessage')
const AllianceStreamMessage = require('../Server/AllianceStreamMessage')
const Debug = require('../../../Utilities/Debug')

class AskForAllianceStreamMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14314
    this.version = 1
  }

  async decode () {}

  async process () {
    const player = this.client.player
    if (!player.inClan) {
      Debug.log(this.client, 'CLAN', 'alliance stream requested but player has no clan')
      return
    }

    try {
      await new AllianceStreamMessage(this.client, player.clan.ClanHighID, player.clan.ClanLowID).send()
    } catch (e) {
      Debug.error(this.client, 'alliance stream', e)
      console.error(e)
    }
  }
}

module.exports = AskForAllianceStreamMessage
