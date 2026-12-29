# 🚨 É Golpe? — Bot do WhatsApp Antifraude

[![CI](https://github.com/JoelBorges06/bot-golpe/actions/workflows/ci.yml/badge.svg)](https://github.com/JoelBorges06/bot-golpe/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-0b6e4f.svg)

Um bot em **Node.js + TypeScript** criado para ajudar principalmente **idosos e pessoas com pouca familiaridade digital** a identificar possíveis golpes enviados por mensagem, link, **print/imagem**, **áudio**, **Pix Copia e Cola** ou **boleto**.

> Projeto pessoal, acadêmico e de portfólio — funciona em modo **100% local/gratuito** e também pronto para **Meta WhatsApp Cloud API**, **Google Gemini API** e deploy no **Render**.

## Arquitetura

```mermaid
flowchart LR
    U["Usuário (WhatsApp / PWA / Simulador)"] --> W["Webhooks & API\n(Meta / Evolution / Twilio / /api/analyze)"]
    W --> H["Message Handler\n(ALERTAS, PARAR, DICA, FAMILIAR)"]
    H --> E{"Emergência?\n(já paguei / passei senha)"}
    E -- Sim --> ER["Passo a passo de contenção\n(MED Pix, B.O., 190/181)"]
    E -- Não --> P["Privacidade\n(Mascara CPF, cartão, senha, SMS)"]
    P --> L["Motor Local\n(Heurísticas + Links + Pix/Boleto)"]
    P --> AI["Gemini API (opcional)\n(Texto, Imagem e Áudio)"]
    L --> F["Fusão com Piso de Segurança"]
    AI --> F
    F --> R["Resposta simples + Canal Oficial\n+ Resumo p/ Familiar + Voz (pt-BR)"]
```

## Principais recursos

- **Análise híbrida (Regras locais + Gemini AI)**
  - Funciona **sem chave de IA**, usando regras em português do Brasil, inspeção de links suspeitos e análise determinística de Pix/boleto.
  - Com `GEMINI_API_KEY`, também lê **fotos/prints** (WhatsApp, SMS, e-mails, boletos falsos), **transcreve e analisa áudios** e detecta golpes sutis.
  - **Falha da IA**: tenta até 3 vezes dentro de `GEMINI_TIMEOUT_MS`. Se não conseguir, avisa que a análise ficou incompleta e orienta a falar com um familiar antes de pagar.
  - **Piso de segurança**: mesmo com IA ativa, golpes claros detectados localmente não são rebaixados para risco baixo.
- **Fluxo de emergência ("Já caí no golpe")**
  - Detecta relatos de Pix/pagamento já feito, senha/código informado, app remoto instalado, link clicado, cartão levado, celular roubado, WhatsApp invadido, empréstimo não autorizado ou chantagem, e responde com passos calmos de contenção (MED do Pix, bloqueio do cartão, troca de senha, B.O. online, 190).
  - Também entende o pedido de socorro por **áudio** (com IA ligada) e tem botões prontos na página: "Já paguei, cliquei ou passei dados".
- **Inspeção de Pix Copia e Cola e boleto**
  - Valida CRC16 do BR Code Pix, extrai recebedor, cidade, valor e tipo de chave, e avisa quando o nome do recebedor não bate com o órgão citado (ex.: "Receita Federal").
  - Verifica linha digitável de boleto (dígitos verificadores, código de banco e guias de imposto iniciadas por `8`).
  - Com a IA ligada, confere também o Pix e o boleto que aparecem dentro de uma foto.
- **Acessibilidade e proteção de privacidade**
  - Botão **🔊 Ouvir** (`SpeechSynthesis` nativo em `pt-BR`, gratuito) no simulador para quem prefere ouvir a resposta.
  - Botão **Enviar para um familiar** e resumo pronto (`familyShareMessage`).
  - Mascaramento automático de CPF, cartão (Luhn), senha declarada e código SMS antes de chamar a IA.
  - **Nunca solicita** senhas, CPF, códigos SMS ou dados bancários.
  - Política de privacidade pronta em [`PRIVACY.md`](./PRIVACY.md) e `/privacy.html`.
- **Alertas educativos com opt-in e painel `/admin.html`**
  - Comandos no WhatsApp: `ALERTAS` (ativa), `PARAR` (cancela), `DICA` (dica do dia) e `FAMILIAR` (cartão para a família salvar o contato).
  - O contador `sent` indica solicitações aceitas pelo provedor, sem confirmar entrega no aparelho. Credenciais ausentes contam como falha.
  - Painel web em `/admin` ou `/admin.html` para visualizar status, escolher alertas prontos ou escrever alertas personalizados com pré-visualização estilo WhatsApp e disparar via `POST /api/alerts/broadcast` (protegido por `ADMIN_API_TOKEN`).
  - Se o arquivo estiver ilegível, o bot suspende inscrições e disparos. Restaure o JSON e reinicie o servidor. Se uma gravação falhar, o cancelamento continua ativo em memória. Reenvie PARAR após corrigir a gravação.
  - Persistência opcional dos inscritos em arquivo JSON via `ALERT_SUBSCRIBERS_FILE` (guarda identificador técnico, provedor e data de inscrição — nunca mensagens ou fotos).
- **PWA instalável + Compartilhamento rápido no celular (Android)**
  - Instalável na tela inicial (`manifest.webmanifest` + `sw.js`).
  - Suporta **Web Share Target**: permite usar o botão *Compartilhar* de SMS, navegador, galeria ou outros apps para enviar texto, link, **print** ou áudio direto ao **É Golpe?** — sem violar privacidade nem ler o celular escondido.
- **Canal de e-mail**: a pessoa encaminha o e-mail suspeito para o endereço do bot e recebe a resposta. O bot confere o remetente, os links escondidos e os tipos de anexo. Veja [como ligar](./integrations/email/README.md).
- **3 provedores de WhatsApp prontos**
  - **Meta WhatsApp Cloud API** *(recomendado)*: `GET` e `POST /webhook/meta`
  - **Evolution API v2**: `POST /webhook/evolution`
  - **Twilio WhatsApp**: `POST /webhook/twilio`

## O que o bot não garante

- **Sem a IA**, as regras locais reconhecem golpes conhecidos, mas deixam passar muitos golpes com texto novo. Nas últimas rodadas de mensagens inéditas de 29/12/2026, escritas para o projeto, reconheceram de 3 a 6 golpes em cada 15.
- Por isso, quando não acha sinais, o bot **nunca diz que a mensagem é segura**: ele avisa que fez só a verificação básica e sugere como confirmar.
- As mensagens de teste ficam em [`tests/cases`](./tests/cases) e [`tests/corpus`](./tests/corpus). As que ainda passam ficam na lista `naoDetectadas`, e os alarmes falsos conhecidos, em `alarmesFalsosConhecidos`.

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
5. Acesse no navegador:
   - Simulador: `http://localhost:3000/`
   - Painel de Alertas: `http://localhost:3000/admin.html`
   - Política de Privacidade: `http://localhost:3000/privacy.html`
   - Status da API: `http://localhost:3000/health`

## Deploy gratuito recomendado (Render + Meta Cloud API)

1. **Chave gratuita da IA:** gere `GEMINI_API_KEY` em [aistudio.google.com](https://aistudio.google.com/).
2. **Deploy no Render** (plano Free, já configurado em [`render.yaml`](./render.yaml)):
   - Conecte `JoelBorges06/bot-golpe` no [render.com](https://render.com/) como **Blueprint** ou **Web Service**.
   - Preencha `GEMINI_API_KEY` e copie a URL pública HTTPS (ex.: `https://bot-golpe-e6dt.onrender.com`).
   - `META_VERIFY_TOKEN` e `ADMIN_API_TOKEN` são gerados automaticamente.
3. **Meta WhatsApp Cloud API (número de teste gratuito):**
   - No [Meta for Developers](https://developers.facebook.com/), crie um app **Business** e adicione o produto **WhatsApp**.
   - Em *Configuração → Webhook*:
     - URL: `https://bot-golpe-e6dt.onrender.com/webhook/meta`
     - Verify Token: mesmo valor de `META_VERIFY_TOKEN` no Render.
     - Assine o campo `messages`.
   - URL de Política de Privacidade: `https://bot-golpe-e6dt.onrender.com/privacy.html`.
   - Preencha `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID` e `META_APP_SECRET` no Render.
   - Adicione até 5 números de celular de teste para demonstrar funcionando direto no WhatsApp.

## Docker (alternativa)

```bash
docker build -t bot-golpe .
docker run -p 3000:3000 --env-file .env bot-golpe
```

## Scripts disponíveis

### Como adicionar uma regra de detecção

1. Crie um módulo em `src/core/rules/` seguindo o tipo `HeuristicRule`. Use um código único e estável.
2. Importe a regra em `src/core/rules/index.ts` e inclua-a em `HEURISTIC_RULES`. Preserve a ordem relativa das regras existentes.
3. Em `tests/ruleExamples.test.ts`, acrescente o código, uma mensagem que deve acionar a regra e uma frase legítima parecida que ela deve ignorar.
4. Rode `npm test` e `npm run build`. Para examinar as métricas dos trechos públicos separadamente, rode `npm run test:corpus`.

### Avaliação da detecção local

Execute `npm run test:corpus` para analisar os 207 trechos públicos em português, sem IA nem acesso aos links. Cada registro em `tests/corpus/` contém o texto e a URL da fonte. A base reúne 97 trechos suspeitos e 110 legítimos, com rótulos manuais. Há recortes, dados ocultos, relatos indiretos e variações de campanhas semelhantes. Os relatos não comprovam fraude.

#### Mensagens fictícias para idosos

`tests/cases/` reúne mensagens escritas para o projeto e três amostras fictícias geradas por IA. Cada amostra foi medida só com as regras locais antes de qualquer ajuste feito a partir dela.

| Primeira medição | Amostra 1 (regras antigas) | Amostra 2 | Amostra 3 |
| --- | ---: | ---: | ---: |
| Golpes com alerta | 20/40 | 18/30 | 20/30 |
| Mensagens legítimas sem alerta | 40/40 | 30/30 | 30/30 |
| Pedidos de socorro reconhecidos | 3/20 | 10/20 | 15/20 |
| Relatos comuns sem falso socorro | 20/20 | 17/20 | 19/20 |

As regras sozinhas ainda deixam passar cerca de um terço dos golpes inéditos, por isso a IA é recomendada. Os casos não detectados ficam listados em `tests/cases/geradas.json`. São textos fictícios e não medem o desempenho com mensagens reais.

#### Quarta rodada

A [amostra registrada antes dos ajustes](https://github.com/JoelBorges06/bot-golpe/commit/7dfad8b) contém 16 trechos suspeitos e 16 legítimos. O primeiro teste usou o motor de `2a276d3`, com risco médio ou alto contando como alerta. A verificação de duplicatas comparou texto normalizado e domínio com caminho da página. Há variações de campanhas semelhantes em fontes diferentes.

| Métrica nos 32 trechos | Primeira medição | Repetição após ajustes |
| --- | ---: | ---: |
| Suspeitas detectadas | 2/16 | 16/16 |
| Legítimas com alerta indevido | 0/16 | 0/16 |
| Precisão dos alertas | 100% (2/2) | 100% (16/16) |
| Sensibilidade | 12,5% | 100% |
| Acurácia | 56,25% | 100% |

A versão inicial só sinalizou as cobranças de entrega nos índices 13 e 14. As demais suspeitas incluem chantagem, transferências em Bitcoin, bloqueio de páginas e confirmação de dados. O grupo inclui trechos de traduções publicadas por sites de segurança, além de relatos de consumidores. A repetição mede regressão nos mesmos exemplos, não o desempenho em novas campanhas. As 14 variações construídas em `tests/round4.test.ts` são avaliadas separadamente.

#### Terceira rodada

O commit [881af52](https://github.com/JoelBorges06/bot-golpe/commit/881af52) acrescentou somente `rodada3.json`. Antes dos ajustes, o detector local de [152fe0b](https://github.com/JoelBorges06/bot-golpe/commit/152fe0b) analisou 46 trechos novos, sem repetição de texto normalizado ou página de origem da base anterior. Os casos incluem vendas em marketplaces, exigências para contratação, seguro de empréstimo, saque e ameaças de protesto. Os exemplos legítimos incluem respostas de empresas e orientações públicas contra golpes.

| Métrica nos 46 trechos | Primeira medição | Repetição após ajustes |
| --- | ---: | ---: |
| Suspeitas com alerta médio ou alto | 4/22 | 22/22 |
| Legítimas com alerta indevido | 2/24 | 0/24 |
| Precisão dos alertas | 66,7% | 100% |
| Sensibilidade | 18,2% | 100% |
| Acurácia | 56,5% | 100% |

Na primeira medição, apenas as suspeitas de índices 1, 4, 16 e 21 receberam alerta. As legítimas de índices 2 e 13 receberam alertas indevidos. Os índices começam em zero. A precisão divide os alertas corretos pelo total de alertas. A sensibilidade divide as suspeitas detectadas pelo total de suspeitas.

A amostra foi selecionada por tema e inclui relatos indiretos de situações suspeitas. Uma cobrança ou exigência de curso, por exemplo, pede verificação e não comprova fraude. Somente a primeira medição usou regras anteriores à análise destes casos. Os 19 testes adicionais de `tests/round3.test.ts` são exemplos construídos e não entram nas métricas.

#### Segunda rodada

O commit [3eb20b0](https://github.com/JoelBorges06/bot-golpe/commit/3eb20b0) adicionou apenas `rodada2.json`, com 29 trechos de páginas diferentes das usadas nos primeiros 100 casos. A primeira medição usou as regras de [0bec173](https://github.com/JoelBorges06/bot-golpe/commit/0bec173). Risco médio ou alto conta como alerta.

| Métrica nos 29 trechos | Primeira medição | Repetição após ajustes |
| --- | ---: | ---: |
| Suspeitas detectadas | 2/13 | 13/13 |
| Legítimas com alerta indevido | 3/16 | 0/16 |
| Precisão dos alertas | 40,0% | 100% |
| Sensibilidade | 15,4% | 100% |
| Acurácia | 51,7% | 100% |

Na primeira medição, as suspeitas de índices 0 a 7 e 9 a 11 passaram sem alerta. As legítimas de índices 0, 6 e 8 geraram alertas. Os índices começam em zero. A amostra prioriza ofertas de renda diária, entregas e orientações de segurança. A distribuição difere da de um fluxo de WhatsApp.

A segunda coluna de resultados testa as correções nos próprios exemplos usados para desenvolvê-las. Os sete arquivos agora servem para regressão. Uma nova estimativa de precisão requer mensagens inéditas. Os exemplos construídos em `tests/round2.test.ts` e `tests/routineSteps.test.ts` ficam fora da contagem.

### Comandos do projeto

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
├── server.ts               # Express, webhooks, rate limit, API e estáticos
├── bot/
│   ├── messageHandler.ts   # Saudações, emergência, alertas, texto, imagem e áudio
│   └── subscriptionStore.ts# Registro de opt-in (memória ou JSON configurável)
├── core/
│   ├── aiRetry.ts          # Novas tentativas quando a IA falha
│   ├── alerts.ts           # Catálogo de alertas educativos e rede familiar
│   ├── analyzer.ts         # Orquestrador híbrido com piso de segurança
│   ├── emergency.ts        # Fluxo guiado para quem já clicou, pagou ou passou senha
│   ├── formatter.ts        # Formatação acessível + resumo p/ familiar
│   ├── geminiAnalyzer.ts   # Google Gemini API (texto, imagem e áudio)
│   ├── heuristics.ts       # Normalização e aplicação das regras
│   ├── rules/              # Catálogo e módulos de detecção por tipo de golpe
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
public/
├── index.html / app.js     # Simulador web + PWA Share Target + voz (pt-BR)
├── admin.html / admin.js   # Painel protegido para envio de alertas
├── privacy.html            # Política de Privacidade (LGPD)
├── manifest.webmanifest    # Manifesto PWA com Web Share Target
└── sw.js / icon.svg        # Service worker mínimo e ícone
tests/                      # Testes unitários e de integração (Vitest + Supertest)
```
