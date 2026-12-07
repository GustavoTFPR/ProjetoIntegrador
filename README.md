# ProjetoIntegrador · Kemia: endereçamento guiado por luz

Sistema para o almoxarifado da Kemia Tratamento de Efluentes: endereçamento lógico com curva ABC, app que guia guarda e retirada lendo etiquetas pela câmera e maquete com LED RGB (pick-to-light e put-to-light).

Equipe: Daniel, João, Luis Felipe, Gustavo e Pedro Pais · SENAI, Técnico em Desenvolvimento de Sistemas, turma da noite · Apresentação: 16/12/2026.

**Dados:** base fictícia (Anexo A da EP-190, demanda nº 12899 do SAGA SENAI). As empresas são reais; os números não. Digam isso na apresentação.

## Estado atual (01/12)
| Parte | Estado |
|---|---|
| Curva ABC (giro e valor) e endereçamento (`src/lib`) | feito e testado (4 testes) |
| Banco (`supabase/schema.sql`, `seed.sql`) | escrito, **ainda não executado** |
| Firmware ESP32 (`firmware/kemia_led`) | escrito, **ainda não testado** |
| Protótipo das telas (`prototipo/`) | 7 telas desenhadas, não funcionais |
| App mobile Expo (`mobile/`): guarda, separação, devolução, localizar e painel, com regras RN06 a RN12 | **feito e com 13 testes das regras**; falta rodar no celular |
| API e web Next.js (`web/`): itens, guarda, separação, devolução, endereços, painel e luz | **feitas e com 15 testes sobre banco em memória**; falta publicar na Vercel e ligar ao Supabase |
| Documentação do PI (pesquisa, Canvas, resumo, pitch, banner, SAGA) | **não iniciada** |

## Links
- Protótipo das telas (Claude): https://claude.ai/artifact/AV4yvmUgDBSKApAGaKa5Mf
- Pacote de entrega de 04/12 (Claude): https://claude.ai/artifact/SCEtRhkeKjJZxjDAX8cAjY
- Protótipo web integrado (Claude): https://claude.ai/artifact/XvyifXFjeyVCwndJ8ndryS

Esses links só abrem para quem tem acesso. Guardem também as versões exportadas (imagem/PDF/Word) em `docs/`.

## Estrutura
- `docs/00-analise-e-plano.md`: análise, pontos a confirmar, cronograma, testes por regra de negócio
- `docs/pacote-entrega-04-12.md`: roteiro e perguntas para a reunião com o PCP
- `data/anexoA.json`: os 20 itens do Anexo A (com tipo de armazenagem assumido)
- `mobile/`: app Expo (câmera lê QR e código de barras; entrada manual como plano B). Regras em `mobile/src/almox.ts`, testes em `almox.test.ts`
- `web/`: web e API Next.js (App Router) para a Vercel. Veja `web/README.md`
- `api-exemplo/`: rota de luz original (já incorporada em `web/src/app/api/luz`)
- `supabase/migracao-web.sql`: tabelas extras, RLS e dados de demonstração da web
- `src/lib/`: curva ABC e endereçamento (TypeScript)
- `supabase/`: esquema e dados de demonstração
- `firmware/kemia_led/`: ESP32 + fita WS2812B + MQTT
- `prototipo/`: arquivos `.dc.html` das telas (abrem no canvas de design onde foram criados)
- `prototipo/telas/`: telas desenhadas pelo grupo (carregamento, login, menu, cadastro, entrada com leitura de código)
- `prototipo/web/index.html`: protótipo web clicável que integra essas telas (login, cadastro com ABC, entrada por câmera, itens, análise). Abra com a extensão Live Server do VS Code
- `docs/Project_Canvas_Kemia.pdf` e `docs/Estudo_de_Anterioridade.md`: Canvas do projeto e estudo de anterioridade feitos pelo grupo

## Arquitetura (do guia)
App Expo (câmera) e web Next.js (cadastros e painel) → API (rotas do Next.js, onde ficam as regras) → Supabase (Postgres) e broker MQTT → ESP32 com LEDs. Tópico MQTT: `noite/kemia/endereco/{codigo}/cmd`.
Proposta nossa: o payload leva também o `canal` do LED: `{"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}`.

## Como rodar o que existe
```
npm test            # Node 22.6+ (regras, app e API sobre banco em memória)
cd web && npm install && npm run dev   # web e API (precisa do .env.local)
```
Banco: crie um projeto no Supabase e rode `supabase/schema.sql` e depois `supabase/seed.sql` no SQL Editor.
Firmware: abra `kemia_led.ino` na Arduino IDE (bibliotecas PubSubClient, ArduinoJson, Adafruit NeoPixel) ou no Wokwi; troque Wi-Fi e o prefixo do tópico.
Variáveis de ambiente: veja `.env.example`.

## Decisões e mudanças de regra acordadas com o cliente
(Preencher aqui toda mudança em relação ao guia, como o professor pediu.)
- [data] [decisão] [quem aprovou]

## Pendências de confirmação
Data (15 ou 16/12), tipos de armazenagem assumidos, contêineres dentro ou fora do pátio, padrão de endereço. Detalhes em `docs/00-analise-e-plano.md`.
