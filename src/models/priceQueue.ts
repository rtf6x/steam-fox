import * as mongoose from 'mongoose';

export const schema = new mongoose.Schema({
  name: String,
  hash_name: String,
  appid: Number,
  classid: String,
}, {
  collection: 'priceQueue',
});

export const model = mongoose.model('priceQueue', schema, 'priceQueue');
