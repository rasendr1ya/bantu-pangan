-- Bantu Pangan - Supabase schema
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- Safe to re-run: policies, functions and triggers are recreated.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.profile_private (
  user_id uuid primary key references auth.users (id) on delete cascade,
  phone text,
  address text,
  updated_at timestamptz not null default now()
);

create table if not exists public.food_posts (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  photo_url text,
  quantity numeric(10, 2) not null check (quantity > 0),
  remaining numeric(10, 2) not null check (remaining >= 0),
  unit text not null default 'porsi',
  condition text not null check (condition in ('baru_dimasak', 'masih_baik', 'kulkas', 'kemasan')),
  prepared_at timestamptz not null,
  pickup_until timestamptz not null,
  description text,
  allergens text,
  halal_claim boolean,
  area_label text,
  approx_lat double precision not null,
  approx_lng double precision not null,
  status text not null default 'available' check (status in ('available', 'reserved', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.post_locations (
  post_id uuid primary key references public.food_posts (id) on delete cascade,
  exact_lat double precision not null,
  exact_lng double precision not null,
  address text not null
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.food_posts (id) on delete cascade,
  receiver_id uuid not null references auth.users (id) on delete cascade,
  quantity numeric(10, 2) not null check (quantity > 0),
  note text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'completed')),
  created_at timestamptz not null default now()
);

-- Opsi 1: satu penerima hanya boleh punya satu klaim aktif per postingan.
create unique index if not exists claims_one_active_per_receiver
  on public.claims (post_id, receiver_id)
  where status in ('pending', 'accepted');

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  type text not null default 'text' check (type in ('text', 'image', 'location')),
  body text,
  image_path text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid references public.food_posts (id) on delete cascade,
  reported_user_id uuid references auth.users (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null unique references public.claims (id) on delete cascade,
  reviewer_id uuid not null references auth.users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists food_posts_status_idx on public.food_posts (status, pickup_until);
create index if not exists claims_receiver_idx on public.claims (receiver_id, created_at desc);
create index if not exists claims_post_idx on public.claims (post_id, created_at desc);
create index if not exists messages_claim_idx on public.messages (claim_id, created_at);

-- ---------------------------------------------------------------------------
-- Trigger: buat baris profil saat user mendaftar
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.profile_private (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_giver(p_post_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.food_posts
    where id = p_post_id and giver_id = auth.uid()
  );
$$;

create or replace function public.is_claim_participant(p_claim_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.claims c
    join public.food_posts p on p.id = c.post_id
    where c.id = p_claim_id
      and (c.receiver_id = auth.uid() or p.giver_id = auth.uid())
  );
$$;

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.food_posts enable row level security;
alter table public.post_locations enable row level security;
alter table public.claims enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.reviews enable row level security;

-- profiles
drop policy if exists "profiles read authenticated" on public.profiles;
create policy "profiles read authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- profile_private: pemilik, atau penerima dengan klaim accepted untuk postingan pemilik
drop policy if exists "profile_private read owner or accepted receiver" on public.profile_private;
create policy "profile_private read owner or accepted receiver" on public.profile_private
  for select to authenticated using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.claims c
      join public.food_posts p on p.id = c.post_id
      where p.giver_id = profile_private.user_id
        and c.receiver_id = auth.uid()
        and c.status = 'accepted'
    )
  );

drop policy if exists "profile_private insert own" on public.profile_private;
create policy "profile_private insert own" on public.profile_private
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "profile_private update own" on public.profile_private;
create policy "profile_private update own" on public.profile_private
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- food_posts
drop policy if exists "food_posts read authenticated" on public.food_posts;
create policy "food_posts read authenticated" on public.food_posts
  for select to authenticated using (true);

drop policy if exists "food_posts insert own" on public.food_posts;
create policy "food_posts insert own" on public.food_posts
  for insert to authenticated with check (giver_id = auth.uid());

drop policy if exists "food_posts update own" on public.food_posts;
create policy "food_posts update own" on public.food_posts
  for update to authenticated using (giver_id = auth.uid()) with check (giver_id = auth.uid());

drop policy if exists "food_posts delete own" on public.food_posts;
create policy "food_posts delete own" on public.food_posts
  for delete to authenticated using (giver_id = auth.uid());

-- post_locations: pemberi, atau penerima dengan klaim accepted
drop policy if exists "post_locations read giver or accepted receiver" on public.post_locations;
create policy "post_locations read giver or accepted receiver" on public.post_locations
  for select to authenticated using (
    public.is_giver(post_id)
    or exists (
      select 1 from public.claims c
      where c.post_id = post_locations.post_id
        and c.receiver_id = auth.uid()
        and c.status = 'accepted'
    )
  );

drop policy if exists "post_locations insert giver" on public.post_locations;
create policy "post_locations insert giver" on public.post_locations
  for insert to authenticated with check (public.is_giver(post_id));

drop policy if exists "post_locations update giver" on public.post_locations;
create policy "post_locations update giver" on public.post_locations
  for update to authenticated using (public.is_giver(post_id)) with check (public.is_giver(post_id));

-- claims
drop policy if exists "claims read participants" on public.claims;
create policy "claims read participants" on public.claims
  for select to authenticated using (public.is_claim_participant(id));

-- messages
drop policy if exists "messages read participants" on public.messages;
create policy "messages read participants" on public.messages
  for select to authenticated using (public.is_claim_participant(claim_id));

drop policy if exists "messages insert participants" on public.messages;
create policy "messages insert participants" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid() and public.is_claim_participant(claim_id)
  );

-- reports
drop policy if exists "reports insert own" on public.reports;
create policy "reports insert own" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());

drop policy if exists "reports read own" on public.reports;
create policy "reports read own" on public.reports
  for select to authenticated using (reporter_id = auth.uid());

-- reviews
drop policy if exists "reviews read authenticated" on public.reviews;
create policy "reviews read authenticated" on public.reviews
  for select to authenticated using (true);

drop policy if exists "reviews insert own completed claim" on public.reviews;
create policy "reviews insert own completed claim" on public.reviews
  for insert to authenticated with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.claims c
      where c.id = claim_id and c.status = 'completed' and c.receiver_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- RPC klaim atomik
-- ---------------------------------------------------------------------------
create or replace function public.submit_claim(p_post_id uuid, p_quantity numeric, p_note text default '')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post public.food_posts;
  v_claim_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_post from public.food_posts where id = p_post_id for update;
  if not found then
    raise exception 'post_not_found';
  end if;
  if v_post.giver_id = auth.uid() then
    raise exception 'cannot_claim_own_post';
  end if;
  if v_post.status not in ('available', 'reserved') then
    raise exception 'post_not_available';
  end if;
  if v_post.pickup_until < now() then
    raise exception 'post_expired';
  end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity > v_post.remaining then
    raise exception 'invalid_quantity';
  end if;
  if exists (
    select 1 from public.claims
    where post_id = p_post_id
      and receiver_id = auth.uid()
      and status in ('pending', 'accepted')
  ) then
    raise exception 'active_claim_exists';
  end if;

  insert into public.claims (post_id, receiver_id, quantity, note)
  values (p_post_id, auth.uid(), p_quantity, nullif(trim(p_note), ''))
  returning id into v_claim_id;

  return v_claim_id;
end;
$$;

create or replace function public.respond_claim(p_claim_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claim public.claims;
  v_post public.food_posts;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_claim from public.claims where id = p_claim_id for update;
  if not found then
    raise exception 'claim_not_found';
  end if;

  select * into v_post from public.food_posts where id = v_claim.post_id for update;

  if p_action = 'accept' then
    if v_post.giver_id <> auth.uid() then
      raise exception 'not_giver';
    end if;
    if v_claim.status <> 'pending' then
      raise exception 'claim_not_pending';
    end if;
    if v_claim.quantity > v_post.remaining then
      raise exception 'not_enough_remaining';
    end if;

    update public.food_posts
    set remaining = remaining - v_claim.quantity,
        status = case when remaining - v_claim.quantity = 0 then 'reserved' else status end
    where id = v_post.id;

    update public.claims set status = 'accepted' where id = v_claim.id;

  elsif p_action = 'reject' then
    if v_post.giver_id <> auth.uid() then
      raise exception 'not_giver';
    end if;
    if v_claim.status <> 'pending' then
      raise exception 'claim_not_pending';
    end if;
    update public.claims set status = 'rejected' where id = v_claim.id;

  elsif p_action = 'cancel' then
    if v_claim.receiver_id <> auth.uid() then
      raise exception 'not_receiver';
    end if;
    if v_claim.status not in ('pending', 'accepted') then
      raise exception 'claim_not_active';
    end if;

    if v_claim.status = 'accepted' then
      update public.food_posts
      set remaining = remaining + v_claim.quantity,
          status = case when status = 'completed' then status else 'available' end
      where id = v_post.id;
    end if;

    update public.claims set status = 'cancelled' where id = v_claim.id;

  elsif p_action = 'complete' then
    if v_post.giver_id <> auth.uid() then
      raise exception 'not_giver';
    end if;
    if v_claim.status <> 'accepted' then
      raise exception 'claim_not_accepted';
    end if;
    update public.claims set status = 'completed' where id = v_claim.id;

  else
    raise exception 'invalid_action';
  end if;
end;
$$;

-- Pemberi menutup postingan tanpa menghapus data.
create or replace function public.close_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_giver(p_post_id) then
    raise exception 'not_giver';
  end if;
  update public.food_posts set status = 'completed' where id = p_post_id;
  update public.claims
    set status = 'cancelled'
    where post_id = p_post_id and status = 'pending';
end;
$$;

grant execute on function public.submit_claim(uuid, numeric, text) to authenticated;
grant execute on function public.respond_claim(uuid, text) to authenticated;
grant execute on function public.close_post(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/*']),
  ('food-photos', 'food-photos', true, 5242880, array['image/*']),
  ('chat-photos', 'chat-photos', false, 5242880, array['image/*'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars public read" on storage.objects;
create policy "avatars public read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars owner upload" on storage.objects;
create policy "avatars owner upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars owner update" on storage.objects;
create policy "avatars owner update" on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "food photos public read" on storage.objects;
create policy "food photos public read" on storage.objects
  for select using (bucket_id = 'food-photos');

drop policy if exists "food photos owner upload" on storage.objects;
create policy "food photos owner upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "chat photos participant read" on storage.objects;
create policy "chat photos participant read" on storage.objects
  for select to authenticated using (
    bucket_id = 'chat-photos'
    and public.is_claim_participant(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "chat photos participant upload" on storage.objects;
create policy "chat photos participant upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'chat-photos'
    and public.is_claim_participant(((storage.foldername(name))[1])::uuid)
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.claims;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.food_posts;
  exception when duplicate_object then null;
  end;
end;
$$;
