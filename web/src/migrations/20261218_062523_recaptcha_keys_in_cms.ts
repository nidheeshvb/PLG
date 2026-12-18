import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "recaptcha_site_key" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "recaptcha_secret_key" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "recaptcha_site_key";
  ALTER TABLE "site_settings" DROP COLUMN "recaptcha_secret_key";`)
}
