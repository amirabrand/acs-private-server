# ACS Private Server ??? Clash of Clans 6.253.5

????????????????????? ???????? ???????? ?????????? Clash of Clans (???????? ???????????? 6.253.5) + ???????? ???????????? ????????????? ?? ??????????????.

A complete setup for running a Clash of Clans private server (client 6.253.5) and
building a patched, properly-signed Android client that works on modern Android
(14/15/16) devices.

## Architecture

```
Phone (ACS client)  --TCP 9339-->  ACS Node.js server  -->  MongoDB (accounts/villages)
Download page      --HTTP 80 -->   /srv/dl/*.apk (python http.server, systemd)
```

## Repository layout

```
????????? server/
???   ????????? setup-server.sh        # one-shot install on fresh Ubuntu 24.04 (node, mongo, services)
???   ????????? acs.service            # systemd unit: game server (port 9339)
???   ????????? apk-download.service   # systemd unit: APK download HTTP server (port 80)
???   ????????? config-server.json     # ACS server config template
???   ????????? config-proxy.json      # ACS proxy config template (optional)
????????? client/
???   ????????? build.sh               # FULL pipeline: official apk -> patched & signed client
???   ????????? build_client.py        # libg.so IP patch + targetSdk 19->24 + zip rebuild
???   ????????? patch_smali.py         # billing bindService setPackage fix (Android 5+)
???   ????????? Asm.java               # smali -> dex assembler (dexlib2 via apktool jar)
????????? tools/
???   ????????? install-tools.sh       # installs java/apktool/uber-apk-signer
???   ????????? check_v1_signature.py  # JAR v1 signature consistency checker
???   ????????? inspect_v2_signature.py# APK v2/v3 signature block inspector
???   ????????? dump_manifest.py       # binary AndroidManifest.xml parser
????????? docs/
    ????????? TROUBLESHOOTING.md     # crash chain we hit and how each was fixed
```

## Upstream source (git submodule)

The full upstream [Apexpowa/ACS](https://github.com/Apexpowa/ACS) source lives in this repo in two places:

- `server/ACS/` — the vendored copy with this repo's full debug instrumentation applied on top (this is what `setup-server.sh` installs).
- `server/ACS-upstream/` — a git submodule pinned to the upstream commit the vendored copy is based on (`262706e`), carrying the complete upstream git history.

The vendored copy was verified file-by-file against upstream `262706e` (185/185 files identical) before instrumentation.

When upstream publishes new commits, pull them while keeping every debug line:

```bash
bash server/sync-upstream.sh
```

The script fetches the new upstream commit and 3-way-merges each changed server/proxy file (base = pinned upstream commit, ours = `server/ACS`, theirs = new upstream). Clean merges are written automatically, brand-new upstream files are added, and any file whose upstream changes overlap the instrumentation is left untouched with a `<file>.upstream-new` copy next to it for manual resolution. It then re-pins the submodule; review, run `node --check` on the merged files, commit and push.

## Quick start (server)

```bash
git clone --recursive https://github.com/<you>/acs-private-server.git
cd acs-private-server
sudo bash server/setup-server.sh
```

## Build the client

```bash
sudo bash client/build.sh <SERVER_IP> v5
# -> http://<SERVER_IP>/acs-client-v5.apk
```

The pipeline: downloads the official Apexpowa client ??? decodes with apktool ???
patches smali (billing fix) ??? assembles dex ??? patches libg.so (game hostnames ???
your server IP) ??? bumps targetSdk 19???24 ??? re-zips ??? signs (v1+v2+v3, zipaligned).

## Client fixes included (why the official client crashes on new Android)

| Crash | Cause | Fix |
|---|---|---|
| `NoClassDefFoundError: org.apache.http.params.BasicHttpParams` | Apache HTTP removed in Android 9; only present for targetSdk ??? 27 | targetSdk 19 ??? **24** |
| `IllegalArgumentException: Service Intent must be explicit` | implicit bindService banned for targetSdk ??? 21 | `setPackage("com.android.vending")` in 3 classes |
| targetSdk < 23 blocked on Android 14+ | Play Installer rule | targetSdk 24 satisfies Android 14/15/16 |

Tested on: Redmi Note 13 Pro (23090RA98G), Android 16 ??? installs, runs, connects, plays.

## Disclaimer

Educational purposes only. Not affiliated with Supercell. See upstream project:
https://github.com/Apexpowa/ACS

## Server-side gameplay patches (this repo)

| Feature | File | Why |
|---|---|---|
| 150-stage goblin campaign | `server/install-npc-campaign.sh` (+ `acs-overrides/`) | ACS always sent the tutorial map and the wrong NPC-attack packet (24113) ??? the map opened but troops could not be placed |
| Multiplayer matchmaking | `server/seed-enemies.sh` | `getRandomPlayer` samples the `players` collection; with one account it logs *No enemies found!* and no enemy base is loaded |
| Account saving | built into ACS | every logic command calls `player.save()`; verify with `db.players.findOne()` |

## Diagnostics used here
* `adb logcat -d -b crash` ??? the Android client crash (`libg.so` SIGSEGV / apache-http)
* `adb logcat -c && adb shell am start -n com.supercell.clashofclans/.GameApp`
* `journalctl -u acs -f` ??? every packet/command the server receives

## Debugging (full instrumentation)

The complete upstream ACS source is now vendored at `server/ACS/` and fully
debug-instrumented **without removing any of the original Apexpowa/ACS debug
output** (all 93 original log lines kept). Added on top:

- central logger `Utilities/Debug.js` (`[DBG] [PKT] [CMD] [DB ] [CRP] [ERR] [HEX]` tags, timestamps, streamer-mode aware)
- per-packet flow logs with size/version, optional hex dumps (incoming + outgoing)
- guarded RC4 decrypt / encode with clear errors instead of silent crashes
- database op logs (players, clans, matchmaking), login/auth logs
- logs in every gameplay command (26 commands) and every stateful client message
- optional file logging (`Server.DebugOptions.LogToFile` -> `logs/acs-debug.log`)
- same debug lines added to `acs-overrides/` copies so `install-npc-campaign.sh` does not wipe them
- proxy: per-packet sizes (`C->S` / `S->C`) + optional hex dump via `ProxyDebugOptions`

Options live in `config.json -> Server.DebugOptions` (all optional; see
`server/config-server.json`). Full guide: **[docs/DEBUGGING.md](docs/DEBUGGING.md)**.

```bash
journalctl -u acs -f                 # live debug stream
journalctl -u acs -f | grep '\[ERR\]'   # errors only
```
