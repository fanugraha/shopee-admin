alter table settings add column if not exists logo_url text;

insert into storage.buckets (id, name, public)
values ('store-assets', 'store-assets', true)
on conflict (id) do nothing;

create policy "store_assets_public_read" on storage.objects
for select using (bucket_id = 'store-assets');

create policy "store_assets_owner_insert" on storage.objects
for insert to authenticated with check (bucket_id = 'store-assets' and is_owner());

create policy "store_assets_owner_update" on storage.objects
for update to authenticated using (bucket_id = 'store-assets' and is_owner());

create policy "store_assets_owner_delete" on storage.objects
for delete to authenticated using (bucket_id = 'store-assets' and is_owner());
