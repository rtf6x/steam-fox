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
    result = await result.text();
    return result;
  }
}
