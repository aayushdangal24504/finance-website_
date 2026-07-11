-- Loom schema rollback (selective)
-- IMPORTANT: Run this only in the WRONG Supabase project.
-- This targets only the Loom object names. It does not drop the public schema or unrelated tables.
-- FIRST verify that these exact table/bucket names did not exist before Loom was added.
-- If any of these names belong to another app, STOP and do not run this file.

begin;

-- Remove the trigger created by Loom. Do not remove auth.users itself.
drop trigger if exists on_auth_user_created on auth.users;

-- Remove only Loom's receipt storage policies and bucket.
-- If the receipts bucket existed before, remove these lines before running.
drop policy if exists receipts_storage_read on storage.objects;
drop policy if exists receipts_storage_insert on storage.objects;
drop policy if exists receipts_storage_delete on storage.objects;
delete from storage.objects where bucket_id = 'receipts';
delete from storage.buckets where id = 'receipts';

-- Drop only Loom's exact table names. CASCADE removes their own RLS policies,
-- indexes, and relationships without dropping unrelated tables.
drop table if exists public.product_materials cascade;
drop table if exists public.receipts cascade;
drop table if exists public.products cascade;
drop table if exists public.transactions cascade;
-- public.categories is intentionally preserved because it may belong to another app.
-- Loom's original script did not insert category rows into it.
drop table if exists public.settings cascade;
drop table if exists public.profiles cascade;
drop table if exists public.activity_logs cascade;

-- The Loom functions are intentionally left in place by default. `set_updated_at`
-- is a generic function and could be used by another app's tables. They are harmless.
-- Only drop them after confirming they were created by Loom and have no other users:
-- drop function if exists public.handle_new_user();
-- drop function if exists public.set_updated_at();

commit;
