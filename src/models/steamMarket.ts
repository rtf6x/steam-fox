import * as mongoose from 'mongoose';

export const schema = new mongoose.Schema({
  name: String,
  hash_name: String,
  sell_listings: Number,
  sell_price: Number,
  sell_price_text: String,
  app_icon: String,
  app_name: String,
  asset_description: Object,
  sale_price_text: String,
  updateTime: Number,
  appId: Number,
  wish_price: Number,
  updatePriceTime: Number,
}, {
  collection: 'market-steam',
});

export const model = mongoose.model('market-steam', schema, 'market-steam');
