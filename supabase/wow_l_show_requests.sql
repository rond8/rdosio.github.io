-- Run in the Supabase SQL Editor to enable W.O.W LIVE artist requests.
create table if not exists public.wow_l_show_requests (
  id bigint generated always as identity primary key,
  artist_name text not null check (char_length(btrim(artist_name)) between 1 and 120),
  performance_type text not null check (char_length(btrim(performance_type)) between 1 and 100),
  missing_sound_username text,
  band_member_count integer check (band_member_count is null or band_member_count between 1 and 100),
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
  add column if not exists artist_name text check (artist_name is not null and char_length(btrim(artist_name)) between 1 and 120),
  add column if not exists performance_type text check (performance_type is not null and char_length(btrim(performance_type)) between 1 and 100),
  add column if not exists missing_sound_username text,
  add column if not exists band_member_count integer check (band_member_count is null or band_member_count between 1 and 100),
  add column if not exists sample_performance_url text,
  add column if not exists has_missing_sound_account boolean not null default false;

alter table public.wow_l_show_requests
  drop constraint if exists wow_l_show_requests_sample_performance_url_https_check;
alter table public.wow_l_show_requests
  add constraint wow_l_show_requests_sample_performance_url_https_check
  check (
    sample_performance_url is null or
    (char_length(sample_performance_url) <= 2048 and sample_performance_url like 'https://%')
  );

alter table public.wow_l_show_requests enable row level security;
revoke all on public.wow_l_show_requests from anon, authenticated;
revoke insert (venue, preferred_date, expected_audience)
  on public.wow_l_show_requests from anon, authenticated;
grant insert (
  artist_name, performance_type, missing_sound_username, band_member_count,
  full_name, email, phone, region, province, city, message,
  sample_performance_url, has_missing_sound_account
) on public.wow_l_show_requests to anon, authenticated;

drop policy if exists "Anyone can submit a WOW L show request" on public.wow_l_show_requests;
drop policy if exists "Artists can submit a W.O.W LIVE request" on public.wow_l_show_requests;
create policy "Artists can submit a W.O.W LIVE request"
  on public.wow_l_show_requests
  for insert
  to anon, authenticated
  with check (
    has_missing_sound_account is true and
    artist_name is not null and char_length(btrim(artist_name)) between 1 and 120 and
    performance_type is not null and char_length(btrim(performance_type)) between 1 and 100 and
    missing_sound_username is not null and
      char_length(btrim(missing_sound_username)) between 1 and 80 and
    (
      performance_type !~* '\yband\y' or
      band_member_count between 1 and 100
    )
  );
