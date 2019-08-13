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

  if (price.length > 100) {
    price = price.slice(price.length - 100);
  }
  price.sort(function (a, b) {
    return a[1] - b[1];
  });
  var l = price.length;
  var low = Math.round(l * 0.1);
  var high = l - low;
  price = price.slice(low,high);

  let min = Math.min(...price.map(i => i[1]));
  let max = Math.max(...price.map(i => i[1]));
  let avg = price.reduce((sum, a) => sum + a[1], 0) / price.length;
  console.log(`Min price for item [${item.appId}] [${item.name}]: [${min}]`);
  console.log(`Max price for item [${item.appId}] [${item.name}]: [${max}]`);
  console.log(`Avg price for item [${item.appId}] [${item.name}]: [${avg}]`);
  price = price.filter((item) => {
    return item[1] > avg / 2;
  });
  min = Math.min(...price.map(i => i[1]));
  max = Math.max(...price.map(i => i[1]));
  avg = price.reduce((sum, a) => sum + a[1], 0) / price.length;
  console.log(`Min price for item [${item.appId}] [${item.name}]: [${min}] {2}`);
  console.log(`Max price for item [${item.appId}] [${item.name}]: [${max}] {2}`);
  console.log(`Avg price for item [${item.appId}] [${item.name}]: [${avg}] {2}`);
  console.log(`Prices length for item [${item.appId}] [${item.name}] (1): [${price.length}]`);
  price = price.filter((item) => {
    return item[1] < min * 2;
  });
  console.log(`Prices length for item [${item.appId}] [${item.name}] (2): [${price.length}]`);
  price = price.reduce((sum, a) => sum + a[1], 0) / price.length;
  price = Math.round(price * 100);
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
