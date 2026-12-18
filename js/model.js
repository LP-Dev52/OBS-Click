(function (global) {
  'use strict';

  function entryKey(containerName, sceneItemId) {
    return containerName + '\u0000' + sceneItemId;
  }

  function flattenSwitches(items) {
    const list = [];
    for (const it of items || []) {
      if (it.type === 'switch') {
        list.push(it);
      } else if (it.type === 'folder' && Array.isArray(it.children)) {
        for (const ch of it.children) {
          if (ch.type === 'switch') list.push(ch);
        }
      }
    }
    return list;
  }

  class ObsClickModel {
    constructor(ws) {
      this.ws = ws;
      this.scenes = [];
      this.entries = [];
      this.entryMap = new Map();
      this.hasPrivateSettings = true;
      this.obsVersion = '';
      this.rebuildTimer = null;
      this.onChangeListeners = new Set();
      this._bindEvents();
    }

    onChange(fn) {
      this.onChangeListeners.add(fn);
      return () => this.onChangeListeners.delete(fn);
    }

    _notify(reason) {
      for (const fn of this.onChangeListeners) {
        try { fn(reason); } catch (e) { console.error(e); }
      }
    }

    _bindEvents() {
      const rebuildEvents = [
        'SceneItemCreated',
        'SceneItemRemoved',
        'SceneCreated',
        'SceneRemoved',
        'SceneNameChanged',
        'InputNameChanged',
        'InputRemoved',
        'SceneItemListReindexed'
      ];
      for (const ev of rebuildEvents) {
        this.ws.on(ev, () => this.scheduleRebuild(200));
      }

      this.ws.on('SceneItemEnableStateChanged', (d) => {
        const k = entryKey(d.sceneName, d.sceneItemId);
        const entry = this.entryMap.get(k);
        if (entry) {
          entry.enabled = Boolean(d.sceneItemEnabled);
          this._notify('item-state');
        }
      });
    }

    scheduleRebuild(delayMs = 200) {
      if (this.rebuildTimer) clearTimeout(this.rebuildTimer);
      this.rebuildTimer = setTimeout(() => {
        this.rebuildTimer = null;
        this.rebuild().catch((e) => console.error('Rebuild falhou:', e));
      }, delayMs);
    }

    async detectCapabilities() {
      try {
        const ver = await this.ws.call('GetVersion');
        this.obsVersion = ver.obsVersion || '';
        const reqs = Array.isArray(ver.availableRequests) ? ver.availableRequests : [];
        this.hasPrivateSettings =
          reqs.includes('SetSceneItemPrivateSettings') &&
          reqs.includes('GetSceneItemPrivateSettings');
      } catch (_) {
        this.hasPrivateSettings = false;
      }
      return this.hasPrivateSettings;
    }

    async rebuild() {
      const sceneListRes = await this.ws.call('GetSceneList');
      const rawScenes = Array.isArray(sceneListRes.scenes) ? sceneListRes.scenes.slice().reverse() : [];

      const sceneReqs = rawScenes.map((s) => ({
        requestType: 'GetSceneItemList',
        requestData: { sceneUuid: s.sceneUuid }
      }));
      const sceneItemResults = await this.ws.batch(sceneReqs);

      const groupNamesSet = new Set();
      const sceneDataList = [];

      for (let i = 0; i < rawScenes.length; i++) {
        const s = rawScenes[i];
        const res = sceneItemResults[i];
        const rawItems = (res && res.requestStatus && res.requestStatus.result && res.responseData && Array.isArray(res.responseData.sceneItems))
          ? res.responseData.sceneItems.slice().reverse()
          : [];
        for (const item of rawItems) {
          if (item.isGroup && item.sourceName) {
            groupNamesSet.add(item.sourceName);
          }
        }
        sceneDataList.push({
          sceneName: s.sceneName,
          sceneUuid: s.sceneUuid,
          rawItems
        });
      }

      const groupNames = Array.from(groupNamesSet);
      const groupMap = new Map();
      if (groupNames.length > 0) {
        const groupReqs = groupNames.map((name) => ({
          requestType: 'GetGroupSceneItemList',
          requestData: { sceneName: name }
        }));
        const groupResults = await this.ws.batch(groupReqs);
        for (let i = 0; i < groupNames.length; i++) {
          const res = groupResults[i];
          const items = (res && res.requestStatus && res.requestStatus.result && res.responseData && Array.isArray(res.responseData.sceneItems))
            ? res.responseData.sceneItems.slice().reverse()
            : [];
          groupMap.set(groupNames[i], items);
        }
      }

      const newEntryMap = new Map();
      const newScenes = [];

      const upsertEntry = (containerName, rawItem, topScene, parentGroupName) => {
        const k = entryKey(containerName, rawItem.sceneItemId);
        let entry = newEntryMap.get(k);
        if (!entry) {
          entry = {
            key: k,
            containerName,
            sceneItemId: rawItem.sceneItemId,
            sourceUuid: rawItem.sourceUuid || '',
            sourceName: rawItem.sourceName || '',
            enabled: Boolean(rawItem.sceneItemEnabled),
            isGroup: Boolean(rawItem.isGroup),
            parentGroupName: parentGroupName || null,
            topSceneUuids: new Set(),
            topSceneNames: new Set()
          };
          newEntryMap.set(k, entry);
        }
        if (topScene) {
          entry.topSceneUuids.add(topScene.sceneUuid);
          entry.topSceneNames.add(topScene.sceneName);
        }
        return entry;
      };

      for (const sd of sceneDataList) {
        const pickerItems = [];
        for (const item of sd.rawItems) {
          const entry = upsertEntry(sd.sceneName, item, sd, null);
          pickerItems.push({ entry, inGroup: false });
          if (item.isGroup && item.sourceName && groupMap.has(item.sourceName)) {
            const gItems = groupMap.get(item.sourceName);
            for (const gi of gItems) {
              const gEntry = upsertEntry(item.sourceName, gi, sd, item.sourceName);
              pickerItems.push({ entry: gEntry, inGroup: true, groupName: item.sourceName });
            }
          }
        }
        newScenes.push({
          sceneName: sd.sceneName,
          sceneUuid: sd.sceneUuid,
          items: pickerItems
        });
      }

      this.scenes = newScenes;
      this.entryMap = newEntryMap;
      this.entries = Array.from(newEntryMap.values());
      this._notify('rebuild');
    }

    resolveTarget(target) {
      if (!target || !target.sourceUuid) return [];
      const matches = [];
      for (const entry of this.entries) {
        if (entry.sourceUuid !== target.sourceUuid) continue;
        if (target.mode === 'scene') {
          if (!entry.topSceneUuids.has(target.sceneUuid)) continue;
        }
        matches.push(entry);
      }
      return matches;
    }

    resolveSwitchEntries(sw) {
      const aMap = new Map();
      const bMap = new Map();
      for (const t of (sw && sw.activate) || []) {
        for (const e of this.resolveTarget(t)) {
          aMap.set(e.key, e);
        }
      }
      for (const t of (sw && sw.deactivate) || []) {
        for (const e of this.resolveTarget(t)) {
          bMap.set(e.key, e);
        }
      }
      return {
        entriesA: Array.from(aMap.values()),
        entriesB: Array.from(bMap.values())
      };
    }

    refreshTargetNames(target) {
      if (!target) return { sourceName: 'Fonte', sceneName: '' };
      let sourceName = target.sourceName || '';
      let sceneName = target.sceneName || '';
      for (const entry of this.entries) {
        if (entry.sourceUuid === target.sourceUuid && entry.sourceName) {
          sourceName = entry.sourceName;
          break;
        }
      }
      if (target.mode === 'scene' && target.sceneUuid) {
        for (const s of this.scenes) {
          if (s.sceneUuid === target.sceneUuid) {
            sceneName = s.sceneName;
            break;
          }
        }
      }
      target.sourceName = sourceName;
      if (target.mode === 'scene') target.sceneName = sceneName;
      return {
        sourceName: sourceName || 'Fonte',
        sceneName: sceneName || 'Cena'
      };
    }

    getSwitchDisplayInfo(sw) {
      const listA = (sw && sw.activate) || [];
      const listB = (sw && sw.deactivate) || [];
      const namesA = listA.map((t) => this.refreshTargetNames(t));
      const namesB = listB.map((t) => this.refreshTargetNames(t));

      const isAB = listB.length > 0;
      const countA = listA.length;
      const countB = listB.length;

      let autoName = 'Interruptor';
      if (countA === 1 && countB === 0) {
        autoName = namesA[0].sourceName;
      } else if (countA === 0 && countB === 1) {
        autoName = 'Ocultar ' + namesB[0].sourceName;
      } else if (countA === 1 && countB === 1) {
        autoName = namesA[0].sourceName + ' ↔ ' + namesB[0].sourceName;
      } else if (countA > 0 && countB > 0) {
        autoName = namesA[0].sourceName + ' +' + (countA - 1) + ' ↔ ' + namesB[0].sourceName + (countB > 1 ? ' +' + (countB - 1) : '');
      } else if (countA > 1) {
        autoName = namesA.map((n) => n.sourceName).slice(0, 2).join(' + ') + (countA > 2 ? ' +' + (countA - 2) : '');
      } else if (countB > 1) {
        autoName = 'Ocultar ' + namesB[0].sourceName + ' +' + (countB - 1);
      }

      const displayName = (sw.label && sw.label.trim()) ? sw.label.trim() : autoName;
      const singleSceneName = (!isAB && countA === 1 && listA[0].mode === 'scene')
        ? namesA[0].sceneName
        : '';

      return {
        displayName,
        isAB,
        countA,
        countB,
        singleSceneName,
        summaryA: namesA.map((n) => n.sourceName).join(', '),
        summaryB: namesB.map((n) => n.sourceName).join(', ')
      };
    }

    getSwitchState(sw) {
      const { entriesA, entriesB } = this.resolveSwitchEntries(sw);
      if (entriesA.length === 0 && entriesB.length === 0) return 'missing';

      let isOn = true;
      let isOff = true;

      for (const e of entriesA) {
        if (!e.enabled) isOn = false;
        if (e.enabled) isOff = false;
      }
      for (const e of entriesB) {
        if (e.enabled) isOn = false;
        if (!e.enabled) isOff = false;
      }

      if (isOn) return 'on';
      if (isOff) return 'off';
      return 'mixed';
    }

    getFolderState(folder) {
      const children = Array.isArray(folder.children) ? folder.children : [];
      if (children.length === 0) return 'missing';
      let hasActive = false;
      let allOn = true;
      let allOff = true;
      for (const ch of children) {
        const st = this.getSwitchState(ch);
        if (st === 'missing') continue;
        hasActive = true;
        if (st !== 'on') allOn = false;
        if (st !== 'off') allOff = false;
      }
      if (!hasActive) return 'missing';
      if (allOn) return 'on';
      if (allOff) return 'off';
      return 'mixed';
    }

    async toggleSwitch(sw) {
      const state = this.getSwitchState(sw);
      if (state === 'missing') return;
      const turnOn = state !== 'on'; // off ou mixed -> aplica estado LIGADO (mostra A, oculta B)
      const { entriesA, entriesB } = this.resolveSwitchEntries(sw);

      const desiredByKey = new Map();
      for (const e of entriesB) {
        desiredByKey.set(e.key, { entry: e, enabled: !turnOn });
      }
      for (const e of entriesA) {
        desiredByKey.set(e.key, { entry: e, enabled: turnOn });
      }

      const reqs = [];
      for (const item of desiredByKey.values()) {
        reqs.push({
          requestType: 'SetSceneItemEnabled',
          requestData: {
            sceneName: item.entry.containerName,
            sceneItemId: item.entry.sceneItemId,
            sceneItemEnabled: item.enabled
          }
        });
      }
      if (reqs.length > 0) {
        await this.ws.batch(reqs);
      }
    }

    async toggleFolder(folder) {
      const state = this.getFolderState(folder);
      if (state === 'missing') return;
      const turnOn = state !== 'on';

      const desiredByKey = new Map();
      for (const ch of folder.children || []) {
        const { entriesA, entriesB } = this.resolveSwitchEntries(ch);
        for (const e of entriesB) {
          if (!desiredByKey.has(e.key)) {
            desiredByKey.set(e.key, { entry: e, enabled: !turnOn });
          }
        }
        for (const e of entriesA) {
          desiredByKey.set(e.key, { entry: e, enabled: turnOn });
        }
      }

      const reqs = [];
      for (const item of desiredByKey.values()) {
        reqs.push({
          requestType: 'SetSceneItemEnabled',
          requestData: {
            sceneName: item.entry.containerName,
            sceneItemId: item.entry.sceneItemId,
            sceneItemEnabled: item.enabled
          }
        });
      }
      if (reqs.length > 0) {
        await this.ws.batch(reqs);
      }
    }

    async syncSlide(config) {
      if (!this.hasPrivateSettings || this.entries.length === 0) {
        return { supported: this.hasPrivateSettings, updated: 0, errors: 0 };
      }

      const switches = flattenSwitches(config && config.items);
      const slideEnabled = Boolean(config && config.slide && config.slide.enabled);
      const durationMs = Math.max(50, Math.min(2000, Number(config && config.slide && config.slide.durationMs) || 300));

      const desiredMap = new Map();
      if (slideEnabled) {
        for (const sw of switches) {
          const allTargets = ([]).concat(sw.activate || [], sw.deactivate || []);
          for (const t of allTargets) {
            if (!t.direction || t.direction === 'none') continue;
            for (const entry of this.resolveTarget(t)) {
              if (!desiredMap.has(entry.key)) {
                desiredMap.set(entry.key, { dir: t.direction, ms: durationMs });
              }
            }
          }
        }
      }

      const getReqs = this.entries.map((e) => ({
        requestType: 'GetSceneItemPrivateSettings',
        requestData: {
          sceneName: e.containerName,
          sceneItemId: e.sceneItemId
        }
      }));
      const results = await this.ws.batch(getReqs);

      const setReqs = [];
      for (let i = 0; i < this.entries.length; i++) {
        const entry = this.entries[i];
        const res = results[i];
        if (!res || !res.requestStatus || !res.requestStatus.result) continue;

        // No obs-websocket v5.6+ (OBS 33), o campo retornado e aceito é "sceneItemSettings"
        const priv = (res.responseData && (res.responseData.sceneItemSettings || res.responseData.privateSettings)) || {};
        const cur = priv.obs_click && typeof priv.obs_click === 'object' ? priv.obs_click : null;
        const legacyCur = priv.interruptor && typeof priv.interruptor === 'object' ? priv.interruptor : null;
        const desired = desiredMap.get(entry.key) || { dir: 'none', ms: 0 };

        const hasLegacyActive = Boolean(legacyCur && legacyCur.dir && legacyCur.dir !== 'none');

        if (desired.dir !== 'none') {
          if (!cur || cur.dir !== desired.dir || Number(cur.ms) !== desired.ms || hasLegacyActive) {
            const nextSettings = Object.assign({}, priv, {
              obs_click: { dir: desired.dir, ms: desired.ms }
            });
            if (hasLegacyActive) {
              nextSettings.interruptor = { dir: 'none', ms: 0 };
            }
            setReqs.push({
              requestType: 'SetSceneItemPrivateSettings',
              requestData: {
                sceneName: entry.containerName,
                sceneItemId: entry.sceneItemId,
                sceneItemSettings: nextSettings
              }
            });
          }
        } else {
          const hasCurActive = Boolean(cur && cur.dir && cur.dir !== 'none');
          if (hasCurActive || hasLegacyActive) {
            const nextSettings = Object.assign({}, priv, {
              obs_click: { dir: 'none', ms: 0 }
            });
            if (hasLegacyActive) {
              nextSettings.interruptor = { dir: 'none', ms: 0 };
            }
            setReqs.push({
              requestType: 'SetSceneItemPrivateSettings',
              requestData: {
                sceneName: entry.containerName,
                sceneItemId: entry.sceneItemId,
                sceneItemSettings: nextSettings
              }
            });
          }
        }
      }

      let errors = 0;
      if (setReqs.length > 0) {
        const setRes = await this.ws.batch(setReqs);
        for (const r of setRes) {
          if (!r || !r.requestStatus || !r.requestStatus.result) {
            errors++;
            console.warn('SetSceneItemPrivateSettings falhou:', r && r.requestStatus);
          }
        }
      }
      return { supported: true, updated: setReqs.length - errors, errors };
    }
  }

  global.ObsClickModel = ObsClickModel;
  global.ObsClickFlattenSwitches = flattenSwitches;
})(window);
