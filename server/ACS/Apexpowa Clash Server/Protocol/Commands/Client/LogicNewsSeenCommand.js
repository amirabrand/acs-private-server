const Debug = require('../../../Utilities/Debug')

class LogicNewsSeenCommand {
  async decode (self) {}

  async process (self) {
    Debug.log(self.client, 'CMD', 'news marked seen')
  }
}

module.exports = LogicNewsSeenCommand