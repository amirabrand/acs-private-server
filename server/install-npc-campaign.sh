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

# ---- v2: troop bar fix -------------------------------------------------
# 1) ClientAvatar override: NPC campaign map progress stars 3 -> 0 (the client
#    hides the troop deploy bar when every stage looks already completed)
cp "$HERE/acs-overrides/Logic/ClientAvatar.js" "$ACS/Logic/ClientAvatar.js"
# 2) mark tutorial as finished (server forces 10 when != 35; client then shows
#    the scripted tutorial UI in battles instead of the normal troop bar)
cd "$ACS"
node -e "const M=require('mongodb');M.MongoClient.connect('mongodb://127.0.0.1:27017').then(async c=>{await c.db('MagicDatabase').collection('players').updateMany({},{'$set':{tutorialSteps:35}});await c.close();console.log('tutorialSteps=35 OK')}).catch(e=>console.log('mongo skip:',e.message))"
systemctl restart acs || true
echo "NPC campaign v2 installed (troop bar fix included)"