const PiranhaMessage = require('../../PiranhaMessage')
const JoinableAlliancesListMessage = require('../Server/JoinableAlliancesListMessage')
const Debug = require('../../../Utilities/Debug')

class AskForJoinableAlliancesListMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14303
    this.version = 1
  }

  async decode () {}

  async process () {
    Debug.log(this.client, 'LIST', 'joinable alliances list requested')
    await new JoinableAlliancesListMessage(this.client).send()
  }
}

module.exports = AskForJoinableAlliancesListMessage