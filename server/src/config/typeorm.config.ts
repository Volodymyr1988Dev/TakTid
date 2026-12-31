import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from '../entities/User/User';
import { Projects } from '../entities/Project/Project';
import { ProjectAssignment } from '../entities/Project/ProjectAssignment';
import { Session } from '../entities/Sessions/Sessions';
import { TimeEntry } from '../entities/TimeEntries/TimeEntries';
import { ProjectImage } from '../entities/Project/ProjectImages';
import { UserSalaryHistory } from '../entities/User/SallaryHistory';
import { ProjectTask } from '../entities/Project/ProjectTask';
import { ProjectReceipt } from '../entities/Project/ProjectReceipt';
import { ProjectMaterial } from '../entities/Project/ProjectMaterial';
import { ProjectMaterialItem } from '../entities/Project/ProjectMaterialItem';
import { RegistrationApproval } from '../entities/Auth/RegistrationApproval';
import { PasswordResetToken } from '../entities/Auth/PasswordResetToken';
import { TimePeriodLock } from '../entities/TimePeriodLock/TimePeriodLock';
import { ProjectImageInteraction } from '../entities/Project/ProjectImageInteraction';
import { ProjectImageComment } from '../entities/Project/ProjectImageComment';
import { MaterialCatalogItem } from '../entities/Project/MaterialCatalogItem';

const useSSL = process.env.DATABASE_URL?.includes('neon.tech') ?? false;

export const baseConfig: DataSourceOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
  entities: [
    User,
    Projects,
    ProjectAssignment,
    Session,
    TimeEntry,
    ProjectImage,
    UserSalaryHistory,
    ProjectTask,
    ProjectReceipt,
    ProjectMaterial,
    ProjectMaterialItem,
    RegistrationApproval,
    PasswordResetToken,
    TimePeriodLock,
    ProjectImageInteraction,
    ProjectImageComment,
    MaterialCatalogItem,
  ],
  migrations: ['dist/migrations/*.js'],

  synchronize: false,
  //logging: true,
  logging: process.env.NODE_ENV !== 'production',
};

//console.log('DB URL:', process.env.DATABASE_URL);
export const AppDataSource = new DataSource({
  ...baseConfig,
  migrations: ['src/migrations/*.ts'],
});
