
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';

import { User } from '../User/User';
import { ProjectImage } from './ProjectImages';

export enum ProjectImageInteractionType {
  LIKE = 'LIKE',
  BOOKMARK = 'BOOKMARK',
}

@Entity('project_image_interactions')
@Index(
  'IDX_project_image_interaction_unique',
  ['user', 'image', 'type'],
  { unique: true },
)
export class ProjectImageInteraction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(
    () => User,
    { onDelete: 'CASCADE', nullable: false },
  )
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ManyToOne(
    () => ProjectImage,
    { onDelete: 'CASCADE', nullable: false },
  )
  @JoinColumn({ name: 'imageId' })
  image!: ProjectImage;

  @Column({
    type: 'enum',
    enum: ProjectImageInteractionType,
  })
  type!: ProjectImageInteractionType;

  @CreateDateColumn()
  createdAt!: Date;
}
