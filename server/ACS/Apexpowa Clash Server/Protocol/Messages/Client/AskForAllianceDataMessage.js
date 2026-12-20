const PiranhaMessage = require('../../PiranhaMessage')
const AllianceDataMessage = require('../Server/AllianceDataMessage')
const Debug = require('../../../Utilities/Debug')

class AskForAllianceDataMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14302
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.AllianceId = this.readLong()

    //console.log(this.data)
  }

  async process () {
    Debug.log(this.client, 'CLAN', `alliance data requested: id=${JSON.stringify(this.data.AllianceId)}`)
    await new AllianceDataMessage(this.client, this.data.AllianceId).send()
  }
}

module.exports = AskForAllianceDataMessage