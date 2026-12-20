const PiranhaMessage = require('../../PiranhaMessage')
const LeaveAllianceOkMessage = require('../Server/LeaveAllianceOkMessage')
const OutOfSyncMessage = require('../Server/OutOfSyncMessage')
const Debug = require('../../../Utilities/Debug')

class LeaveAllianceMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14308
    this.version = 1
  }

  async decode () {}

  async process () {
    const player = this.client.player
    const db = this.client.mongoose

    if (!player.inClan) {
      await new OutOfSyncMessage(this.client).send() // Not in a clan
      return
    }

    try {
      await new LeaveAllianceOkMessage(this.client).send()
      await db.leaveClan(player)
    } catch (e) {
      Debug.error(this.client, 'leave alliance', e)
      console.error(e)
      await new OutOfSyncMessage(this.client).send()
    }
  }
}

module.exports = LeaveAllianceMessage