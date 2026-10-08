create table if not exists public.article_likes (
  article_slug text not null,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (article_slug, voter_id)
);

alter table public.article_likes enable row level security;
revoke all on public.article_likes from anon, authenticated;

create or replace function public.get_article_like_counts(p_article_slugs text[])
returns table (article_slug text, likes bigint)
language sql
stable
security definer
set search_path = public
as $$
  select requested.article_slug, count(votes.voter_id)::bigint
  from (select distinct unnest(p_article_slugs) as article_slug) as requested
  left join public.article_likes as votes using (article_slug)
  group by requested.article_slug;
$$;

create or replace function public.toggle_article_like(
  p_article_slug text,
  p_voter_id uuid,
  p_like boolean
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count bigint;
begin
  if p_like then
    insert into public.article_likes (article_slug, voter_id)
    values (p_article_slug, p_voter_id)
    on conflict (article_slug, voter_id) do nothing;
  else
    delete from public.article_likes
    where article_slug = p_article_slug and voter_id = p_voter_id;
  end if;

  select count(*) into current_count
  from public.article_likes
  where article_slug = p_article_slug;

  return current_count;
end;
$$;

revoke all on function public.get_article_like_counts(text[]) from public;
revoke all on function public.toggle_article_like(text, uuid, boolean) from public;
grant execute on function public.get_article_like_counts(text[]) to anon, authenticated;
grant execute on function public.toggle_article_like(text, uuid, boolean) to anon, authenticated;