# Kemia · validação com o PCP

Registro para levar à reunião com o PCP e preencher durante ela. Atualizado em 10/12/2026.

**Situação:** o sistema já implementa o fluxo principal e as revisões dos casos de uso. Falta o PCP responder às perguntas e aprovar as decisões abaixo. Nada aqui foi aprovado pelo cliente ainda: onde está "proposta da equipe", é o que o sistema faz hoje.

Como usar na reunião:
1. Mostrar o app no celular e a maquete (ou a maquete virtual do app, na tela Cadastro → "Simular cadastro").
2. Passar pelas perguntas e anotar a resposta na coluna "Resposta do PCP".
3. Marcar os critérios aprovados e preencher o registro de decisões com nome e data.
4. Toda resposta que mudar uma regra vira uma linha no registro de decisões e no README.

## 1. Perguntas

| # | Pergunta | Proposta da equipe (o que o sistema faz hoje) | Resposta do PCP |
|---|---|---|---|
| 1 | Quem separa o material e como recebe a lista (papel, planilha, ERP)? | O almoxarife separa pelo app, que mostra a requisição item a item. | |
| 2 | O ERP guarda onde o item está? Onde o almoxarife anota o local hoje? | O endereço passa a ficar no nosso sistema; o ERP continua com o saldo contábil. | |
| 3 | A obra pede material sempre por requisição, ou também por telefone/mensagem? | Toda saída exige requisição (RN09, barrado também no banco). Pedido por telefone vira requisição antes da separação. | |
| 4 | Quanto das 3h20 de separação vocês estimam que seja procurar o material? | Sem estimativa; vamos medir na maquete (pergunta 12). | |
| 5 | O padrão LOCAL-RUA-PRATELEIRA-NÍVEL (ex.: `C1-A-02-3`) serve? | Adotado (RN01). Na maquete: `C1-A-01-3` a `C1-A-03-2` e `C2-A-01-1`, `C2-A-02-1`. | |
| 6 | Os tipos de armazenagem assumidos estão certos? O cabo fica em carretel ou prateleira? | Cabo, difusor, vedante e tinta em prateleira; geomembrana e manta em externo coberto; painel, motor, bomba e aerador em piso; tubos, chapa e metalon em rack de barras. | |
| 7 | Os contêineres ficam dentro do pátio ou são locais separados? | 6 locais separados, como no guia: C1 a C4, FAB e PAT. | |
| 8 | O almoxarife usa o próprio celular? A câmera lê bem etiqueta impressa em campo? | App no celular (Expo); etiqueta de endereço em QR com o próprio código. Se a câmera não ler, o código é digitado. | |
| 9 | Quem pode ajustar saldo e com qual motivo? | Todo ajuste exige motivo e usuário (RN11, barrado no banco). Ainda não há perfil restrito para quem ajusta. | |
| 10 | Devolução parcial e de material danificado acontecem? | Devolução parcial aceita, até o que foi separado na requisição. Sem requisição de origem, fica "devolução pendente" e não volta ao saldo (RN10). Material danificado: sem tratamento próprio. | |
| 11 | Item não localizado abre contagem na hora ou só avisa o gestor? | Abre a contagem do endereço na hora e conta no indicador de não localizados. | |
| 12 | Qual a meta para tempo de separação e acuracidade? | Vamos medir 10 separações sem LED e 10 com LED na maquete. | |
| 13 | 68% é o indicador da empresa e 25% é só da amostra de 20 itens: qual mostrar como oficial? | O painel mostra os dois, com rótulo: 68% oficial e 25% da amostra. | |

## 2. Critérios de aprovação do fluxo principal

A coluna "No sistema" diz se o comportamento já existe e onde ver. A caixa só é marcada quando o PCP aprovar.

| Aprovado | Critério | No sistema |
|---|---|---|
| [ ] | Guarda: item bipado, endereço sugerido, endereço bipado, saldo atualizado | Feito. App: tela Entrada. API: `/api/guarda/plano` e `/api/guarda` |
| [ ] | Separação item a item, com FIFO e dupla leitura | Feito. App: tela Saída. API: `/api/requisicoes/{id}/separar` |
| [ ] | Devolução sempre ligada a uma requisição | Feito. App: tela Devolução. API: `/api/devolucao` |
| [ ] | Padrão de endereço aprovado | Pergunta 5 |
| [ ] | Tipos de armazenagem aprovados | Pergunta 6 |

## 3. Mudanças de regra para o PCP aprovar

Estas mudanças em relação ao guia já estão no sistema.

| # | Mudança | Caso de uso / regra |
|---|---|---|
| M1 | O endereço da guarda é sugerido por tipo de armazenagem, capacidade e classe ABC por giro (classe A mais perto da saída e nos níveis 2 e 3). | UC04, RN02, RN03, RN08 |
| M2 | "Item não localizado" na separação registra a ocorrência, abre a contagem do endereço e a requisição fecha como "não concluída". | UC06, RN09 |
| M3 | Devolução parcial é aceita; sem requisição de origem vira "devolução pendente" e não volta ao saldo. | UC07, RN10 |
| M4 | Tarefa de luz sem confirmação em 5 min: o LED apaga e a tarefa fica "não concluída". | RN12 |
| M5 | Na separação, o almoxarife pode retirar menos que o pedido (de 1 até a quantidade indicada). Por enquanto só no app; falta levar à API. | UC06 |
| M6 | O comando de luz leva o `canal` do LED: `{"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}`. | Arquitetura (MQTT) |
| M7 | Maquete: estante de 3 prateleiras com 8 endereços com LED (C1 em prateleira nos níveis 3 e 2; C2 em rack de barras no nível 1). FAB e PAT ficam sem LED. | Maquete |

## 4. Registro de decisões

Preencher na reunião. Copiar cada linha aprovada para a seção "Decisões" do README.

| Decisão | Proposta da equipe | Decisão do PCP | Quem decidiu | Data |
|---|---|---|---|---|
| Padrão de endereço | LOCAL-RUA-PRATELEIRA-NÍVEL | | | |
| Tipos de armazenagem | Pergunta 6 | | | |
| Locais (contêineres) | 6 locais separados | | | |
| Indicador oficial | 68% oficial, 25% da amostra, os dois rotulados | | | |
| Etiqueta de endereço | QR com o código do endereço | | | |
| Mudanças M1 a M7 | Seção 3 | | | |
| Fluxo principal | Critérios da seção 2 | | | |

## 5. Pontos para confirmar com o professor
- Data da apresentação: 15 ou 16/12 (o guia diz 16/12).
- Se a pré-banca (Resumo Expandido, pitch, banner, SAGA) vale para a turma da noite.
