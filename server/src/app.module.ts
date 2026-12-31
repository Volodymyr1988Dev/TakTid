import { Module, Logger } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { baseConfig } from './config/typeorm.config';
import { AuthGuard } from './types/auth/guard';
import { AppService } from './app.service';
import { UserModule } from './modules/user.module';
import { AuthModule } from './modules/auth.module';
import { SessionModule } from './modules/session.module';
import { ProjectAssignmentModule } from './modules/project.assignment.module';
import { ProjectsModule } from './modules/project.module';
import { TimeEntryModule } from './modules/timeEntry.module';
import { ScheduleModule } from '@nestjs/schedule';
import { ProjectImagesModule } from './modules/projectImage.module';
import { ProjectStatsModule } from './modules/projectStats.module';
import { StatsModule } from './modules/stat.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CleanupModule } from './modules/cleanup.module';
import { SalaryHistoryModule } from './modules/salary-history.module';
import { ProjectTaskModule } from './modules/projectTask.module';
import { ProjectMaterialModule } from './modules/ProjectMaterial.module';
import { TimePeriodLockModule } from './modules/timePeriodLock.module';
import { MaterialCatalogModule } from './modules/materialCatalog.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      exclude: ['/api*'],
      serveRoot: '/',
    }),
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(baseConfig),
    ScheduleModule.forRoot(),
    UserModule,
    AuthModule,
    SessionModule,
    ProjectAssignmentModule,
    ProjectsModule,
    TimeEntryModule,
    ProjectImagesModule,
    ProjectStatsModule,
    StatsModule,
    CleanupModule,
    SalaryHistoryModule,
    ProjectTaskModule,
    ProjectMaterialModule,
    TimePeriodLockModule,
    MaterialCatalogModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule {
  private readonly logger = new Logger(AppModule.name);
}
