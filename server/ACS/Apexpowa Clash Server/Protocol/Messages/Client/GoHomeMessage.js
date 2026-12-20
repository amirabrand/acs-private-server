const PiranhaMessage = require('../../PiranhaMessage')
const OwnHomeDataMessage = require('../Server/OwnHomeDataMessage')
const Debug = require('../../../Utilities/Debug')

class GoHomeMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14101
    this.version = 1
  }

  async decode () {}

  async process () {
    Debug.log(this.client, 'HOME', 'go home requested')
    await new OwnHomeDataMessage(this.client).send()
  }
}

module.exports = GoHomeMessage