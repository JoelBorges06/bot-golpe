const statSubscribers = document.getElementById('statSubscribers');
const statPersistence = document.getElementById('statPersistence');
const statEngine = document.getElementById('statEngine');
const adminTokenInput = document.getElementById('adminToken');
const alertSelect = document.getElementById('alertSelect');
const tabCatalog = document.getElementById('tabCatalog');
const tabCustom = document.getElementById('tabCustom');
const catalogFields = document.getElementById('catalogFields');
const customFields = document.getElementById('customFields');
const customTitle = document.getElementById('customTitle');
const customWarning = document.getElementById('customWarning');
const customProtection = document.getElementById('customProtection');
const previewBubble = document.getElementById('previewBubble');
const broadcastForm = document.getElementById('broadcastForm');
const sendBroadcastBtn = document.getElementById('sendBroadcastBtn');
const resultBox = document.getElementById('resultBox');

let catalog = [];
let mode = 'catalog';

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderPreview(text) {
  previewBubble.innerHTML = escapeHtml(text)
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_]+)_/g, '<em>$1</em>');
}

function updatePreview() {
  if (mode === 'catalog') {
    const selected = catalog.find((item) => item.id === alertSelect.value);
    renderPreview(selected ? selected.formattedMessage : 'Selecione um alerta do catálogo.');
  } else {
    const title = customTitle.value.trim() || 'Título do alerta';
    const warning = customWarning.value.trim() || 'Explicação simples sobre o golpe.';
    const protection = customProtection.value.trim() || 'Oriente sempre a conferir no canal oficial.';
    renderPreview(
      [
        '🛡️ *ALERTA É GOLPE? — Dica de Proteção*',
        '',
        `*${title}*`,
        warning,
        '',
        `✅ *Como se proteger:* ${protection}`,
        '',
        '📲 Compartilhe com um amigo ou familiar se achar útil!',
        '_(Para parar de receber alertas, responda PARAR.)_',
      ].join('\n')
    );
  }
}

function showResult(text, ok) {
  resultBox.textContent = text;
  resultBox.className = `result-box ${ok ? 'result-ok' : 'result-err'}`;
}

tabCatalog.addEventListener('click', () => {
  mode = 'catalog';
  tabCatalog.classList.add('active');
  tabCustom.classList.remove('active');
  catalogFields.classList.remove('hidden');
  customFields.classList.add('hidden');
  updatePreview();
});

tabCustom.addEventListener('click', () => {
  mode = 'custom';
  tabCustom.classList.add('active');
  tabCatalog.classList.remove('active');
  customFields.classList.remove('hidden');
  catalogFields.classList.add('hidden');
  updatePreview();
});

alertSelect.addEventListener('change', updatePreview);
customTitle.addEventListener('input', updatePreview);
customWarning.addEventListener('input', updatePreview);
customProtection.addEventListener('input', updatePreview);

broadcastForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const token = adminTokenInput.value.trim();
  if (!token) {
    showResult('Cole o ADMIN_API_TOKEN antes de enviar.', false);
    return;
  }

  if (mode === 'catalog' && !catalog.some((item) => item.id === alertSelect.value)) {
    showResult('Escolha um alerta disponível no catálogo.', false);
    return;
  }

  const payload =
    mode === 'catalog'
      ? { alertId: alertSelect.value }
      : {
          title: customTitle.value.trim(),
          warning: customWarning.value.trim(),
          howToProtect: customProtection.value.trim(),
        };

  if (mode === 'custom' && (!payload.title || !payload.warning || !payload.howToProtect)) {
    showResult('Preencha título, explicação e como se proteger.', false);
    return;
  }

  sendBroadcastBtn.disabled = true;
  sendBroadcastBtn.textContent = 'Enviando...';

  try {
    const res = await fetch('/api/alerts/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showResult(data.error || 'Não foi possível enviar o alerta.', false);
      return;
    }
    showResult(
      `Inscritos: ${data.totalSubscribers} | Aceitos pelo provedor: ${data.sent} | Falhas: ${data.failed} | Cancelados: ${data.skipped ?? 0}.`,
      data.sent > 0 && data.failed === 0
    );
    await loadHealth();
  } catch {
    showResult('Erro de conexão com o servidor.', false);
  } finally {
    sendBroadcastBtn.disabled = false;
    sendBroadcastBtn.textContent = '📤 Enviar alerta para inscritos';
  }
});

async function loadHealth() {
  try {
    const res = await fetch('/health');
    const data = await res.json();
    if (data.alertStoreAvailable === false) {
      statSubscribers.textContent = '—';
      statPersistence.textContent = 'Erro de leitura';
      return;
    }
    statSubscribers.textContent = String(data.alertSubscribers ?? 0);
    statPersistence.textContent = data.alertPersistence === 'file' ? 'Arquivo JSON' : 'Memória';
    statEngine.textContent = `${data.aiEnabled ? 'Híbrido' : 'Local'} / ${String(data.activeProvider || 'meta').toUpperCase()}`;
  } catch {
    statSubscribers.textContent = 'Offline';
  }
}

async function loadCatalog() {
  try {
    const res = await fetch('/api/alerts/catalog');
    const data = await res.json();
    catalog = Array.isArray(data.alerts) ? data.alerts : [];
    alertSelect.innerHTML = '';
    for (const item of catalog) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.title;
      alertSelect.appendChild(opt);
    }
    updatePreview();
  } catch {
    renderPreview('Não foi possível carregar o catálogo.');
  }
}

void loadHealth();
void loadCatalog();
