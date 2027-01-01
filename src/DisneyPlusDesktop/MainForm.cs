using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace DisneyPlusDesktop;

internal sealed partial class MainForm : Form
{
    private const string HomeUrl = "https://www.disneyplus.com/";
    private const string AppTitle = "Disney+";
    private const string SettingsToken = "__DPD_SETTINGS__";
    private const string VersionToken = "__DPD_VERSION__";
    private const string AppToken = "__DPD_APP__";
    private const int MaxSettingsJsonLength = 4096;

    // System menu command ids (low 4 bits must be zero).
    private const int SysSettingsPage = 0x1090;
    private const int SysSettings = 0x1000;
    private const int SysWide = 0x1010;
    private const int SysFullscreen = 0x1020;
    private const int SysReload = 0x1030;
    private const int SysHome = 0x1040;
    private const int SysHelp = 0x1050;
    private const int SysCheckUpdates = 0x1060;
    private const int SysAutoUpdate = 0x1070;
    private const int SysAbout = 0x1080;

    // Automatic update checks: shortly after start, then once a day.
    private static readonly TimeSpan FirstUpdateCheck = TimeSpan.FromSeconds(20);
    private static readonly TimeSpan UpdateCheckInterval = TimeSpan.FromHours(24);

    private static readonly TimeSpan BrowserExitLimit = TimeSpan.FromSeconds(10);

    private static readonly string[] HiddenContextMenuItems =
        ["saveAs", "print", "createQrCode", "share", "webCapture", "openLinkInNewWindow"];

    private WebView2 _web;
    private readonly AppSettings _settings;
    private readonly string _startUrl;
    private readonly string _pageScriptTemplate;
    private readonly System.Windows.Forms.Timer _saveTimer = new() { Interval = 400 };

    private CoreWebView2Environment? _env;
    private string? _pageScriptId;
    private bool _wide;
    private bool _userFullscreen;
    private bool _isFullscreen;
    private bool _keptFullscreen; // _userFullscreen is only on until the player is in its own full screen again
    private Rectangle _restoreBounds;
    private FormWindowState _restoreState;
    private IntPtr _systemMenu;
    private string? _lastCommand;
    private long _lastCommandTicks;
    private readonly System.Windows.Forms.Timer _updateTimer = new() { Interval = (int)UpdateCheckInterval.TotalMilliseconds };
    private bool _updateBusy;
    private UpdateInfo? _pendingUpdate;
    private readonly PlayerSdk _playerSdk = new();
    private bool _drmKnown;     // the hardware DRM check of this browser process is done
    private bool _drmFound;     // and it found hardware DRM
    private bool _drmRestarted; // the browser process was already restarted for it
    private CancellationTokenSource _drmCheck = new();
    private bool _restarting;
    private int _browserRestarts;
    private bool _showEnvironment; // scroll to the environment check once the page is back
    private StartingMark.Stopped? _stopped4k = StartingMark.FindLeftBehind();
    private bool _browserGone;
    private string _intelGraphics = "";
    private string _screenName = ""; // the monitor this window is on
    private string _screenCard = ""; // and the graphics card it is connected to, or "" when Windows doesn't tell
    private string _startCard = "";  // the same when this browser process started
    // Displays change in several steps, and HDCP needs a moment after the last one.
    private readonly System.Windows.Forms.Timer _displayTimer = new() { Interval = 2500 };

    public MainForm(string? startUrl)
    {
        _settings = AppSettings.Load();
        _startUrl = startUrl ?? HomeUrl;
        _pageScriptTemplate = EmbeddedFiles.ReadText("player.js");
        _wide = _settings.Player?["wide"]?.GetValueKind() == JsonValueKind.True;
        _saveTimer.Tick += async (_, _) => await PersistPlayerSettingsAsync();
        _displayTimer.Tick += (_, _) =>
        {
            _displayTimer.Stop();
            CheckGraphicsCards();
            RunPageApi("displayChanged()");
        };

        Text = AppTitle;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.Black;
        MinimumSize = new Size(640, 400);
        KeyPreview = true;
        ApplySavedBounds();

        _web = CreateWebView();
        Controls.Add(_web);

        Shown += async (_, _) => await InitializeAsync();
        LocationChanged += (_, _) =>
        {
            if (IsHandleCreated && Screen.FromControl(this).DeviceName != _screenName)
                CheckGraphicsCards(); // on another monitor now, maybe one on the other graphics card
        };
    }

    private static WebView2 CreateWebView() => new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };

    public static bool IsDisneyHost(Uri uri)
    {
        if (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)
            return false;
        var host = uri.Host;
        return host == "disneyplus.com" || host.EndsWith(".disneyplus.com", StringComparison.OrdinalIgnoreCase);
    }

    private static void OpenExternal(Uri uri)
    {
        if (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeMailto)
            return;
        try
        {
            Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
        }
        catch (System.ComponentModel.Win32Exception)
        {
            // No default browser registered.
        }
    }

    // ------------------------------------------------------------------ startup

    private async Task InitializeAsync()
    {
        if (!await StartBrowserAsync(_startUrl))
            return;

        _updateTimer.Tick += async (_, _) => await CheckForUpdatesAsync(manual: false);
        _updateTimer.Start();
        await Task.Delay(Updater.TestVersion is null ? FirstUpdateCheck : TimeSpan.FromSeconds(5));
        await CheckForUpdatesAsync(manual: false);
    }

    /// <summary>Starts WebView2 in the current control and opens a page. False if it can't (the window then closes).</summary>
    private async Task<bool> StartBrowserAsync(string url)
    {
        CheckGraphicsCards();
        _startCard = _screenCard;
        try
        {
            _env = await CoreWebView2Environment.CreateAsync(null, AppPaths.UserData);
            await _web.EnsureCoreWebView2Async(_env);
        }
        catch (Exception ex)
        {
            if (IsDisposed)
                return false; // the window was closed meanwhile
            MessageBox.Show(this, Strings.StartFailed + "\n" + ex.Message, AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error,
                MessageBoxDefaultButton.Button1, Strings.BoxOptions);
            Close();
            return false;
        }

        var core = _web.CoreWebView2;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsPasswordAutosaveEnabled = true;
        core.Settings.IsGeneralAutofillEnabled = true;

        // The title bar always reads "Disney+" (set in the constructor), not the changing page title.
        core.ContainsFullScreenElementChanged += (_, _) =>
        {
            if (_keptFullscreen && core.ContainsFullScreenElement)
                _userFullscreen = _keptFullscreen = false; // the player has its own again
            UpdateFullscreen();
        };
        core.NewWindowRequested += OnNewWindowRequested;
        core.WebMessageReceived += OnWebMessageReceived;
        core.ContextMenuRequested += OnContextMenuRequested;
        core.ProcessFailed += OnProcessFailed;
        core.NavigationCompleted += OnNavigationCompleted;

        core.SourceChanged += (_, _) => ShowPendingUpdate();
        _playerSdk.Attach(core, _env!);

        _pageScriptId = await core.AddScriptToExecuteOnDocumentCreatedAsync(BuildPageScript());
        core.Navigate(url);
        _ = CheckHardwareDrmAsync(_env!);
        return true;
    }

    // ------------------------------------------------------------------ hardware DRM check
    //
    // The browser looks for hardware DRM once and keeps the answer until its process ends, a wrong "not supported" too
    // (Issue #12). So the app asks first, the safe way (HardwareDrm.cs), and Disney+ pages wait for that. If the answer is
    // still no, only a new browser process looks again: the app starts one by itself once per launch, and whenever
    // "Check again" is chosen on the Settings page.

    private async Task CheckHardwareDrmAsync(CoreWebView2Environment env)
    {
        var answer = await HardwareDrm.AskAsync(env, Handle, _drmCheck.Token);
        if (IsDisposed || env != _env)
            return; // closed, or a new browser process has its own check
        if (answer is { } drm)
        {
            var pc = $"{drm.Gpu} | WebView2 {env.BrowserVersionString}";
            if (drm.Found)
            {
                RememberNoHardwareDrm(null);
            }
            else if (_drmRestarted)
            {
                RememberNoHardwareDrm(pc); // not in a new browser process either
            }
            else if (_settings.NoHardwareDrm != pc && !IsWatching() && CanRestartBrowser())
            {
                _drmRestarted = true;
                await RestartBrowserAsync();
                return;
            }
        }
        _drmFound = answer is { Found: true };
        _drmKnown = true;
        RunPageApi("hardwareDrmKnown()");
    }

    /// <summary>In the player, unless the app was opened on that video just now.</summary>
    private bool IsWatching() => IsInPlayer() && _web.CoreWebView2?.Source != _startUrl;

    /// <summary>
    /// From the page: "known?" (is our check done?), "recheck" ("Check again" was chosen), or the result of its own
    /// environment check ({ ok, stay }).
    /// </summary>
    private void OnHardwareDrm(JsonElement drm)
    {
        if (drm.ValueKind == JsonValueKind.String)
        {
            switch (drm.GetString())
            {
                case "known?" when _drmKnown:
                    RunPageApi("hardwareDrmKnown()");
                    break;
                case "recheck" when CanRestartBrowser():
                    _drmRestarted = true;
                    _showEnvironment = true;
                    BeginInvoke(() => { _ = RestartBrowserAsync(); });
                    break;
                case "recheck":
                    RunPageApi("checkEnvironment()");
                    break;
            }
            return;
        }
        // The page was told "not supported" although the browser has found hardware DRM: a new browser process helps too.
        if (_drmFound && !_drmRestarted && drm.ValueKind == JsonValueKind.Object &&
            drm.TryGetProperty("ok", out var ok) && ok.ValueKind == JsonValueKind.False &&
            drm.TryGetProperty("stay", out var stay) && stay.ValueKind == JsonValueKind.False && CanRestartBrowser())
        {
            _drmRestarted = true;
            BeginInvoke(() => { _ = RestartBrowserAsync(); });
        }
    }

    private void RememberNoHardwareDrm(string? pc)
    {
        if (_settings.NoHardwareDrm == pc)
            return;
        _settings.NoHardwareDrm = pc;
        _settings.Save();
    }

    /// <summary>Not while another window of the app is open: they share the browser process, so it would keep running.</summary>
    private bool CanRestartBrowser()
    {
        if (_restarting || _web.CoreWebView2 is null)
            return false;
        using var self = Process.GetCurrentProcess();
        var copies = Process.GetProcessesByName(self.ProcessName);
        try
        {
            return copies.Count(p => p.SessionId == self.SessionId) <= 1;
        }
        finally
        {
            foreach (var p in copies)
                p.Dispose();
        }
    }

    /// <summary>Ends the browser process and opens the current page in a new one. The sign-in is kept (same profile).</summary>
    private async Task RestartBrowserAsync()
    {
        if (_restarting || IsDisposed || _env is not { } env || _web.CoreWebView2 is not { } core)
            return;
        _restarting = true;
        try
        {
            var url = Uri.TryCreate(core.Source, UriKind.Absolute, out var page) && IsDisneyHost(page) ? page.AbsoluteUri : _startUrl;
            if (_saveTimer.Enabled)
            {
                _saveTimer.Stop();
                _settings.Save();
            }
            bool focused = ContainsFocus;
            var exited = new TaskCompletionSource();
            env.BrowserProcessExited += (_, _) => exited.TrySetResult();
            core.ProcessFailed -= OnProcessFailed;

            _drmCheck.Cancel();
            _drmCheck = new CancellationTokenSource();
            _drmKnown = _drmFound = false;
            var old = _web;
            _pageScriptId = null;
            _web = CreateWebView();
            Controls.Remove(old);
            old.Dispose();
            Controls.Add(_web);
            UpdateFullscreen(); // the player's own fullscreen ended with its page

            await Task.WhenAny(exited.Task, Task.Delay(BrowserExitLimit));
            if (IsDisposed)
                return;
            _browserRestarts++;
            if (await StartBrowserAsync(url) && focused)
                _web.Focus();
        }
        finally
        {
            _restarting = false;
        }
    }

    /// <summary>player.js with the saved settings and the app version baked in (re-registered whenever they change).</summary>
    private string BuildPageScript() =>
        _pageScriptTemplate
            .Replace(SettingsToken, _settings.Player?.ToJsonString() ?? "null")
            .Replace(VersionToken, JsonSerializer.Serialize(AppVersion.Display))
            .Replace(AppToken, AppStateJson());

    /// <summary>The window's own settings that Disney+'s Settings page shows (see setAppState in player.js), how often the
    /// browser process was restarted for the hardware DRM check (for diagnostics), whether the PC has Intel graphics that
    /// this window isn't shown by, the graphics card that shows it, and a 4K HDR start that stopped the PC.</summary>
    private string AppStateJson() =>
        JsonSerializer.Serialize(new
        {
            autoUpdate = _settings.AutoUpdate,
            browserRestarts = _browserRestarts,
            intelGraphics = _intelGraphics,
            screenCard = _screenCard,
            startCard = _startCard,
            stopped4k = _stopped4k is { } stopped ? new { gpu = stopped.Gpu, at = stopped.At, card = stopped.Card } : null,
        });

    /// <summary>
    /// The graphics card of the monitor this window is on: hardware DRM runs there, whichever card the browser draws on.
    /// And whether the PC has integrated Intel graphics: "used" for that monitor, "unused", or "". Disney+'s 4K HDR is known
    /// to play on them, but only on a monitor connected to them. (Arc A and B are graphics cards.)
    /// </summary>
    private void CheckGraphicsCards()
    {
        var outputs = Native.DisplayOutputs();
        _screenName = Screen.FromControl(this).DeviceName;
        var card = outputs.Find(o => o.Output == _screenName).Card ?? "";
        var intel = outputs.FindAll(o => o.Card.Contains("Intel", StringComparison.OrdinalIgnoreCase) && !IntelCard().IsMatch(o.Card));
        var found = intel.Count == 0 ? "" : intel.Exists(o => o.Output == _screenName) ? "used" : "unused";
        if (found == _intelGraphics && card == _screenCard)
            return;
        _intelGraphics = found;
        _screenCard = card;
        if (_pageScriptId is null)
            return; // the page script isn't built yet
        RunPageApi($"setAppState({AppStateJson()})");
        _saveTimer.Stop();
        _saveTimer.Start(); // re-registers the page script with the new value
    }

    [GeneratedRegex(@"Arc\S* (?:Pro )?[AB]\d", RegexOptions.IgnoreCase)]
    private static partial Regex IntelCard();

    /// <summary>Auto update changed (window menu or the Settings page): save it and keep the page and menu in step.</summary>
    private void SetAutoUpdate(bool on)
    {
        _settings.AutoUpdate = on;
        UpdateSystemMenuChecks();
        RunPageApi($"setAppState({AppStateJson()})");
        _saveTimer.Stop();
        _saveTimer.Start(); // saves and re-registers the page script with the new value
    }

    private async Task PersistPlayerSettingsAsync()
    {
        _saveTimer.Stop();
        _settings.Save();

        var core = _web.CoreWebView2;
        if (core is null || _restarting)
            return; // a restarting browser gets the latest settings anyway
        // New documents (reloads, new tabs of the SPA) start with the latest settings.
        if (_pageScriptId is not null)
            core.RemoveScriptToExecuteOnDocumentCreated(_pageScriptId);
        _pageScriptId = await core.AddScriptToExecuteOnDocumentCreatedAsync(BuildPageScript());
    }

    private void OnNavigationCompleted(object? sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        var core = _web.CoreWebView2;
        if (core.Source == "about:blank")
        {
            core.Navigate(_startUrl);
            return;
        }
        if (_showEnvironment && e.IsSuccess)
        {
            _showEnvironment = false;
            if (Uri.TryCreate(core.Source, UriKind.Absolute, out var page) && page.AbsolutePath.TrimEnd('/').EndsWith("/app-settings"))
                RunPageApi("openSettingsPage('env')");
        }
        if (!e.IsSuccess || _settings.HintShown ||
            !Uri.TryCreate(core.Source, UriKind.Absolute, out var source) || !IsDisneyHost(source))
            return;
        _settings.HintShown = true;
        _settings.Save();
        RunPageApi("showHelp(9000)");
    }

    // ------------------------------------------------------------------ commands

    private void RunCommand(string? command)
    {
        // The same key can reach us from both the page script and WinForms key handling.
        long now = Environment.TickCount64;
        if (command == _lastCommand && now - _lastCommandTicks < 300)
            return;
        _lastCommand = command;
        _lastCommandTicks = now;

        switch (command)
        {
            case "settingsPage": OpenSettingsPage(); break;
            case "settings": RunPageApi("toggleSettings()"); break;
            case "wide": RunPageApi("toggleWide()"); break;
            case "fullscreen": ToggleFullscreen(); break;
            case "help": RunPageApi("showHelp()"); break;
            case "reload": _web.CoreWebView2?.Reload(); break;
            case "home": _web.CoreWebView2?.Navigate(HomeUrl); break;
            case "checkUpdates": _ = CheckForUpdatesAsync(manual: true); break;
            case "autoUpdate": SetAutoUpdate(!_settings.AutoUpdate); break;
            case "about": ShowAbout(); break;
        }
    }

    /// <summary>Disney+'s Settings page, which holds the app's settings too (player.js adds them there).</summary>
    private void OpenSettingsPage()
    {
        var core = _web.CoreWebView2;
        if (core is null)
            return;
        if (Uri.TryCreate(core.Source, UriKind.Absolute, out var source) && IsDisneyHost(source))
            RunPageApi("openSettingsPage()");
        else
            core.Navigate(HomeUrl + "app-settings");
    }

    // ------------------------------------------------------------------ version and updates

    private void ShowAbout()
    {
        var project = new TaskDialogButton(Strings.ProjectPage);
        var page = new TaskDialogPage
        {
            Caption = Strings.MenuAbout,
            Heading = "Disney+ Desktop",
            Text = Strings.EvenLines(Strings.VersionLine(AppVersion.Display) + "\n\n" + Strings.AboutDescription),
            SizeToContent = true,
            Icon = Icon is null ? TaskDialogIcon.Information : new TaskDialogIcon(Icon),
            Buttons = { project, TaskDialogButton.OK },
            AllowCancel = true, // Esc / the close button work
            RightToLeftLayout = Strings.RightToLeft,
        };
        if (TaskDialog.ShowDialog(this, page) == project)
            OpenExternal(new Uri(Updater.ProjectPage));
    }

    private void ShowMessage(string text, TaskDialogIcon icon) =>
        TaskDialog.ShowDialog(this, new TaskDialogPage
        {
            Caption = "Disney+ Desktop",
            Text = Strings.EvenLines(text),
            SizeToContent = true,
            Icon = icon,
            Buttons = { TaskDialogButton.OK },
            AllowCancel = true, // Esc / the close button work
            RightToLeftLayout = Strings.RightToLeft,
        });

    private bool IsInPlayer() =>
        Uri.TryCreate(_web.CoreWebView2?.Source, UriKind.Absolute, out var uri) &&
        (uri.AbsolutePath.Contains("/play/", StringComparison.OrdinalIgnoreCase) ||
         uri.AbsolutePath.Contains("/video/", StringComparison.OrdinalIgnoreCase));

    /// <summary>Checks GitHub for a newer release. Automatic checks never interrupt a video: they wait until the player is left.</summary>
    private async Task CheckForUpdatesAsync(bool manual)
    {
        if (_updateBusy || (!manual && !_settings.AutoUpdate && Updater.TestVersion is null))
            return;
        _updateBusy = true;
        try
        {
            UpdateInfo? update;
            try
            {
                update = await Updater.CheckAsync(CancellationToken.None);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException
                                           or KeyNotFoundException or InvalidOperationException)
            {
                if (manual)
                    ShowMessage(Strings.CheckFailed, TaskDialogIcon.Warning);
                return;
            }

            if (update is null)
            {
                if (manual)
                    ShowMessage(Strings.UpToDate(AppVersion.Format(Updater.Running)), TaskDialogIcon.Information);
                return;
            }
            if (!manual && IsInPlayer())
            {
                _pendingUpdate = update;
                return;
            }
            OfferUpdate(update);
        }
        finally
        {
            _updateBusy = false;
        }
    }

    private void ShowPendingUpdate()
    {
        if (_pendingUpdate is not { } update || IsInPlayer() || _updateBusy)
            return;
        _pendingUpdate = null;
        BeginInvoke(() => OfferUpdate(update));
    }

    /// <summary>Asks to update; installed copies then download, check and install the update and restart.</summary>
    private void OfferUpdate(UpdateInfo update)
    {
        var current = AppVersion.Format(Updater.Running);
        if (!Updater.IsInstalled || update.InstallerUrl is null)
        {
            var open = new TaskDialogButton(Strings.DownloadPage);
            var portable = new TaskDialogPage
            {
                Caption = "Disney+ Desktop",
                Heading = Strings.UpdateTitle(update.Display),
                Text = Strings.EvenLines(Strings.UpdatePortable(current)),
                SizeToContent = true,
                Icon = TaskDialogIcon.Information,
                Buttons = { open, new TaskDialogButton(Strings.Later) },
                DefaultButton = open,
                AllowCancel = true, // Esc / the close button work
            RightToLeftLayout = Strings.RightToLeft,
            };
            if (TaskDialog.ShowDialog(this, portable) == open)
                OpenExternal(new Uri(update.PageUrl));
            return;
        }

        string? installer = null;
        Exception? error = null;
        bool cancelled = false;
        using var cts = new CancellationTokenSource();
        var bar = new TaskDialogProgressBar { Minimum = 0, Maximum = 100 };
        var cancel = TaskDialogButton.Cancel;
        cancel.Click += (_, _) => { cancelled = true; cts.Cancel(); };
        var downloading = new TaskDialogPage
        {
            Caption = "Disney+ Desktop",
            Heading = Strings.Downloading,
            Text = Strings.UpdateTitle(update.Display),
            ProgressBar = bar,
            Buttons = { cancel },
            AllowCancel = true, // Esc / the close button work
            RightToLeftLayout = Strings.RightToLeft,
        };
        downloading.Created += async (_, _) =>
        {
            try
            {
                installer = await Updater.DownloadInstallerAsync(update,
                    new Progress<double>(p => bar.Value = (int)Math.Clamp(p * 100, 0, 100)), cts.Token);
            }
            catch (Exception ex)
            {
                error = ex;
            }
            downloading.BoundDialog?.Close();
        };

        var updateNow = new TaskDialogButton(Strings.UpdateNow) { AllowCloseDialog = false };
        var prompt = new TaskDialogPage
        {
            Caption = "Disney+ Desktop",
            Heading = Strings.UpdateTitle(update.Display),
            Text = Strings.EvenLines(Strings.UpdateInstalled(current)),
            SizeToContent = true,
            Icon = TaskDialogIcon.Information,
            Buttons = { updateNow, new TaskDialogButton(Strings.Later) },
            DefaultButton = updateNow,
            AllowCancel = true, // Esc / the close button work
            RightToLeftLayout = Strings.RightToLeft,
        };
        updateNow.Click += (_, _) => prompt.Navigate(downloading);

        TaskDialog.ShowDialog(this, prompt);
        if (installer is null)
            cts.Cancel(); // closed before the download finished: stop it
        if (cancelled || installer is null)
        {
            if (!cancelled && error is not null and not OperationCanceledException)
                ShowMessage($"{Strings.UpdateFailed}\n{error.Message}", TaskDialogIcon.Error);
            return;
        }

        try
        {
            Updater.StartInstaller(installer);
        }
        catch (Exception ex) when (ex is System.ComponentModel.Win32Exception or InvalidOperationException)
        {
            // E.g. the elevation prompt for an all-users install was declined.
            ShowMessage($"{Strings.UpdateFailed}\n{ex.Message}", TaskDialogIcon.Error);
            return;
        }
        Close();
    }

    private void RunPageApi(string call) =>
        _ = _web.CoreWebView2?.ExecuteScriptAsync($"window.__dpd && window.__dpd.{call}");

    private void ToggleFullscreen()
    {
        var core = _web.CoreWebView2;
        _keptFullscreen = false;
        if (core is not null && core.ContainsFullScreenElement)
        {
            // Leave the player's own fullscreen; ContainsFullScreenElementChanged restores the window.
            _userFullscreen = false;
            _ = core.ExecuteScriptAsync("document.exitFullscreen && document.exitFullscreen()");
            return;
        }
        _userFullscreen = !_userFullscreen;
        UpdateFullscreen();
    }

    /// <summary>The player's page is loaded again while it is in full screen (see keepFullscreen in player.js).</summary>
    private void KeepFullscreen(string? step)
    {
        switch (step)
        {
            case "keep" when !_userFullscreen:
                _userFullscreen = _keptFullscreen = true;
                UpdateFullscreen();
                break;
            case "again" when _keptFullscreen:
                // Counts as a click of the viewer, without which a page can't enter full screen.
                _ = _web.CoreWebView2?.CallDevToolsProtocolMethodAsync("Runtime.evaluate",
                    """{"expression":"window.__dpd && window.__dpd.enterFullscreen()","userGesture":true}""");
                break;
            case "end" when _keptFullscreen:
                _userFullscreen = _keptFullscreen = false;
                UpdateFullscreen();
                break;
        }
    }

    private void UpdateFullscreen()
    {
        bool want = _userFullscreen || (_web.CoreWebView2?.ContainsFullScreenElement ?? false);
        if (want == _isFullscreen)
            return;
        _isFullscreen = want;

        SuspendLayout();
        if (want)
        {
            _restoreState = WindowState;
            _restoreBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            if (WindowState != FormWindowState.Normal)
                WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = Screen.FromControl(this).Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = _restoreBounds;
            WindowState = _restoreState == FormWindowState.Minimized ? FormWindowState.Normal : _restoreState;
        }
        ResumeLayout();
        UpdateSystemMenuChecks();
    }

    // ------------------------------------------------------------------ WebView2 events

    private void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!Uri.TryCreate(e.Source, UriKind.Absolute, out var source) || !IsDisneyHost(source))
            return;
        try
        {
            using var doc = JsonDocument.Parse(e.WebMessageAsJson);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
                return;

            if (root.TryGetProperty("cmd", out var cmd) && cmd.ValueKind == JsonValueKind.String)
            {
                RunCommand(cmd.GetString());
            }
            else if (root.TryGetProperty("settings", out var player) && player.ValueKind == JsonValueKind.Object)
            {
                var json = player.GetRawText();
                if (json.Length <= MaxSettingsJsonLength && JsonNode.Parse(json) is JsonObject obj)
                {
                    _settings.Player = obj;
                    _saveTimer.Stop();
                    _saveTimer.Start();
                }
            }
            else if (root.TryGetProperty("state", out var state) && state.ValueKind == JsonValueKind.Object &&
                     state.TryGetProperty("wide", out var wide))
            {
                _wide = wide.ValueKind == JsonValueKind.True;
                UpdateSystemMenuChecks();
            }
            else if (root.TryGetProperty("playerSdk", out var sdk) && sdk.ValueKind == JsonValueKind.String &&
                     sdk.GetString() == "noHq" && _web.CoreWebView2 is { } core)
            {
                // This page's player can't play high quality here: reload it with an older one, if any.
                _playerSdk.NextOlder(core);
            }
            else if (root.TryGetProperty("playerSdkScript", out var script) && script.ValueKind == JsonValueKind.String &&
                     _web.CoreWebView2 is { } page)
            {
                // A playback SDK script the player loaded, on a PC that plays high quality: see whether it can.
                _ = _playerSdk.CheckScriptAsync(page, script.GetString()!);
            }
            else if (root.TryGetProperty("starting4k", out var starting))
            {
                // A 4K HDR video is starting on this graphics card, or (null) that is over.
                if (starting.ValueKind == JsonValueKind.String)
                    StartingMark.Set(starting.GetString()!, _screenCard);
                else
                    StartingMark.Clear();
            }
            else if (root.TryGetProperty("stopped4k", out _))
            {
                StartingMark.ForgetLeftBehind();
                if (_stopped4k is not null)
                {
                    _stopped4k = null;
                    _saveTimer.Stop();
                    _saveTimer.Start(); // the next pages aren't told again
                }
            }
            else if (root.TryGetProperty("fullscreen", out var fullscreen) && fullscreen.ValueKind == JsonValueKind.String)
            {
                KeepFullscreen(fullscreen.GetString());
            }
            else if (root.TryGetProperty("sound", out _))
            {
                _ = TellSoundOutputAsync();
            }
            else if (root.TryGetProperty("drm", out var drm))
            {
                OnHardwareDrm(drm);
            }
            else if (root.TryGetProperty("app", out var app) && app.ValueKind == JsonValueKind.Object &&
                     app.TryGetProperty("autoUpdate", out var autoUpdate) &&
                     autoUpdate.ValueKind is JsonValueKind.True or JsonValueKind.False)
            {
                SetAutoUpdate(autoUpdate.ValueKind == JsonValueKind.True);
            }
        }
        catch (JsonException)
        {
            // Ignore malformed messages.
        }
    }

    private async Task TellSoundOutputAsync()
    {
        var kind = await Task.Run(SoundOutput.Kind);
        if (!IsDisposed)
            RunPageApi($"soundOutput('{kind}')");
    }

    private void OnNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        e.Handled = true;
        if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var uri))
            return;
        if (IsDisneyHost(uri))
            _web.CoreWebView2.Navigate(uri.AbsoluteUri);
        else
            OpenExternal(uri);
    }

    private void OnContextMenuRequested(object? sender, CoreWebView2ContextMenuRequestedEventArgs e)
    {
        if (_env is null)
            return;

        var items = e.MenuItems;
        for (int i = items.Count - 1; i >= 0; i--)
        {
            if (HiddenContextMenuItems.Contains(items[i].Name))
                items.RemoveAt(i);
        }

        var custom = new List<CoreWebView2ContextMenuItem>
        {
            MenuItem(Strings.MenuSettingsPage, CoreWebView2ContextMenuItemKind.Command, false, "settingsPage"),
            MenuItem($"{Strings.MenuStyle}  (Ctrl+Shift+S)", CoreWebView2ContextMenuItemKind.Command, false, "settings"),
            MenuItem($"{Strings.MenuWide}  (Ctrl+Shift+W)", CoreWebView2ContextMenuItemKind.CheckBox, _wide, "wide"),
            MenuItem($"{(_isFullscreen ? Strings.MenuExitFullscreen : Strings.MenuFullscreen)}  (F11)", CoreWebView2ContextMenuItemKind.Command, false, "fullscreen"),
            _env.CreateContextMenuItem("", null, CoreWebView2ContextMenuItemKind.Separator),
        };
        for (int i = custom.Count - 1; i >= 0; i--)
            items.Insert(0, custom[i]);
    }

    private CoreWebView2ContextMenuItem MenuItem(string label, CoreWebView2ContextMenuItemKind kind, bool isChecked, string command)
    {
        var item = _env!.CreateContextMenuItem(label, null, kind);
        if (kind == CoreWebView2ContextMenuItemKind.CheckBox)
            item.IsChecked = isChecked;
        item.CustomItemSelected += (_, _) => BeginInvoke(() => RunCommand(command));
        return item;
    }

    private void OnProcessFailed(object? sender, CoreWebView2ProcessFailedEventArgs e)
    {
        switch (e.ProcessFailedKind)
        {
            case CoreWebView2ProcessFailedKind.BrowserProcessExited:
                _browserGone = true;
                MessageBox.Show(this, Strings.Crashed, AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error,
                    MessageBoxDefaultButton.Button1, Strings.BoxOptions);
                Close();
                break;
            case CoreWebView2ProcessFailedKind.RenderProcessExited:
                _web.CoreWebView2?.Reload();
                break;
            case CoreWebView2ProcessFailedKind.GpuProcessExited:
                // WebView2 restarts it by itself, but hardware DRM may not recover until the app restarts.
                RunPageApi("reportGpuCrash()");
                break;
        }
    }

    // ------------------------------------------------------------------ window chrome

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        Native.UseDarkTitleBar(Handle);

        _systemMenu = Native.GetSystemMenu(Handle, false);
        if (_systemMenu == IntPtr.Zero)
            return;
        Native.AppendMenu(_systemMenu, Native.MF_SEPARATOR, 0, null);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysSettingsPage, Strings.MenuSettingsPage);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysSettings, $"{Strings.MenuStyle}\tCtrl+Shift+S");
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysWide, $"{Strings.MenuWide}\tCtrl+Shift+W");
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysFullscreen, $"{Strings.MenuFullscreen}\tF11");
        Native.AppendMenu(_systemMenu, Native.MF_SEPARATOR, 0, null);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysReload, $"{Strings.MenuReload}\tF5");
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysHome, Strings.MenuHome);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysHelp, $"{Strings.MenuHelp}\tF1");
        Native.AppendMenu(_systemMenu, Native.MF_SEPARATOR, 0, null);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysCheckUpdates, Strings.MenuCheckUpdates);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysAutoUpdate, Strings.MenuAutoUpdate);
        Native.AppendMenu(_systemMenu, Native.MF_STRING, SysAbout, Strings.MenuAbout);
        UpdateSystemMenuChecks();
    }

    private void UpdateSystemMenuChecks()
    {
        if (_systemMenu == IntPtr.Zero)
            return;
        Native.CheckMenuItem(_systemMenu, SysWide, Native.MF_BYCOMMAND | (_wide ? Native.MF_CHECKED : Native.MF_UNCHECKED));
        Native.CheckMenuItem(_systemMenu, SysFullscreen, Native.MF_BYCOMMAND | (_isFullscreen ? Native.MF_CHECKED : Native.MF_UNCHECKED));
        Native.CheckMenuItem(_systemMenu, SysAutoUpdate, Native.MF_BYCOMMAND | (_settings.AutoUpdate ? Native.MF_CHECKED : Native.MF_UNCHECKED));
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == Native.WM_SYSCOMMAND)
        {
            string? command = (int)(m.WParam.ToInt64() & 0xFFF0) switch
            {
                SysSettingsPage => "settingsPage",
                SysSettings => "settings",
                SysWide => "wide",
                SysFullscreen => "fullscreen",
                SysReload => "reload",
                SysHome => "home",
                SysHelp => "help",
                SysCheckUpdates => "checkUpdates",
                SysAutoUpdate => "autoUpdate",
                SysAbout => "about",
                _ => null,
            };
            if (command is not null)
            {
                RunCommand(command);
                return;
            }
        }
        base.WndProc(ref m);
        if (m.Msg == Native.WM_DISPLAYCHANGE)
        {
            CheckGraphicsCards();
            _displayTimer.Stop();
            _displayTimer.Start();
        }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        string? command = keyData switch
        {
            Keys.F11 => "fullscreen",
            Keys.F1 => "help",
            Keys.Control | Keys.Shift | Keys.W => "wide",
            Keys.Control | Keys.Shift | Keys.S => "settings",
            _ => null,
        };
        if (command is null)
            return base.ProcessCmdKey(ref msg, keyData);
        RunCommand(command);
        return true;
    }

    // ------------------------------------------------------------------ window position

    private void ApplySavedBounds()
    {
        StartPosition = FormStartPosition.Manual;
        var saved = _settings.Bounds is { Length: 4 } b ? new Rectangle(b[0], b[1], b[2], b[3]) : Rectangle.Empty;
        bool visible = saved.Width >= 640 && saved.Height >= 400 &&
                       Screen.AllScreens.Any(s => s.WorkingArea.IntersectsWith(saved));
        if (visible)
        {
            Bounds = saved;
        }
        else
        {
            var area = Screen.PrimaryScreen?.WorkingArea ?? new Rectangle(0, 0, 1600, 900);
            var size = new Size(Math.Min(LogicalToDeviceUnits(1280), area.Width - 80),
                Math.Min(LogicalToDeviceUnits(760), area.Height - 80));
            Bounds = new Rectangle(area.Left + (area.Width - size.Width) / 2, area.Top + (area.Height - size.Height) / 2,
                size.Width, size.Height);
        }
        if (_settings.Maximized)
            WindowState = FormWindowState.Maximized;
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        _saveTimer.Stop();
        _updateTimer.Stop();
        _displayTimer.Stop();
        if (!_browserGone) // that may have been 4K HDR starting
            StartingMark.Clear();
        var bounds = _isFullscreen ? _restoreBounds : WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
        var state = _isFullscreen ? _restoreState : WindowState;
        _settings.Bounds = [bounds.X, bounds.Y, bounds.Width, bounds.Height];
        _settings.Maximized = state == FormWindowState.Maximized;
        _settings.Save();
        base.OnFormClosing(e);
    }
}
