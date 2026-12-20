const PiranhaMessage = require('../../PiranhaMessage')

const Debug = require('../../../Utilities/Debug')

class OutOfSyncMessage extends PiranhaMessage {
  constructor (client) {
    super()
    this.id = 24104
    this.client = client
    this.version = 1
  }

  async encode () {
    Debug.log(this.client, 'SYNC', 'OutOfSync sent - client and server state diverged')
    this.writeInt(0)
    this.writeInt(0)
    this.writeInt(0)
  }
}

module.exports = OutOfSyncMessage