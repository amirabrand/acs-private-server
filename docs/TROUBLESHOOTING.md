# Troubleshooting ??? the crash chain we fixed

## Symptom
APK installs but crashes instantly on launch (Android 16 device).

## Diagnosis method
```bash
adb logcat -c
adb shell am start -n com.supercell.clashofclans/.GameApp
adb logcat -d -b crash
```

## Crash #1 ??? Apache HTTP removed (Android 9+)
```
java.lang.NoClassDefFoundError: Lorg/apache/http/params/BasicHttpParams;
  at com.supercell.titan.bl.d
Caused by: java.lang.ClassNotFoundException: org.apache.http.params.BasicHttpParams
```
Apache HTTP client was removed from the platform in API 28. It is only added back
to the classpath for apps declaring `targetSdkVersion <= 27`.
**Fix:** targetSdkVersion 19 ??? 24 (24 is the minimum accepted by Android 15/16).

## Crash #2 ??? implicit service intent (appeared after fixing #1)
```
java.lang.RuntimeException: Unable to start activity ...GameApp
Caused by: java.lang.IllegalArgumentException: Service Intent must be explicit:
  Intent { act=com.android.vending.billing.InAppBillingService.BIND }
  at com.supercell.titan.GameApp.onCreate
```
Since API 21, `bindService()` throws for implicit intents when the calling app
targets API 21+. The 2016 code creates `Intent("com.android.vending.billing.InAppBillingService.BIND")`
with no component/package.
**Fix:** smali patch ??? insert before bindService:
```smali
const-string v1, "com.android.vending"
invoke-virtual {v0, v1}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;
```
in `com/supercell/titan/bq.smali`, `com/google/android/gms/internal/au.smali`,
`com/google/android/gms/internal/ax.smali`.

## Why not targetSdk 19 (revert)?
Android 14 blocks installs with targetSdk < 23 (Android 15/16: < 24).
targetSdk 24 is the sweet spot: installs everywhere modern AND keeps the legacy
classpath + relaxed hidden-API access that this 2016 client needs.

## Server-side checklist when "client disconnects immediately"
```bash
systemctl status acs mongod
journalctl -u acs -n 50        # look for 'Gotcha <id> packet!' lines
ss -tlnp | grep 9339           # gateway listening on 0.0.0.0?
# from outside: Test-NetConnection <ip> -Port 9339
```

---

# Single-player (goblin) campaign ??? 150 stages

## Symptom A: every stage loads the same map
`Logic/ClientHome.js` (case 1 / goblin) ignored the requested stage and always sent
`Gamefiles/level/tutorial_npc.json`. Stages 2..150 therefore all looked like the tutorial.
**Fix:** resolve the map through `Gamefiles/csv/npcs.csv` (row = npcId - 17000000, column
`LevelFile`), see `Core/Npcs.js` + `acs-overrides/Logic/ClientHome.js`.

Note the client sends `levelID = 17000000 + stageNumber` (17000049 = stage 49).

## Symptom B: map opens but troops cannot be placed / game crashes
The server answer to `AttackNpcMessage (14134)` must be message **24133** with this layout
(read out of the client's `libg.so` by the Git12345Me fork):

```
INT  0                 passed time
STR   village JSON     the npc map (the game wraps it in the usual 0x28-byte home object)
      avatar           ClientAvatar of the attacker (army, spells, heroes)
INT  0                 layout A: base int ...
INT  levelID           ... then the npc data id (17xxxxxx)
```
Layout B (`INT levelID`, `BYTE 0`) is the older C# server's shape; switch with
`config.json -> Npc.Layout = "B"`.

Pitfalls found while testing:
* Answering with 24113 + ClientHome wrapper opened the map but left the battle state
  broken (troops could not be deployed).
* `writeBoolean()` in this ByteStream is **bit-packed** (it writes one single bit/byte);
  using it where the client reads an INT misaligns the rest of the packet and the client
  dies with `SIGSEGV` inside `libg.so` (native, GLThread) on the next frame.

## Step files
Only `npc1.json ??? npc48.json` ship with ACS. Stages above 48 fall back to the tutorial
map so the button always works; drop the real files in `Gamefiles/level/npcN.json` and
they are picked up automatically (no code change, `Npcs.home` just reads the csv row).

## Reinstalling the fix on another machine
```bash
sudo bash server/install-npc-campaign.sh "/root/ACS/Apexpowa Clash Server"
```
