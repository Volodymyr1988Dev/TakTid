import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UnauthorizedException,
} from '@nestjs/common'

import { ApiTags } from '@nestjs/swagger'

import type { AuthRequest } from '../types'

import { ProjectImageCommentsService } from '../services/ProjectImageComments.service'

import {
  CreateProjectImageCommentDto,
  UpdateProjectImageCommentDto,
} from '../types/project/ProjectImageComment.dto'

@ApiTags('Project Image Comments')
@Controller('project-images')
export class ProjectImageCommentsController {
  constructor(
    private readonly commentsService: ProjectImageCommentsService,
  ) {}

  private getUserId(req: AuthRequest): string {
    const userId = req.user?.id

    if (!userId) {
      throw new UnauthorizedException()
    }

    return userId
  }

  @Get(':imageId/comments')
  getByImage(
    @Param('imageId') imageId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.commentsService.getByImage(
      imageId,
      Number(page),
      Number(limit),
    )
  }

  @Post(':imageId/comments')
  create(
    @Param('imageId') imageId: string,
    @Body() dto: CreateProjectImageCommentDto,
    @Req() req: AuthRequest,
  ) {
    return this.commentsService.create(
      imageId,
      this.getUserId(req),
      dto,
    )
  }

  @Patch('comments/:commentId')
  update(
    @Param('commentId') commentId: string,
    @Body() dto: UpdateProjectImageCommentDto,
    @Req() req: AuthRequest,
  ) {
    return this.commentsService.update(
      commentId,
      this.getUserId(req),
      dto.content,
    )
  }

  @Delete('comments/:commentId')
  remove(
    @Param('commentId') commentId: string,
    @Req() req: AuthRequest,
  ) {
    return this.commentsService.remove(
      commentId,
      this.getUserId(req),
      req.user?.isAdmin === true,
    )
  }
}