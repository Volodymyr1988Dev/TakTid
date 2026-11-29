
import {
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Query,
  Req,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

//import { AuthGuard } from '../types/auth/guard';
import type { AuthRequest } from '../types';

import {
  ProjectImageInteractionType,
} from '../entities/Project/ProjectImageInteraction';

import {
  ProjectImageInteractionsService,
} from '../services/ProjectImageInteractions.service';

@ApiTags('Project Image Interactions')
@Controller('project-images')
//@UseGuards(AuthGuard)
export class ProjectImageInteractionsController {
  constructor(
    private readonly interactionsService:
      ProjectImageInteractionsService,
  ) {}

  private getUserId(req: AuthRequest): string {
    const userId = req.user?.id;

    if (!userId) {
      throw new UnauthorizedException();
    }

    return userId;
  }

  // =========================
  // LIKE
  // =========================

  @Put(':imageId/like')
  setLike(
    @Param('imageId') imageId: string,
    @Req() req: AuthRequest,
  ) {
    return this.interactionsService.setLike(
      this.getUserId(req),
      imageId,
      true,
    );
  }

  @Delete(':imageId/like')
  removeLike(
    @Param('imageId') imageId: string,
    @Req() req: AuthRequest,
  ) {
    return this.interactionsService.setLike(
      this.getUserId(req),
      imageId,
      false,
    );
  }

  // =========================
  // BOOKMARK
  // =========================

  @Put(':imageId/bookmark')
  setBookmark(
    @Param('imageId') imageId: string,
    @Req() req: AuthRequest,
  ) {
    return this.interactionsService.setBookmark(
      this.getUserId(req),
      imageId,
      true,
    );
  }

  @Delete(':imageId/bookmark')
  removeBookmark(
    @Param('imageId') imageId: string,
    @Req() req: AuthRequest,
  ) {
    return this.interactionsService.setBookmark(
      this.getUserId(req),
      imageId,
      false,
    );
  }

  // =========================
  // MY LIKES
  // =========================

  @Get('my/likes')
  getMyLikes(
    @Req() req: AuthRequest,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.interactionsService.getMyImages(
      this.getUserId(req),
      ProjectImageInteractionType.LIKE,
      Number(page),
      Number(limit),
    );
  }

  // =========================
  // MY BOOKMARKS
  // =========================

  @Get('my/bookmarks')
  getMyBookmarks(
    @Req() req: AuthRequest,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.interactionsService.getMyImages(
      this.getUserId(req),
      ProjectImageInteractionType.BOOKMARK,
      Number(page),
      Number(limit),
    );
  }
}