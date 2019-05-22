const http = require('http');
const express = require('express');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const MongoClient = require('mongodb').MongoClient;
const settings = require('./settings');
const apiRoutes = require('./api');

require('./discord');

MongoClient.connect(settings.db, (err, db) => {
  if (err || !db) {
    console.error(`Mongo connection error: ${err.toString()}`);
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = db;
});

const app = express();
const server = http.createServer(app);

app.set('trust proxy', true);
app.use(morgan('dev'));

app.use(bodyParser.json());
app.use(express.static('client'));

// special api routes
app.use('/api', apiRoutes);

server.listen(settings.port, 'localhost', () => {
  console.log(`listening on http://localhost: ${settings.port}`);
});
