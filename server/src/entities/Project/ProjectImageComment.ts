
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm'

import { ProjectImage } from './ProjectImages'
import { User } from '../User/User'

@Entity('project_image_comments')
@Index(
  'IDX_project_image_comments_image_created',
  ['imageId', 'createdAt'],
)
export class ProjectImageComment {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({
    type: 'varchar',
    length: 2000,
  })
  content!: string

  @Column({ type: 'uuid' })
  imageId!: string

  @Column({ type: 'uuid' })
  userId!: string

  @CreateDateColumn({
    type: 'timestamp',
  })
  createdAt!: Date

  @UpdateDateColumn({
    type: 'timestamp',
  })
  updatedAt!: Date

  @ManyToOne(
    () => ProjectImage,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'imageId' })
  image!: ProjectImage

  @ManyToOne(
    () => User,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'userId' })
  user!: User
}