import * as mongoose from 'mongoose';

export const schema = new mongoose.Schema({
  price: Number,
  name: String,
  tradable: Boolean,
  appid: Number,
  classid: String,
}, {
  collection: 'classQueue',
});

export const model = mongoose.model('classQueue', schema, 'classQueue');
