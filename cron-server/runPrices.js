const cron = require('node-cron');
const MongoClient = require('mongodb').MongoClient;
const settings = require('./settings');
const discord = require('../src/discord');
const prices = require('./prices');

MongoClient.connect(settings.db, { useNewUrlParser: true }, async (err, client) => {
  if (err || !client) {
    console.error(`Mongo connection error: ${err.toString()}`);
    discord({ message: `Mongo connection error: ${err.toString()}` });
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = client.db('steamfox');
  await prices();
});
