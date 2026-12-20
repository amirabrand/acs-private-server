const PiranhaMessage = require('../../PiranhaMessage')
const ClientHome = require('../../../Logic/ClientHome')
const ClientAvatar = require('../../../Logic/ClientAvatar')

const Debug = require('../../../Utilities/Debug')

class VisitedHomeDataMessage extends PiranhaMessage {
  constructor (client, player) {
    super()
    this.id = 24113
    this.client = client
    this.version = 1
    this.player = player
  }

  async encode () {
    Debug.log(this.client, 'VISIT', `visited home sent: lowID=${this.player.lowID} name="${this.player.name || ''}"`)
    this.writeInt(0)
    new ClientHome().encode(this, this.player, 0)
    await new ClientAvatar().encode(this, this.player)
    this.writeByte(1)
    await new ClientAvatar().encode(this, this.client.player)
  }
}

module.exports = VisitedHomeDataMessage