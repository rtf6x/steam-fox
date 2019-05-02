const http = require('http');
const express = require('express');
const settings = require('./settings');
const apiRoutes = require('./api');
const morgan = require('morgan');
const MongoClient = require('mongodb').MongoClient;

require('./discord');

MongoClient.connect(settings.db, function (err, db) {
  if (err || !db) {
    console.error('Mongo connection error: ' + err.toString());
    process.exit(-1);
  }
  console.log('Mongodb connection estabilished');
  global.db = db;
});

const app = express();
const server = http.createServer(app);

app.set('trust proxy', true);
app.use(morgan('dev'));

app.use(express.static('client'));

// special api routes
app.use('/api', apiRoutes);

server.listen(settings.port, 'localhost', function () {
  console.log('listening on http://localhost:' + settings.port);
});
