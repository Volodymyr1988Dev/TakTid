import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Projects } from '../entities/Project/Project';
import { ProjectImage } from '../entities/Project/ProjectImages';
import { ProjectImagesController } from '../controllers/ProjectImages.controller';
import { ProjectImagesService } from '../services/ProjectImages.service';
import { ProjectImageInteraction } from '../entities/Project/ProjectImageInteraction';
import { ProjectImageInteractionsController } from '../controllers/ProjectImageInteractions.controller';  
import { ProjectImageInteractionsService } from '../services/ProjectImageInteractions.service'; 
import { ProjectImageComment } from '../entities/Project/ProjectImageComment';
import { ProjectImageCommentsController } from '../controllers/ProjectImageComments.controller';
import { ProjectImageCommentsService } from '../services/ProjectImageComments.service'; 
import { User } from '../entities/User/User';

@Module({
  imports: [TypeOrmModule.forFeature([ProjectImage, Projects,  ProjectImageInteraction, ProjectImageComment, User ])],
  providers: [ProjectImagesService,  ProjectImageInteractionsService, ProjectImageCommentsService],
  controllers: [ProjectImagesController, ProjectImageInteractionsController, ProjectImageCommentsController],
  exports: [ProjectImagesService, ProjectImageInteractionsService, ProjectImageCommentsService],
})
export class ProjectImagesModule {}
