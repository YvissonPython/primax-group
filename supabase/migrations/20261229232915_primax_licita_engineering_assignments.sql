-- Explicit, administrator-managed eligibility for the procurement CRM.
alter table public.primax_licita_perfis add column atribuivel boolean not null default false;
comment on column public.primax_licita_perfis.atribuivel is 'Can receive procurement assignments. Independent of proposal approval and CRM Facilities roles.';
update public.primax_licita_perfis p
set atribuivel=true
where (p.nome in ('James','Wilker') and exists(select 1 from public.primax_growth_members m where m.user_id=p.user_id))
or exists(select 1 from public.primax_licita_members m where m.user_id=p.user_id);
create or replace function primax_licita_private.audit_responsavel()
returns trigger language plpgsql security definer set search_path='' as $function$
declare prev uuid; actor uuid:=auth.uid();
begin
 if tg_op='UPDATE' then prev:=old.responsavel_id; end if;
 if prev is not distinct from new.responsavel_id then return new; end if;
 if actor is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=actor) then raise exception 'Acesso restrito' using errcode='42501'; end if;
 if new.responsavel_id is not null and not exists(
  select 1 from public.primax_licita_perfis p
  where p.user_id=new.responsavel_id and p.atribuivel
  and exists(select 1 from public.primax_licita_authorized a where a.user_id=p.user_id)
 ) then raise exception 'Responsável não autorizado'; end if;
 insert into public.primax_licita_atribuicoes(pncp_id,carteira_criada_em,anterior,novo,alterado_por)
 values(new.pncp_id,new.created_at,prev,new.responsavel_id,actor);
 return new;
end;
$function$;
revoke all on function primax_licita_private.audit_responsavel() from public, anon, authenticated;