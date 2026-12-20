const fs = require('fs')

class MessageFactory {
  constructor () {
    this.packets = {}

    fs.readdir('./Protocol/Messages/Client', (err, files) => {
      if (err)console.log(err)
      files.forEach(e => {
        try{
          const Packet = require(`./Messages/Client/${e.replace('.js', '')}`)
          const packetClass = new Packet()

          this.packets[packetClass.id] = Packet
        }catch(err){
          console.log(`[SERVER] >> A wild error while initializing "${e.replace(".js", "")}" packet!`)
          console.log(err)
        }
      })
      // added debug: how many packet types got registered
      console.log(`[SERVER] >> Registered ${Object.keys(this.packets).length} packet types (${files.length} files scanned)`)
    })
  }

  handle (id) {
    return this.packets[id]
  }

  getPackets () {
    return Object.keys(this.packets)
  }
}

module.exports = MessageFactory
