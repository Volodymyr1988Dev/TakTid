import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigrationAddProjectImageComment1796232114008 implements MigrationInterface {
    name = 'AutoMigrationAddProjectImageComment1796232114008'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "project_image_comments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content" character varying(2000) NOT NULL, "imageId" uuid NOT NULL, "userId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2721352b59a62f57cf2e2648d7c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_project_image_comments_image_created" ON "project_image_comments" ("imageId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "project_image_comments" ADD CONSTRAINT "FK_11ba186b9844857e8e23e2125c0" FOREIGN KEY ("imageId") REFERENCES "project_images"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "project_image_comments" ADD CONSTRAINT "FK_65152f932b71e644f1a6160c23c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "project_image_comments" DROP CONSTRAINT "FK_65152f932b71e644f1a6160c23c"`);
        await queryRunner.query(`ALTER TABLE "project_image_comments" DROP CONSTRAINT "FK_11ba186b9844857e8e23e2125c0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_project_image_comments_image_created"`);
        await queryRunner.query(`DROP TABLE "project_image_comments"`);
    }

}
