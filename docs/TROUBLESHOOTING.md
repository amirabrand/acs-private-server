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
