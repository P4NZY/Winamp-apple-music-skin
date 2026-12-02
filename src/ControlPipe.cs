// Music Player - commands from other programs on this computer.
//
// Focus, the focus clock, starts a playlist when a focus session starts and
// pauses the music for breaks. It opens the named pipe
// "MusicPlayer.control.<user name>", writes one line - play|<playlist name>,
// pause, resume, now and the like (see onControl in player.js) - and reads
// one line back. The page does the work (onControl in
// player.js); this passes the line on as ctl|<n>|<line> and sends the page's
// ctlr|<n>|<answer> back down the pipe.
//
// C# 5, like the rest (built by build.ps1 with the compiler in Windows).

using System;
using System.Collections.Generic;
using System.IO.Pipes;
using System.Text;
using System.Threading;

namespace MusicPlayerApp
{
    internal sealed class ControlPipe : IDisposable
    {
        public static string PipeName { get { return "MusicPlayer.control." + Environment.UserName; } }

        // what the page answers to (see onControl in player.js)
        static readonly string[] Verbs = { "play", "pause", "resume", "toggle", "stop", "prev", "next",
                                           "seek", "volume", "playlists", "now" };

        readonly SynchronizationContext ui;
        readonly Action<string> toPage;             // called on the window's thread
        readonly Dictionary<string, NamedPipeServerStream> waiting = new Dictionary<string, NamedPipeServerStream>();
        int next = 1;
        volatile bool stopped;

        public ControlPipe(SynchronizationContext ui, Action<string> toPage)
        {
            this.ui = ui;
            this.toPage = toPage;
            Thread t = new Thread(Run);
            t.IsBackground = true;
            t.Name = "control";
            t.Start();
        }

        void Run()
        {
            while (!stopped)
            {
                NamedPipeServerStream pipe = null;
                try
                {
                    pipe = new NamedPipeServerStream(PipeName, PipeDirection.InOut, 4, PipeTransmissionMode.Byte, PipeOptions.None);
                    pipe.WaitForConnection();
                    if (stopped) { pipe.Dispose(); return; }
                    string line = ReadLine(pipe);
                    string verb = line == null ? "" : line.Split('|')[0];
                    if (Array.IndexOf(Verbs, verb) < 0)
                    {
                        Reply(pipe, "err|unknown command");
                        continue;
                    }
                    NamedPipeServerStream p = pipe;
                    ui.Post(delegate { Forward(p, line); }, null);
                }
                catch
                {
                    try { if (pipe != null) pipe.Dispose(); } catch { }
                    if (!stopped) Thread.Sleep(250);
                }
            }
        }

        static string ReadLine(NamedPipeServerStream pipe)
        {
            List<byte> got = new List<byte>();
            byte[] one = new byte[1];
            while (got.Count < 4096)
            {
                int n = pipe.Read(one, 0, 1);
                if (n <= 0) break;
                if (one[0] == 10) return Encoding.UTF8.GetString(got.ToArray()).Trim();
                got.Add(one[0]);
            }
            return null;
        }

        // (window's thread)
        void Forward(NamedPipeServerStream pipe, string line)
        {
            string id = (next++).ToString();
            waiting[id] = pipe;
            toPage("ctl|" + id + "|" + line);
            System.Windows.Forms.Timer late = new System.Windows.Forms.Timer();
            late.Interval = 8000;
            late.Tick += delegate
            {
                late.Stop();
                late.Dispose();
                NamedPipeServerStream p;
                if (waiting.TryGetValue(id, out p))
                {
                    waiting.Remove(id);
                    Reply(p, "err|Music Player did not answer");
                }
            };
            late.Start();
        }

        /// ctlr|<n>|<answer> from the page (window's thread).
        public void Answer(string msg)
        {
            string rest = msg.Substring(5);
            int bar = rest.IndexOf('|');
            if (bar <= 0) return;
            string id = rest.Substring(0, bar);
            NamedPipeServerStream p;
            if (!waiting.TryGetValue(id, out p)) return;
            waiting.Remove(id);
            Reply(p, rest.Substring(bar + 1).Replace('\n', ' '));
        }

        static void Reply(NamedPipeServerStream pipe, string text)
        {
            try
            {
                byte[] b = Encoding.UTF8.GetBytes(text + "\n");
                pipe.Write(b, 0, b.Length);
                pipe.Flush();
                pipe.WaitForPipeDrain();
            }
            catch { }
            try { pipe.Dispose(); } catch { }
        }

        public void Dispose()
        {
            stopped = true;
            // (wakes the thread that waits for a connection)
            try
            {
                using (NamedPipeClientStream c = new NamedPipeClientStream(".", PipeName))
                    c.Connect(200);
            }
            catch { }
            foreach (NamedPipeServerStream p in waiting.Values) { try { p.Dispose(); } catch { } }
            waiting.Clear();
        }
    }
}
