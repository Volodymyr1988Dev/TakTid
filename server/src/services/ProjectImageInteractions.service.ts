
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';

import {
  ProjectImageInteraction,
  ProjectImageInteractionType,
} from '../entities/Project/ProjectImageInteraction';

import { ProjectImage } from '../entities/Project/ProjectImages';

@Injectable()
export class ProjectImageInteractionsService {
  constructor(
    @InjectRepository(ProjectImageInteraction)
    private readonly interactionRepo: Repository<ProjectImageInteraction>,

    @InjectRepository(ProjectImage)
    private readonly imageRepo: Repository<ProjectImage>,
  ) {}

  // =========================
  // LIKE
  // =========================

  async setLike(
    userId: string,
    imageId: string,
    active: boolean,
  ) {
    return this.setInteraction(
      userId,
      imageId,
      ProjectImageInteractionType.LIKE,
      active,
    );
  }

  // =========================
  // BOOKMARK
  // =========================

  async setBookmark(
    userId: string,
    imageId: string,
    active: boolean,
  ) {
    return this.setInteraction(
      userId,
      imageId,
      ProjectImageInteractionType.BOOKMARK,
      active,
    );
  }

  // =========================
  // COMMON INTERACTION
  // =========================

  private async setInteraction(
    userId: string,
    imageId: string,
    type: ProjectImageInteractionType,
    active: boolean,
  ) {
    const imageExists = await this.imageRepo.exists({
      where: { id: imageId },
    });

    if (!imageExists) {
      throw new NotFoundException('Image not found');
    }

    if (active) {
      // Повторний PUT не створить дубль завдяки unique index.
      await this.interactionRepo
        .createQueryBuilder()
        .insert()
        .into(ProjectImageInteraction)
        .values({
          user: { id: userId },
          image: { id: imageId },
          type,
        })
        .orIgnore()
        .execute();
    } else {
      await this.interactionRepo.delete({
        user: { id: userId },
        image: { id: imageId },
        type,
      });
    }

    return {
      imageId,
      type,
      active,
    };
  }

  // =========================
  // MY LIKES / BOOKMARKS
  // =========================

  async getMyImages(
    userId: string,
    type: ProjectImageInteractionType,
    page = 1,
    limit = 20,
  ) {
    const safePage = Math.max(1, Math.floor(page));
    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(limit)),
    );

    if (!Number.isFinite(safePage) || !Number.isFinite(safeLimit)) {
      throw new BadRequestException('Invalid pagination');
    }

    const [interactions, total] =
      await this.interactionRepo.findAndCount({
        where: {
          user: { id: userId },
          type,
        },
        relations: {
          image: {
            project: true,
          },
        },
        order: {
          createdAt: 'DESC',
        },
        take: safeLimit,
        skip: (safePage - 1) * safeLimit,
      });

    const images = interactions
      .filter((item) => item.image)
      .map((item) => item.image);

    const imageIds = images.map((image) => image.id);

    const allInteractions = imageIds.length
      ? await this.interactionRepo.find({
          where: {
            user: { id: userId },
            image: { id: In(imageIds) },
          },
          relations: {
            image: true,
          },
        })
      : [];

    const likedIds = new Set(
      allInteractions
        .filter(
          (item) =>
            item.type === ProjectImageInteractionType.LIKE,
        )
        .map((item) => item.image.id),
    );

    const bookmarkedIds = new Set(
      allInteractions
        .filter(
          (item) =>
            item.type === ProjectImageInteractionType.BOOKMARK,
        )
        .map((item) => item.image.id),
    );

    return {
      data: images.map((image) => ({
        ...image,
        isLiked: likedIds.has(image.id),
        isBookmarked: bookmarkedIds.has(image.id),
      })),
      total,
      page: safePage,
      lastPage: Math.ceil(total / safeLimit),
    };
  }
}