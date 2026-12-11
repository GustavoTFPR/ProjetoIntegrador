-- Kemia · migração para a API web (rode DEPOIS de schema.sql e seed.sql, no SQL Editor do Supabase).
-- Pode rodar mais de uma vez sem problema.

-- 1) Devolução sem requisição de origem (RN10): fica pendente e não volta ao saldo.
create table if not exists devolucao_pendente (
  id bigserial primary key,
  item_id int not null references item(id),
  quantidade numeric not null check (quantidade > 0),
  em timestamptz not null default now()
);

-- 2) "Item não localizado" (RN09), para o indicador do painel.
create table if not exists nao_localizado (
  id bigserial primary key,
  requisicao_id int references requisicao(id),
  item_id int references item(id),
  endereco_id int references endereco(id),
  em timestamptz not null default now()
);

-- 3) Passo da requisição que foi pulado por "não localizado".
alter table requisicao_item add column if not exists pulado boolean not null default false;

-- 4) Contagem aberta (ainda sem valor contado) não conta na acuracidade.
alter table contagem alter column saldo_contado drop not null;
create or replace view v_acuracidade as
  select round(100.0 * count(*) filter (where saldo_sistema = saldo_contado)
               / nullif(count(*) filter (where saldo_contado is not null), 0), 1) as pct
  from contagem;

-- 5) Segurança: só a API (chave service_role) acessa os dados. Sem políticas, a chave anon não lê nem escreve nada.
alter table local enable row level security;
alter table endereco enable row level security;
alter table item enable row level security;
alter table saldo enable row level security;
alter table requisicao enable row level security;
alter table requisicao_item enable row level security;
alter table movimento enable row level security;
alter table tarefa_luz enable row level security;
alter table leitura_errada enable row level security;
alter table contagem enable row level security;
alter table anexo_a1 enable row level security;
alter table devolucao_pendente enable row level security;
alter table nao_localizado enable row level security;

-- 6) Dados de demonstração para a web: saldo inicial endereçado e duas requisições (iguais aos do app).
insert into saldo (item_id, endereco_id, quantidade, entrada_em)
select i.id, e.id, v.qtd, now() - (v.horas || ' hours')::interval
from (values
  ('MT-0115','C1-A-02-2',258,72), ('MT-0115','C1-A-02-3',40,10), ('MT-0263','C1-A-01-2',400,50),
  ('MT-0271','C1-A-01-3',162,40), ('MT-0101','C2-A-01-1',104,30), ('MT-0161','C2-A-02-1',188,20),
  ('MT-0134','FAB-A-01-1',8,15),  ('MT-0190','PAT-A-01-1',1045,12)
) as v(item, endereco, qtd, horas)
join item i on i.codigo = v.item
join endereco e on e.codigo = v.endereco
on conflict (endereco_id) do nothing;

do $$
declare r1 int; r2 int;
begin
  if not exists (select 1 from requisicao) then
    insert into requisicao (obra) values ('ETE Nova Friburgo') returning id into r1;
    insert into requisicao_item (requisicao_id, item_id, quantidade)
      select r1, id, q from (values ('MT-0115',270),('MT-0263',100),('MT-0101',10),('MT-0134',2)) v(c,q) join item on codigo = c;
    insert into requisicao (obra) values ('ETE Petrópolis') returning id into r2;
    insert into requisicao_item (requisicao_id, item_id, quantidade)
      select r2, id, q from (values ('MT-0271',30),('MT-0161',20)) v(c,q) join item on codigo = c;
  end if;
end $$;
