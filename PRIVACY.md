# Política de Privacidade — É Golpe?

Última atualização: dezembro de 2026.

O **É Golpe?** é um projeto pessoal, acadêmico e educacional criado para ajudar pessoas — especialmente idosos e pessoas com pouca familiaridade digital — a identificar sinais de possíveis golpes em mensagens, links, áudios, imagens, Pix Copia e Cola e boletos.

## 1. Quais dados tratamos
- Apenas o conteúdo que você envia voluntariamente para verificação (texto, link, imagem/print ou áudio) e o identificador técnico da conversa necessário para devolver a resposta pelo WhatsApp.
- **Nós nunca pedimos** senhas, CPF, número de cartão, CVV, códigos SMS ou transferências financeiras.

## 2. Proteção automática antes da análise
- Antes de encaminhar qualquer texto para a camada opcional de Inteligência Artificial (Google Gemini API), o sistema procura e **mascara automaticamente** padrões de CPF, número de cartão, senha declarada e código de verificação.
- Essa proteção vale **só para texto**. Fotos, prints e áudios vão para a IA como foram enviados. Cubra nomes, documentos e números antes de mandar uma imagem.

## 3. Armazenamento e retenção
- O servidor **não mantém banco de dados** de mensagens, fotos ou áudios.
- O conteúdo é processado apenas em memória durante a análise e descartado em seguida.
- Para evitar envios duplicados e abuso técnico, são mantidos temporariamente em memória apenas IDs técnicos de mensagem e contadores de frequência.
- Se você enviar **ALERTAS**, guardamos o identificador da sua conversa (que pode ser o seu número), o provedor e a data de inscrição para mandar os avisos. Envie **PARAR** para sair da lista.
- E-mails encaminhados para o bot chegam a uma conta Gmail do projeto. Depois da resposta, vão para a lixeira, que o Gmail apaga em até 30 dias. O bot **não lê a sua caixa de entrada**, só o que você encaminha.

## 4. Serviços de terceiros
- Quando você utiliza o bot pelo WhatsApp, a entrega das mensagens passa pela plataforma do provedor configurado (Meta WhatsApp Cloud API, Evolution API ou Twilio), sujeita às respectivas políticas de privacidade.
- Quando a análise híbrida por IA está ativada (`GEMINI_API_KEY`), o texto já mascarado, as imagens e os áudios são processados pela API do Google Gemini para gerar a explicação acessível.
- No **plano gratuito do Gemini**, o Google pode usar o conteúdo enviado e as respostas para melhorar seus produtos, e revisores humanos podem ler esse conteúdo. Por isso, **não envie documentos nem informações pessoais**. Veja os [termos da API do Gemini](https://ai.google.dev/gemini-api/terms).

## 5. Limitação de responsabilidade
- O **É Golpe?** é uma ferramenta de apoio e educação digital e **não substitui** a confirmação nos canais oficiais da instituição nem a orientação de autoridades policiais.
- Em caso de golpe confirmado ou prejuízo financeiro, acione imediatamente o banco (incluindo o **MED do Pix**), registre um Boletim de Ocorrência e ligue **190** (emergência) ou **181** (denúncia anônima).
