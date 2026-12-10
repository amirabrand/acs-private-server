#!/bin/bash
# Seed fake enemy villages so multiplayer matchmaking (LogicMatchmakingCommand 700)
# always finds targets. Clones the newest real player's village with unique IDs.
mongosh --quiet MagicDatabase << 'JSEOF'
const src = db.players.findOne({}) ;
if (!src) { print('no source player!'); quit(1); }
const names = ['Reza', 'Ali', 'Sara', 'Mohammad', 'Nima', 'Parsa', 'Arman', 'Kian', 'Ramin', 'Saeed',
  'Omid', 'Babak', 'Farhad', 'Hamed', 'Sina', 'Vahid', 'Milad', 'Kasra', 'Amir', 'Shayan',
  'Pooya', 'Bahram', 'Cyrus', 'Dariush', 'Ehsan', 'Faramarz', 'Hooman', 'Iraj', 'Jalal', 'Kambiz',
  'Lohrasp', 'Mehrdad', 'Nader', 'Peyman', 'Qasem', 'Rahim', 'Siavash', 'Turan', 'Yaser', 'Zal'];
let inserted = 0, id = 1000;
for (const n of names) {
  const doc = JSON.parse(JSON.stringify(src));
  delete doc._id;
  while (db.players.findOne({ lowID: id })) id++;
  doc.lowID = id; id++;
  doc.highID = 0;
  doc.token = Array.from({length: 28}, () => Math.floor(Math.random() * 16).toString(16)).join('');
  doc.name = n;
  doc.trophies = Math.floor(Math.random() * 2600);
  doc.highestTrophies = doc.trophies + Math.floor(Math.random() * 300);
  doc.level = 5 + Math.floor(Math.random() * 55);
  doc.xpPoints = doc.level * 45;
  doc.gold = 300000 + Math.floor(Math.random() * 700000);
  doc.mana = 300000 + Math.floor(Math.random() * 700000);
  doc.darkMana = 500 + Math.floor(Math.random() * 4000);
  doc.diamonds = 200 + Math.floor(Math.random() * 3000);
  doc.victories = Math.floor(Math.random() * 250);
  doc.attackWinCount = Math.floor(Math.random() * 120);
  doc.defendWinCount = Math.floor(Math.random() * 60);
  doc.nameChangesCount = 0;
  doc.__v = 0;
  db.players.insertOne(doc);
  inserted++;
}
print('inserted fake enemies: ' + inserted + ' | total: ' + db.players.countDocuments({}));
JSEOF
