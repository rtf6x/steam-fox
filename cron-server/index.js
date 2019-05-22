const cron = require('node-cron');
const MongoClient = require('mongodb').MongoClient;
const settings = require('../api-server/settings');
const discord = require('../api-server/discord');
const priceQueue = require('./priceQueue');
const classQueue = require('./classQueue');

let cronRunning = false;

MongoClient.connect(settings.db, (err, db) => {
  if (err || !db) {
    console.error(`Mongo connection error: ${err.toString()}`);
    discord({ message: `Mongo connection error: ${err.toString()}` });
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = db;

  priceQueue(0);
});

// Minutely cron jobs
cron.schedule('*/5 * * * *', async () => {
  if (cronRunning) return;
  cronRunning = true;
  console.log('Running minutely tasks');
  const requests = await classQueue();
  await priceQueue(requests);
  console.log('Running minutely tasks: done.');
  cronRunning = false;
});

console.log('Cron server started.');
