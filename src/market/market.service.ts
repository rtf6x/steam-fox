import { Injectable } from '@nestjs/common';
import { model as CSGOMarket } from '../models/csgoMarket';
import { model as DotaMarket } from '../models/dotaMarket';
import { model as RustMarket } from '../models/rustMarket';
import { model as SteamMarket } from '../models/steamMarket';
import { model as ClassQueue } from '../models/classQueue';

@Injectable()
export class MarketService {
  static async getMarket(appId): Promise<any> {
    // const outdatedTime = Date.now() - 48 * 60 * 60 * 1000;
    appId = parseInt(appId, 10) || 730;
    let Market = CSGOMarket;
    if (appId === 570) {
      Market = DotaMarket;
    }
    if (appId === 252490) {
      Market = RustMarket;
    }
    if (appId === 753) {
      Market = SteamMarket;
    }
    // db.collection(collectionName).find({ updateTime: { $gt: outdatedTime } }, {
    const market = await Market.find({}, {
      prices: 0,
      sale_price_text: 0,
      sell_price_text: 0,
      updatePriceTime: 0,
      updateTime: 0,
      app_icon: 0,
      app_name: 0,
    }).lean();

    if (!market) {
      // console.error('err:', err);
      return { error: 'Internal' };
    }

    return {
      length: market.length,
      appId,
      data: market,
      // data: market.map(i => {
      //   // if (i.updateTime < outdatedTime || i.sell_listings < 5) {
      //   // if (i.sell_listings < 5) {
      //   //   i.sell_price = 1;
      //   // }
      //   return i;
      // })
    };
  }

  static async getStats(): Promise<any> {
    const results = await Promise.all([
      CSGOMarket.countDocuments(),
      CSGOMarket.countDocuments({ updatePriceTime: { $ne: null } }),
      DotaMarket.countDocuments(),
      DotaMarket.countDocuments({ updatePriceTime: { $ne: null } }),
      RustMarket.countDocuments(),
      SteamMarket.countDocuments(),
    ]);
    const csgoCount = results[0];
    const csgoWishPriceCount = results[1];
    const dotaCount = results[2];
    const dotaWishPriceCount = results[3];
    const rustCount = results[4];
    const steamCount = results[5];

    return {
      count: csgoCount + dotaCount + rustCount + steamCount,
      csgoCount,
      csgoWishPriceCount,
      dotaCount,
      dotaWishPriceCount,
      rustCount,
      steamCount,
    };
  }

  static async postMarket(assets): Promise<any> {
    assets = assets.filter(i => {
      return i.appid && i.classid && i.name && i.classid !== '667924416' && i.classid !== '667933237';
    });
    for (const asset of assets) {
      // console.log(`[${asset.appid}][${asset.classid}] ${asset.name}`);
      const item = new ClassQueue({
        price: asset.price,
        name: asset.name,
        tradable: asset.tradable,
        appid: parseInt(asset.appid, 10),
        classid: asset.classid,
      });
      const oldItem = await ClassQueue.findOne({
        appid: item.appid,
        classid: item.classid,
      });
      if (!oldItem) {
        await item.save();
      }
    }

    return { status: 'success' };
  }
}
