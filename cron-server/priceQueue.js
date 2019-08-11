const fetch = require('node-fetch');
const discord = require('../src/discord');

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
    if (!item.asset_description){
      return;
    }
    console.log(`[updateMarketItem][create] [${item.hash_name}]`);
    await db.collection(collectionName).insertOne(item);
  } else if (!item.asset_description) {
    console.log(`[updateMarketItem][update] [${item.hash_name}]`);
    await db.collection(collectionName).updateOne({ hash_name: item.hash_name }, { $set: item });
  }
}

async function updatePrice(appid, name) {
  const url = `https://steamcommunity.com/market/listings/${appid}/${encodeURIComponent(name)}`;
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
    console.error(`Cannot find prices for item [${appid}] [${name}]`);
    // discord({ message: `Cannot find prices for item [${appid}] [${name}]` });
    await updateMarketItem({
      hash_name: name,
      appid,
    });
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
      if (price.length > 50) {
        price = price.slice(price.length - 50);
      }
      let avgPrice = price.reduce((sum, a) => sum + a[1], 0) / price.length;
      console.log(`Avg price for item [${appid}] [${name}] (avg0): [${avgPrice}]`);
      price = price.filter((item) => {
        return item[1] < avgPrice * 2;
      });
      avgPrice = price.reduce((sum, a) => sum + a[1], 0) / price.length;
      console.log(`Avg price for item [${appid}] [${name}] (avg1): [${avgPrice}]`);
      price = price.filter((item) => {
        return item[1] < avgPrice * 2;
      });
      price = price.reduce((sum, a) => sum + a[1], 0) / price.length;
      console.log(`Updating price for item [${appid}] [${name}]: [${price}] [${Math.floor(price * 100)}]`);
      if (!price) {
        return;
      }
      await updateMarketItem({
        hash_name: name,
        appId: appid,
        wish_price: Math.floor(price * 100),
        updatePriceTime: Date.now(),
        prices,
      });
    } else {
      console.error(`Cannot find prices for item [${appid}] [${name}]`);
      // discord({ message: `Cannot find prices for item [${appid}] [${name}]` });
    }
  } catch (e) {
    console.error(`Error on parsing prices for item [${appid}] [${name}]`);
    discord({ message: `Error on parsing prices for item [${appid}] [${name}]` });
  }
}

module.exports = async function updatePricesQueue(requestsCount) {
  const items = await db.collection('priceQueue').find()
    .limit(20 - requestsCount).toArray();
  console.log(`[priceQueue] items: ${items.length}`);
  for (let i = 0; i < items.length; i++) {
    console.log(`[priceQueue][${items[i].appid}] ${items[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(items[i].appid, items[i].name);
    // eslint-disable-next-line no-await-in-loop
    await db.collection('priceQueue').deleteOne({ name: items[i].name, appid: items[i].appid });
  }
  console.log('[priceQueue] done');
};
