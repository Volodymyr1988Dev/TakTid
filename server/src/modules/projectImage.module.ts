import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Projects } from '../entities/Project/Project';
import { ProjectImage } from '../entities/Project/ProjectImages';
import { ProjectImagesController } from '../controllers/ProjectImages.controller';
import { ProjectImagesService } from '../services/ProjectImages.service';
import { ProjectImageInteraction } from '../entities/Project/ProjectImageInteraction';
import { ProjectImageInteractionsController } from '../controllers/ProjectImageInteractions.controller';  
import { ProjectImageInteractionsService } from '../services/ProjectImageInteractions.service'; 

@Module({
  imports: [TypeOrmModule.forFeature([ProjectImage, Projects,  ProjectImageInteraction,])],
  providers: [ProjectImagesService,  ProjectImageInteractionsService],
  controllers: [ProjectImagesController, ProjectImageInteractionsController],
  exports: [ProjectImagesService, ProjectImageInteractionsService],
})
export class ProjectImagesModule {}
