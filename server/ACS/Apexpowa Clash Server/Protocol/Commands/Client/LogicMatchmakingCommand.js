const EnemyHomeDataMessage = require('../../Messages/Server/EnemyHomeDataMessage')

const Debug = require('../../../Utilities/Debug')

class LogicMatchmakingCommand {
  async decode (self) {}

  async process (self) {
    await new Promise(resolve => {
      self.client.mongoose.getRandomPlayer(
        self.client.player.lowID,
        (err, enemy) => {
          if (!enemy) {
            console.log("No enemies found!")
            Debug.db(self.client, 'matchmaking', 'no enemy found - is the players collection empty? (see server/seed-enemies.sh)')
            resolve()
            return
          }

          Debug.db(self.client, 'matchmaking', `enemy found: lowID=${enemy.lowID} name="${enemy.name || ''}" trophies=${enemy.trophies}`)
          new EnemyHomeDataMessage(self.client, enemy).send()

          resolve()
        }
      )
    })
  }
}

module.exports = LogicMatchmakingCommand