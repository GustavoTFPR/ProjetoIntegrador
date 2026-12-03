# Estudo de Anterioridade, Análise de Similares e Impacto Operacional





##### **1. Contexto e Diagnóstico do Problema Atual**



A operação analisada(Kemia Tratamento de Efluentes), apresenta um cenário crítico de desconexão entre seu registro lógico(sistema) e a execução física no estoque. Atualmente, os indicadores operacionais apontam:



**Acuracidade geral de estoque**: 68% (representando 32% de divergência físico-contábil);



**Tempo médio de separação (picking)**: 3h 20min (200 minutos por ciclo/onda);



**Itens não localizados**: 17 unidades/SKUs perdidos na área de armazenagem;



**Retrabalhos operacionais**: 22 ocorrências mensais decorrentes de falhas de separação e conferência;



**Devoluções sem registro**: 41% dos itens retornados reingressam no espaço físico sem rastreabilidade no banco de dados.



A causa raiz desses gargalos reside na dependência exclusiva de processos manuais baseados em leitura visual de etiquetas e ausência de validação física no momento da movimentação. Quando o operador retira ou armazena um item em nichos adjacentes sem um mecanismo físico de confirmação, o banco de dados passa a refletir apenas a intenção da tarefa, e não a realidade da prateleira.



###### **2. Análise de Anterioridade e Estado da Técnica (Similares)**



No âmbito da engenharia logística e da automação industrial (classificações internacionais de patentes **IPC B65G 1/137 e G06Q 10/08)**, o problema da desorientação espacial e do erro humano em almoxarifados já foi amplamente estudado e endereçado por meio de três gerações tecnológicas:



**• Sistemas Pick-to-Light / Put-to-Light Industriais Proprietários**: Desenvolvidos por fabricantes como AIOI Systems, Banner Engineering (série PTL110) e WERMA, utilizam módulos físicos acoplados às prateleiras via barramentos industriais (RS-485/CAN). Cada módulo possui um LED indicador e um botão de confirmação. Embora altamente eficazes, possuem alto custo de aquisição por ponto de luz e baixa flexibilidade para reendereçamento dinâmico.



**• Smart Shelving e Etiquetas Eletrônicas (ESL)**: Soluções como Würth iBin, Bizerba Smart Shelf e Pricer adicionam sensores de peso (células de carga), cortinas infravermelhas ou visores E-Ink sem fio com LEDs embutidos para automatizar a contagem e evitar erros de guarda.



**• Arquiteturas IoT de Baixo Custo (Open Hardware + APIs)**: Evolução recente na Indústria 4.0 que substitui módulos proprietários caros por microcontroladores (Arduino/ESP32), fitas de LED endereçáveis (protocolo WS2812B) e sensores discretos integrados diretamente a bancos de dados relacionais via APIs REST ou protocolos MQTT.



###### **3. Relação com Problemas de Outras Indústrias e Ganhos Comprovados (Benchmarks)**



Os problemas enfrentados pela empresa replicam exatamente as falhas documentadas em indústrias de autopeças, farmacêutica, eletrônicos e centros de distribuição de e-commerce antes da adoção de sistemas guiados por luz:



**• Fadiga Visual e Troca de SKUs Similares (Acuracidade e Retrabalho)**: Na indústria, operações manuais baseadas em listas de papel apresentam taxas de erro significativas e acuracidade média entre 90% e 96% em cenários organizados, caindo drasticamente abaixo de 75% quando há alta rotatividade ou ausência de endereçamento rígido. Com a adoção de sinalização luminosa direta no ponto de coleta (Pick-to-Light), benchmarks globais (como os relatórios WERC DC Measures) comprovam que a acuracidade salta para a faixa de **99,0% a 99,7%**, reduzindo os erros de separação e retrabalhos em mais de 80%.



• **Tempo de Deslocamento e Busca Visual (Tempo de Separação)**: Estudos clássicos de planejamento de instalações (Tompkins et al.) demonstram que cerca de **50% do tempo total de separação** em estoques manuais é desperdiçado apenas com deslocamento e busca visual de endereços. Ao substituir a leitura de códigos pela indicação luminosa imediata, indústrias similares registram ganhos de produtividade de **30% a 50%**, reduzindo o tempo médio de picking quase pela metade.



• **Furos de Estoque e Logística Reversa Desordenada (Itens Perdidos e Devoluções)**: O índice crítico de **41% de devoluções sem registro** e **17 itens não localizados** na empresa espelha a falha clássica de operar apenas com fluxo de saída. Indústrias que implementaram o fluxo bidirecional (**Put-to-Light** — onde o operador bipa o item devolvido e o sistema acende o LED do escaninho destinado à guarda) eliminaram os "itens fantasmas" e atingiram **100% de rastreabilidade na reentrada**, pois o sistema só efetiva o registro no banco após o acionamento físico no nicho iluminado.



###### **4. Como a Solução Proposta Resolve e Transforma os Indicadores**



A arquitetura desenvolvida — integrando **Banco de Dados, API, Microcontroladores (Arduino/ESP32) e Sinalização Física por LED** — diferencia-se das soluções tradicionais pelo baixo custo de implantação e pela flexibilidade lógica, atacando diretamente cada métrica negativa da empresa:



1. **Acuracidade Geral(68%): Bloqueio visual e confirmação física**: O LED acende apenas no endereço exato do SKU. A baixa ou entrada no banco de dados via API só é confirmada após o operador acionar o botão/sensor no escaninho iluminado.
2. **Tempo Médio de Separação(3h 20min): Eliminação da busca visual**: O operador não precisa ler etiquetas de corredor/prateleira; ele caminha guiado pelo estímulo luminoso, com possibilidade de separação simultânea por cores distintas.
3. **Itens Não Localizados(17 itens): Endereçamento Lógico Dinâmico:** Qualquer consulta na API acende instantaneamente a localização exata do material na estante.
4. **Retrabalhos Mensais(22 ocorrências/mês): Prevenção de erro na origem**: Impede a coleta cruzada entre caixas vizinhas com peças semelhantes, evitando que o erro chegue à expedição ou ao cliente.
5. **Devoluções sem Registro(41%): Fluxo guiado de guarda (Put-to-Light)**: Todo item devolvido é lido na API, que aloca o espaço livre, acende o LED correspondente na prateleira e exige a confirmação física da guarda para encerrar o processo.



###### A transição do modelo manual para a solução ciberfísica proposta transforma o estoque de um repositório passivo sujeito a falhas humanas em um ambiente interativo e auditável em tempo real, garantindo integridade contábil e ganho direto de capacidade produtiva.



###### **Referências Acadêmicas**



**• Tompkins et al. (Facilities Planning)**: https://www.wiley.com/en-us/Facilities+Planning%2C+4th+Edition-p-9780470444047



**• De Koster et al. (Design and control of warehouse order picking - ScienceDirect)**: https://www.sciencedirect.com/science/article/abs/pii/S0377221706006473



###### **Relatórios e Benchmarks da Indústria**



**• MWPVL International (Order Picking Technologies)**: https://www.mwpvl.com/html/order\_picking\_technologies.html



**• DC Velocity (Artigos e pesquisas sobre custos de mispick)**: https://www.dcvelocity.com/



###### **Fabricantes (Similares Comerciais)**



**• Banner Engineering (Série PTL110 Pick-to-Light)**: https://www.bannerengineering.com/us/en/products/lighting-and-indicators/pick-to-light/ptl110-series.html



**• WERMA Signaltechnik (StockSAVER / Soluções Kanban)**: https://www.werma.com/en/solutions/smart-factory-logistics/



**• Würth Industry (Sistema iBin)**: https://www.wuerthindustry.com/en/wuerth\_industry/services/cps\_kanban/ibin/ibin.php



**• Pricer (Etiquetas Eletrônicas / Pick by Light)**: https://www.pricer.com/



###### **Bases de Patentes (Anterioridade)**



**• Espacenet (Escritório Europeu de Patentes)**: https://worldwide.espacenet.com/



**• INPI (Instituto Nacional da Propriedade Industrial - Brasil)**: https://busca.inpi.gov.br/pePI/



###### **Repositórios Open Source (Referências Maker / Arduino / ESP32)**



**• Hackster.io (Projetos de hardware)**: https://www.hackster.io/search?q=pick%20to%20light



**• Projeto WLED (Firmware para fitas endereçáveis via API/MQTT)**: https://kno.wled.ge/

