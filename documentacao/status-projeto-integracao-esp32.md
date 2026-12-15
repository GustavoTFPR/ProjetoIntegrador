# Status do Projeto Integrador Kemia

## 1. Objetivo do projeto

O Projeto Integrador Kemia é uma solução para apoiar o controle de estoque de um almoxarifado. O sistema combina:

- aplicação móvel em Expo/React Native;
- aplicação web em Next.js;
- API REST;
- banco de dados PostgreSQL no Supabase;
- curva ABC;
- endereçamento lógico por tipo, capacidade e proximidade;
- leitura de códigos de barras pela câmera;
- confirmação por dupla leitura;
- maquete física de estante com LEDs RGB;
- ESP32 com fita WS2812B e comunicação MQTT.

A proposta orienta entrada, localização e saída de materiais, reduzindo erro de endereçamento e permitindo validação visual com LEDs.

## 2. O que já foi desenvolvido

### Aplicação móvel

A aplicação Expo já possui os seguintes fluxos:

- login com matrícula;
- cadastro de produtos;
- entrada de produtos;
- saída de produtos;
- devolução;
- consulta e localização de itens;
- painel de indicadores;
- suporte e reset da demonstração;
- leitura pela câmera;
- digitação manual como alternativa à câmera;
- pesquisa de produtos com sugestões enquanto o usuário digita;
- cadastro inicial dos 20 produtos fictícios do Anexo A;
- dados de demonstração disponíveis em memória;
- uso da API para envio de comandos de luz.

### Tela de Entrada

Na Entrada de Produtos foram implementadas:

- identificação do produto por código;
- cálculo da quantidade recebida;
- cálculo do plano de guarda;
- sugestão de um ou mais endereços;
- indicação visual do endereço recomendado;
- abertura da câmera para ler o endereço;
- campo manual para digitar o endereço sem traços;
- validação por dupla leitura;
- normalização de códigos digitados;
- bloqueio quando o endereço lido é diferente do endereço indicado;
- indicação visual em LED azul enquanto aguarda confirmação;
- indicação visual em verde após confirmação correta;
- indicação visual em vermelho após divergência;
- cálculo de próximo endereço quando uma entrada precisa ocupar mais de uma posição;
- validação da compatibilidade entre tipo do produto e tipo do endereço;
- validação de capacidade;
- validação de ocupação por outro item.

### Tela de Saída

Na Saída de Produtos foram implementadas:

- pesquisa de produtos com sugestões após o início da digitação;
- confirmação da pesquisa por Enter ou botão;
- apresentação da lista completa somente após confirmar a busca;
- seleção do produto antes da tela seguinte;
- obrigatoriedade de requisição aberta para saída;
- seleção FIFO do primeiro saldo disponível;
- leitura de endereço e item;
- confirmação por dupla leitura;
- bloqueio de endereço ou produto incorreto;
- quantidade parcial quando permitido;
- item não localizado;
- expiração da tarefa após cinco minutos;
- LED apagado após expiração;
- visualização da quantidade separada e restante.

### Tela de Devolução

A devolução já contempla:

- devolução associada a uma requisição;
- devolução parcial;
- devolução pendente quando não houver origem conhecida;
- plano de guarda da quantidade devolvida;
- validação de endereço e tipo de armazenagem;
- registro no histórico do sistema.

### Regras de negócio

As regras já implementadas incluem:

- RN01: padrão de código do endereço;
- RN02: compatibilidade entre tipo do produto e tipo de armazenagem;
- RN03: sugestão baseada em classe ABC e proximidade;
- RN06: dupla leitura para confirmar endereço e produto;
- RN07: controle de ocupação dos endereços;
- RN08: capacidade, divisão em vários endereços e ausência de espaço compatível;
- RN09: saída somente por requisição;
- RN10: regras de devolução;
- RN12: LEDs com timeout e registro de tarefa não concluída.

Os testes principais já foram executados no módulo móvel e continuam cobrindo entrada, saída, devolução, regras de capacidade e cálculo ABC.

### Curva ABC e endereçamento

Já foram implementados:

- classificação ABC por giro;
- classificação ABC por valor;
- cálculo do índice por consumo e requisições;
- análise por item;
- sugestão de local com base no tipo e nível;
- planejamento de vários endereços quando não cabe tudo em uma posição;
- regras para itens ocupados e endereços livres.

### Aplicação web

A aplicação Next.js já possui:

- telas de itens;
- cadastro de produtos;
- tela de endereços;
- tela de guarda;
- tela de devolução;
- tela de requisições;
- tela de separação;
- painel de indicadores;
- API em App Router;
- integração com banco Supabase;
- comandos MQTT para acionamento dos LEDs;
- consulta de ocupação dos endereços;
- listagem dos produtos e requisições.

### Banco de dados

A estrutura Supabase já foi criada com:

- locais;
- endereços;
- itens;
- saldos;
- movimentos;
- requisições;
- itens das requisições;
- dados da amostra Anexo A;
- vínculos entre endereços e canais de LED;
- migrações para alinhar os endereços à maquete;
- scripts de seed e demonstração.

O padrão atual de endereço é:

```text
LOCAL-RUA-PRATELEIRA-NÍVEL
```

Exemplo:

```text
C1-A-02-2
```

### Maquete física

Foi construída uma maquete de MDF com:

- três prateleiras;
- oito posições com LED;
- uma fita WS2812B RGB endereçável de 60 LEDs;
- alimentação em 5 V;
- ESP32 como controlador;
- comunicação preparada para MQTT;
- grupos de LEDs separados por canal;
- etiquetas físicas planejadas para endereço e produto;
- fitas organizadas em serpentina pelos níveis da estante.

O layout atual da maquete possui:

- nível superior: três posições;
- nível intermediário: três posições;
- nível inferior: duas posições de rack;
- canais físicos de 0 a 7;
- índice do canal armazenado no campo `led_canal`;
- endereços `FAB-A-01-1` e `PAT-A-01-1` fora da estante, sem LED.

### Firmware ESP32/Arduino

O firmware já foi criado em `firmware/kemia_led/kemia_led.ino` e inclui:

- compatibilidade com ESP32;
- comunicação Wi-Fi;
- biblioteca PubSubClient;
- biblioteca ArduinoJson;
- biblioteca Adafruit NeoPixel;
- controle da fita WS2812B;
- tabela de posições e canais;
- mapeamento endereço/canal;
- acendimento automático das oito posições ao iniciar;
- teste serial da maquete;
- cores azul, verde, vermelho e apagado;
- modo fixo e modo piscante;
- timeout dos comandos;
- status MQTT online/offline;
- reconexão automática a Wi-Fi e MQTT;
- localização do canal pelo endereço caso o payload não envie canal.

A fita está organizada pelo firmware da seguinte forma:

- LEDs 7–20: nível superior;
- LEDs 27–40: nível intermediário;
- LEDs 46–59: nível inferior;
- LEDs restantes: curvas ou separadores e permanecem apagados.

### MQTT e comunicação

A comunicação já foi preparada com:

- broker `broker.emqx.io`;
- porta 1883;
- tópico base `noite/kemia`;
- tópico por endereço;
- payload com cor, modo, timeout e canal;
- API para publicar comandos;
- status do ESP32;
- publicação a partir da web e do app.

Exemplo de tópico:

```text
noite/kemia/endereco/C1-A-02-2/cmd
```

Exemplo de payload:

```json
{"cor":"azul","modo":"piscar","timeout_s":300,"canal":4}
```

### Documentação criada

Também foram produzidos documentos sobre:

- plano de entrega;
- validação com o PCP;
- anterioridade;
- Canvas do projeto;
- etiquetas dos produtos;
- lista dos 20 produtos e códigos de barras;
- lista dos produtos ocupando endereço;
- lista dos produtos sem endereço inicial;
- mapa completo dos endereços da maquete;
- relação entre endereço, canal e faixa de LEDs;
- instruções para executar o projeto.

## 3. Estado atual da integração

A arquitetura foi planejada em várias camadas:

```text
Aplicação móvel / Web
        ↓
API Next.js
        ↓
Supabase + Broker MQTT
        ↓
ESP32
        ↓
Fita WS2812B
        ↓
Posição física da estante
```

Algumas camadas já estão implementadas independentemente:

- app móvel: implementado;
- web: implementada;
- banco: implementado;
- API: implementada;
- firmware: implementado;
- mapa endereço/canal: implementado;
- comandos MQTT: implementados no código;
- maquete física: montada.

O que ainda não foi concluído é a validação ponta a ponta em ambiente real, conectando todas essas partes ao mesmo tempo.

## 4. O que falta integrar e validar

### Integração ESP32 real com a maquete

Ainda falta:

- carregar o firmware no ESP32 físico;
- executar o teste automático das oito posições;
- conferir a ordem física dos canais;
- conferir o nível superior, intermediário e inferior;
- conferir a direção invertida da prateleira intermediária;
- ajustar `TRECHOS` e `POSICOES` caso o LED acenda no canal errado;
- identificar fisicamente cada grupo de LEDs;
- colar etiquetas dos endereços nas posições;
- conferir as etiquetas dos produtos;
- validar LEDs por canal e não apenas no Wokwi;
- medir estabilidade da alimentação elétrica;
- validar brilho e distância de visualização;
- confirmar ausência de troca de LEDs por erro de dados ou montagem.

### Integração MQTT na bancada

Ainda falta testar:

- conexão do ESP32 físico ao Wi-Fi;
- conexão do ESP32 físico ao broker EMQX;
- publicação do status `online`;
- inscrição no tópico base;
- recebimento de comandos por endereço;
- acionamento por canal;
- acionamento por tópico sem canal;
- detecção de endereço errado;
- reconexão após queda de Wi-Fi;
- reconexão após queda de MQTT;
- timeout azul após cinco minutos;
- verde fixo por três segundos;
- vermelho em caso de leitura incorreta;
- desligamento dos LEDs após o timeout.

### Integração API na Vercel

Ainda falta:

- fazer o Redeploy da Vercel depois das alterações de variáveis;
- conferir todas as variáveis de ambiente;
- validar `MQTT_TOPIC_BASE`;
- validar `MQTT_URL`;
- testar publicação pela API;
- testar publicação pela tela Web de Endereços;
- confirmar que o payload enviado contém canal e endereço;
- validar resposta da API;
- validar status do broker;
- considerar segurança e autenticação do broker em ambiente real.

### Integração app móvel com API e banco

A integração principal ainda está pendente:

- ligar as operações móveis ao Supabase em vez de apenas dados em memória;
- manter dados persistentes após fechar o app;
- sincronizar saldo do app com o banco;
- sincronizar itens cadastrados;
- sincronizar movimentos;
- sincronizar requisições;
- sincronizar devoluções;
- sincronizar estado das tarefas;
- evitar que entradas e saídas sejam registradas em memória separada da web;
- realizar testes simultaneamente no app, web e banco;
- testar reset da demonstração no banco e no app;
- validar a API de guarda;
- validar a API de separação;
- levar a separação parcial da versão móvel para a web;
- integrar corretamente as alterações recentes da tela de Entrada;
- integrar corretamente as sugestões de pesquisa da tela de Saída.

### Rede da apresentação

A rede da escola não libera portas MQTT 1883, 8883, 8000, 8083, 8084 e 8884. Por isso:

- o ESP32 não deve depender da rede da escola;
- o teste ponta a ponta pode precisar do roteador do celular;
- a API na Vercel pode ser usada para publicar no broker;
- o Wokwi pode ser usado como simulação independente da rede local;
- o plano B é gravar um vídeo da demonstração ponta a ponta;
- deve haver teste antes da apresentação em todas as redes disponíveis.

### Administração e controle de endereços

Ainda não existe uma solução administrativa completa para situações como falta de espaço. Falta decidir e implementar:

- tela de cadastro de novos endereços;
- tela de edição de capacidade;
- alteração de tipo de armazenagem;
- ativação ou desativação de endereço;
- cadastro de canal LED;
- visualização de endereço ocupado;
- liberação controlada de endereço;
- movimentação completa de item entre endereços;
- saída da bomba ou outro item antes da liberação;
- entrada posterior no novo endereço;
- justificativa administrativa para exceções;
- histórico de alterações físicas;
- permissão de usuário gestor;
- permissões diferentes para operador e gestor.

Atualmente, o erro RN08 bloqueia corretamente uma entrada quando não há endereço livre compatível. Para resolver o caso fisicamente, deve haver uma saída ou movimentação registrada antes de liberar o espaço.

### Validação com o cliente

A equipe ainda precisa:

- confirmar o padrão de endereçamento com o PCP;
- confirmar os tipos de armazenagem;
- confirmar regras de guarda;
- confirmar regras de separação;
- confirmar regras de devolução;
- confirmar qual indicador oficial será apresentado;
- registrar aprovações das mudanças M1 a M7;
- validar os endereços fora da estante;
- validar se haverá um endereço alternativo para itens de piso;
- validar a necessidade de movimentação administrativa entre endereços;
- validar o fluxo de item não localizado;
- validar a quantidade parcial na saída.

## 5. Próximos passos prioritários

### Prioridade 1: integração física

1. Testar o firmware no ESP32 real.
2. Conferir canal por canal.
3. Conferir ordem dos trechos e direção da fita.
4. Identificar fisicamente cada endereço.
5. Fixar etiquetas dos endereços.
6. Validar cores e timeouts.

### Prioridade 2: integração MQTT

1. Conectar ESP32 ao broker.
2. Publicar comandos manualmente pelo MQTTX ou similar.
3. Testar endereço por tópico.
4. Testar endereço por canal.
5. Testar a API da Vercel.
6. Testar a tela Web de Endereços.

### Prioridade 3: integração móvel e banco

1. Criar ou concluir o acesso persistente da API ao banco.
2. Ligar o app aos dados reais.
3. Sincronizar entrada, saída e devolução.
4. Testar o estado inicial da demonstração.
5. Criar script confiável para restaurar os dados.

### Prioridade 4: preparo da apresentação

1. Executar uma demonstração completa.
2. Validar tempo de cada operação.
3. Preparar vídeo backup.
4. Conferir rede e equipamentos.
5. Realizar teste com materiais, etiquetas e câmera.
6. Testar o fluxo sem LED e com LED.
7. Registrar um roteiro cronometrado.

## 6. Cronograma até a apresentação

Até 16/12/2026:

- integração e teste ESP32–MQTT–API;
- atualização final da maquete;
- teste app–API–banco;
- script de reset e demonstração;
- conclusão da documentação;
- ensaio da apresentação;
- vídeo reserva;
- revisão dos mapas de endereçamento e LEDs.

## 7. Resumo executivo

O projeto já possui uma base funcional completa em código:

- aplicativo móvel;
- aplicação web;
- banco de dados;
- regras de estoque;
- curva ABC;
- entrada e saída guiadas;
- devolução;
- dupla leitura;
- maquete física;
- firmware ESP32;
- integração preparada com MQTT;
- documentação técnica.

A principal lacuna atual é a integração ponta a ponta e sua validação física:

```text
App/Web → API → Supabase/MQTT → ESP32 → WS2812B → posição física
```

Também falta finalizar a persistência móvel no banco, o tratamento administrativo de falta de espaço e os testes finais em ambiente real.

Com a integração física do ESP32 concluída, cada endereço identificado pelo sistema deverá acender o grupo correto de LEDs na estante, permitindo ao operador confirmar visualmente a posição correta antes de guardar ou retirar o produto.

## 8. Frase sugerida para commit

```text
docs: registrar status do projeto e integração pendente com ESP32/MQTT
```
