# 🚨 É Golpe? — Bot do WhatsApp Antifraude

Um bot em **Node.js + TypeScript** criado para ajudar principalmente **idosos e pessoas com pouca familiaridade digital** a identificar possíveis golpes enviados por mensagem, link, **print/imagem**, **áudio**, **Pix Copia e Cola** ou **boleto**.

> Projeto pessoal, acadêmico e de portfólio — funciona tanto em modo **100% local/gratuito** quanto integrado à **Meta WhatsApp Cloud API** e **Google Gemini API**.

## Principais recursos

- **Análise híbrida (Regras locais + Gemini AI)**
  - Funciona **sem chave de IA**, usando regras em português do Brasil, inspeção de links suspeitos e análise determinística de Pix/boleto.
  - Com `GEMINI_API_KEY`, também lê **fotos/prints** (WhatsApp, SMS, e-mails, boletos falsos), **transcreve e analisa áudios** e detecta golpes sutis.
  - **Piso de segurança**: mesmo com IA ativa, golpes claros detectados localmente (ex.: ameaça de bloqueio + link falso + pedido de Pix/senha) não são rebaixados para risco baixo.
- **Fluxo de emergência ("Já caí no golpe")**
  - Detecta quando o usuário relata que já pagou Pix, clicou no link, passou senha/código ou instalou aplicativo suspeito, e responde com passos calmos de contenção (MED do Pix, bloqueio do cartão, troca de senha, B.O. online, 190/181).
- **Inspeção de Pix Copia e Cola e boleto**
  - Valida CRC16 do BR Code Pix, extrai recebedor, cidade, valor e tipo de chave, e avisa quando o nome do recebedor não bate com a instituição citada (ex.: "Receita Federal" mas Pix indo para intermediador genérico).
  - Verifica linha digitável de boleto (quantidade de dígitos, código de banco e guias de imposto iniciadas por `8`).
- **Privacidade, proteção e acessibilidade**
  - Mascara automaticamente CPF, cartão (Luhn), senha declarada e código SMS antes de chamar a IA.
  - **Nunca solicita** senhas, CPF, códigos SMS ou dados bancários.
  - Resumo pronto **"Enviar para um familiar"** (`familyShareMessage` + botão direto para WhatsApp no simulador).
  - Rate limit em memória para evitar abuso/spam e proteger a cota gratuita da API.
- **Alertas educativos com opt-in e Rede de Apoio Familiar**
  - No WhatsApp: `ALERTAS` (ativa dicas de proteção), `PARAR` (cancela imediatamente), `DICA` (mostra a dica do dia) e `FAMILIAR` (gera cartão pronto para a família salvar o contato).
  - Envio controlado de alertas para contatos com opt-in via `POST /api/alerts/broadcast` (protegido por `ADMIN_API_TOKEN` via `Authorization: Bearer ...`).
- **PWA instalável + Compartilhamento rápido no celular (Android)**
  - Pode ser instalado na tela inicial do celular (`manifest.webmanifest` + `sw.js`).
  - Suporta **Web Share Target**: permite usar o botão *Compartilhar* de SMS, navegador ou outros apps para enviar um texto/link suspeito direto ao **É Golpe?** em 1 toque — **sem** ler o celular escondido nem violar a privacidade.
- **3 provedores de WhatsApp prontos**
  - **Meta WhatsApp Cloud API** *(recomendado)*: `GET` e `POST /webhook/meta`
  - **Evolution API v2**: `POST /webhook/evolution`
  - **Twilio WhatsApp**: `POST /webhook/twilio`
- **Simulador web local** em `http://localhost:3000/` com suporte a texto, link, Pix/boleto, upload de **imagem** e upload de **áudio**.

## Como rodar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
   *(No Windows PowerShell com política restrita, use `npm.cmd`.)*
2. Copie o arquivo de variáveis de ambiente:
   ```bash
   copy .env.example .env
   ```
3. *(Opcional e gratuito)* Pegue uma `GEMINI_API_KEY` no [Google AI Studio](https://aistudio.google.com/) e cole no `.env`.
4. Inicie o servidor:
   ```bash
   npm run dev
   ```
5. Acesse `http://localhost:3000` (simulador) e `http://localhost:3000/health` (status).

## Caminho gratuito recomendado para publicar no portfólio

1. **Suba o repositório no GitHub** (confira que `.env` está no `.gitignore`).
2. **Crie sua chave gratuita da IA** no [Google AI Studio](https://aistudio.google.com/) (`GEMINI_API_KEY`).
3. **Faça deploy no Render** (plano Free, já configurado em [render.yaml](file:///c:/Users/Joel%20Emilio/Documents/bot-golpe/render.yaml)):
   - Conecte o repositório no [Render](https://render.com/) como **Blueprint** ou **Web Service** (Build: `npm ci && npm run build`, Start: `npm start`).
   - Preencha `GEMINI_API_KEY` nas variáveis de ambiente.
   - Copie a URL pública HTTPS gerada (ex.: `https://bot-golpe.onrender.com`).
4. **Conecte no número de teste gratuito da Meta WhatsApp Cloud API**:
   - No [Meta for Developers](https://developers.facebook.com/), crie um app do tipo **Business** e adicione o produto **WhatsApp**.
   - Em *Configuração → Webhook*, use:
     - URL: `https://bot-golpe.onrender.com/webhook/meta`
     - Verify Token: mesmo valor de `META_VERIFY_TOKEN` no Render.
     - Assine o campo `messages`.
   - Preencha `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID` e `META_APP_SECRET` no Render.
   - Adicione até 5 números de celular de teste (seu, da família, de professores) para demonstrar funcionando direto no WhatsApp!

## Docker (alternativa)

```bash
docker build -t bot-golpe .
docker run -p 3000:3000 --env-file .env bot-golpe
```

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com reload automático |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Executa a versão compilada (`dist/server.js`) |
| `npm test` | Roda os testes automatizados (Vitest) |
| `npm run typecheck` | Verifica tipos TypeScript |

## Estrutura do projeto

```text
src/
├── config.ts               # Validação das variáveis de ambiente (Zod)
├── server.ts               # Express, webhooks, rate limit, API e simulador estático
├── bot/
│   └── messageHandler.ts   # Saudações, agradecimentos, emergência, texto, imagem e áudio
├── core/
│   ├── analyzer.ts         # Orquestrador híbrido com piso de segurança
│   ├── emergency.ts        # Fluxo guiado para quem já clicou, pagou ou passou senha
│   ├── formatter.ts        # Formatação acessível + resumo para compartilhar com familiar
│   ├── geminiAnalyzer.ts   # Google Gemini API (texto, imagem e áudio)
│   ├── heuristics.ts       # Regras de golpes brasileiros
│   ├── officialChannels.ts # Diretório de canais oficiais e domínios reais
│   ├── paymentAnalyzer.ts  # Parser local de Pix Copia e Cola (CRC16) e boleto
│   ├── privacy.ts          # Mascaramento automático de dados sensíveis
│   ├── types.ts            # Tipos compartilhados
│   └── urlAnalyzer.ts      # Extração e análise de links suspeitos
└── providers/
    ├── meta.ts             # Adaptador Meta Cloud API (texto, imagem e áudio)
    ├── evolution.ts        # Adaptador Evolution API v2 (texto, imagem e áudio)
    ├── twilio.ts           # Adaptador Twilio WhatsApp (texto, imagem e áudio)
    └── types.ts            # Interface comum, deduplicação e rate limiter
public/                     # Simulador web acessível
tests/                      # Testes unitários e de integração
Dockerfile                  # Build multi-stage leve (Node 22 Alpine)
render.yaml                 # Deploy gratuito pronto para o Render
```
