const LeaguePlayersMessage = require('../../Messages/Server/LeaguePlayersMessage')

const Debug = require('../../../Utilities/Debug')

class LogicLeagueNotificationsSeenCommand {
  async decode (self) {}

  async process (self) {
    Debug.log(self.client, 'CMD', 'league notifications seen -> sending league players')
    await new LeaguePlayersMessage(self.client).send()
  }
}

module.exports = LogicLeagueNotificationsSeenCommand