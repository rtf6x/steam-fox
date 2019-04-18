const cron = require('node-cron');
const fetch = require('node-fetch');
const settings = require('../api-server/settings');
const MongoClient = require('mongodb').MongoClient;

let currentCSGOPage = 0;
let currentDotaPage = 0;
let currentRustPage = 0;
let currentSteamPage = 0;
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
    getRustMarket(),
    getSteamMarket(),
  ]).catch(e => {
    console.error('[cron][Promise error]', e);
    getMarketRunning = false;
  });
  console.log('Running minutely tasks: done.');
  getMarketRunning = false;
});

async function getCSGOMarket() {
  // 288 проходов в день, 57600 айтемов по 2 страницы
  const limit = currentCSGOPage + 2;
  return new Promise(async resolve => {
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
  // 288 проходов в день, 86400 айтемов по 3 страницы
  const limit = currentDotaPage + 3;
  return new Promise(async resolve => {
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

async function getRustMarket() {
  // 288 проходов в день, 28800 айтемов по одной странице
  const limit = currentRustPage + 1;
  return new Promise(async resolve => {
    try {
      for (let i = currentRustPage; i < limit; i++) {
        await getRustMarketPage(i);
      }
      resolve();
    } catch (e) {
      console.log(e);
      resolve();
    }
  });
}

async function getSteamMarket() {
  // 288 проходов в день, 230400 айтемов по 8 страниц
  const limit = currentSteamPage + 8;
  return new Promise(async resolve => {
    try {
      for (let i = currentSteamPage; i < limit; i++) {
        await getSteamMarketPage(i);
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

async function getRustMarketPage(page) {
  let url = `https://steamcommunity.com/market/search/render/?query=&appid=252490&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
  const result = await fetch(url).catch(e => {
    console.error('[getRustMarketPage] [fetch] err:', { e });
  });
  const pageContents = await result.json();
  if (!pageContents) {
    console.log(`[getRustMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
    throw new Error('Fuck.');
  }
  currentRustPage = page + 1;
  console.log(`[getRustMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
  if (pageContents.total_count / 100 < page) {
    currentRustPage = 0;
  }
  await Promise.all(pageContents.results.map(item => {
    return new Promise(async resolve => {
      await updateMarketItem(item);
      resolve();
    });
  }));
}

async function getSteamMarketPage(page) {
  let url = `https://steamcommunity.com/market/search/render/?query=&appid=753&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
  const result = await fetch(url).catch(e => {
    console.error('[getSteamMarketPage] [fetch] err:', { e });
  });
  const pageContents = await result.json();
  if (!pageContents) {
    console.log(`[getSteamMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
    throw new Error('Fuck.');
  }
  currentSteamPage = page + 1;
  console.log(`[getSteamMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
  if (pageContents.total_count / 100 < page) {
    currentSteamPage = 0;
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
  } else if (item.asset_description.appid === 252490) {
    collectionName = 'market-rust';
  } else if (item.asset_description.appid === 753) {
    collectionName = 'market-steam';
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
