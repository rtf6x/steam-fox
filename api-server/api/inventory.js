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
  const appendix = appId === '753' ? '6' : '2';
  const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/${appendix}?l=english&count=5000`;
  try {
    let result = await fetch(url).catch(e => {
      console.error('[fetch] err:', { e });
    });

    result = await result.json();
    if (!result) {
      console.log('[SteamFox] Hidden inventory!', steamId);
      result = { status: 'error', message: 'inventory hidden' };
    }
    result.itemsCount = (result.assets || []).length;
    result.appID = parseInt(appId, 10);
    result.steamID = steamId;
    res.status(200).json(result);
  } catch (e) {
    console.error('[SteamFox] error:', e);
    res.status(500).send('error').end()1;
  }
});

module.exports = router;
