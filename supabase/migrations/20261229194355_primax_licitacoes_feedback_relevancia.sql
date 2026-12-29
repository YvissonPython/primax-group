create table public.primax_licitacoes_feedback (
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 opportunity_key text not null check (char_length(opportunity_key) between 1 and 240),
 categoria text not null check (char_length(categoria) between 1 and 80),
 relevancia smallint not null check (relevancia in (-1, 1)),
 updated_at timestamptz not null default now(),
 primary key(user_id, opportunity_key)
);
alter table public.primax_licitacoes_feedback enable row level security;
revoke all on public.primax_licitacoes_feedback from public, anon, authenticated;
grant select, insert, update, delete on public.primax_licitacoes_feedback to authenticated;
create policy feedback_member_read on public.primax_licitacoes_feedback for select to authenticated using (exists(select 1 from public.primax_growth_members m where m.user_id=(select auth.uid())));
create policy feedback_member_insert on public.primax_licitacoes_feedback for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from public.primax_growth_members m where m.user_id=(select auth.uid())));
create policy feedback_member_update on public.primax_licitacoes_feedback for update to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.primax_growth_members m where m.user_id=(select auth.uid()))) with check (user_id=(select auth.uid()) and exists(select 1 from public.primax_growth_members m where m.user_id=(select auth.uid())));
create policy feedback_member_delete on public.primax_licitacoes_feedback for delete to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.primax_growth_members m where m.user_id=(select auth.uid())));
create index primax_feedback_recent_idx on public.primax_licitacoes_feedback(updated_at desc);
