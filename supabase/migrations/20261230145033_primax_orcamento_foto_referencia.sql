begin;
alter table public.primax_orcamento_itens add column foto_referencia text;
alter table public.primax_orcamento_itens add constraint primax_orcamento_item_foto_valid check (foto_referencia is null or (char_length(foto_referencia)<=160000 and foto_referencia ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$'));
commit;
