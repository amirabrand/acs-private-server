import zipfile, hashlib, re, base64

APK = '/srv/dl/acs-client-v4.apk'
z = zipfile.ZipFile(APK)
names = z.namelist()
print('entries:', len(names))
print('META-INF:', [n for n in names if n.startswith('META-INF/')])

raw = open(APK, 'rb').read()
print('v2 sig block present:', b'APK Sig Block 42' in raw)

so = z.read('lib/armeabi-v7a/libg.so')
print('libg.so IP patched:', so.count(b'213.176.21.12'), 'times; coc hostnames:', so.count(b'clashofclans.com'))

mf = z.read('META-INF/MANIFEST.MF').decode('utf-8', 'replace')
dig = re.findall(r'Name: (.+?)\r?\n(?:.*?\r?\n)*?-SHA-256-Digest: (.+?)(?:\r?\n|$)', mf)
print('manifest digest entries:', len(dig))
m = {}
for n, d in dig:
    m[n.strip()] = d.strip()
bad = []
for n, d in m.items():
    if n not in names:
        bad.append((n, 'MISSING')); continue
    h = base64.b64encode(hashlib.sha256(z.read(n)).digest()).decode()
    if h != d:
        bad.append((n, 'MISMATCH'))
print('mismatched/missing in MANIFEST.MF:', len(bad))
for b in bad[:10]:
    print('  ', b)

sf = [n for n in names if n.endswith('.SF')]
print('SF file:', sf)
if sf:
    s = z.read(sf[0]).decode('utf-8', 'replace')
    mfd = re.search(r'-Digest-Manifest: (.+?)\r?\n', s)
    if mfd:
        h = base64.b64encode(hashlib.sha256(mf.encode('utf-8')).digest()).decode()
        print('SF whole-manifest digest match:', h == mfd.group(1).strip(), '(sf says', mfd.group(1).strip()[:20] + '...)')
    sfd = {}
    for n, d in re.findall(r'Name: (.+?)\r?\n(?:.*?\r?\n)*?-SHA-256-Digest: (.+?)(?:\r?\n|$)', s):
        sfd[n.strip()] = d.strip()
    bad2 = []
    for n, d in sfd.items():
        if n == 'META-INF/MANIFEST.MF':
            actual = base64.b64encode(hashlib.sha256(mf.encode('utf-8')).digest()).decode()
        else:
            actual = base64.b64encode(hashlib.sha256(z.read(n)).digest()).decode()
        if actual != d:
            bad2.append(n)
    print('entries signed in SF:', len(sfd), 'mismatch:', bad2[:10])

for e in z.infolist():
    if e.filename.endswith('.so') or e.filename == 'resources.arsc':
        print(e.filename, 'compress_type:', e.compress_type, 'data_offset:', e.header_offset)

