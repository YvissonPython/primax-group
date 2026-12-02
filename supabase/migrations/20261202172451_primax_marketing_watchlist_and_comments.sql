create table public.primax_marketing_watchlist (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  value text not null,
  label text not null default '' check (char_length(label) <= 120),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  unique (kind, value),
  check (
    (kind = 'profile' and value ~ '^[a-z0-9._]{1,30}$') or
    (kind = 'creative' and char_length(value) <= 1000 and
      value ~ '^https://(www[.]|business[.])?facebook[.]com/ads/library/?([?#]|$)')
  )
);

create index primax_marketing_watchlist_created on public.primax_marketing_watchlist (created_at desc);
alter table public.primax_marketing_watchlist enable row level security;
revoke all on public.primax_marketing_watchlist from anon, authenticated;
grant select on public.primax_marketing_watchlist to authenticated;
grant insert (kind, value, label, notes) on public.primax_marketing_watchlist to authenticated;

create policy primax_marketing_watchlist_read on public.primax_marketing_watchlist for select to authenticated
using (exists (select 1 from public.primax_growth_members m where m.user_id = (select auth.uid())));

create policy primax_marketing_watchlist_add on public.primax_marketing_watchlist for insert to authenticated
with check (exists (select 1 from public.primax_growth_members m where m.user_id = (select auth.uid())));

create table public.primax_marketing_ig_comments (
  comment_id text primary key check (comment_id ~ '^[0-9]{1,32}$'),
  media_id text not null check (media_id ~ '^[0-9]{1,32}$'),
  received_at timestamptz not null default now()
);

create index primax_marketing_ig_comments_recent on public.primax_marketing_ig_comments (received_at desc);
alter table public.primax_marketing_ig_comments enable row level security;
revoke all on public.primax_marketing_ig_comments from anon, authenticated;
grant select (media_id, received_at) on public.primax_marketing_ig_comments to authenticated;
grant select, insert on public.primax_marketing_ig_comments to service_role;

create policy primax_marketing_ig_comments_read on public.primax_marketing_ig_comments for select to authenticated
using (exists (select 1 from public.primax_growth_members m where m.user_id = (select auth.uid())));
