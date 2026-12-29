# É Golpe? por e-mail

A pessoa toca em **Encaminhar** no e-mail suspeito, manda para o endereço do bot e recebe a resposta em alguns minutos. O bot não lê a caixa de entrada de ninguém, só o que for encaminhado.

Este script do Google roda na conta Gmail do bot. É gratuito e não precisa de domínio. O plano gratuito do Render bloqueia o envio de e-mail por SMTP, por isso a resposta sai pelo Gmail.

## Como ligar

1. Crie uma conta Gmail **só para o bot**. Não use a sua conta pessoal: o script move para a lixeira os e-mails que responde.
2. No Render, abra **Environment**, preencha `EMAIL_BOT_ADDRESS` com o endereço dessa conta e publique de novo.
3. Entre na conta do bot, abra [script.google.com](https://script.google.com/) e crie um projeto.
4. Apague o conteúdo de `Code.gs` e cole o arquivo [`Code.gs`](./Code.gs) desta pasta. Em **Configurações do projeto**, marque a opção de mostrar o `appsscript.json` no editor e troque o conteúdo dele por [`appsscript.json`](./appsscript.json).
5. Em **Configurações do projeto > Propriedades do script**, adicione:

| Propriedade | Valor |
| --- | --- |
| `BOT_URL` | Endereço do bot, como `https://bot-golpe-e6dt.onrender.com` |
| `EMAIL_WEBHOOK_SECRET` | Opcional. Sem ele, o Google confirma ao servidor qual conta está chamando |
| `REMETENTES_PERMITIDOS` | Opcional. E-mails da família, separados por vírgula. Vazio aceita qualquer pessoa |

6. No editor, escolha a função `instalar`, clique em **Executar** e autorize o acesso ao Gmail da conta do bot.
7. Encaminhe um e-mail para o bot a partir de outra conta e espere até 5 minutos.

## Limites

- O script confere a caixa a cada 5 minutos. O Google limita o tempo de execução e o número de respostas por dia.
- Só responde quando o Gmail confirma o remetente (`dmarc=pass`), para não mandar mensagens a quem teve o endereço falsificado.
- Não abre anexos, exceto uma foto ou print de até 5 MB.
