const fs = require('fs')
const path = require('path')
const config = require('../config.json')

/**
  * Debug
  *
  * Central debug/logging helper for ACS.
  *
  * Extends the existing client.log()/console.log() debug output with:
  *   - timestamps and scopes
  *   - optional hex dumps of incoming/outgoing payloads
  *   - optional verbose database / crypto logs
  *   - optional file logging (survives journalctl rotation)
  *
  * Every original debug line stays untouched; this module only ADDS output.
  *
  * Options come from config.json -> Server.DebugOptions (all optional, safe
  * defaults are used when the section is missing):
  *   Timestamps       prefix every debug line with a timestamp (default true)
  *   LogPacketFlow    incoming/outgoing packet logs          (default true)
  *   LogCommands      command logs inside EndClientTurn      (default true)
  *   LogDatabase      database operation logs                (default true)
  *   LogCrypto        RC4 encrypt/decrypt logs, very verbose (default false)
  *   HexDumpIncoming  hex dump of decrypted incoming payloads (default false)
  *   HexDumpOutgoing  hex dump of outgoing payloads           (default false)
  *   HexDumpBytes     bytes per dump shown                    (default 64)
  *   LogToFile        also append debug lines to a log file   (default false)
  *   LogFile          log file path, relative to server dir   (default 'logs/acs-debug.log')
  */
class Debug {
  constructor () {
    this.options = Object.assign({
      Timestamps: true,
      LogPacketFlow: true,
      LogCommands: true,
      LogDatabase: true,
      LogCrypto: false,
      HexDumpIncoming: false,
      HexDumpOutgoing: false,
      HexDumpBytes: 64,
      LogToFile: false,
      LogFile: 'logs/acs-debug.log'
    }, (config.Server && config.Server.DebugOptions) || {})
    this.fileReady = false
    this.fileBroken = false
  }

  /**
   * Master switch. Old behaviour: config.Server.Debug gates every log.
   */
  enabled () {
    return !!config.Server.Debug
  }

  opt (name) {
    return this.options[name]
  }

  stamp () {
    const d = new Date()
    const pad = (n, l = 2) => String(n).padStart(l, '0')
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
  }

  /**
   * Per-connection tag, same policy as client.log(): IP unless StreamerMode.
   */
  tag (client) {
    if (client && client.remoteAddress && !config.Server.StreamerMode) {
      return client.remoteAddress.split(':').slice(-1)[0]
    }
    return 'ACS'
  }

  /**
   * Write one debug line. `client` may be null for server-wide messages.
   */
  log (client, scope, text) {
    if (!this.enabled()) return
    const line = `[${this.stamp()}] [DBG] [${scope}] [${this.tag(client)}] ${text}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Packet flow log (kept alongside the original "Gotcha ... packet!" lines).
   */
  packet (client, direction, id, name, extra) {
    if (!this.enabled() || !this.opt('LogPacketFlow')) return
    const suffix = extra ? ` | ${extra}` : ''
    const line = `[${this.stamp()}] [PKT] [${this.tag(client)}] ${direction} ${id} (${name})${suffix}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Command flow log (EndClientTurn commands).
   */
  command (client, id, name, extra) {
    if (!this.enabled() || !this.opt('LogCommands')) return
    const suffix = extra ? ` | ${extra}` : ''
    const line = `[${this.stamp()}] [CMD] [${this.tag(client)}] ${id} (${name})${suffix}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Database operation log.
   */
  db (client, scope, text) {
    if (!this.enabled() || !this.opt('LogDatabase')) return
    const line = `[${this.stamp()}] [DB ] [${this.tag(client)}] [${scope}] ${text}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Crypto log (RC4 encrypt/decrypt), very verbose - off by default.
   */
  crypto (client, text) {
    if (!this.enabled() || !this.opt('LogCrypto')) return
    const line = `[${this.stamp()}] [CRP] [${this.tag(client)}] ${text}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Error log with stack. Never swallows: callers still handle/rethrow.
   */
  error (client, scope, error) {
    if (!this.enabled()) return
    const message = error && error.stack ? error.stack : String(error)
    const line = `[${this.stamp()}] [ERR] [${this.tag(client)}] [${scope}] ${message}`
    console.log(line)
    this.writeFile(line)
  }

  /**
   * Hex + ASCII dump of a Buffer, e.g.
   *   00000000  48 65 6c 6c 6f 20 41 43 53 | Hello ACS
   */
  hexDump (client, label, buffer) {
    if (!this.enabled()) return
    if (!this.opt('HexDumpIncoming') && !this.opt('HexDumpOutgoing')) return
    const max = Math.max(0, this.opt('HexDumpBytes') | 0)
    const view = buffer.subarray(0, max)
    const truncated = buffer.length > view.length ? ` (first ${view.length} of ${buffer.length} bytes)` : ''
    this.log(client, 'HEX', `${label} len=${buffer.length}${truncated}`)
    for (let i = 0; i < view.length; i += 16) {
      const row = view.subarray(i, i + 16)
      let hex = ''
      let ascii = ''
      for (const byte of row) {
        hex += byte.toString(16).padStart(2, '0') + ' '
        ascii += byte >= 0x20 && byte <= 0x7E ? String.fromCharCode(byte) : '.'
      }
      this.log(client, 'HEX', `  ${i.toString(16).padStart(8, '0')}  ${hex.padEnd(48)} | ${ascii}`)
    }
  }

  /**
   * Append a line to the configured log file (lazily created).
   */
  writeFile (line) {
    if (!this.opt('LogToFile') || this.fileBroken) return
    try {
      const file = path.resolve(__dirname, '..', this.opt('LogFile'))
      if (!this.fileReady) {
        fs.mkdirSync(path.dirname(file), { recursive: true })
        this.fileReady = true
      }
      fs.appendFileSync(file, line + '\n')
    } catch (error) {
      this.fileBroken = true
      console.log(`[DBG] Log file disabled: ${error.message}`)
    }
  }
}

module.exports = new Debug()
