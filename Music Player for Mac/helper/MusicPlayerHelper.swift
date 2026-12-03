// Music Player for Mac - the helper.
//
// What the Windows app does in src/NowPlaying.cs, for the Mac. A browser
// extension cannot put a window over other apps or talk to the Discord app,
// so the player's browser starts this small program for it (Chrome's "native
// messaging": install.sh registers it) and talks to it over its standard
// input and output for as long as the player is open. With it the player can
//   - slide a small card into a corner of the screen when the song changes,
//     over whatever app is in front, a full-screen one too (Card). It never
//     takes the keyboard or the mouse: clicks go straight through it.
//   - take commands from Focus, the focus clock (Control): play a playlist,
//     pause, resume, over a socket only this user can open.
//   - show the song on the listener's Discord profile (Discord), by talking
//     to the Discord app on this Mac over its local socket. Nothing goes
//     anywhere unless the listener switched that on and gave it an
//     application ID of their own.
//
// Messages, both ways: 4 bytes length (this Mac's byte order), then JSON
// {"t": "<the page's own message>"} - the same "verb|..." messages the page
// sends MusicPlayer.exe (see "Now playing, for the app" in app/ui/player.js):
//   in:   hello                      answered caps|popup,discord
//         popup|<0/1>|<tl/tr/bl/br>  popup|test   (shows a card now)
//         discord|<0/1>|<application id>
//         np|<fields separated by 0x1F>
//   out:  caps|popup,discord
//         discord|<on/wait/bad/err/off>
// It quits when the browser closes its side (the player was closed): the
// Discord status goes with it.
//
// Build: python3 tools/make-mac.py --helper   (a universal program, Apple
// silicon and Intel, from this one file; needs Xcode's command line tools).

import AppKit
import Darwin
import Foundation

signal(SIGPIPE, SIG_IGN)

// ------------------------------------------------------------ the browser --
enum Browser {
    static let queue = DispatchQueue(label: "browser.out")

    static func send(_ text: String) {
        queue.async {
            guard let body = try? JSONSerialization.data(withJSONObject: ["t": text]) else { return }
            var len = UInt32(body.count)
            var all = Data(bytes: &len, count: 4)
            all.append(body)
            _ = writeAll(1, all)
        }
    }

    // Everything the browser says is read here, on a thread of its own.
    static func listen(_ handle: @escaping (String) -> Void, closed: @escaping () -> Void) {
        let t = Thread {
            while true {
                guard let head = readAll(0, 4) else { break }
                let len = head.withUnsafeBytes { $0.loadUnaligned(as: UInt32.self) }
                if len > 8 << 20 { break }
                guard let body = readAll(0, Int(len)) else { break }
                if let obj = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
                   let text = obj["t"] as? String {
                    DispatchQueue.main.async { handle(text) }
                }
            }
            DispatchQueue.main.async { closed() }
        }
        t.name = "browser.in"
        t.start()
    }
}

func writeAll(_ fd: Int32, _ data: Data) -> Bool {
    return data.withUnsafeBytes { (raw: UnsafeRawBufferPointer) -> Bool in
        guard let base = raw.baseAddress else { return true }
        var off = 0
        while off < raw.count {
            let n = write(fd, base + off, raw.count - off)
            if n < 0 && errno == EINTR { continue }
            if n <= 0 { return false }
            off += n
        }
        return true
    }
}

func readAll(_ fd: Int32, _ n: Int) -> Data? {
    if n == 0 { return Data() }
    var buf = Data(count: n)
    var got = 0
    while got < n {
        let r = buf.withUnsafeMutableBytes { (p: UnsafeMutableRawBufferPointer) -> Int in
            read(fd, p.baseAddress! + got, n - got)
        }
        if r < 0 && errno == EINTR { continue }
        if r <= 0 { return nil }
        got += r
    }
    return buf
}

// --------------------------------------------------- other programs (Focus) --
// Focus, the focus clock, starts a playlist when a focus session starts and
// pauses the music for breaks. It connects to a socket that only this user
// can open, writes one line - play|<playlist name>, pause, resume, now and
// the like (see onControl in skin.js for the list) - and reads one line back.
// Focus's MUSIC CONTROL deck asks "now" about once a second while it shows. The page does the work (onControl in skin.js); this
// passes the line on as ctl|<n>|<line> and the answer back from ctlr|<n>|...
enum Control {
    static let path = NSHomeDirectory() + "/Library/Application Support/Music Player/control.sock"
    static var waiting: [String: Int32] = [:]        // (main thread only)
    static let verbs: Set<String> = ["play", "pause", "resume", "toggle", "stop", "prev", "next",
                                     "seek", "volume", "playlists", "now"]
    static var next = 1

    static func start() {
        let dir = (path as NSString).deletingLastPathComponent
        try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
        unlink(path)
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { return }
        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        let bytes = Array(path.utf8)
        let room = MemoryLayout.size(ofValue: addr.sun_path)
        guard bytes.count < room else { close(fd); return }
        withUnsafeMutablePointer(to: &addr.sun_path) {
            $0.withMemoryRebound(to: UInt8.self, capacity: room) { p in
                for (i, b) in bytes.enumerated() { p[i] = b }
                p[bytes.count] = 0
            }
        }
        let bound = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size)) }
        }
        guard bound == 0, listen(fd, 4) == 0 else { close(fd); return }
        chmod(path, 0o600)
        let t = Thread {
            while true {
                let c = accept(fd, nil, nil)
                if c < 0 { if errno == EINTR { continue }; break }
                serve(c)
            }
        }
        t.name = "control"
        t.start()
    }

    // (on the control thread) one line in; the answer goes out from answer()
    static func serve(_ c: Int32) {
        var tv = timeval(tv_sec: 3, tv_usec: 0)
        setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))
        var got = [UInt8]()
        var chunk = [UInt8](repeating: 0, count: 512)
        while got.count < 4096 && !got.contains(10) {
            let n = read(c, &chunk, chunk.count)
            if n < 0 && errno == EINTR { continue }
            if n <= 0 { break }
            got += chunk[0..<n]
        }
        guard let end = got.firstIndex(of: 10),
              let line = String(bytes: got[..<end], encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines),
              Control.verbs.contains(String(line.split(separator: "|", maxSplits: 1).first ?? ""))
        else {
            _ = writeAll(c, Data("err|unknown command\n".utf8))
            close(c)
            return
        }
        DispatchQueue.main.async {
            let id = String(next)
            next += 1
            waiting[id] = c
            Browser.send("ctl|" + id + "|" + line)
            DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
                if let fd = waiting.removeValue(forKey: id) {
                    _ = writeAll(fd, Data("err|Music Player did not answer\n".utf8))
                    close(fd)
                }
            }
        }
    }

    // ctlr|<n>|<answer> from the page
    static func answer(_ text: String) {
        let rest = text.dropFirst(5)
        guard let bar = rest.firstIndex(of: "|") else { return }
        let id = String(rest[..<bar])
        guard let fd = waiting.removeValue(forKey: id) else { return }
        let body = String(rest[rest.index(after: bar)...]).replacingOccurrences(of: "\n", with: " ")
        _ = writeAll(fd, Data((body + "\n").utf8))
        close(fd)
    }

    static func stop() { unlink(path) }
}

// ------------------------------------------------------------- the song --
// One "np|..." message from the page.
struct NowPlaying {
    var state = "stop"                  // play | pause | stop
    var key = ""                        // which song (and where in the queue)
    var title = "", artist = "", album = "", artUrl = ""
    var durMs: Int64 = 0, posMs: Int64 = 0
    var at = Date()
    // body top, body bottom, lettering, lamp, display, display ink (RRGGBB)
    var colours: [UInt32] = [0x263145, 0x141a27, 0xcfdaec, 0x5aa9ff, 0x050a12, 0x7cc4ff]
    var art: NSImage?                   // a small copy of the cover, when the page had one

    var playing: Bool { return state == "play" && !title.isEmpty }

    static func clip(_ s: Substring, _ max: Int) -> String {
        let t = s.trimmingCharacters(in: .whitespacesAndNewlines)
        return t.count > max ? String(t.prefix(max)) : t
    }

    // The fields are separated by the character 0x1F (see player.js).
    static func parse(_ body: String) -> NowPlaying? {
        let f = body.split(separator: "\u{1f}", omittingEmptySubsequences: false)
        if f.count < 9 { return nil }
        var np = NowPlaying()
        if f[0] == "play" || f[0] == "pause" || f[0] == "stop" { np.state = String(f[0]) }
        np.key = clip(f[1], 80)
        np.title = clip(f[2], 200)
        np.artist = clip(f[3], 200)
        np.album = clip(f[4], 200)
        if let n = Int64(f[5]), n >= 0, n < 86_400_000 { np.durMs = n }
        if let n = Int64(f[6]), n >= 0, n < 86_400_000 { np.posMs = n }
        let url = clip(f[7], 400)
        if url.lowercased().hasPrefix("https://"), !url.contains("\""), !url.contains("\\") { np.artUrl = url }
        let c = f[8].split(separator: ",", omittingEmptySubsequences: false)
        if c.count == 6 {
            let cols = c.compactMap { $0.count == 6 ? UInt32($0, radix: 16) : nil }
            if cols.count == 6 { np.colours = cols }
        }
        if f.count > 9, f[9].count > 200, f[9].count < 40000,
           let data = Data(base64Encoded: String(f[9])), let img = NSImage(data: data),
           img.size.width >= 16, img.size.width <= 600, img.size.height >= 16, img.size.height <= 600 {
            np.art = img
        }
        return np
    }
}

// ------------------------------------------------------------- the card --
func rgb(_ v: UInt32) -> NSColor {
    return NSColor(srgbRed: CGFloat((v >> 16) & 0xFF) / 255, green: CGFloat((v >> 8) & 0xFF) / 255,
                   blue: CGFloat(v & 0xFF) / 255, alpha: 1)
}

func mix(_ a: UInt32, _ b: UInt32, _ shareOfA: Double) -> UInt32 {
    func ch(_ s: UInt32) -> UInt32 {
        let x = Double((a >> s) & 0xFF) * shareOfA + Double((b >> s) & 0xFF) * (1 - shareOfA)
        return UInt32(max(0, min(255, x.rounded())))
    }
    return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

func shade(_ v: UInt32, _ keep: Double) -> UInt32 { return mix(v, 0x000000, keep) }

final class CardPanel: NSPanel {
    override var canBecomeKey: Bool { return false }
    override var canBecomeMain: Bool { return false }
}

final class CardView: NSView {
    var info: NowPlaying?
    var fallbackArt: NSImage?
    override var isFlipped: Bool { return true }

    override func draw(_ dirty: NSRect) {
        guard let np = info else { return }
        let all = bounds
        let shellA = np.colours[0], shellB = np.colours[1], lit = np.colours[3]
        let lcdBg = np.colours[4], lcdFg = np.colours[5]

        // the body: the chassis gradient, a light line along the top
        NSGradient(starting: rgb(shellA), ending: rgb(shellB))?.draw(in: all, angle: 90)
        rgb(mix(0xffffff, shellA, 0.17)).setFill()
        NSRect(x: 0, y: 0, width: all.width, height: 1).fill()

        // the display
        let lcd = all.insetBy(dx: 7, dy: 7)
        let lcdPath = NSBezierPath(roundedRect: lcd, xRadius: 6, yRadius: 6)
        rgb(lcdBg).setFill()
        lcdPath.fill()
        rgb(shade(shellB, 0.42)).setStroke()
        lcdPath.lineWidth = 1
        lcdPath.stroke()

        // the cover
        let side = lcd.height - 14
        let art = NSRect(x: lcd.minX + 7, y: lcd.minY + 7, width: side, height: side)
        let artPath = NSBezierPath(roundedRect: art, xRadius: 4, yRadius: 4)
        if let pic = np.art ?? fallbackArt {
            NSGraphicsContext.saveGraphicsState()
            artPath.addClip()
            pic.draw(in: art, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true,
                     hints: [.interpolation: NSImageInterpolation.high])
            NSGraphicsContext.restoreGraphicsState()
        } else {
            rgb(mix(lcdFg, lcdBg, 0.13)).setFill()
            artPath.fill()
        }
        rgb(mix(lcdFg, lcdBg, 0.22)).setStroke()
        artPath.lineWidth = 1
        artPath.stroke()

        // the words
        let x = art.maxX + 11, w = lcd.maxX - 9 - x
        let capY = lcd.minY + 9
        rgb(lit).setFill()
        NSBezierPath(ovalIn: NSRect(x: x, y: capY + 3, width: 6, height: 6)).fill()
        line("NOW PLAYING   再生中", NSFont.systemFont(ofSize: 9.5, weight: .bold), rgb(mix(lcdFg, lcdBg, 0.7)),
             NSRect(x: x + 11, y: capY - 0.5, width: w - 11, height: 14), kern: 0.6)
        line(np.title.isEmpty ? "Music Player" : np.title, NSFont.systemFont(ofSize: 15, weight: .bold),
             rgb(mix(lcdFg, 0xffffff, 0.55)), NSRect(x: x - 1, y: lcd.minY + 24, width: w + 1, height: 21))
        var by = np.artist
        if !np.album.isEmpty { by = by.isEmpty ? np.album : by + "  •  " + np.album }
        line(by, NSFont.systemFont(ofSize: 11.5, weight: .regular), rgb(mix(lcdFg, lcdBg, 0.82)),
             NSRect(x: x - 0.5, y: lcd.minY + 48, width: w + 0.5, height: 17))
    }

    private func line(_ s: String, _ font: NSFont, _ colour: NSColor, _ r: NSRect, kern: CGFloat = 0) {
        let para = NSMutableParagraphStyle()
        para.lineBreakMode = .byTruncatingTail
        var attrs: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: colour, .paragraphStyle: para]
        if kern != 0 { attrs[.kern] = kern }
        (s as NSString).draw(with: r, options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine], attributes: attrs)
    }
}

final class Card {
    static let inMs = 240.0, holdMs = 4600.0, outMs = 420.0
    let panel: CardPanel
    let view = CardView()
    var timer: Timer?
    var home = NSPoint.zero
    var slide: CGFloat = 0
    var phase = 0                       // 0 hidden, 1 coming, 2 staying, 3 going
    var t0 = Date()

    init(fallback: NSImage?) {
        panel = CardPanel(contentRect: NSRect(x: 0, y: 0, width: 372, height: 92),
                          styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: true)
        // above everything, a full-screen app too; never focused; on every
        // Space; not in the window cycle; the mouse goes through it
        // (isFloatingPanel first: it sets the level of its own)
        panel.isFloatingPanel = true
        panel.level = .statusBar
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.ignoresMouseEvents = true
        panel.hidesOnDeactivate = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.isReleasedWhenClosed = false
        panel.title = "Music Player - now playing"
        view.fallbackArt = fallback
        view.wantsLayer = true
        view.layer?.cornerRadius = 10
        view.layer?.masksToBounds = true
        view.layer?.borderWidth = 1
        panel.contentView = view
    }

    // corner: tl | tr | bl | br
    func show(_ np: NowPlaying, corner: String) {
        let c = Array(corner.count == 2 ? corner : "tr")
        let left = c[1] == "l", top = c[0] == "t"
        // on the screen with the mouse pointer on it, inside the menu bar and the Dock
        let mouse = NSEvent.mouseLocation
        let screen = NSScreen.screens.first { NSMouseInRect(mouse, $0.frame, false) } ?? NSScreen.main ?? NSScreen.screens.first
        guard let area = screen?.visibleFrame else { return }
        let w: CGFloat = 372, h: CGFloat = 92, m: CGFloat = 18
        home = NSPoint(x: left ? area.minX + m : area.maxX - m - w, y: top ? area.maxY - m - h : area.minY + m)
        slide = 30 * (left ? -1 : 1)
        view.info = np
        view.layer?.borderColor = rgb(shade(np.colours[1], 0.45)).cgColor
        view.needsDisplay = true
        if phase == 0 || phase == 3 {
            phase = 1
            panel.alphaValue = 0
            panel.setFrame(NSRect(x: home.x + slide, y: home.y, width: w, height: h), display: false)
        } else {
            phase = 2                   // already up: the new song takes its place
            panel.setFrame(NSRect(x: home.x, y: home.y, width: w, height: h), display: true)
            panel.alphaValue = 1
        }
        panel.orderFrontRegardless()
        panel.invalidateShadow()
        t0 = Date()
        // (tests) MP_HELPER_SNAPSHOT=<file.png>: a picture of each card shown
        if let shot = ProcessInfo.processInfo.environment["MP_HELPER_SNAPSHOT"], !shot.isEmpty {
            view.frame = NSRect(x: 0, y: 0, width: w, height: h)
            if let rep = view.bitmapImageRepForCachingDisplay(in: view.bounds) {
                view.cacheDisplay(in: view.bounds, to: rep)
                try? rep.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: shot))
            }
        }
        if timer == nil {
            let t = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.step() }
            RunLoop.main.add(t, forMode: .common)
            timer = t
        }
    }

    // the cover arrived a moment after the song: put it on the card that is up
    func repaint(_ np: NowPlaying) {
        if phase == 0 { return }
        view.info = np
        view.needsDisplay = true
    }

    private func step() {
        let t = Date().timeIntervalSince(t0) * 1000
        switch phase {
        case 1:
            let k = min(1, t / Card.inMs), e = 1 - pow(1 - k, 3)
            panel.alphaValue = CGFloat(e)
            panel.setFrameOrigin(NSPoint(x: home.x + slide * CGFloat(1 - e), y: home.y))
            if k >= 1 { phase = 2; t0 = Date() }
        case 2:
            if t > Card.holdMs { phase = 3; t0 = Date() }
        case 3:
            let k = min(1, t / Card.outMs)
            panel.alphaValue = CGFloat(1 - k)
            if k >= 1 { phase = 0; panel.orderOut(nil); stop() }
        default:
            stop()
        }
    }

    private func stop() { timer?.invalidate(); timer = nil }
}

// -------------------------------------------------------------- Discord --
// The Discord app on this Mac listens on a socket in this user's temporary
// folder (discord-ipc-0 ... 9). A message is: 4 bytes what it is, 4 bytes how
// long (both little-endian), then JSON. First a handshake with the
// application ID, then SET_ACTIVITY whenever the song changes. Closing the
// socket clears it.
final class Discord {
    static let opHandshake: UInt32 = 0, opFrame: UInt32 = 1, opClose: UInt32 = 2, opPing: UInt32 = 3, opPong: UInt32 = 4
    static let minGap = 4.2             // Discord takes 5 updates per 20 seconds
    let report: (String) -> Void        // on | wait | bad | err | off, for the settings panel
    let gate = NSLock(), writing = NSLock()
    let wake = DispatchSemaphore(value: 0)
    let answered = DispatchSemaphore(value: 0)
    var enabled = false
    var clientId = ""
    var want = ""                       // the activity wanted (JSON, or "" for none)
    var sent: String? = nil             // the one Discord has
    var badId = ""                      // an ID Discord turned down: not tried again
    var said = ""
    var lastSend = Date.distantPast
    var worker: Thread?
    var quit = false
    var fd: Int32 = -1
    var ready = false, refused = false, broken = false
    var socketId = ""
    var shownSong = ""                  // what the wanted activity is about
    var shownStart: Int64 = 0           // and when that song started, as told to Discord
    let pid = getpid()

    init(report: @escaping (String) -> Void) { self.report = report }

    static func isId(_ s: String) -> Bool {
        return s.count >= 15 && s.count <= 22 && s.allSatisfy { $0 >= "0" && $0 <= "9" }
    }

    func configure(on: Bool, id: String) {
        gate.lock()
        enabled = on && Discord.isId(id)
        clientId = enabled ? id : ""
        if worker == nil && enabled {
            let t = Thread { [weak self] in self?.run() }
            t.name = "discord"
            worker = t
            t.start()
        }
        gate.unlock()
        wake.signal()
    }

    func show(_ np: NowPlaying) {
        let playing = np.playing
        let song = playing ? [np.title, np.artist, np.album, np.artUrl, String(np.durMs)].joined(separator: "\u{1f}") : ""
        let start = playing ? Int64(np.at.timeIntervalSince1970 * 1000) - np.posMs : 0
        gate.lock()
        // the same song, about where it was said to be: nothing new for
        // Discord (it takes only a few updates a minute)
        if playing && song == shownSong && abs(start - shownStart) < 3000 { gate.unlock(); return }
        shownSong = song
        shownStart = start
        want = playing ? Discord.activityJson(np, start) : ""
        gate.unlock()
        wake.signal()
    }

    func close() {
        gate.lock()
        quit = true
        gate.unlock()
        wake.signal()
        drop()
    }

    // Discord wants 2 to 128 characters in each line it shows.
    static func line(_ s: String) -> String {
        var t = s
        if t.count > 128 { t = String(t.prefix(127)) + "…" }
        if t.count == 1 { t += "\u{2800}" }
        return t
    }

    static func activityJson(_ np: NowPlaying, _ start: Int64) -> String {
        var a: [String: Any] = ["type": 2, "details": line(np.title)]      // 2 = "Listening to"
        if !np.artist.isEmpty { a["state"] = line(np.artist) }
        if np.durMs > 0 { a["timestamps"] = ["start": start, "end": start + np.durMs] }
        if !np.artUrl.isEmpty && np.artUrl.count <= 256 {
            var assets: [String: Any] = ["large_image": np.artUrl]
            if !np.album.isEmpty { assets["large_text"] = line(np.album) }
            a["assets"] = assets
        }
        guard let d = try? JSONSerialization.data(withJSONObject: a, options: [.sortedKeys]) else { return "" }
        return String(decoding: d, as: UTF8.self)
    }

    private func say(_ state: String) {
        if state == said { return }
        said = state
        report(state)
    }

    // ---- the socket ----
    private func write(_ op: UInt32, _ json: String) -> Bool {
        let s = fd
        if s < 0 { return false }
        let body = Data(json.utf8)
        var head = [UInt32(op).littleEndian, UInt32(body.count).littleEndian]
        var all = Data(bytes: &head, count: 8)
        all.append(body)
        writing.lock()
        defer { writing.unlock() }
        return writeAll(s, all)
    }

    // Everything Discord says is read here, on a thread of its own.
    private func listen(_ s: Int32) {
        while !quit && fd == s {
            guard let head = readAll(s, 8) else { break }
            let op = head.withUnsafeBytes { UInt32(littleEndian: $0.loadUnaligned(fromByteOffset: 0, as: UInt32.self)) }
            let len = head.withUnsafeBytes { UInt32(littleEndian: $0.loadUnaligned(fromByteOffset: 4, as: UInt32.self)) }
            if len > 1 << 20 { break }
            guard let body = readAll(s, Int(len)) else { break }
            let text = String(decoding: body, as: UTF8.self)
            if op == Discord.opPing { _ = write(Discord.opPong, text) }
            else if op == Discord.opClose {
                // 4000 = it does not know that application ID
                if text.contains("4000") || text.contains("nvalid") { refused = true }
                break
            } else if op == Discord.opFrame && text.contains("\"READY\"") { ready = true }
            answered.signal()
        }
        if fd == s { broken = true }
        answered.signal()
        wake.signal()
    }

    private func drop() {
        let s = fd
        fd = -1
        ready = false
        sent = nil
        if s >= 0 { shutdown(s, SHUT_RDWR); Darwin.close(s) }
    }

    // Where the Discord app keeps its sockets: this user's temporary folder.
    private static func socketPaths() -> [String] {
        var dirs: [String] = []
        if let t = ProcessInfo.processInfo.environment["TMPDIR"], !t.isEmpty { dirs.append(t) }
        var buf = [CChar](repeating: 0, count: 1024)
        if confstr(_CS_DARWIN_USER_TEMP_DIR, &buf, buf.count) > 0 {
            let t = String(cString: buf)
            if !t.isEmpty { dirs.append(t) }
        }
        dirs.append("/tmp/")
        var seen = Set<String>(), out: [String] = []
        for d in dirs {
            let dir = d.hasSuffix("/") ? d : d + "/"
            if !seen.insert(dir).inserted { continue }
            for i in 0..<10 { out.append(dir + "discord-ipc-\(i)") }
        }
        return out
    }

    private static func connectUnix(_ path: String) -> Int32 {
        let s = socket(AF_UNIX, SOCK_STREAM, 0)
        if s < 0 { return -1 }
        var on: Int32 = 1
        setsockopt(s, SOL_SOCKET, SO_NOSIGPIPE, &on, socklen_t(MemoryLayout<Int32>.size))
        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        let bytes = Array(path.utf8)
        let room = MemoryLayout.size(ofValue: addr.sun_path)
        if bytes.count >= room { Darwin.close(s); return -1 }
        withUnsafeMutableBytes(of: &addr.sun_path) { p in
            for (i, b) in bytes.enumerated() { p[i] = b }
            p[bytes.count] = 0
        }
        addr.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
        let r = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { connect(s, $0, socklen_t(MemoryLayout<sockaddr_un>.size)) }
        }
        if r != 0 { Darwin.close(s); return -1 }
        return s
    }

    private func connectTo(_ id: String) -> Bool {
        refused = false
        broken = false
        ready = false
        let paths = Discord.socketPaths().filter { FileManager.default.fileExists(atPath: $0) }
        if paths.isEmpty { say("wait"); return false }
        for p in paths where fd < 0 {
            let s = Discord.connectUnix(p)
            if s >= 0 { fd = s }
        }
        if fd < 0 { say("wait"); return false }
        socketId = id
        while answered.wait(timeout: .now()) == .success {}
        let s = fd
        let t = Thread { [weak self] in self?.listen(s) }
        t.name = "discord.in"
        t.start()
        let hello = "{\"v\":1,\"client_id\":\"\(id)\"}"
        if !write(Discord.opHandshake, hello) { drop(); say("err"); return false }
        _ = answered.wait(timeout: .now() + 5)
        if refused { badId = id; drop(); say("bad"); return false }
        if !ready { drop(); say("err"); return false }
        say("on")
        return true
    }

    private func run() {
        while true {
            _ = wake.wait(timeout: .now() + (fd < 0 ? 15 : 30))
            gate.lock()
            let stop = quit, on = enabled, id = clientId, a = want
            gate.unlock()
            if stop { break }
            if !on { drop(); say("off"); continue }
            if broken || (fd >= 0 && socketId != id) { drop(); broken = false }
            if id == badId { say("bad"); continue }
            if fd < 0 && !connectTo(id) { continue }
            if a == (sent ?? "") { continue }
            let wait = Discord.minGap - Date().timeIntervalSince(lastSend)
            if wait > 0 {
                Thread.sleep(forTimeInterval: wait)
                wake.signal()           // then look again: the newest song wins
                continue
            }
            let msg = "{\"cmd\":\"SET_ACTIVITY\",\"args\":{\"pid\":\(pid)" + (a.isEmpty ? "" : ",\"activity\":" + a) +
                "},\"nonce\":\"\(UUID().uuidString.lowercased())\"}"
            if write(Discord.opFrame, msg) { sent = a; lastSend = Date() }
            else { drop(); say("err") }
        }
        drop()
    }
}

// --------------------------------------------------------- the helper --
// The processes above this one: the player's browser, which started it.
func ancestors() -> Set<pid_t> {
    var out = Set<pid_t>()
    var p = getppid()
    for _ in 0..<6 {
        if p <= 1 || out.contains(p) { break }
        out.insert(p)
        var info = kinfo_proc()
        var size = MemoryLayout<kinfo_proc>.stride
        var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, p]
        if sysctl(&mib, 4, &info, &size, nil, 0) != 0 || size == 0 { break }
        p = info.kp_eproc.e_ppid
    }
    return out
}

final class Helper {
    let browser = ancestors()
    var card: Card?
    var fallback: NSImage?
    var popupOn = true
    var popupPos = "tr"
    var nowPlaying: NowPlaying?
    var cardKey = ""
    var cardSoon: Timer?
    lazy var discord = Discord(report: { state in Browser.send("discord|" + state) })
    var discordUsed = false

    init() {
        // the player's own picture, for a song without a cover
        let exe = URL(fileURLWithPath: CommandLine.arguments[0]).resolvingSymlinksInPath()
        let icon = exe.deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("extension").appendingPathComponent("icon128.png")
        fallback = NSImage(contentsOf: icon)
    }

    func handle(_ text: String) {
        let p = text.split(separator: "|", maxSplits: 2, omittingEmptySubsequences: false).map(String.init)
        switch p[0] {
        case "hello":
            Browser.send("caps|popup,discord")
        case "popup":
            if p.count >= 2 && p[1] == "test" { showCard(asked: true) }
            else if p.count >= 3 {
                popupOn = p[1] == "1"
                if ["tl", "tr", "bl", "br"].contains(p[2]) { popupPos = p[2] }
            }
        case "discord":
            if p.count >= 3 {
                let id = String(p[2].prefix(22))
                if p[1] == "1" || discordUsed {
                    discordUsed = true
                    discord.configure(on: p[1] == "1", id: id)
                } else {
                    Browser.send("discord|off")
                }
            }
        case "np":
            onNowPlaying(String(text.dropFirst(3)))
        case "ctlr":
            Control.answer(text)
        default:
            break
        }
    }

    func onNowPlaying(_ body: String) {
        guard var np = NowPlaying.parse(body) else { return }
        let sameSong = nowPlaying?.key == np.key
        if sameSong && np.art == nil { np.art = nowPlaying?.art }
        nowPlaying = np
        if discordUsed { discord.show(np) }
        if sameSong { card?.repaint(np) }
        // A new song started: a card, a moment later - the cover follows the
        // song by a beat, and skipping through songs should not flash a card
        // for each.
        if !np.playing || np.key.isEmpty || np.key == cardKey { return }
        cardKey = np.key
        cardSoon?.invalidate()
        let t = Timer(timeInterval: 0.9, repeats: false) { [weak self] _ in self?.showCard(asked: false) }
        RunLoop.main.add(t, forMode: .common)
        cardSoon = t
    }

    // Would a card tell the listener anything? Not while the player's own
    // browser is the app in front.
    func cardWanted() -> Bool {
        guard let front = NSWorkspace.shared.frontmostApplication else { return true }
        return !browser.contains(front.processIdentifier)
    }

    func showCard(asked: Bool) {
        var np = nowPlaying ?? NowPlaying()
        if np.title.isEmpty {
            if !asked { return }
            let cols = np.colours
            np = NowPlaying()               // SHOW ONE with nothing playing: a sample
            np.title = "Song title"
            np.artist = "Artist"
            np.album = "Album"
            np.colours = cols
        }
        if !asked && (!popupOn || !np.playing || !cardWanted()) { return }
        if card == nil { card = Card(fallback: fallback) }
        card?.show(np, corner: popupPos)
    }

    func closed() {
        Control.stop()
        if discordUsed { discord.close() }
        exit(0)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)     // no Dock icon, no menu bar
let helper = Helper()
Control.start()
Browser.listen({ helper.handle($0) }, closed: { helper.closed() })
app.run()
