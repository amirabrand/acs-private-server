const PiranhaMessage = require('../../PiranhaMessage')
const AvatarLocalRankingListMessage = require('../Server/AvatarLocalRankingListMessage')
const Debug = require('../../../Utilities/Debug')

class AskForAvatarLocalRankingListMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14404
    this.version = 1
  }

  async decode () {}

  async process () {
    Debug.log(this.client, 'LIST', 'local avatar ranking list requested')
    await new AvatarLocalRankingListMessage(this.client).send()
  }
}

module.exports = AskForAvatarLocalRankingListMessage