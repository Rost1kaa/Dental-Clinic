create extension if not exists "pgcrypto";

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  service text,
  preferred_date timestamptz,
  message text,
  created_at timestamptz not null default now()
);

alter table public.appointments add column if not exists full_name text;
alter table public.appointments add column if not exists phone text;
alter table public.appointments add column if not exists email text;
alter table public.appointments add column if not exists service text;
alter table public.appointments add column if not exists preferred_date timestamptz;
alter table public.appointments add column if not exists message text;
alter table public.appointments add column if not exists created_at timestamptz not null default now();

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text not null,
  bio text,
  specialties text[] not null default '{}',
  photo_public_id text,
  photo_version integer,
  photo_width integer,
  photo_height integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.doctors add column if not exists name text;
alter table public.doctors add column if not exists title text;
alter table public.doctors add column if not exists bio text;
alter table public.doctors add column if not exists specialties text[] not null default '{}';
alter table public.doctors add column if not exists photo_public_id text;
alter table public.doctors add column if not exists photo_version integer;
alter table public.doctors add column if not exists photo_width integer;
alter table public.doctors add column if not exists photo_height integer;
alter table public.doctors add column if not exists created_at timestamptz not null default now();
alter table public.doctors add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'doctors'
      and column_name = 'cloudinary_public_id'
  ) then
    execute '
      update public.doctors
      set photo_public_id = cloudinary_public_id
      where photo_public_id is null
        and cloudinary_public_id is not null
    ';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'doctors'
      and column_name = 'cloudinary_version'
  ) then
    execute '
      update public.doctors
      set photo_version = cloudinary_version
      where photo_version is null
        and cloudinary_version is not null
    ';
  end if;
end $$;

alter table public.doctors drop column if exists cloudinary_public_id;
alter table public.doctors drop column if exists cloudinary_version;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  username text,
  action text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);
