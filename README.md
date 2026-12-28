# Winapp Apple Music Skin

A retro hi-fi player for Apple Music on Windows and Mac: a Winamp-style deck with Japanese labels. It wraps Apple's web player (music.apple.com) and draws its own interface over it, so your library, playlists and streaming work just as they do in Apple Music. On Windows it is a small app of its own; on a Mac it runs in Chrome, Edge or Brave, in a window of its own with a Dock icon (see [Mac](#mac)).

Unofficial, not made by or affiliated with Apple. You need an Apple Music subscription.

Looking for Spotify and SoundCloud? The same player for those is [Stream Player](https://github.com/P4NZY/stream-player-mac) (Mac).

## Features

- **Two layouts.** The full player opens as **the terminal** (音響端末, V2), laid out like a cyberdeck:
  - a rail of function keys down the left: F1 folds the library away, F2 to F4 switch the lyrics, visualizer and queue, F5 fills the window with the visualizer, F6 opens themes and settings, F7 Apple Music's own pages, F8 the compact player
  - the library in the middle
  - the song playing on the right, on a data disc that turns while it plays, with the clock and the keys, and the visualizer, lyrics and queue under them
  - search, the song's BPM and (Mac) the equalizer along the top, and the timeline along the bottom. Click the equalizer's little bars to set its bands
  - a short start-up sequence when it opens (you can switch it off)
  - in a small window the library becomes a drawer and the song a bar along the top

  **V1**, the last switch in SETTINGS (the second tab of the THEMES window), brings back the classic layout described below. In V1, the **V2** key at the top, next to COMPACT, goes back to the terminal.
- **Deck:** time display, level meter, transport keys and volume across the top. Click the small meter to change what it shows: rows of lamps, classic green-to-red bars, or an oscilloscope.
- **Library:** your playlists, songs, albums and artists, plus search across the whole Apple Music catalog: artists first, in one row (SHOW ALL opens the rest), then your own songs and Apple's, with SHOW MORE under each list. Click a column's name to sort a list by it, once more to turn it around, a third time for the usual order; the magnifier (or Ctrl+F, on a Mac Cmd+F) filters it as you type. The player opens on the page you left. Songs you add to your library or to a playlist sync to your other devices.
- **Visualizer panel:** 15 WebGL effects (waves, stars, tunnel, plasma, sakura, fireworks and more) that move with the music.
- **Lyrics panel** that follows the song.
- **Song menu:** right-click a song (or press its … key, or Shift+F10): play it, now, next or last, go to its artist or album, add it to your library or a playlist, or take it out of there again (it asks first).
- **Queue panel.** Take a song out with the × on its row or Delete, drag it to another place, or CLEAR everything after the one playing; UNDO brings it back. With shuffle on, the song you click plays first and the rest is shuffled after it.
- **Tempo on the deck:** the song display shows the song's BPM where Winamp showed the bitrate. Apple doesn't publish tempos, so the player works it out itself from the song's 30-second preview, once per song, and remembers it. It shows "— BPM" while it is working, and for songs it can't time: ones with no steady beat, and your own uploads (they have no preview).
- **Recommendations:** GET RECOMMENDATIONS under the queue opens a small window of eight songs that go with the one playing. The player picks them itself instead of asking Apple Music: songs by related artists (from Deezer's public catalog, no account or key needed) and songs in your library by those artists, ranked by how closely the artist is related, genres in common, tempo, era and how well known the song is. Play one now, next or at the end of the queue, or right-click it for the song menu (add to your library or a playlist). MORE shows eight others.
- **Your own playlist order:** drag playlists, or use Alt+↑ / Alt+↓. RESET goes back to Apple's order, and UNDO, in its place, to yours.
- **25 colour themes**, some of them with details of their own:
  - four cyberpunk ones: Terminal, VFD (aqua glass, amber lamps), Hazard (yellow frames, hazard stripes, split-colour titles) and Neon Noir (neon frames, chrome titles). In V1 they dress the classic layout as a cyberdeck
  - three Aero ones, glass panes over pixel art, after the Vocaloid desktops of 2007: Vocalo (a teal sky and cherry blossom), Ramune (a summer sea) and Nightcore (a city at night)
  - Hatsune Miku, Kasane Teto and Ado

  And an **Album cover** theme that takes its colours from the cover of the song playing and glides to the next song's, with the cover itself, blurred, behind the player.
- **Themes of your own:** pick every colour, the lettering (a few fonts every computer has, or a font file of your own), and pictures: a photo, a moving GIF or a short video behind the whole player, and one of its own for each part if you like (the compact player, the top with the deck, the library, the list, the lyrics, the queue), picked on a little map of the player. Drag on a picture to choose which part of it shows, scroll to zoom; fill, fit, stretch or tile it, mirror it, and set its tint, blur, brightness, colour strength and how see-through the displays over it are. EXPORT saves a theme as one `.mpskin` file, pictures and font included, and IMPORT opens it on your other computer, Windows or Mac.
- **While you play something else:** a small "now playing" card slides into a corner of the screen when the song changes, over whatever is in front: on Windows including a game set to windowed fullscreen, on a Mac including a full-screen app. And, if you switch it on, the song shows on your Discord profile (see [Discord](#discord)).
- **Equalizer** (Mac): ten bands and a preamp, with presets (rock, pop, dance, bass, treble, vocal, classical), under SETTINGS. In the terminal, its bars at the top open the same bands as faders. It shapes the music on its way to the speakers, using the same listening the visualizer uses. Windows can't offer it: the app only hears what WebView2 plays and can't change it.
- **Compact player** (Ctrl+M) that can stay above everything: on Windows including fullscreen browsers and games in windowed fullscreen, on a Mac in a small window of its own that floats above every app.

## Run it on Windows

Needs Windows 11 (the WebView2 runtime it uses is built in).

1. Download this repository (**Code → Download ZIP**) and extract it.
2. Run `app\MusicPlayer.exe`. The app isn't signed, so Windows may warn about an unknown publisher: **More info → Run anyway**.
3. Sign in on Apple's sign-in page inside the window.

## Mac

The same player for a Mac, in `Music Player for Mac/`. Needs Google Chrome, Microsoft Edge or Brave.

1. Download this repository (**Code → Download ZIP**) and extract it.
2. Open Terminal, type `bash ` (with a space), drag `Music Player for Mac/install.sh` into the window and press Return.
3. Music Player opens. With Edge or Brave it is ready straight away; Chrome no longer loads extensions from the command line, so the first time it opens Chrome's Extensions page with directions for switching the player on (Load unpacked).
4. Sign in to Apple Music in the window (the OPEN APPLE MUSIC key, then Apple's own Sign In).

The installer makes a **Music Player** app in your Applications folder: it opens the player in a browser profile of its own (with Brave it switches Widevine on, which Apple's full songs need) and stays open while the player does, so the Dock shows the dot under it. The visualizer follows the music by itself, and the compact player floats above every app. `Music Player for Mac/READ ME FIRST.txt` has the details.

## Discord

Off until you switch it on (THEMES, then the SETTINGS tab, "While you play"). Discord shows a song under an "application" that belongs to you, so make one once:

1. Open [discord.com/developers/applications](https://discord.com/developers/applications) and press **New Application**. The name you give it is what friends see: "Listening to" and that name.
2. Copy its **Application ID** and paste it into the box in the player.

While it is on, the title, artist, album and cover address of what you play go to the Discord app on your computer, and from there to Discord. Pause, or close the player, and it goes away again. The Discord desktop app has to be running. On a Mac this, and the "now playing" card, come from a small helper program (`Music Player for Mac/helper`) that the installer sets up and the browser starts while the player is open.

## Keys

| Key | What it does |
| --- | --- |
| F1 to F8 | the keys down the terminal's left side: library, lyrics, visualizer, queue, visualizer fills the window, themes and settings, Apple Music's pages, compact player (on a Mac hold fn, unless F1 to F8 are set to work as function keys) |
| Ctrl+M | compact / full player |
| / | search |
| Ctrl+F (Mac: Cmd+F) | filter the list on screen (search, where there is no list) |
| Space or C | play / pause |
| Z, X, V, B | previous, play, stop, next, as in Winamp |
| ← and → | 5 seconds back / forward |
| ↑ and ↓, Page Up / Page Down, Return | choose a song in the list, play it. In the compact player ↑ and ↓ set the volume |
| Backspace or Alt+← | back |
| Shift+F10 | the menu of the selected song |
| Delete | take the selected song out of the queue |
| M | sound off / on (so does a click on the loudspeaker) |
| G, L, Q | visualizer, lyrics, queue |
| [ and ] | change effect |
| F | visualizer fills the window |
| Esc | closes what is open |
| Alt+↑ / Alt+↓ | move the selected playlist, or the selected song in the queue |

## Changing it

- **The look and behaviour** are in `app\ui\player.css` and `app\ui\player.js`. Edit them and restart the app; nothing needs rebuilding.
- **The app itself** is `src\MusicPlayer.cs` (the window and the WebView2 host), `src\AudioTap.cs` (listens to the app's own sound so the visualizer and meter can follow the music), `src\NowPlaying.cs` (the "now playing" card, and Discord), `src\ControlPipe.cs` (commands from Focus, the focus clock) and `src\ThemeBackup.cs` (a spare copy of your own themes, once a day). Rebuild with:

  ```powershell
  powershell -ExecutionPolicy Bypass -File .\build.ps1
  ```

  It uses the C# compiler that ships with Windows, so there is nothing to install. Add `-StartMenu` or `-Desktop` for a shortcut there. The three WebView2 DLLs in `app\` come from Microsoft's `Microsoft.Web.WebView2` NuGet package.
- **Testing without a window:** `tools\RunHidden.ps1` runs the app on a hidden desktop, and `tools\Probe.cs` runs just the skin. The notes at the top of each explain how.
- **The Mac version** uses the same skin. `Music Player for Mac\extension\skin.js` is made from `app\ui` (with the icon) by `tools\make-mac.ps1`, so run that after changing `app\ui`:

  ```powershell
  powershell -ExecutionPolicy Bypass -File .\tools\make-mac.ps1
  ```

  On a Mac, `tools/make-mac.py` builds the same `skin.js`, byte for byte. Add `--helper` to also build the helper (`Music Player for Mac/helper/MusicPlayerHelper`, one Swift file, for both Apple silicon and Intel; needs Xcode's command line tools):

  ```bash
  python3 tools/make-mac.py --helper
  ```

  Everything else in `Music Player for Mac` (the installer, the extension's own scripts) is edited by hand. On the Mac, run `install.sh` again to put a change in place. Mac-only parts of the skin are kept behind `HOST_KIND === 'mac'`, so they never run in the Windows app.

## How it works

`MusicPlayer.exe` hosts music.apple.com in WebView2 and injects the skin. Apple's page keeps running underneath: its MusicKit loads your library and plays the music, while the skin draws the interface and tells it what to do. Songs are copy-protected and decoded outside the page, so the page can't hear them; the app captures its own sound output instead and passes it to the visualizer and the level meter.

A theme of your own is kept in the page's storage (pictures, videos and fonts in IndexedDB). A `.mpskin` file is plain JSON: the name, the six colours, the lettering, and the pictures with their settings, the way a Winamp `.wsz` carries its pictures and colour files in one piece. Whatever is read from such a file is checked first: colours must be `#rrggbb`, numbers are kept in range, a picture or video must decode, and a font file must load as a font. A theme is written with the lowest version it needs, so older copies of the player can still open it: version 1 for colours and a photo, version 2 for a moving picture, a video or lettering, version 3 for pictures in parts of the player. An older player refuses a newer file and asks to be updated.

Updates don't touch your themes. To be safe, spare copies of them are put aside all the same: on Windows once a day by the app, in `%LOCALAPPDATA%\MusicPlayerApp\Theme backups`, and on a Mac by `install.sh` at every update, in `~/Library/Application Support/Music Player/Theme backups`. The newest three are kept, each with a note on how to put it back.

A part's picture is a layer under what that part shows, with the body colour (or, on a display, the display colour) laid over it so the lettering stays readable. While a theme is edited in the compact player, the window grows by the editor's width so the editor sits beside the player instead of over it.

When playback fails in the middle of things (a copy-protection error such as "MEDIA_KEY", a plain "Playback Error", or a song that sits at "loading" for 20 seconds), the skin tries to get the music back by itself: it hands the same queue to Apple's player again at the same spot, and if that does not help, the Windows app loads Apple's page again underneath and carries on with the same song where it stopped (the compact player stays as it is). One try of each; after that the message stays up. Failures that trying again cannot change (another device is playing, a song that is not available) are only shown. What happened is written to `player.log` in `%LOCALAPPDATA%\MusicPlayerApp`.

The tempo comes from the song's 30-second preview, the clip Apple's pages play to anyone (a plain AAC file, unlike the protected songs). The skin decodes it, measures how the sound rises in 36 pitch bands, and finds the beat length at which that pattern repeats best, preferring common tempos. On 52 songs with known tempos, 49 came out within 4 % (46 to the BPM); the other three came out at half, double or two thirds of it. Tempos are kept in the page's storage (up to 4000 songs), so each song is timed once.

Recommendations are worked out by the skin too. Deezer's public catalog says which artists are related to the one playing (found by the song's ISRC, the code of the recording), and the best-known songs of the ten closest are looked up in Apple Music's catalog by their ISRCs, along with a few of the artist's own and songs in your library by any of them. Each is scored on how related its artist is (38 %), genres in common (22 %), tempo (22 %; half or double time counts half), how many years apart the songs came out (10 %) and how well known it is (8 %), with at most two songs per artist. Apple's page may only talk to Apple, so the Windows app (on a Mac, the extension) fetches Deezer's answers for it: GET requests to `api.deezer.com` and nowhere else, only when you press GET RECOMMENDATIONS. Deezer learns the song you asked about (its ISRC) and the related artists' names, and sees your IP address, as any website would; no account, cookie or key is involved. Apple Music's own recommendations are never used. If Deezer can't be reached, the window says so and falls back to the artist's best-known songs and the chart of the song's genre, from Apple Music's catalog.

The Album cover theme reads the cover's pixels (Apple's picture server allows that) and works six colours out of them. The same small copy of the cover goes to the Windows app with the song's details, which is what the "now playing" card is drawn from. For Discord the app talks to the Discord app on the same PC over its local pipe (`discord-ipc-0`), nothing else.

On a Mac, a browser extension injects the same skin into music.apple.com, in an app window with a browser profile of its own. To let the visualizer hear the music, the extension captures the tab's sound (`chrome.tabCapture`). The browser is started with `--allowlisted-extension-id`, so no toolbar click is needed. The floating compact player is a Document Picture-in-Picture window.

App icon: Kasane Teto art by LeafyyXD.
