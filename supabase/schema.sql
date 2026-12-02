-- Kemia · Projeto Integrador · schema inicial (Supabase / Postgres)
-- Regras de negócio (RN) do guia do PI aplicadas direto no banco quando possível.

create table local (
  id serial primary key,
  codigo text unique not null check (codigo in ('C1','C2','C3','C4','FAB','PAT')),
  nome text not null
);

create table endereco (
  id serial primary key,
  codigo text unique not null check (codigo ~ '^(C[1-4]|FAB|PAT)-[A-Z]-[0-9]{2}-[0-9]$'),   -- RN01
  local_id int not null references local(id),
  rua char(1) not null,
  prateleira int not null,
  nivel int not null,
  tipo text not null check (tipo in ('prateleira','rack_barras','piso','externo_coberto')),  -- RN02
  capacidade numeric not null check (capacidade > 0),                                        -- RN08
  distancia_saida_m numeric not null,
  led_canal int unique,            -- índice do LED na maquete (fita WS2812B)
  ativo boolean not null default true
);

create table item (
  id serial primary key,
  codigo text unique not null,     -- MT-xxxx (é o que vai na etiqueta do item)
  descricao text not null,
  unidade text,
  tipo_armazenagem text not null check (tipo_armazenagem in ('prateleira','rack_barras','piso','externo_coberto')),
  valor_unitario numeric not null,
  consumo_anual numeric not null,
  requisicoes_ano int not null,
  classe_giro char(1) check (classe_giro in ('A','B','C')),     -- RN03
  classe_valor char(1) check (classe_valor in ('A','B','C'))    -- RN04
);

-- RN07: cada endereço guarda um único item (unique em endereco_id); um item pode ocupar vários endereços.
create table saldo (
  id serial primary key,
  item_id int not null references item(id),
  endereco_id int not null unique references endereco(id),
  quantidade numeric not null check (quantidade >= 0),
  entrada_em timestamptz not null default now()                 -- base do FIFO
);

create table requisicao (
  id serial primary key,
  obra text not null,
  status text not null default 'aberta' check (status in ('aberta','em_separacao','concluida','nao_concluida')),
  criada_em timestamptz not null default now(),
  iniciada_em timestamptz,
  concluida_em timestamptz
);

create table requisicao_item (
  id serial primary key,
  requisicao_id int not null references requisicao(id) on delete cascade,
  item_id int not null references item(id),
  quantidade numeric not null check (quantidade > 0),
  quantidade_separada numeric not null default 0
);

create table movimento (
  id bigserial primary key,
  tipo text not null check (tipo in ('entrada','saida','devolucao','transferencia','ajuste')),
  item_id int not null references item(id),
  endereco_id int references endereco(id),
  quantidade numeric not null,
  requisicao_id int references requisicao(id),
  motivo text,
  usuario text not null,
  ocorrido_em timestamptz not null default now(),
  constraint rn09_saida_com_requisicao   check (tipo <> 'saida'     or requisicao_id is not null),            -- RN09
  constraint rn10_devolucao_com_origem   check (tipo <> 'devolucao' or requisicao_id is not null),            -- RN10
  constraint rn11_ajuste_com_motivo      check (tipo <> 'ajuste'    or length(coalesce(motivo,'')) > 0)       -- RN11
);

create table tarefa_luz (
  id bigserial primary key,
  endereco_id int not null references endereco(id),
  tipo text not null check (tipo in ('guardar','retirar','localizar')),
  status text not null default 'pendente' check (status in ('pendente','confirmada','erro','expirada')),
  criada_em timestamptz not null default now(),
  confirmada_em timestamptz
);

create table leitura_errada (                                    -- RN06: "erros evitados"
  id bigserial primary key,
  tarefa_id bigint references tarefa_luz(id),
  endereco_lido text not null,
  ocorrido_em timestamptz not null default now()
);

create table contagem (                                          -- base da acuracidade (inventário, extra)
  id bigserial primary key,
  endereco_id int not null references endereco(id),
  saldo_sistema numeric not null,
  saldo_contado numeric not null,
  contada_em timestamptz not null default now()
);

-- Dashboard ------------------------------------------------------------
create view v_tempo_separacao as
  select obra, concluida_em - iniciada_em as duracao
  from requisicao where status = 'concluida';

create view v_acuracidade as
  select round(100.0 * count(*) filter (where saldo_sistema = saldo_contado) / nullif(count(*),0), 1) as pct
  from contagem;

create view v_devolucoes_registradas as
  select round(100.0 * count(*) filter (where requisicao_id is not null) / nullif(count(*),0), 1) as pct
  from movimento where tipo = 'devolucao';

create view v_erros_barrados as select count(*) as total from leitura_errada;

create view v_ocupacao_local as
  select l.codigo as local,
         count(*) as enderecos,
         count(s.id) as ocupados,
         round(100.0 * count(s.id) / count(*), 1) as pct
  from endereco e join local l on l.id = e.local_id
  left join saldo s on s.endereco_id = e.id
  group by l.codigo;
