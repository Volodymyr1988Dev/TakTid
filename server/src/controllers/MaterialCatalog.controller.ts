import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { MaterialCatalogService } from '../services/MaterialCatalog.service';
import { CreateMaterialCatalogItemDto } from '../types/project/material/CreateMaterialCatalogItem.dto';
import { UpdateMaterialCatalogItemDto } from '../types/project/material/UpdateMaterialCatalogItem.dto';
import { AdminGuard } from '../types/auth/admin.guard';

@ApiTags('Material Catalog')
@Controller('material-catalog')
export class MaterialCatalogController {
  constructor(
    private readonly service: MaterialCatalogService,
  ) {}

  // Public catalog for authenticated users.
  // Prices are intentionally excluded by the service.
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // Full catalog, including prices, for administrators only.
  @Get('admin')
  @UseGuards(AdminGuard)
  findAllForAdmin() {
    return this.service.findAllForAdmin();
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body() dto: CreateMaterialCatalogItemDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMaterialCatalogItemDto,
  ) {
    return this.service.update(id, dto);
  }
}