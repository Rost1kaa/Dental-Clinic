create extension if not exists "pgcrypto";

create table if not exists public.services (
  id text primary key,
  title_ka text not null,
  title_en text not null,
  price_gel integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  locale varchar(2) not null default 'ka',
  full_name text not null,
  phone text not null,
  email text,
  preferred_date date,
  notes text,
  total_gel integer not null default 0,
  selected_service_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.doctors add column if not exists name_ka text;
alter table public.doctors add column if not exists name_en text;
alter table public.doctors add column if not exists title_ka text;
alter table public.doctors add column if not exists title_en text;
alter table public.doctors add column if not exists bio_ka text;
alter table public.doctors add column if not exists bio_en text;
alter table public.doctors add column if not exists photo_url text;

update public.doctors
set
  name_ka = coalesce(name_ka, nullif(name, ''), 'ექიმი'),
  name_en = coalesce(name_en, nullif(name, ''), 'Doctor'),
  title_ka = coalesce(title_ka, nullif(title, ''), 'სტომატოლოგი'),
  title_en = coalesce(title_en, nullif(title, ''), 'Dentist'),
  bio_ka = coalesce(bio_ka, bio),
  bio_en = coalesce(bio_en, bio),
  photo_url = coalesce(photo_url, photo_public_id);

alter table public.doctors alter column name_ka set not null;
alter table public.doctors alter column name_en set not null;
alter table public.doctors alter column title_ka set not null;
alter table public.doctors alter column title_en set not null;

insert into public.bookings (
  locale,
  full_name,
  phone,
  email,
  preferred_date,
  notes,
  total_gel,
  selected_service_ids,
  created_at
)
select
  'ka',
  a.full_name,
  a.phone,
  a.email,
  (a.preferred_date at time zone 'UTC')::date,
  a.message,
  0,
  case
    when a.service is null or btrim(a.service) = '' then '{}'::text[]
    else string_to_array(replace(a.service, ' ', ''), ',')
  end,
  a.created_at
from public.appointments a
where not exists (
  select 1
  from public.bookings b
  where b.full_name = a.full_name
    and b.phone = a.phone
    and b.created_at = a.created_at
);
