const cron = require('node-cron');
const fetch = require('node-fetch');
const settings = require('../api-server/settings');
const MongoClient = require('mongodb').MongoClient;

let currentCSGOPage = 0;
let currentDotaPage = 0;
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
cron.schedule('*/5 * * * *', async () => {
  if (getMarketRunning) return;
  getMarketRunning = true;
  console.log('Running minutely tasks');
  await Promise.all([
    getCSGOMarket(),
    getDotaMarket(),
  ]).catch(e => {
    console.error('[cron][Promise error]', e);
    getMarketRunning = false;
  });
  console.log('Running minutely tasks: done.');
  getMarketRunning = false;
});

async function getCSGOMarket() {
  return new Promise(async resolve => {
    let limit = currentCSGOPage + 5;
    try {
      for (let i = currentCSGOPage; i < limit; i++) {
        await getCSGOMarketPage(i);
      }
      resolve();
    } catch (e) {
      console.log(e);
      resolve();
    }
  });
}

async function getDotaMarket() {
  return new Promise(async resolve => {
    let limit = currentDotaPage + 5;
    try {
      for (let i = currentDotaPage; i < limit; i++) {
        await getDotaMarketPage(i);
      }
      resolve();
    } catch (e) {
      console.log(e);
      resolve();
    }
  });
}

async function getCSGOMarketPage(page) {
  let url = `https://steamcommunity.com/market/search/render/?query=&appid=730&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
  const result = await fetch(url).catch(e => {
    console.error('[getCSGOMarketPage] [fetch] err:', { e });
  });
  const pageContents = await result.json();
  if (!pageContents) {
    console.log(`[getCSGOMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
    throw new Error('Fuck.');
  }
  currentCSGOPage = page + 1;
  console.log(`[getCSGOMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
  if (pageContents.total_count / 100 < page) {
    currentCSGOPage = 0;
  }
  await Promise.all(pageContents.results.map(item => {
    return new Promise(async resolve => {
      await updateMarketItem(item);
      resolve();
    });
  }));
}

async function getDotaMarketPage(page) {
  let url = `https://steamcommunity.com/market/search/render/?query=&appid=570&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
  const result = await fetch(url).catch(e => {
    console.error('[getDotaMarketPage] [fetch] err:', { e });
  });
  const pageContents = await result.json();
  if (!pageContents) {
    console.log(`[getDotaMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
    throw new Error('Fuck.');
  }
  currentDotaPage = page + 1;
  console.log(`[getDotaMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
  if (pageContents.total_count / 100 < page) {
    currentDotaPage = 0;
  }
  await Promise.all(pageContents.results.map(item => {
    return new Promise(async resolve => {
      await updateMarketItem(item);
      resolve();
    });
  }));
}

async function updateMarketItem(item) {
  item.updateTime = Date.now();
  console.log(`[updateMarketItem] [${item.hash_name}]`);
  let collectionName;
  if (item.asset_description.appid === 570) {
    collectionName = 'market-dota';
  } else if (item.asset_description.appid === 730) {
    collectionName = 'market-csgo';
  } else {
    return;
  }
  const oldItem = await db.collection(collectionName).findOne({ hash_name: item.hash_name });
  if (!oldItem) {
    await db.collection(collectionName).insertOne(item);
  } else {
    await db.collection(collectionName).updateOne({ hash_name: item.hash_name }, { $set: item });
  }
}

console.log('Cron server started.');
