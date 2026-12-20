const Debug = require('../../../Utilities/Debug')

class LogicCommandFailed {
  async decode (self) {}

  async process (self) {
    Debug.log(self.client, 'CMD', 'client reported a failed command')
    self.writeInt(0) // FailedCommandType
  }
}

module.exports = LogicCommandFailed