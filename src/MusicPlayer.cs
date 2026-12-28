// Music Player - the app window.
//
// Hosts Apple's web player (music.apple.com) in a WebView2 control and injects
// the skin from app\ui\player.css + app\ui\player.js into it. The page talks
// back with small "verb|arg|arg" messages (theme colours, compact size, ...).
//
// Built by build.ps1 with the C# compiler that ships with Windows, so this file
// sticks to C# 5 syntax (no string interpolation, no ?. operator, etc).

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Music Player")]
[assembly: AssemblyProduct("Music Player")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace MusicPlayerApp
{
    internal sealed class Options
    {
        public string Url = "https://music.apple.com/library/all-playlists/";
        public string DataDir;      // --data-dir : use another profile folder
        public string Capture;      // --capture  : save a PNG of the page, then exit
        public string Script;       // --script   : JS file to run before the capture
        public string Result;       // --result   : file that receives window.__mpResult
        public int Delay = 6000;    // --delay    : ms to wait after the page loads
        public int Settle = 2500;   // --settle   : ms to wait after the script ran
        public int Width, Height;   // --size     : starting client size
        public string DiscordPipe;  // --discord-pipe : (test runs) a stand-in for Discord's pipe; without it a test run never talks to Discord

        // Any of the test switches makes this a throw-away run: muted, no saved
        // window position, and it does not count as "the" running instance.
        public bool IsTestRun { get { return DataDir != null || Capture != null || Script != null; } }

        public static Options Parse(string[] a)
        {
            var o = new Options();
            for (int i = 0; i < a.Length; i++)
            {
                string next = i + 1 < a.Length ? a[i + 1] : null;
                int n;
                switch (a[i])
                {
                    case "--url":      if (next != null) { o.Url = next; i++; } break;
                    case "--data-dir": if (next != null) { o.DataDir = next; i++; } break;
                    case "--capture":  if (next != null) { o.Capture = next; i++; } break;
                    case "--script":   if (next != null) { o.Script = next; i++; } break;
                    case "--result":   if (next != null) { o.Result = next; i++; } break;
                    case "--discord-pipe": if (next != null) { o.DiscordPipe = next; i++; } break;
                    case "--size":     // WxH client size in pixels, for test captures
                        if (next != null)
                        {
                            string[] wh = next.Split('x');
                            int w, hgt;
                            if (wh.Length == 2 && int.TryParse(wh[0], out w) && int.TryParse(wh[1], out hgt))
                            {
                                o.Width = w;
                                o.Height = hgt;
                            }
                            i++;
                        }
                        break;
                    case "--delay":    if (next != null && int.TryParse(next, out n)) { o.Delay = n; i++; } break;
                    case "--settle":   if (next != null && int.TryParse(next, out n)) { o.Settle = n; i++; } break;
                }
            }
            return o;
        }
    }

    internal static class Program
    {
        [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int cmd);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hWnd);

        [STAThread]
        static int Main(string[] args)
        {
            // Per-monitor DPI awareness, so the page is rendered sharp instead of
            // being bitmap-stretched on scaled displays. Must precede any window.
            try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch { }

            Options opts = Options.Parse(args);

            Mutex single = null;
            if (!opts.IsTestRun)
            {
                bool created;
                single = new Mutex(true, "MusicPlayerApp.SingleInstance", out created);
                if (!created) { ActivateRunningInstance(); return 0; }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new PlayerForm(opts));
            GC.KeepAlive(single);
            return 0;
        }

        static void ActivateRunningInstance()
        {
            try
            {
                Process me = Process.GetCurrentProcess();
                foreach (Process p in Process.GetProcessesByName(me.ProcessName))
                {
                    if (p.Id == me.Id) continue;
                    IntPtr h = p.MainWindowHandle;
                    if (h == IntPtr.Zero) continue;
                    if (IsIconic(h)) ShowWindow(h, 9 /* SW_RESTORE */);
                    SetForegroundWindow(h);
                    break;
                }
            }
            catch { }
        }
    }

    internal sealed class PlayerForm : Form
    {
        const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
        const int DWMWA_BORDER_COLOR = 34;
        const int DWMWA_CAPTION_COLOR = 35;
        const int DWMWA_TEXT_COLOR = 36;

        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
        [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hwnd);

        const string AppOrigin = "https://music.apple.com/";

        readonly Options opts;
        WebView2 web;               // (another one after the engine died, see EngineGone)
        readonly string appDir, uiDir, dataDir, statePath;
        readonly StringBuilder testLog = new StringBuilder();

        // window state
        bool compact;               // showing the compact (Winamp-style) player
        bool wantOnTop;             // "keep compact player on top" setting
        Rectangle fullBounds;       // library-mode bounds while compact
        bool fullMaximized;
        bool hasCompactPos;
        Point compactPos;
        bool wasMaximized;          // whether the window is maximised, or was when it was minimised

        // title bar colours (RRGGBB), last ones the page asked for
        bool darkScheme = true;     // what the page sees as prefers-color-scheme
        bool captionDark = true;    // whether the title bar itself is a dark colour
        int captionRgb = 0x080b12;
        int textRgb = 0xf2f4f8;

        bool testStarted;
        DateTime lastCrashReload = DateTime.MinValue;
        AudioFeed feed;             // sound for the visualizer (see AudioTap.cs)
        ControlPipe control;        // commands from Focus, the focus clock (see ControlPipe.cs)

        public PlayerForm(Options o)
        {
            opts = o;
            appDir = AppDomain.CurrentDomain.BaseDirectory;
            uiDir = Path.Combine(appDir, "ui");
            dataDir = o.DataDir ?? Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MusicPlayerApp");
            Directory.CreateDirectory(dataDir);
            statePath = Path.Combine(dataDir, "window.txt");

            Text = "Music Player";
            StartPosition = FormStartPosition.Manual;
            LoadWindowIcon();
            PlaceDefault();
            if (!opts.IsTestRun) RestoreState();
            if (opts.Width > 0 && opts.Height > 0) ClientSize = new Size(opts.Width, opts.Height);
            BackColor = FromRgb(captionRgb);

            AddWebView();
            reloadTimer = Once(ReloadNow);
            engineTimer = Once(NewEngine);
            againTimer = Once(LoadAgain);

            Load += OnLoad;
            // Windows asks every program before it shuts down, and any of them may
            // stop it: this window is then "closing", and stays. So that saves the
            // state, and nothing is switched off before the window has closed.
            FormClosing += delegate { SaveState(); };
            FormClosed += OnGone;
            Resize += delegate
            {
                if (WindowState == FormWindowState.Minimized) return;
                wasMaximized = WindowState == FormWindowState.Maximized;
                // (in a moment: Windows Forms is still putting the window back, and
                // would undo a size it is given here)
                if (whenBack != null) BeginInvoke((Action)delegate { if (whenBack != null) whenBack(); });
            };
        }

        void AddWebView()
        {
            web = new WebView2();
            web.Dock = DockStyle.Fill;
            // a file dropped on the window would otherwise replace the player with that file
            web.AllowExternalDrop = false;
            web.DefaultBackgroundColor = BackColor;
            Controls.Add(web);
        }

        // A timer that does something once each time it is started.
        static System.Windows.Forms.Timer Once(Action what)
        {
            var t = new System.Windows.Forms.Timer();
            t.Tick += delegate { t.Stop(); what(); };
            return t;
        }

        // A test run must not steal focus from whatever the user is doing.
        protected override bool ShowWithoutActivation { get { return opts.IsTestRun; } }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            ApplyTitleBar();
        }

        // ---------------------------------------------------------------- startup

        async void OnLoad(object sender, EventArgs e)
        {
            if (!opts.IsTestRun) await KeepThemes();
            await StartEngine();
        }

        // The listener's own themes are in the engine's profile: before that is
        // opened, a copy of them is put aside (see ThemeBackup.cs). Whatever goes
        // wrong, the player starts.
        async Task KeepThemes()
        {
            string said;
            try
            {
                string profile = Path.Combine(dataDir, "WebView2", "EBWebView", "Default"), folder = Path.Combine(dataDir, "Theme backups");
                Task<string> copy = Task.Run(delegate { return ThemeBackup.Make(profile, folder, DateTime.Now, 3000); });
                said = await Task.WhenAny(copy, Task.Delay(5000)) == copy ? copy.Result : "themes: no spare copy (the disk does not answer)";
            }
            catch (Exception ex) { said = "themes: no spare copy (" + ex.Message + ")"; }
            if (said != null) WriteLog(said);
        }

        async Task StartEngine()
        {
            WebView2 mine = web;
            lastEngineStart = DateTime.UtcNow;
            try
            {
                string css = File.ReadAllText(Path.Combine(uiDir, "player.css"), Encoding.UTF8);
                string js = File.ReadAllText(Path.Combine(uiDir, "player.js"), Encoding.UTF8);
                string logo = "";
                string logoPath = Path.Combine(uiDir, "icon.png");
                if (File.Exists(logoPath))
                    logo = "data:image/png;base64," + Convert.ToBase64String(File.ReadAllBytes(logoPath));

                string script =
                    "(function(){\"use strict\";" +
                    "var __MP_CSS=" + JsString(css) + ";" +
                    "var __MP_ICON=" + JsString(logo) + ";\n" +
                    js + "\n})();";

                // Copy protection. Songs can be unlocked with Windows' own PlayReady
                // or with Google's Widevine module, which the engine's component
                // updater downloads into the profile. Once that download is there,
                // Apple's player prefers it - and Apple's licence server refuses
                // requests made with it from this app (acquireWebPlaybackLicense
                // answers status -1021 and the page shows "An error occurred").
                // So: drop any downloaded copy before the engine starts, and switch
                // the component updater off so it is not fetched again. Without it
                // the engine offers PlayReady only, and that is what plays here.
                // (PlayReady sound is decoded outside the page, which is why the
                // visualizer listens through AudioTap instead of Web Audio.)
                TryDeleteDirectory(Path.Combine(Path.Combine(dataDir, "WebView2"), "EBWebView", "WidevineCdm"));
                // left behind when the app was updated while it was running
                try { File.Delete(Path.Combine(appDir, "MusicPlayer.old.exe")); } catch { }

                // --autoplay-policy: without it Chromium refuses to start audio
                // until the page has been clicked - one way a web player ends up
                // "playing" in silence.
                var envOpts = new CoreWebView2EnvironmentOptions(
                    "--autoplay-policy=no-user-gesture-required --disable-component-update");
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(
                    null, Path.Combine(dataDir, "WebView2"), envOpts);
                await web.EnsureCoreWebView2Async(env);

                CoreWebView2 core = web.CoreWebView2;
                core.ProcessFailed += OnProcessFailed;
                core.Settings.IsStatusBarEnabled = false;
                NoBrowserKeys(core.Settings);
                core.Profile.PreferredColorScheme = darkScheme
                    ? CoreWebView2PreferredColorScheme.Dark
                    : CoreWebView2PreferredColorScheme.Light;
                if (opts.IsTestRun) core.IsMuted = true;

                // what the page's visualizer listens to: this app's own sound output
                feed = new AudioFeed((int)core.BrowserProcessId,
                    SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext(),
                    delegate(string m) { try { web.CoreWebView2.PostWebMessageAsString(m); } catch { } });

                await core.AddScriptToExecuteOnDocumentCreatedAsync(script);
                core.WebMessageReceived += OnWebMessage;
                if (control == null && !opts.IsTestRun)
                    control = new ControlPipe(SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext(),
                        delegate(string m) { try { web.CoreWebView2.PostWebMessageAsString(m); } catch { } });
                core.NewWindowRequested += OnNewWindow;
                core.NavigationStarting += OnNavigationStarting;
                core.ContentLoading += OnContentLoading;
                core.NavigationCompleted += OnNavigationCompleted;
                core.NavigationCompleted += delegate { seenSent = -1; SendCaps(); };   // a new page: tell it again
                core.Navigate(opts.Url);
                WriteLog(seenTimer == null ? "app started" : "engine: started again");
                if (seenTimer == null) StartSeenWatch();
            }
            catch (Exception ex)
            {
                if (mine != web || IsDisposed) return;       // (another one has been started since, or the window is closed)
                if (seenTimer != null || engineTimer.Enabled)
                {
                    // it has been running before: keep trying
                    WriteLog("engine: could not be started (" + ex.Message + ")");
                    EngineGone();
                    return;
                }
                if (opts.Result != null) TryWrite(opts.Result + ".err", ex.ToString());
                if (!opts.IsTestRun)
                    MessageBox.Show(this, "Music Player could not start.\n\n" + ex.Message, "Music Player",
                        MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        // The browser's own keys and gestures have no place in the player: F5 or
        // Ctrl+R would load the page again (the music stops, the queue is gone), F12,
        // Ctrl+P and Ctrl+F open the browser's own windows, zooming cuts the compact
        // player off, a swipe goes back a page. The keys for typing are not among them
        // (Ctrl+C, X, V, A and Z, Home, End, Page Up and Down), and the page still gets
        // every key: Ctrl+M and the player's others work as before.
        // (One by one: an older engine may not know them all.)
        static void NoBrowserKeys(CoreWebView2Settings s)
        {
            try { s.AreBrowserAcceleratorKeysEnabled = false; } catch { }
            try { s.IsZoomControlEnabled = false; } catch { }
            try { s.IsPinchZoomEnabled = false; } catch { }
            try { s.IsSwipeNavigationEnabled = false; } catch { }
        }

        // If the page's process dies, bring the player back instead of leaving a
        // dead window - at most once every 15 s, so a crash loop cannot spin; a
        // second crash inside that time is reloaded when the 15 s are up.
        // "Unresponsive" is only written to the log: the page can stall for a
        // while when a game takes the whole machine, and reloading would stop the
        // music for nothing.
        void OnProcessFailed(object sender, CoreWebView2ProcessFailedEventArgs e)
        {
            WriteLog("engine: process failed (" + e.ProcessFailedKind + ")");
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { EngineGone(); return; }
            if (e.ProcessFailedKind != CoreWebView2ProcessFailedKind.RenderProcessExited) return;
            double since = (DateTime.UtcNow - lastCrashReload).TotalSeconds;
            if (since >= 15) { ReloadNow(); return; }
            if (reloadTimer.Enabled) return;                 // one is waiting already
            reloadTimer.Interval = (int)Math.Max(500, (15 - since) * 1000);
            reloadTimer.Start();
        }

        void ReloadNow()
        {
            lastCrashReload = DateTime.UtcNow;
            try { web.CoreWebView2.Reload(); } catch { }
        }

        // If the engine's main process dies, everything of it is gone, and the
        // control that showed the page cannot be used any more: a new one takes its
        // place and starts a new engine. That happens a moment later, when Windows
        // has cleared up after the old one, and at most once every 30 s, however
        // often it dies.
        readonly System.Windows.Forms.Timer reloadTimer, engineTimer;
        DateTime lastEngineStart;

        void EngineGone()
        {
            if (discord != null) discord.Show(null);         // (the music has stopped)
            Notice("The browser engine inside the player has stopped.\n\nIt is being started again.");
            double since = (DateTime.UtcNow - lastEngineStart).TotalSeconds;
            engineTimer.Interval = (int)Math.Max(1500, Math.Min(30000, (30 - since) * 1000));
            engineTimer.Start();
        }

        async void NewEngine()
        {
            reloadTimer.Stop();
            againTimer.Stop();
            unreached = false;
            try { if (feed != null) feed.Stop(); } catch { }
            WebView2 old = web;
            AddWebView();
            if (notice != null) notice.BringToFront();
            Controls.Remove(old);
            try { old.Dispose(); } catch { }
            await StartEngine();
        }

        // ---------------------------------------------- Apple's page out of reach --
        // Opened before the Wi-Fi is there, say, the engine shows an error page of its
        // own and leaves it at that, and the skin (which has its own ways to get a page
        // back) is not on it. So the window says what is wrong, and asks for the page
        // again every few seconds, and as soon as something changes in the network.
        // Only while such an error page is there instead of music.apple.com: a page
        // that did load is never loaded again from here, and sign-in pages are left alone.
        readonly System.Windows.Forms.Timer againTimer;
        string goingTo = "";                    // the last page that was asked for
        bool unreached;                         // an error page is there instead
        Label notice;

        void OnContentLoading(object sender, CoreWebView2ContentLoadingEventArgs e)
        {
            bool failed = e.IsErrorPage && !opts.IsTestRun && goingTo.StartsWith(AppOrigin, StringComparison.OrdinalIgnoreCase);
            if (failed && !unreached)
            {
                WriteLog("page: Apple Music cannot be reached, trying again every few seconds");
                try
                {
                    NetworkChange.NetworkAddressChanged -= OnNetworkChange;
                    NetworkChange.NetworkAddressChanged += OnNetworkChange;
                }
                catch { }
            }
            if (!failed && unreached) WriteLog("page: Apple Music can be reached again");
            unreached = failed;
            if (failed) { againTimer.Interval = 5000; againTimer.Start(); }
            Notice(failed ? "Apple Music can't be reached.\n\nCheck the internet connection. The player tries again by itself every few seconds." : "");
        }

        void LoadAgain()
        {
            if (!unreached) return;
            try { web.CoreWebView2.Navigate(goingTo); } catch { againTimer.Start(); }
        }

        // (on another thread, and usually a few times in a row; the network says that
        // it is back a little early)
        void OnNetworkChange(object sender, EventArgs e)
        {
            try { BeginInvoke((Action)delegate { if (againTimer.Enabled) againTimer.Interval = 1000; }); } catch { }
        }

        // A few words over the page, where there is none to say them ("" = none).
        void Notice(string text)
        {
            if (notice == null)
            {
                if (text.Length == 0) return;
                notice = new Label();
                notice.Dock = DockStyle.Fill;
                notice.TextAlign = ContentAlignment.MiddleCenter;
                notice.Font = new Font("Segoe UI", Px(15), GraphicsUnit.Pixel);
                Controls.Add(notice);
            }
            notice.Text = text;
            notice.BackColor = BackColor;
            notice.ForeColor = FromRgb(textRgb);
            notice.Visible = text.Length > 0;
            if (text.Length > 0) notice.BringToFront();
        }

        static bool IsAppleHost(Uri u)
        {
            string host = u.Host.ToLowerInvariant();
            return host == "apple.com" || host.EndsWith(".apple.com") || host.EndsWith(".icloud.com");
        }

        // Apple's own pop-ups (sign-in) stay inside the app; anything else that
        // wants a new window opens in the normal browser instead.
        void OnNewWindow(object sender, CoreWebView2NewWindowRequestedEventArgs e)
        {
            Uri u;
            if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out u)) return;
            if (u.Scheme != Uri.UriSchemeHttps && u.Scheme != Uri.UriSchemeHttp) { e.Handled = true; return; }
            if (IsAppleHost(u)) return;
            e.Handled = true;
            try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { }
        }

        // The same for a link that would replace the player itself: another site
        // opens in the normal browser, a file or anything else is refused - the
        // window has no back button to come back from there.
        void OnNavigationStarting(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            Uri u;
            if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out u)) { e.Cancel = true; return; }
            if (u.Scheme == "about" || u.Scheme == "data") return;
            if ((u.Scheme == Uri.UriSchemeHttps || u.Scheme == Uri.UriSchemeHttp) && IsAppleHost(u))
            {
                goingTo = e.Uri;
                againTimer.Stop();
                return;
            }
            e.Cancel = true;
            if (u.Scheme == Uri.UriSchemeHttps || u.Scheme == Uri.UriSchemeHttp)
            {
                try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { }
            }
        }

        // ------------------------------------------------- is the window seen? --
        // While the window is minimised, on a hidden virtual desktop, or covered
        // by the window in front (a fullscreen game, a maximised app), the page is
        // told so ("seen|0") and stops its animations - the visualizer, the level
        // bars, the lyrics - and with them the sound capture. Nothing is drawn
        // for nobody. "seen|1" starts them again. Checked once a second.
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd, uint cmd);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd, out RECT rect);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
        [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hwnd, int index);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder name, int max);
        [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);
        [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }

        // ------------------------------------------- compact player on top --
        // With "keep on top" on, the compact player is a "topmost" window: above
        // every ordinary one. A window that covers the whole screen - a fullscreen
        // browser, a game in windowed-fullscreen mode - can be topmost too and take
        // the spot above it; the player then puts itself back in front of that one.
        // Only then, and no further: a menu that opens over the player, or another
        // window that is kept on top, stays in front. It never takes the keyboard
        // focus doing so. (A game in true "exclusive" fullscreen owns the whole
        // screen; no ordinary window can be shown over it.)
        delegate void WinEventProc(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);
        [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint evMin, uint evMax, IntPtr module, WinEventProc proc, uint pid, uint tid, uint flags);
        [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr hook);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
        [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr hwnd, out RECT rect);
        WinEventProc fgProc;                    // (kept in a field so it is not collected while Windows holds it)
        IntPtr fgHook;
        System.Windows.Forms.Timer fgLater;

        // (Only when it changes: setting TopMost also activates the window, and the page
        // says all this again each time it loads, perhaps behind a game.)
        void SetOnTop(bool on) { if (TopMost != on) TopMost = on; }

        void KeepOnTop()
        {
            if (!compact || !wantOnTop || !Visible || WindowState == FormWindowState.Minimized) return;
            try
            {
                IntPtr after = new IntPtr(-1);       // HWND_TOPMOST
                if (!TopMost) TopMost = true;
                else if ((GetWindowLong(Handle, -20 /* GWL_EXSTYLE */) & 0x00000008 /* WS_EX_TOPMOST */) != 0)
                {
                    IntPtr filler = ScreenFillerAbove();
                    if (filler == IntPtr.Zero) return;
                    // just in front of it: behind whatever is in front of that already
                    IntPtr next = GetWindow(filler, 3 /* GW_HWNDPREV */);
                    if (next != IntPtr.Zero) after = next;
                }
                // SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE | SWP_NOOWNERZORDER
                SetWindowPos(Handle, after, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010 | 0x0200);
            }
            catch { }
        }

        // The frontmost window above the player that covers a whole screen the
        // player is on, if there is one.
        IntPtr ScreenFillerAbove()
        {
            IntPtr found = IntPtr.Zero, h = GetWindow(Handle, 3 /* GW_HWNDPREV */);
            for (int i = 0; i < 3000 && h != IntPtr.Zero; i++, h = GetWindow(h, 3))
            {
                RECT r;
                uint pid;
                int cloaked;
                if (!IsWindowVisible(h) || !GetWindowRect(h, out r) || !FillsAScreen(Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom), Bounds)) continue;
                GetWindowThreadProcessId(h, out pid);
                if (pid == myPid || (DwmGetWindowAttribute(h, 14 /* DWMWA_CLOAKED */, out cloaked, 4) == 0 && cloaked != 0)) continue;
                found = h;
            }
            return found;
        }

        static bool FillsAScreen(Rectangle window, Rectangle me)
        {
            window.Inflate(2, 2);                // (some games leave a row of pixels out)
            foreach (Screen s in Screen.AllScreens)
                if (window.Contains(s.Bounds) && s.Bounds.IntersectsWith(me)) return true;
            return false;
        }

        System.Windows.Forms.Timer seenTimer;
        int seenSent = -1;                      // -1 nothing sent yet, else 0 / 1
        readonly uint myPid = (uint)Process.GetCurrentProcess().Id;

        void StartSeenWatch()
        {
            seenTimer = new System.Windows.Forms.Timer();
            seenTimer.Interval = 1000;
            seenTimer.Tick += delegate { CheckSeen(); KeepOnTop(); };
            // and at once whenever another window comes to the front (a game
            // being alt-tabbed into, say): out-of-context, so it arrives through
            // this thread's own message loop
            fgProc = delegate
            {
                KeepOnTop();
                if (fgLater == null)
                {
                    fgLater = new System.Windows.Forms.Timer();
                    fgLater.Interval = 400;      // once more a moment later: some apps put themselves on top a little after
                    fgLater.Tick += delegate { fgLater.Stop(); KeepOnTop(); };
                }
                fgLater.Stop();
                fgLater.Start();
            };
            fgHook = SetWinEventHook(3 /* EVENT_SYSTEM_FOREGROUND */, 3, IntPtr.Zero, fgProc, 0, 0, 0 /* out of context */ | 2 /* skip own process */);
            seenTimer.Start();
            Resize += delegate { CheckSeen(); };
            Activated += delegate { CheckSeen(); };
            Deactivate += delegate { CheckSeen(); };
        }

        bool IsSeen()
        {
            if (!Visible || WindowState == FormWindowState.Minimized) return false;
            int cloaked;
            if (DwmGetWindowAttribute(Handle, 14 /* DWMWA_CLOAKED */, out cloaked, 4) == 0 && cloaked != 0) return false;
            if (TopMost) return true;
            IntPtr fg = GetForegroundWindow();
            if (fg == IntPtr.Zero || fg == Handle) return true;
            uint pid;
            GetWindowThreadProcessId(fg, out pid);
            if (pid == myPid) return true;
            // see-through overlays and the desktop itself cover nothing
            int ex = GetWindowLong(fg, -20 /* GWL_EXSTYLE */);
            if ((ex & 0x00080000) != 0 || (ex & 0x00000020) != 0) return true;     // WS_EX_LAYERED, WS_EX_TRANSPARENT
            var cls = new StringBuilder(64);
            GetClassName(fg, cls, 64);
            string c = cls.ToString();
            if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd") return true;
            RECT a, b;
            if (!GetWindowRect(fg, out a) || !GetWindowRect(Handle, out b)) return true;
            if (a.Left > b.Left || a.Top > b.Top || a.Right < b.Right || a.Bottom < b.Bottom) return true;
            // it covers our area - but is it in front of us?
            IntPtr h = GetWindow(fg, 2 /* GW_HWNDNEXT */);
            for (int i = 0; i < 3000 && h != IntPtr.Zero; i++)
            {
                if (h == Handle) return false;
                h = GetWindow(h, 2);
            }
            return true;
        }

        void CheckSeen()
        {
            int seen = 1;
            try { seen = IsSeen() ? 1 : 0; } catch { }
            if (seen == seenSent) return;
            try
            {
                if (web == null || web.CoreWebView2 == null) return;
                web.CoreWebView2.PostWebMessageAsString("seen|" + seen);
                seenSent = seen;
            }
            catch { }
        }

        // ------------------------------------------------------ messages from page

        void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string source = e.Source ?? "";
            if (!source.StartsWith(AppOrigin, StringComparison.OrdinalIgnoreCase)) return;

            string msg;
            try { msg = e.TryGetWebMessageAsString(); } catch { return; }
            if (string.IsNullOrEmpty(msg)) return;
            // "np|" carries the song, with a small picture of its cover: it may be long
            bool song = msg.StartsWith("np|", StringComparison.Ordinal);
            bool answer = msg.StartsWith("ctlr|", StringComparison.Ordinal);   // (a list of playlists may be long too)
            if (msg.Length > (song || answer ? 48000 : 600)) return;
            if (opts.IsTestRun) testLog.AppendLine(msg.Length > 400 ? msg.Substring(0, 400).Replace('\u001f', '~') + "...[" + msg.Length + "]" : msg);
            if (song) { OnNowPlaying(msg.Substring(3)); return; }
            if (answer) { if (control != null) control.Answer(msg); return; }

            string[] p = msg.Split('|');
            int a, b;
            switch (p[0])
            {
                case "hello":   // hello|<n>  the page has started: say what this app can do
                    SendCaps();
                    break;

                case "popup":   // popup|<0/1>|<corner tl/tr/bl/br>     popup|test = show a card now
                    if (p.Length >= 2 && p[1] == "test") ShowCard(true);
                    else if (p.Length >= 3)
                    {
                        popupOn = p[1] == "1";
                        if (p[2] == "tl" || p[2] == "tr" || p[2] == "bl" || p[2] == "br") popupPos = p[2];
                    }
                    break;

                case "discord": // discord|<0/1>|<application id>
                    if (discord != null) discord.Configure(p.Length >= 3 && p[1] == "1", p.Length >= 3 ? p[2] : "");
                    break;

                case "theme":   // theme|<page dark 0/1>|<caption RRGGBB>|<text RRGGBB>|<caption dark 0/1>
                    if (p.Length >= 4 && TryHex(p[2], out a) && TryHex(p[3], out b))
                    {
                        darkScheme = p[1] == "1";
                        captionDark = p.Length >= 5 ? p[4] == "1" : darkScheme;
                        captionRgb = a;
                        textRgb = b;
                        BackColor = FromRgb(captionRgb);
                        ApplyTitleBar();
                        try
                        {
                            web.CoreWebView2.Profile.PreferredColorScheme = darkScheme
                                ? CoreWebView2PreferredColorScheme.Dark
                                : CoreWebView2PreferredColorScheme.Light;
                        }
                        catch { }
                    }
                    break;

                case "compact": // compact|1|<width>|<height>  (CSS px)   or   compact|0
                    if (p.Length >= 4 && p[1] == "1" && int.TryParse(p[2], out a) && int.TryParse(p[3], out b))
                        EnterCompact(Clamp(a, 320, 1400), Clamp(b, 120, 1800));
                    else if (p.Length >= 2 && p[1] == "0")
                        LeaveCompact();
                    break;

                case "ontop":   // ontop|0/1
                    wantOnTop = p.Length >= 2 && p[1] == "1";
                    SetOnTop(compact && wantOnTop);
                    KeepOnTop();
                    break;

                case "log":     // log|<text>  one line for player.log (the page limits how many)
                    WriteLog(msg.Substring(4));
                    break;

                case "media":   // media|reset  (see ResetMediaHelper)
                    if (p.Length >= 2 && p[1] == "reset") ResetMediaHelper();
                    break;

                case "tap":     // tap|1 = the visualizer wants sound (repeated while it does), tap|0 = stop
                    if (feed != null)
                    {
                        if (p.Length >= 2 && p[1] == "1") feed.Want(); else feed.Stop();
                    }
                    break;

                case "title":   // title|<text>
                    string t = msg.Length > 6 ? msg.Substring(6).Trim() : "";
                    Text = t.Length == 0 ? "Music Player" : t;
                    break;

                case "net":     // net|<n>|<address>  a GET from another site, for the page (see NetGet)
                    if (p.Length >= 3) NetGet(p[1], msg.Substring(5 + p[1].Length));
                    break;
            }
        }

        // ------------------------------------------ other sites, for the page --
        // Apple's page may only talk to Apple (its Content-Security-Policy says
        // so), so for the recommendations (see "Recommendations" in player.js)
        // this app fetches what the skin needs from Deezer's public catalogue
        // (no account or key):
        //   net|<n>|<address>   ->   net|<n>|<HTTP status, 0 when none>|<text>
        // Only GET, only https://api.deezer.com/, nothing of the page's (no
        // cookies), at most 4 at once (more wait their turn), 10 s and 512 KB
        // each, off the window's thread.
        const string NetHost = "api.deezer.com";
        const int NetMost = 4, NetMaxBytes = 512 * 1024;
        int netBusy;
        readonly Queue<KeyValuePair<string, Uri>> netWait = new Queue<KeyValuePair<string, Uri>>();
        static bool netTls;

        void NetGet(string id, string address)
        {
            if (id.Length == 0 || id.Length > 9) return;
            foreach (char c in id) if (c < '0' || c > '9') return;
            Uri u;
            if (!Uri.TryCreate(address, UriKind.Absolute, out u) || u.Scheme != Uri.UriSchemeHttps || !u.IsDefaultPort ||
                u.UserInfo.Length > 0 || !string.Equals(u.Host, NetHost, StringComparison.OrdinalIgnoreCase))
            {
                NetReply(id, 0, "");
                return;
            }
            if (netBusy >= NetMost)
            {
                if (netWait.Count < 100) netWait.Enqueue(new KeyValuePair<string, Uri>(id, u)); else NetReply(id, 0, "");
                return;
            }
            netBusy++;
            if (!netTls)
            {
                // TLS 1.2: this build runs as a .NET 4.0 program, which would offer only older ones
                netTls = true;
                try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; } catch { }
            }
            ThreadPool.QueueUserWorkItem(delegate
            {
                int status = 0;
                string text = "", why = null;
                try
                {
                    var req = (HttpWebRequest)WebRequest.Create(u);
                    req.Method = "GET";
                    req.Accept = "application/json";
                    req.UserAgent = "MusicPlayer";
                    req.AllowAutoRedirect = false;
                    req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
                    req.Timeout = 10000;
                    req.ReadWriteTimeout = 10000;
                    HttpWebResponse res;
                    try { res = (HttpWebResponse)req.GetResponse(); }
                    catch (WebException wex)
                    {
                        res = wex.Response as HttpWebResponse;          // an answer all the same (404, 429 ...)
                        if (res == null) throw;
                    }
                    using (res)
                    {
                        status = (int)res.StatusCode;
                        text = NetRead(res);
                    }
                }
                catch (Exception ex) { status = 0; text = ""; why = ex.GetType().Name + ": " + ex.Message; }
                try
                {
                    BeginInvoke((Action)delegate
                    {
                        // (what was asked for stays out of the log: it names songs and artists)
                        if (why != null) WriteLog("net: no answer from " + NetHost + " (" + why + ")");
                        NetReply(id, status, text);
                        netBusy--;
                        if (netWait.Count > 0)
                        {
                            var next = netWait.Dequeue();
                            NetGet(next.Key, next.Value.AbsoluteUri);
                        }
                    });
                }
                catch { }
            });
        }

        static string NetRead(HttpWebResponse res)
        {
            using (Stream s = res.GetResponseStream())
            using (var ms = new MemoryStream())
            {
                var buf = new byte[16384];
                int n;
                while ((n = s.Read(buf, 0, buf.Length)) > 0)
                {
                    if (ms.Length + n > NetMaxBytes) throw new IOException("the answer is over " + (NetMaxBytes / 1024) + " KB");
                    ms.Write(buf, 0, n);
                }
                return Encoding.UTF8.GetString(ms.GetBuffer(), 0, (int)ms.Length);
            }
        }

        void NetReply(string id, int status, string text)
        {
            try
            {
                if (web != null && web.CoreWebView2 != null)
                    web.CoreWebView2.PostWebMessageAsString("net|" + id + "|" + status + "|" + text);
            }
            catch { }
        }

        // ------------------------------------------- the song, while elsewhere --
        // (the card and Discord themselves are in NowPlaying.cs)
        NowPlaying nowPlaying;
        Image lastArt;                          // the cover of the song before (see OnNowPlaying)
        bool popupOn = true;
        string popupPos = "tr";
        string cardKey = "";                    // the song a card was last shown for
        ToastWindow toast;
        int cardShots;                          // (test runs) pictures of the card saved so far
        System.Windows.Forms.Timer cardSoon;
        DiscordPresence discord;

        void SendCaps()
        {
            try
            {
                if (web == null || web.CoreWebView2 == null) return;
                if (discord == null && (!opts.IsTestRun || opts.DiscordPipe != null))
                {
                    discord = new DiscordPresence(
                        SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext(),
                        delegate(string state) { try { web.CoreWebView2.PostWebMessageAsString("discord|" + state); } catch { } },
                        opts.DiscordPipe);
                }
                web.CoreWebView2.PostWebMessageAsString(discord != null ? "caps|popup,discord,media,net" : "caps|popup,media,net");
            }
            catch { }
        }

        // ------------------------------------- after a playback failure --
        // Protected songs are decoded by a helper process of the browser engine
        // (see MediaHelper in AudioTap.cs). When the skin's own recovery has
        // already loaded the page again once and the music still fails, it asks
        // for this before loading it once more: the helper is ended, and the
        // engine starts a fresh one for the new page - the part of closing and
        // opening the app (which has always cured these failures) that a page
        // reload leaves out. Only this app's own helper, at most once a minute,
        // off the window's thread.
        DateTime lastMediaReset = DateTime.MinValue;

        void ResetMediaHelper()
        {
            if ((DateTime.UtcNow - lastMediaReset).TotalSeconds < 60) return;
            lastMediaReset = DateTime.UtcNow;
            int browser;
            try { browser = (int)web.CoreWebView2.BrowserProcessId; } catch { return; }
            ThreadPool.QueueUserWorkItem(delegate
            {
                string said;
                try
                {
                    int helper = MediaHelper.Find(browser);
                    if (helper == 0) said = "engine: no protected-playback helper was running";
                    else
                    {
                        using (Process pr = Process.GetProcessById(helper))
                        {
                            pr.Kill();
                            pr.WaitForExit(3000);
                        }
                        said = "engine: ended the protected-playback helper (" + helper + "), the new page gets a fresh one";
                    }
                }
                catch (Exception ex) { said = "engine: could not end the protected-playback helper: " + ex.Message; }
                try { BeginInvoke((Action)delegate { WriteLog(said); }); } catch { }
            });
        }

        void OnNowPlaying(string body)
        {
            NowPlaying np = NowPlaying.Parse(body);
            if (np == null) return;
            bool sameSong = nowPlaying != null && nowPlaying.Key == np.Key;
            // The page sends the cover with every message about the song (a few
            // per song). Each copy was a new picture that was never let go of -
            // memory outside .NET's reach, so it piled up over an evening of
            // music. Keep the one there is for this song, and let the one before
            // the last go (a card may still be fading out with the last one; one
            // drawn after it is gone just leaves its cover out).
            if (sameSong && nowPlaying.Art != null)
            {
                if (np.Art != null && np.Art != nowPlaying.Art) { try { np.Art.Dispose(); } catch { } }
                np.Art = nowPlaying.Art;
            }
            else if (nowPlaying != null && nowPlaying.Art != null && nowPlaying.Art != np.Art)
            {
                if (lastArt != null && lastArt != nowPlaying.Art) { try { lastArt.Dispose(); } catch { } }
                lastArt = nowPlaying.Art;
            }
            nowPlaying = np;
            if (discord != null) discord.Show(np);
            if (toast != null && sameSong) toast.Repaint(np);

            // A new song started: a card, a moment later - the cover follows the
            // song by a beat, and skipping through songs should not flash a
            // card for each.
            if (!np.Playing || np.Key.Length == 0 || np.Key == cardKey) return;
            cardKey = np.Key;
            if (cardSoon == null)
            {
                cardSoon = new System.Windows.Forms.Timer();
                cardSoon.Interval = 900;
                cardSoon.Tick += delegate { cardSoon.Stop(); ShowCard(false); };
            }
            cardSoon.Stop();
            cardSoon.Start();
        }

        // Would a card tell the listener anything? Not while the player itself
        // is the window they are using, and not while the compact player is
        // kept on top of everything (it shows the song already).
        bool CardWanted()
        {
            if (opts.IsTestRun) return true;
            IntPtr fg = GetForegroundWindow();
            if (fg == Handle) return false;
            uint pid;
            GetWindowThreadProcessId(fg, out pid);
            if (pid == myPid) return false;
            if (compact && TopMost && Visible && WindowState != FormWindowState.Minimized) return false;
            return true;
        }

        void ShowCard(bool asked)
        {
            try
            {
                NowPlaying np = nowPlaying;
                if (np == null || np.Title.Length == 0)
                {
                    if (!asked) return;
                    np = new NowPlaying();          // SHOW ONE with nothing playing: a sample
                    np.Title = "Song title";
                    np.Artist = "Artist";
                    np.Album = "Album";
                    if (nowPlaying != null) np.Colours = nowPlaying.Colours;
                }
                if (!asked && (!popupOn || !np.Playing || !CardWanted())) return;

                // on the screen of whatever is in front; inside the taskbar's
                // edge unless that window covers the whole screen (a game)
                IntPtr fg = GetForegroundWindow();
                Screen scr = fg != IntPtr.Zero ? Screen.FromHandle(fg) : Screen.PrimaryScreen;
                Rectangle area = scr.WorkingArea;
                RECT r;
                if (fg != IntPtr.Zero && fg != Handle && GetWindowRect(fg, out r) &&
                    r.Left <= scr.Bounds.Left && r.Top <= scr.Bounds.Top && r.Right >= scr.Bounds.Right && r.Bottom >= scr.Bounds.Bottom)
                {
                    var cls = new StringBuilder(64);
                    GetClassName(fg, cls, 64);
                    string c = cls.ToString();
                    if (c != "Progman" && c != "WorkerW") area = scr.Bounds;
                }

                if (toast == null)
                {
                    Image logo = null;
                    try
                    {
                        string logoPath = Path.Combine(uiDir, "icon.png");
                        if (File.Exists(logoPath)) logo = Image.FromStream(new MemoryStream(File.ReadAllBytes(logoPath)));
                    }
                    catch { }
                    toast = new ToastWindow(logo);
                    if (opts.IsTestRun && opts.Result != null)
                        toast.Settled = delegate
                        {
                            toast.SavePicture(opts.Result + ".card" + (++cardShots) + ".png");
                            testLog.AppendLine("# card: " + toast.Bounds + " opacity=" + toast.Opacity + " topmost=" + toast.TopMost +
                                               " title=" + (nowPlaying != null ? nowPlaying.Title : "") + " art=" + (nowPlaying != null && nowPlaying.Art != null));
                        };
                }
                toast.ShowCard(np, popupPos, area);
            }
            catch (Exception ex) { WriteLog("now-playing card: " + ex.Message); }
        }

        // ------------------------------------------------------------ compact mode

        int newDpi;                             // (while Windows is changing the scale, see OnNewScale)

        double DpiScale
        {
            get
            {
                if (newDpi > 0) return newDpi / 96.0;
                try { if (IsHandleCreated) return GetDpiForWindow(Handle) / 96.0; } catch { }
                return 1.0;
            }
        }

        int Px(int cssPx) { return (int)Math.Round(cssPx * DpiScale); }

        Action whenBack;                        // asked for while minimised: done when the window comes back
        Size compactCss, compactSize;           // what the page asked for, and how large the window came out for that
        bool placing;                           // the window is being put somewhere by the code below

        void EnterCompact(int width, int height)
        {
            if (WindowState == FormWindowState.Minimized)
            {
                // not now: changing the window would bring it back on screen,
                // perhaps in the middle of a game
                whenBack = delegate { EnterCompact(width, height); };
                return;
            }
            whenBack = null;
            compactCss = new Size(width, height);
            bool entering = !compact;
            if (entering)
            {
                fullMaximized = WindowState == FormWindowState.Maximized;
                fullBounds = NormalBounds;
            }
            if (WindowState != FormWindowState.Normal) WindowState = FormWindowState.Normal;
            compact = true;
            if (MaximizeBox) MaximizeBox = false;       // (it is as large as what is in it)

            // first to its place, small, so that it is on the screen it belongs to:
            // that one's scale decides how many pixels its size comes to
            if (entering && hasCompactPos) Place(new Rectangle(compactPos, new Size(486, 200)));
            SizeCompact(true);
            SetOnTop(wantOnTop);
            KeepOnTop();
        }

        void LeaveCompact()
        {
            if (compact && WindowState == FormWindowState.Minimized) { whenBack = LeaveCompact; return; }      // (as above)
            whenBack = null;
            if (!compact) return;
            compactPos = NormalBounds.Location;
            hasCompactPos = true;
            if (WindowState != FormWindowState.Normal) WindowState = FormWindowState.Normal;
            compact = false;
            MaximizeBox = true;
            SetOnTop(false);
            Place(fullBounds);
            if (fullMaximized) WindowState = FormWindowState.Maximized;
            KeepOnScreen();
        }

        // Makes the window so large that the page gets the size it asked for, in the
        // pixels of the screen it is on. (Not with ClientSize: for that, Windows Forms
        // reckons with the frame of the main screen's scale, whichever screen it is.)
        void SizeCompact(bool keepOnScreen)
        {
            for (int i = 0; i < 5; i++)         // (the frame may change with the first, or even the screen)
            {
                RECT inside;
                GetClientRect(Handle, out inside);
                var r = new Rectangle(Left, Top, Width - inside.Right + Px(compactCss.Width), Height - inside.Bottom + Px(compactCss.Height));
                if (keepOnScreen || i > 1) r = Within(r, Screen.FromHandle(Handle).WorkingArea);
                if (r == Bounds) break;
                Place(r);
            }
            compactSize = Size;
        }

        // Puts the window exactly there: no least size, and what Windows says about
        // another scale on the way is not for this size.
        void Place(Rectangle r)
        {
            placing = true;
            try { Bounds = r; }
            finally { placing = false; }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x02E0 /* WM_DPICHANGED */)
            {
                int dpi = (int)(m.WParam.ToInt64() & 0xFFFF);
                if (newDpi > 0) newDpi = dpi;       // (it changed once more on the way)
                else if (!placing) OnNewScale(dpi, m.LParam);
                m.Result = IntPtr.Zero;
                return;
            }
            if (m.Msg == 0x0047 /* WM_WINDOWPOSCHANGED */ && WindowState != FormWindowState.Normal)
            {
                // Is it coming back from minimised or maximised? Windows Forms puts it
                // back by the size of its inside, and here too reckons with the main
                // screen's frame: on a screen with another scale it would be a little
                // smaller or larger every time. (And the scale may be another by now.)
                Rectangle before = RestoreBounds;
                placing = true;
                try { base.WndProc(ref m); }
                finally { placing = false; }
                if (WindowState != FormWindowState.Normal) return;
                Place(before);
                if (compact && before.Size == compactSize) SizeCompact(false);
                return;
            }
            base.WndProc(ref m);

            // How small the window can be made depends on what it shows and on the scale
            // of its screen, so it is told when Windows asks for it. (MinimumSize would do
            // more than that: resize the window there and then, and perhaps activate it.)
            if (m.Msg == 0x0024 /* WM_GETMINMAXINFO */ && !placing)
            {
                // the transport row needs about 470 px; do not let it be squeezed
                Marshal.WriteInt32(m.LParam, 24 /* ptMinTrackSize.x */, Px(compact ? 486 : 520));
                Marshal.WriteInt32(m.LParam, 28 /* ptMinTrackSize.y */, Px(compact ? 200 : 420));
            }
        }

        // The window has come to a screen with another scale, or its screen was given
        // one. Windows says where and how large the window would be then, and leaves
        // it to the program (Windows Forms does nothing about it here). The compact
        // player gets the size the page asked for in the new screen's pixels, unless
        // the listener has pulled it to another.
        void OnNewScale(int dpi, IntPtr suggested)
        {
            // (not shown yet: it has its size from the last time; not there: see above, when it comes back)
            if (!Visible || WindowState != FormWindowState.Normal) return;
            bool asAsked = compact && Size == compactSize;
            var r = (RECT)Marshal.PtrToStructure(suggested, typeof(RECT));
            newDpi = dpi;
            try
            {
                Place(Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom));
                if (asAsked) SizeCompact(false);
            }
            finally { newDpi = 0; }
        }

        // Where the window is when it is neither minimised nor maximised.
        Rectangle NormalBounds { get { return WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; } }

        void KeepOnScreen()
        {
            if (WindowState != FormWindowState.Normal) return;
            Location = Within(Bounds, Screen.FromRectangle(Bounds).WorkingArea).Location;
        }

        static Rectangle Within(Rectangle r, Rectangle wa)
        {
            r.X = Math.Max(wa.Left, Math.Min(r.X, wa.Right - r.Width));
            r.Y = Math.Max(wa.Top, Math.Min(r.Y, wa.Bottom - r.Height));
            return r;
        }

        // ------------------------------------------------------- title bar + icon

        void ApplyTitleBar()
        {
            if (!IsHandleCreated) return;
            try
            {
                int dark = captionDark ? 1 : 0;
                DwmSetWindowAttribute(Handle, DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, 4);
                int caption = ToColorRef(captionRgb);
                DwmSetWindowAttribute(Handle, DWMWA_CAPTION_COLOR, ref caption, 4);
                DwmSetWindowAttribute(Handle, DWMWA_BORDER_COLOR, ref caption, 4);
                int text = ToColorRef(textRgb);
                DwmSetWindowAttribute(Handle, DWMWA_TEXT_COLOR, ref text, 4);
            }
            catch { }
        }

        void LoadWindowIcon()
        {
            try
            {
                string path = Path.Combine(appDir, "player.ico");
                if (!File.Exists(path)) return;
                float dpi;
                using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) dpi = g.DpiX;
                int want = (int)Math.Round(32 * dpi / 96.0);
                int size = want <= 32 ? 32 : want <= 40 ? 40 : want <= 48 ? 48 : 64;
                Icon = new Icon(path, new Size(size, size));
            }
            catch { }
        }

        // RRGGBB -> Win32 COLORREF (0x00BBGGRR)
        static int ToColorRef(int rgb) { return ((rgb & 0xFF) << 16) | (rgb & 0xFF00) | ((rgb >> 16) & 0xFF); }
        static Color FromRgb(int rgb) { return Color.FromArgb((rgb >> 16) & 0xFF, (rgb >> 8) & 0xFF, rgb & 0xFF); }
        static int Clamp(int v, int lo, int hi) { return v < lo ? lo : v > hi ? hi : v; }

        static bool TryHex(string s, out int value)
        {
            value = 0;
            return s != null && s.Length == 6 &&
                   int.TryParse(s, NumberStyles.HexNumber, CultureInfo.InvariantCulture, out value);
        }

        // ------------------------------------------------------ saved window state

        void PlaceDefault()
        {
            float dpi;
            using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) dpi = g.DpiX;
            double s = dpi / 96.0;
            Rectangle wa = Screen.PrimaryScreen.WorkingArea;
            int w = Math.Min((int)(1280 * s), wa.Width - 60);
            int h = Math.Min((int)(860 * s), wa.Height - 60);
            Bounds = new Rectangle(wa.Left + (wa.Width - w) / 2, wa.Top + (wa.Height - h) / 2, w, h);
        }

        void RestoreState()
        {
            try
            {
                if (!File.Exists(statePath)) return;
                foreach (string line in File.ReadAllLines(statePath))
                {
                    int eq = line.IndexOf('=');
                    if (eq < 1) continue;
                    string key = line.Substring(0, eq), val = line.Substring(eq + 1);
                    string[] n = val.Split(',');
                    int a, b, c, d;
                    switch (key)
                    {
                        case "bounds":
                            if (n.Length == 4 && int.TryParse(n[0], out a) && int.TryParse(n[1], out b) &&
                                int.TryParse(n[2], out c) && int.TryParse(n[3], out d))
                            {
                                Rectangle r = new Rectangle(a, b, c, d);
                                if (IsVisibleOnAScreen(r)) Bounds = r;
                            }
                            break;
                        case "maximized":
                            wasMaximized = val == "1";
                            if (wasMaximized) WindowState = FormWindowState.Maximized;
                            break;
                        case "compactPos":
                            if (n.Length == 2 && int.TryParse(n[0], out a) && int.TryParse(n[1], out b))
                            {
                                compactPos = new Point(a, b);
                                hasCompactPos = IsVisibleOnAScreen(new Rectangle(a, b, 200, 100));
                            }
                            break;
                        case "dark": darkScheme = val == "1"; break;
                        case "captionDark": captionDark = val == "1"; break;
                        case "caption": if (TryHex(val, out a)) captionRgb = a; break;
                        case "text": if (TryHex(val, out a)) textRgb = a; break;
                    }
                }
            }
            catch { }
        }

        static bool IsVisibleOnAScreen(Rectangle r)
        {
            if (r.Width < 200 || r.Height < 100) return false;
            foreach (Screen s in Screen.AllScreens)
            {
                Rectangle i = Rectangle.Intersect(s.WorkingArea, r);
                if (i.Width >= 120 && i.Height >= 80) return true;
            }
            return false;
        }

        // A small log of what happened (player.log beside window.txt): starts,
        // failures, what the player was doing. Kept under 512 KB: when it gets
        // there it is moved to player.old.log and a new one is begun.
        void WriteLog(string text)
        {
            if (opts.IsTestRun) { testLog.AppendLine("# log: " + text); return; }      // (a test run's lines go to its own log)
            try
            {
                string path = Path.Combine(dataDir, "player.log");
                var fi = new FileInfo(path);
                if (fi.Exists && fi.Length > 512 * 1024)
                {
                    string old = Path.Combine(dataDir, "player.old.log");
                    if (File.Exists(old)) File.Delete(old);
                    File.Move(path, old);
                }
                string clean = text.Replace('\r', ' ').Replace('\n', ' ');
                File.AppendAllText(path, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + clean + Environment.NewLine, Encoding.UTF8);
            }
            catch { }
        }

        void OnGone(object sender, FormClosedEventArgs e)
        {
            reloadTimer.Stop();
            engineTimer.Stop();
            againTimer.Stop();
            try { NetworkChange.NetworkAddressChanged -= OnNetworkChange; } catch { }
            try { if (feed != null) feed.Stop(); } catch { }
            try { if (fgHook != IntPtr.Zero) { UnhookWinEvent(fgHook); fgHook = IntPtr.Zero; } } catch { }
            try { if (cardSoon != null) cardSoon.Stop(); if (toast != null) toast.Close(); } catch { }
            try { if (discord != null) discord.Dispose(); } catch { }      // (closing the pipe takes the song off the profile)
            try { if (control != null) control.Dispose(); } catch { }
        }

        void SaveState()
        {
            if (opts.IsTestRun) return;
            try
            {
                Rectangle full;
                bool max;
                if (compact)
                {
                    full = fullBounds;
                    max = fullMaximized;
                    compactPos = NormalBounds.Location;
                    hasCompactPos = true;
                }
                else
                {
                    full = NormalBounds;
                    max = WindowState == FormWindowState.Minimized ? wasMaximized : WindowState == FormWindowState.Maximized;
                }

                var sb = new StringBuilder();
                sb.AppendLine("bounds=" + full.X + "," + full.Y + "," + full.Width + "," + full.Height);
                sb.AppendLine("maximized=" + (max ? "1" : "0"));
                if (hasCompactPos) sb.AppendLine("compactPos=" + compactPos.X + "," + compactPos.Y);
                sb.AppendLine("dark=" + (darkScheme ? "1" : "0"));
                sb.AppendLine("captionDark=" + (captionDark ? "1" : "0"));
                sb.AppendLine("caption=" + captionRgb.ToString("x6"));
                sb.AppendLine("text=" + textRgb.ToString("x6"));
                File.WriteAllText(statePath, sb.ToString());
            }
            catch { }
        }

        // ------------------------------------------------------------- test runs
        // MusicPlayer.exe --data-dir <dir> [--url u] [--script file.js]
        //                 [--result out.json] [--capture out.png]
        // Loads the page, optionally runs a script, saves what the page looks
        // like, then exits. Used to check the skin without a person watching.

        async void OnNavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if ((opts.Capture == null && opts.Script == null) || testStarted) return;
            testStarted = true;
            try
            {
                await Task.Delay(opts.Delay);
                if (opts.Script != null)
                    await web.CoreWebView2.ExecuteScriptAsync(File.ReadAllText(opts.Script, Encoding.UTF8));
                await Task.Delay(opts.Settle);

                if (opts.Result != null)
                {
                    string r = await web.CoreWebView2.ExecuteScriptAsync(
                        "JSON.stringify(window.__mpResult === undefined ? null : window.__mpResult)");
                    TryWrite(opts.Result, r);
                    testLog.AppendLine("# client=" + ClientSize.Width + "x" + ClientSize.Height +
                                       " compact=" + compact + " topmost=" + TopMost +
                                       " dark=" + darkScheme + " caption=" + captionRgb.ToString("x6") +
                                       " title=" + Text);
                    TryWrite(opts.Result + ".log", testLog.ToString());
                }
                if (opts.Capture != null)
                {
                    using (FileStream fs = File.Create(opts.Capture))
                        await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, fs);
                }
            }
            catch (Exception ex)
            {
                if (opts.Result != null) TryWrite(opts.Result + ".err", ex.ToString());
            }
            Close();
        }

        static void TryWrite(string path, string text)
        {
            try { File.WriteAllText(path, text, Encoding.UTF8); } catch { }
        }

        // Best effort: fails harmlessly if the folder is missing or in use.
        static void TryDeleteDirectory(string path)
        {
            try { if (Directory.Exists(path)) Directory.Delete(path, true); } catch { }
        }

        // Quote a string as a JavaScript string literal.
        static string JsString(string s)
        {
            var sb = new StringBuilder(s.Length + 64);
            sb.Append('"');
            foreach (char c in s)
            {
                switch (c)
                {
                    case '\\': sb.Append("\\\\"); break;
                    case '"': sb.Append("\\\""); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        // control characters and the two Unicode line separators
                        // (0x2028 / 0x2029) may not appear raw in a JS string literal
                        if (c < 0x20 || c == (char)0x2028 || c == (char)0x2029)
                            sb.Append("\\u").Append(((int)c).ToString("x4"));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
            return sb.ToString();
        }
    }
}
