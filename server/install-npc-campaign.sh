#!/bin/bash
# Enable the 150-stage goblin campaign (single player) on an ACS install.
# Fixes: 1) ClientHome always sent the tutorial map  2) NPC attack packet layout
set -e
ACS="${1:-/root/ACS/Apexpowa Clash Server}"
HERE="$(cd "$(dirname "$0")" && pwd)"
cp "$HERE/acs-overrides/Logic/ClientHome.js"                       "$ACS/Logic/ClientHome.js"
cp "$HERE/acs-overrides/Core/Npcs.js"                              "$ACS/Core/Npcs.js"
cp "$HERE/acs-overrides/Protocol/Messages/Server/NpcDataMessage.js" "$ACS/Protocol/Messages/Server/NpcDataMessage.js"
mkdir -p "$ACS/Gamefiles/csv"
cp "$HERE/acs-overrides/Gamefiles/csv/npcs.csv"                    "$ACS/Gamefiles/csv/npcs.csv"
python3 - "$ACS/config.json" << 'PYEOF'
import json, sys
p = sys.argv[1]
d = json.load(open(p))
d.setdefault('Npc', {'Mode': 'npc', 'Layout': 'A', 'LevelFiles': True})
open(p, 'w').write(json.dumps(d, indent=4) + '\n')
print('config.json: Npc section set')
PYEOF
systemctl restart acs || true
echo "NPC campaign installed into: $ACS"
