import {
  Injectable,
  NotFoundException,
  BadRequestException,
  BadGatewayException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ProjectImage } from '../entities/Project/ProjectImages';
import { Projects } from '../entities';
import cloudinary from '../config/cloudinary.config';
import { Readable } from 'stream';
import { UploadApiResponse } from 'cloudinary';
//import { Express } from 'express';
import { ProjectImageComment } from '../entities/Project/ProjectImageComment';
import pLimit from 'p-limit';
import {
  ProjectImageInteraction,
  ProjectImageInteractionType,
} from '../entities/Project/ProjectImageInteraction';

@Injectable()
export class ProjectImagesService {
  constructor(
    @InjectRepository(ProjectImage)
    private readonly imageRepo: Repository<ProjectImage>,

    @InjectRepository(Projects)
    private readonly projectRepo: Repository<Projects>,

    @InjectRepository(ProjectImageInteraction)
    private readonly interactionRepo: Repository<ProjectImageInteraction>,

    @InjectRepository(ProjectImageComment)
    private readonly commentRepo: Repository<ProjectImageComment>,
  ) {}

  async uploadMultiple(
    projectId: string,
    files: Express.Multer.File[],
  ): Promise<ProjectImage[]> {
    const project = await this.projectRepo.findOneBy({ id: projectId });
    if (!project) throw new NotFoundException();
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }
    const limitUpload = pLimit(3);
    const uploadedPublicIds: string[] = [];
    const savedPublicIds: string[] = [];
    const results = await Promise.allSettled(
      files.map((file) =>
        limitUpload(async () => {
          const uploaded = await this.uploadToCloudinary(
            file.buffer,
            projectId,
          );

          uploadedPublicIds.push(uploaded.public_id);

          const image = this.imageRepo.create({
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
            project,
          } as Partial<ProjectImage>);

          const saved = await this.imageRepo.save(image);

          savedPublicIds.push(uploaded.public_id);

          return saved;
        }),
      ),
    );

    const failed = results.find(
      (result): result is PromiseRejectedResult =>
        result.status === 'rejected',
    );

    if (failed) {
      let databaseCleanupSucceeded = true;
      if (uploadedPublicIds.length > 0) {
        try {
          await this.imageRepo.delete({
            publicId: In(uploadedPublicIds),
          });
        } catch (error) {
          databaseCleanupSucceeded = false;
          console.error(
            '[ProjectImages] Failed to clean up database records:',
            error,
          );
        }

        const idsToDelete = databaseCleanupSucceeded
        ? uploadedPublicIds
        : uploadedPublicIds.filter(
            (id) => !savedPublicIds.includes(id),
          );
        const cleanupResults = await Promise.allSettled(
          idsToDelete.map(async (publicId) => {
            const result = await cloudinary.uploader.destroy(publicId);

            if (
              result.result !== 'ok' &&
              result.result !== 'not found'
            ) {
              throw new Error(
                `Cloudinary destroy returned: ${result.result}`,
              );
            }
          }),
        );

        cleanupResults.forEach((result, index) => {
          if (result.status === 'rejected') {
            console.error(
              '[ProjectImages] Failed to delete Cloudinary file:',
              idsToDelete[index],
              result.reason,
            );
          }
        });
      }

      throw failed.reason instanceof Error
        ? failed.reason
        : new Error('Project images upload failed');
    }

    return results.map((result) => {
      if (result.status !== 'fulfilled') {
        throw new Error('Unexpected image upload failure');
      }

      return result.value;
    });
  }

  async getByProject(projectId: string, page: number, limit: number, userId: string) {
    if (
      !Number.isFinite(page) ||
      !Number.isFinite(limit) ||
      page < 1 ||
      limit < 1
    ) {
      throw new BadRequestException('Invalid pagination');
    }
    
    const safePage = Math.floor(page);
    const safeLimit = Math.min(100, Math.floor(limit));
    if (safePage < 1 || safeLimit < 1) {
      throw new BadRequestException('Invalid pagination')
    }

    const [data, total] = await this.imageRepo.findAndCount({
      where: { project: { id: projectId } },
      order: { createdAt: 'DESC' },
      //take: limit,
      take: safeLimit,
      //skip: (page - 1) * limit,
      skip: (safePage - 1) * safeLimit,
    });
    const imageIds = data.map((image) => image.id);

    const commentCounts = imageIds.length
      ? await this.commentRepo
          .createQueryBuilder('comment')
          .select('comment.imageId', 'imageId')
          .addSelect('COUNT(*)', 'count')
          .where('comment.imageId IN (:...imageIds)', { imageIds })
          .groupBy('comment.imageId')
          .getRawMany<{ imageId: string; count: string }>()
      : [];

    const commentsCountMap = new Map(
      commentCounts.map(item => [
        item.imageId,
        Number(item.count),
      ]),
    );

    // Якщо сторінка порожня, не виконуємо зайвий запит.
    const interactions = imageIds.length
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
      interactions
        .filter(
          (item) =>
            item.type === ProjectImageInteractionType.LIKE,
        )
        .map((item) => item.image.id),
    );

    const bookmarkedIds = new Set(
      interactions
        .filter(
          (item) =>
            item.type === ProjectImageInteractionType.BOOKMARK,
        )
        .map((item) => item.image.id),
    );

    return {
      //data,
      data: data.map((image) => ({
        ...image,
        isLiked: likedIds.has(image.id),
        isBookmarked: bookmarkedIds.has(image.id),
        commentsCount: commentsCountMap.get(image.id) ?? 0,
      })),
      total,
      //page,
      page: safePage,
      //lastPage: Math.ceil(total / limit),
      lastPage: Math.ceil(total / safeLimit),
    };
  }

  async getImageForDownload(
    imageId: string,
  ): Promise<{
    buffer: Buffer;
    contentType: string;
    extension: string;
  }> {
    const image = await this.imageRepo.findOne({
      where: { id: imageId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    try {
      // Отримуємо фото за URL, який збережений у базі.
      const response = await fetch(image.url);

      if (!response.ok) {
        throw new BadGatewayException(
          'Failed to retrieve image from Cloudinary',
        );
      }

      const contentType = (
        response.headers.get('content-type') ?? ''
      )
        .split(';')[0]
        .trim()
        .toLowerCase();

      // Дозволяємо віддавати тільки зображення.
      if (!contentType.startsWith('image/')) {
        throw new BadGatewayException(
          'Invalid image content type',
        );
      }

      const buffer = Buffer.from(
        await response.arrayBuffer(),
      );

      if (!buffer.length) {
        throw new BadGatewayException(
          'Downloaded image is empty',
        );
      }

      const extensionMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'avif',
        'image/gif': 'gif',
        'image/svg+xml': 'svg',
        'image/bmp': 'bmp',
        'image/tiff': 'tiff',
        'image/heic': 'heic',
      };

      const extension =
        extensionMap[contentType] ?? 'jpg';

      return {
        buffer,
        contentType,
        extension,
      };
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }

      console.error(
        '[ProjectImages] Download failed:',
        error,
      );

      throw new BadGatewayException(
        'Could not download image',
      );
    }
  }

  async removeByProject(projectId: string): Promise<void> {
    const images = await this.imageRepo.find({
      where: { project: { id: projectId } },
    });

    await Promise.all(
      images.map(async (image) => {
        try {
          await cloudinary.uploader.destroy(image.publicId);
        } catch (e) {
          console.warn('Cloudinary delete failed:', image.publicId, e);
        }
      }),
    );

    await this.imageRepo.remove(images);
  }

  async remove(imageId: string) {
    const image = await this.imageRepo.findOne({
      where: { id: imageId },
    });

    //if (!image) { throw new NotFoundException('Image not found')}
    if (!image) return;

    //await cloudinary.uploader.destroy(image.publicId);
    try {
      await cloudinary.uploader.destroy(image.publicId);
    } catch (e) {
      console.warn('Cloudinary delete failed:', image.publicId, e);
    }

    await this.imageRepo.remove(image);
  }
  private uploadToCloudinary(
    buffer: Buffer,
    projectId: string,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `projects/${projectId}`,
          transformation: [
            {
              width: 1600,
              height: 1600,
              crop: 'limit',
            },
            {
              quality: 'auto',
              fetch_format: 'auto',
            },
          ],
        },
        (error, result) => {
          if (error) return reject(new Error(error.message));
          if (!result) {
            return reject(new Error('Cloudinary upload failed'));
          }
          resolve(result);
        },
      );

      Readable.from(buffer).pipe(uploadStream);
    });
  }
}
