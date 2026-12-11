-- Seed de demonstração · Anexo A (base fictícia, para fins didáticos)

insert into local (codigo,nome) values ('C1','Contêiner 1'),('C2','Contêiner 2'),('C3','Contêiner 3'),('C4','Contêiner 4'),('FAB','Fábrica'),('PAT','Pátio');

-- Endereços da maquete física: estante de MDF com 3 prateleiras e uma fita WS2812B de 60 LEDs em serpentina (LEDs 7–20, 27–40 e 46–59 visíveis).
-- Níveis 3 e 2 = contêiner C1 (prateleira, 3 posições por nível); nível 1 = contêiner C2 (rack de barras, 2 posições).
-- led_canal = índice da posição na tabela POSICOES de firmware/kemia_led/kemia_led.ino (cada posição acende um grupo de LEDs).
-- FAB e PAT (piso e externo coberto) não cabem na estante: ficam sem LED (led_canal nulo) e o app só mostra o endereço.
insert into endereco (codigo,local_id,rua,prateleira,nivel,tipo,capacidade,distancia_saida_m,led_canal) values
('C1-A-01-3',(select id from local where codigo='C1'),'A',1,3,'prateleira',500,4,0),
('C1-A-02-3',(select id from local where codigo='C1'),'A',2,3,'prateleira',500,8,1),
('C1-A-03-3',(select id from local where codigo='C1'),'A',3,3,'prateleira',500,12,2),
('C1-A-01-2',(select id from local where codigo='C1'),'A',1,2,'prateleira',500,4,3),
('C1-A-02-2',(select id from local where codigo='C1'),'A',2,2,'prateleira',500,8,4),
('C1-A-03-2',(select id from local where codigo='C1'),'A',3,2,'prateleira',500,12,5),
('C2-A-01-1',(select id from local where codigo='C2'),'A',1,1,'rack_barras',200,6,6),
('C2-A-02-1',(select id from local where codigo='C2'),'A',2,1,'rack_barras',200,12,7),
('FAB-A-01-1',(select id from local where codigo='FAB'),'A',1,1,'piso',10,20,null),
('PAT-A-01-1',(select id from local where codigo='PAT'),'A',1,1,'externo_coberto',2000,30,null);

-- Itens (classe_giro/classe_valor são preenchidas pelo cálculo da curva ABC)
insert into item (codigo,descricao,tipo_armazenagem,valor_unitario,consumo_anual,requisicoes_ano) values
('MT-0101','Tubo PVC 100mm - barra 6m','rack_barras',95.0,480,62),
('MT-0102','Tubo PVC 150mm - barra 6m','rack_barras',148.0,260,41),
('MT-0115','Conexão joelho 90° 100mm','prateleira',18.5,1320,88),
('MT-0120','Válvula esfera 2 polegadas','prateleira',112.0,190,54),
('MT-0134','Bomba dosadora 12 L/h','piso',2850.0,24,18),
('MT-0140','Motor elétrico 3 CV trifásico','piso',3400.0,18,15),
('MT-0155','Chapa aço inox 304 - 2mm','rack_barras',620.0,145,33),
('MT-0161','Perfil metalon 40x40','rack_barras',58.0,840,47),
('MT-0177','Eletrodo revestido 2,5mm - kg','prateleira',32.0,310,71),
('MT-0182','Manta geotêxtil - rolo 100m','externo_coberto',890.0,52,22),
('MT-0190','Geomembrana PEAD 1,0mm - m²','externo_coberto',46.0,4800,29),
('MT-0203','Painel de comando montado','piso',8900.0,16,14),
('MT-0215','Cabo PP 3x2,5mm² - metro','prateleira',9.8,3200,58),
('MT-0221','Disjuntor tripolar 32A','prateleira',78.0,160,44),
('MT-0230','Sensor de nível ultrassônico','prateleira',1950.0,36,19),
('MT-0244','Aerador submerso 5 CV','piso',6200.0,14,11),
('MT-0250','Difusor de ar de membrana','prateleira',42.0,980,26),
('MT-0263','Parafuso inox M10x40 - unidade','prateleira',2.1,6400,93),
('MT-0271','Vedante de borracha EPDM - metro','prateleira',14.5,720,67),
('MT-0288','Tinta epóxi - galão 3,6L','prateleira',285.0,96,38);

-- Referência: saldo ERP x físico do Anexo A.1 (para a tela de divergência; o saldo endereçado nasce na guarda)
create table if not exists anexo_a1 (codigo text primary key, local_origem text, saldo_erp numeric, saldo_fisico numeric);
insert into anexo_a1 values
('MT-0101','C1',120,104),
('MT-0102','C1',80,80),
('MT-0115','C1',340,298),
('MT-0120','FAB',45,39),
('MT-0134','FAB',8,8),
('MT-0140','FAB',6,5),
('MT-0155','PAT',32,27),
('MT-0161','PAT',210,188),
('MT-0177','C2',75,75),
('MT-0182','C2',14,11),
('MT-0190','C2',1200,1045),
('MT-0203','FAB',5,5),
('MT-0215','C3',800,712),
('MT-0221','C3',40,36),
('MT-0230','C3',12,12),
('MT-0244','PAT',4,3),
('MT-0250','C4',260,221),
('MT-0263','C4',1500,1318),
('MT-0271','C4',180,162),
('MT-0288','C4',28,25);
