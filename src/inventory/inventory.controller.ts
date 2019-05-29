import { Controller, Get, HttpStatus, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { InventoryService } from './inventory.service';

@Controller('api/inventory')
export class InventoryController {
  @Get()
  async getInventory(
    @Res() res: Response,
    @Query('steamId') steamId: string,
    @Query('appId') appId: string,
    @Query('key') key: string,
  ): Promise<any> {
    if (!steamId || !appId || !key) {
      res.status(403).json({status: 'error', message: 'Wrong parameters'});
      return;
    }
    if (!key || key !== 'eUaBQTwmd5NaUdKz') {
      res.status(403).json({ status: 'error', message: 'Unauthorized' });
      return;
    }
    const result = await InventoryService.getInventory(steamId, appId);
    const status = !result.message ? HttpStatus.OK : HttpStatus.INTERNAL_SERVER_ERROR;
    res.status(status).json(result);
  }
}
