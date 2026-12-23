const PiranhaMessage = require('../../PiranhaMessage')
const ClientHome = require('../../../Logic/ClientHome')
const ClientAvatar = require('../../../Logic/ClientAvatar')

class EnemyHomeDataMessage extends PiranhaMessage {
  constructor (client, enemy) {
    super()
    this.id = 24107
    this.client = client
    this.version = 1
    this.enemy = enemy
  }

  async encode () {
    // 6.253 client structure:
    // int1 = stream counter (sub-tick / timestamp seconds, seen as 0..N)
    // [home(enemy)][avatar(enemy)][avatar(self)]
    // int2 = 0 (NpcID / replay progress marker)
    // byte = 0
    const ts = Math.floor(Date.now() / 1000) % 100000
    this.writeInt(ts)

    // enemy village block
    {
      new ClientHome().encode(this, this.enemy, 0)
      await new ClientAvatar().encode(this, this.enemy)
    }

    // own avatar block
    await new ClientAvatar().encode(this, this.client.player)

    this.writeInt(0)
    this.writeByte(0)
  }
}

module.exports = EnemyHomeDataMessage
