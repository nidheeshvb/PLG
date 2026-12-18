import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_form" ADD COLUMN "spam_check" boolean DEFAULT true;
  ALTER TABLE "_pages_v_blocks_form" ADD COLUMN "spam_check" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_form" DROP COLUMN "spam_check";
  ALTER TABLE "_pages_v_blocks_form" DROP COLUMN "spam_check";`)
}
