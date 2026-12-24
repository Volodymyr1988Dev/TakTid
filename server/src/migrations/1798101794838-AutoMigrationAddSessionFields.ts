import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigrationAddSessionFields1798101794838 implements MigrationInterface {
    name = 'AutoMigrationAddSessionFields1798101794838'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sessions" ADD "previous_refresh_token" character varying`);
        await queryRunner.query(`ALTER TABLE "sessions" ADD "previous_refresh_token_valid_until" TIMESTAMP`);
        await queryRunner.query(`CREATE INDEX "IDX_7d9207beb63d47b952d884e560" ON "sessions" ("previous_refresh_token_valid_until") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_7d9207beb63d47b952d884e560"`);
        await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN "previous_refresh_token_valid_until"`);
        await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN "previous_refresh_token"`);
    }

}
