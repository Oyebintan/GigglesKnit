-- Dedicated GiggleKnit project. Only a project administrator can grant membership.
begin;
create table public.store_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.store_owners enable row level security;
revoke all on public.store_owners from public, anon, authenticated;
grant select on public.store_owners to authenticated;
create policy own_membership on public.store_owners for select to authenticated
  using (user_id = (select auth.uid()));

create table public.store_catalog (
  id integer primary key check (id = 1),
  revision bigint not null default 1,
  products jsonb not null check (jsonb_typeof(products) = 'array' and jsonb_array_length(products) > 0)
);
alter table public.store_catalog enable row level security;
revoke all on public.store_catalog from public, anon, authenticated;
grant select on public.store_catalog to anon, authenticated;
grant update(products, revision) on public.store_catalog to authenticated;
create policy published_items on public.store_catalog for select using (true);
create policy edit_catalog on public.store_catalog for update to authenticated
  using (exists(select 1 from public.store_owners where user_id = (select auth.uid())))
  with check (exists(select 1 from public.store_owners where user_id = (select auth.uid())));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('catalog','catalog',true,2097152,array['image/jpeg']);
create policy add_catalog_photo on storage.objects for insert to authenticated
  with check (bucket_id='catalog' and name ~ '^[a-z0-9-]+[.]jpg$'
    and exists(select 1 from public.store_owners where user_id = (select auth.uid())));
commit;
