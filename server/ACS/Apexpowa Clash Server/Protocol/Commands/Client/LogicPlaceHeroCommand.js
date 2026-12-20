const Debug = require('../../../Utilities/Debug')

class LogicPlaceHeroCommand {
  async decode (self) {
    this.data = {}

    this.data.PositionX = self.readInt()
    this.data.PositionY = self.readInt()
    this.data.HeroID = self.readInt()
    this.data.Unknown = self.readInt()

    //console.log(this.data)
  }

  async process (self) {
    Debug.log(self.client, 'CMD', `place hero: HeroID=${this.data.HeroID} pos=(${this.data.PositionX},${this.data.PositionY})`)
  }
}

module.exports = LogicPlaceHeroCommand