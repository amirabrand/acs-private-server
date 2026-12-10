#!/bin/bash
# Install build/verification toolchain: java, apktool, uber-apk-signer
set -e
command -v java >/dev/null || { apt-get update -qq; apt-get install -y default-jre-headless default-jdk-headless; }
[ -f /root/apktool.jar ] || curl -sL --retry 5 -C - -o /root/apktool.jar \
  https://github.com/iBotPeaches/Apktool/releases/download/v3.0.3/apktool_3.0.3.jar
[ -f /root/uber-apk-signer.jar ] || curl -sL --retry 5 -C - -o /root/uber-apk-signer.jar \
  https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar
echo "tools ready: $(java -version 2>&1 | head -1)"
