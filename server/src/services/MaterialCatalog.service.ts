
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import {
  In,
  QueryFailedError,
  Repository,
} from 'typeorm';

import { MaterialCatalogItem } from '../entities/Project/MaterialCatalogItem';

import { CreateMaterialCatalogItemDto } from '../types/project/material/CreateMaterialCatalogItem.dto';
import { UpdateMaterialCatalogItemDto } from '../types/project/material/UpdateMaterialCatalogItem.dto';

@Injectable()
export class MaterialCatalogService {
  constructor(
    @InjectRepository(MaterialCatalogItem)
    private readonly repository: Repository<MaterialCatalogItem>,
  ) {}

  // Активний каталог для звичайних користувачів.
  // Ціну навмисно не повертаємо.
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

  // Повний каталог для адміністратора, включно з цінами.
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
    const unitKey = dto.unitKey.trim();

    if (!label) {
      throw new BadRequestException('Material name is required');
    }

    if (!unitKey) {
      throw new BadRequestException('Material unit is required');
    }

    const baseKey = this.createBaseKey(label);

    // Захист від одночасного створення однакових ключів.
    const maxAttempts = 5;

    const lastItem = await this.repository.findOne({
      where: {},
      order: {
        sortOrder: 'DESC',
      },
      select: {
        sortOrder: true,
      },
    });
    const nextSortOrder = (lastItem?.sortOrder ?? -1) + 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const materialKey = await this.generateUniqueKey(baseKey);

      const item = this.repository.create({
        materialKey,
        label,
        unitKey,
        category: dto.category?.trim() || null,
        price: dto.price ?? null,
        isActive: dto.isActive ?? true,
        sortOrder: nextSortOrder,
      });
      
      try {
        return await this.repository.save(item);
      } catch (error) {
        const isUniqueViolation =
          error instanceof QueryFailedError &&
          (
            error as QueryFailedError & {
              driverError?: { code?: string };
            }
          ).driverError?.code === '23505';

        if (!isUniqueViolation || attempt === maxAttempts - 1) {
          throw error;
        }
      }
    }

    throw new BadRequestException(
      'Unable to generate a unique material key',
    );
  }

  // Метадані матеріалів для відображення в уже створених проєктах.
  // Не фільтруємо isActive: старі неактивні матеріали теж мають відображатися.
  // Ціну не повертаємо.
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
      const unitKey = dto.unitKey.trim();

      if (!unitKey) {
        throw new BadRequestException('Material unit is required');
      }

      item.unitKey = unitKey;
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

  // Пошук актуальних цін для серверного розрахунку.
  // Використовувати тільки всередині серверної логіки.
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

  private createBaseKey(label: string): string {
    return (
      label
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 80) || 'material'
    );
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
