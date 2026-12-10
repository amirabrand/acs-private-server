#!/usr/bin/env python3
"""Rebuild the CoC client APK with server IP, fixed targetSdk and new dex.

Usage: python3 build_client.py <server-ip> [version-name e.g. v5]
Inputs (prepared by build.sh):
  /root/official-client.apk      pristine Apexpowa client (targetSdk 19)
  /root/classes_patched.dex      dex assembled from patched smali
Output:
  /root/acs-client-<ver>-unsigned.apk
"""
import sys, struct, zipfile

IP = sys.argv[1].encode() if len(sys.argv) > 1 else b'213.176.21.12'
VER = sys.argv[2] if len(sys.argv) > 2 else 'v5'
SRC = '/root/official-client.apk'
OUT = '/root/acs-client-%s-unsigned.apk' % VER

# ---- 1. libg.so: replace supercell hostnames with server IP, keep port 9339 ----
GAMEA_OFF, GAMEA_LEN = 0x2633FF, 22   # gamea.clashofclans.com
GAME_OFF, GAME_LEN = 0x26341B, 21     # game.clashofclans.com
PORT_OFF = 0x263416
with zipfile.ZipFile(SRC) as z:
    so = bytearray(z.read('lib/armeabi-v7a/libg.so'))
assert so[GAMEA_OFF:GAMEA_OFF+GAMEA_LEN] == b'gamea.clashofclans.com'
assert so[GAME_OFF:GAME_OFF+GAME_LEN] == b'game.clashofclans.com'
assert so[PORT_OFF:PORT_OFF+4] == b'9339'
so[GAMEA_OFF:GAMEA_OFF+GAMEA_LEN+1] = IP + b'\x00' * (GAMEA_LEN + 1 - len(IP))
so[GAME_OFF:GAME_OFF+GAME_LEN+1] = IP + b'\x00' * (GAME_LEN + 1 - len(IP))
assert so[PORT_OFF:PORT_OFF+4] == b'9339'
so = bytes(so)
print('[1/3] libg.so patched (IP x2, port 9339 intact)')

# ---- 2. AndroidManifest.xml: targetSdkVersion 19 -> 24 (binary AXML edit) ----
with zipfile.ZipFile(SRC) as z:
    axml = bytearray(z.read('AndroidManifest.xml'))
sp_hdr = struct.unpack_from('<H', axml, 10)[0]
cnt, styles, flags, strstart = struct.unpack_from('<IIII', axml, 16)
is_utf8 = bool(flags & (1 << 8))
strings = []
for i in range(cnt):
    off = 8 + strstart + struct.unpack_from('<I', axml, 8 + sp_hdr + 4 * i)[0]
    if is_utf8:
        p = off
        cl = axml[p]
        if cl & 0x80: cl = struct.unpack_from('<H', axml, p)[0] & 0x7FFF; p += 2
        else: p += 1
        bl = axml[p]
        if bl & 0x80: bl = struct.unpack_from('<H', axml, p)[0] & 0x7FFF; p += 2
        else: p += 1
        strings.append(axml[p:p + bl].decode('utf-8', 'replace'))
    else:
        slen = struct.unpack_from('<H', axml, off)[0]
        if slen & 0x8000:
            slen = ((slen & 0x7FFF) << 16) | struct.unpack_from('<H', axml, off + 2)[0]
        strings.append(axml[off + 2:off + 2 + slen * 2].decode('utf-16-le', 'replace'))
patched = False
pos = 8 + struct.unpack_from('<I', axml, 12)[0]
while pos < len(axml) - 8:
    ctype, hdr = struct.unpack_from('<HH', axml, pos)
    size = struct.unpack_from('<I', axml, pos + 4)[0]
    if size <= 0: break
    if ctype == 0x0102:
        name = struct.unpack_from('<I', axml, pos + 20)[0]
        aname = strings[name] if name < len(strings) else '?'
        if aname == 'uses-sdk':
            attr_count = struct.unpack_from('<H', axml, pos + 28)[0]
            for i in range(attr_count):
                a = pos + 36 + i * 20
                ans, an, rawv, vsz, res0, dtype, dval = struct.unpack_from('<IIIHBBI', axml, a)
                if an < len(strings) and strings[an] == 'targetSdkVersion' and dtype == 0x10:
                    struct.pack_into('<I', axml, a + 16, 24)
                    print('    targetSdkVersion: %d -> 24' % dval)
                    patched = True
    pos += size
assert patched, 'targetSdkVersion attr not found'
axml = bytes(axml)
print('[2/3] manifest patched (targetSdk 24: apache-http OK + installs on Android 14/15/16)')

# ---- 3. rebuild zip: original entries + patched files + new dex, drop META-INF ----
newdex = open('/root/classes_patched.dex', 'rb').read()
with zipfile.ZipFile(SRC) as zin, zipfile.ZipFile(OUT, 'w') as zout:
    for item in zin.infolist():
        if item.filename.startswith('META-INF/'):
            continue
        if item.filename == 'lib/armeabi-v7a/libg.so':
            content = so
        elif item.filename == 'AndroidManifest.xml':
            content = axml
        elif item.filename == 'classes.dex':
            content = newdex
        else:
            content = zin.read(item.filename)
        info = zipfile.ZipInfo(item.filename, date_time=item.date_time)
        info.compress_type = item.compress_type
        info.external_attr = item.external_attr
        info.create_system = item.create_system
        zout.writestr(info, content)
with zipfile.ZipFile(OUT) as z:
    assert z.testzip() is None
    print('[3/3] rebuilt %s (%d entries)' % (OUT, len(z.namelist())))
print('===DONE===')
