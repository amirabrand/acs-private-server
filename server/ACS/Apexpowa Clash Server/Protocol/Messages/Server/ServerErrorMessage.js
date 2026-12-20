const PiranhaMessage = require('../../PiranhaMessage')

const Debug = require('../../../Utilities/Debug')

class ServerErrorMessage extends PiranhaMessage {
  constructor (client, reason) {
    super()
    this.id = 24115
    this.client = client
    this.version = 1
    this.reason = reason
  }

  async encode () {
    Debug.log(this.client, 'MSG', `ServerErrorMessage sent: "${this.reason}"`)
    this.writeString(this.reason)
  }
}

module.exports = ServerErrorMessage