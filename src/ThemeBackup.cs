// Music Player - a spare copy of the listener's own themes.
//
// The themes somebody made live in the browser engine's profile: the list of
// them (and the player's settings) in the page's storage, "Local Storage"; their
// pictures, videos and fonts in its database, "IndexedDB". No update touches
// those, but they are the one thing in this app that cannot be downloaded
// again. So once a day, before the engine opens the profile, both folders are
// copied to
//     Theme backups\<date>-<time>      beside the profile
// and the newest three copies are kept. (On a Mac, install.sh does this at
// every update.)
//
// The originals are only read, and opened in a way that lets anybody else use,
// change or delete them meanwhile: an engine that cannot get at its storage may
// well throw it away and begin a new one. Nor may the copy hold the player up:
// it has a few seconds, and whatever goes wrong is a line in player.log.
//
// C# 5, like the rest (built by build.ps1 with the compiler in Windows).

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;

namespace MusicPlayerApp
{
    internal static class ThemeBackup
    {
        const int Keep = 3;
        const string Stamp = "yyyy-MM-dd-HHmmss";           // a copy's name; a folder called anything else is never removed
        const string Note = "HOW TO PUT IT BACK.txt";       // written last: a copy without it was never finished
        static readonly string[] Parts = { "Local Storage", "IndexedDB" };

        /// <summary>Makes today's copy, if there is none yet. Never throws.</summary>
        /// <param name="profile">the engine's folder with the two in it (...\EBWebView\Default)</param>
        /// <param name="folder">where the copies go</param>
        /// <param name="mostMs">how long it may take</param>
        /// <returns>a line for player.log, or null when there is nothing to say</returns>
        public static string Make(string profile, string folder, DateTime now, int mostMs)
        {
            var clock = Stopwatch.StartNew();
            string name = now.ToString(Stamp, CultureInfo.InvariantCulture), today = name.Substring(0, 10);
            string copy = Path.Combine(folder, name), tried = Path.Combine(folder, "last.txt");
            if (Directory.Exists(copy)) return null;
            try
            {
                if (File.Exists(tried) && File.ReadAllText(tried).Trim() == today) return null;
                long size = SizeOf(profile);
                if (size == 0) return null;                 // a new profile: nothing in it yet

                Directory.CreateDirectory(folder);
                // (a gigabyte has to be left over: on a full disk the engine begins to throw stored things away)
                if (new DriveInfo(Path.GetPathRoot(Path.GetFullPath(folder))).AvailableFreeSpace < size + (1L << 30))
                    throw new IOException("the disk is nearly full");
                File.WriteAllText(tried, today);

                var buffer = new byte[1 << 20];
                foreach (string part in Parts)
                    if (Directory.Exists(Path.Combine(profile, part)))
                        CopyFolder(Path.Combine(profile, part), Path.Combine(copy, part), buffer, clock, mostMs);
                if (SizeOf(profile) != size) throw new IOException("the profile was in use");
                File.WriteAllText(Path.Combine(copy, Note), HowTo(name, profile), Encoding.UTF8);

                try { DropOld(folder, copy, size); } catch { }
                return "themes: a spare copy (" + Math.Max(1, size / 1024) + " KB) is in " + Path.Combine(Path.GetFileName(folder), name);
            }
            catch (Exception ex)
            {
                Remove(copy);
                // what went wrong at once may be tried again at the next start; what
                // takes too long is waited for only once a day
                if (clock.ElapsedMilliseconds < mostMs) { try { File.Delete(tried); } catch { } }
                return "themes: no spare copy (" + ex.Message + ")";
            }
        }

        static long SizeOf(string dir)
        {
            long size = 0;
            foreach (string part in Parts)
            {
                var d = new DirectoryInfo(Path.Combine(dir, part));
                if (d.Exists) foreach (FileInfo f in d.GetFiles("*", SearchOption.AllDirectories)) size += f.Length;
            }
            return size;
        }

        // (The engine keeps a lock on the empty file LOCK while it is running, so
        // the profile of one that is still at work ends the copy right there.)
        static void CopyFolder(string from, string to, byte[] buffer, Stopwatch clock, int mostMs)
        {
            Directory.CreateDirectory(to);
            foreach (string file in Directory.GetFiles(from))
            {
                using (var r = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                using (var w = new FileStream(Path.Combine(to, Path.GetFileName(file)), FileMode.CreateNew, FileAccess.Write))
                {
                    int n;
                    while ((n = r.Read(buffer, 0, buffer.Length)) > 0)
                    {
                        w.Write(buffer, 0, n);
                        if (clock.ElapsedMilliseconds > mostMs) throw new IOException("it took too long");
                    }
                }
            }
            foreach (string dir in Directory.GetDirectories(from))
                CopyFolder(dir, Path.Combine(to, Path.GetFileName(dir)), buffer, clock, mostMs);
        }

        // The newest three stay, today's among them. A profile that was emptied must
        // not push out the last full copy, though: of the older ones, the largest
        // stays as well if it is more than twice the size of today's.
        static void DropOld(string folder, string copy, long size)
        {
            var old = new List<string>();
            foreach (string dir in Directory.GetDirectories(folder))
            {
                DateTime when;
                if (dir == copy || !DateTime.TryParseExact(Path.GetFileName(dir), Stamp, CultureInfo.InvariantCulture, DateTimeStyles.None, out when)) continue;
                if (File.Exists(Path.Combine(dir, Note))) old.Add(dir); else Remove(dir);
            }
            old.Sort(StringComparer.Ordinal);
            old.Reverse();                                  // newest first

            string full = null;
            long most = size * 2;
            for (int i = Keep - 1; i < old.Count; i++)
            {
                long n = SizeOf(old[i]);
                if (n > most) { most = n; full = old[i]; }
            }
            for (int i = Keep - 1; i < old.Count; i++)
                if (old[i] != full) Remove(old[i]);
        }

        static void Remove(string dir)
        {
            try { if (Directory.Exists(dir)) Directory.Delete(dir, true); } catch { }
        }

        static string HowTo(string name, string profile)
        {
            return string.Join(Environment.NewLine, new string[] {
                "A copy of Music Player's themes and settings, made by the player on " + name + ".",
                "",
                "To put it back (only if your themes or settings are gone):",
                "  1. Close Music Player.",
                "  2. Paste this into the address bar of File Explorer and press Enter:",
                "       " + profile,
                "  3. Rename the folders \"Local Storage\" and \"IndexedDB\" there, to",
                "     \"Local Storage old\" and \"IndexedDB old\", say. (Copying over them would",
                "     mix the two.)",
                "  4. Copy the \"Local Storage\" and \"IndexedDB\" next to this file to there.",
                "  5. Open Music Player.",
                "" });
        }
    }
}
