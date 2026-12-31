import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigrationAddMaterialCatalogItem1798654741437 implements MigrationInterface {
    name = 'AutoMigrationAddMaterialCatalogItem1798654741437'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "material_catalog_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "materialKey" character varying(100) NOT NULL, "label" character varying(200) NOT NULL, "unitKey" character varying(50) NOT NULL, "category" character varying(100), "price" numeric(10,2), "isActive" boolean NOT NULL DEFAULT true, "sortOrder" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_590d7c2fca97b21197b0b803b78" UNIQUE ("materialKey"), CONSTRAINT "PK_570de565d487276b45bb158fcec" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "material_catalog_items"`);
    }

}
