const fetch = require('node-fetch');
const settings = require('./settings');
const discord = require('../src/discord');

async function classQueue(classid, appid) {
  const url = `http://api.steampowered.com/ISteamEconomy/GetAssetClassInfo/v1/?key=${settings.steamKey}&appid=${appid}&class_count=1&classid0=${classid}&language=en`;
  let result = await fetch(url, {
    timeout: 5000,
    compress: true,
  }).catch(e => {
    console.error('[classQueue] [fetch] err:', { e });
    discord({ message: `[classQueue] [fetch] err: ${e.message}` });
  });
  if (!result) {
    return;
  }
  result = await result.json().catch(e => {
    console.error('[classQueue] [json] err:', { e });
    discord({ message: `[classQueue] [json] err: ${e.message}` });
  });

  let collectionName = 'market-dota';
  if (appid === 730) {
    collectionName = 'market-csgo';
  } else if (appid === 252490) {
    collectionName = 'market-rust';
  } else if (appid === 753) {
    collectionName = 'market-steam';
  }

  if (result && result.result && result.result[classid] && result.result[classid].market_name) {
    await db.collection('priceQueue').insertOne({
      name: result.result[classid].market_name,
      hash_name: result.result[classid].market_hash_name,
      classid,
      appid
    });

    // eslint-disable-next-line no-await-in-loop
    const oldItem = await db.collection(collectionName).findOne({
      // $or: [{ classid }, { 'asset_description.classid': classid }]
      hash_name: result.result[classid].market_hash_name,
    });

    if (!oldItem) {
      const item = {
        name: result.result[classid].market_name,
        hash_name: result.result[classid].market_hash_name,
        sell_listings: 0,
        sell_price: 1,
        classid,
        updateTime: Date.now(),
        asset_description: {
          appid: parseInt(appid, 10),
          classid,
          instanceid: '0',
          currency: 0,
          background_color: result.result[classid].background_color,
          icon_url: result.result[classid].icon_url,
          icon_url_large: result.result[classid].icon_url_large,
          descriptions: Object.values(result.result[classid].descriptions),
          tags: Object.values(result.result[classid].tags),
          tradable: result.result[classid].tradable,
          marketable: result.result[classid].marketable,
          name: result.result[classid].name,
          type: result.result[classid].type,
          market_name: result.result[classid].market_name,
          market_hash_name: result.result[classid].market_hash_name,
          market_fee_app: parseInt(appid, 10),
          commodity: result.result[classid].commodity,
          market_tradable_restriction: result.result[classid].market_tradable_restriction,
          market_marketable_restriction: result.result[classid].market_marketable_restriction,
        },
      };
      await db.collection(collectionName).insertOne(item);
    } else {
      await db.collection(collectionName).updateOne({ hash_name: result.result[classid].market_hash_name }, {
        $set: {
          classid,
          updateTime: Date.now(),
          asset_description: {
            appid: parseInt(appid, 10),
            classid,
            instanceid: '0',
            currency: 0,
            background_color: result.result[classid].background_color,
            icon_url: result.result[classid].icon_url,
            icon_url_large: result.result[classid].icon_url_large,
            descriptions: Object.values(result.result[classid].descriptions),
            tags: Object.values(result.result[classid].tags),
            tradable: result.result[classid].tradable,
            marketable: result.result[classid].marketable,
            name: result.result[classid].name,
            type: result.result[classid].type,
            market_name: result.result[classid].market_name,
            market_hash_name: result.result[classid].market_hash_name,
            market_fee_app: parseInt(appid, 10),
            commodity: result.result[classid].commodity,
            market_tradable_restriction: result.result[classid].market_tradable_restriction,
            market_marketable_restriction: result.result[classid].market_marketable_restriction,
          },
        }
      });
    }
  }
  await db.collection('classQueue').deleteOne({ classid, appid });
}

module.exports = async function process() {
  const items = await db.collection('classQueue').find()
    .limit(15).toArray();
  console.log(`[classQueue] items: ${items.length}`);
  for (let i = 0; i < items.length; i++) {
    console.log(`[classQueue][${items[i].appid}][${items[i].classid}] ${items[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    try {
      await classQueue(items[i].classid, items[i].appid);
    } catch (e) {
      console.error('[classQueue] catch');
    }
  }
  console.log('[classQueue] done');
  return items.length;
};
