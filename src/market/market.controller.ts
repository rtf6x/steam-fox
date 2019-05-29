import { Controller, Get, Post, HttpStatus, Query, Res, Req, Body } from '@nestjs/common';
import { MarketService } from './market.service';
import { Response } from 'express';

@Controller('api/market')
export class MarketController {
  @Get()
  async getMarket(
    @Res() res: Response,
    @Query('appId') appId: string,
    @Query('key') key: string,
  ): Promise<any> {
    if (!appId || !key) {
      res.status(403).json({status: 'error', message: 'Wrong parameters'});
      return;
    }
    if (!key || key !== 'eUaBQTwmd5NaUdKz') {
      res.status(403).json({ status: 'error', message: 'Unauthorized' });
      return;
    }
    const result = await MarketService.getMarket(appId);
    const status = !result.error ? HttpStatus.OK : HttpStatus.INTERNAL_SERVER_ERROR;
    res.status(status).json(result);
  }

  @Get('stats')
  async getStats(@Res() res: Response): Promise<any> {
    const result = await MarketService.getStats();
    res.status(HttpStatus.OK).json(result);
  }

  @Post()
  async postMarket(
    @Res() res: Response,
    @Body('assets') assets: [],
  ): Promise<any> {
    if (!assets || !assets.length) {
      assets = [];
    }
    const result = await MarketService.postMarket(assets);
    res.status(HttpStatus.OK).json(result);
  }
}
