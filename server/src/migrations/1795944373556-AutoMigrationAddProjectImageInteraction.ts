import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigrationAddProjectImageInteraction1795944373556 implements MigrationInterface {
    name = 'AutoMigrationAddProjectImageInteraction1795944373556'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."project_image_interactions_type_enum" AS ENUM('LIKE', 'BOOKMARK')`);
        await queryRunner.query(`CREATE TABLE "project_image_interactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."project_image_interactions_type_enum" NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid NOT NULL, "imageId" uuid NOT NULL, CONSTRAINT "PK_f5dc39c1bd9ab186f3928aa2b25" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_project_image_interaction_unique" ON "project_image_interactions" ("userId", "imageId", "type") `);
        await queryRunner.query(`ALTER TABLE "project_image_interactions" ADD CONSTRAINT "FK_abb9a4fd0131c6d02c8c0f163f5" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "project_image_interactions" ADD CONSTRAINT "FK_ada523d9754591f3150b2afacb0" FOREIGN KEY ("imageId") REFERENCES "project_images"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "project_image_interactions" DROP CONSTRAINT "FK_ada523d9754591f3150b2afacb0"`);
        await queryRunner.query(`ALTER TABLE "project_image_interactions" DROP CONSTRAINT "FK_abb9a4fd0131c6d02c8c0f163f5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_project_image_interaction_unique"`);
        await queryRunner.query(`DROP TABLE "project_image_interactions"`);
        await queryRunner.query(`DROP TYPE "public"."project_image_interactions_type_enum"`);
    }

}
