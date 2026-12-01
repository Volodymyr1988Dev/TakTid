import {
  Controller,
  Delete,
  Param,
  Query,
  Post,
  UseInterceptors,
  UseGuards,
  Get,
  Res,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../types/auth/admin.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ProjectImagesService } from '../services/ProjectImages.service';
import { UploadedFiles } from '@nestjs/common/decorators/http/route-params.decorator';
import type { AuthRequest } from '../types';

@ApiTags('Project Images')
@Controller('project-images')
export class ProjectImagesController {
  constructor(private readonly imagesService: ProjectImagesService) {}

   private getUserId(req: AuthRequest): string {
    const userId = req.user?.id;

    if (!userId) {
      throw new UnauthorizedException();
    }

    return userId;
  }

  @Get(':imageId/download')
  @UseGuards(AdminGuard)
  async download(
    @Param('imageId') imageId: string,
    @Res() res: Response,
  ): Promise<void> {
    const {
      buffer,
      contentType,
      extension,
    } = await this.imagesService.getImageForDownload(
      imageId,
    );

    const filename = `photo-${imageId}.${extension}`;

    res.setHeader('Content-Type', contentType);

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`,
    );

    res.setHeader(
      'Content-Length',
      buffer.length,
    );

    res.setHeader(
      'Cache-Control',
      'private, no-store',
    );

    res.setHeader(
      'X-Content-Type-Options',
      'nosniff',
    );

    res.send(buffer);
  }

  @Post(':projectId')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  uploadMultiple(
    @Param('projectId') projectId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.imagesService.uploadMultiple(projectId, files);
  }

  @Get('project/:projectId')
  getByProject(
    @Param('projectId') projectId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '5',
    @Req() req: AuthRequest,
  ) {
    return this.imagesService.getByProject(
      projectId,
      Number(page),
      Number(limit),
      this.getUserId(req),
    );
  }

  @UseGuards(AdminGuard)
  @Delete(':imageId')
  remove(@Param('imageId') imageId: string) {
    return this.imagesService.remove(imageId);
  }
}
