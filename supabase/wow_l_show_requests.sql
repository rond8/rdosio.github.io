-- Run once in the Supabase SQL Editor to enable WOW L live-show requests.
create table if not exists public.wow_l_show_requests (
  id bigint generated always as identity primary key,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null check (
    email = btrim(email) and
    char_length(email) <= 254 and
    position('@' in email) > 1 and
    position('.' in split_part(email, '@', 2)) > 1
  ),
  phone text check (phone is null or char_length(phone) <= 40),
  region text not null check (region in ('Luzon', 'Mindanao', 'Visayas')),
  province text not null check (char_length(btrim(province)) between 1 and 100),
  city text not null check (char_length(btrim(city)) between 1 and 100),
  venue text check (venue is null or char_length(venue) <= 180),
  preferred_date date,
  expected_audience integer check (expected_audience is null or expected_audience between 1 and 1000000),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  sample_performance_url text check (
    sample_performance_url is null or
    (char_length(sample_performance_url) <= 2048 and sample_performance_url like 'https://%')
  ),
  has_missing_sound_account boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.wow_l_show_requests
  add column if not exists sample_performance_url text,
  add column if not exists has_missing_sound_account boolean not null default false;

alter table public.wow_l_show_requests enable row level security;
revoke all on public.wow_l_show_requests from anon, authenticated;
grant insert (
  full_name, email, phone, region, province, city, venue,
  preferred_date, expected_audience, message, sample_performance_url,
  has_missing_sound_account
) on public.wow_l_show_requests to anon, authenticated;

drop policy if exists "Anyone can submit a WOW L show request" on public.wow_l_show_requests;
create policy "Anyone can submit a WOW L show request"
  on public.wow_l_show_requests
  for insert
  to anon, authenticated
  with check (has_missing_sound_account is true);
