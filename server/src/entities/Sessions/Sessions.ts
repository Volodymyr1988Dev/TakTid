import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { User } from '../index';
import { ApiProperty } from '@nestjs/swagger';

@Entity('sessions')
export class Session {
  @ApiProperty({
    description: 'Unique identifier for the time entry',
    example: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
  })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token!: string;

  @Column({ type: 'varchar', nullable: true })
  @ApiProperty({ example: 'refresh-token-value', nullable: true })
  refresh_token?: string | null;

  @Column({ type: 'varchar', nullable: true })
  previous_refresh_token!: string | null;

  @Index()
  @Column({ type: 'timestamp', nullable: true })
  previous_refresh_token_valid_until!: Date | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @ApiProperty({
    description: 'User associated with the session',
    type: () => User,
  })
  user!: User;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @ApiProperty({ example: '2025-02-01T12:00:00.000Z' })
  created_at!: Date;

  @Index()
  @Column({ type: 'timestamp', nullable: true })
  @ApiProperty({ example: '2025-02-01T12:10:00.000Z', nullable: true })
  lastActivityAt!: Date;

  @Index()
  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  @ApiProperty({ example: '2025-02-01T13:00:00.000Z' })
  expires_at!: Date;

  @Column({
    type: 'timestamp',
    //default: Date,
    nullable: true,
  })
  @ApiProperty({
    example: '2025-02-01T12:10:00.000Z',
    nullable: true,
  })
  access_token_expires_at!: Date;

  @Index()
  @Column({
    type: 'timestamp',
    //default: Date,
    nullable: true,
  })
  @ApiProperty({
    example: '2025-02-01T13:10:00.000Z',
    nullable: true,
  })
  refresh_token_expires_at!: Date;
}
