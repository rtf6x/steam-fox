const router = require('express').Router();
const fetch = require('node-fetch');

router.get('/', async (req, res) => {
  const steamId = req.query.steamId || '76561198054035851';
  const appId = req.query.appId || '570';
  const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/2?l=english&count=5000`;
  let result = await fetch(url).catch(e => {
    console.error('[fetch] err:', { e });
  });

  result = await result.json();
  res.status(200).json({ itemsCount: result.assets.length, result });
});

module.exports = router;
