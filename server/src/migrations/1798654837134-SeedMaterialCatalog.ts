
import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedMaterialCatalog1798654537134
  implements MigrationInterface
{
  name = 'SeedMaterialCatalog1798654537134';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const materials: Array<[string, string, string]> = [
      ['gutter_6m', 'Hängränna 6m', 'units.piece'],
      ['gutter_4m', 'Hängränna 4m', 'units.piece'],
      ['gutter_3m', 'Hängränna 3m', 'units.piece'],
      ['gutter_hook', 'Rännkrok', 'units.piece'],
      ['gutter_end', 'Ränngavel', 'units.piece'],
      ['gutter_joint', 'Rännskarv', 'units.piece'],
      ['outer_gutter_angle', 'Rännvinkel ytter', 'units.piece'],
      ['inner_gutter_angle', 'Rännvinkel inner', 'units.piece'],
      ['omvik', 'Omvik (omvikningskupa)', 'units.piece'],
      ['downpipe_2_5m', 'Stuprör 2.5m', 'units.piece'],
      ['downpipe_3m', 'Stuprör 3m', 'units.piece'],
      ['downpipe_4m', 'Stuprör 4m', 'units.piece'],
      ['downpipe_6m', 'Stuprör 6m', 'units.piece'],
      ['middle_section', 'Mellanstycke MST 87X500MM', 'units.piece'],
      ['downpipe_clamp', 'Stuprörssvep', 'units.piece'],
      ['leaf_strainer', 'Lövsil', 'units.piece'],
      ['pipe_angle', 'Rörvinkel', 'units.piece'],
      ['outlet', 'Utkastare', 'units.piece'],
      ['windboard_22x170_3_6m', 'Ytterpanelbräda 22x170 3.6m', 'units.piece'],
      ['windboard_22x170_4_8m', 'Ytterpanelbräda 22x170 4.8m', 'units.piece'],
      ['windboard_22x170_4_2m', 'Ytterpanelbräda 22x170 4.2m', 'units.piece'],
      ['windboard_22x170_5_4m', 'Ytterpanelbräda 22x170 5.4m', 'units.piece'],
      ['windboard_wood', 'Ytterpanelbräda (vindskivor trä)', 'units.meter'],
      ['windboard_22x195_4_8m', 'Ytterpanelbräda 22x195 4.8m', 'units.piece'],
      ['windboard_22x195_5_4m', 'Ytterpanelbräda 22x195 5.4m', 'units.piece'],
      ['windboard_22x195_3_6m', 'Ytterpanelbräda 22x195 3.6m', 'units.piece'],
      ['windboard_mixed', 'Ytterpanelbräda (vindskivor trä) 22x170 22x120 22x195 22x145', 'units.piece'],
      ['windboard_metal', 'Vindskiveplåt', 'units.piece'],
      ['roof_ladder_step', 'Bärläktsteg', 'units.piece'],
      ['snow_guard', 'Glidskydd', 'units.piece'],
      ['roof_sheathing_23x540_3_6m', 'Råspontlucka 23x540 3.6m', 'units.piece'],
      ['roof_sheathing_23x540_4_2m', 'Råspontlucka 23x540 4.2m', 'units.piece'],
      ['roof_sheathing_20x540_3_6m', 'Råspontlucka 20x540 3.6m', 'units.piece'],
      ['roof_sheathing_20x540_4_2m', 'Råspontlucka 20x540 4.2m', 'units.piece'],
      ['roof_sheathing_20x540_4_8m', 'Råspontlucka 20x540 4.8m', 'units.piece'],
      ['roof_sheathing_17mm', 'Råspont 17mm single', 'units.piece'],
      ['roof_sheathing_19mm', 'Råspont 19mm single', 'units.piece'],
      ['silicone', 'Tek7 / Silicone', 'units.tube'],
      ['pistol_nails', 'Nails for pistol', 'units.pack'],
      ['screws_55mm', 'Screws 55mm', 'units.piece'],
      ['metal_screws_33mm', '33mm plåtskruv', 'units.piece'],
      ['screws_42mm', '42mm skruv', 'units.piece'],
      ['wood_screws_30mm', '30mm träskruv', 'units.piece'],
      ['screw_120mm', 'Skruv 120mm', 'units.piece'],
      ['screw_75_80mm', 'Skruv 75 eller 80mm', 'units.piece'],
      ['wind_screw', 'Vindskruva', 'units.piece'],
      ['farmers_screw', 'Farmarskruv', 'units.piece'],
      ['clips', 'Clips', 'units.piece'],
      ['ridge_band', 'Nockband', 'units.meter'],
      ['bird_band', 'Fågelband', 'units.piece'],
      ['eave_flashing_2m', 'Fotplåt 2m', 'units.piece'],
      ['batten_25x48', 'Läkt standard 25x48', 'units.pack'],
      ['batten_12x50', 'Läkt tunn 12x50', 'units.piece'],
      ['triangle_batten', 'Trekantsläkt', 'units.meter'],
      ['rafter', 'Regel', 'units.meter'],
      ['rafter_45x45_4_8m', 'Gran hyvlad regel O/S V 45x45 4,8 m', 'units.piece'],
      ['rafter_45x45_3_6m', 'Gran hyvlad regel O/S V 45x45 3,6 m', 'units.piece'],
      ['short_rafter_45x45_2_5m', 'Gran vilmaregel kortregel 45x45 2.5 m', 'units.piece'],
      ['trash_bags', 'Sopsäckar', 'units.piece'],
      ['paint', 'Färg', 'units.bucket'],
      ['tape', 'Tejp', 'units.roll'],
      ['stifts', 'Stifts', 'units.piece'],
    ];

    for (let index = 0; index < materials.length; index++) {
      const [materialKey, label, unitKey] = materials[index];

      await queryRunner.query(
        `INSERT INTO "material_catalog_items"
          ("materialKey", "label", "unitKey", "category", "price", "isActive", "sortOrder")
         VALUES ($1, $2, $3, NULL, NULL, TRUE, $4)
         ON CONFLICT ("materialKey") DO NOTHING`,
        [materialKey, label, unitKey, index],
      );
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Intentionally keep seeded rows.
    // They may have been edited or used by administrators after migration.
  }
}
