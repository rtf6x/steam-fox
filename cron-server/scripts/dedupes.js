const MongoClient = require('mongodb').MongoClient;
const settings = require('../settings');
const discord = require('../../src/discord');

MongoClient.connect(settings.db, { useNewUrlParser: true }, async (err, client) => {
  if (err || !client) {
    console.error(`Mongo connection error: ${err.toString()}`);
    discord({ message: `Mongo connection error: ${err.toString()}` });
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = client.db('steamfox');
  await dedupeDota();
  await dedupeCsgo();
  await dedupeRust();
  await dedupeSteam();
  process.exit(1);
});

async function dedupeDota() {
  const duplicates = await db.collection('market-dota').aggregate(
    { '$group': { '_id': '$hash_name', 'count': { '$sum': 1 } } },
    { '$match': { '_id': { '$ne': null }, 'count': { '$gt': 1 } } },
    { '$project': { 'name': '$_id', '_id': 0 } }
  ).toArray();

  // console.log(duplicates);
  for (let i = 0; i < duplicates.length; i++) {
    console.log(`Dedupe: ${duplicates[i]._id} (${duplicates[i].count} items)`);
    await db.collection('market-dota').deleteOne({ hash_name: duplicates[i]._id });
  }
}

async function dedupeCsgo() {
  const duplicates = await db.collection('market-csgo').aggregate(
    { '$group': { '_id': '$hash_name', 'count': { '$sum': 1 } } },
    { '$match': { '_id': { '$ne': null }, 'count': { '$gt': 1 } } },
    { '$project': { 'name': '$_id', '_id': 0 } }
  ).toArray();

  // console.log(duplicates);
  for (let i = 0; i < duplicates.length; i++) {
    console.log(`Dedupe: ${duplicates[i]._id} (${duplicates[i].count} items)`);
    await db.collection('market-csgo').deleteOne({ hash_name: duplicates[i]._id });
  }
}

async function dedupeRust() {
  const duplicates = await db.collection('market-rust').aggregate(
    { '$group': { '_id': '$hash_name', 'count': { '$sum': 1 } } },
    { '$match': { '_id': { '$ne': null }, 'count': { '$gt': 1 } } },
    { '$project': { 'name': '$_id', '_id': 0 } }
  ).toArray();

  // console.log(duplicates);
  for (let i = 0; i < duplicates.length; i++) {
    console.log(`Dedupe: ${duplicates[i]._id} (${duplicates[i].count} items)`);
    await db.collection('market-rust').deleteOne({ hash_name: duplicates[i]._id });
  }
}

async function dedupeSteam() {
  const duplicates = await db.collection('market-steam').aggregate(
    { '$group': { '_id': '$hash_name', 'count': { '$sum': 1 } } },
    { '$match': { '_id': { '$ne': null }, 'count': { '$gt': 1 } } },
    { '$project': { 'name': '$_id', '_id': 0 } }
  ).toArray();

  // console.log(duplicates);
  for (let i = 0; i < duplicates.length; i++) {
    console.log(`Dedupe: ${duplicates[i]._id} (${duplicates[i].count} items)`);
    await db.collection('market-steam').deleteOne({ hash_name: duplicates[i]._id });
  }
}
