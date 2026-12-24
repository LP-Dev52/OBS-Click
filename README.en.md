<p align="center">
  <img src="assets/logo.png" alt="OBS Click Plugin" width="420">
</p>

<p align="center">
  <a href="README.md">Português (BR)</a> | <strong>English</strong> | <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://github.com/LP-Dev52/OBS-Click/releases/latest/download/OBS-Click-Setup.exe">
    <img src="https://img.shields.io/badge/Download_.exe_Installer_(Windows)-OBS--Click--Setup.exe-2563eb?style=for-the-badge&logo=windows" alt="Download OBS-Click-Setup.exe">
  </a>
</p>

# OBS Click

Dockable HTML panel (*Custom Browser Dock*) for **OBS Studio** featuring **toggle-switch** buttons to show or hide sources — or activate one set of sources while deactivating another (**A ↔ B**) in a single click — synced in real time even when visibility is changed using the standard OBS eye icon.

---

## Features

- **Real-time sync:** switches immediately reflect changes made with the native OBS eye icon (and vice versa).
- **Single or reversible (A ↔ B) buttons:**
  - **Single:** shows or hides one or more sources (across all scenes or in a specific scene only, including items inside Groups).
  - **Reversible (A ↔ B):** turning ON shows **Set A** and hides **Set B**; turning OFF does the opposite. If states diverge manually, the switch enters a mixed state (amber) and clicking reapplies the ON state.
- **Collapsible folders with master switch:** group switches into folders (`▸`/`▾`) with locally persisted collapse state and a master toggle in the header.
- **3 density levels + `Ajustar` (Fit):** switch between **P** (Compact `26px`), **M** (Medium `34px`), **G** (Large `44px`), or **Ajustar** (dynamically fills dock width and height; opening a folder preserves button sizes and enables vertical scrolling). When a button is too narrow for its label and has enough vertical height, the label automatically stacks above the switch.
- **Smart Slide effect:** via the companion Lua script (`obs-click.lua`), applies OBS's native *Slide* Show/Hide transition per source (`Left > Right`, `Right > Left`, `Top > Bottom`, `Bottom > Top`, or `None`), **automatically respecting** any Show/Hide transition already set manually on the source in OBS.
- **Full editing & per-Scene-Collection storage:** edit existing buttons, set custom labels, drag-and-drop reorder, store settings inside OBS (tracking sources and scenes by UUID), and auto-refresh the main dock on save (with a **Save and close** button).

---

## Requirements

- **OBS Studio 30.2 or newer** (tested on **OBS 33.0.3**) with built-in **obs-websocket v5.6+**.
- Windows 10 / 11 (for the `.exe` installer). Zero external dependencies or build steps required.

---

## Installation

### Option A — Windows `.exe` Installer (Recommended)

1. **Close OBS Studio** first (so OBS does not overwrite the registered dock on exit).
2. Download and run the installer from Releases:
   - 👉 **[Download OBS-Click-Setup.exe (Latest)](https://github.com/LP-Dev52/OBS-Click/releases/latest/download/OBS-Click-Setup.exe)**
   - *(Or browse [Releases](https://github.com/LP-Dev52/OBS-Click/releases).)*
3. Pick an install folder (default: `%LOCALAPPDATA%\OBS-Click`), keep the automatic OBS dock registration checked, and click **Instalar OBS Click**.
4. Then follow steps **1** (WebSocket) and **3** (Lua Script) below.

### Option B — Manual Installation (ZIP or Git)

Download this repository as a **ZIP** (*Code > Download ZIP* and extract to a permanent folder) or clone with Git:

```bash
git clone https://github.com/LP-Dev52/OBS-Click.git
```

---

## Step-by-Step OBS Setup

### 1. Enable the OBS WebSocket Server
1. Open OBS Studio and go to **Tools > WebSocket Server Settings**.
2. Check **Enable WebSocket server**.
3. Note your **Server Port** (default `4455`) and **Server Password** (if authentication is enabled), then click **OK**.

<p align="center">
  <img src="assets/guide-websocket.png" alt="Enable WebSocket Server in OBS Studio" width="760">
</p>

### 2. Add the "OBS Click" panel as a Custom Browser Dock
> *(If you used the `.exe` installer, this step was already done automatically — just drag the **OBS Click** window to dock it in your OBS layout.)*

1. In OBS, go to **Docks > Custom Browser Docks...**.
2. Under **Dock Name**, enter: `OBS Click`
3. Under **URL**, enter the local path to `obs-click.html` (use forward slashes `/` and `%20` for spaces):
   ```text
   file:///PATH/TO/OBS-Click/obs-click.html
   ```
   > **Tip:** you can also pass connection details in the URL:
   > `file:///PATH/TO/OBS-Click/obs-click.html?host=localhost&port=4455&password=YOUR_PASSWORD`
4. Click **Apply** and **Close**, then dock the panel wherever you want in your OBS layout.

<p align="center">
  <img src="assets/guide-dock.png" alt="Add Custom Browser Dock in OBS Studio" width="760">
</p>

### 3. Load the Slide effect Lua script (optional)
1. In OBS, go to **Tools > Scripts**.
2. Click **+** and select `obs-click.lua` from the plugin install folder.
3. Click **Close**.

<p align="center">
  <img src="assets/guide-scripts.png" alt="Load obs-click.lua script in OBS Studio" width="760">
</p>

---

## Usage

1. On first launch, enter **Host** (`localhost`), **Port** (`4455`), and **Password** and click **Connect**.
2. Click the **gear icon (`⚙`)** at the top-right corner of the **OBS Click** panel to open the standalone settings window (`config.html`).
3. Filter by **Scene**, pick a source, choose its scope (**All scenes** or **This scene only**) and **Slide** direction.
4. Click **+ Em ATIVAR (A)** (and optionally **+ Em DESATIVAR (B)** for reversible `A ↔ B` switches), add an optional label, and click **Add button**.
5. Click **✎ Editar** on any item to modify sources, label, or directions; drag by `⋮⋮` to reorder or group switches into folders.
6. Click **Save settings** or **Save and close** — the main dock updates immediately.

<p align="center">
  <img src="assets/guide-usage.png" alt="OBS Click Dock and Settings Overview" width="840">
</p>

---

## Troubleshooting

- **Clicking the gear icon doesn't open settings (popup blocked):** depending on your OBS version, the embedded browser may block `window.open`. When that happens, the panel displays an inline banner with the `config.html` URL and a **Copy URL** button — add it as a 2nd floating Custom Browser Dock.
- **"Save and close" doesn't close the settings window:** it closes automatically when `config.html` was opened as a popup from the gear icon. If you added `config.html` as a **native 2nd OBS Dock**, Qt/CEF prevents JavaScript from closing native docks — close it using the dock's **X** button after saving.
- **Slide effect does not apply to a source:**
  - Make sure `obs-click.lua` is loaded in **Tools > Scripts** and **Apply Slide effect** is checked and saved in Settings.
  - If a Show or Hide transition was already configured manually on that source in OBS, the plugin intentionally leaves it untouched (clear the manual transition on the source if you want OBS Click to manage it).
  - For debugging, enable **Ativar log de diagnóstico (Script Log)** in `obs-click.lua` properties under *Tools > Scripts*.

---

## License

Distributed under the **GPL-2.0** license. See [LICENSE](LICENSE) for details.
