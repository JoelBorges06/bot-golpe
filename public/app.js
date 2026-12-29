const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const mediaInput = document.getElementById('mediaInput');
const mediaPreviewBar = document.getElementById('mediaPreviewBar');
const imagePreviewThumb = document.getElementById('imagePreviewThumb');
const audioPreviewIcon = document.getElementById('audioPreviewIcon');
const mediaPreviewName = document.getElementById('mediaPreviewName');
const removeMediaBtn = document.getElementById('removeMediaBtn');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const statusText = document.getElementById('statusText');
const helpOptions = document.getElementById('helpOptions');

let selectedFile = null;
let selectedPreviewUrl = null;

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Render WhatsApp-style *bold* and _italic_ safely
function formatWhatsAppText(raw) {
  return escapeHtml(raw)
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_]+)_/g, '<em>$1</em>');
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// A resposta começa pelo alerta; mostrar o fim dela esconderia o mais importante
function showStartOf(el) {
  chatMessages.scrollTop += el.getBoundingClientRect().top - chatMessages.getBoundingClientRect().top - 12;
  const top = el.getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight * 0.6) el.scrollIntoView({ block: 'start' });
}

function appendUserMessage(text, file, previewUrl) {
  const el = document.createElement('div');
  el.className = 'msg msg-user';
  if (file && file.type.startsWith('image/') && previewUrl) {
    const img = document.createElement('img');
    img.src = previewUrl;
    img.alt = 'Imagem enviada para verificação';
    img.className = 'msg-img';
    el.appendChild(img);
  } else if (file && file.type.startsWith('audio/')) {
    const audioTag = document.createElement('div');
    audioTag.textContent = `🎙️ Áudio enviado: ${file.name}`;
    el.appendChild(audioTag);
  }
  if (text) {
    const p = document.createElement('div');
    p.textContent = text;
    el.appendChild(p);
  }
  chatMessages.appendChild(el);
  scrollToBottom();
}

let activeSpeakBtn = null;

function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (activeSpeakBtn) {
    activeSpeakBtn.textContent = '🔊 Ouvir';
    activeSpeakBtn.classList.remove('speaking');
    activeSpeakBtn = null;
  }
}

function cleanTextForSpeech(raw) {
  return raw
    .replace(/\*/g, '')
    .replace(/[_`]/g, '')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f•]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toggleSpeak(rawText, button) {
  if (!('speechSynthesis' in window)) return;
  if (activeSpeakBtn === button) {
    stopSpeaking();
    return;
  }
  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(cleanTextForSpeech(rawText));
  utterance.lang = 'pt-BR';
  utterance.rate = 0.95; // Ritmo levemente mais calmo para melhor compreensão
  activeSpeakBtn = button;
  button.textContent = '⏹️ Parar áudio';
  button.classList.add('speaking');
  utterance.onend = () => {
    if (activeSpeakBtn === button) stopSpeaking();
  };
  utterance.onerror = () => {
    if (activeSpeakBtn === button) stopSpeaking();
  };
  window.speechSynthesis.speak(utterance);
}

function appendBotMessage(text, meta) {
  const el = document.createElement('div');
  el.className = 'msg msg-bot';
  if (meta && meta.riskLevel) {
    el.classList.add(`risk-${meta.riskLevel}`);
  }

  const content = document.createElement('div');
  content.innerHTML = formatWhatsAppText(text);
  el.appendChild(content);

  if (meta && meta.engine) {
    const metaRow = document.createElement('div');
    metaRow.className = 'msg-meta';
    const engineLabel =
      meta.kind === 'emergency'
        ? 'Modo: Emergência guiada'
        : meta.kind === 'tip'
          ? 'Modo: Dica de proteção'
          : meta.engine === 'hybrid'
            ? 'Verificado com IA'
            : meta.engine === 'ai_fallback'
              ? 'IA indisponível agora'
              : 'Verificação básica';
    const b1 = document.createElement('span');
    b1.className = 'badge';
    b1.textContent = engineLabel;
    metaRow.appendChild(b1);

    if (typeof meta.score === 'number' && meta.kind !== 'emergency' && meta.riskLevel !== 'unknown') {
      const b2 = document.createElement('span');
      b2.className = 'badge';
      b2.textContent = `Risco: ${meta.score}/100`;
      metaRow.appendChild(b2);
    }
    el.appendChild(metaRow);
  }

  const actionsRow = document.createElement('div');
  actionsRow.className = 'msg-actions';

  if ('speechSynthesis' in window) {
    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'speak-btn';
    speakBtn.textContent = '🔊 Ouvir';
    speakBtn.setAttribute('aria-label', 'Ouvir resposta em voz alta');
    speakBtn.addEventListener('click', () => toggleSpeak(text, speakBtn));
    actionsRow.appendChild(speakBtn);
  }

  if (meta && meta.familyShareMessage) {
    const waLink = document.createElement('a');
    waLink.className = 'share-btn';
    waLink.href = `https://wa.me/?text=${encodeURIComponent(meta.familyShareMessage)}`;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.textContent = '👨‍👩‍👧 Enviar para um familiar';
    actionsRow.appendChild(waLink);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'share-btn';
    copyBtn.textContent = '📋 Copiar resumo';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(meta.familyShareMessage);
        copyBtn.textContent = '✅ Copiado!';
        setTimeout(() => {
          copyBtn.textContent = '📋 Copiar resumo';
        }, 2000);
      } catch {
        copyBtn.textContent = 'Não foi possível copiar';
      }
    });
    actionsRow.appendChild(copyBtn);
  }

  if (actionsRow.children.length > 0) {
    el.appendChild(actionsRow);
  }

  chatMessages.appendChild(el);
  if (meta) showStartOf(el);
  else scrollToBottom();
}

// Fotos de celular costumam passar do limite do servidor; 1800 px bastam para ler o texto
async function shrinkPhoto(file) {
  if (!file.type.startsWith('image/') || file.size < 1.5 * 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

function clearSelectedMedia() {
  selectedFile = null;
  if (selectedPreviewUrl) {
    URL.revokeObjectURL(selectedPreviewUrl);
    selectedPreviewUrl = null;
  }
  mediaInput.value = '';
  mediaPreviewBar.classList.add('hidden');
  imagePreviewThumb.classList.add('hidden');
  audioPreviewIcon.classList.add('hidden');
}

mediaInput.addEventListener('change', () => {
  const file = mediaInput.files && mediaInput.files[0];
  if (!file) return;
  clearSelectedMedia();
  selectedFile = file;
  mediaPreviewName.textContent = file.name;
  if (file.type.startsWith('image/')) {
    selectedPreviewUrl = URL.createObjectURL(file);
    imagePreviewThumb.src = selectedPreviewUrl;
    imagePreviewThumb.classList.remove('hidden');
  } else {
    audioPreviewIcon.classList.remove('hidden');
  }
  mediaPreviewBar.classList.remove('hidden');
});

removeMediaBtn.addEventListener('click', clearSelectedMedia);

async function submitAnalysis(text, file) {
  if (!text && !file) return;

  const previewUrl = file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
  appendUserMessage(text, file, previewUrl);

  sendBtn.disabled = true;
  sendBtn.textContent = 'Analisando...';

  const loadingEl = document.createElement('div');
  loadingEl.className = 'msg msg-bot';
  loadingEl.textContent = '🔎 Verificando os sinais com calma...';
  chatMessages.appendChild(loadingEl);
  scrollToBottom();
  // O servidor gratuito dorme quando ninguém usa e leva até um minuto para acordar
  const slowNotice = setTimeout(() => {
    loadingEl.textContent = '🔎 Ainda estou verificando. Pode levar até um minuto. Enquanto isso, não pague e não clique.';
  }, 6000);

  try {
    let response;
    if (file) {
      const formData = new FormData();
      const upload = await shrinkPhoto(file);
      if (text) formData.append('text', text);
      if (file.type.startsWith('audio/')) {
        formData.append('audio', upload);
      } else {
        formData.append('image', upload);
      }
      response = await fetch('/api/analyze', { method: 'POST', body: formData });
    } else {
      response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
    }

    const data = await response.json();
    loadingEl.remove();

    if (!response.ok) {
      appendBotMessage(data.error || 'Não consegui analisar agora. Tente novamente.');
      return;
    }

    appendBotMessage(data.formattedMessage, {
      kind: data.kind,
      riskLevel: data.riskLevel,
      score: data.score,
      engine: data.engine,
      familyShareMessage: data.familyShareMessage,
    });
  } catch {
    loadingEl.remove();
    appendBotMessage('Não consegui verificar agora. Confira sua internet e tente de novo. Enquanto isso, não pague e não clique.');
  } finally {
    clearTimeout(slowNotice);
    sendBtn.disabled = false;
    sendBtn.textContent = 'Verificar';
  }
}

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  const file = selectedFile;
  if (!text && !file) return;

  messageInput.value = '';
  clearSelectedMedia();
  await submitAnalysis(text, file);
});

messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-text]');
  if (!btn || sendBtn.disabled) return;
  helpOptions.open = false;
  const text = btn.getAttribute('data-text');
  if (text) {
    void submitAnalysis(text, null);
  }
});

clearBtn.addEventListener('click', () => {
  stopSpeaking();
  chatMessages.innerHTML = '';
  void loadWelcome();
});

async function loadStatus() {
  try {
    const res = await fetch('/health');
    const data = await res.json();
    if (data.aiEnabled) {
      statusText.textContent = 'Verificação completa, com IA';
    } else {
      statusText.textContent = 'Verificação básica, sem IA';
    }
  } catch {
    statusText.textContent = 'Sem conexão';
  }
}

async function loadWelcome() {
  try {
    const res = await fetch('/api/welcome');
    const data = await res.json();
    appendBotMessage(data.message);
  } catch {
    appendBotMessage('Olá! Cole aqui uma mensagem, link, Pix ou envie um print/áudio suspeito para eu analisar.');
  }
}

void loadStatus();
// Lê e apaga o que o celular enviou pelo botão Compartilhar (ver sw.js)
async function takeShared() {
  const cache = await caches.open('compartilhado');
  const text = await cache.match('/compartilhado/texto');
  const saved = await cache.match('/compartilhado/arquivo');
  const result = { text: text ? await text.text() : '', file: null };
  if (saved) {
    const blob = await saved.blob();
    const name = decodeURIComponent(saved.headers.get('x-nome') || 'arquivo');
    result.file = new File([blob], name, { type: saved.headers.get('content-type') || blob.type });
  }
  await caches.delete('compartilhado');
  return result;
}

void loadWelcome().then(async () => {
  const shared = new URLSearchParams(window.location.search).get('compartilhar');
  if (!shared) return;
  window.history.replaceState({}, '', '/');
  try {
    const { text, file } = shared === '1' ? await takeShared() : { text: '', file: null };
    if (text || file) {
      await submitAnalysis(text, file);
      return;
    }
  } catch {
    // Mostra a orientação abaixo
  }
  appendBotMessage('Não consegui receber o que você compartilhou. Tente de novo ou cole a mensagem aqui.');
});

// Botão de instalação: aparece quando o celular permite instalar o aplicativo
const installBtn = document.getElementById('installBtn');
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  installBtn.classList.remove('hidden');
});
installBtn.addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  installBtn.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
