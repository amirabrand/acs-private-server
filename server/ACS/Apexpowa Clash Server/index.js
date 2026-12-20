console.clear()

const net = require('net')
const { execSync } = require('child_process')
const os = require('os')
const MessageFactory = require('./Protocol/MessageFactory')
const server = new net.Server()
const Messages = new MessageFactory()
const config = require('./config.json')
const PORT = config.Server.Port

const Crypto = require("./Crypto")
const Debug = require('./Utilities/Debug')

async function processPackets (client) {
  while (client.receiveBuffer.length >= 7) {
    const payloadLength = client.receiveBuffer.readUIntBE(2, 3)
    const packetLength = 7 + payloadLength

    if (client.receiveBuffer.length < packetLength) return

    const packet = client.receiveBuffer.subarray(0, packetLength)
    client.receiveBuffer = client.receiveBuffer.subarray(packetLength)

    const message = {
      id: packet.readUInt16BE(0),
      len: payloadLength,
      version: packet.readUInt16BE(5),
      payload: packet.subarray(7),
      client,
    }

    // added debug: guard the RC4 stream - report broken crypto instead of dying silently
    try {
      message.payload = client.crypto.decrypt(message.payload)
    } catch (decryptError) {
      Debug.error(client, 'decrypt', decryptError)
      Debug.log(client, 'PKT', `RC4 decrypt failed for packet ${message.id} (len=${message.len}) - continuing with empty payload`)
      message.payload = Buffer.alloc(0)
    }

    // added debug: packet flow with size/version (next to the original "Gotcha" log)
    const PacketHandler = Messages.handle(message.id)
    Debug.packet(client, 'IN ', message.id, PacketHandler ? PacketHandler.name : 'UNKNOWN', `len=${message.len} ver=${message.version}`)
    Debug.hexDump(client, `IN payload ${message.id}`, message.payload)

    if (client.packets.indexOf(String(message.id)) !== -1) {
      try {
        const messagePacket = new (Messages.handle(message.id))(message.payload, client)

        if (config.Server.Debug) {
          client.log(`Gotcha ${message.id} (${messagePacket.constructor.name}) packet! `)
        }

        client.processQueue = client.processQueue
          .then(() => messagePacket.decode())
          .then(() => messagePacket.process())
          .catch(error => {
            Debug.error(client, `process ${message.id}`, error)
            console.log(error)
          })
      } catch (e) {
        Debug.error(client, `dispatch ${message.id}`, e)
        console.log(e)
      }
    } else if (message.id > 10099) {
      client.log(`Gotcha undefined ${message.id} packet!`)
      Debug.log(client, 'PKT', `unknown packet id=${message.id} len=${message.len} ver=${message.version}`)
      Debug.hexDump(client, `UNKNOWN packet ${message.id}`, message.payload)
    }
  }
}

let mongooseInstance = require('./Database/mongoose')
mongooseInstance = new mongooseInstance()

const PlayerManager = require('./Core/PlayerManager')

server.on('connection', async (client) => {
  PlayerManager.add(client)
  
  client.setNoDelay(true)
  client.log = function (text) {
    if (config.Server.Debug) {
      if (config.Server.StreamerMode) {
        return console.log(`[ACS]    ${text}`)
      } else {
        return console.log(`[${this.remoteAddress.split(':').slice(-1)}]    ${text}`)
      }
    }
  }

  client.log('A wild connection appeared!')
  Debug.log(client, 'NET', `new connection - total clients: ${PlayerManager.getAll().size}`)
  client.crypto = new Crypto()
  client.mongoose = mongooseInstance
  client.packets = Messages.getPackets()
  client.receiveBuffer = Buffer.alloc(0)
  client.packetQueue = Promise.resolve()
  client.processQueue = Promise.resolve()

  client.on('data', (data) => {
    client.receiveBuffer = Buffer.concat([client.receiveBuffer, data])
    client.packetQueue = client.packetQueue
      .then(() => processPackets(client))
      .catch(error => console.log(error))
  })

  client.on('end', async () => {
    PlayerManager.remove(client)
    Debug.log(client, 'NET', `client disconnected - remaining clients: ${PlayerManager.getAll().size}`)
    return client.log('Client disconnected.')
  })

  client.on('error', async error => {
    try {
      PlayerManager.remove(client)
      client.log('A wild error!')
      Debug.error(client, 'socket', error)
      console.log(error)
      client.destroy()
    } catch (e) { }
  })
})

// https://patorjk.com/software/taag/#p=display&f=Bloody&t=ACS&x=none&v=4&h=4&w=80&we=false
console.log(`
 ▄▄▄       ▄████▄    ██████ 
▒████▄    ▒██▀ ▀█  ▒██    ▒ 
▒██  ▀█▄  ▒▓█    ▄ ░ ▓██▄   
░██▄▄▄▄██ ▒▓▓▄ ▄██▒  ▒   ██▒
 ▓█   ▓██▒▒ ▓███▀ ░▒██████▒▒
 ▒▒   ▓▒█░░ ░▒ ▒  ░▒ ▒▓▒ ▒ ░
  ▒   ▒▒ ░  ░  ▒   ░ ░▒  ░ ░
  ░   ▒   ░        ░  ░  ░  
      ░  ░░ ░            ░  
          ░                 
`)
console.log("This program is made by the Apexpowa team.")
console.log(`You can find the source at https://github.com/Apexpowa/ACS !`)
console.log(`Don't forget to visit https://github.com/Apexpowa/ACS daily for updates!`)
console.log()
console.log(`ACS ${config.Server.Versions} is now starting...`)
if (config.Server.Debug) {
  console.log(`[DBG] debug enabled - options: ${JSON.stringify(Debug.options)}`)
}
mongooseInstance.connect(isSuccess => {
  if (isSuccess) {
    server.once('listening', () => {
        console.log(`Gateway started on port ${PORT}!`)
        console.log(`Server started successfully, Let's play Clash of Clans!`)
        Debug.db(null, 'connect', `database ok - host=${config.Database.Host} db=${config.Database.Name}`)
        Debug.log(null, 'NET', `listening on port ${PORT} - debug=${config.Server.Debug} streamerMode=${config.Server.StreamerMode}`)
    })
    server.listen(PORT)
  }
  else {
    Debug.db(null, 'connect', `database FAILED - host=${config.Database.Host} db=${config.Database.Name}`)
    console.log("[SERVER]    Server didn't start because of a database problem.")
  }
})

process.on("uncaughtException", e => console.log(e))

process.on("unhandledRejection", e => console.log(e))
