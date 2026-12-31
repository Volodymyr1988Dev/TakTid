import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, QueryFailedError } from 'typeorm';

import { MaterialCatalogItem } from '../entities/Project/MaterialCatalogItem';

import { CreateMaterialCatalogItemDto } from '../types/project/material/CreateMaterialCatalogItem.dto';
import { UpdateMaterialCatalogItemDto } from '../types/project/material/UpdateMaterialCatalogItem.dto';

@Injectable()
export class MaterialCatalogService {
  constructor(
    @InjectRepository(MaterialCatalogItem)
    private readonly repository: Repository<MaterialCatalogItem>,
  ) {}

  async findAll() {
    return this.repository.find({
      where: { isActive: true },
      order: {
        sortOrder: 'ASC',
        label: 'ASC',
      },
      select: {
        id: true,
        materialKey: true,
        label: true,
        unitKey: true,
        category: true,
        isActive: true,
        sortOrder: true,
      },
    });
  }

  async findAllForAdmin() {
    return this.repository.find({
      order: {
        sortOrder: 'ASC',
        label: 'ASC',
      },
    });
  }

  async create(dto: CreateMaterialCatalogItemDto) {
    const label = dto.label.trim();

    if (!label) {
      throw new BadRequestException('Material name is required');
    }

    const baseKey = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'material';

    /*const materialKey = await this.generateUniqueKey(label);

    const item = this.repository.create({
      materialKey,
      label,
      unitKey: dto.unitKey,
      category: dto.category?.trim() || null,
      price: dto.price ?? null,
      isActive: dto.isActive ?? true,
      sortOrder: dto.sortOrder ?? 0,
    });

    return this.repository.save(item);*/
    for (let attempt = 0; attempt < 5; attempt++) {
      const materialKey = await this.generateUniqueKey(baseKey);

      const item = this.repository.create({
        materialKey,
        label,
        unitKey: dto.unitKey,
        category: dto.category?.trim() || null,
        price: dto.price ?? null,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      });

      try {
        return await this.repository.save(item);
      } catch (error) {
        const isUniqueViolation =
          error instanceof QueryFailedError &&
          (error as QueryFailedError & {
            driverError?: { code?: string };
          }).driverError?.code === '23505';

        if (!isUniqueViolation) {
          throw error;
        }
      }
    }

    throw new BadRequestException(
      'Unable to generate a unique material key. Please try again.',
    );
  }

  async findByKeysForDisplay(materialKeys: string[]) {
    const uniqueKeys = [...new Set(materialKeys)];

    if (uniqueKeys.length === 0) {
      return [];
    }

    return this.repository.find({
      where: {
        materialKey: In(uniqueKeys),
      },
      select: {
        materialKey: true,
        label: true,
        unitKey: true,
        category: true,
        isActive: true,
      },
    });
  }

  async update(
    id: string,
    dto: UpdateMaterialCatalogItemDto,
  ) {
    const item = await this.repository.findOne({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException('Material not found');
    }

    if (dto.label !== undefined) {
      const label = dto.label.trim();

      if (!label) {
        throw new BadRequestException('Material name is required');
      }

      item.label = label;
    }

    if (dto.unitKey !== undefined) {
      item.unitKey = dto.unitKey;
    }

    if (dto.category !== undefined) {
      item.category = dto.category?.trim() || null;
    }

    if (dto.price !== undefined) {
      item.price = dto.price;
    }

    if (dto.isActive !== undefined) {
      item.isActive = dto.isActive;
    }

    if (dto.sortOrder !== undefined) {
      item.sortOrder = dto.sortOrder;
    }

    return this.repository.save(item);
  }

  async findByKeysForCalculation(materialKeys: string[]) {
    const uniqueKeys = [...new Set(materialKeys)];

    if (uniqueKeys.length === 0) {
        return [];
    }

    return this.repository.find({
        where: {
        materialKey: In(uniqueKeys),
        },
        select: {
        materialKey: true,
        label: true,
        price: true,
        },
    });
    }

  private async generateUniqueKey(baseKey: string): Promise<string> {
    let key = baseKey;
    let counter = 1;

    while (
      await this.repository.exists({
        where: { materialKey: key },
      })
    ) {
      counter++;
      key = `${baseKey}_${counter}`;
    }

    return key;
  }
}