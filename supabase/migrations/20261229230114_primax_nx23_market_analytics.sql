create or replace function public.primax_nx23_market(p_year integer, p_uf text default null, p_municipio text default null, p_segment text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
with annual as materialized (
 select coalesce(nullif(upper(trim(uf)),''),'unknown') uf,coalesce(nullif(trim(municipio),''),'Não informado') cidade,
 substring(publicado,6,2)::int mes, segmentos
 from public.primax_licitacoes_historico
 where p_year between 2000 and 2100
 and publicado >= (p_year::text||'-01-01') and publicado < ((p_year+1)::text||'-01-01')
 and publicado ~ '^[0-9]{4}-(0[1-9]|1[0-2])-[0-9]{2}'
), segment_scope as materialized (
 select * from annual where nullif(p_segment,'') is null or p_segment=any(segmentos)
), geo_scope as materialized (
 select * from segment_scope where nullif(p_uf,'') is null or uf=p_uf
), filtered as materialized (
 select * from geo_scope where nullif(p_municipio,'') is null or cidade=p_municipio
), states as (select uf as label,count(*) as n from segment_scope group by uf),
cities as (select cidade as label,count(*) as n from geo_scope group by cidade),
months as (select mes,count(*) as n from filtered group by mes),
heat as (select seg as label, ((mes-1)/3+1) as quarter, count(*) as n from filtered cross join lateral (select distinct unnest(segmentos) seg) s where seg is not null and (nullif(p_segment,'') is null or seg=p_segment) group by seg,quarter)
select jsonb_build_object('year',p_year,'total',(select count(*) from filtered),
'states',coalesce((select jsonb_agg(to_jsonb(states) order by n desc,label) from states),'[]'::jsonb),
'cities',coalesce((select jsonb_agg(to_jsonb(cities) order by n desc,label) from cities),'[]'::jsonb),
'months',coalesce((select jsonb_agg(to_jsonb(months) order by mes) from months),'[]'::jsonb),
'heat',coalesce((select jsonb_agg(to_jsonb(heat) order by label,quarter) from heat),'[]'::jsonb),
'coverage_min',(select min(left(publicado,10)) from public.primax_licitacoes_historico where publicado ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'),
'coverage_max',(select max(left(publicado,10)) from public.primax_licitacoes_historico where publicado ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'))
$$;
revoke all on function public.primax_nx23_market(integer,text,text,text) from public,anon,authenticated;
grant execute on function public.primax_nx23_market(integer,text,text,text) to authenticated;