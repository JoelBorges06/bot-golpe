/**
 * É Golpe? por e-mail.
 *
 * Roda dentro da conta Gmail criada só para o bot. A cada 5 minutos, lê os
 * e-mails encaminhados para ela, pergunta ao servidor e responde à pessoa.
 * O passo a passo está em integrations/email/README.md.
 */
var MAX_POR_RODADA = 10;
var MAX_POR_PESSOA = 20; // a cada 6 horas
var MAX_IMAGEM = 5 * 1024 * 1024;

/** Execute uma vez, depois de preencher as propriedades do script. */
function instalar() {
  lerConfiguracao_();
  ScriptApp.getProjectTriggers().forEach(function (gatilho) {
    if (gatilho.getHandlerFunction() === 'responderEmails') ScriptApp.deleteTrigger(gatilho);
  });
  ScriptApp.newTrigger('responderEmails').timeBased().everyMinutes(5).create();
}

function responderEmails() {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;
  try {
    var config = lerConfiguracao_();
    // Um golpe encaminhado costuma cair no spam, por isso a busca inclui essa pasta.
    var conversas = GmailApp.search('is:unread newer_than:2d -in:trash -in:sent -in:drafts in:anywhere', 0, MAX_POR_RODADA);
    conversas.forEach(function (conversa) {
      var respondeu = false;
      var falhou = false;
      conversa.getMessages().forEach(function (mensagem) {
        if (!mensagem.isUnread()) return;
        try {
          if (podeResponder_(mensagem, config)) {
            responder_(mensagem, config);
            contarUso_(mensagem);
            respondeu = true;
          }
          mensagem.markRead();
        } catch (erro) {
          // Continua não lida e será tentada de novo na próxima rodada.
          falhou = true;
          console.error('Falha ao responder: ' + erro.message);
        }
      });
      // O Gmail apaga a lixeira sozinho depois de 30 dias. Avisos da própria conta ficam.
      if (respondeu && !falhou) conversa.moveToTrash();
    });
  } finally {
    trava.releaseLock();
  }
}

function lerConfiguracao_() {
  var p = PropertiesService.getScriptProperties();
  var url = (p.getProperty('BOT_URL') || '').trim().replace(/\/+$/, '');
  var segredo = (p.getProperty('EMAIL_WEBHOOK_SECRET') || '').trim();
  if (!/^https:\/\//.test(url)) {
    throw new Error('Preencha BOT_URL nas propriedades do script.');
  }
  var permitidos = (p.getProperty('REMETENTES_PERMITIDOS') || '').toLowerCase().split(/[\s,;]+/).filter(String);
  return { url: url, segredo: segredo, permitidos: permitidos };
}

function endereco_(valor) {
  var achado = String(valor || '').match(/[^\s<>"]+@[^\s<>"]+/);
  return achado ? achado[0].toLowerCase() : '';
}

/** Evita responder a robôs, a remetentes falsificados e a si mesmo. */
function podeResponder_(mensagem, config) {
  var de = endereco_(mensagem.getFrom());
  if (!de || de === Session.getEffectiveUser().getEmail().toLowerCase()) return false;
  if (/^(mailer-daemon|postmaster|no-?reply|nao-?responda|bounce)/.test(de)) return false;
  if (config.permitidos.length && config.permitidos.indexOf(de) === -1) return false;

  var responderPara = endereco_(mensagem.getReplyTo());
  if (responderPara && responderPara !== de) return false;

  var automatico = String(mensagem.getHeader('Auto-Submitted') || 'no').toLowerCase();
  if (automatico !== 'no') return false;
  if (mensagem.getHeader('List-Id') || mensagem.getHeader('List-Unsubscribe')) return false;
  if (/bulk|list|junk/i.test(mensagem.getHeader('Precedence') || '')) return false;
  if (!/\bdmarc=pass\b/i.test(mensagem.getHeader('Authentication-Results') || '')) return false;

  return usoDe_(de) < MAX_POR_PESSOA;
}

function usoDe_(de) {
  return Number(CacheService.getScriptCache().get('uso:' + de) || 0);
}

/** O cache do Apps Script guarda no máximo 6 horas. */
function contarUso_(mensagem) {
  var de = endereco_(mensagem.getFrom());
  CacheService.getScriptCache().put('uso:' + de, String(usoDe_(de) + 1), 21600);
}

function responder_(mensagem, config) {
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('limite diário de respostas atingido');

  var anexos = mensagem.getAttachments({ includeInlineImages: false });
  var imagem = anexos.filter(function (anexo) {
    return /^image\/(png|jpeg|webp)$/.test(anexo.getContentType()) && anexo.getSize() <= MAX_IMAGEM;
  })[0];
  var dados = {
    from: endereco_(mensagem.getFrom()),
    subject: mensagem.getSubject().slice(0, 1000),
    text: mensagem.getPlainBody().slice(0, 400000),
    html: mensagem.getBody().slice(0, 1500000),
    attachments: anexos
      .filter(function (anexo) { return anexo !== imagem; })
      .slice(0, 50)
      .map(function (anexo) { return anexo.getName().slice(-300); }),
  };
  if (imagem) {
    dados.image = { mimeType: imagem.getContentType(), base64: Utilities.base64Encode(imagem.getBytes()) };
  }

  var resposta = UrlFetchApp.fetch(config.url + '/webhook/email', {
    method: 'post',
    contentType: 'application/json',
    // Sem segredo, o Google assina a identidade desta conta e o servidor confere.
    headers: config.segredo
      ? { 'x-webhook-secret': config.segredo }
      : { Authorization: 'Bearer ' + ScriptApp.getIdentityToken() },
    payload: JSON.stringify(dados),
    muteHttpExceptions: true,
  });
  if (resposta.getResponseCode() !== 200) throw new Error('servidor respondeu ' + resposta.getResponseCode());

  var retorno = JSON.parse(resposta.getContentText());
  mensagem.reply(retorno.replyText, { htmlBody: retorno.replyHtml, name: 'É Golpe?' });
}
