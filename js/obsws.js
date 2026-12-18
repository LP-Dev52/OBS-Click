(function (global) {
  'use strict';

  const EVENT_SUBS = 1 | 2 | 4 | 8 | 128; // General | Config | Scenes | Inputs | SceneItems

  function genId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
  }

  class ObsWsClient {
    constructor() {
      this.ws = null;
      this.status = 'disconnected'; // disconnected | connecting | connected | auth_error
      this.lastError = '';
      this.creds = null;
      this.pending = new Map();
      this.eventListeners = new Map();
      this.statusListeners = new Set();
      this.reconnectTimer = null;
      this.backoffMs = 1000;
      this.manualClose = false;
    }

    onStatus(fn) {
      this.statusListeners.add(fn);
      fn(this.status, this.lastError);
      return () => this.statusListeners.delete(fn);
    }

    _setStatus(status, err = '') {
      this.status = status;
      this.lastError = err;
      for (const fn of this.statusListeners) {
        try { fn(status, err); } catch (e) { console.error(e); }
      }
    }

    on(eventType, fn) {
      if (!this.eventListeners.has(eventType)) {
        this.eventListeners.set(eventType, new Set());
      }
      this.eventListeners.get(eventType).add(fn);
      return () => {
        const set = this.eventListeners.get(eventType);
        if (set) set.delete(fn);
      };
    }

    _emitEvent(eventType, eventData) {
      const specific = this.eventListeners.get(eventType);
      if (specific) {
        for (const fn of specific) {
          try { fn(eventData, eventType); } catch (e) { console.error(e); }
        }
      }
      const any = this.eventListeners.get('*');
      if (any) {
        for (const fn of any) {
          try { fn(eventData, eventType); } catch (e) { console.error(e); }
        }
      }
    }

    disconnect() {
      this.manualClose = true;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this._rejectAll(new Error('Conexão encerrada'));
      if (this.ws) {
        try { this.ws.close(1000, 'client disconnect'); } catch (_) {}
        this.ws = null;
      }
      this._setStatus('disconnected', '');
    }

    connect(creds) {
      if (creds) {
        this.creds = {
          host: (creds.host || 'localhost').trim(),
          port: Number(creds.port) || 4455,
          password: creds.password || ''
        };
      }
      if (!this.creds) {
        return Promise.reject(new Error('Sem credenciais configuradas'));
      }

      this.manualClose = false;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.ws) {
        try {
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.onmessage = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
      this._rejectAll(new Error('Reconectando'));
      this._setStatus('connecting', '');

      const url = `ws://${this.creds.host}:${this.creds.port}`;

      return new Promise((resolve, reject) => {
        let settled = false;
        let ws;
        try {
          ws = new WebSocket(url, 'obswebsocket.json');
        } catch (err) {
          this._setStatus('disconnected', 'URL WebSocket inválida');
          reject(err);
          return;
        }
        this.ws = ws;

        ws.onmessage = (ev) => {
          let msg;
          try {
            msg = JSON.parse(ev.data);
          } catch (_) {
            return;
          }
          const op = msg.op;
          const d = msg.d || {};

          if (op === 0) {
            const identify = {
              rpcVersion: 1,
              eventSubscriptions: EVENT_SUBS
            };
            if (d.authentication) {
              const { salt, challenge } = d.authentication;
              const pass = this.creds ? this.creds.password : '';
              const secret = global.ObsClickSha256.sha256Base64(pass + salt);
              identify.authentication = global.ObsClickSha256.sha256Base64(secret + challenge);
            }
            ws.send(JSON.stringify({ op: 1, d: identify }));
          } else if (op === 2) {
            this.backoffMs = 1000;
            this._setStatus('connected', '');
            if (!settled) {
              settled = true;
              resolve();
            }
          } else if (op === 5) {
            this._emitEvent(d.eventType, d.eventData || {});
          } else if (op === 7) {
            const entry = this.pending.get(d.requestId);
            if (entry) {
              this.pending.delete(d.requestId);
              if (d.requestStatus && d.requestStatus.result) {
                entry.resolve(d.responseData || {});
              } else {
                const code = d.requestStatus ? d.requestStatus.code : 0;
                const comment = d.requestStatus ? d.requestStatus.comment : 'Erro na requisição';
                const err = new Error(comment || ('Erro OBS #' + code));
                err.code = code;
                entry.reject(err);
              }
            }
          } else if (op === 9) {
            const entry = this.pending.get(d.requestId);
            if (entry) {
              this.pending.delete(d.requestId);
              entry.resolve(d.results || []);
            }
          }
        };

        ws.onerror = () => {};

        ws.onclose = (ev) => {
          this.ws = null;
          this._rejectAll(new Error('WebSocket fechado'));

          if (ev.code === 4009) {
            const errMsg = 'Senha do obs-websocket incorreta';
            this._setStatus('auth_error', errMsg);
            if (!settled) {
              settled = true;
              reject(new Error(errMsg));
            }
            return;
          }

          const errMsg = ev.reason || 'Desconectado do OBS';
          this._setStatus('disconnected', errMsg);
          if (!settled) {
            settled = true;
            reject(new Error(errMsg));
          }

          if (!this.manualClose) {
            this._scheduleReconnect();
          }
        };
      });
    }

    _scheduleReconnect() {
      if (this.reconnectTimer || this.manualClose || !this.creds) return;
      const delay = this.backoffMs;
      this.backoffMs = Math.min(5000, Math.round(this.backoffMs * 1.5));
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.manualClose && this.status !== 'connected') {
          this.connect().catch(() => {});
        }
      }, delay);
    }

    _rejectAll(err) {
      for (const entry of this.pending.values()) {
        entry.reject(err);
      }
      this.pending.clear();
    }

    call(requestType, requestData) {
      if (!this.ws || this.status !== 'connected') {
        return Promise.reject(new Error('Não conectado ao OBS'));
      }
      const requestId = genId();
      const payload = {
        op: 6,
        d: { requestType, requestId }
      };
      if (requestData !== undefined) {
        payload.d.requestData = requestData;
      }
      return new Promise((resolve, reject) => {
        this.pending.set(requestId, { resolve, reject });
        try {
          this.ws.send(JSON.stringify(payload));
        } catch (err) {
          this.pending.delete(requestId);
          reject(err);
        }
      });
    }

    batch(requests, haltOnFailure = false) {
      if (!requests || requests.length === 0) {
        return Promise.resolve([]);
      }
      if (!this.ws || this.status !== 'connected') {
        return Promise.reject(new Error('Não conectado ao OBS'));
      }
      const requestId = genId();
      const payload = {
        op: 8,
        d: {
          requestId,
          haltOnFailure: Boolean(haltOnFailure),
          executionType: 0,
          requests: requests.map((r) => {
            const item = { requestType: r.requestType };
            if (r.requestData !== undefined) item.requestData = r.requestData;
            return item;
          })
        }
      };
      return new Promise((resolve, reject) => {
        this.pending.set(requestId, { resolve, reject });
        try {
          this.ws.send(JSON.stringify(payload));
        } catch (err) {
          this.pending.delete(requestId);
          reject(err);
        }
      });
    }
  }

  global.ObsWsClient = ObsWsClient;
})(window);
