const fetch = require('node-fetch');
const discordUrl = 'https://discordapp.com/api/webhooks/573259209731211274/5aey_pUcV6dKt1AYrpS31esRPZ_fLjtRSWy4v8OSJk9C3QkerYhO0JDUk6seQ8Vmtwi_';

const handler = e => {
  // console.error(e.stack);
  const error = e.message ? e.message : JSON.stringify(e);
  fetch(discordUrl, {
    method: 'POST',
    body: JSON.stringify({
      'content': `[SteamFox] error: ${error}`
    }),
    headers: { 'Content-Type': 'application/json' },
  });
};

global.process.on('warning', handler);
global.process.on('uncaughtException', handler);
global.process.on('unhandledRejection', handler);

module.exports = handler;
