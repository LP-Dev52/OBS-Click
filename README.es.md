<p align="center">
  <img src="assets/logo.jpg" alt="OBS Click Plugin" width="380">
</p>

<p align="center">
  <a href="README.md">Português (BR)</a> | <a href="README.en.md">English</a> | <strong>Español</strong>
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
- Sin dependencias externas, servidores ni compilación.

---

## Instalación

### 1. Descargar los archivos
Descarga este repositorio como **ZIP** (*Code > Download ZIP* y descomprímelo en una carpeta fija) o clónalo con Git:

```bash
git clone https://github.com/LP-Dev52/OBS-Click.git
```

### 2. Activar el Servidor WebSocket en OBS
1. Abre OBS Studio y ve a **Herramientas > Ajustes del servidor WebSocket**.
2. Marca **Activar servidor WebSocket**.
3. Anota el **Puerto del servidor** (predeterminado `4455`) y la **Contraseña** (si está habilitada) y pulsa **Aceptar**.

### 3. Añadir el panel "OBS Click" como Dock
1. En OBS, ve a **Paneles > Paneles de navegador personalizados...** (*Docks > Custom Browser Docks...*).
2. En **Nombre del panel**, escribe: `OBS Click`
3. En **URL**, indica la ruta local al archivo `obs-click.html` (usa barras `/` y `%20` en lugar de espacios):
   ```text
   file:///RUTA/HACIA/OBS-Click/obs-click.html
   ```
   > **Consejo:** también puedes pasar los datos de conexión en la URL:
   > `file:///RUTA/HACIA/OBS-Click/obs-click.html?host=localhost&port=4455&password=TU_CONTRASEÑA`
4. Pulsa **Aplicar** y **Cerrar**, y acopla el panel donde prefieras en el diseño de OBS.
5. La primera vez (si no se pasó en la URL), introduce **Host**, **Puerto** y **Contraseña** y pulsa **Conectar**.

### 4. Cargar el script del efecto Deslizar (opcional)
1. En OBS, ve a **Herramientas > Scripts**.
2. Pulsa **+** y selecciona `obs-click.lua` dentro de la carpeta del plugin.
3. Pulsa **Cerrar**.

---

## Uso

1. Haz clic en el icono de **engranaje (`⚙`)** en la esquina superior derecha del panel **OBS Click** para abrir la ventana de configuración (`config.html`).
2. Filtra por **Escena**, elige una fuente, selecciona su alcance (**Todas las escenas** o **Solo en esta escena**) y la dirección de **Deslizar**.
3. Pulsa **+ Em ATIVAR (A)** (y opcionalmente **+ Em DESATIVAR (B)** para interruptores reversibles `A ↔ B`), escribe un alias opcional y pulsa **Añadir botón**.
4. Usa **✎ Editar** en cualquier elemento para modificar fuentes, alias o direcciones; arrastra desde `⋮⋮` para reordenar o agrupa botones en carpetas.
5. Pulsa **Guardar configuración** o **Guardar y cerrar** — el panel principal se actualizará al instante.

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
