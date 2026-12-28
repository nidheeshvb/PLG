import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_media_text" ADD COLUMN "image_label" varchar;
  ALTER TABLE "_pages_v_blocks_media_text" ADD COLUMN "image_label" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "film_poster_id" integer;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_film_poster_id_media_id_fk" FOREIGN KEY ("film_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "case_studies_film_poster_idx" ON "case_studies" USING btree ("film_poster_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "case_studies" DROP CONSTRAINT "case_studies_film_poster_id_media_id_fk";
  
  DROP INDEX "case_studies_film_poster_idx";
  ALTER TABLE "pages_blocks_media_text" DROP COLUMN "image_label";
  ALTER TABLE "_pages_v_blocks_media_text" DROP COLUMN "image_label";
  ALTER TABLE "case_studies" DROP COLUMN "film_poster_id";`)
}
