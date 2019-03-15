const router = require('express').Router();

router.get('/', function (req, res) {
  db.collection('market').find().toArray(function (err, market) {
    if (err) {
      console.error('err:', err);
      res.status(500).json({ error: err });
      return err;
    }
    res.status(200).json({ length: market.length, market });
  });
});

router.get('/stats', async (req, res) => {
  const count = await db.collection('market').count();
  const csgoCount = await db.collection('market').count({ 'asset_description.appid': 730 });
  const dotaCount = await db.collection('market').count({ 'asset_description.appid': 570 });

  res.status(200).json({ count, csgoCount, dotaCount });
});

module.exports = router;
