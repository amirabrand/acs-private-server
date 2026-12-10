import zipfile, struct

APK = '/srv/dl/acs-client-v4.apk'
z = zipfile.ZipFile(APK)
axml = z.read('AndroidManifest.xml')

# string pool
sp_hdr = struct.unpack_from('<H', axml, 10)[0]
cnt, styles, flags, strstart = struct.unpack_from('<IIII', axml, 16)
is_utf8 = bool(flags & (1 << 8))
print('header fields:', struct.unpack_from('<HHIIIII', axml, 8))
print('sp_hdr:', sp_hdr, 'cnt:', cnt, 'flags:', hex(flags), 'strstart:', strstart)
strings = []
offsets_base = 8 + sp_hdr
for i in range(cnt):
    try:
        off = 8 + strstart + struct.unpack_from('<I', axml, offsets_base + 4 * i)[0]
        if is_utf8:
            p = off
            cl = axml[p]
            if cl & 0x80:
                cl = struct.unpack_from('<H', axml, p)[0] & 0x7FFF; p += 2
            else:
                p += 1
            bl = axml[p]
            if bl & 0x80:
                bl = struct.unpack_from('<H', axml, p)[0] & 0x7FFF; p += 2
            else:
                p += 1
            strings.append(axml[p:p + bl].decode('utf-8', 'replace'))
        else:
            slen = struct.unpack_from('<H', axml, off)[0]
            if slen & 0x8000:
                slen = ((slen & 0x7FFF) << 16) | struct.unpack_from('<H', axml, off + 2)[0]
                slen *= 2
            strings.append(axml[off + 2:off + 2 + slen * 2].decode('utf-16-le', 'replace'))
    except Exception as ex:
        strings.append('?')


WANT = ('package', 'versionCode', 'versionName', 'minSdkVersion', 'targetSdkVersion',
        'extractNativeLibs', 'usesCleartextTraffic', 'label', 'compileSdkVersion',
        'platformBuildVersionCode', 'glEsVersion', 'debuggable')

pos = 8 + struct.unpack_from('<I', axml, 12)[0]  # skip string pool chunk
while pos < len(axml) - 8:
    ctype, hdr = struct.unpack_from('<HH', axml, pos)
    size = struct.unpack_from('<I', axml, pos + 4)[0]
    if size <= 0:
        break
    if ctype == 0x0102:  # START_ELEMENT
        name = struct.unpack_from('<I', axml, pos + 20)[0]
        aname = strings[name] if name < len(strings) else '?'
        attr_count = struct.unpack_from('<H', axml, pos + 28)[0]
        for i in range(attr_count):
            a = pos + 36 + i * 20
            ans, an, rawv, vsz, res0, dtype, dval = struct.unpack_from('<IIIHBBI', axml, a)
            n2 = strings[an] if an < len(strings) else '?'
            if n2 in WANT or aname == 'uses-sdk':
                val = dval
                if dtype == 0x03:
                    val = strings[dval] if dval < len(strings) else '?'
                elif dtype == 0x12:
                    val = bool(dval)
                elif dtype == 0x05:
                    val = '%d.%d' % (dval >> 16, dval & 0xFFFF)
                print(aname, '.', n2, '=', val)
    pos += size
print('===DONE===')

