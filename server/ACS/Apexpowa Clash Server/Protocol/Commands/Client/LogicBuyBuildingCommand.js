const AvailableServerCommandMessage = require('../../Messages/Server/AvailableServerCommandMessage')

const Debug = require('../../../Utilities/Debug')

class LogicBuyBuildingCommand {
  async decode (self) {
    this.data = {}

    this.data.BuildingID = self.readInt()
    this.data.Unknown = self.readInt()

    //console.log(this.data)
  }

  async process (self) {
    Debug.log(self.client, 'CMD', `buy building: BuildingID=${this.data.BuildingID} unknown=${this.data.Unknown}`)
    // TODO: Finish upgrade
    
    //await new AvailableServerCommandMessage(this.client).send()
  }
}

module.exports = LogicBuyBuildingCommand