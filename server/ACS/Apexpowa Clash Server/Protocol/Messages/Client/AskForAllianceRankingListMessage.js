const PiranhaMessage = require('../../PiranhaMessage')
const AllianceRankingListMessage = require('../Server/AllianceRankingListMessage')
const Debug = require('../../../Utilities/Debug')

class AskForAllianceRankingListMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14401
    this.version = 1
  }

  async decode () {}

  async process () {
    Debug.log(this.client, 'LIST', 'alliance ranking list requested')
    await new AllianceRankingListMessage(this.client).send()
  }
}

module.exports = AskForAllianceRankingListMessage