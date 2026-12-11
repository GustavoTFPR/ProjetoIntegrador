-- Kemia · ajusta os endereços ao layout da maquete física (estante de 3 prateleiras, uma fita WS2812B de 60 LEDs em serpentina).
-- Rodar UMA vez no SQL Editor do Supabase, só se o banco foi criado com o seed antigo (C1-A-03-1, C1-A-04-4, C2-A-0x-2).
-- Banco novo: basta o seed.sql atual, que já vem com este layout.
--
--   nível 3  C1-A-01-3 (0) | C1-A-02-3 (1) | C1-A-03-3 (2)     prateleira, contêiner C1
--   nível 2  C1-A-01-2 (3) | C1-A-02-2 (4) | C1-A-03-2 (5)     prateleira, contêiner C1
--   nível 1  C2-A-01-1 (6) | C2-A-02-1 (7)                     rack de barras, contêiner C2
--   FAB-A-01-1 e PAT-A-01-1 ficam fora da estante (sem LED).
-- Entre parênteses: led_canal = índice em POSICOES no firmware.
--
-- Renomeia em vez de apagar: saldo, movimentos e tarefas de luz continuam ligados ao mesmo endereço (pelo id).

begin;

update endereco set led_canal = null;   -- libera o unique de led_canal antes de redistribuir

update endereco set codigo = 'C1-A-03-3', prateleira = 3, nivel = 3, distancia_saida_m = 12 where codigo = 'C1-A-03-1';
update endereco set codigo = 'C1-A-03-2', prateleira = 3, nivel = 2, distancia_saida_m = 12 where codigo = 'C1-A-04-4';
update endereco set codigo = 'C2-A-01-1', nivel = 1 where codigo = 'C2-A-01-2';
update endereco set codigo = 'C2-A-02-1', nivel = 1 where codigo = 'C2-A-02-2';

update endereco e set led_canal = v.canal
from (values
  ('C1-A-01-3', 0), ('C1-A-02-3', 1), ('C1-A-03-3', 2),
  ('C1-A-01-2', 3), ('C1-A-02-2', 4), ('C1-A-03-2', 5),
  ('C2-A-01-1', 6), ('C2-A-02-1', 7)
) as v(codigo, canal)
where e.codigo = v.codigo;

commit;

-- Conferência: devem aparecer 8 endereços com canal 0 a 7 e FAB/PAT sem canal.
select codigo, tipo, nivel, distancia_saida_m, led_canal from endereco order by led_canal nulls last, codigo;
