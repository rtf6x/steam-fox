const router = require('express').Router();

router.get('/', function (req, res) {
  const outdatedTime = Date.now() - 24 * 60 * 60 * 1000;
  const key = req.query.key;
  if (!key || key !== 'eUaBQTwmd5NaUdKz') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const appId = parseInt(req.query.appId) || 730;
  let collectionName = 'market-csgo';
  if (appId === 570) {
    collectionName = 'market-dota';
  }
  if (appId === 252490) {
    collectionName = 'market-rust';
  }
  if (appId === 753) {
    collectionName = 'market-steam';
  }
  db.collection(collectionName).find().toArray(function (err, market) {
    if (err) {
      console.error('err:', err);
      res.status(500).json({ error: err });
      return err;
    }
    res.status(200).json({
      length: market.length,
      appId,
      // data: market,
      data: market.map(i => {
        // if (i.updateTime < outdatedTime || i.sell_listings < 5) {
        if (i.sell_listings < 5) {
          i.sell_price = 1;
        }
        return i;
      })
    });
  });
});

router.get('/stats', async (req, res) => {
  const outdatedTime = Date.now() - 3 * 24 * 60 * 60 * 1000;
  const results = await Promise.all([
    db.collection('market-csgo').count({}),
    db.collection('market-csgo').count({ updateTime: { $lt: outdatedTime } }),
    db.collection('market-csgo').count({ updateTime: { $gt: outdatedTime } }),
    db.collection('market-csgo').findOne({ $query: {}, $orderby: { updateTime: -1 } }),
    db.collection('market-dota').count({}),
    db.collection('market-dota').count({ updateTime: { $lt: outdatedTime } }),
    db.collection('market-dota').count({ updateTime: { $gt: outdatedTime } }),
    db.collection('market-dota').findOne({ $query: {}, $orderby: { updateTime: -1 } }),
    db.collection('market-rust').count({}),
    db.collection('market-rust').count({ updateTime: { $lt: outdatedTime } }),
    db.collection('market-rust').count({ updateTime: { $gt: outdatedTime } }),
    db.collection('market-rust').findOne({ $query: {}, $orderby: { updateTime: -1 } }),
    db.collection('market-steam').count({}),
    db.collection('market-steam').count({ updateTime: { $lt: outdatedTime } }),
    db.collection('market-steam').count({ updateTime: { $gt: outdatedTime } }),
    db.collection('market-steam').findOne({ $query: {}, $orderby: { updateTime: -1 } }),
  ]);
  const csgoCount = results[0];
  const csgoOutdatedCount = results[1];
  const csgoUpdatedCount = results[2];
  const csgoLastUpdated = (results[3] || {}).updateTime;
  const dotaCount = results[4];
  const dotaOutdatedCount = results[5];
  const dotaUpdatedCount = results[6];
  const dotaLastUpdated = (results[7] || {}).updateTime;
  const rustCount = results[8];
  const rustOutdatedCount = results[9];
  const rustUpdatedCount = results[10];
  const rustLastUpdated = (results[11] || {}).updateTime;
  const steamCount = results[12];
  const steamOutdatedCount = results[13];
  const steamUpdatedCount = results[14];
  const steamLastUpdated = (results[15] || {}).updateTime;

  res.status(200).json({
    count: csgoCount + dotaCount + rustCount + steamCount,
    csgoCount,
    csgoOutdatedCount,
    csgoUpdatedCount,
    csgoLastUpdated,
    dotaCount,
    dotaOutdatedCount,
    dotaUpdatedCount,
    dotaLastUpdated,
    rustCount,
    rustOutdatedCount,
    rustUpdatedCount,
    rustLastUpdated,
    steamCount,
    steamOutdatedCount,
    steamUpdatedCount,
    steamLastUpdated,
  });
});

module.exports = router;
