<p align="center">
  <img src="assets/logo.png" alt="OBS Click Plugin" width="420">
</p>

<p align="center">
  <a href="README.md">Português (BR)</a> | <a href="README.en.md">English</a> | <strong>Español</strong>
</p>

<p align="center">
  <a href="https://github.com/LP-Dev52/OBS-Click/releases/latest/download/OBS-Click-Setup.exe">
    <img src="https://img.shields.io/badge/Descargar_Instalador_.exe_(Windows)-OBS--Click--Setup.exe-2563eb?style=for-the-badge&logo=windows" alt="Descargar OBS-Click-Setup.exe">
  </a>
</p>

# OBS Click

Panel HTML acoplable (*Custom Browser Dock*) para **OBS Studio** con botones tipo **interruptor** para mostrar u ocultar fuentes — o activar un conjunto de fuentes mientras desactiva otro (**A ↔ B**) con un solo clic — sincronizado en tiempo real incluso cuando la visibilidad se cambia desde el icono de ojo tradicional de OBS.

---

## Características

- **Sincronización en tiempo real:** los interruptores reflejan al instante los cambios hechos con el icono de ojo tradicional de OBS (y viceversa).
- **Botones simples o reversibles (A ↔ B):**
  - **Simple:** muestra u oculta una o más fuentes (en todas las escenas o solo en una escena específica, incluyendo elementos dentro de Grupos).
  - **Reversible (A ↔ B):** al encender, muestra el **Conjunto A** y oculta el **Conjunto B**; al apagar, hace lo contrario. Si el estado diverge manualmente, el interruptor muestra estado mixto (ámbar) y al hacer clic reaplica el estado encendido.
- **Carpetas plegables con interruptor maestro:** agrupa botones en carpetas (`▸`/`▾`) con estado guardado localmente y un control maestro en el encabezado.
- **3 niveles de densidad + `Ajustar`:** alterna entre **P** (Compacto `26px`), **M** (Medio `34px`), **G** (Grande `44px`) o **Ajustar** (adapta ancho y alto del panel; al abrir una carpeta mantiene el tamaño de los botones y muestra barra de desplazamiento vertical). Si el nombre no cabe en el ancho y hay altura disponible, el texto se ubica arriba y el interruptor abajo.
- **Efecto Deslizar (Slide) inteligente:** mediante el script Lua compañero (`obs-click.lua`), aplica la transición nativa *Slide* de Mostrar/Ocultar por fuente (`Izquierda > Derecha`, `Derecha > Izquierda`, `Arriba > Abajo`, `Abajo > Arriba` o `Sin efecto`), **respetando automáticamente** cualquier transición configurada manualmente directo en la fuente de OBS.
- **Edición completa y guardado por Colección de Escenas:** edita botones existentes, asigna alias, reordena arrastrando, guarda la configuración dentro de OBS (rastreando fuentes y escenas por UUID) y actualiza el panel principal automáticamente al guardar (incluye botón **Guardar y cerrar**).

---

## Requisitos

- **OBS Studio 30.2 o superior** (probado en **OBS 33.0.3**) con **obs-websocket v5.6+** integrado.
- Windows 10 / 11 (para el instalador `.exe`). Sin dependencias externas ni compilación.

---

## Instalación

### Opción A — Instalador `.exe` (Windows, recomendado)

1. **Cierra OBS Studio** antes de instalar (para que OBS no sobrescriba la configuración al cerrarse).
2. Descarga y ejecuta el instalador desde Releases:
   - 👉 **[Descargar OBS-Click-Setup.exe (Última versión)](https://github.com/LP-Dev52/OBS-Click/releases/latest/download/OBS-Click-Setup.exe)**
   - *(O visita la pestaña [Releases](https://github.com/LP-Dev52/OBS-Click/releases).)*
3. Elige la carpeta de instalación (predeterminada: `%LOCALAPPDATA%\OBS-Click`), deja marcada la opción de registrar el panel automáticamente en OBS y pulsa **Instalar OBS Click**.
4. Luego sigue los pasos **1** (WebSocket) y **3** (Script Lua) abajo.

### Opción B — Instalación manual (ZIP o Git)

Descarga este repositorio como **ZIP** (*Code > Download ZIP* y descomprímelo en una carpeta fija) o clónalo con Git:

```bash
git clone https://github.com/LP-Dev52/OBS-Click.git
```

---

## Configuración paso a paso en OBS

### 1. Activar el Servidor WebSocket en OBS
1. Abre OBS Studio y ve a **Herramientas > Ajustes del servidor WebSocket**.
2. Marca **Activar servidor WebSocket**.
3. Anota el **Puerto del servidor** (predeterminado `4455`) y la **Contraseña** (si está habilitada) y pulsa **Aceptar**.

<p align="center">
  <img src="assets/guide-websocket.png" alt="Activar Servidor WebSocket en OBS Studio" width="760">
</p>

### 2. Añadir el panel "OBS Click" como Dock
> *(Si usaste el instalador `.exe`, este paso ya se realizó automáticamente — solo arrastra la ventana **OBS Click** para acoplarla donde prefieras en OBS.)*

1. En OBS, ve a **Paneles > Paneles de navegador personalizados...** (*Docks > Custom Browser Docks...*).
2. En **Nombre del panel**, escribe: `OBS Click`
3. En **URL**, indica la ruta local al archivo `obs-click.html` (usa barras `/` y `%20` en lugar de espacios):
   ```text
   file:///RUTA/HACIA/OBS-Click/obs-click.html
   ```
   > **Consejo:** también puedes pasar los datos de conexión en la URL:
   > `file:///RUTA/HACIA/OBS-Click/obs-click.html?host=localhost&port=4455&password=TU_CONTRASEÑA`
4. Pulsa **Aplicar** y **Cerrar**, y acopla el panel donde prefieras en el diseño de OBS.

<p align="center">
  <img src="assets/guide-dock.png" alt="Añadir Panel de Navegador Personalizado en OBS Studio" width="760">
</p>

### 3. Cargar el script del efecto Deslizar (opcional)
1. En OBS, ve a **Herramientas > Scripts**.
2. Pulsa **+** y selecciona `obs-click.lua` dentro de la carpeta del plugin.
3. Pulsa **Cerrar**.

<p align="center">
  <img src="assets/guide-scripts.png" alt="Cargar script obs-click.lua en OBS Studio" width="760">
</p>

---

## Uso

1. La primera vez, introduce **Host** (`localhost`), **Puerto** (`4455`) y **Contraseña** del WebSocket y pulsa **Conectar**.
2. Haz clic en el icono de **engranaje (`⚙`)** en la esquina superior derecha del panel **OBS Click** para abrir la ventana de configuración (`config.html`).
3. Filtra por **Escena**, elige una fuente, selecciona su alcance (**Todas las escenas** o **Solo en esta escena**) y la dirección de **Deslizar**.
4. Pulsa **+ Em ATIVAR (A)** (y opcionalmente **+ Em DESATIVAR (B)** para interruptores reversibles `A ↔ B`), escribe un alias opcional y pulsa **Añadir botón**.
5. Usa **✎ Editar** en cualquier elemento para modificar fuentes, alias o direcciones; arrastra desde `⋮⋮` para reordenar o agrupa botones en carpetas.
6. Pulsa **Guardar configuración** o **Guardar y cerrar** — el panel principal se actualizará al instante.

<p align="center">
  <img src="assets/guide-usage.png" alt="Vista general de OBS Click y Configuración" width="840">
</p>

---

## Solución de problemas

- **El engranaje no abre la configuración (popup bloqueado):** según la versión de OBS, el navegador integrado puede bloquear `window.open`. En ese caso, el panel mostrará un aviso con la URL de `config.html` y un botón **Copiar URL** para añadirlo como un 2.º panel flotante.
- **"Guardar y cerrar" no cierra la ventana de configuración:** se cierra automáticamente cuando `config.html` se abrió como ventana emergente desde el engranaje. Si añadiste `config.html` como un **2.º Dock nativo de OBS**, Qt/CEF impide cerrarlo por JavaScript — ciérralo con la **X** de su pestaña tras guardar.
- **El efecto Deslizar no se aplica a una fuente:**
  - Verifica que `obs-click.lua` esté cargado en **Herramientas > Scripts** y que la opción de aplicar Deslizar esté activada y guardada.
  - Si la fuente ya tenía una transición de Mostrar u Ocultar configurada manualmente en OBS, el plugin la respeta y no la sobrescribe (quita la transición manual en la fuente si quieres que OBS Click la gestione).
  - Para depurar, activa **Ativar log de diagnóstico (Script Log)** en las propiedades de `obs-click.lua` en *Herramientas > Scripts*.

---

## Licencia

Distribuido bajo la licencia **GPL-2.0**. Consulta el archivo [LICENSE](LICENSE) para más detalles.
