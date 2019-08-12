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
  cronRunning = true;
  console.log('Running minutely tasks');
  await classQueue();
  await priceQueue();
  console.log('Running minutely tasks: done.');
  cronRunning = false;
});

// Minutely cron jobs
cron.schedule('* * * * *', async () => {
  if (pricesRunning) return;
  pricesRunning = true;
  console.log('Running minutely tasks');
  await prices();
  console.log('Running minutely tasks: done.');
  pricesRunning = false;
});

console.log('Cron server started.');
