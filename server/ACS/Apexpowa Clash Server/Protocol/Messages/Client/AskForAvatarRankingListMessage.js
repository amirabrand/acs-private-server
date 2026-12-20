const PiranhaMessage = require('../../PiranhaMessage')
const AvatarRankingListMessage = require('../Server/AvatarRankingListMessage')
const Debug = require('../../../Utilities/Debug')

class AskForAvatarRankingListMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14403
    this.version = 1
  }

  async decode () {}

  async process () {
    Debug.log(this.client, 'LIST', 'avatar ranking list requested')
    await new AvatarRankingListMessage(this.client).send()
  }
}

module.exports = AskForAvatarRankingListMessage