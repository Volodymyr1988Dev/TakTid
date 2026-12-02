import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'

import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { ProjectImage } from '../entities/Project/ProjectImages'
import { ProjectImageComment } from '../entities/Project/ProjectImageComment'
import { CreateProjectImageCommentDto } from '../types/project/ProjectImageComment.dto'

@Injectable()
export class ProjectImageCommentsService {
  constructor(
    @InjectRepository(ProjectImageComment)
    private readonly commentRepo: Repository<ProjectImageComment>,

    @InjectRepository(ProjectImage)
    private readonly imageRepo: Repository<ProjectImage>,
  ) {}

  async getByImage(
    imageId: string,
    page: number,
    limit: number,
  ) {
    if (
    !Number.isFinite(page) ||
    !Number.isFinite(limit) ||
    page < 1 ||
    limit < 1
    ) {
    throw new BadRequestException('Invalid pagination')
    }

    const image = await this.imageRepo.findOneBy({
    id: imageId,
    })

    if (!image) {
    throw new NotFoundException('Image not found')
    }

    const safePage = Math.floor(page)
    const safeLimit = Math.min(50, Math.floor(limit))

    const [comments, total] =
      await this.commentRepo.findAndCount({
        where: { imageId },
        relations: { user: true },
        order: {
          createdAt: 'ASC',
        },
        take: safeLimit,
        skip: (safePage - 1) * safeLimit,
      })

    return {
      data: comments.map(comment => ({
        id: comment.id,
        content: comment.content,
        imageId: comment.imageId,
        userId: comment.userId,
        author: {
          id: comment.user?.id ?? comment.userId,
          name: comment.user?.name ?? 'Deleted user',
        },
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
      })),
      total,
      page: safePage,
      lastPage: Math.max(
        1,
        Math.ceil(total / safeLimit),
      ),
    }
  }

  async create(
    imageId: string,
    userId: string,
    dto: CreateProjectImageCommentDto,
  ) {
    const image = await this.imageRepo.findOneBy({
      id: imageId,
    })

    if (!image) {
      throw new NotFoundException('Image not found')
    }

    const content = dto.content.trim()

    if (!content || content.length > 2000) {
      throw new BadRequestException('Invalid comment')
    }

    const comment = this.commentRepo.create({
      content,
      imageId,
      userId,
    })

    const saved = await this.commentRepo.save(comment)

    return this.getOne(saved.id)
  }

  async update(
    commentId: string,
    userId: string,
    content: string,
  ) {
    const comment = await this.commentRepo.findOneBy({
      id: commentId,
    })

    if (!comment) {
      throw new NotFoundException('Comment not found')
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException()
    }

    const normalized = content.trim()

    if (!normalized || normalized.length > 2000) {
      throw new BadRequestException('Invalid comment')
    }

    comment.content = normalized

    await this.commentRepo.save(comment)

    return this.getOne(commentId)
  }

  async remove(
    commentId: string,
    userId: string,
    isAdmin: boolean,
  ) {
    const comment = await this.commentRepo.findOneBy({
      id: commentId,
    })

    if (!comment) {
      throw new NotFoundException('Comment not found')
    }

    if (
      comment.userId !== userId &&
      !isAdmin
    ) {
      throw new ForbiddenException()
    }

    await this.commentRepo.remove(comment)

    return { success: true }
  }

  private async getOne(id: string) {
    const comment = await this.commentRepo.findOne({
      where: { id },
      relations: { user: true },
    })

    if (!comment) {
      throw new NotFoundException('Comment not found')
    }

    return {
      id: comment.id,
      content: comment.content,
      imageId: comment.imageId,
      userId: comment.userId,
      author: {
        id: comment.user?.id ?? comment.userId,
        name: comment.user?.name ?? 'Deleted user',
      },
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }
  }
}