(() => {
  'use strict';

  const card = document.querySelector('#solicitar-orcamento');
  const form = card.querySelector('form');
  const phone = form.elements.phone;
  const name = form.elements.name;
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.capture-status');
  const direct = form.querySelector('.capture-direct');
  const modal = document.createElement('dialog');

  // Sem suporte ao diálogo e ao fetch, a âncora mostra o formulário POST nativo.
  if (typeof modal.showModal !== 'function' || !window.fetch || !window.AbortController) return;
  modal.className = 'capture-modal';
  modal.setAttribute('aria-labelledby', 'capture-title');
  modal.setAttribute('aria-describedby', 'capture-intro');
  card.before(modal);
  modal.append(card);
  if (window.ALQ_CONFIG?.urlOrcamento) direct.href = window.ALQ_CONFIG.urlOrcamento;
  phone.removeAttribute('pattern');
  phone.placeholder = '(21) 9XXXX-XXXX';
  document.querySelector('#capture-hint').textContent = 'Use um celular brasileiro com DDD. O +55 é opcional.';

  let position = 'link_direto';
  let busy = false;
  let leaving = false;
  function track(event) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, posicao: position });
  }

  function openCapture(origin) {
    if (modal.open) return;
    position = origin;
    status.textContent = '';
    direct.hidden = true;
    modal.showModal();
    phone.focus();
    track('abertura_captura_orcamento');
  }

  for (const trigger of document.querySelectorAll('[data-orcamento]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openCapture(trigger.dataset.orcamento);
    });
  }
  function openFromHash() {
    if (location.hash === '#' + card.id) openCapture('link_direto');
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
  card.querySelector('.capture-close').addEventListener('click', event => {
    event.preventDefault();
    if (!busy) modal.close();
  });
  modal.addEventListener('cancel', event => {
    if (busy) event.preventDefault();
  });
  modal.addEventListener('close', () => {
    if (location.hash === '#' + card.id) history.replaceState(null, '', location.pathname + location.search);
  });

  function normalizePhone(value) {
    if (!/^[+\d\s().-]+$/.test(value.trim())) return '';
    const digits = value.replace(/\D/g, '');
    const local = digits.length === 13 && digits.startsWith('55') ? digits.slice(2) : digits;
    return /^[1-9]\d9\d{8}$/.test(local) ? '55' + local : '';
  }
  phone.addEventListener('input', () => phone.setCustomValidity(''));

  function setBusy(value) {
    busy = value;
    submit.disabled = value;
    phone.readOnly = value;
    name.readOnly = value;
    form.setAttribute('aria-busy', String(value));
    submit.textContent = value ? 'Enviando…' : 'Continuar para o WhatsApp';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || leaving) return;
    const normalized = normalizePhone(phone.value);
    if (!normalized) {
      phone.setCustomValidity('Informe o DDD e os nove dígitos do celular, começando com 9.');
      phone.reportValidity();
      return;
    }
    const payload = { phone: normalized };
    if (name.value.trim()) payload.name = name.value.trim();
    direct.hidden = true;
    status.textContent = '';
    setBusy(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw new Error('capture_unconfirmed');
    } catch {
      track('falha_captura_pedido_pago');
      status.textContent = 'Não conseguimos confirmar o registro. Você pode tentar novamente ou seguir direto para o WhatsApp.';
      direct.hidden = false;
      setBusy(false);
      return;
    } finally {
      clearTimeout(timer);
    }
    leaving = true;
    track('contato_capturado_pedido_pago');
    track('clique_whatsapp_orcamento');
    form.reset();
    status.textContent = 'Contato registrado. Abrindo o WhatsApp…';
    window.location.assign(direct.href);
  });

  direct.addEventListener('click', () => track('clique_whatsapp_orcamento'));
  window.addEventListener('pageshow', event => {
    if (event.persisted && leaving) {
      leaving = false;
      setBusy(false);
      modal.close();
    }
  });
})();
