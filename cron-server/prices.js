async function updateMarketItem(item) {
  item.updateTime = Date.now();
  let collectionName;
  if (item.appId === 570) {
    collectionName = 'market-dota';
  } else if (item.appId === 730) {
    collectionName = 'market-csgo';
  } else if (item.appId === 252490) {
    collectionName = 'market-rust';
  } else if (item.appId === 753) {
    collectionName = 'market-steam';
  } else {
    console.error(`No appId found for item ${item.appId} ${item.name}`);
    return;
  }
  console.log(`[updateMarketItem][update] [${item.name}]`);
  await db.collection(collectionName).updateOne({ _id: item._id }, { $set: item });
}

async function updatePrice(item) {
  let price = item.prices;
  // Средняя цена из последних 50 продаж

  const pricesObject = {
    avg: Math.floor(price.reduce((sum, a) => sum + a[1], 0) / price.length * 100),
  };
  if (price.length > 100) {
    price = price.slice(price.length - 100);
  }
  // const min = Math.min(...price.map(i => i[1]));
  // price = price.filter((item) => {
  //   return item[1] < min * 2;
  // });
  price.sort(function (a, b) {
    return b[1] - a[1];
  });
  pricesObject.min = Math.floor(Math.min(...price.map(i => i[1])) * 100);
  pricesObject.max = Math.floor(Math.max(...price.map(i => i[1])) * 100);
  pricesObject.mean = Math.floor(price[Math.floor(price.length / 2)][1] * 100);
  price = pricesObject.mean;
  console.log('PRICE', pricesObject);
  console.log(`Updating price for item [${item.appId}] [${item.name}]: [${price / 100}]`);
  if (!price) {
    return;
  }
  await updateMarketItem({
    _id: item._id,
    name: item.name,
    appId: item.appId,
    wish_price: price,
    updatePriceTime: Date.now(),
  });
}

module.exports = async function updatePrices() {
  const limit = 500;
  const query = { wish_price: null, prices: { $exists: true } };
  const fields = {
    _id: 1,
    prices: 1,
    appId: 1,
    name: 1,
  };
  const ditems = await db.collection('market-dota').find(query, fields)
    .limit(limit).toArray();
  for (let i = 0; i < ditems.length; i++) {
    console.log(`[prices][${ditems[i].appId}] ${ditems[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(ditems[i]);
  }
  const sitems = await db.collection('market-steam').find(query, fields)
    .limit(limit).toArray();
  for (let i = 0; i < sitems.length; i++) {
    console.log(`[prices][${sitems[i].appId}] ${sitems[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(sitems[i]);
  }
  const csitems = await db.collection('market-csgo').find(query, fields)
    .limit(limit).toArray();
  for (let i = 0; i < csitems.length; i++) {
    console.log(`[prices][${csitems[i].appId}] ${csitems[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(csitems[i]);
  }
  const ritems = await db.collection('market-rust').find(query, fields)
    .limit(limit).toArray();
  for (let i = 0; i < ritems.length; i++) {
    console.log(`[prices][${ritems[i].appId}] ${ritems[i].name}`);
    // eslint-disable-next-line no-await-in-loop
    await updatePrice(ritems[i]);
  }
  console.log(`[prices] ditems: ${ditems.length}`);
  console.log(`[prices] sitems: ${sitems.length}`);
  console.log(`[prices] csitems: ${csitems.length}`);
  console.log(`[prices] ritems: ${ritems.length}`);
  console.log('[prices] done');
};
