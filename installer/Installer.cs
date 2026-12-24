using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace ObsClickInstaller
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new InstallerForm());
        }
    }

    public class InstallerForm : Form
    {
        private TextBox txtPath;
        private Button btnBrowse;
        private CheckBox chkRegisterDock;
        private CheckBox chkShortcut;
        private Label lblObsWarn;
        private Button btnRecheckObs;
        private Button btnInstall;
        private Button btnClose;
        private Panel pnlResult;
        private TextBox txtDockUrl;
        private TextBox txtLuaPath;
        private Label lblStatus;

        private readonly Color BgColor = Color.FromArgb(28, 30, 36);
        private readonly Color SurfaceColor = Color.FromArgb(37, 40, 48);
        private readonly Color BorderColor = Color.FromArgb(58, 63, 75);
        private readonly Color TextColor = Color.FromArgb(230, 232, 238);
        private readonly Color MutedColor = Color.FromArgb(152, 160, 173);
        private readonly Color AccentBlue = Color.FromArgb(37, 99, 235);
        private readonly Color WarnBg = Color.FromArgb(62, 46, 20);
        private readonly Color OkColor = Color.FromArgb(34, 197, 94);

        public InstallerForm()
        {
            InitializeUi();
            CheckObsRunning();
        }

        private void InitializeUi()
        {
            this.Text = "OBS Click — Instalador v1.1.0";
            this.Size = new Size(620, 520);
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = BgColor;
            this.ForeColor = TextColor;
            this.Font = new Font("Segoe UI", 9.5f);

            // Header com logo
            Panel pnlHeader = new Panel();
            pnlHeader.Dock = DockStyle.Top;
            pnlHeader.Height = 82;
            pnlHeader.BackColor = Color.FromArgb(11, 15, 23);
            pnlHeader.Padding = new Padding(14, 10, 14, 10);

            PictureBox picLogo = new PictureBox();
            picLogo.Size = new Size(230, 60);
            picLogo.Location = new Point(14, 11);
            picLogo.SizeMode = PictureBoxSizeMode.Zoom;
            Image logoImg = LoadEmbeddedImage("obs_click_logo.jpg");
            if (logoImg != null) picLogo.Image = logoImg;
            pnlHeader.Controls.Add(picLogo);

            Label lblTitle = new Label();
            lblTitle.Text = "Instalador do OBS Click";
            lblTitle.Font = new Font("Segoe UI", 12.5f, FontStyle.Bold);
            lblTitle.ForeColor = TextColor;
            lblTitle.AutoSize = true;
            lblTitle.Location = new Point(256, 18);
            pnlHeader.Controls.Add(lblTitle);

            Label lblSub = new Label();
            lblSub.Text = "Painel de interruptores e efeito Deslizar para OBS Studio";
            lblSub.Font = new Font("Segoe UI", 8.5f);
            lblSub.ForeColor = MutedColor;
            lblSub.AutoSize = true;
            lblSub.Location = new Point(258, 44);
            pnlHeader.Controls.Add(lblSub);

            this.Controls.Add(pnlHeader);

            // Aviso OBS aberto
            lblObsWarn = new Label();
            lblObsWarn.Location = new Point(18, 94);
            lblObsWarn.Size = new Size(470, 34);
            lblObsWarn.BackColor = WarnBg;
            lblObsWarn.ForeColor = Color.FromArgb(252, 211, 77);
            lblObsWarn.Text = "  Aviso: o OBS Studio está aberto. Feche-o antes de instalar para registrar a dock.";
            lblObsWarn.TextAlign = ContentAlignment.MiddleLeft;
            lblObsWarn.Visible = false;
            this.Controls.Add(lblObsWarn);

            btnRecheckObs = new Button();
            btnRecheckObs.Location = new Point(494, 94);
            btnRecheckObs.Size = new Size(92, 34);
            btnRecheckObs.Text = "Verificar";
            btnRecheckObs.FlatStyle = FlatStyle.Flat;
            btnRecheckObs.BackColor = SurfaceColor;
            btnRecheckObs.ForeColor = TextColor;
            btnRecheckObs.FlatAppearance.BorderColor = BorderColor;
            btnRecheckObs.Visible = false;
            btnRecheckObs.Click += delegate { CheckObsRunning(); };
            this.Controls.Add(btnRecheckObs);

            // Pasta de destino
            Label lblPath = new Label();
            lblPath.Text = "Pasta de instalação:";
            lblPath.Location = new Point(18, 138);
            lblPath.AutoSize = true;
            this.Controls.Add(lblPath);

            txtPath = new TextBox();
            txtPath.Location = new Point(18, 160);
            txtPath.Size = new Size(470, 26);
            txtPath.BackColor = SurfaceColor;
            txtPath.ForeColor = TextColor;
            txtPath.BorderStyle = BorderStyle.FixedSingle;
            txtPath.Text = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "OBS-Click"
            );
            this.Controls.Add(txtPath);

            btnBrowse = new Button();
            btnBrowse.Location = new Point(494, 159);
            btnBrowse.Size = new Size(92, 26);
            btnBrowse.Text = "Procurar...";
            btnBrowse.FlatStyle = FlatStyle.Flat;
            btnBrowse.BackColor = SurfaceColor;
            btnBrowse.ForeColor = TextColor;
            btnBrowse.FlatAppearance.BorderColor = BorderColor;
            btnBrowse.Click += BtnBrowse_Click;
            this.Controls.Add(btnBrowse);

            // Opções
            chkRegisterDock = new CheckBox();
            chkRegisterDock.Text = "Cadastrar a dock \"OBS Click\" automaticamente no OBS Studio (cria backup)";
            chkRegisterDock.Location = new Point(18, 200);
            chkRegisterDock.Size = new Size(560, 22);
            chkRegisterDock.Checked = true;
            this.Controls.Add(chkRegisterDock);

            chkShortcut = new CheckBox();
            chkShortcut.Text = "Criar atalho na Área de Trabalho para abrir a pasta do plugin";
            chkShortcut.Location = new Point(18, 226);
            chkShortcut.Size = new Size(560, 22);
            chkShortcut.Checked = false;
            this.Controls.Add(chkShortcut);

            // Painel de resultado pós-instalação
            pnlResult = new Panel();
            pnlResult.Location = new Point(18, 258);
            pnlResult.Size = new Size(568, 158);
            pnlResult.BackColor = SurfaceColor;
            pnlResult.BorderStyle = BorderStyle.FixedSingle;
            pnlResult.Visible = false;

            lblStatus = new Label();
            lblStatus.Location = new Point(10, 8);
            lblStatus.Size = new Size(544, 24);
            lblStatus.ForeColor = OkColor;
            lblStatus.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            pnlResult.Controls.Add(lblStatus);

            Label lblUrlTitle = new Label();
            lblUrlTitle.Text = "URL da Dock (Docks > Docks de navegador personalizados):";
            lblUrlTitle.ForeColor = MutedColor;
            lblUrlTitle.Font = new Font("Segoe UI", 8.5f);
            lblUrlTitle.Location = new Point(10, 36);
            lblUrlTitle.AutoSize = true;
            pnlResult.Controls.Add(lblUrlTitle);

            txtDockUrl = new TextBox();
            txtDockUrl.Location = new Point(10, 54);
            txtDockUrl.Size = new Size(456, 23);
            txtDockUrl.ReadOnly = true;
            txtDockUrl.BackColor = BgColor;
            txtDockUrl.ForeColor = TextColor;
            txtDockUrl.BorderStyle = BorderStyle.FixedSingle;
            pnlResult.Controls.Add(txtDockUrl);

            Button btnCopyUrl = new Button();
            btnCopyUrl.Text = "Copiar URL";
            btnCopyUrl.Location = new Point(472, 53);
            btnCopyUrl.Size = new Size(84, 25);
            btnCopyUrl.FlatStyle = FlatStyle.Flat;
            btnCopyUrl.BackColor = BgColor;
            btnCopyUrl.ForeColor = TextColor;
            btnCopyUrl.FlatAppearance.BorderColor = BorderColor;
            btnCopyUrl.Click += delegate { CopyToClipboard(txtDockUrl.Text); };
            pnlResult.Controls.Add(btnCopyUrl);

            Label lblLuaTitle = new Label();
            lblLuaTitle.Text = "Script do efeito Deslizar (Ferramentas > Scripts > +):";
            lblLuaTitle.ForeColor = MutedColor;
            lblLuaTitle.Font = new Font("Segoe UI", 8.5f);
            lblLuaTitle.Location = new Point(10, 88);
            lblLuaTitle.AutoSize = true;
            pnlResult.Controls.Add(lblLuaTitle);

            txtLuaPath = new TextBox();
            txtLuaPath.Location = new Point(10, 106);
            txtLuaPath.Size = new Size(456, 23);
            txtLuaPath.ReadOnly = true;
            txtLuaPath.BackColor = BgColor;
            txtLuaPath.ForeColor = TextColor;
            txtLuaPath.BorderStyle = BorderStyle.FixedSingle;
            pnlResult.Controls.Add(txtLuaPath);

            Button btnCopyLua = new Button();
            btnCopyLua.Text = "Copiar";
            btnCopyLua.Location = new Point(472, 105);
            btnCopyLua.Size = new Size(84, 25);
            btnCopyLua.FlatStyle = FlatStyle.Flat;
            btnCopyLua.BackColor = BgColor;
            btnCopyLua.ForeColor = TextColor;
            btnCopyLua.FlatAppearance.BorderColor = BorderColor;
            btnCopyLua.Click += delegate { CopyToClipboard(txtLuaPath.Text); };
            pnlResult.Controls.Add(btnCopyLua);

            Label lblHint = new Label();
            lblHint.Text = "Lembre-se também de ativar o WebSocket em Ferramentas > Configurações do WebSocket no OBS.";
            lblHint.ForeColor = Color.FromArgb(125, 211, 252);
            lblHint.Font = new Font("Segoe UI", 8f);
            lblHint.Location = new Point(10, 134);
            lblHint.AutoSize = true;
            pnlResult.Controls.Add(lblHint);

            this.Controls.Add(pnlResult);

            // Botões inferiores
            btnInstall = new Button();
            btnInstall.Text = "Instalar OBS Click";
            btnInstall.Location = new Point(352, 432);
            btnInstall.Size = new Size(140, 34);
            btnInstall.FlatStyle = FlatStyle.Flat;
            btnInstall.BackColor = AccentBlue;
            btnInstall.ForeColor = Color.White;
            btnInstall.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            btnInstall.FlatAppearance.BorderSize = 0;
            btnInstall.Click += BtnInstall_Click;
            this.Controls.Add(btnInstall);

            btnClose = new Button();
            btnClose.Text = "Fechar";
            btnClose.Location = new Point(500, 432);
            btnClose.Size = new Size(86, 34);
            btnClose.FlatStyle = FlatStyle.Flat;
            btnClose.BackColor = SurfaceColor;
            btnClose.ForeColor = TextColor;
            btnClose.FlatAppearance.BorderColor = BorderColor;
            btnClose.Click += delegate { this.Close(); };
            this.Controls.Add(btnClose);
        }

        private Image LoadEmbeddedImage(string resourceName)
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream s = asm.GetManifestResourceStream(resourceName))
                {
                    if (s == null) return null;
                    return Image.FromStream(s);
                }
            }
            catch
            {
                return null;
            }
        }

        private void CopyToClipboard(string text)
        {
            try
            {
                if (!string.IsNullOrEmpty(text)) Clipboard.SetText(text);
            }
            catch { }
        }

        private bool IsObsRunning()
        {
            return Process.GetProcessesByName("obs64").Length > 0
                || Process.GetProcessesByName("obs32").Length > 0;
        }

        private void CheckObsRunning()
        {
            bool running = IsObsRunning();
            lblObsWarn.Visible = running;
            btnRecheckObs.Visible = running;
        }

        private void BtnBrowse_Click(object sender, EventArgs e)
        {
            using (FolderBrowserDialog dlg = new FolderBrowserDialog())
            {
                dlg.Description = "Escolha a pasta para instalar o OBS Click";
                dlg.SelectedPath = txtPath.Text;
                if (dlg.ShowDialog() == DialogResult.OK)
                {
                    txtPath.Text = Path.Combine(dlg.SelectedPath, "OBS-Click");
                }
            }
        }

        private void BtnInstall_Click(object sender, EventArgs e)
        {
            if (chkRegisterDock.Checked && IsObsRunning())
            {
                DialogResult res = MessageBox.Show(
                    "O OBS Studio ainda está aberto. Se continuar agora, o OBS pode sobrescrever a configuração da dock ao ser fechado.\n\nDeseja continuar mesmo assim?",
                    "OBS Studio em execução",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Warning
                );
                if (res != DialogResult.Yes) return;
            }

            string installDir = txtPath.Text.Trim();
            if (string.IsNullOrEmpty(installDir))
            {
                MessageBox.Show("Informe uma pasta de instalação válida.", "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }

            btnInstall.Enabled = false;
            try
            {
                Directory.CreateDirectory(installDir);
                ExtractPayload(installDir);

                string htmlPath = Path.Combine(installDir, "obs-click.html");
                string dockUrl = new Uri(htmlPath).AbsoluteUri;
                string luaPath = Path.Combine(installDir, "obs-click.lua");

                string dockMsg = "";
                if (chkRegisterDock.Checked)
                {
                    dockMsg = RegisterObsDock(dockUrl);
                }

                if (chkShortcut.Checked)
                {
                    CreateDesktopShortcut(installDir);
                }

                CreateUninstaller(installDir);

                txtDockUrl.Text = dockUrl;
                txtLuaPath.Text = luaPath;
                lblStatus.Text = "✓ OBS Click instalado com sucesso!" + dockMsg;
                pnlResult.Visible = true;
                btnInstall.Text = "Reinstalar";
                CheckObsRunning();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro durante a instalação:\n" + ex.Message, "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            finally
            {
                btnInstall.Enabled = true;
            }
        }

        private void ExtractPayload(string installDir)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream("obs_click_payload.zip"))
            {
                if (s == null) throw new Exception("Pacote interno não encontrado.");
                using (ZipArchive zip = new ZipArchive(s, ZipArchiveMode.Read))
                {
                    foreach (ZipArchiveEntry entry in zip.Entries)
                    {
                        if (string.IsNullOrEmpty(entry.Name)) continue;
                        string destPath = Path.GetFullPath(Path.Combine(installDir, entry.FullName));
                        string dir = Path.GetDirectoryName(destPath);
                        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                        entry.ExtractToFile(destPath, true);
                    }
                }
            }
        }

        private string RegisterObsDock(string dockUrl)
        {
            string obsDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                "obs-studio"
            );
            string userIni = Path.Combine(obsDir, "user.ini");
            string globalIni = Path.Combine(obsDir, "global.ini");
            string targetIni = File.Exists(userIni) ? userIni : (File.Exists(globalIni) ? globalIni : null);

            if (targetIni == null)
            {
                return " (OBS ainda não iniciado — adicione a URL abaixo manualmente)";
            }

            // Backup seguro
            File.Copy(targetIni, targetIni + ".obsclick.bak", true);

            List<string> lines = new List<string>(File.ReadAllLines(targetIni, new UTF8Encoding(false)));
            int sectionIdx = -1;
            int nextSectionIdx = lines.Count;
            int docksLineIdx = -1;

            for (int i = 0; i < lines.Count; i++)
            {
                string trimmed = lines[i].Trim();
                if (trimmed.StartsWith("[") && trimmed.EndsWith("]"))
                {
                    if (sectionIdx >= 0)
                    {
                        nextSectionIdx = i;
                        break;
                    }
                    if (string.Equals(trimmed, "[BasicWindow]", StringComparison.OrdinalIgnoreCase))
                    {
                        sectionIdx = i;
                    }
                }
                else if (sectionIdx >= 0 && trimmed.StartsWith("ExtraBrowserDocks=", StringComparison.OrdinalIgnoreCase))
                {
                    docksLineIdx = i;
                }
            }

            JavaScriptSerializer jss = new JavaScriptSerializer();
            List<Dictionary<string, object>> docks = new List<Dictionary<string, object>>();

            if (docksLineIdx >= 0)
            {
                string rawVal = lines[docksLineIdx].Substring("ExtraBrowserDocks=".Length).Trim();
                if (!string.IsNullOrEmpty(rawVal))
                {
                    try
                    {
                        List<Dictionary<string, object>> parsed = jss.Deserialize<List<Dictionary<string, object>>>(rawVal);
                        if (parsed != null) docks = parsed;
                    }
                    catch { }
                }
            }

            // Remove entrada antiga do mesmo plugin se existir
            for (int i = docks.Count - 1; i >= 0; i--)
            {
                object tObj;
                if (docks[i].TryGetValue("title", out tObj) && tObj != null)
                {
                    string title = tObj.ToString();
                    if (string.Equals(title, "OBS Click", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(title, "Interruptor", StringComparison.OrdinalIgnoreCase))
                    {
                        docks.RemoveAt(i);
                    }
                }
            }

            Dictionary<string, object> newDock = new Dictionary<string, object>();
            newDock["title"] = "OBS Click";
            newDock["url"] = dockUrl;
            newDock["uuid"] = Guid.NewGuid().ToString("D");
            docks.Add(newDock);

            string newLine = "ExtraBrowserDocks=" + jss.Serialize(docks);

            if (docksLineIdx >= 0)
            {
                lines[docksLineIdx] = newLine;
            }
            else if (sectionIdx >= 0)
            {
                lines.Insert(nextSectionIdx, newLine);
            }
            else
            {
                lines.Add("");
                lines.Add("[BasicWindow]");
                lines.Add(newLine);
            }

            File.WriteAllLines(targetIni, lines.ToArray(), new UTF8Encoding(false));
            return " Dock cadastrada no OBS.";
        }

        private void CreateDesktopShortcut(string installDir)
        {
            try
            {
                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string lnkPath = Path.Combine(desktop, "OBS Click.lnk");
                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                if (shellType == null) return;
                object shell = Activator.CreateInstance(shellType);
                object sc = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnkPath });
                sc.GetType().InvokeMember("TargetPath", BindingFlags.SetProperty, null, sc, new object[] { installDir });
                sc.GetType().InvokeMember("Description", BindingFlags.SetProperty, null, sc, new object[] { "Pasta do plugin OBS Click" });
                sc.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, sc, null);
            }
            catch { }
        }

        private void CreateUninstaller(string installDir)
        {
            string batPath = Path.Combine(installDir, "desinstalar.bat");
            string desktopLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "OBS Click.lnk");
            string bat = "@echo off\r\n"
                + "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\OBS-Click\" /f >nul 2>&1\r\n"
                + "if exist \"" + desktopLnk + "\" del /f /q \"" + desktopLnk + "\" >nul 2>&1\r\n"
                + "echo OBS Click desinstalado. Removendo pasta...\r\n"
                + "start /b \"\" cmd /c \"timeout /t 2 >nul & rmdir /s /q \"\"" + installDir + "\"\"\"\r\n";
            File.WriteAllText(batPath, bat, Encoding.Default);

            try
            {
                using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\OBS-Click"))
                {
                    if (key != null)
                    {
                        key.SetValue("DisplayName", "OBS Click Plugin");
                        key.SetValue("DisplayVersion", "1.1.0");
                        key.SetValue("Publisher", "LP-Dev52");
                        key.SetValue("InstallLocation", installDir);
                        key.SetValue("UninstallString", "\"" + batPath + "\"");
                        key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                        key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                    }
                }
            }
            catch { }
        }
    }
}
