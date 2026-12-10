#!/usr/bin/env python3
"""Make InAppBillingService bindService intent explicit (Android 5+ fix).

Android 5.0+ throws IllegalArgumentException for implicit service intents
when targetSdkVersion >= 21. Adds setPackage("com.android.vending") before
every bindService call in the three affected classes.
"""
import sys

BASE = sys.argv[1] if len(sys.argv) > 1 else '/root/v5_decoded/smali/'

patches = [
    (BASE + 'com/supercell/titan/bq.smali',
     '    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    iget-object v1, p0, Lcom/supercell/titan/bq;->i:Lcom/supercell/titan/GameApp;',
     '    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    const-string v1, "com.android.vending"\n\n    invoke-virtual {v0, v1}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;\n\n    iget-object v1, p0, Lcom/supercell/titan/bq;->i:Lcom/supercell/titan/GameApp;'),
    (BASE + 'com/google/android/gms/internal/au.smali',
     '    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    iget-object v2, p0, Lcom/google/android/gms/internal/au;->a:Landroid/app/Activity;',
     '    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    const-string v2, "com.android.vending"\n\n    invoke-virtual {v1, v2}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;\n\n    iget-object v2, p0, Lcom/google/android/gms/internal/au;->a:Landroid/app/Activity;'),
    (BASE + 'com/google/android/gms/internal/ax.smali',
     '    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    iget-object v2, p0, Lcom/google/android/gms/internal/ax;->b:Landroid/content/Context;',
     '    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V\n\n    const-string v2, "com.android.vending"\n\n    invoke-virtual {v1, v2}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;\n\n    iget-object v2, p0, Lcom/google/android/gms/internal/ax;->b:Landroid/content/Context;'),
]

for path, old, new in patches:
    src = open(path, encoding='utf-8').read()
    assert src.count(old) == 1, 'anchor not unique in %s: %d' % (path, src.count(old))
    open(path, 'w', encoding='utf-8').write(src.replace(old, new))
    print('patched:', path)
print('SMALI PATCH OK')
