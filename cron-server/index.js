const cron = require('node-cron');
const MongoClient = require('mongodb').MongoClient;
const settings = require('./settings');
const discord = require('../src/discord');
const priceQueue = require('./priceQueue');
const classQueue = require('./classQueue');
const prices = require('./prices');

let cronRunning = false;
let pricesRunning = false;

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

// Minutely cron jobs
cron.schedule('*/5 * * * *', async () => {
  if (cronRunning) return;
  const start = Date.now();
  cronRunning = true;
  console.log('Running queues');
  await classQueue();
  await priceQueue();
  console.log(`Queues done in ${Date.now() - start} ms.`);
  cronRunning = false;
});

// Minutely cron jobs
cron.schedule('* * * * *', async () => {
  if (pricesRunning) return;
  const start = Date.now();
  pricesRunning = true;
  console.log('Running prices');
  await prices();
  console.log(`Prices done in ${Date.now() - start} ms.`);
  pricesRunning = false;
});

console.log('Cron server started.');
