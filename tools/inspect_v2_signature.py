import struct, hashlib, subprocess, os

APK = '/srv/dl/acs-client-v4.apk'
raw = open(APK, 'rb').read()

eocd = raw.rfind(b'PK\x05\x06')
cd_off = struct.unpack_from('<I', raw, eocd + 16)[0]
assert raw[cd_off - 16:cd_off] == b'APK Sig Block 42', 'no sig block'
size2 = struct.unpack_from('<Q', raw, cd_off - 24)[0]   # second size field
blk_start = cd_off - 8 - size2                          # block incl. first size field = size2 + 8 bytes
assert struct.unpack_from('<Q', raw, blk_start)[0] == size2, 'first size != second size'
print('sig block: start=%d size=%d (incl. size fields)' % (blk_start, size2 + 8))

p = blk_start + 8
end_pairs = cd_off - 24
v2 = v3 = None
while p < end_pairs:
    plen = struct.unpack_from('<Q', raw, p)[0]
    pid = struct.unpack_from('<I', raw, p + 8)[0]
    val = raw[p + 12: p + 8 + plen]
    if pid == 0x7109871a: v2 = val
    if pid == 0xf05368c0: v3 = val
    p += 8 + plen
print('v2 present:', v2 is not None, '| v3 present:', v3 is not None)


def lp(buf, off):
    n = struct.unpack_from('<I', buf, off)[0]
    return buf[off + 4: off + 4 + n], off + 4 + n


def parse_v2(val):
    signers_seq, _ = lp(val, 0)
    signer, _ = lp(signers_seq, 0)
    signed_data, off = lp(signer, 0)
    sigs_seq, off2 = lp(signer, off)
    pubkey, _ = lp(signer, off2)

    digests_seq, d1 = lp(signed_data, 0)
    certs_seq, d2 = lp(signed_data, d1)
    attrs, _ = lp(signed_data, d2)

    digests = []
    q = 0
    while q < len(digests_seq):
        entry, q = lp(digests_seq, q)
        alg = struct.unpack_from('<I', entry, 0)[0]
        dg, _ = lp(entry, 4)
        digests.append((alg, dg))

    sigs = []
    q = 0
    while q < len(sigs_seq):
        entry, q = lp(sigs_seq, q)
        alg = struct.unpack_from('<I', entry, 0)[0]
        sg, _ = lp(entry, 4)
        sigs.append((alg, sg))

    certs = []
    q = 0
    while q < len(certs_seq):
        c, q = lp(certs_seq, q)
        certs.append(c)
    return digests, sigs, certs, pubkey, attrs, signed_data


digests, sigs, certs, pubkey, attrs, signed_data = parse_v2(v2)
print('digest entries:', ['0x%08x' % a for a, _ in digests])
print('sig entries:  ', ['0x%08x' % a for a, _ in sigs])
print('num certs:', len(certs), 'attrs:', attrs.hex())


def chunked_digest(data):
    h = hashlib.sha256()
    n = 0
    for i in range(0, len(data), 1048576):
        c = data[i:i + 1048576]
        h.update(b'\xa5' + struct.pack('<I', len(c)) + c)
        n += 1
    h.update(b'\x5a' + struct.pack('<I', n))
    return h.digest()


M1 = raw[:blk_start]
M2 = raw[cd_off:eocd]                # central directory only
M3_full = raw[eocd:]                 # EOCD (incl. comment)
e = bytearray(M3_full[:22])
struct.pack_into('<I', e, 16, blk_start)   # CD offset -> sig block start (spec)
M3 = bytes(e) + M3_full[22:]
calc = chunked_digest(M1) + chunked_digest(M2) + chunked_digest(M3)

for alg, dg in digests:
    print('digest alg 0x%08x stored: %s' % (alg, dg.hex()))
    print('my calc                 : %s' % calc.hex())
    print('MATCH:', dg == calc)
    # variants
    e2 = bytearray(raw[eocd:eocd + 22])
    struct.pack_into('<I', e2, 16, cd_off)
    calc2 = chunked_digest(M1) + chunked_digest(M2) + chunked_digest(bytes(e2) + M3_full[22:])
    print('variant cd_off raw      :', calc2 == dg)
    e3 = bytearray(raw[eocd:eocd + 22])
    struct.pack_into('<I', e3, 16, 0)
    calc3 = chunked_digest(M1) + chunked_digest(M2) + chunked_digest(bytes(e3) + M3_full[22:])
    print('variant cd_off=0        :', calc3 == dg)
    # maybe eocd rfind hit wrong spot? check eocd value
    print('eocd at:', eocd, 'cd_off:', cd_off, 'blk_start:', blk_start, 'file len:', len(raw))


# verify RSA signature over signed_data using openssl with the cert
if certs and sigs:
    open('/tmp/cert.der', 'wb').write(certs[0])
    subprocess.run('openssl x509 -inform DER -in /tmp/cert.der -out /tmp/cert.pem -noout 2>&1', shell=True)
    subprocess.run('openssl x509 -inform DER -in /tmp/cert.der -noout -subject -issuer -dates 2>&1', shell=True)
    subprocess.run('openssl x509 -inform DER -in /tmp/cert.der -pubkey -noout > /tmp/pub.pem 2>&1', shell=True)
    open('/tmp/sd.bin', 'wb').write(signed_data)
    for alg, sg in sigs:
        open('/tmp/sig.bin', 'wb').write(sg)
        r = subprocess.run('openssl dgst -sha256 -verify /tmp/pub.pem -signature /tmp/sig.bin /tmp/sd.bin 2>&1', shell=True, capture_output=True, text=True)
        print('sig alg 0x%08x verify:' % alg, (r.stdout + r.stderr).strip())
print('===DONE===')

