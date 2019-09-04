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

  const asset = {
    appid: 570,
    classid: '1008672065',
    name: 'Autographed Shoulder Guard of the Infinite Waves',
    price: 0,
    tradable: true,
  };
  const oldItem = await db.collection('classQueue').findOne({
    hash_name: asset.name,
  });
  if (!oldItem) {
    await db.collection('classQueue').insertOne(asset);
  }
  process.exit(1);
});
