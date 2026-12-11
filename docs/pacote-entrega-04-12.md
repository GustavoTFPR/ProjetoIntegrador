# Kemia · pacote de entrega de 04/12

Versão completa e editável: o documento "Kemia · pacote de entrega de 04/12" criado na conversa (https://claude.ai/artifact/SCEtRhkeKjJZxjDAX8cAjY). Abaixo, o resumo para usar offline.

**Para a reunião com o PCP, use [`validacao-pcp.md`](validacao-pcp.md):** as mesmas perguntas com a proposta da equipe ao lado, os critérios com onde ver cada um no sistema, as mudanças de regra a aprovar e o registro de decisões para preencher.

## O que o guia pede até sexta (04/12)
Conversa com o cliente, casos de uso revisados, modelo de dados e protótipo das telas. Pronto quando o PCP aprovar o fluxo principal.
Atenção: o cronograma do PCP cita Resumo Expandido, pitch, banner e SAGA na pré-banca de 04/12. Confirmar com o professor se vale para a turma da noite.

## Plano
- Qua 02/12: reunião com o PCP (perguntas abaixo + demonstração do protótipo); ajustar casos de uso e telas.
- Qui 03/12: rodar `schema.sql` e `seed.sql` no Supabase; esqueleto do app Expo lendo QR; teste do ESP32 por MQTT ou no Wokwi; rascunho das telas web.
- Sex 04/12: segunda rodada com o PCP, aprovação do fluxo principal e registro das decisões.

## Revisões propostas aos casos de uso (para o PCP aprovar)
1. UC04 (guardar) passa a sugerir o endereço por tipo, capacidade e classe ABC.
2. UC06 (separar) ganha o fluxo "item não localizado": registra e abre a contagem do endereço.
3. UC07 (devolver) aceita devolução parcial e cria o status "devolução pendente" sem requisição de origem.
4. Tarefa de luz sem confirmação em 5 min fica "não concluída" e o LED apaga.

## Perguntas para o PCP
1. Quem separa o material e como recebe a lista (papel, planilha, ERP)?
2. O ERP guarda onde o item está? Onde o almoxarife anota o local hoje?
3. A obra pede material sempre por requisição, ou também por telefone/mensagem?
4. Quanto das 3h20 de separação vocês estimam que seja procurar o material?
5. O padrão LOCAL-RUA-PRATELEIRA-NÍVEL (ex.: C2-A-03-2) serve?
6. Os tipos de armazenagem assumidos estão certos? O cabo fica em carretel ou prateleira?
7. Os contêineres ficam dentro do pátio ou são locais separados?
8. O almoxarife usa o próprio celular? A câmera lê bem etiqueta impressa em campo?
9. Quem pode ajustar saldo e com qual motivo?
10. Devolução parcial e de material danificado acontecem?
11. Item não localizado abre contagem na hora ou só avisa o gestor?
12. Qual a meta para tempo de separação e acuracidade? (vamos medir 10 separações sem LED e 10 com LED na maquete)
13. 68% é o indicador da empresa e 25% é só da amostra de 20 itens: qual mostrar como oficial?

## Critérios de aprovação do fluxo principal
- [ ] Guarda: item bipado, endereço sugerido, endereço bipado, saldo atualizado
- [ ] Separação item a item, com FIFO e dupla leitura
- [ ] Devolução sempre ligada a uma requisição
- [ ] Padrão de endereço aprovado
- [ ] Tipos de armazenagem aprovados

## Registro de decisões
| Decisão | Quem decidiu | Data |
|---|---|---|
| [padrão de endereço] | [PCP] | [data] |
| [tipos de armazenagem] | [PCP] | [data] |
| [fluxo principal aprovado] | [PCP] | [data] |
