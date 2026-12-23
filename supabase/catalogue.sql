-- Mecmûa Catalogue v1. Run once in a new Supabase project's SQL Editor.
-- Configure email authentication and the Catalogue URL as an allowed redirect.
-- Public metadata is isolated from owner-only records; original files never
-- receive public access. A published image is a separate, resized preview.
begin;

create table public.catalogue_collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (length(trim(name)) between 1 and 100),
  description text not null default '' check (length(description) <= 500),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create unique index catalogue_collection_name_unique on public.catalogue_collections(owner_id, lower(name));
create table public.catalogue_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  collection_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  kind text not null default 'Other' check (kind in ('Art','Design','Textile','Photography','Document','Publication','Digital product','Other')),
  creator text not null default '', date_label text not null default '', place text not null default '', medium text not null default '',
  description text not null default '', source_url text not null default '', rights text not null default '', tags text not null default '',
  private_notes text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  price numeric(12,2) check (price is null or (price > 0 and price <= 1000000)),
  currency text not null default 'AUD' check (currency in ('AUD','USD','EUR','GBP','TRY')),
  checkout_url text not null default '' check (checkout_url = '' or (price is not null and checkout_url ~ '^https://buy[.]stripe[.]com/')),
  file_name text not null default '', mime_type text not null default '',
  file_path text, preview_path text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (collection_id, owner_id) references public.catalogue_collections(id, owner_id),
  check (file_path is null or file_path like owner_id::text || '/' || id::text || '/%'),
  check (preview_path is null or preview_path like owner_id::text || '/' || id::text || '/%')
);
create index catalogue_items_owner on public.catalogue_items(owner_id, created_at desc);

-- Public projection explicitly omits private notes, originals, email and internal file metadata.
create table public.catalogue_public_items (
  id uuid primary key references public.catalogue_items(id) on delete cascade,
  owner_id uuid not null,
  collection_name text not null,
  title text not null,
  kind text not null,
  creator text not null, date_label text not null, place text not null, medium text not null,
  description text not null, source_url text not null, rights text not null, tags text not null,
  price numeric(12,2), currency text not null, checkout_url text not null,
  preview_path text,
  published_at timestamptz not null default now()
);
create index catalogue_public_owner on public.catalogue_public_items(owner_id, published_at desc);
create index catalogue_public_preview on public.catalogue_public_items(preview_path);

alter table public.catalogue_collections enable row level security;
alter table public.catalogue_items enable row level security;
alter table public.catalogue_public_items enable row level security;
revoke all on public.catalogue_collections,public.catalogue_items,public.catalogue_public_items from anon, authenticated;
grant select,insert,update,delete on public.catalogue_collections,public.catalogue_items to authenticated;
grant select on public.catalogue_public_items to anon,authenticated;
create policy catalogue_collections_owner on public.catalogue_collections for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy catalogue_items_owner on public.catalogue_items for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy catalogue_showcase_read on public.catalogue_public_items for select to anon,authenticated using (true);

create function public.catalogue_sync_public() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' then
    insert into public.catalogue_public_items
      (id,owner_id,collection_name,title,kind,creator,date_label,place,medium,description,source_url,rights,tags,price,currency,checkout_url,preview_path,published_at)
    values
      (new.id,new.owner_id,coalesce((select name from public.catalogue_collections where id=new.collection_id and owner_id=new.owner_id),'Unfiled'),
       new.title,new.kind,new.creator,new.date_label,new.place,new.medium,new.description,new.source_url,new.rights,new.tags,new.price,new.currency,new.checkout_url,new.preview_path,now())
    on conflict(id) do update set
      owner_id=excluded.owner_id,collection_name=excluded.collection_name,title=excluded.title,kind=excluded.kind,
      creator=excluded.creator,date_label=excluded.date_label,place=excluded.place,medium=excluded.medium,
      description=excluded.description,source_url=excluded.source_url,rights=excluded.rights,tags=excluded.tags,
      price=excluded.price,currency=excluded.currency,checkout_url=excluded.checkout_url,preview_path=excluded.preview_path;
  else
    delete from public.catalogue_public_items where id=new.id;
  end if;
  return new;
end $$;
revoke all on function public.catalogue_sync_public() from public, anon, authenticated;
create trigger catalogue_sync_public_trigger after insert or update on public.catalogue_items
  for each row execute function public.catalogue_sync_public();

create function public.catalogue_sync_collection_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.catalogue_public_items p set collection_name=new.name
    from public.catalogue_items i where i.id=p.id and i.collection_id=new.id and i.owner_id=new.owner_id;
  return new;
end $$;
revoke all on function public.catalogue_sync_collection_name() from public, anon, authenticated;
create trigger catalogue_sync_collection_name_trigger after update of name on public.catalogue_collections
  for each row execute function public.catalogue_sync_collection_name();

-- Private storage. The projection grants access only to published previews, not
-- originals. A preview's existing signed URL can live up to its one-hour expiry.
insert into storage.buckets (id,name,public,file_size_limit)
values ('catalogue-files','catalogue-files',false,26214400);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('catalogue-previews','catalogue-previews',false,10485760,array['image/jpeg']);

create policy catalogue_storage_owner_select on storage.objects for select to authenticated
using (bucket_id in ('catalogue-files','catalogue-previews') and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy catalogue_storage_owner_insert on storage.objects for insert to authenticated
with check (bucket_id in ('catalogue-files','catalogue-previews') and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy catalogue_storage_owner_delete on storage.objects for delete to authenticated
using (bucket_id in ('catalogue-files','catalogue-previews') and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy catalogue_storage_published_preview on storage.objects for select to anon,authenticated
using (bucket_id='catalogue-previews' and exists(
  select 1 from public.catalogue_public_items p where p.preview_path=storage.objects.name
));
commit;
