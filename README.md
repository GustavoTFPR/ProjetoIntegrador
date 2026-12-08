# ProjetoIntegrador · Kemia: endereçamento guiado por luz

Sistema para o almoxarifado da Kemia Tratamento de Efluentes: endereçamento lógico com curva ABC, app que guia guarda e retirada lendo etiquetas pela câmera e maquete com LED RGB (pick-to-light e put-to-light).

Equipe: Daniel, João, Luis Felipe, Gustavo e Pedro Pais · SENAI, Técnico em Desenvolvimento de Sistemas, turma da noite · Apresentação: 16/12/2026.

**Dados:** base fictícia (Anexo A da EP-190, demanda nº 12899 do SAGA SENAI). As empresas são reais; os números não. Digam isso na apresentação.

## Estado atual (07/12)
| Parte | Estado |
|---|---|
| Curva ABC e endereçamento (`src/lib`) | feito, com testes |
| App Expo (`mobile/`): cadastro, entrada, saída, devolução, itens, análise e suporte | feito; usa **dados de demonstração em memória**, que se perdem ao fechar o app |
| Web e API Next.js (`web/`) | feitas, testadas com banco em memória |
| Integração app → API → banco | **pendente**: o app só chama a API para a luz |
| Banco (`supabase/`) e publicação na Vercel | scripts prontos; execução e publicação a confirmar |
| Firmware ESP32 e maquete | firmware escrito; teste a confirmar |
| Documentação do PI | Canvas e estudo de anterioridade em `docs/`; resumo, banner e pitch ainda não estão no repositório |

## Como rodar
Os comandos partem da raiz do repositório.

**Testes** (Node 22.6 ou mais novo):
```bash
npm test
```

**App no celular** (Expo SDK 54; o Expo Go precisa suportar o mesmo SDK do projeto):
```bash
cd mobile
npm install
npx expo start
```
Leia o QR code com o Expo Go, com celular e computador na mesma rede. Para a luz sair pela API, copie `mobile/.env.example` para `mobile/.env` e ajuste `EXPO_PUBLIC_API_URL`. Sem essa variável, o app roda em modo demonstração.

**Web e API:**
```bash
cd web
npm install
cp .env.example .env.local   # preencha as chaves do Supabase
npm run dev                  # http://localhost:3000
```

**Banco:** no SQL Editor do Supabase, rode nesta ordem `supabase/schema.sql`, `seed.sql` e `migracao-web.sql`.

**Firmware:** abra `firmware/kemia_led/kemia_led.ino` na Arduino IDE ou no Wokwi (bibliotecas PubSubClient, ArduinoJson e Adafruit NeoPixel) e preencha o Wi-Fi. Não envie a senha para o GitHub.

**Regras de negócio:** depois de mudar `mobile/src/almox.ts` ou `src/lib`, rode `npm run sync:web`.

Publicação na Vercel e rotas da API: veja [`web/README.md`](web/README.md).

## Estrutura
- `docs/00-analise-e-plano.md`: análise, pontos a confirmar, cronograma, testes por regra de negócio
- `docs/pacote-entrega-04-12.md`: roteiro e perguntas para a reunião com o PCP
- `data/anexoA.json`: os 20 itens do Anexo A (com tipo de armazenagem assumido)
- `mobile/`: app Expo (câmera lê QR e código de barras; entrada manual como plano B). Regras em `mobile/src/almox.ts`, testes em `almox.test.ts`
- `web/`: web e API Next.js (App Router) para a Vercel. Veja `web/README.md`
- `api-exemplo/`: rota de luz original (já incorporada em `web/src/app/api/luz`)
- `src/lib/`: curva ABC e endereçamento (TypeScript)
- `supabase/`: esquema, dados de demonstração e migração da web (tabelas extras e RLS)
- `firmware/kemia_led/`: ESP32 + fita WS2812B + MQTT
- `prototipo/`: arquivos `.dc.html` das telas (abrem no canvas de design onde foram criados)
- `prototipo/telas/`: telas desenhadas pelo grupo (carregamento, login, menu, cadastro, entrada com leitura de código)
- `prototipo/web/index.html`: protótipo web clicável que integra essas telas (login, cadastro com ABC, entrada por câmera, itens, análise). Abra com a extensão Live Server do VS Code
- `docs/Project_Canvas_Kemia.pdf` e `docs/Estudo_de_Anterioridade.md`: Canvas do projeto e estudo de anterioridade feitos pelo grupo

## Arquitetura (do guia)
App Expo (câmera) e web Next.js (cadastros e painel) → API (rotas do Next.js, onde ficam as regras) → Supabase (Postgres) e broker MQTT → ESP32 com LEDs. Tópico MQTT: `noite/kemia/endereco/{codigo}/cmd`.
Proposta nossa: o payload leva também o `canal` do LED: `{"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}`.

## Decisões e mudanças de regra acordadas com o cliente
(Preencher aqui toda mudança em relação ao guia, como o professor pediu.)
- [data] [decisão] [quem aprovou]

## Pendências de confirmação
Data (15 ou 16/12), tipos de armazenagem assumidos, contêineres dentro ou fora do pátio, padrão de endereço. Detalhes em `docs/00-analise-e-plano.md`.