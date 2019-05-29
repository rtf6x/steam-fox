import { Module } from '@nestjs/common';
import { InventoryController } from './inventory/inventory.controller';
import { InventoryService } from './inventory/inventory.service';
import { MarketController } from './market/market.controller';
import { MarketService } from './market/market.service';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [InventoryController, MarketController],
  providers: [InventoryService, MarketService],
})
export class AppModule {
}
