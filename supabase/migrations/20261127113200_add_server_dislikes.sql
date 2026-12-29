alter table public.server_likes
  add column if not exists vote smallint not null default 1;

alter table public.server_likes
  add constraint server_likes_vote_check check (vote in (-1, 1));

create policy server_likes_update_own
  on public.server_likes
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant update (vote) on public.server_likes to authenticated;

drop function if exists public.get_server_like_rankings();

create function public.get_server_like_rankings()
returns table (server_id text, likes bigint, dislikes bigint)
language sql
security definer
set search_path = public, pg_temp
as $$
  select
    server_likes.server_id,
    count(*) filter (where server_likes.vote = 1),
    count(*) filter (where server_likes.vote = -1)
  from public.server_likes
  group by server_likes.server_id;
$$;

revoke all on function public.get_server_like_rankings() from public;
grant execute on function public.get_server_like_rankings() to anon, authenticated, service_role;
