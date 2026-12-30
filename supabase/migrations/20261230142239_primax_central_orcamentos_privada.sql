begin;
create table public.primax_orcamento_acesso (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
insert into public.primax_orcamento_acesso (user_id)
select id from auth.users where lower(email) in ('james@primaxgroupbr.com','wilkerra@gmail.com');
do $$ begin if (select count(*) from public.primax_orcamento_acesso) <> 2 then raise exception 'Dois titulares esperados'; end if; end $$;
alter table public.primax_orcamento_acesso enable row level security;
revoke all on public.primax_orcamento_acesso from public, anon, authenticated;
grant select on public.primax_orcamento_acesso to authenticated;
create policy own_access on public.primax_orcamento_acesso for select to authenticated using (user_id=(select auth.uid()));

create table public.primax_orcamento_projetos (
 id uuid primary key default gen_random_uuid(),
 codigo text unique,
 titulo text not null check(length(trim(titulo)) between 1 and 200),
 meses integer not null check(meses between 1 and 120),
 status text not null default 'Em cotação' check(status in ('Em cotação','Em negociação','Concluído','Arquivado')),
 notas text not null default '' check(length(notas)<=10000),
 criado_por uuid default auth.uid() references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table public.primax_orcamento_itens (
 id uuid primary key default gen_random_uuid(),
 projeto_id uuid not null references public.primax_orcamento_projetos(id) on delete restrict,
 nome text not null check(length(trim(nome)) between 1 and 230),
 especificacao text not null default '' check(length(especificacao)<=3000),
 localidade text not null default '' check(length(localidade)<=300),
 quantidade integer not null check(quantidade between 1 and 100000),
 meses integer check(meses between 1 and 120),
 created_at timestamptz not null default now()
);
create index primax_orcamento_itens_projeto_idx on public.primax_orcamento_itens(projeto_id);
create table public.primax_orcamento_fornecedores (
 id uuid primary key default gen_random_uuid(),
 nome text not null check(length(trim(nome)) between 1 and 200),
 contato text not null default '' check(length(contato)<=300),
 localidade text not null default '' check(length(localidade)<=300),
 notas text not null default '' check(length(notas)<=3000),
 created_at timestamptz not null default now()
);
create unique index primax_orcamento_fornecedor_nome_idx on public.primax_orcamento_fornecedores (lower(trim(nome)));
create table public.primax_orcamento_propostas (
 id uuid primary key default gen_random_uuid(),
 item_id uuid not null references public.primax_orcamento_itens(id) on delete restrict,
 fornecedor_id uuid not null references public.primax_orcamento_fornecedores(id) on delete restrict,
 valor_mensal numeric(14,2) check(valor_mensal>0),
 base_preco text not null default 'unitario' check(base_preco in ('unitario','lote')),
 quantidade_ofertada integer check(quantidade_ofertada between 1 and 100000),
 logistica_total numeric(14,2) check(logistica_total>=0),
 disponibilidade text not null default 'A confirmar' check(disponibilidade in ('A confirmar','Disponível','Parcial','Indisponível')),
 pagamento text not null default '' check(length(pagamento)<=1000),
 mobilizacao text not null default '' check(length(mobilizacao)<=1000),
 validade date,
 notas text not null default '' check(length(notas)<=3000),
 fonte text not null default '' check(length(fonte)<=4000),
 criado_por uuid default auth.uid() references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 unique(item_id,fornecedor_id)
);
create index primax_orcamento_propostas_fornecedor_idx on public.primax_orcamento_propostas(fornecedor_id);
do $$ declare t text; begin
 foreach t in array array['primax_orcamento_projetos','primax_orcamento_itens','primax_orcamento_fornecedores','primax_orcamento_propostas'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select, insert, update on public.%I to authenticated',t);
  execute format('create policy quote_read on public.%I for select to authenticated using (exists (select 1 from public.primax_orcamento_acesso where user_id=(select auth.uid())))',t);
  execute format('create policy quote_insert on public.%I for insert to authenticated with check (exists (select 1 from public.primax_orcamento_acesso where user_id=(select auth.uid())))',t);
  execute format('create policy quote_update on public.%I for update to authenticated using (exists (select 1 from public.primax_orcamento_acesso where user_id=(select auth.uid()))) with check (exists (select 1 from public.primax_orcamento_acesso where user_id=(select auth.uid())))',t);
 end loop;
end $$;
insert into public.primax_orcamento_projetos(codigo,titulo,meses,notas) values
 ('LOC-2026-001','Locação de equipamentos — obras BA e SE',6,'Solicitação de cotação enviada por James em 30/12/2026. Solicitar disponibilidade, valores mensais, condições de pagamento e logística de mobilização. Faturamento a confirmar. Locação de 6 meses.');
insert into public.primax_orcamento_itens(projeto_id,nome,especificacao,localidade,quantidade)
select p.id, v.nome,v.especificacao,v.localidade,v.quantidade from public.primax_orcamento_projetos p cross join (values
 ('Rolo compactador simples','Liso ou pé de carneiro','Santanópolis/BA',1),
 ('Rolo compactador tandem','Duplo, cilindros lisos; peso 11.800 kg','Tomar do Geru/SE',1),
 ('Caminhão-pipa traçado','Capacidade 20.000 litros','Crisópolis/BA',1),
 ('Caminhão-caçamba — modelo 1620','5 unidades no total; divisão por local a confirmar','Santanópolis/BA e Crisópolis/BA',5)
) as v(nome,especificacao,localidade,quantidade) where p.codigo='LOC-2026-001';
commit;
