const router = require('express').Router();

router.get('/', function (req, res) {
  const appId = parseInt(req.query.appId) || 730;
  let collectionName = 'market-csgo';
  if (appId === 570) {
    collectionName = 'market-dota';
  }
  db.collection(collectionName).find({ 'asset_description.appid': appId }).toArray(function (err, market) {
    if (err) {
      console.error('err:', err);
      res.status(500).json({ error: err });
      return err;
    }
    res.status(200).json({ length: market.length, market });
  });
});

router.get('/stats', async (req, res) => {
  const csgoCount = await db.collection('market-csgo').count({ 'asset_description.appid': 730 });
  const dotaCount = await db.collection('market-dota').count({ 'asset_description.appid': 570 });

  res.status(200).json({ count: csgoCount + dotaCount, csgoCount, dotaCount });
});

module.exports = router;
