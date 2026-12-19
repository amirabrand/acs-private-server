#!/bin/bash
# Full client build pipeline: official APK -> patched & signed client
# Usage: ./build.sh <server-ip> [version-name]
set -e
IP=${1:?usage: build.sh <server-ip>}
VER=${2:-v5}
cd /root

echo "== [0/6] tools =="
bash /root/acs-repo/tools/install-tools.sh

echo "== [1/6] download official client =="
curl -sL --retry 5 -C - -o /root/official-client.apk \
  https://github.com/Apexpowa/ACS/releases/download/Clients/acs-6.253.5.apk

echo "== [2/6] decode with apktool =="
rm -rf /root/v5_decoded
java -Xmx512m -jar /root/apktool.jar d -f /root/official-client.apk -o /root/v5_decoded

echo "== [3/6] patch smali (billing intent) =="
python3 /root/acs-repo/client/patch_smali.py /root/v5_decoded/smali/

echo "== [4/6] assemble dex =="
cd /root
javac -cp /root/apktool.jar -d /root /root/acs-repo/client/Asm.java
java -Xmx600m -cp /root/apktool.jar:/root Asm /root/v5_decoded/smali /root/classes_patched.dex 19

echo "== [5/6] rebuild APK =="
python3 /root/acs-repo/client/build_client.py "$IP" "$VER"

echo "== [6/6] sign + deploy =="
rm -rf /root/signed_out
java -jar /root/uber-apk-signer.jar -a /root/acs-client-$VER-unsigned.apk --out /root/signed_out --allowResign
cp /root/signed_out/acs-client-$VER-aligned-debugSigned.apk /srv/dl/acs-client-$VER.apk
chmod 644 /srv/dl/acs-client-$VER.apk
sha256sum /srv/dl/acs-client-$VER.apk
echo "BUILD COMPLETE: http://<server-ip>/acs-client-$VER.apk"
