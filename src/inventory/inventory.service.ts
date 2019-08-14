import fetch from 'node-fetch';
import { Injectable } from '@nestjs/common';

@Injectable()
export class InventoryService {
  static async getInventory(steamId, appId): Promise<any> {
    const contextId = appId === '753' ? '6' : '2';
    const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/${contextId}?l=english&count=5000`;
    let result = await fetch(url).catch(e => {
      // console.error('[fetch] err:', { e });
    });
    if (result.status !== 200) {
      return { error: 'requestBan' };
    }
    const text = await result.text();
    if (text.indexOf('{') !== 0) {
      return text;
    }
    result = JSON.parse(text);
    return result;
  }
}
