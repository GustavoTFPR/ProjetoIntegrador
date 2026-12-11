# Kemia · web e API (Next.js)

Web (cadastros, guarda, separação, devolução, painel) e API (onde ficam as regras RN01 a RN12) do Projeto Integrador.
Next.js (App Router) na Vercel, Supabase (Postgres) e MQTT para o ESP32.

## Rodar local
```bash
cd web
npm install
cp .env.example .env.local     # preencha as chaves do Supabase
npm run dev                    # http://localhost:3000
```
Confira `http://localhost:3000/api/saude`: deve responder `{"ok":true,"banco":true,...}`.

## Banco (Supabase), na ordem, no SQL Editor
1. `supabase/schema.sql`
2. `supabase/seed.sql`
3. `supabase/migracao-web.sql` (tabelas extras, segurança RLS, saldo inicial e 2 requisições de demonstração)

Chaves: Supabase > Project Settings > API. `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
A service role fica só no servidor (Vercel). Com RLS ligado e sem políticas, a chave anon não acessa nada.

## Publicar na Vercel
1. vercel.com > Add New > Project > importe o repositório.
2. **Root Directory: `web`**. Framework: Next.js (detectado sozinho).
3. Environment Variables: as do `.env.example`.
4. Deploy. Depois abra `https://SEU-PROJETO.vercel.app/api/saude`.

No app mobile, aponte `EXPO_PUBLIC_API_URL=https://SEU-PROJETO.vercel.app` (em `mobile/.env`) para a luz sair pela API.

## MQTT na Vercel
Função serverless não mantém conexão aberta: cada operação conecta, publica e desconecta. Se `mqtt://` (TCP) for bloqueado,
use WebSocket: `MQTT_URL=wss://broker.emqx.io:8084/mqtt`. O broker tem que ser o mesmo do firmware (`broker.emqx.io` desde 10/12). A falha do MQTT nunca desfaz a operação no banco (a resposta traz `luzEnviada` e `erroLuz`).
Tópico: `noite/kemia/endereco/{codigo}/cmd`, payload `{"cor","modo","timeout_s","canal"}`.

## Rotas da API
| Rota | O que faz | Regras |
|---|---|---|
| `GET /api/saude` | API, banco e variáveis | |
| `GET/POST /api/itens` | lista com curva ABC e saldo; cadastra item e recalcula a curva | RN02, RN03, RN04, RN05 |
| `GET /api/enderecos` | endereços e item guardado em cada um | RN01, RN07 |
| `POST /api/guarda/plano` | sugere endereço(s) e acende o LED azul | RN02, RN03, RN07, RN08 |
| `POST /api/guarda` | confirma a guarda com dupla leitura | RN06, RN02, RN07, RN08, RN12 |
| `GET/POST /api/requisicoes` | lista e cria requisições | RN09 |
| `GET /api/requisicoes/{id}` | requisição + próximo passo (FIFO) | RN07 |
| `POST /api/requisicoes/{id}/separar` | `acao`: iniciar, confirmar, nao_localizado, expirar | RN06, RN07, RN09, RN12 |
| `POST /api/devolucao` | `acao`: plano, guardar, pendente | RN10, RN06 |
| `POST /api/luz` | publica comando de luz (usado pelo app) | |
| `GET /api/indicadores` | números do painel | |

Erro de regra volta como **422** `{"erro","rn"}`; entrada inválida **400**; falha interna **500**. Dá para testar no Postman com esses status.
O cabeçalho opcional `x-usuario` (a matrícula, digitada no topo da web) vira o `usuario` do movimento.

## Como as regras chegam à API
`src/lib/almox.ts`, `abc.ts` e `endereco.ts` são cópias das regras do app (fonte única: `mobile/src/almox.ts` e `src/lib`),
porque na Vercel só a pasta `web/` é publicada. Depois de mudar uma regra:
```bash
npm run sync:web     # na raiz: copia para web/src/lib
npm run check:web    # confere se está em dia
```
A API é sem estado: cada requisição carrega o estado do Postgres, aplica a regra e grava só o que mudou (`src/lib/repo.ts`).

## Testes
Na raiz: `npm test`. `web/test/repo.test.ts` roda as regras sobre um banco em memória, regravando e relendo entre os passos
(como acontece na Vercel): FIFO, dupla leitura, não localizado, devolução, cadastro, expiração.

## Ainda não tem
- Login com senha (hoje só a matrícula, sem validação). O usuário real viria do Supabase Auth.
- Fotos (Supabase Storage) e a tabela `tarefa_luz` (a luz sai direto, sem fila).
