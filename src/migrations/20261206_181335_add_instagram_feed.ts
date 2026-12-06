import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_instagram_feed_limit" AS ENUM('4', '6', '8', '12');
  CREATE TYPE "public"."enum__pages_v_blocks_instagram_feed_limit" AS ENUM('4', '6', '8', '12');
  CREATE TABLE "pages_blocks_instagram_feed" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"limit" "enum_pages_blocks_instagram_feed_limit" DEFAULT '8',
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_instagram_feed_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_instagram_feed" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"limit" "enum__pages_v_blocks_instagram_feed_limit" DEFAULT '8',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_instagram_feed_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "instagram" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"access_token" varchar,
  	"last_error" varchar,
  	"username" varchar,
  	"fetched_at" timestamp(3) with time zone,
  	"token_renewed_at" timestamp(3) with time zone,
  	"posts" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "pages_blocks_instagram_feed" ADD CONSTRAINT "pages_blocks_instagram_feed_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_instagram_feed_locales" ADD CONSTRAINT "pages_blocks_instagram_feed_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_instagram_feed"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_instagram_feed" ADD CONSTRAINT "_pages_v_blocks_instagram_feed_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_instagram_feed_locales" ADD CONSTRAINT "_pages_v_blocks_instagram_feed_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_instagram_feed"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_instagram_feed_order_idx" ON "pages_blocks_instagram_feed" USING btree ("_order");
  CREATE INDEX "pages_blocks_instagram_feed_parent_id_idx" ON "pages_blocks_instagram_feed" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_instagram_feed_path_idx" ON "pages_blocks_instagram_feed" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_instagram_feed_locales_locale_parent_id_unique" ON "pages_blocks_instagram_feed_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_instagram_feed_locales_parent_id_idx" ON "pages_blocks_instagram_feed_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_instagram_feed_order_idx" ON "_pages_v_blocks_instagram_feed" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_instagram_feed_parent_id_idx" ON "_pages_v_blocks_instagram_feed" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_instagram_feed_path_idx" ON "_pages_v_blocks_instagram_feed" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_instagram_feed_locales_locale_parent_id_uniq" ON "_pages_v_blocks_instagram_feed_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_instagram_feed_locales_parent_id_idx" ON "_pages_v_blocks_instagram_feed_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_instagram_feed" CASCADE;
  DROP TABLE "pages_blocks_instagram_feed_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_instagram_feed" CASCADE;
  DROP TABLE "_pages_v_blocks_instagram_feed_locales" CASCADE;
  DROP TABLE "instagram" CASCADE;
  DROP TYPE "public"."enum_pages_blocks_instagram_feed_limit";
  DROP TYPE "public"."enum__pages_v_blocks_instagram_feed_limit";`)
}
