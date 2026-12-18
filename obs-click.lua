local obs = obslua

local TRANSITION_PREFIX = "OBS Click Slide"
local LEGACY_PREFIX = "Interruptor Slide"
local debug_log = false

local DIR_MAP = {
  lr = { show = "right", hide = "right" },
  rl = { show = "left",  hide = "left"  },
  tb = { show = "down",  hide = "down"  },
  bt = { show = "up",    hide = "up"    }
}

function script_description()
  return "<h2>OBS Click — Efeito Deslizar</h2>"
    .. "<p>Script companheiro do painel HTML <b>OBS Click</b>.</p>"
    .. "<p>Aplica automaticamente as transições nativas <i>Deslizar (Slide)</i> de Mostrar e Ocultar "
    .. "nas fontes configuradas no painel, funcionando inclusive quando você alterna a visibilidade "
    .. "pelo ícone de olho tradicional do OBS.</p>"
end

function script_properties()
  local props = obs.obs_properties_create()
  obs.obs_properties_add_bool(props, "debug_log", "Ativar log de diagnóstico (Script Log)")
  return props
end

function script_update(settings)
  debug_log = obs.obs_data_get_bool(settings, "debug_log")
end

local function log_debug(msg)
  if debug_log then
    obs.script_log(obs.LOG_INFO, "[OBS Click] " .. msg)
  end
end

local function starts_with(str, prefix)
  if str == nil then return false end
  return string.sub(str, 1, #prefix) == prefix
end

local function is_our_transition(source)
  if source == nil then return false end
  local name = obs.obs_source_get_name(source)
  return starts_with(name, TRANSITION_PREFIX) or starts_with(name, LEGACY_PREFIX)
end

local function is_current_prefix(source)
  if source == nil then return false end
  local name = obs.obs_source_get_name(source)
  return starts_with(name, TRANSITION_PREFIX)
end

local function apply_transition_side(item, is_show, target_dir, target_ms)
  -- obs_sceneitem_get_transition NÃO incrementa refcount; não liberar cur
  local cur = obs.obs_sceneitem_get_transition(item, is_show)
  local ours = is_our_transition(cur)

  -- Respeita transições definidas manualmente pelo usuário direto na fonte do OBS
  if cur ~= nil and not ours then
    return
  end

  if target_dir ~= nil then
    local needs_replace = not is_current_prefix(cur)
    if not needs_replace and cur ~= nil then
      local cur_settings = obs.obs_source_get_settings(cur)
      if cur_settings ~= nil then
        local cur_dir = obs.obs_data_get_string(cur_settings, "direction")
        obs.obs_data_release(cur_settings)
        if cur_dir ~= target_dir then
          needs_replace = true
        end
      else
        needs_replace = true
      end
    end

    if needs_replace then
      local settings = obs.obs_data_create()
      obs.obs_data_set_string(settings, "direction", target_dir)
      local t_name = is_show and (TRANSITION_PREFIX .. " (mostrar)") or (TRANSITION_PREFIX .. " (ocultar)")
      local new_tr = obs.obs_source_create_private("slide_transition", t_name, settings)
      obs.obs_data_release(settings)
      if new_tr ~= nil then
        obs.obs_sceneitem_set_transition(item, is_show, new_tr)
        obs.obs_source_release(new_tr)
        local src = obs.obs_sceneitem_get_source(item)
        local src_name = src ~= nil and obs.obs_source_get_name(src) or "?"
        log_debug(string.format("Slide (%s) aplicado em '%s': dir=%s, %dms", is_show and "mostrar" or "ocultar", src_name, target_dir, target_ms))
      end
    end

    local cur_ms = obs.obs_sceneitem_get_transition_duration(item, is_show)
    if cur_ms ~= target_ms then
      obs.obs_sceneitem_set_transition_duration(item, is_show, target_ms)
    end
  else
    if ours then
      obs.obs_sceneitem_set_transition(item, is_show, nil)
      local src = obs.obs_sceneitem_get_source(item)
      local src_name = src ~= nil and obs.obs_source_get_name(src) or "?"
      log_debug(string.format("Slide (%s) removido de '%s'", is_show and "mostrar" or "ocultar", src_name))
    end
  end
end

local function process_sceneitem(item)
  if item == nil then return end

  local priv = obs.obs_sceneitem_get_private_settings(item)
  local dir_key = nil
  local ms = 300

  if priv ~= nil then
    local cfg = obs.obs_data_get_obj(priv, "obs_click")
    if cfg == nil then
      cfg = obs.obs_data_get_obj(priv, "interruptor")
    end
    if cfg ~= nil then
      dir_key = obs.obs_data_get_string(cfg, "dir")
      local raw_ms = obs.obs_data_get_int(cfg, "ms")
      if raw_ms >= 50 and raw_ms <= 2000 then
        ms = raw_ms
      end
      obs.obs_data_release(cfg)
    end
    obs.obs_data_release(priv)
  end

  local mapped = DIR_MAP[dir_key]
  if mapped ~= nil then
    apply_transition_side(item, true,  mapped.show, ms)
    apply_transition_side(item, false, mapped.hide, ms)
  else
    apply_transition_side(item, true,  nil, ms)
    apply_transition_side(item, false, nil, ms)
  end
end

local function process_item_list(items)
  if items == nil then return end
  for _, item in ipairs(items) do
    process_sceneitem(item)
    if obs.obs_sceneitem_is_group(item) then
      local group_items = obs.obs_sceneitem_group_enum_items(item)
      if group_items ~= nil then
        process_item_list(group_items)
        obs.sceneitem_list_release(group_items)
      end
    end
  end
end

local function sync_all_scenes()
  local scenes = obs.obs_frontend_get_scenes()
  if scenes == nil then return end

  for _, scene_src in ipairs(scenes) do
    local scene = obs.obs_scene_from_source(scene_src)
    if scene ~= nil then
      local items = obs.obs_scene_enum_items(scene)
      if items ~= nil then
        process_item_list(items)
        obs.sceneitem_list_release(items)
      end
    end
  end

  obs.source_list_release(scenes)
end

local function tick()
  pcall(sync_all_scenes)
end

local function on_frontend_event(event)
  if event == obs.OBS_FRONTEND_EVENT_SCENE_COLLECTION_CHANGED
    or event == obs.OBS_FRONTEND_EVENT_FINISHED_LOADING then
    tick()
  end
end

function script_load(settings)
  obs.obs_frontend_add_event_callback(on_frontend_event)
  obs.timer_add(tick, 1000)
  tick()
end

function script_unload()
  obs.timer_remove(tick)
end
