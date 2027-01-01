import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigrationDeletePriceFromList1798792558345 implements MigrationInterface {
    name = 'AutoMigrationDeletePriceFromList1798792558345'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "project_material_items" DROP COLUMN "price"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "project_material_items" ADD "price" numeric(10,2)`);
    }

}
