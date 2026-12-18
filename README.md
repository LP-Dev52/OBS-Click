<p align="center">
  <img src="assets/logo.jpg" alt="OBS Click Plugin" width="380">
</p>

<p align="center">
  <strong>Português (BR)</strong> | <a href="README.en.md">English</a> | <a href="README.es.md">Español</a>
</p>

# OBS Click

Painel HTML acoplável (*Custom Browser Dock*) para o **OBS Studio** com botões estilo **chave liga/desliga** que permitem mostrar ou ocultar fontes — ou ativar um conjunto de fontes enquanto desativa outro (**A ↔ B**) com um único clique — sincronizado em tempo real mesmo quando a visibilidade é alterada pelo ícone de olho tradicional do OBS.

---

## Recursos

- **Sincronização em tempo real:** as chaves refletem instantaneamente alterações feitas pelo ícone de olho tradicional do OBS (e vice-versa).
- **Botões simples ou reversíveis (A ↔ B):**
  - **Simples:** mostra ou oculta uma ou mais fontes (em todas as cenas ou apenas em uma cena específica, incluindo fontes dentro de Grupos).
  - **Reversível (A ↔ B):** ao ligar, mostra o **Conjunto A** e oculta o **Conjunto B**; ao desligar, faz o inverso. Se o estado divergir manualmente, a chave exibe estado misto (âmbar) e clicar reaplica o estado ligado.
- **Pastas recolhíveis com chave mestre:** agrupe botões em pastas (`▸`/`▾`) com estado salvo localmente e controle mestre no cabeçalho.
- **3 níveis de adensamento + `Ajustar`:** alterne entre **P** (Compacto `26px`), **M** (Médio `34px`), **G** (Grande `44px`) ou **Ajustar** (preenche largura e altura da dock; ao abrir uma pasta, mantém o tamanho dos botões e ativa rolagem vertical). Se o nome não couber na largura e houver altura livre, o texto fica em cima e a chave embaixo.
- **Efeito Deslizar (Slide) inteligente:** via script Lua companheiro (`obs-click.lua`), aplica a transição nativa *Slide* de Mostrar/Ocultar na direção escolhida por fonte (`Esquerda > Direita`, `Direita > Esquerda`, `Cima > Baixo`, `Baixo > Cima` ou `Sem efeito`), **respeitando automaticamente** qualquer transição que já tenha sido configurada manualmente direto na fonte do OBS.
- **Edição completa e persistência por Coleção de Cenas:** edite botões já criados, personalize apelidos, reordene arrastando, salve tudo dentro do próprio OBS (rastreando fontes e cenas por UUID) e atualize a janela principal automaticamente ao salvar (com botão **Salvar e fechar**).

---

## Requisitos

- **OBS Studio 30.2 ou superior** (testado no **OBS 33.0.3**) com **obs-websocket v5.6+** embutido.
- Nenhuma dependência externa, servidor ou compilação necessária.

---

## Instalação

### 1. Baixar os arquivos
Baixe este repositório como **ZIP** (botão *Code > Download ZIP* e extraia em uma pasta fixa no seu computador) ou clone via Git:

```bash
git clone https://github.com/LP-Dev52/OBS-Click.git
```

### 2. Ativar o Servidor WebSocket no OBS
1. Abra o OBS Studio e acesse **Ferramentas > Configurações do WebSocket**.
2. Marque **Ativar servidor WebSocket**.
3. Anote a **Porta do servidor** (padrão `4455`) e a **Senha** (se a autenticação estiver ativada) e clique em **OK**.

### 3. Adicionar o painel "OBS Click" como Dock
1. No OBS, vá em **Docks > Docks de navegador personalizados...**.
2. Em **Nome da dock**, digite: `OBS Click`
3. Em **URL**, informe o caminho local do arquivo `obs-click.html` (use barras normais `/` e `%20` no lugar de espaços):
   ```text
   file:///CAMINHO/PARA/OBS-Click/obs-click.html
   ```
   > **Dica:** você também pode passar os dados de conexão diretamente na URL:
   > `file:///CAMINHO/PARA/OBS-Click/obs-click.html?host=localhost&port=4455&password=SUA_SENHA`
4. Clique em **Aplicar** e **Fechar**, depois arraste o painel para acoplá-lo onde desejar no layout do OBS.
5. Na primeira abertura (caso não tenha passado na URL), informe **Host**, **Porta** e **Senha** e clique em **Conectar**.

### 4. Carregar o script do efeito Deslizar (opcional)
1. No OBS, vá em **Ferramentas > Scripts**.
2. Clique em **+** e selecione o arquivo `obs-click.lua` da pasta do plugin.
3. Clique em **Fechar**.

---

## Como usar

1. Clique no ícone de **engrenagem (`⚙`)** no canto superior direito do painel **OBS Click** para abrir a janela avulsa de configurações (`config.html`).
2. Filtre por **Cena**, selecione uma fonte, defina o escopo (**Todas as cenas** ou **Somente nesta cena**) e a direção do **Deslizar**.
3. Clique em **+ Em ATIVAR (A)** (e opcionalmente em **+ Em DESATIVAR (B)** para botões reversíveis `A ↔ B`), defina um apelido se desejar e clique em **Adicionar botão à lista**.
4. Use **✎ Editar** em qualquer item para alterar fontes, apelido ou direções, arraste pela alça `⋮⋮` para reordenar ou agrupe botões em pastas.
5. Clique em **Salvar configurações** ou **Salvar e fechar** — o painel principal será atualizado na hora.

---

## Solução de problemas

- **A engrenagem não abre a janela de configurações (popup bloqueado):** dependendo da versão do OBS, o navegador embutido pode bloquear `window.open`. Nesse caso, o próprio painel exibirá um aviso com a URL de `config.html` e um botão **Copiar URL** — basta adicioná-la como uma 2ª Dock personalizada (ex.: `OBS Click - Config`) e deixá-la flutuante.
- **"Salvar e fechar" não fecha a janela de configurações:** o botão fecha automaticamente quando `config.html` foi aberto como popup pela engrenagem. Se você adicionou `config.html` como uma **2ª Dock nativa do OBS**, o Qt/CEF bloqueia o fechamento via JavaScript — feche a aba pelo **X** da própria dock após salvar.
- **O efeito Deslizar não aparece em uma fonte:**
  - Confirme que `obs-click.lua` está carregado em **Ferramentas > Scripts** e que o checkbox **Aplicar efeito Deslizar nas fontes** está marcado e salvo nas configurações.
  - Se você já tiver definido uma transição de Mostrar ou Ocultar manualmente direto na fonte do OBS, o plugin **não** irá sobrescrevê-la (remova a transição manual na fonte se quiser que o OBS Click assuma o controle).
  - Para depurar, ative **Ativar log de diagnóstico (Script Log)** nas propriedades do `obs-click.lua` em *Ferramentas > Scripts*.

---

## Licença

Distribuído sob a licença **GPL-2.0**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
