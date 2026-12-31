
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Projects } from '../entities/Project/Project';
import { ProjectMaterialItem } from '../entities/Project/ProjectMaterialItem';
import { ProjectMaterial } from '../entities/Project/ProjectMaterial';

import { CreateMaterialListDto } from '../types/project/material/CreateMaterialList.dto';
import { UpdateMaterialListDto } from '../types/project/material/UpdateMaterialList.dto';

import { MaterialCatalogService } from './MaterialCatalog.service';

@Injectable()
export class ProjectMaterialService {
  constructor(
    @InjectRepository(ProjectMaterial)
    private readonly listRepo: Repository<ProjectMaterial>,
    private readonly materialCatalogService: MaterialCatalogService,
  ) {}

  private toResponse(list: ProjectMaterial | null) {
    if (!list) return null;

    return {
      id: list.id,
      projectId: list.projectId,
      title: list.title,
      other: list.other,
      createdAt: list.createdAt,
      updatedAt: list.updatedAt,
      items: (list.items ?? [])
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(item => ({
          id: item.id,
          materialKey: item.materialKey,
          quantity: item.quantity,
          note: item.note,
          sortOrder: item.sortOrder,
        })),
    };
  }

  private prepareItems(
    items: CreateMaterialListDto['items'] | UpdateMaterialListDto['items'],
  ) {
    return (items ?? [])
      .filter(item => {
        const quantity = Number(item.quantity);
        return (
          item.quantity !== null &&
          item.quantity !== undefined &&
          Number.isFinite(quantity) &&
          quantity > 0
        );
      })
      .map((item, index) => {
        const materialKey = item.materialKey.trim();

        if (!materialKey) {
          throw new BadRequestException('Material key is required');
        }

        return {
          materialKey,
          quantity: Number(item.quantity),
          note: item.note?.trim() || null,
          sortOrder: index,
        };
      });
  }

  async create(dto: CreateMaterialListDto) {
    return this.listRepo.manager.transaction(async manager => {
      const project = await manager.findOne(Projects, {
        where: { id: dto.projectId },
      });

      if (!project) {
        throw new NotFoundException('Project not found');
      }

      const exists = await manager.findOne(ProjectMaterial, {
        where: { projectId: dto.projectId },
      });

      if (exists) {
        throw new BadRequestException('Material list already exists');
      }

      const list = manager.create(ProjectMaterial, {
        project,
        projectId: dto.projectId,
        title: dto.title?.trim() || null,
        other: dto.other?.trim() || null,
      });

      await manager.save(ProjectMaterial, list);

      const preparedItems = this.prepareItems(dto.items);

      if (preparedItems.length > 0) {
        const items = preparedItems.map(item =>
          manager.create(ProjectMaterialItem, {
            materialId: list.id,
            ...item,
          }),
        );

        await manager.save(ProjectMaterialItem, items);
      }

      const result = await manager.findOne(ProjectMaterial, {
        where: { id: list.id },
        relations: { items: true },
      });

      return this.toResponse(result);
    });
  }

  async update(id: string, dto: UpdateMaterialListDto) {
    return this.listRepo.manager.transaction(async manager => {
      const list = await manager.findOne(ProjectMaterial, {
        where: { id },
      });

      if (!list) {
        throw new NotFoundException('Material list not found');
      }

      if (dto.title !== undefined) {
        list.title = dto.title.trim() || null;
      }

      if (dto.other !== undefined) {
        list.other = dto.other.trim() || null;
      }

      await manager.save(ProjectMaterial, list);

      // Replace project material items atomically inside this transaction.
      await manager.delete(ProjectMaterialItem, {
        materialId: list.id,
      });

      const preparedItems = this.prepareItems(dto.items);

      if (preparedItems.length > 0) {
        const items = preparedItems.map(item =>
          manager.create(ProjectMaterialItem, {
            materialId: list.id,
            ...item,
          }),
        );

        await manager.save(ProjectMaterialItem, items);
      }

      const result = await manager.findOne(ProjectMaterial, {
        where: { id: list.id },
        relations: { items: true },
      });

      return this.toResponse(result);
    });
  }

  async findByProject(projectId: string) {
    const list = await this.listRepo.findOne({
      where: { projectId },
      relations: { items: true },
      order: {
        items: { sortOrder: 'ASC' },
      },
    });

    return this.toResponse(list);
  }

  async calculateTotalPrice(projectId: string) {
    const materialList = await this.listRepo.findOne({
      where: { projectId },
      relations: { items: true },
    });

    if (!materialList) {
      throw new NotFoundException('Material list not found');
    }

    const items = (materialList.items ?? []).filter(
      item => Number(item.quantity ?? 0) > 0,
    );

    if (items.length === 0) {
      return {
        totalPrice: 0,
        currency: 'SEK',
      };
    }

    const catalogItems =
      await this.materialCatalogService.findByKeysForCalculation(
        items.map(item => item.materialKey),
      );

    const catalogMap = new Map(
      catalogItems.map(item => [item.materialKey, item]),
    );

    const missingMaterials: string[] = [];
    let total = 0;

    for (const item of items) {
      const catalogItem = catalogMap.get(item.materialKey);

      if (
        !catalogItem ||
        catalogItem.price === null ||
        catalogItem.price === undefined
      ) {
        missingMaterials.push(
          catalogItem?.label ?? item.materialKey,
        );
        continue;
      }

      const quantity = Number(item.quantity);
      const price = Number(catalogItem.price);

      if (
        !Number.isFinite(quantity) ||
        !Number.isFinite(price) ||
        quantity < 0 ||
        price < 0
      ) {
        throw new BadRequestException(
          'Invalid material quantity or price',
        );
      }

      total += quantity * price;
    }

    if (missingMaterials.length > 0) {
      throw new BadRequestException({
        message: 'Some materials do not have configured prices',
        missingMaterials: [...new Set(missingMaterials)],
      });
    }

    return {
      totalPrice: Number(total.toFixed(2)),
      currency: 'SEK',
    };
  }

  async remove(id: string): Promise<void> {
    const result = await this.listRepo.delete(id);

    if (!result.affected) {
      throw new NotFoundException('Material list not found');
    }
  }
}
