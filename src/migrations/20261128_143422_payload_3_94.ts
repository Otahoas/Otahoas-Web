import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;
  CREATE INDEX "pages_hero_links_locales_parent_id_idx" ON "pages_hero_links_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cta_links_locales_parent_id_idx" ON "pages_blocks_cta_links_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_calendar_embed_locales_parent_id_idx" ON "pages_blocks_calendar_embed_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_committee_members_locales_parent_id_idx" ON "pages_blocks_committee_members_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_committee_locales_parent_id_idx" ON "pages_blocks_committee_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_info_links_locales_parent_id_idx" ON "pages_blocks_contact_info_links_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_info_locales_parent_id_idx" ON "pages_blocks_contact_info_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_image_scroller_images_locales_parent_id_idx" ON "pages_blocks_image_scroller_images_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_content_columns_locales_parent_id_idx" ON "pages_blocks_content_columns_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_access_request_form_locales_parent_id_idx" ON "pages_blocks_access_request_form_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tilat_spaces_locales_parent_id_idx" ON "pages_blocks_tilat_spaces_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tilat_locales_parent_id_idx" ON "pages_blocks_tilat_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_content_with_banner_items_locales_parent_id_idx" ON "pages_blocks_content_with_banner_items_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_posts_carousel_locales_parent_id_idx" ON "pages_blocks_posts_carousel_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_locales_parent_id_idx" ON "pages_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_hero_links_locales_parent_id_idx" ON "_pages_v_version_hero_links_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cta_links_locales_parent_id_idx" ON "_pages_v_blocks_cta_links_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_calendar_embed_locales_parent_id_idx" ON "_pages_v_blocks_calendar_embed_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_committee_members_locales_parent_id_idx" ON "_pages_v_blocks_committee_members_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_committee_locales_parent_id_idx" ON "_pages_v_blocks_committee_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_info_links_locales_parent_id_idx" ON "_pages_v_blocks_contact_info_links_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_info_locales_parent_id_idx" ON "_pages_v_blocks_contact_info_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_image_scroller_images_locales_parent_id_idx" ON "_pages_v_blocks_image_scroller_images_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_content_columns_locales_parent_id_idx" ON "_pages_v_blocks_content_columns_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_access_request_form_locales_parent_id_idx" ON "_pages_v_blocks_access_request_form_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tilat_spaces_locales_parent_id_idx" ON "_pages_v_blocks_tilat_spaces_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tilat_locales_parent_id_idx" ON "_pages_v_blocks_tilat_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_content_with_banner_items_locales_parent_idx" ON "_pages_v_blocks_content_with_banner_items_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_posts_carousel_locales_parent_id_idx" ON "_pages_v_blocks_posts_carousel_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_locales_parent_id_idx" ON "_pages_v_locales" USING btree ("_parent_id");
  CREATE INDEX "posts_locales_parent_id_idx" ON "posts_locales" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_locales_parent_id_idx" ON "_posts_v_locales" USING btree ("_parent_id");
  CREATE INDEX "categories_locales_parent_id_idx" ON "categories_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_checkbox_locales_parent_id_idx" ON "forms_blocks_checkbox_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_country_locales_parent_id_idx" ON "forms_blocks_country_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_email_locales_parent_id_idx" ON "forms_blocks_email_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_message_locales_parent_id_idx" ON "forms_blocks_message_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_number_locales_parent_id_idx" ON "forms_blocks_number_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_select_options_locales_parent_id_idx" ON "forms_blocks_select_options_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_select_locales_parent_id_idx" ON "forms_blocks_select_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_state_locales_parent_id_idx" ON "forms_blocks_state_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_text_locales_parent_id_idx" ON "forms_blocks_text_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_textarea_locales_parent_id_idx" ON "forms_blocks_textarea_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_emails_locales_parent_id_idx" ON "forms_emails_locales" USING btree ("_parent_id");
  CREATE INDEX "forms_locales_parent_id_idx" ON "forms_locales" USING btree ("_parent_id");
  CREATE INDEX "search_locales_parent_id_idx" ON "search_locales" USING btree ("_parent_id");
  CREATE INDEX "header_nav_items_locales_parent_id_idx" ON "header_nav_items_locales" USING btree ("_parent_id");
  CREATE INDEX "header_locales_parent_id_idx" ON "header_locales" USING btree ("_parent_id");
  CREATE INDEX "footer_nav_items_locales_parent_id_idx" ON "footer_nav_items_locales" USING btree ("_parent_id");
  CREATE INDEX "reservation_emails_locales_parent_id_idx" ON "reservation_emails_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "pages_hero_links_locales_parent_id_idx";
  DROP INDEX "pages_blocks_cta_links_locales_parent_id_idx";
  DROP INDEX "pages_blocks_calendar_embed_locales_parent_id_idx";
  DROP INDEX "pages_blocks_committee_members_locales_parent_id_idx";
  DROP INDEX "pages_blocks_committee_locales_parent_id_idx";
  DROP INDEX "pages_blocks_contact_info_links_locales_parent_id_idx";
  DROP INDEX "pages_blocks_contact_info_locales_parent_id_idx";
  DROP INDEX "pages_blocks_image_scroller_images_locales_parent_id_idx";
  DROP INDEX "pages_blocks_content_columns_locales_parent_id_idx";
  DROP INDEX "pages_blocks_access_request_form_locales_parent_id_idx";
  DROP INDEX "pages_blocks_tilat_spaces_locales_parent_id_idx";
  DROP INDEX "pages_blocks_tilat_locales_parent_id_idx";
  DROP INDEX "pages_blocks_content_with_banner_items_locales_parent_id_idx";
  DROP INDEX "pages_blocks_posts_carousel_locales_parent_id_idx";
  DROP INDEX "pages_locales_parent_id_idx";
  DROP INDEX "_pages_v_version_hero_links_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_cta_links_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_calendar_embed_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_committee_members_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_committee_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_contact_info_links_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_contact_info_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_image_scroller_images_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_content_columns_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_access_request_form_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_tilat_spaces_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_tilat_locales_parent_id_idx";
  DROP INDEX "_pages_v_blocks_content_with_banner_items_locales_parent_idx";
  DROP INDEX "_pages_v_blocks_posts_carousel_locales_parent_id_idx";
  DROP INDEX "_pages_v_locales_parent_id_idx";
  DROP INDEX "posts_locales_parent_id_idx";
  DROP INDEX "_posts_v_locales_parent_id_idx";
  DROP INDEX "categories_locales_parent_id_idx";
  DROP INDEX "forms_blocks_checkbox_locales_parent_id_idx";
  DROP INDEX "forms_blocks_country_locales_parent_id_idx";
  DROP INDEX "forms_blocks_email_locales_parent_id_idx";
  DROP INDEX "forms_blocks_message_locales_parent_id_idx";
  DROP INDEX "forms_blocks_number_locales_parent_id_idx";
  DROP INDEX "forms_blocks_select_options_locales_parent_id_idx";
  DROP INDEX "forms_blocks_select_locales_parent_id_idx";
  DROP INDEX "forms_blocks_state_locales_parent_id_idx";
  DROP INDEX "forms_blocks_text_locales_parent_id_idx";
  DROP INDEX "forms_blocks_textarea_locales_parent_id_idx";
  DROP INDEX "forms_emails_locales_parent_id_idx";
  DROP INDEX "forms_locales_parent_id_idx";
  DROP INDEX "search_locales_parent_id_idx";
  DROP INDEX "header_nav_items_locales_parent_id_idx";
  DROP INDEX "header_locales_parent_id_idx";
  DROP INDEX "footer_nav_items_locales_parent_id_idx";
  DROP INDEX "reservation_emails_locales_parent_id_idx";
  ALTER TABLE "users" DROP COLUMN "reset_password_requested_at";`)
}
