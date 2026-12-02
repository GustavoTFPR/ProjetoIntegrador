# Kemia · Projeto Integrador — análise e plano de trabalho

Atualizado em 01/12 (ter). Entrega e apresentação: 16/12 (qua). Primeiro marco: **04/12 (sex)**.

## 1. O que o cliente (PCP) já entregou e o que isso nos dá

- **Anexo A (base fictícia)**: 20 itens com saldo ERP x físico, consumo, valor e requisições/ano. Já está em `data/anexoA.json` e no `seed.sql`.
- **Linha de base oficial (A.3)**: acuracidade 68%, 3h20min por obra, 22 retrabalhos/mês, 17 não localizados/mês, 41% de devoluções sem registro.
- **Fluxograma corrigido** (12 etapas): recebimento → conferência → ERP → armazenamento → requisição → conferência no pátio → (não localizado → divergência) → contagem → conferência com ERP → separação → envio → devolução. É o "fluxo atual" que o nosso app substitui.
- **Divergência em reais**: R$ 31.055,60 em 20 itens (≈10% de R$ 308.170,00).
- **Prototipo do PCP**: o "Kemia Stock 2.0" deles é visual (apoio a visualização). O nosso é o sistema operacional: endereçamento, guia por câmera e LED.
- **Referências de benchmark** (orientações do instrutor): Sousa (ENEGEP 2009) — separação de 7 produtos caiu de 21 para 7 min com código de endereço; Santiago (UFAM 2025) — inventário rotativo por ABC; Fumi et al. (2013) — slot-code optimization.

## 2. Pontos para confirmar com o professor/cliente (antes de 04/12)

1. ~~Quem é quem~~ **Resolvido:** a equipe do Kemia é Daniel, João, Luis Felipe, Gustavo e Pedro Pais. A versão da página que li ainda mostrava os nomes trocados; o professor disse que atualizou.
2. **Data.** O guia diz 16/12; os documentos do PCP dizem 15/12 como entrega final. Vale o guia (16/12), mas confirmar.
3. **Onde ficam os contêineres.** A planilha do PCP põe os 4 contêineres dentro do Pátio; o Anexo A trata contêiner, fábrica e pátio como locais distintos (6 locais). O guia adota 6 locais (C1–C4, FAB, PAT). Seguimos o guia.
4. **Tipo de armazenagem de alguns itens** (RN02 não define): assumimos cabo, difusor, vedante e tinta em *prateleira*; geomembrana e manta em *externo coberto*; painel, motor, bomba e aerador em *piso*; tubos, chapa e metalon em *rack de barras*. Validar.
5. **Indicador 68% x 25%.** O 25% é só da amostra de 20 itens (5 sem divergência). No dashboard e na apresentação mostrar sempre os dois, rotulados.
6. **Código da etiqueta de endereço**: QR ou código de barras? Sugestão: QR com o próprio código (`C2-A-03-2`).
7. **Rede.** Broker MQTT público (HiveMQ) ou Mosquitto local? Na escola, rede pode bloquear. Ter plano B (Node-RED/Wokwi + vídeo gravado).

## 3. Escopo essencial (o que não pode faltar)

| # | Módulo | Pronto quando |
|---|---|---|
| 1 | Cadastro web de locais, endereços e itens | cadastro grava no Supabase e valida RN01/RN02 |
| 2 | Curva ABC (giro e valor) + sugestão de endereço | `abc.ts` e `endereco.ts` ligados à tela (já com testes) |
| 3 | Guarda guiada (put-away) | bipa item → sugere endereço → LED → bipa endereço → saldo atualizado |
| 4 | Separação por requisição (picking) | app guia item a item, FIFO (RN07), LED azul/verde/vermelho |
| 5 | Devolução ligada à requisição | RN10 barra devolução sem origem |
| 6 | Maquete com LEDs (ESP32 + WS2812B) | LED responde a uma ação do app |
| 7 | Dashboard | tempo de separação, acuracidade, não localizados, devoluções registradas, erros barrados, ocupação |

Extras (só depois do essencial): inventário cíclico, remanejamento sugerido.

## 4. Cronograma (adaptado do guia)

| Prazo | Entrega | Pronto quando |
|---|---|---|
| **qua 02 – sex 04/12** | Conversa com o cliente (itens da seção 2), casos de uso revisados, modelo de dados validado, protótipo das telas (papel/Figma) | cliente aprovou o fluxo principal |
| 05–09/12 | Fluxo ponta a ponta **sem IoT**: app → API → banco → web | registro feito no celular aparece no painel |
| 10–11/12 | IoT: comando sai do sistema e acende o LED | LED responde a uma ação no app |
| 12–15/12 | Regras de erro testadas, dados de demonstração, ensaio com o cliente, **cronometragem 10 separações sem LED x 10 com LED** | roteiro de 12 min roda sem improviso |
| **16/12** | Apresentação | — |

Em paralelo (documentação do PI, cobrada pelo Guia Prático): pesquisa técnica (≥3 fontes) e de similares (≥2, ex.: WMS com pick-to-light), BM ou Project Canvas, Resumo Expandido (600–700 palavras, Times New Roman 12, justificado, sem tabelas/figuras), pitch de até 3 min publicado no YouTube, banner 90 × 120 cm (e versão A4 anexada ao resumo) e cadastro do projeto no SAGA SENAI.

## 5. Papéis sugeridos (5 pessoas)

| Papel | Responde por |
|---|---|
| Mobile | App Expo, leitura pela câmera, telas do almoxarife |
| Web + cadastros | Telas de cadastro, curva ABC, requisição |
| Banco + API | Supabase, rotas Next.js, regras de negócio (RN) |
| IoT | ESP32, MQTT, montagem da maquete |
| Dashboard, testes e documentação | Indicadores, casos de teste, README, Canvas, resumo, pitch, banner |

## 6. Regras de negócio → casos de teste (esqueleto)

| RN | Caso de teste |
|---|---|
| RN01 | Endereço fora do padrão (`C5-A-03-2`, `C2-A-3-2`) é rejeitado ✅ `abc.test.ts` |
| RN02 | Parafuso (prateleira) não pode ser guardado em rack de barras |
| RN03 | Classe A recebe endereço mais perto e nível 2–3; C o mais longe ✅ |
| RN04 | ABC por valor define frequência de contagem, não endereço |
| RN05 | Mudar corte de 50/80 para 60/90 muda a classe dos itens que cruzam |
| RN06 | Ler endereço diferente do indicado: LED vermelho, operação bloqueada, `leitura_errada` gravada |
| RN07 | Dois itens no mesmo endereço é rejeitado (unique em `saldo.endereco_id`); retirada sai do mais antigo (FIFO) |
| RN08 | Guardar acima da capacidade sugere próximo endereço ✅ |
| RN09 | Saída sem requisição é rejeitada (constraint no banco); saldo insuficiente gera "não localizado" |
| RN10 | Devolução sem requisição de origem fica "devolução pendente" |
| RN11 | Ajuste sem motivo é rejeitado (constraint no banco) |
| RN12 | 5 min sem confirmar: LED apaga e tarefa fica "não concluída" |
| RN13 | Mudança de classe sugere remanejamento, sem mover sozinho |

✅ = já coberto por teste automatizado nesta base. As constraints de RN07, RN09, RN10 e RN11 estão no `schema.sql`; falta testá-las contra um Postgres real.

## 7. Resultados já verificados (Anexo A)

- ABC por giro: 6 itens A (até 51,6%), B até 81,9%, resto C — bate com a tabela do guia.
- ABC por valor: geomembrana, painel de comando, chapa inox, aerador e sensor de nível são A; o parafuso (o mais requisitado) é C. É a inversão que o guia pede para destacar.

## 8. O que foi criado nesta base (`ProjetoIntegrador/`)

- `data/anexoA.json` — os 20 itens com tipo de armazenagem assumido
- `src/lib/abc.ts`, `src/lib/endereco.ts`, `src/lib/abc.test.ts` — curva ABC, padrão e sugestão de endereço, testes
- `supabase/schema.sql` — tabelas, constraints das RN e views do dashboard
- `supabase/seed.sql` — locais, 10 endereços da maquete (proposta), itens e referência A.1
- `firmware/kemia_led/kemia_led.ino` — ESP32 + WS2812B + MQTT, com as cores e tempos da RN12

Não foi possível rodar `npm install`/Postgres/ESP32 aqui (sandbox sem rede), então o `schema.sql`, o `seed.sql` e o firmware **não foram executados**. Só a lógica ABC/endereço foi testada.

## 9. Já feito depois da primeira versão

- Protótipo das telas (7 artboards) em `prototipo/` e no canvas online: guarda, separação, devolução, endereço errado, requisição concluída e painel. Não é funcional.
- Pacote de entrega de sexta: `docs/pacote-entrega-04-12.md`.
- `package.json` (script de teste), `.env.example` e `.gitignore`.

## 10. Próximos passos sugeridos

1. Resolver os pontos da seção 2 (principalmente a equipe e os tipos de armazenagem).
2. Criar o projeto Supabase, rodar `schema.sql` + `seed.sql` e corrigir o que o Postgres reclamar.
3. Criar o repositório (Next.js + Expo) e ligar `abc.ts`/`endereco.ts` às rotas da API.
4. Desenhar as telas do app (guarda, separação, devolução) e levar ao PCP para validar.
