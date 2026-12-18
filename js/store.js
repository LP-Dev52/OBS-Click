(function (global) {
  'use strict';

  const REALM = 'OBS_WEBSOCKET_DATA_REALM_GLOBAL';
  const VALID_DENSITIES = ['compact', 'medium', 'large'];
  const VALID_DIRS = ['lr', 'rl', 'tb', 'bt', 'none'];
  const LAST_SAVE_KEY = 'obsclick.lastSave';

  function defaultConfig() {
    return {
      version: 2,
      ui: {
        density: 'compact',
        autoFit: false
      },
      slide: {
        enabled: false,
        durationMs: 300
      },
      items: []
    };
  }

  function newId(prefix = 'id') {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return prefix + '_' + crypto.randomUUID().slice(0, 8);
    }
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function normalizeTarget(t) {
    if (!t || typeof t !== 'object') return null;
    if (!t.sourceUuid) return null;
    return {
      sourceUuid: String(t.sourceUuid),
      sourceName: typeof t.sourceName === 'string' ? t.sourceName : '',
      mode: t.mode === 'scene' ? 'scene' : 'all',
      sceneUuid: t.mode === 'scene' ? String(t.sceneUuid || '') : '',
      sceneName: t.mode === 'scene' && typeof t.sceneName === 'string' ? t.sceneName : '',
      direction: VALID_DIRS.includes(t.direction) ? t.direction : 'lr'
    };
  }

  function normalizeSwitch(item) {
    // Migração automática do formato v1 (sourceUuid direto no switch) para v2 (activate/deactivate)
    let activate = [];
    let deactivate = [];

    if (Array.isArray(item.activate) || Array.isArray(item.deactivate)) {
      activate = (Array.isArray(item.activate) ? item.activate : []).map(normalizeTarget).filter(Boolean);
      deactivate = (Array.isArray(item.deactivate) ? item.deactivate : []).map(normalizeTarget).filter(Boolean);
    } else if (item.sourceUuid) {
      const t = normalizeTarget(item);
      if (t) activate = [t];
    }

    return {
      type: 'switch',
      id: item.id || newId('sw'),
      label: typeof item.label === 'string' ? item.label : '',
      activate,
      deactivate
    };
  }

  function normalizeUi(uiRaw) {
    const raw = uiRaw && typeof uiRaw === 'object' ? uiRaw : {};
    return {
      density: VALID_DENSITIES.includes(raw.density) ? raw.density : 'compact',
      autoFit: Boolean(raw.autoFit)
    };
  }

  function normalizeConfig(raw) {
    let data = raw;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (_) { data = null; }
    }
    if (!data || typeof data !== 'object') {
      return defaultConfig();
    }

    const ui = normalizeUi(data.ui);
    const slideRaw = data.slide && typeof data.slide === 'object' ? data.slide : {};
    const durationMs = Math.max(50, Math.min(2000, Number(slideRaw.durationMs) || 300));
    const itemsRaw = Array.isArray(data.items) ? data.items : [];
    const items = [];

    for (const it of itemsRaw) {
      if (!it || typeof it !== 'object') continue;
      if (it.type === 'folder') {
        const children = Array.isArray(it.children)
          ? it.children.filter((c) => c && c.type === 'switch').map(normalizeSwitch)
          : [];
        items.push({
          type: 'folder',
          id: it.id || newId('fld'),
          label: typeof it.label === 'string' && it.label.trim() ? it.label : 'Pasta',
          children
        });
      } else if (it.type === 'switch') {
        items.push(normalizeSwitch(it));
      }
    }

    return {
      version: 2,
      ui,
      slide: {
        enabled: Boolean(slideRaw.enabled),
        durationMs
      },
      items
    };
  }

  function slotForCollection(collectionName) {
    return 'obs-click:' + (collectionName || 'default');
  }

  function legacySlotForCollection(collectionName) {
    return 'interruptor:' + (collectionName || 'default');
  }

  async function getCurrentCollection(ws) {
    const res = await ws.call('GetSceneCollectionList');
    return res.currentSceneCollectionName || 'default';
  }

  async function loadConfig(ws, collectionName) {
    const col = collectionName || (await getCurrentCollection(ws));
    let slotValue = null;

    try {
      const res = await ws.call('GetPersistentData', {
        realm: REALM,
        slotName: slotForCollection(col)
      });
      if (res && res.slotValue !== undefined && res.slotValue !== null) {
        slotValue = res.slotValue;
      }
    } catch (_) {}

    // Fallback de migração da versão antiga "Interruptor"
    if (slotValue === null) {
      try {
        const legacyRes = await ws.call('GetPersistentData', {
          realm: REALM,
          slotName: legacySlotForCollection(col)
        });
        if (legacyRes && legacyRes.slotValue !== undefined && legacyRes.slotValue !== null) {
          slotValue = legacyRes.slotValue;
        }
      } catch (_) {}
    }

    const config = normalizeConfig(slotValue);
    return {
      collection: col,
      config
    };
  }

  function uiLocalKey(collectionName) {
    return 'obsclick.ui.' + (collectionName || 'default');
  }

  function saveLocalUi(collectionName, ui) {
    try {
      localStorage.setItem(uiLocalKey(collectionName), JSON.stringify(normalizeUi(ui)));
    } catch (_) {}
  }

  function loadLocalUi(collectionName) {
    try {
      const raw = localStorage.getItem(uiLocalKey(collectionName));
      if (!raw) return null;
      return normalizeUi(JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  async function saveConfig(ws, collectionName, config, options) {
    const col = collectionName || (await getCurrentCollection(ws));
    const normalized = normalizeConfig(config);
    const slotName = slotForCollection(col);

    await ws.call('SetPersistentData', {
      realm: REALM,
      slotName,
      slotValue: normalized
    });

    saveLocalUi(col, normalized.ui);

    const payload = {
      app: 'obs-click',
      type: 'config-updated',
      collection: col,
      closeConfig: Boolean(options && options.closeConfig),
      ts: Date.now()
    };

    try {
      await ws.call('BroadcastCustomEvent', { eventData: payload });
    } catch (e) {
      console.warn('BroadcastCustomEvent falhou:', e);
    }

    try {
      localStorage.setItem(LAST_SAVE_KEY, JSON.stringify(payload));
    } catch (_) {}

    return normalized;
  }

  function collapsedKey(collectionName, folderId) {
    return 'obsclick.collapsed.' + (collectionName || 'default') + '.' + folderId;
  }

  function legacyCollapsedKey(collectionName, folderId) {
    return 'interruptor.collapsed.' + (collectionName || 'default') + '.' + folderId;
  }

  function isFolderCollapsed(collectionName, folderId) {
    try {
      const v = localStorage.getItem(collapsedKey(collectionName, folderId));
      if (v !== null) return v === '1';
      return localStorage.getItem(legacyCollapsedKey(collectionName, folderId)) === '1';
    } catch (_) {
      return false;
    }
  }

  function setFolderCollapsed(collectionName, folderId, collapsed) {
    try {
      const k = collapsedKey(collectionName, folderId);
      if (collapsed) localStorage.setItem(k, '1');
      else localStorage.removeItem(k);
    } catch (_) {}
  }

  global.ObsClickStore = {
    LAST_SAVE_KEY,
    defaultConfig,
    normalizeConfig,
    normalizeSwitch,
    normalizeTarget,
    normalizeUi,
    newId,
    getCurrentCollection,
    loadConfig,
    saveConfig,
    loadLocalUi,
    saveLocalUi,
    isFolderCollapsed,
    setFolderCollapsed
  };
})(window);
