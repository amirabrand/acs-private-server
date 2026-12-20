const OutOfSyncMessage = require('../../Messages/Server/OutOfSyncMessage')

const Debug = require('../../../Utilities/Debug')

class LogicEditModeShownCommand {
  async decode (self) {}

  async process (self) {
    Debug.log(self.client, 'CMD', 'edit mode shown')
    //await new OutOfSyncMessage(self.client).send()
  }
}

module.exports = LogicEditModeShownCommand