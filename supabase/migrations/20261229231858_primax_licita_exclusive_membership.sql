-- Dedicated Licita-only membership. Existing Growth membership remains authoritative for all other modules.
create table public.primax_licita_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.primax_licita_members enable row level security;
revoke all on table public.primax_licita_members from public, anon, authenticated;
grant select on table public.primax_licita_members to authenticated;
create policy licita_members_self on public.primax_licita_members for select to authenticated using (user_id=(select auth.uid()));
comment on table public.primax_licita_members is 'Exclusive Licita users. Admin-managed; no permission to Growth, facilities or approvals.';
-- A member explicitly assigned exclusive Licita access is never a Growth member for client authorization.
create policy growth_exclude_licita_only on public.primax_growth_members as restrictive for all to authenticated
using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())))
with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create view public.primax_licita_authorized with (security_invoker=true) as
select user_id,'gestao'::text as access_scope from public.primax_growth_members
union all
select user_id,'licitacoes'::text as access_scope from public.primax_licita_members;
revoke all on table public.primax_licita_authorized from public, anon, authenticated;
grant select on table public.primax_licita_authorized to authenticated;
comment on view public.primax_licita_authorized is 'Self-only membership check for Licita client and its API; security invoker preserves underlying RLS.';
alter policy "di_estado_read" on public."primax_di_estado" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "di_evidencias_read" on public."primax_di_evidencias" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_hist_queue_read" on public."primax_historico_fila" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "alocacao_cancel" on public."primax_licita_alocacoes" using (((status = 'Ativa'::text) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))))) with check (((status = 'Cancelada'::text) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "alocacao_insert" on public."primax_licita_alocacoes" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "alocacao_read" on public."primax_licita_alocacoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_atribuicoes_read" on public."primax_licita_atribuicoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "cotacoes_insert" on public."primax_licita_cotacoes" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "cotacoes_read" on public."primax_licita_cotacoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "cotacoes_update" on public."primax_licita_cotacoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "perfis_membros_read" on public."primax_licita_perfis" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_presenca_insert" on public."primax_licita_presenca" with check (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "licita_presenca_read" on public."primax_licita_presenca" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_presenca_update" on public."primax_licita_presenca" using (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))))) with check (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "recurso_insert" on public."primax_licita_recursos" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "recurso_read" on public."primax_licita_recursos" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "recurso_revision" on public."primax_licita_recursos" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_analises_insert" on public."primax_licitacoes_analises" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "primax_analises_read" on public."primax_licitacoes_analises" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "decisao_add" on public."primax_licitacoes_decisoes" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "decisao_read" on public."primax_licitacoes_decisoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "disputa_add" on public."primax_licitacoes_disputas" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "disputa_read" on public."primax_licitacoes_disputas" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_doc_members_read" on public."primax_licitacoes_documentos" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "exec_update" on public."primax_licitacoes_execucao" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "v12_execucao_insert" on public."primax_licitacoes_execucao" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "v12_execucao_read" on public."primax_licitacoes_execucao" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "feedback_member_delete" on public."primax_licitacoes_feedback" using (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "feedback_member_insert" on public."primax_licitacoes_feedback" with check (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "feedback_member_read" on public."primax_licitacoes_feedback" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "feedback_member_update" on public."primax_licitacoes_feedback" using (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))))) with check (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "primax_hist_read" on public."primax_licitacoes_historico" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_op_add" on public."primax_licitacoes_operacao" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "primax_op_read" on public."primax_licitacoes_operacao" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "petronect_add" on public."primax_licitacoes_petronect" with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "petronect_edit" on public."primax_licitacoes_petronect" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "petronect_read" on public."primax_licitacoes_petronect" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "v12_proposta_eventos_insert" on public."primax_licitacoes_proposta_eventos" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "v12_proposta_eventos_read" on public."primax_licitacoes_proposta_eventos" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "v12_propostas_insert" on public."primax_licitacoes_propostas" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "v12_propostas_read" on public."primax_licitacoes_propostas" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_radar_read" on public."primax_licitacoes_radar" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "primax_sync_read" on public."primax_licitacoes_sync" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "tarefa_add" on public."primax_licitacoes_tarefas" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "tarefa_read" on public."primax_licitacoes_tarefas" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "tarefa_update" on public."primax_licitacoes_tarefas" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_delete" on public."primax_licitacoes_watchlist" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_insert" on public."primax_licitacoes_watchlist" with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_read" on public."primax_licitacoes_watchlist" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "licita_update" on public."primax_licitacoes_watchlist" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))) with check ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "match_insert" on public."primax_matching_revisoes" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "match_read" on public."primax_matching_revisoes" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "pricing_scenario_insert" on public."primax_pricing_cenarios" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "pricing_scenario_read" on public."primax_pricing_cenarios" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "pricing_ref_insert" on public."primax_pricing_referencias" with check (((criado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "pricing_ref_read" on public."primax_pricing_referencias" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "r360_alerts_read" on public."primax_radar360_alerts" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "r360_checks_read" on public."primax_radar360_checks" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
alter policy "r360_reads_insert" on public."primax_radar360_reads" with check (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "r360_reads_read" on public."primax_radar360_reads" using (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));
alter policy "r360_runs_read" on public."primax_radar360_runs" using ((EXISTS ( SELECT 1
   FROM primax_licita_authorized m
  WHERE (m.user_id = ( SELECT auth.uid() AS uid)))));
CREATE OR REPLACE FUNCTION public.primax_copiloto_snapshot(p_scope text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare t timestamp:=now() at time zone 'America/Maceio'; d date:=t::date; result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501'; end if;
 if p_scope is null or p_scope not in ('geral','comercial','documental','financeiro') then raise exception 'Escopo inválido'; end if;
 with recent as (
 select * from public.primax_licitacoes_radar where last_seen>now()-interval '48 hours' and situacao_id=1 and abertura ~ '^\d{4}-\d{2}-\d{2}T' and prazo ~ '^\d{4}-\d{2}-\d{2}T' and abertura::timestamp<=t and prazo::timestamp>t
 ), run as (select * from public.primax_radar360_runs order by id desc limit 1),
 checks as (select c.* from public.primax_radar360_checks c join run r on r.id=c.run_id),
 candidates as (select r.pncp_id,r.orgao,left(r.objeto,250) objeto,r.prazo,r.valor,r.segmentos,c.checked_at from recent r join checks c using(pncp_id) where c.status='possible' and c.checked_at>now()-interval '24 hours' and cardinality(r.segmentos)>0),
 docs as (select id,categoria,validade from public.primax_licitacoes_documentos where coalesce(revisao,'') not in ('Duplicado','Superado')),
 tasks as (select pncp_id,prazo,status from public.primax_licitacoes_tarefas where status in ('Pendente','Em andamento')),
 decisions as (select distinct on (pncp_id,item) pncp_id,item,decisao,score from public.primax_licitacoes_decisoes order by pncp_id,item,created_at desc,id desc),
 props as (select p.id,p.pncp_id,p.preco,coalesce((select e.etapa from public.primax_licitacoes_proposta_eventos e where e.proposta_id=p.id order by e.id desc limit 1),'Rascunho') etapa from public.primax_licitacoes_propostas p),
 ops as (select o.*,coalesce((select sum(x.valor) from public.primax_licitacoes_operacao x where x.vinculo=o.id and x.tipo=case o.tipo when 'Nota fiscal' then 'Recebimento' when 'Custo incorrido' then 'Pagamento de custo' end),0) liquidado from public.primax_licitacoes_operacao o),
 finances as (select c.id,c.status,c.valor+coalesce((select sum(o.valor) from ops o where o.contrato_id=c.id and o.tipo='Aditivo / reajuste'),0) valor_atual,coalesce((select o.novo_fim from ops o where o.contrato_id=c.id and o.tipo='Aditivo / reajuste' and o.novo_fim is not null order by o.data_evento desc,o.created_at desc limit 1),c.fim) fim_atual,
 coalesce((select sum(o.valor) from ops o where o.contrato_id=c.id and o.tipo='Nota fiscal'),0) faturado,
 coalesce((select sum(o.valor) from ops o where o.contrato_id=c.id and o.tipo='Recebimento'),0) recebido,
 coalesce((select sum(o.valor) from ops o where o.contrato_id=c.id and o.tipo='Custo incorrido'),0) custo,
 coalesce((select sum(o.valor) from ops o where o.contrato_id=c.id and o.tipo='Pagamento de custo'),0) pago,
 coalesce((select o.valor from ops o where o.contrato_id=c.id and o.tipo='Orçamento revisado' order by o.data_evento desc,o.created_at desc limit 1),p.mao_obra+p.materiais+p.equipamentos+p.logistica+p.indiretos+p.risco+p.preco*p.tributos/100) orcamento,
 (select count(*) from ops o where o.contrato_id=c.id) registros,
 coalesce((select sum(greatest(o.valor-o.liquidado,0)) from ops o where o.contrato_id=c.id and o.tipo='Nota fiscal' and o.vencimento<d),0) recebiveis_vencidos,
 coalesce((select sum(greatest(o.valor-o.liquidado,0)) from ops o where o.contrato_id=c.id and o.tipo='Custo incorrido' and o.vencimento<d),0) pagamentos_vencidos,
 (select count(*) from ops o where o.contrato_id=c.id and o.tipo='Marco previsto' and o.vencimento<d and not exists(select 1 from ops x where x.vinculo=o.id and x.tipo='Marco concluído')) marcos_atrasados,
 (c.faturado>0 or c.recebido>0 or c.custo_real>0) possui_totais_manuais
 from public.primax_licitacoes_execucao c join public.primax_licitacoes_propostas p on p.id=c.proposta_id)
 select jsonb_build_object('escopo',p_scope,'consultado_em',now(),'data_local',d,'fontes',jsonb_build_object('radar','PNCP capturado nas últimas 48h; verificação de itens até 24h','privado','Registros gerenciais do Supabase; sem PDFs, dados de responsáveis, notas ou evidências livres','financeiro','Somente lançamentos detalhados 13.0; totais manuais 12.0 excluídos; ausência de registros não indica ausência de atividade'))
 ||case when p_scope in ('geral','comercial') then jsonb_build_object('comercial',jsonb_build_object(
 'abertos_radar',(select count(*) from recent),'aderentes',(select count(*) from recent where cardinality(segmentos)>0),'potenciais',(select count(*) from candidates),'potenciais_48h',(select count(*) from candidates where prazo::timestamp<=t+interval '48 hours'),
 'prioridades_amostra',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from candidates order by prazo limit 12)x),'[]'::jsonb),
 'varredura',(select jsonb_build_object('id',id,'inicio',started_at,'fim',finished_at,'total',total) from run),
 'verificacoes_por_status',coalesce((select jsonb_object_agg(status,n) from (select status,count(*) n from checks group by status)x),'{}'::jsonb),
 'carteira',(select count(*) from public.primax_licitacoes_watchlist),'carteira_por_status',coalesce((select jsonb_object_agg(coalesce(status,'Não informado'),n) from (select status,count(*) n from public.primax_licitacoes_watchlist group by status)x),'{}'::jsonb),
 'decisoes_por_item',coalesce((select jsonb_object_agg(decisao,n) from (select decisao,count(*) n from decisions group by decisao)x),'{}'::jsonb),
 'propostas_por_versao',(select count(*) from props),'propostas_por_etapa',coalesce((select jsonb_object_agg(etapa,n) from (select etapa,count(*) n from props group by etapa)x),'{}'::jsonb),
 'tarefas_abertas',(select count(*) from tasks),'tarefas_atrasadas',(select count(*) from tasks where prazo<d),'tarefas_criticas_amostra',coalesce((select jsonb_agg(to_jsonb(x)) from (select pncp_id,prazo,status from tasks where prazo<=d+7 order by prazo limit 12)x),'[]'::jsonb))) else '{}'::jsonb end
 ||case when p_scope in ('geral','documental') then jsonb_build_object('documental',jsonb_build_object('registros',(select count(*) from docs),'vencidos',(select count(*) from docs where validade<d),'vencem_7dias',(select count(*) from docs where validade between d and d+7),'sem_validade_cadastrada',(select count(*) from docs where validade is null),'pendencias_amostra',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,categoria,validade from docs where validade<=d+7 order by validade limit 20)x),'[]'::jsonb))) else '{}'::jsonb end
 ||case when p_scope in ('geral','financeiro') then jsonb_build_object('financeiro',jsonb_build_object(
 'contratos',(select count(*) from finances),'lancamentos',(select count(*) from ops),'contratos_com_lancamentos',(select count(*) from finances where registros>0),'contratos_com_totais_manuais',(select count(*) from finances where possui_totais_manuais),
 'valor_atual', (select sum(valor_atual) from finances),'faturado_detalhado',(select sum(faturado) from finances where registros>0),'recebido_detalhado',(select sum(recebido) from finances where registros>0),'custos_detalhados',(select sum(custo) from finances where registros>0),'pagamentos_detalhados',(select sum(pago) from finances where registros>0),
 'recebiveis_vencidos',(select sum(recebiveis_vencidos) from finances where registros>0),'pagamentos_vencidos',(select sum(pagamentos_vencidos) from finances where registros>0),'marcos_atrasados',(select sum(marcos_atrasados) from finances where registros>0),
 'contratos_fim_30d',(select count(*) from finances where fim_atual between d and d+30 and status not in ('Concluído','Rescindido')),
 'contratos_amostra',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,status,valor_atual,fim_atual,faturado,recebido,custo,pago,orcamento,registros,recebiveis_vencidos,pagamentos_vencidos,marcos_atrasados,possui_totais_manuais from finances order by fim_atual limit 12)x),'[]'::jsonb))) else '{}'::jsonb end into result;
 return result;
end; $function$;

CREATE OR REPLACE FUNCTION public.primax_decision_global(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare q text:=public.primax_decision_norm(p->>'q'); st text:=coalesce(p->>'period','available'); fit text:=coalesce(p->>'fit','fit'); seg text:=coalesce(p->>'segment',''); dec text:=coalesce(p->>'decision',''); ord text:=coalesce(p->>'order','value'); kind text:=coalesce(p->>'datekind','publicado'); ds text:=nullif(p->>'from',''); de text:=nullif(p->>'to',''); lo numeric:=(p->>'min')::numeric; hi numeric:=(p->>'max')::numeric; band text:=coalesce(p->>'band',''); off int:=coalesce((p->>'offset')::int,0); nowlocal timestamp:=now() at time zone 'America/Maceio'; ts text:=to_char(nowlocal,'YYYY-MM-DD"T"HH24:MI:SS'); result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized where user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 if length(q)>160 or st not in ('all','available','open','future','ended','result','suspended','cancelled','review') or fit not in ('all','fit','review','outside') or ord not in ('value','priority','deadline','score') or kind not in ('publicado','abertura','prazo') or off<0 or off>1000000 or lo<0 or hi<0 or lo>hi or ds>de or (ds is not null and ds!~'^\d{4}-\d{2}-\d{2}$') or (de is not null and de!~'^\d{4}-\d{2}-\d{2}$') or band not in ('','unknown','1000000','5000000','10000000','20000000','50000000') then raise exception 'Filtros inválidos';end if;
 with base as materialized(select b.*,public.primax_decision_norm(b.objeto) t,case kind when 'publicado' then publicado when 'abertura' then abertura else prazo end dt,case when situacao_id in (2,3) then 'cancelled' when situacao_id=4 then 'suspended' when situacao_id=1 and abertura~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' and prazo~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' and abertura<=prazo and prazo>ts then case when abertura>ts then 'future' else 'open' end when homologado>0 then 'result' when situacao_id=1 and prazo~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' and prazo<=ts then 'ended' else 'review' end state from public.primax_di_processos b),
 latest as materialized(select distinct on(public.primax_di_key(pncp_id)) public.primax_di_key(pncp_id) k,decisao,item,score,created_at from public.primax_licitacoes_decisoes order by public.primax_di_key(pncp_id),created_at desc,id desc),
 candidates as materialized(select b.*,l.decisao ultima_decisao,l.item ultimo_item,
 array_remove(array[case when t~'\y(?:limpeza (?:predial|profissional|hospitalar|urbana|e conservacao|e higienizacao|de (?:edificios|instalacoes|imoveis|vidros|fachadas))|servicos? (?:de )?(?:limpeza|higienizacao|conservacao predial|portaria|copeiragem|recepcao|apoio administrativo|apoio operacional|servicos gerais)|terceirizacao de (?:mao de obra|servicos)|mao de obra (?:terceirizada|com dedicacao exclusiva)|auxiliar(?:es)? de servicos gerais|conservacao e limpeza)\y' then 'Facilities' end,case when t~'\y(?:obras? (?:civis|de engenharia|de pavimentacao|de reforma)|pavimentacao|recapeamento asfaltico|capa asfaltica|reforma (?:predial|de (?:edificios|imoveis|escolas|unidades|instalacoes))|manutencao (?:preventiva e corretiva |corretiva e preventiva |preventiva |corretiva )?(?:predial|eletrica|hidraulica|de (?:ar condicionado|aparelhos de ar condicionado|equipamentos de climatizacao|instalacoes eletricas|instalacoes hidraulicas))|servicos? de (?:engenharia|climatizacao|pintura predial|instalacoes eletricas|reparos)|instalacao e manutencao de (?:ar condicionado|sistemas de climatizacao))\y' then 'Engenharia' end,case when t~'\y(?:rocagem|capina(?: quimica)?|jardinagem|paisagismo|manejo vegetal|manutencao de areas verdes|poda de arvores|conservacao de areas verdes)\y' then 'Meio ambiente' end,case when t~'\y(?:locacao de (?:veiculos|automoveis|maquinas|equipamentos)|servicos? de (?:motorista|transporte de passageiros|transporte de pessoal|logistica)|transporte rodoviario de passageiros|gestao de frota)\y' then 'Logística' end,case when t~'\y(?:seguranca eletronica|videomonitoramento|cftv|cabeamento estruturado|infraestrutura de ti|redes? de dados|automacao (?:residencial|predial)|manutencao de redes|suporte tecnico (?:de ti|em informatica)|servicos? de tecnologia da informacao)\y' then 'Tecnologia' end],null) labels,
 t~'\y(?:aquisicao|compra|fornecimento|registro de precos para (?:futura e eventual )?aquisicao)\y' goods,t~'\y(?:medicamentos|farmacos|insumos farmaceuticos|material medico hospitalar|material hospitalar|generos alimenticios|merenda escolar|armamentos|municoes)\y' medical,t~'\y(?:vigilancia (?:armada|desarmada|patrimonial)|seguranca patrimonial|servicos? (?:medicos|odontologicos|de enfermagem)|transporte (?:aereo|aeromedico|de pacientes)|servicos? de (?:advocacia|publicidade))\y' excluded,t~'\y(?:prestacao de servicos|contratacao de (?:empresa especializada (?:na|para a|para) )?(?:execucao|prestacao|servicos)|execucao de (?:obras|servicos)|terceirizacao|locacao de|servicos? de|manutencao preventiva|manutencao corretiva)\y' explicit_service
 from base b left join latest l on l.k=b.pncp_id where (q='' or position(q in public.primax_decision_norm(concat_ws(' ',b.pncp_id,b.orgao,b.objeto,b.processo)))>0 or b.pncp_id=public.primax_di_key(p->>'q')) and (st='all' or st='available' and state in ('open','future') or st=state) and (dec='' or dec='none' and l.decisao is null or dec=l.decisao) and (ds is null or left(dt,10)>=ds) and (de is null or left(dt,10)<=de) and (case when band='unknown' then coalesce(valor,0)<=0 and lo is null and hi is null when band='' then true else valor>=band::numeric end) and (lo is null or valor>0 and valor>=lo) and (hi is null or valor>0 and valor<=hi)),
 classified as materialized(select c.*,case when t='' then 'review' when excluded or medical and goods then case when cardinality(labels)>0 then 'review' else 'outside' end when goods and not explicit_service then 'outside' when cardinality(labels)>0 and goods then 'review' when cardinality(labels)>0 then 'fit' when t~'limpeza|conservacao|higienizacao|portaria|copeir|recepcao|mao de obra|servicos gerais|apoio administrativo|reforma|obra civil|pintura|eletric|hidraulic|climatiza|ar condicionado|manutencao|engenharia|rocagem|capina|jardin|paisag|areas verdes|residuos|manejo vegetal|locacao de veicul|locacao de maquina|locacao de equipamento|transporte|motorista|frota|logistica|software|tecnologia da informacao|automacao|videomonitor|seguranca eletronica|infraestrutura de ti|rede de dados' or t~'\y(?:servicos|contratacao|credenciamento|transporte|manutencao)\y' and not goods then 'review' else 'outside' end fit_state,
 case when state in ('open','future') then (case when t~'limpeza|conservacao|higienizacao|portaria|copeir|recepcao|mao de obra|servicos gerais|apoio administrativo|reforma|obra civil|pintura|eletric|hidraulic|climatiza|ar condicionado|manutencao|engenharia|rocagem|capina|jardin|paisag|areas verdes|residuos|manejo vegetal|locacao de veicul|locacao de maquina|locacao de equipamento|transporte|motorista|frota|logistica|software|tecnologia da informacao|automacao|videomonitor|seguranca eletronica|infraestrutura de ti|rede de dados' then 50 else 0 end)+case when uf='SE' then 25 when uf in ('AL','BA','PE','CE','PB','RN','PI','MA') then 15 when uf is not null then 5 else 0 end+case when prazo>=to_char(nowlocal+interval '7 days','YYYY-MM-DD"T"HH24:MI:SS') then 25 when prazo>=to_char(nowlocal+interval '3 days','YYYY-MM-DD"T"HH24:MI:SS') then 15 when prazo>=to_char(nowlocal+interval '1 day','YYYY-MM-DD"T"HH24:MI:SS') then 8 else 0 end end commercial_score from candidates c),
 filtered as materialized(select * from classified where (fit='all' or fit=fit_state) and (seg='' or seg=any(labels) and not(goods and not explicit_service and not(excluded or medical and goods)))),
 page as(select f.* from filtered f order by case when ord='value' then case when valor>0 then valor end end desc nulls last,case when ord in ('priority','score') then case when state='open' then 0 when state='future' then 1 else 2 end end,case when ord in ('priority','score') then commercial_score end desc nulls last,case when ord='deadline' then nullif(prazo,'') end asc nulls last,case when ord='priority' then nullif(prazo,'') end asc nulls last,case when valor>0 then valor end desc nulls last,pncp_id limit 40 offset off)
 select jsonb_build_object('total_base',(select count(*) from base),'total',(select count(*) from filtered),'fit',(select count(*) from classified where fit_state='fit'),'review',(select count(*) from classified where fit_state='review'),'outside',(select count(*) from classified where fit_state='outside'),'soma',(select sum(valor) from filtered where valor>0),'maior',(select max(valor) from filtered where valor>0),'grandes',(select count(*) from filtered where valor>=10000000),'sem_valor',(select count(*) from filtered where coalesce(valor,0)<=0),'rows',(select coalesce(jsonb_agg(to_jsonb(page)-'t'-'dt'-'goods'-'medical'-'excluded'-'explicit_service'),'[]'::jsonb) from page),'consultado_em',now()) into result;return result;
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_di_dashboard(p_q text DEFAULT ''::text, p_filter text DEFAULT 'all'::text, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare result jsonb; d date:=(now() at time zone 'America/Maceio')::date;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 if p_filter not in ('all','conflict','portfolio','matched','recent') or length(coalesce(p_q,''))>160 or p_offset<0 or p_offset>100000 then raise exception 'Filtro inválido';end if;
 with base as materialized(select * from public.primax_di_processos), filtered as materialized(select b.* from base b where (coalesce(p_q,'')='' or position(lower(p_q) in lower(concat_ws(' ',b.pncp_id,b.orgao,b.objeto,b.processo)))>0) and (p_filter='all' or p_filter='conflict' and (divergencia_prazo or divergencia_valor or divergencia_situacao) or p_filter='portfolio' and 'carteira'=any(fontes) or p_filter='matched' and cardinality(segmentos)>0 or p_filter='recent' and radar_em>=now()-interval '48 hours')),
 page as(select * from filtered order by capturado desc nulls last,pncp_id limit 40 offset p_offset)
 select jsonb_build_object('consultado_em',now(),'total',(select count(*) from base),'total_filtrado',(select count(*) from filtered),'origens',(select count(*) from public.primax_di_sources),'duplicidades',(select coalesce(sum(fontes_registros-1),0) from base),'invalidos',(select count(*) from public.primax_di_sources where chave is null),'conflitos',(select count(*) from base where divergencia_prazo or divergencia_valor or divergencia_situacao),'sem_valor',(select count(*) from base where valor is null),'sem_prazo',(select count(*) from base where prazo is null or prazo=''),'aderentes',(select count(*) from base where cardinality(segmentos)>0),'radar_recente',(select count(*) from base where radar_em>=now()-interval '48 hours'),'documentos_vencidos',(select count(*) from public.primax_licitacoes_documentos where validade<d and coalesce(revisao,'') not in ('Duplicado','Superado')),'evidencias',(select count(*) from public.primax_di_evidencias),'auditoria',(select to_jsonb(e) from public.primax_di_estado e where id=1),'radar_sync',(select jsonb_build_object('ultima',last_success,'erro',last_error is not null,'paginas',total_pages) from public.primax_licitacoes_sync order by id limit 1),'historico_sync',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select fonte,count(*) janelas,count(concluido) concluidas,count(*) filter(where erro is not null) erros,max(concluido) ultima from public.primax_historico_fila group by fonte)x),'rows',(select coalesce(jsonb_agg(to_jsonb(page)),'[]'::jsonb) from page)) into result;
 return result;
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_di_detalhe(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare k text:=public.primax_di_key(p_id);result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 if k is null then raise exception 'Referência inválida';end if;
 select jsonb_build_object('processo',to_jsonb(b),'origens',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from public.primax_di_sources s where s.chave=k),'decisoes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select distinct on(item) id,item,decisao,score,obrigatorios_revisados,preco,margem,capital,created_at from public.primax_licitacoes_decisoes where public.primax_di_key(pncp_id)=k order by item,created_at desc,id desc limit 40)x),'analises',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,documento,fonte,data_referencia,resposta_completa,created_at from public.primax_licitacoes_analises where public.primax_di_key(pncp_id)=k order by created_at desc limit 10)x),'disputas',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select distinct on(item) id,item,nosso_preco,preco_alternativo,menor_observado,posicao,fase,resultado,data_observacao,fonte from public.primax_licitacoes_disputas where public.primax_di_key(pncp_id)=k order by item,data_observacao desc,created_at desc limit 40)x),'propostas',(select count(*) from public.primax_licitacoes_propostas where public.primax_di_key(pncp_id)=k),'contratos',(select count(*) from public.primax_licitacoes_execucao c join public.primax_licitacoes_propostas p on p.id=c.proposta_id where public.primax_di_key(p.pncp_id)=k),'tarefas_abertas',(select count(*) from public.primax_licitacoes_tarefas where public.primax_di_key(pncp_id)=k and status in ('Pendente','Em andamento')),'carteira',(select status from public.primax_licitacoes_watchlist where public.primax_di_key(pncp_id)=k order by created_at desc limit 1),'verificacao',(select to_jsonb(x) from (select status,checked_at,possible,restricted from public.primax_radar360_checks where public.primax_di_key(pncp_id)=k and checked_at is not null order by checked_at desc limit 1)x),'evidencias',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,fonte,capturado,registrado,conteudo from public.primax_di_evidencias where pncp_id=k order by id desc limit 30)x)) into result from public.primax_di_processos b where b.pncp_id=k;
 return result;
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_licita_atribuir(p_id text, p_responsavel uuid, p_anterior uuid, p_criado timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.primax_licitacoes_watchlist%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 update public.primax_licitacoes_watchlist set responsavel_id=p_responsavel where pncp_id=p_id and created_at=p_criado and responsavel_id is not distinct from p_anterior returning * into r;
 if not found then raise exception 'Registro alterado por outro usuário ou removido. Atualize a carteira.';end if;
 return jsonb_build_object('pncp_id',r.pncp_id,'responsavel_id',r.responsavel_id,'created_at',r.created_at);
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_licita_importar_cotacoes(p_rows jsonb)
 RETURNS SETOF primax_licita_cotacoes
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Lista inválida';end if;
 if jsonb_array_length(p_rows) not between 1 and 30 then raise exception 'Limite de 30 linhas';end if;
 return query insert into public.primax_licita_cotacoes(empresa,codigo,titulo,abertura,encerramento,participacao,etapa,valor,fonte,notas)
 select trim(x.empresa),trim(x.codigo),trim(x.titulo),x.abertura,x.encerramento,x.participacao,x.etapa,x.valor,x.fonte,x.notas
 from jsonb_to_recordset(p_rows) as x(empresa text,codigo text,titulo text,abertura timestamp,encerramento timestamp,participacao text,etapa text,valor numeric,fonte text,notas text)
 on conflict do nothing returning *;
end $function$;

CREATE OR REPLACE FUNCTION public.primax_licita_presenca_sync()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
insert into public.primax_licita_presenca(user_id) select auth.uid() where exists(select 1 from public.primax_licita_perfis p where p.user_id=auth.uid()) on conflict(user_id) do update set ultimo_sinal=now();
return jsonb_build_object('consultado_em',now(),'membros',(select coalesce(jsonb_agg(jsonb_build_object('user_id',p.user_id,'ultimo_sinal',s.ultimo_sinal,'online',coalesce(s.ultimo_sinal>=now()-interval '90 seconds',false)) order by p.nome),'[]'::jsonb) from public.primax_licita_perfis p left join public.primax_licita_presenca s on s.user_id=p.user_id));
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_matching_dashboard()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare result jsonb; t text:=to_char(now() at time zone 'America/Maceio','YYYY-MM-DD"T"HH24:MI:SS');d date:=(now() at time zone 'America/Maceio')::date;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 with latest as (select distinct on(public.primax_di_key(pncp_id),documento) id,pncp_id,documento,data_referencia,resposta_completa,created_at,case when jsonb_typeof(requisitos)='array' then jsonb_array_length(requisitos) else 0 end n from public.primax_licitacoes_analises order by public.primax_di_key(pncp_id),documento,created_at desc,id desc),
 checks as (select distinct on(pncp_id) pncp_id,status,checked_at from public.primax_radar360_checks where checked_at>=now()-interval '24 hours' order by pncp_id,checked_at desc),
 active as (select r.pncp_id,r.orgao,r.objeto,r.prazo,r.valor,r.link,r.segmentos,c.status verificacao,c.checked_at,(select count(*) from latest a where public.primax_di_key(a.pncp_id)=r.pncp_id) analises from public.primax_di_processos r left join checks c on public.primax_di_key(c.pncp_id)=r.pncp_id where r.radar_em>=now()-interval '48 hours' and r.situacao_id=1 and r.abertura<=t and r.prazo>t and cardinality(r.segmentos)>0 and not exists(select 1 from public.primax_licitacoes_watchlist w where public.primax_di_key(w.pncp_id)=r.pncp_id and w.status in ('Descartada','Perdida','Conquistada','Proposta enviada'))),
 queue as(select * from active order by case when verificacao='possible' then 0 when verificacao='restricted' then 2 else 1 end,prazo,pncp_id limit 60)
 select jsonb_build_object('consultado_em',now(),'documentos',(select count(*) from public.primax_licitacoes_documentos),'ativos',(select count(*) from public.primax_licitacoes_documentos where revisao not in ('Duplicado','Superado')),'vencidos',(select count(*) from public.primax_licitacoes_documentos where revisao not in ('Duplicado','Superado') and validade<d),'categorias',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select categoria,count(*) total,count(*) filter(where validade<d) vencidos,count(*) filter(where validade is null) sem_validade from public.primax_licitacoes_documentos where revisao not in ('Duplicado','Superado') group by categoria)x),'analises',(select count(*) from latest),'revisoes',(select count(*) from public.primax_matching_revisoes),'oportunidades',(select count(*) from active),'potenciais',(select count(*) from active where verificacao='possible'),'fila',(select coalesce(jsonb_agg(to_jsonb(queue)),'[]') from queue),'historico',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select l.*,(select count(distinct indice) from public.primax_matching_revisoes where analise_id=l.id) revisados from latest l order by created_at desc limit 100)x)) into result;return result;
end;$function$;

CREATE OR REPLACE FUNCTION public.primax_matching_detalhe(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.primax_licita_authorized m where m.user_id=auth.uid()) then raise exception 'Acesso restrito' using errcode='42501';end if;
 select jsonb_build_object('analise',jsonb_build_object('id',a.id,'pncp_id',a.pncp_id,'documento',a.documento,'fonte',a.fonte,'data_referencia',a.data_referencia,'requisitos',a.requisitos,'resposta_completa',a.resposta_completa,'created_at',a.created_at),'processo',(select to_jsonb(p) from public.primax_di_processos p where p.pncp_id=public.primax_di_key(a.pncp_id)),'documentos',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select id,categoria,titulo,emissao,validade,revisao,observacoes,md5(to_jsonb(d)::text) fingerprint from public.primax_licitacoes_documentos d order by categoria,titulo)x),'revisoes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select distinct on(indice) * from public.primax_matching_revisoes where analise_id=a.id order by indice,id desc)x),'historico_revisoes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select id,indice,decisao,nota,documentos,data_referencia,criado_por,created_at from public.primax_matching_revisoes where analise_id=a.id order by id desc limit 100)x),'mais_recente',not exists(select 1 from public.primax_licitacoes_analises b where public.primax_di_key(b.pncp_id)=public.primax_di_key(a.pncp_id) and b.documento=a.documento and (b.created_at,b.id)>(a.created_at,a.id))) into result from public.primax_licitacoes_analises a where a.id=p_id;
 return result;
end;$function$;
create policy exclude_licita_only on public."facilities_audit_logs" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_customers" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_execution_checklists" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_execution_photos" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_financial_entries" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_leads" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_members" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_providers" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_referrals" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_services" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_ticket_evidence" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_ticket_history" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_tickets" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."facilities_units" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_demand_history" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_demands" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_growth_tasks" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_marketing_ig_comments" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_marketing_watchlist" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_notifications" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_push_subscriptions" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only on public."primax_task_alert_history" as restrictive for all to authenticated using (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
create policy exclude_licita_only_execution_storage on storage.objects as restrictive for all to authenticated using (bucket_id <> 'primax-execution' or not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid()))) with check (bucket_id <> 'primax-execution' or not exists(select 1 from public.primax_licita_members l where l.user_id=(select auth.uid())));
