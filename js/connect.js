(function (global) {
  'use strict';

  const CREDS_KEY = 'obsclick.creds';
  const LEGACY_CREDS_KEY = 'interruptor.creds';

  function readUrlParams() {
    const params = new URLSearchParams(global.location.search || '');
    const hasAny = params.has('host') || params.has('port') || params.has('password');
    if (!hasAny) return null;
    return {
      host: params.get('host') || 'localhost',
      port: Number(params.get('port')) || 4455,
      password: params.get('password') || '',
      fromUrl: true
    };
  }

  function loadStoredCreds() {
    const fromUrl = readUrlParams();
    if (fromUrl) return fromUrl;
    try {
      const raw = localStorage.getItem(CREDS_KEY) || localStorage.getItem(LEGACY_CREDS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        host: parsed.host || 'localhost',
        port: Number(parsed.port) || 4455,
        password: parsed.password || '',
        fromUrl: false
      };
    } catch (_) {
      return null;
    }
  }

  function saveCreds(creds) {
    try {
      localStorage.setItem(CREDS_KEY, JSON.stringify({
        host: (creds.host || 'localhost').trim(),
        port: Number(creds.port) || 4455,
        password: creds.password || ''
      }));
    } catch (_) {}
  }

  function renderConnectForm(container, initialCreds, options) {
    const opts = options || {};
    const creds = initialCreds || { host: 'localhost', port: 4455, password: '' };

    container.innerHTML = '';
    const card = document.createElement('form');
    card.className = 'connect-card';

    const title = document.createElement('h3');
    title.textContent = opts.title || 'Conectar ao OBS WebSocket';
    card.appendChild(title);

    const fields = document.createElement('div');
    fields.className = 'connect-fields';

    const hostCol = document.createElement('div');
    hostCol.className = 'field-col';
    const hostLbl = document.createElement('label');
    hostLbl.textContent = 'Host';
    const hostInput = document.createElement('input');
    hostInput.type = 'text';
    hostInput.value = creds.host || 'localhost';
    hostInput.placeholder = 'localhost';
    hostCol.appendChild(hostLbl);
    hostCol.appendChild(hostInput);

    const portCol = document.createElement('div');
    portCol.className = 'field-col';
    const portLbl = document.createElement('label');
    portLbl.textContent = 'Porta';
    const portInput = document.createElement('input');
    portInput.type = 'number';
    portInput.min = '1';
    portInput.max = '65535';
    portInput.value = String(creds.port || 4455);
    portCol.appendChild(portLbl);
    portCol.appendChild(portInput);

    const passCol = document.createElement('div');
    passCol.className = 'field-col full';
    const passLbl = document.createElement('label');
    passLbl.textContent = 'Senha (deixe vazio se desativada)';
    const passInput = document.createElement('input');
    passInput.type = 'password';
    passInput.value = creds.password || '';
    passInput.placeholder = 'Senha do obs-websocket';
    passCol.appendChild(passLbl);
    passCol.appendChild(passInput);

    fields.appendChild(hostCol);
    fields.appendChild(portCol);
    fields.appendChild(passCol);
    card.appendChild(fields);

    const msgEl = document.createElement('div');
    msgEl.className = 'banner err';
    msgEl.style.display = 'none';
    card.appendChild(msgEl);

    const actions = document.createElement('div');
    actions.className = 'banner-actions';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'primary';
    submitBtn.textContent = 'Conectar';
    actions.appendChild(submitBtn);

    if (opts.onCancel) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.addEventListener('click', opts.onCancel);
      actions.appendChild(cancelBtn);
    }

    card.appendChild(actions);

    const showError = (txt) => {
      if (!txt) {
        msgEl.style.display = 'none';
        msgEl.textContent = '';
      } else {
        msgEl.style.display = 'flex';
        msgEl.textContent = txt;
      }
    };

    if (opts.initialError) {
      showError(opts.initialError);
    }

    card.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      showError('');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Conectando...';
      const nextCreds = {
        host: hostInput.value.trim() || 'localhost',
        port: Number(portInput.value) || 4455,
        password: passInput.value
      };
      try {
        await opts.onSubmit(nextCreds);
      } catch (err) {
        showError(err && err.message ? err.message : 'Falha ao conectar');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Conectar';
      }
    });

    container.appendChild(card);
    return { showError };
  }

  global.ObsClickConnect = {
    loadStoredCreds,
    saveCreds,
    renderConnectForm
  };
})(window);
