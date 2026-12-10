#!/bin/bash
# One-shot server setup on a fresh Ubuntu 24.04 box (as root)
set -e
apt-get update -qq
apt-get install -y nodejs npm mongodb-clients
# MongoDB community (official repo)
curl -fsSL https://www.mongodb.org/static/pgp/server-8.0.asc | gpg -o /usr/share/keyrings/mongodb-server-8.0.gpg --dearmor
echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/8.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-8.0.list
apt-get update -qq && apt-get install -y mongodb-org
systemctl enable --now mongod

# ACS source
mkdir -p /root/ACS && cd /root/ACS
[ -d ACS ] || git clone https://github.com/Apexpowa/ACS.git
cd ACS && npm install

# services
cp /root/acs-repo/server/acs.service /etc/systemd/system/
cp /root/acs-repo/server/config-server.json "/root/ACS/Apexpowa Clash Server/config.json"
systemctl daemon-reload
systemctl enable --now acs

# download area
mkdir -p /srv/dl
cp /root/acs-repo/server/apk-download.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now apk-download

echo "server ready - port 9339 (game), port 80 (downloads)"
