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
  const oldItem = await db.collection(collectionName).findOne({
    $or: [{ classid: item.classid }, { 'asset_description.classid': item.classid }]
  });
  if (!oldItem) {
    if (!item.asset_description) {
      return;
    }
    console.log(`[updateMarketItem][create] [${item.hash_name}]`);
    await db.collection(collectionName).insertOne(item);
  } else if (!item.asset_description) {
    if (oldItem.wish_price) {
      item.sell_price = oldItem.wish_price;
    }
    console.log(`[updateMarketItem][update] [${item.hash_name}]`);
    await db.collection(collectionName).updateOne({ _id: oldItem._id }, { $set: item });
  }
}

async function updatePrice(item) {
  const url = `https://steamcommunity.com/market/listings/${item.appid}/${encodeURIComponent(item.hash_name)}`;
  const result = await fetch(url, {
    follow: 5,
    timeout: 25000,
    compress: false,
  }).catch(e => {
    console.error('[updatePrice] [fetch] err:', { e });
    discord({ message: `[updatePrice] [fetch] err: ${e.message}` });
  });
  if (!result) {
    console.error('[updatePrice] [fetch] no result!');
    return;
  }
  let price = await result.text();
  if (price.indexOf('var line1') === -1) {
    // console.log('body:', price);
    console.error(`Cannot find prices for item [${item.appid}] [${item.hash_name}]`);
    // discord({ message: `Cannot find prices for item [${item.appid}] [${item.hash_name}]` });
    await updateMarketItem({
      hash_name: item.hash_name,
      appid: item.appid,
    });
    return;
  }
  // Список цен последних продаж
  price = price.substr(price.indexOf('var line1'));
  price = price.substr(0, price.indexOf(';'));
  price = price.substr(price.indexOf('=') + 1);
  try {
    const prices = JSON.parse(price);
    if (prices[0][1]) {
      await updateMarketItem({
        classid: item.classid,
        name: item.name,
        hash_name: item.hash_name,
        appId: item.appid,
        wish_price: null,
        updatePriceTime: Date.now(),
        prices,
      });
    } else {
      console.warn(`Cannot find prices for item [${item.appid}] [${item.hash_name}]`);
      // discord({ message: `Cannot find prices for item [${item.appid}] [${item.hash_name}]` });
    }
  } catch (e) {
    console.warn(`Error on parsing prices for item [${item.appid}] [${item.hash_name}]`);
    discord({ message: `Error on parsing prices for item [${item.appid}] [${item.hash_name}]` });
  }
}

module.exports = async function updatePricesQueue() {
  const items = await db.collection('priceQueue').find()
    .limit(10).toArray();
  console.log(`[priceQueue] items: ${items.length}`);
  for (let i = 0; i < items.length; i++) {
    console.log(`[priceQueue][${items[i].appid}] ${items[i].hash_name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(items[i]);
    // eslint-disable-next-line no-await-in-loop
    await db.collection('priceQueue').deleteOne({ hash_name: items[i].hash_name, appid: items[i].appid });
  }
  console.log('[priceQueue] done');
};
