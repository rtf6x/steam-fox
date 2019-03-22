const router = require('express').Router();
const fetch = require('node-fetch');

router.get('/', async (req, res) => {
  const key = req.query.key;
  if (!key || key !== 'eUaBQTwmd5NaUdKz') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const steamId = req.query.steamId || '76561198054035851';
  const appId = req.query.appId || '570';
  const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/2?l=english&count=5000`;
  let result = await fetch(url).catch(e => {
    console.error('[fetch] err:', { e });
  });

  try {
    result = await result.json();
  } catch (e) {
    result = { status: 'error', message: 'inventory hidden' };
    console.error(e);
  }
  result.itemsCount = (result.assets || []).length;
  result.appID = parseInt(appId, 10);
  result.steamID = steamId;
  res.status(200).json(result);
});

module.exports = router;
