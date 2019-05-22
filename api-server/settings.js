const fs = require('fs');

let settings = {
  clientMode: 'serve',
  steamKey: 'B23AFA55E3CC9D5142D80B83DDD8F379',
  port: 8345,
  db: 'mongodb://steamfox:kRak8vak8BX6fFYw@rootfox.cc:28888/steamfox?w=1&journal=false&fsync=true&safe=true',
};

if (fs.existsSync(`${__dirname}/settings.local.js`)) {
  // eslint-disable-next-line global-require, import/no-dynamic-require
  settings = Object.assign(settings, require(`${__dirname}/settings.local.js`));
}

module.exports = settings;
