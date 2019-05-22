const cron = require('node-cron');
const fetch = require('node-fetch');
const MongoClient = require('mongodb').MongoClient;
const settings = require('../api-server/settings');
const discord = require('../api-server/discord');

let cronRunning = false;

MongoClient.connect(settings.db, (err, db) => {
  if (err || !db) {
    console.error(`Mongo connection error: ${err.toString()}`);
    discord({ message: `Mongo connection error: ${err.toString()}` });
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = db;
});

async function updateMarketItem(item) {
  item.updateTime = Date.now();
  let collectionName;
  const appId = item.asset_description ? item.asset_description.appid : item.appId;
  if (appId === 570) {
    collectionName = 'market-dota';
  } else if (appId === 730) {
    collectionName = 'market-csgo';
  } else if (appId === 252490) {
    collectionName = 'market-rust';
  } else if (appId === 753) {
    collectionName = 'market-steam';
  } else {
    return;
  }
  const oldItem = await db.collection(collectionName).findOne({ hash_name: item.hash_name });
  if (!oldItem) {
    console.log(`[updateMarketItem][create] [${item.hash_name}]`);
    await db.collection(collectionName).insertOne(item);
  } else if (!item.asset_description) {
    console.log(`[updateMarketItem][update] [${item.hash_name}]`);
    await db.collection(collectionName).updateOne({ hash_name: item.hash_name }, { $set: item });
  }
}

async function updatePrice(appId, name) {
  const url = `https://steamcommunity.com/market/listings/${appId}/${encodeURIComponent(name)}`;
  const result = await fetch(url, {
    follow: 5,
    timeout: 5000,
    compress: true,
  }).catch(e => {
    console.error('[updatePrice] [fetch] err:', { e });
    discord({ message: `[updatePrice] [fetch] err: ${e.message}` });
  });
  if (!result) {
    return;
  }
  let price = await result.text();
  if (price.indexOf('var line1') === -1) {
    // console.log('body:', price);
    console.error(`Cannot find prices for item [${appId}] [${name}]`);
    discord({ message: `Cannot find prices for item [${appId}] [${name}]` });
    // if (price.indexOf('There is no price history available') > -1) {
    await updateMarketItem({
      hash_name: name,
      appId,
    });
    // }
    return;
  }
  // Список цен последних продаж
  price = price.substr(price.indexOf('var line1'));
  price = price.substr(0, price.indexOf(';'));
  price = price.substr(price.indexOf('=') + 1);
  try {
    const prices = JSON.parse(price);
    price = JSON.parse(price);
    if (price[0][1]) {
      // Средняя цена из последних 20 продаж
      if (price.length > 20) {
        price = price.slice(price.length - 20);
      }
      const min = Math.min(...price.map(i => i[1]));
      price = price.filter((item) => {
        return item[1] < min * 2;
      });
      price = price.reduce((sum, a) => sum + a[1], 0) / price.length;
      console.log(`Updating price for item [${appId}] [${name}]: [${price}] [${Math.floor(price * 100)}]`);
      if (!price) {
        return;
      }
      await updateMarketItem({
        hash_name: name,
        appId,
        wish_price: Math.floor(price * 100),
        updatePriceTime: Date.now(),
        prices,
      });
    } else {
      console.error(`Cannot find prices for item [${appId}] [${name}]`);
      discord({ message: `Cannot find prices for item [${appId}] [${name}]` });
    }
  } catch (e) {
    console.error(`Error on parsing prices for item [${appId}] [${name}]`);
    discord({ message: `Error on parsing prices for item [${appId}] [${name}]` });
  }
}

// async function updatePrices(collectionName, outdatedTime, limit) {
//   const items = await db.collection(collectionName).find({
//     updatePriceTime: null,
//     updateTime: { $lt: outdatedTime }
//   }).sort({ updateTime: 1 }).limit(limit).toArray();
//   if (!items) return;
//   for (let i = 0; i < items.length; i++) {
//     // eslint-disable-next-line no-await-in-loop
//     await updatePrice(items[i].asset_description.appid, items[i].hash_name);
//   }
// }

async function updatePricesQueue() {
  return new Promise(async resolve => {
    const items = await db.collection('priceQueue').find()
      .limit(20).toArray();
    if (!items) {
      resolve();
      return;
    }
    for (let i = 0; i < items.length; i++) {
      // eslint-disable-next-line no-await-in-loop
      await updatePrice(items[i].appid, items[i].name);
    }
    resolve();
  });
}

// async function updateCSGOPrices() {
//   // 288 проходов в день, 57600 айтемов
//   return new Promise(async resolve => {
//     const collectionName = 'market-csgo';
//     const outdatedTime = Date.now() - 24 * 60 * 60 * 1000;
//     await updatePrices(collectionName, outdatedTime, 8);
//     console.log('[updateCSGOPrices] Done!!!');
//     resolve();
//   });
// }

// async function updateDotaPrices() {
//   // 288 проходов в день, 86400 айтемов
//   return new Promise(async resolve => {
//     const collectionName = 'market-dota';
//     const outdatedTime = Date.now() - 24 * 60 * 60 * 1000;
//     await updatePrices(collectionName, outdatedTime, 8);
//     console.log('[updateDotaPrices] Done!!!');
//     resolve();
//   });
// }

// async function getCSGOMarketPage(page) {
//   const url = `https://steamcommunity.com/market/search/render/?query=&appid=730&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
//   const result = await fetch(url).catch(e => {
//     console.error('[getCSGOMarketPage] [fetch] err:', { e });
//     discord({ message: `[getCSGOMarketPage] [fetch] err: ${e.message}` });
//   });
//   const pageContents = await result.json();
//   if (!pageContents) {
//     console.log(`[getCSGOMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
//     throw new Error('Fuck.');
//   }
//   currentCSGOPage = page + 1;
//   console.log(`[getCSGOMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
//   // if (pageContents.total_count / 100 < page) {
//   //   currentCSGOPage = 0;
//   // }
//   if (page > 4) {
//     currentCSGOPage = 0;
//   }
//   await Promise.all(pageContents.results.map(item => {
//     return new Promise(async resolve => {
//       await updateMarketItem(item);
//       resolve();
//     });
//   }));
// }

// async function getDotaMarketPage(page) {
//   const url = `https://steamcommunity.com/market/search/render/?query=&appid=570&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
//   const result = await fetch(url).catch(e => {
//     console.error('[getDotaMarketPage] [fetch] err:', { e });
//     discord({ message: `[getDotaMarketPage] [fetch] err: ${e.message}` });
//   });
//   const pageContents = await result.json();
//   if (!pageContents) {
//     console.log(`[getDotaMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
//     throw new Error('Fuck.');
//   }
//   currentDotaPage = page + 1;
//   console.log(`[getDotaMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
//   // if (pageContents.total_count / 100 < page) {
//   //   currentDotaPage = 0;
//   // }
//   if (page > 4) {
//     currentDotaPage = 0;
//   }
//   await Promise.all(pageContents.results.map(item => {
//     return new Promise(async resolve => {
//       await updateMarketItem(item);
//       resolve();
//     });
//   }));
// }

// async function getRustMarketPage(page) {
//   const url = `https://steamcommunity.com/market/search/render/?query=&appid=252490&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
//   const result = await fetch(url).catch(e => {
//     console.error('[getRustMarketPage] [fetch] err:', { e });
//     discord({ message: `[getRustMarketPage] [fetch] err: ${e.message}` });
//   });
//   const pageContents = await result.json();
//   if (!pageContents) {
//     console.log(`[getRustMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
//     throw new Error('Fuck.');
//   }
//   currentRustPage = page + 1;
//   console.log(`[getRustMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
//   // if (pageContents.total_count / 100 < page) {
//   //   currentRustPage = 0;
//   // }
//   if (page > 4) {
//     currentRustPage = 0;
//   }
//   await Promise.all(pageContents.results.map(item => {
//     return new Promise(async resolve => {
//       await updateMarketItem(item);
//       resolve();
//     });
//   }));
// }

// async function getSteamMarketPage(page) {
//   const url = `https://steamcommunity.com/market/search/render/?query=&appid=753&start=${100 * page}&count=100&l=english&currency=1&norender=1`;
//   const result = await fetch(url).catch(e => {
//     console.error('[getSteamMarketPage] [fetch] err:', { e });
//     discord({ message: `[getSteamMarketPage] [fetch] err: ${e.message}` });
//   });
//   const pageContents = await result.json();
//   if (!pageContents) {
//     console.log(`[getSteamMarketPage] [page: ${page}] [status: ${result.status}] Error!`);
//     throw new Error('Fuck.');
//   }
//   currentSteamPage = page + 1;
//   console.log(`[getSteamMarketPage] [page: ${page}] [status: ${result.status}] [total: ${pageContents.total_count}]`);
//   // if (pageContents.total_count / 100 < page) {
//   //   currentSteamPage = 0;
//   // }
//   if (page > 4) {
//     currentSteamPage = 0;
//   }
//   await Promise.all(pageContents.results.map(item => {
//     return new Promise(async resolve => {
//       await updateMarketItem(item);
//       resolve();
//     });
//   }));
// }

// async function getCSGOMarket() {
//   // 288 проходов в день, 57600 айтемов
//   const limit = currentCSGOPage + 1;
//   return new Promise(async resolve => {
//     try {
//       for (let i = currentCSGOPage; i < limit; i++) {
//         // eslint-disable-next-line no-await-in-loop
//         await getCSGOMarketPage(i);
//       }
//       resolve();
//     } catch (e) {
//       console.log(e);
//       resolve();
//     }
//   });
// }

// async function getDotaMarket() {
//   // 288 проходов в день, 86400 айтемов
//   const limit = currentDotaPage + 1;
//   return new Promise(async resolve => {
//     try {
//       for (let i = currentDotaPage; i < limit; i++) {
//         // eslint-disable-next-line no-await-in-loop
//         await getDotaMarketPage(i);
//       }
//       resolve();
//     } catch (e) {
//       console.log(e);
//       resolve();
//     }
//   });
// }

// async function getRustMarket() {
//   // 288 проходов в день, 28800 айтемов
//   const limit = currentRustPage + 1;
//   return new Promise(async resolve => {
//     try {
//       for (let i = currentRustPage; i < limit; i++) {
//         // eslint-disable-next-line no-await-in-loop
//         await getRustMarketPage(i);
//       }
//       resolve();
//     } catch (e) {
//       console.log(e);
//       resolve();
//     }
//   });
// }

// async function getSteamMarket() {
//   // 288 проходов в день, 230400 айтемов
//   const limit = currentSteamPage + 1;
//   return new Promise(async resolve => {
//     try {
//       for (let i = currentSteamPage; i < limit; i++) {
//         // eslint-disable-next-line no-await-in-loop
//         await getSteamMarketPage(i);
//       }
//       resolve();
//     } catch (e) {
//       console.log(e);
//       resolve();
//     }
//   });
// }

// Minutely cron jobs
cron.schedule('*/5 * * * *', async () => {
  if (cronRunning) return;
  cronRunning = true;
  console.log('Running minutely tasks');
  await Promise.all([
    // getCSGOMarket(),
    // getDotaMarket(),
    // getRustMarket(),
    // getSteamMarket(),
    updatePricesQueue(),
  ]).catch(e => {
    console.error('[cron][Promise error]', e);
    discord({ message: `[cron][Promise error]: ${e.message}` });
    cronRunning = false;
  });
  console.log('Running minutely tasks: done.');
  cronRunning = false;
});
