import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MaterialCatalogItem } from '../entities/Project/MaterialCatalogItem';
import { MaterialCatalogService } from '../services/MaterialCatalog.service';
import { MaterialCatalogController } from '../controllers/MaterialCatalog.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([MaterialCatalogItem]),
  ],
  providers: [MaterialCatalogService],
  controllers: [MaterialCatalogController],
  exports: [MaterialCatalogService],
})
export class MaterialCatalogModule {}