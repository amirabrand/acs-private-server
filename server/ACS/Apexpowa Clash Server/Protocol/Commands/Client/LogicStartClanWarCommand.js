const AllianceWarMapDataMessage = require('../../Messages/Server/AllianceWarMapDataMessage')
const AllianceStreamEntryMessage = require('../../Messages/Server/AllianceStreamEntryMessage')

const Debug = require('../../../Utilities/Debug')

class LogicStartClanWarCommand {
  async decode (self) {
    this.data = {}

    this.data.Tick = self.readInt()

    //console.log(this.data)
  }

  async process (self) {
    Debug.log(self.client, 'CMD', 'clan war started by client')
    await new AllianceWarMapDataMessage(self.client).send()
  }
}

module.exports = LogicStartClanWarCommand