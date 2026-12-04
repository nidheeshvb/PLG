import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_footer_style" AS ENUM('standard', 'aboutUs');
  CREATE TYPE "public"."enum__pages_v_version_footer_style" AS ENUM('standard', 'aboutUs');
  ALTER TABLE "pages" ADD COLUMN "footer_style" "enum_pages_footer_style" DEFAULT 'standard';
  ALTER TABLE "_pages_v" ADD COLUMN "version_footer_style" "enum__pages_v_version_footer_style" DEFAULT 'standard';
  ALTER TABLE "site_settings_legal_links" ADD COLUMN "short_label" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "footer_style";
  ALTER TABLE "_pages_v" DROP COLUMN "version_footer_style";
  ALTER TABLE "site_settings_legal_links" DROP COLUMN "short_label";
  DROP TYPE "public"."enum_pages_footer_style";
  DROP TYPE "public"."enum__pages_v_version_footer_style";`)
}
