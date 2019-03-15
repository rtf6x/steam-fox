const cron = require('node-cron');
const fetch = require('node-fetch');
const settings = require('../api-server/settings');
const MongoClient = require('mongodb').MongoClient;

let currentPage = 0;
let getMarketRunning = false;

MongoClient.connect(settings.db, function (err, db) {
  if (err || !db) {
    console.error('Mongo connection error: ' + err.toString());
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = db;
});

// Minutely cron jobs
cron.schedule('* * * * *', async () => {
  if (getMarketRunning) return;
  getMarketRunning = true;
  console.log('Running minutely tasks');
  await getMarket();
  console.log('Running minutely tasks: done.');
  getMarketRunning = false;
});

async function getMarket() {
  try {
    for (let i = currentPage; i < currentPage + 25; i++) {
      await getMarketPage(i);
    }
  } catch (e) {
    console.log(e);
  }
}

async function getMarketPage(page) {
  let url = `https://steamcommunity.com/market/search/render/?query=&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
  const result = await fetch(url).catch(e => {
    console.error('[fetch] err:', { e });
  });
  const pageContents = await result.json();
  if (!pageContents) {
    console.log(`[getMarket] [page: ${page}] [status: ${result.status}] Error!`);
    throw new Error('Fuck.');
  }
  currentPage = page + 1;
  console.log(`[getMarket] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
  if (pageContents.total_count / 100 < page) {
    currentPage = 0;
  }
  await Promise.all(pageContents.results.map(item => {
    return new Promise(async resolve => {
      await updateMarketItem(item);
      resolve();
    });
  }));
}

async function updateMarketItem(item) {
  console.log(`[updateMarketItem] [${item.hash_name}]`);
  let collectionName;
  if (item.asset_description.appid === 570) {
    collectionName = 'market-dota';
  } else if (item.asset_description.appid === 730) {
    collectionName = 'market-csgo';
  } else {
    return;
  }
  const oldItem = await db.collection(collectionName).findOne({ hash_name: item.hasn_name });
  if (!oldItem) {
    await db.collection(collectionName).insertOne(item);
  } else {
    await db.collection(collectionName).updateOne({ hash_name: item.hasn_name }, { $set: item });
  }
}

console.log('Cron server started.');
