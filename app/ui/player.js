// ============================================================================
// Music Player skin - logic
// Injected into music.apple.com by MusicPlayer.exe, which wraps this file in a
// function and defines:  __MP_CSS  (player.css as text)
//                        __MP_ICON (the app icon as a data: URL, or "")
//
// The app has three faces (data-mp-mode on <html>):
//   full     our own player: deck across the top, library on the left, a
//            browser for playlists / songs / albums / artists / search in the
//            middle, and a column of panels on the right
//   compact  the small player: deck + the same panels stacked under it
//   apple    Apple's own pages (browse, radio, sign-in, account), dressed in
//            the same chassis
// The panels can each be switched on and off (keys VIS / LYR / PL on the deck):
//   visualizer  effects drawn with WebGL that move with the music
//   lyrics      Apple's lyrics for the current song, following along
//   queue       what plays next
//
// Apple's page keeps running underneath in every face: its MusicKit instance
// is what fetches the library and plays the music. This file only draws the
// interface and tells that instance what to do.
//
// The page cannot hear the music itself (the songs are copy-protected and are
// decoded outside it), so the app listens to its own sound output and passes
// it in: see "Sound" below and src\AudioTap.cs.
//
// Edit and restart the app to change behaviour. No rebuild needed.
// ============================================================================

if (window.top !== window || location.hostname !== 'music.apple.com' || window.__mpLoaded) return;
window.__mpLoaded = true;

// ---------------------------------------------------------------- themes ----
// shellA / shellB : chassis colour, top and bottom of its gradient
// shellText       : labels printed on the chassis
// lit             : lamps, lit buttons, slider fill
// lcdBg / lcdFg   : display background and ink
var THEMES = [
  // the cyberpunk themes (CP_THEMES): the terminal's own (see "The terminal"): aqua phosphor
  // and a hot pink lamp on blue-black / a hi-fi's fluorescent display: aqua with amber /
  // signal yellow and cyan on black / magenta and cyan neon on an indigo night
  { id: 'terminal',  name: 'Terminal',  jp: '端末',       shellA: '#121822', shellB: '#06080d', shellText: '#9fb2c6', lit: '#ff2a6d', lcdBg: '#02060a', lcdFg: '#36f1e0' },
  { id: 'vfd',       name: 'VFD',       jp: '蛍光管',     shellA: '#1b2023', shellB: '#0b0e10', shellText: '#a9bcb8', lit: '#ffb547', lcdBg: '#030807', lcdFg: '#43ffd2' },
  { id: 'hazard',    name: 'Hazard',    jp: '警告',       shellA: '#161616', shellB: '#070707', shellText: '#d8d3b0', lit: '#f3e600', lcdBg: '#07090a', lcdFg: '#2ee6f0' },
  { id: 'noir',      name: 'Neon Noir', jp: 'ノワール',   shellA: '#1a1240', shellB: '#0a0720', shellText: '#c8bff2', lit: '#ff3fd8', lcdBg: '#070519', lcdFg: '#6af0ff' },
  // the Aero themes (AERO_THEMES; see "Aero" in player.css): glass over pixel art, after the
  // Vocaloid desktops of 2007 - teal and pink over a city with a song strung across its sky /
  // a pastel summer, soda and a wind bell over the sea / a nightcore night of neon and a moon
  // (vz: the visualizer's two colours, on its dark screen)
  { id: 'vocalo',    name: 'Vocalo',    jp: 'ボカロ',     shellA: '#e9fbf8', shellB: '#9fe0d8', shellText: '#17393d', lit: '#19b3aa', lcdBg: '#f2fffd', lcdFg: '#0b7d79', vz: ['#39c5bb', '#ff5fa2'] },
  { id: 'ramune',    name: 'Ramune',    jp: 'ラムネ',     shellA: '#f2fbff', shellB: '#bfe6f5', shellText: '#2b4a66', lit: '#3aaee0', lcdBg: '#fbfeff', lcdFg: '#1a7fb5', vz: ['#5cc8f0', '#ff8fc0'] },
  { id: 'nightcore', name: 'Nightcore', jp: 'ナイトコア', shellA: '#2a0f55', shellB: '#0e0426', shellText: '#f4eaff', lit: '#ff4fd2', lcdBg: '#0a0220', lcdFg: '#3de8ff', vz: ['#3de8ff', '#ff4fd2'] },
  { id: 'midnight',  name: 'Midnight',  jp: '真夜中',     shellA: '#263145', shellB: '#141a27', shellText: '#cfdaec', lit: '#5aa9ff', lcdBg: '#050a12', lcdFg: '#7cc4ff' },
  { id: 'classic',   name: 'Classic',   jp: 'クラシック', shellA: '#4b5066', shellB: '#2a2d3d', shellText: '#dde1ee', lit: '#f5b301', lcdBg: '#020403', lcdFg: '#27e06f' },
  { id: 'graphite',  name: 'Graphite',  jp: '黒鉛',       shellA: '#3c3c40', shellB: '#222224', shellText: '#dcdcde', lit: '#ededf0', lcdBg: '#0a0a0a', lcdFg: '#e9e9ea' },
  { id: 'indigo',    name: 'Indigo',    jp: '藍',         shellA: '#2b4a7a', shellB: '#172c4d', shellText: '#e3ecf9', lit: '#ffd27a', lcdBg: '#060d1a', lcdFg: '#9cc3ff' },
  { id: 'synthwave', name: 'Synthwave', jp: 'シンセ',     shellA: '#3d2c7c', shellB: '#1f1547', shellText: '#e6deff', lit: '#ff4fd8', lcdBg: '#0a0420', lcdFg: '#35f2ff' },
  { id: 'sunset',    name: 'Sunset',    jp: '夕焼け',     shellA: '#4d2c48', shellB: '#2a1730', shellText: '#f3dbe8', lit: '#ff7a59', lcdBg: '#12060f', lcdFg: '#ffb38a' },
  { id: 'forest',    name: 'Forest',    jp: '森',         shellA: '#2d4337', shellB: '#18261e', shellText: '#d5e8dc', lit: '#5ddc8b', lcdBg: '#040b07', lcdFg: '#86f0a8' },
  { id: 'matcha',    name: 'Matcha',    jp: '抹茶',       shellA: '#7f9c5c', shellB: '#566f3c', shellText: '#f6f9ea', lit: '#fff3b0', lcdBg: '#111a0b', lcdFg: '#cfe89a' },
  { id: 'crimson',   name: 'Crimson',   jp: '紅',         shellA: '#5c212c', shellB: '#2e1016', shellText: '#f5d9dd', lit: '#ff5263', lcdBg: '#0d0304', lcdFg: '#ff8d97' },
  { id: 'tomato',    name: 'Tomato',    jp: 'トマト',     shellA: '#f25a35', shellB: '#c93414', shellText: '#fff4ea', lit: '#ffe08a', lcdBg: '#3a0d05', lcdFg: '#ffd66b' },
  { id: 'paper',     name: 'Paper',     jp: '和紙',       shellA: '#ebe7dd', shellB: '#cfc9bb', shellText: '#2b2b2b', lit: '#2f5bd8', lcdBg: '#1b2230', lcdFg: '#a9c6ff' },
  { id: 'sakura',    name: 'Sakura',    jp: '桜',         shellA: '#ffc4d6', shellB: '#f29bb6', shellText: '#5a1930', lit: '#b3124d', lcdBg: '#3a1020', lcdFg: '#ffc4d6' },
  // after singers: teal hair and a pink tie / red drills on grey / Ado's blue with a red rose
  { id: 'miku',      name: 'Miku',      jp: 'ミク',       shellA: '#237a75', shellB: '#134f4c', shellText: '#e9fcfa', lit: '#ff4fa3', lcdBg: '#03151a', lcdFg: '#5fe8dc' },
  { id: 'teto',      name: 'Teto',      jp: 'テト',       shellA: '#c42a46', shellB: '#86132c', shellText: '#fff0f2', lit: '#ffe1e7', lcdBg: '#1b0508', lcdFg: '#ff8fa3' },
  { id: 'ado',       name: 'Ado',       jp: 'アド',       shellA: '#24327f', shellB: '#0d1238', shellText: '#e4e9ff', lit: '#ff3f6c', lcdBg: '#050822', lcdFg: '#7aa2ff' },
  { id: 'neon',      name: 'Neon Tokyo', jp: 'ネオン',    shellA: '#22222d', shellB: '#0c0c12', shellText: '#e8e8f6', lit: '#ff2bd6', lcdBg: '#05030c', lcdFg: '#2cf6ff' },
  { id: 'fuji',      name: 'Wisteria',  jp: '藤',         shellA: '#7a6aae', shellB: '#4f4282', shellText: '#f7f3ff', lit: '#fff0a8', lcdBg: '#120c24', lcdFg: '#cdb8ff' },
  { id: 'kin',       name: 'Gold',      jp: '金',         shellA: '#5d4c22', shellB: '#2e2410', shellText: '#f6e8c3', lit: '#ffcf4a', lcdBg: '#0d0a03', lcdFg: '#ffd772' }
];
// The cyberpunk themes. In the terminal (V2) each one adds details of its own to
// it; with V1 on (the classic layout), they dress the classic player as a
// cyberdeck: html[data-cp] (applyTheme), styled in player.css "V1".
var CP_THEMES = { terminal: 1, vfd: 1, hazard: 1, noir: 1 };
// The Aero themes: glass panels over pixel art, glossy keys, a pixel font
// (html[data-aero], styled in player.css "Aero"). In the terminal the names no
// longer decode: when the song changes, bubbles, notes and hearts rise from the
// disc and a few comments fly over it, and it starts with a welcome, not a boot.
var AERO_THEMES = { vocalo: 1, ramune: 1, nightcore: 1 };
function aeroOn() { return AERO_THEMES[themeNow().id] === 1; }

// Japanese readings shown beside Apple's sidebar entries (matched by label).
var JP_NAV = {
  'Search': '検索', 'Home': 'ホーム', 'New': '新着', 'Radio': 'ラジオ',
  'Recently Added': '最近追加', 'Artists': 'アーティスト', 'Albums': 'アルバム', 'Songs': '曲',
  'Music Videos': 'ビデオ', 'Videos': 'ビデオ', 'Made for You': 'おすすめ', 'Made For You': 'おすすめ',
  'All Playlists': 'プレイリスト', 'Playlists': 'プレイリスト', 'Favorite Songs': 'お気に入り',
  'Library': 'ライブラリ', 'Replay': 'リプレイ'
};
// Status words on the deck's display.
var JP_STATE = { play: '再生中', pause: '一時停止', stop: '停止', load: '読込中' };

// Compact window size in CSS pixels (the app scales it for the display).
var COMPACT_W = 500;
var COMPACT_H = 680;     // with the queue as the only panel
var CP_VIZ = 230, CP_LYR = 210, CP_PL = 250;   // panel heights when more than one is open
var ROW_H = 34;          // browser row height, must match .mpr in player.css
var QUEUE_CHUNK = 200;   // most songs handed to the player at once from a long list
var QUEUE_MORE = 100;    // and how many follow each time it has fewer than QUEUE_LOW left (see queueMore)
var QUEUE_LOW = 25;

// --------------------------------------------------------------- helpers ----
// What the page talks to: the Windows app (MusicPlayer.exe, through WebView2),
// or on a Mac the browser extension's bridge (Music Player for Mac\extension).
// Both take the same "verb|arg" messages; whatever one cannot do, it ignores.
var host = (window.chrome && window.chrome.webview) ? window.chrome.webview : (window.__mpBridge || null);
var HOST_KIND = (window.chrome && window.chrome.webview) ? 'windows' : window.__mpBridge ? 'mac' : 'none';
function send(msg) { try { if (host) host.postMessage(msg); } catch (e) {} }

// The app keeps a small log of what happened (player.log beside its settings):
// starts, failures, what the player and the sound feed were doing. It is what
// gets read when something "sometimes does not work". No more than a few
// lines a second, and it stops for the session after 3000 lines.
var LOG = { n: 0, burst: 0, at: 0 };
function dlog(text) {
  var now = Date.now();
  if (now - LOG.at > 1000) { LOG.at = now; LOG.burst = 0; }
  if (++LOG.burst > 8 || ++LOG.n > 3000) return;
  send('log|' + String(text).replace(/[\r\n]+/g, ' ').slice(0, 380));
}

var store = {
  get: function (k, d) {
    try { var v = localStorage.getItem('mp.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set: function (k, v) { try { localStorage.setItem('mp.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del: function (k) { try { localStorage.removeItem('mp.' + k); } catch (e) {} }
};

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function fmt(sec) {                       // 3:07 / 1:02:09
  sec = Math.max(0, Math.round(sec || 0));
  var hrs = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return hrs ? hrs + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
}
function clock(sec) {                     // 03:07 for the big display
  sec = Math.max(0, Math.floor(sec || 0));
  return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
}
function hexToRgb(hex) {
  var n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {                   // t = share of colour a
  var x = hexToRgb(a), y = hexToRgb(b);
  return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(x[i] * t + y[i] * (1 - t)); }).join(',') + ')';
}
function isDark(hex) {
  var c = hexToRgb(hex);
  return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 < 140;
}
function errText(e) {
  if (!e) return 'unknown error';
  return String(e.description || e.message || e.errorCode || e).slice(0, 120);
}

// Elements are built node by node (no innerHTML), so nothing from a song title
// or the page can ever be parsed as markup.
function h(tag, attrs) {
  var el = document.createElement(tag), k, i;
  if (attrs) {
    for (k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
  return el;
}
function jp(text, cls) { return h('span', { class: 'mp-jp' + (cls ? ' ' + cls : ''), lang: 'ja', text: text }); }

var SVG_NS = 'http://www.w3.org/2000/svg';
function svg(d, cls) {
  var s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  if (cls) s.setAttribute('class', cls);
  var p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('fill-rule', 'evenodd');
  s.appendChild(p);
  return s;
}
var I = {
  prev:    'M5 5h2.5v14H5zM20 5v14L9 12z',
  play:    'M7 4.5v15l13-7.5z',
  pause:   'M6 5h4.5v14H6zM13.5 5H18v14h-4.5z',
  stop:    'M6 6h12v12H6z',
  next:    'M16.5 5H19v14h-2.5zM4 5v14l11-7z',
  theme:   'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm0 2a7 7 0 0 1 0 14z',
  pin:     'M9 3h6v2l-1 1v5l3 3v2h-4.2v5h-1.6v-5H7v-2l3-3V6L9 5z',
  mini:    'M3 5h18v14H3zm2 2v10h14V7zm6 5h6v3.5h-6z',
  full:    'M3 4h18v16H3zm2 2v3h14V6zm0 5v7h4v-7zm6 0v7h8v-7z',
  term:    'M3 4h18v16H3zm2 2v12h14V6zm1.6 3.4L8 8l4 4l-4 4l-1.4-1.4L9.2 12zM13 14h4v2h-4z',
  speaker: 'M4 9v6h4l5 4V5L8 9zM15.5 8.5a4.5 4.5 0 0 1 0 7z',
  muted:   'M4 9v6h4l5 4V5L8 9zM15.2 9.9l1.3-1.3 2.1 2.1 2.1-2.1L22 9.9 19.9 12l2.1 2.1-1.3 1.3-2.1-2.1-2.1 2.1-1.3-1.3 2.1-2.1z',
  chevron: 'M5.5 8.6L12 15.1l6.5-6.5 1.4 1.4-7.9 7.9-7.9-7.9z',
  close:   'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
  back:    'M14.6 5.4L8 12l6.6 6.6 1.5-1.5L11 12l5.1-5.1z',
  go:      'M9.4 5.4L16 12l-6.6 6.6-1.5-1.5L13 12 7.9 6.9z',
  search:  'M10.5 4a6.5 6.5 0 1 0 4 11.6l4.4 4.4 1.5-1.5-4.4-4.4A6.5 6.5 0 0 0 10.5 4zm0 2.2a4.3 4.3 0 1 1 0 8.6a4.3 4.3 0 0 1 0-8.6z',
  note:    'M9 4v10.6A3.5 3.5 0 1 0 11 18V8h7V4z',
  disc:    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm0 6.2a2.8 2.8 0 1 1 0 5.6a2.8 2.8 0 0 1 0-5.6z',
  person:  'M12 4a4 4 0 1 1 0 8a4 4 0 0 1 0-8zM4 20c0-3.6 3.6-6 8-6s8 2.4 8 6z',
  recent:  'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm-1 4h2v4.6l3.4 2-1 1.7L11 12.7z',
  list:    'M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z',
  repeat:  'M4 11V6.5h12.5V4l4 3.5-4 3.5V8.5H6V11zM20 13v4.5H7.5V20l-4-3.5 4-3.5v2.5H18V13z',
  shuffle: 'M3 7h4l8 10h3v-2l3.5 3-3.5 3v-2h-4L6 9H3zM18 7h-3l-1.6 2-1.3-1.6L14 5h4V3l3.5 3L18 9zM3 17h3l1.6-2 1.3 1.6L7 19H3z',
  expand:  'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z',
  grid:    'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  plus:    'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  check:   'M9.6 16.3L5.2 11.9 3.8 13.3l5.8 5.8L20.4 8.3 19 6.9z',
  trash:   'M9.5 3.5h5l1 2H20v2H4v-2h4.5zM6 9h12l-1 11.5H7zm3.3 2l.6 7.5h1.5L10.9 11zm3.8 0l-.5 7.5h1.5l.6-7.5z',
  more:    'M5 10.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 0 0 0-3.2zm7 0a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 0 0 0-3.2zm7 0a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 0 0 0-3.2z',
  spark:   'M10 5l1.8 6.2L18 13l-6.2 1.8L10 21l-1.8-6.2L2 13l6.2-1.8zM18.5 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'
};

// ----------------------------------------------------------------- state ----
var S = {
  theme: store.get('theme', 'terminal'),
  autoCompact: store.get('autoCompact', false),  // go compact when music starts
  cx: store.get('cxUi', true),                   // the full player as a terminal (see "The terminal")
  cxBoot: store.get('cxBoot', true),             // ... with its start-up sequence
  // compact player stays above every other window (on unless switched off;
  // a new name for the setting, so it starts on also where the old one was off)
  onTop: store.get('compactOnTop', true),
  showPl: store.get('showPl', true),             // panel: queue
  showViz: store.get('showViz', true),           // panel: visualizer
  showLyr: store.get('showLyr', true),           // panel: lyrics
  vizBig: false,                                 // visualizer fills the whole window
  remaining: store.get('remaining', false),      // clock shows time remaining
  meter: store.get('meter', 'led'),              // the small display under the clock: led | classic | scope
  // while something else is in front (Windows app; see "Now playing, for the app")
  popup: store.get('popup', true),               // a small card when the song changes
  popupPos: store.get('popupPos', 'tr'),         // which corner: tl | tr | bl | br
  discord: store.get('discord', false),          // show the song on the listener's Discord profile
  discordId: store.get('discordId', ''),         // the Discord application ID it is shown under
  // the equalizer (Mac; see "Equalizer")
  eqOn: store.get('eqOn', false),
  eqPre: eqDb(store.get('eqPre', 0)),            // preamp, dB
  eqG: eqBands(store.get('eqG', null)),          // ten bands, dB
  mode: 'full',         // full | compact | apple
  panelOpen: false,
  music: null,          // the page's MusicKit instance
  state: 'stop',        // play | pause | stop | load   (what the display shows)
  stable: 'idle',       // playing | paused | idle      (ignores loading blips)
  pendingAuto: false,
  seen: true,                    // false while the window is minimised or covered (the app says so)
  startTok: 0,                   // counts requests to start playing; the newest one waiting wins
  startDone: 0,                  // the newest one that has been carried out (see starting())
  starting: Promise.resolve(),   // the start being carried out (they run one after another)
  haltAt: 0,                     // when Stop or Pause was last pressed
  shuffleHeld: false,            // shuffle is on for the listener but switched off for a moment (see startNow)
  queueChangedAt: -1e9,
  more: null,                    // the rest of a long list that is playing: { tok, ids, tail, given, busy, fails } (see startSongs)
  dragSeek: null,       // 0..1 while the seek knob is being dragged
  marquee: null,
  notice: 0             // timer for a temporary message on the song line
};
var ui = {};
var sheet = null;

// Themes of your own (see "Themes of your own" below): the saved ones, their
// photos once read from storage, and the one being edited.
// (edArea: which part of the player the editor's picture controls are for;
// draftKeysWas: the pictures the theme being edited had when it was opened.)
var USER = { list: [], unread: [], photos: {}, fonts: {}, dbP: null, draft: null, draftKeysWas: [], draftFontWas: '', edArea: 'app', measuring: {}, armTimer: 0, msgTimer: 0 };

// The "Album cover" theme: its colours are worked out from the cover of the
// song that is playing, and glide from one song's to the next (see "The cover").
var COVER = {
  t: { id: 'cover', name: 'Album cover', jp: 'ジャケット', live: true },
  key: null,            // the artwork it was last worked out from
  pal: null,            // the six colours from that cover (null: none, the last built-in theme stands in)
  jpeg: '',             // a small copy of the cover, for the app's "now playing" card
  big: '',              // address of the copy shown, blurred, behind the player
  from: null, to: null, t0: 0, raf: 0, tok: 0, n: 0, last: 0
};

function themeNow() {
  var i;
  if (USER.draft) return USER.draft;                   // the editor is open: what it shows is the theme
  if (S.theme === 'cover') return COVER.t;
  for (i = 0; i < THEMES.length; i++) if (THEMES[i].id === S.theme) return THEMES[i];
  for (i = 0; i < USER.list.length; i++) if (USER.list[i].id === S.theme) return USER.list[i];
  return THEMES[0];
}
function deckShown() { return S.mode !== 'apple'; }

// ---------------------------------------------------------------- styles ----
function themeCss() {
  return THEMES.map(function (t) {
    return 'html[data-mp-theme="' + t.id + '"]{' +
      '--mp-shell-a:' + t.shellA + ';--mp-shell-b:' + t.shellB + ';--mp-shell-text:' + t.shellText + ';' +
      '--mp-lit:' + t.lit + ';' +
      '--mp-lcd-bg:' + t.lcdBg + ';--mp-lcd-bg-rgb:' + hexToRgb(t.lcdBg).join(',') + ';' +
      '--mp-lcd-fg:' + t.lcdFg + ';--mp-lcd-fg-rgb:' + hexToRgb(t.lcdFg).join(',') + ';}';
  }).join('\n');
}

// all of the skin's styles: the themes, player.css, and the Mac's own extras
// (they never change: put together once, not at every once-a-second check)
function skinCss() { return skinCss.all || (skinCss.all = themeCss() + '\n' + __MP_CSS + '\n' + MAC_CSS); }

function installCss() {
  try {
    if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(skinCss()); }
    if (document.adoptedStyleSheets.indexOf(sheet) < 0)
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat([sheet]);
    return;
  } catch (e) {}
  if (!document.getElementById('mp-style')) {
    var st = document.createElement('style');
    st.id = 'mp-style';
    st.textContent = skinCss();
    (document.head || document.documentElement).appendChild(st);
  }
}

// A built-in theme is a rule in the style sheet (themeCss). A theme of your
// own has none: its colours are set on the element itself, which is also what
// lets the editor show every change the moment it is made.
// (The last two are the lettering: '' leaves the skin's own fonts in place.)
var OWN_VARS = ['--mp-shell-a', '--mp-shell-b', '--mp-shell-text', '--mp-lit', '--mp-lcd-bg', '--mp-lcd-bg-rgb', '--mp-lcd-fg', '--mp-lcd-fg-rgb', '--mp-f-mono', '--mp-f-ui'];
function ownVars(t) {
  return [t.shellA, t.shellB, t.shellText, t.lit, t.lcdBg, hexToRgb(t.lcdBg).join(','), t.lcdFg, hexToRgb(t.lcdFg).join(','),
    fontStack(t, 'lcd'), fontStack(t, 'ui')];
}

function applyTheme() {
  var t = themeNow(), pin = floatOk() ? '1' : '0', own = (t.user || t.live) ? ownVars(t) : null, sig = own ? own.join('|') : '';
  var font = own ? own[8] + '|' + own[9] : '';           // (the lettering alone: see fitClock below)
  // which lettering the theme picks for itself (l: displays, u: labels): the
  // terminal sets its own fonts aside for it
  var ownFont = (own && own[8] ? 'l' : '') + (own && own[9] ? 'u' : '');
  // V1 (the classic layout) with a cyberpunk theme: the classic player dressed as a cyberdeck
  var cp = !S.cx && CP_THEMES[t.id] === 1 ? '1' : '';
  var aero = AERO_THEMES[t.id] === 1 ? '1' : '';
  // the page's <html>, and the floating compact player's (Mac) when it is open
  [document.documentElement, FLOAT.win && FLOAT.win.document.documentElement].forEach(function (root) {
    if (!root) return;
    if (root.getAttribute('data-mp-theme') !== t.id) root.setAttribute('data-mp-theme', t.id);
    if (root.getAttribute('data-mp-mode') !== S.mode) root.setAttribute('data-mp-mode', S.mode);
    if (root.getAttribute('data-mp-host') !== HOST_KIND) root.setAttribute('data-mp-host', HOST_KIND);
    if (root.getAttribute('data-mp-pin') !== pin) root.setAttribute('data-mp-pin', pin);
    if (root.getAttribute('data-cx') !== (S.cx ? '1' : '0')) root.setAttribute('data-cx', S.cx ? '1' : '0');
    if ((root.getAttribute('data-mp-ownfont') || '') !== ownFont) {
      if (ownFont) root.setAttribute('data-mp-ownfont', ownFont); else root.removeAttribute('data-mp-ownfont');
    }
    if ((root.getAttribute('data-cp') || '') !== cp) {
      if (cp) root.setAttribute('data-cp', cp); else root.removeAttribute('data-cp');
      // (its lettering is narrower or wider: the clock is fitted again)
      if (root === document.documentElement) setTimeout(fitClock, 0);
    }
    if ((root.getAttribute('data-aero') || '') !== aero) {
      if (aero) root.setAttribute('data-aero', aero); else root.removeAttribute('data-aero');
      // (the clock's lettering changes; the names are written again in the new manner)
      if (root === document.documentElement) setTimeout(function () { fitClock(); CX.key = null; refreshItem(); }, 0);
    }
    if (root.__mpOwn !== sig || (sig && !root.style.getPropertyValue('--mp-shell-a'))) {
      OWN_VARS.forEach(function (name, i) { if (own && own[i]) root.style.setProperty(name, own[i]); else root.style.removeProperty(name); });
      root.__mpOwn = sig;
      // other lettering can be wider: the clock is fitted again - but not for
      // new colours alone ("Album cover" changes them many times a second
      // while it glides, and fitting the clock means measuring the page)
      if (root === document.documentElement && root.__mpFont !== font) { root.__mpFont = font; setTimeout(fitClock, 0); }
    }
  });
  // the page shows a plate saying where the player went while it floats
  var root = document.documentElement, fl = FLOAT.win || FLOAT.opening ? '1' : '0';
  if (root && root.getAttribute('data-mp-float') !== fl) root.setAttribute('data-mp-float', fl);
  applyPhoto(t);
  applyAreas(t);
  inkApply();
}

// ---- inks that can be read -------------------------------------------------
// A theme is six colours, and parts of the player can have a picture. All its
// words are written in those colours or in shades of them: fine on the themes
// that come with the player, but a theme of the listener's own can put light
// words on a light body, or words right across a busy picture. So every part
// gets its inks from what really lies behind its words: the theme's own colour
// wherever that stands out (mostly it does), else a lighter or a darker shade
// of it - and over a picture, or where the body runs from light to dark, a soft
// edge round the letters. The theme itself is never changed: all of this is one
// sheet of rules, made again when the look, a picture or the layout changes.
// (The Aero and the cyberpunk themes have inks of their own: player.css.)
var INK = { sig: '', css: '', px: {} };
var WHITE = [255, 255, 255], BLACK = [0, 0, 0];
// how much of a colour's own light and dark: 0 black, 1 white (WCAG's luminance)
function inkLum(c) {
  function v(x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
  return 0.2126 * v(c[0]) + 0.7152 * v(c[1]) + 0.0722 * v(c[2]);
}
function inkMix(a, b, k) { return [a[0] * k + b[0] * (1 - k), a[1] * k + b[1] * (1 - k), a[2] * k + b[2] * (1 - k)]; }     // k = share of a
function inkCol(c, a) {
  c = c.map(function (x) { return Math.round(x); }).join(', ');
  return a === undefined ? 'rgb(' + c + ')' : 'rgba(' + c + ', ' + a + ')';
}
// what lies behind some words: the colours found there, as their darkest, lightest and middle one
function inkBack(list) {
  var s = list.map(function (c) { return [inkLum(c), c]; }).sort(function (a, b) { return a[0] - b[0]; });
  return { list: list, lo: s[0][0], hi: s[s.length - 1][0], mid: s[s.length >> 1][1] };
}
// how well an ink stands out where it stands out least (1: not at all, 21: black on white)
function inkVs(c, bk) {
  var l = inkLum(c);
  return l > bk.hi ? (l + 0.05) / (bk.hi + 0.05) : l < bk.lo ? (bk.lo + 0.05) / (l + 0.05) : 1;
}
// c - moved toward white (side 1) or black (side 0) only as far as it takes to stand out
function inkTo(c, bk, min, side) {
  var k, q;
  for (k = 0; k < 1; k += 0.05) {
    q = inkMix(side ? WHITE : BLACK, c, k);
    if ((inkLum(q) > bk.hi) === !!side && inkVs(q, bk) >= min) return q;
  }
  return side ? WHITE : BLACK;
}
// a quieter shade of c: as much of it as asked for, more where that would be lost
function inkDim(c, bk, share, min) {
  var k, q;
  for (k = share; k < 1; k += 0.05) { q = inkMix(c, bk.mid, k); if (inkVs(q, bk) >= min) return q; }
  return c;
}
// Light letters (1) or dark ones (0)? The side the theme's own ink is on - unless
// the other is clearly better there.
function inkSide(bk, own, pic) {
  var w = 0, b = 0, n = bk.list.length, mean = 0, mine, good, other;
  bk.list.forEach(function (c) { var l = inkLum(c); w += Math.log(1.05 / (l + 0.05)); b += Math.log((l + 0.05) / 0.05); mean += l / n; });
  if (pic) { w = Math.exp(w / n); b = Math.exp(b / n); }
  else { w = inkVs(WHITE, bk); b = inkVs(BLACK, bk); }
  mine = inkLum(own) > mean ? 1 : 0;
  good = mine ? w : b;
  other = mine ? b : w;
  return good >= (pic ? 5 : 3.2) || good * 1.5 >= other ? mine : 1 - mine;
}
// The soft edge: how much of it is needed, its colour, and what the words then lie on.
function inkEdge(bk, side, tone, pic) {
  var a, e = bk, pole = side ? WHITE : BLACK, c = side ? inkMix(BLACK, tone, inkLum(tone) > 0.05 ? 0.78 : 0.2) : inkMix(WHITE, tone, inkLum(tone) > 0.6 ? 0.3 : 0.86);
  for (a = 0; a < 0.95; a += 0.1) {
    e = a ? inkBack(bk.list.map(function (x) { return inkMix(c, x, a); })) : bk;
    if (inkVs(pole, e) >= (pic ? 8.5 : 5.2)) break;
  }
  a = Math.min(0.95, a);
  // (round the letters it is thinner than that: the inks count on about two thirds of it)
  e = a ? inkBack(bk.list.map(function (x) { return inkMix(c, x, a * 0.65); })) : bk;
  return { a: a, bk: e, css: a < 0.05 ? 'none' : '0 0 2px ' + inkCol(c, a.toFixed(2)) + ', 0 0 4px ' + inkCol(c, a.toFixed(2)) + ', 0 0 9px ' + inkCol(c, (a * 0.8).toFixed(2)) };
}
// what to write in on a filled label: the display's own colour, where that can be read
function inkOn(fill, own) {
  var bk = inkBack([fill]);
  return inkVs(own, bk) >= 4.5 ? own : inkVs(WHITE, bk) >= inkVs(BLACK, bk) ? WHITE : BLACK;
}
// The inks for words on the body of the player: c the theme, list what lies behind them.
function inkBody(c, list, pic) {
  var bk = inkBack(list), side = inkSide(bk, c.st, pic), eg = inkEdge(bk, side, bk.mid, pic), e = eg.bk, v = {}, tx, ink, hot, moved = eg.css !== 'none' || !side;
  function same(x) { return (inkLum(x) > e.hi) === !!side; }
  function keep(x, min, alt) { if (same(x) && inkVs(x, e) >= min) return x; moved = true; return alt; }
  tx = inkTo(c.st, e, 4.5, side);
  ink = same(c.f) && inkVs(c.f, e) >= 4.5 ? c.f : same(c.lit) && inkVs(c.lit, e) >= 4.5 ? c.lit : inkTo(c.f, e, 4.5, side);
  hot = inkTo(c.lit, e, 3.6, side);
  v['--mp-shell-text'] = keep(c.st, 4.5, tx);
  v['--mp-shell-dim'] = keep(inkMix(c.st, e.mid, 0.68), 3.8, inkDim(tx, e, 0.68, 3.8));
  v['--mp-lit'] = v['--cx-hot'] = hot;
  if (inkVs(c.lit, inkBack([hot])) > 1.02 || ink !== c.f) moved = true;
  if (c.cx) {
    v['--cx-hi'] = side ? WHITE : inkMix(BLACK, tx, 0.35);
    v['--cx-text'] = keep(c.tx, 4.5, tx);
    v['--cx-ink'] = ink;
    v['--cx-amb'] = keep(c.amb, 4.5, inkTo(c.amb, e, 4.5, side));
    v['--cx-dim'] = keep(inkMix(c.st, e.mid, 0.64), 3.9, inkDim(tx, e, 0.64, 3.9));
    v['--cx-faint'] = keep(inkMix(c.st, e.mid, 0.42), c.faint, inkDim(tx, e, 0.42, c.faint));
    v['--cx-line'] = inkCol(ink, side ? 0.22 : 0.34);
    v['--cx-line2'] = inkCol(tx, side ? 0.13 : 0.2);
    v['--cx-on-ink'] = inkOn(ink, c.l);
    v['--cx-on-hot'] = inkOn(hot, c.l);
  }
  return { v: v, side: side, edge: eg, moved: moved };
}
// The inks for words on a display.
function inkLcd(c, list, pic) {
  var bk = inkBack(list), side = inkSide(bk, c.tx, pic), eg = inkEdge(bk, side, c.l, pic), e = eg.bk, v = {}, fg, tx, hot, q, moved = eg.css !== 'none' || !side, up = pic ? 1.25 : 1;
  function same(x) { return (inkLum(x) > e.hi) === !!side; }
  function keep(x, min, alt) { if (same(x) && inkVs(x, e) >= min) return x; moved = true; return alt; }
  fg = inkTo(c.f, e, 4.5 * up, side);
  tx = side ? inkTo(c.tx, e, 6, 1) : inkTo(inkMix(c.f, BLACK, 0.55), e, 6, 0);
  hot = inkTo(c.lit, e, 3.6, side);
  if (inkVs(fg, inkBack([c.f])) > 1.02 || inkVs(c.lit, inkBack([hot])) > 1.02) moved = true;
  v['--mp-lcd-fg'] = fg;
  v['--mp-lcd-fg-rgb'] = fg.map(Math.round).join(', ');
  v['--mp-lcd-text'] = side ? keep(c.tx, 6, tx) : tx;
  v['--mp-lcd-soft'] = keep(inkMix(c.f, c.l, 0.76), 4.5 * up, inkVs(fg, e) >= 5 * up ? inkDim(fg, e, 0.8, 4.5 * up) : inkDim(tx, e, 0.8, 4.5 * up));
  v['--mp-lcd-dim'] = keep(inkMix(c.f, c.l, 0.6), 3.8 * up, inkVs(fg, e) >= 4.4 * up ? inkDim(fg, e, 0.6, 3.8 * up) : inkDim(tx, e, 0.6, 3.8 * up));
  v['--mp-lcd-hi'] = side ? WHITE : inkMix(BLACK, tx, 0.45);
  v['--mp-lit'] = v['--cx-hot'] = hot;
  v['--mp-glow'] = side ? '0 0 9px ' + inkCol(fg, 0.55) : 'none';
  v['--mp-lcd-line'] = inkMix(fg, c.l, side ? 0.16 : 0.2);
  v['--mp-lcd-faint'] = inkMix(fg, c.l, side ? 0.13 : 0.16);
  v['--mp-panel'] = inkMix(fg, c.l, side ? 0.09 : 0.1);
  v['--mp-shell-text'] = same(c.st) && inkVs(c.st, e) >= 4.5 ? c.st : tx;
  if (c.cx) {
    q = v['--mp-lcd-dim'];
    v['--cx-ink'] = fg;
    v['--cx-text'] = v['--mp-lcd-text'];
    v['--cx-al'] = keep(inkMix(c.f, c.l, 0.62), 3.8 * up, q);
    v['--cx-amb'] = keep(c.amb, 4.5, inkTo(c.amb, e, 4.5, side));
    v['--cx-dim'] = keep(inkMix(c.st, e.mid, 0.64), 3.9 * up, inkVs(q, e) >= 3.8 * up ? q : inkDim(tx, e, 0.6, 3.9 * up));
    v['--cx-faint'] = keep(inkMix(c.st, e.mid, 0.42), c.faint, inkDim(tx, e, 0.42, c.faint));
    v['--cx-line'] = inkCol(fg, side ? 0.22 : 0.32);
    v['--cx-line2'] = side ? inkCol(v['--mp-shell-text'], 0.13) : inkCol(fg, 0.2);
    v['--cx-on-hot'] = inkOn(hot, c.l);
  }
  v['--cx-on-ink'] = inkOn(fg, c.l);
  return { v: v, side: side, edge: eg, moved: moved };
}
// Some of the colours of the picture p as a part of W x H shows it, with the
// colour laid over it (share k). They come from its small copy; until that is
// read (and for a picture without one), it could be anything.
function inkSpots(p, W, H, over, k) {
  var rec = INK.px[p.key], src = p.thumb || '', px, v, out = [], x, y, i, c, g, br = (p.bright || 100) / 100, sa = (p.sat === 0 ? 0 : p.sat || 100) / 100;
  if (!rec || rec.src !== src) {
    rec = INK.px[p.key] = { src: src, px: null };
    if (src) inkRead(rec);
  }
  px = rec.px;
  if (!px) return [[24, 24, 24], [120, 120, 120], [225, 225, 225]].map(function (q) { return inkMix(over, q, k); });
  v = (p.fit === 'cover' && p.ratio && W && H && viewOf(p, W, H)) || { x: 0, y: 0, w: 1, h: 1 };
  for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) {
    if (x < (v.x * 32 | 0) || x > (v.x + v.w) * 32 || y < (v.y * 32 | 0) || y > (v.y + v.h) * 32) continue;
    i = (y * 32 + x) * 4;
    c = [px[i], px[i + 1], px[i + 2]].map(function (q) { return Math.min(255, q * br); });
    g = 0.213 * c[0] + 0.715 * c[1] + 0.072 * c[2];
    c = c.map(function (q) { return Math.max(0, Math.min(255, g + (q - g) * sa)); });
    c = inkMix(over, c, k);
    out.push([inkLum(c), c]);
  }
  out.sort(function (a, b) { return a[0] - b[0]; });
  return [0.04, 0.2, 0.4, 0.6, 0.8, 0.96].map(function (q) { return out[Math.min(out.length - 1, Math.floor(q * out.length))][1]; });
}
function inkRead(rec) {
  var im = new Image();
  im.onload = function () {
    try {
      var c = document.createElement('canvas'), g;
      c.width = c.height = 32;
      g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0, 32, 32);
      rec.px = g.getImageData(0, 0, 32, 32).data;
    } catch (e) { return; }
    inkApply();
  };
  im.src = rec.src;
}
// where a part is in the player, from top (0) to bottom (1) - roughly: small moves change nothing
function inkAt(el, inn) {
  var a, r;
  if (!el || !el.offsetParent && el !== ui.app) return null;
  a = (inn || ui.app).getBoundingClientRect();
  r = el.getBoundingClientRect();
  if (!a.height || !r.height) return null;
  return [r.top, r.bottom].map(function (y) { return Math.round(Math.max(0, Math.min(1, (y - a.top) / a.height)) * 20) / 20; });
}
function inkSize(el) { return el ? [Math.round(el.clientWidth / 40) * 40, Math.round(el.clientHeight / 40) * 40] : [0, 0]; }

// The whole sheet for the theme in use ('' = its own inks are fine everywhere).
function inkApply() {
  var t = themeNow(), app = ui.app, look = t.live && COVER.to ? COVER.to : t, cx = !!S.cx, mini = S.mode === 'compact', own = !!(t.user || t.live), g, sig;
  if (!app) return;
  if (AERO_THEMES[t.id] === 1 || CP_THEMES[t.id] === 1) { INK.sig = ''; inkPut(''); return; }
  function q(s) { return app.querySelector(s); }
  // where things are, and which pictures show
  var np = q('.cx-np'), list = q('.mpc-pl-list'), lyr = q('.mpl-screen');
  g = { strip: inkAt(q('.mpc-strip')), deck: inkAt(q('.mpc-deck')), nav: inkAt(ui.nav), ws: inkAt(q('.cx-ws-head')), tl: inkAt(q('.cx-tl')), top: inkAt(q('.cx-np-top'), np),
    viz: inkAt(q('.mpp-viz > .mpp-head'), cx ? np : null), lyr: inkAt(q('.mpp-lyr > .mpp-head'), cx ? np : null), pl: inkAt(q('.mpc-pl > .mpp-head'), cx ? np : null), foot: inkAt(q('.mpc-pl-foot'), cx ? np : null) };
  if (cx && mini) ['viz', 'lyr', 'pl', 'foot'].forEach(function (k) { g[k] = inkAt(q({ viz: '.mpp-viz > .mpp-head', lyr: '.mpp-lyr > .mpp-head', pl: '.mpc-pl > .mpp-head', foot: '.mpc-pl-foot' }[k])); });
  var pics = {}, sizes = {};
  if (own) {
    pics.app = (mini && areaPhoto(t, 'mini')) || t.photo || null;
    ['top', 'nav', 'list', 'lyr', 'queue'].forEach(function (k) { pics[k] = areaPhoto(t, k); });
    sizes = { app: inkSize(app), top: inkSize(cx ? q('.cx-np-top') : q('.mpc-deck')), nav: inkSize(ui.nav), list: inkSize(ui.browser), lyr: inkSize(lyr), queue: inkSize(list) };
  }
  function on(k) { return pics[k] && USER.photos[pics[k].key] && USER.photos[pics[k].key].url ? pics[k] : null; }
  sig = JSON.stringify([t.id, S.mode, cx, COLOURS.map(function (c) { return look[c[0]]; }), g, sizes, Object.keys(pics).map(function (k) {
    var p = on(k), r = p && INK.px[p.key];
    return p ? [k, p.key, p.fit, p.x, p.y, p.size, p.tint, p.glass, p.blur, p.bright, p.sat, !!(r && r.px && r.src === (p.thumb || ''))] : 0;
  })]);
  if (sig === INK.sig) { inkPut(INK.css); return; }
  INK.sig = sig;
  INK.css = inkSheet(look, g, sizes, on, cx, mini, own);
  inkPut(INK.css);
}
function inkSheet(look, g, sizes, on, cx, mini, own) {
  var out = [], c = { a: hexToRgb(look.shellA), b: hexToRgb(look.shellB), st: hexToRgb(look.shellText), lit: hexToRgb(look.lit), l: hexToRgb(look.lcdBg), f: hexToRgb(look.lcdFg), cx: cx };
  c.tx = inkMix(c.f, WHITE, 0.55);
  c.amb = inkMix(c.f, c.st, 0.45);
  c.faint = own ? 3 : 2.6;                                                          // (the Japanese beside the labels)
  // The terminal shades the body and the displays with black, which suits a
  // dark theme: a light body or display is shaded with white there instead.
  function shade(x, k) {
    var light = inkLum(c.st) > 0.35;
    return light === inkVs(c.st, inkBack([inkMix(BLACK, x, light ? k : 0)])) >= 3.2 ? BLACK : WHITE;
  }
  var ka = shade(c.a, 0.22), kb = shade(c.b, 0.2), kl = inkLum(c.l) > 0.19 ? WHITE : BLACK, mixed = cx && ka !== kb;
  // (a body that runs from light to dark: small things - the bar, the keys - keep to the light or the dark end)
  var sb = mixed ? inkMix(c.a, c.b, 0.74) : c.b, skb = mixed ? ka : kb;
  function at(k) { return inkMix(c.b, c.a, k); }                                     // the body, from top to bottom
  function run(a, b, ks) { return ks.map(function (k) { return inkMix(b, a, k); }); }
  function np(k) { return inkMix(inkMix(kb, c.b, 0.42), inkMix(ka, c.a, 0.28), k); }  // the terminal's right-hand column
  function rule(sel, body) { if (body) out.push(sel + ' {' + body + '}'); }
  var whole = on('app'), anyEdge = false, parts = [];
  function spots(k, over) { var p = on(k), s = sizes[k] || [0, 0]; return p ? inkSpots(p, s[0], s[1], over, p.tint / 100) : null; }
  // what shows of the picture behind the whole player, where the body is x
  function behind(x, shadeBy, share) {
    var s = spots('app', x);
    return s && share ? s.map(function (y) { return inkMix(shadeBy, y, share); }) : s;
  }
  function add(kind, sel, list, pic, extra) { if (list) parts.push({ kind: kind, sel: sel, r: (kind === 'body' ? inkBody : inkLcd)(c, list, pic), extra: extra || null }); }
  function body(sel, k, plain, share, by, extra) {                                    // words on the body at k (from inkAt)
    if (!k) return;
    var m = (k[0] + k[1]) / 2;
    add('body', sel, whole ? behind(at(m), by || kb, share) : (plain || [at(k[0]), at(m), at(k[1])]), !!whole, extra);
  }
  function col3(f, k) { return k ? [f(k[0]), f((k[0] + k[1]) / 2), f(k[1])] : null; }
  var small = mixed ? { '--mp-shell-b': inkCol(sb), '--cx-kb': inkCol(ka) } : null, lcd, P;

  // the body
  if (cx) {
    P = run(inkMix(ka, c.a, 0.22), inkMix(skb, sb, 0.42), [0.3, 0.5, 0.7]);
    body('.mpc-strip', g.strip, P, 0, null, small);
    add('body', '.cx-eqp-in', run(inkMix(ka, c.a, 0.24), inkMix(skb, sb, 0.44), [0, 0.5, 1]), false, small);
    if (!mini) {
      P = [inkMix(kb, c.b, 0.45), inkMix(kb, c.b, 0.25)];
      body('.cx-rail', [0.5, 0.5], P, 0.38);
      add('body', '.cx-fk', run(inkMix(WHITE, c.a, 0.04), inkMix(skb, sb, 0.32), [0.12, 0.5, 0.88]), false, small);
      add('body', '.cx-fk[data-on="1"]', (whole ? behind(at(0.5), kb, 0.38) : P).map(function (x) { return inkMix(c.lit, x, 0.17); }), !!whole);
      if (on('nav')) add('body', '.mpa-nav', spots('nav', at(0.5)), true);
      else body('.mpa-nav', g.nav, [inkMix(kb, c.b, 0.32), inkMix(kb, c.b, 0.12)], 0.24);
      body('.cx-ws-head', g.ws);
      body('.cx-tl', g.tl);
      if (on('top')) add('body', '.cx-np-top', spots('top', at(0.25)), true);
      else body('.cx-np-top', g.top, col3(np, g.top), 0.3);
    }
  } else {
    if (on('top')) add('body', '.mpc-strip, #mp-app .mpc-deck', spots('top', at(0.1)), true);
    else { body('.mpc-strip', g.strip); body('.mpc-deck', g.deck); }
    if (!mini) { if (on('nav')) add('body', '.mpa-nav', spots('nav', at(0.6)), true); else body('.mpa-nav', g.nav); }
  }
  [['viz', '.mpp-viz > .mpp-head'], ['lyr', '.mpp-lyr > .mpp-head'], ['pl', '.mpc-pl > .mpp-head'], ['foot', '.mpc-pl-foot']].forEach(function (x) {
    body(x[1], g[x[0]], cx && !mini ? col3(np, g[x[0]]) : null, cx && !mini ? 0.3 : 0);
  });
  // the keys
  var kt = cx ? inkMix(WHITE, c.a, 0.05) : inkMix(WHITE, c.a, 0.17), kbt = cx ? inkMix(skb, sb, 0.3) : c.b;
  // the displays
  function glass(k) { return cx ? inkMix(kl, c.l, k) : c.l; }
  lcd = [glass(0.2), glass(0.45), inkMix(c.f, glass(0.3), 0.14)];
  function show(sel, list) { add('lcd', sel, list, false); }
  function display(sel, k, through) {
    if (k && on(k)) add('lcd', sel, spots(k, c.l), true);
    else if (whole || through) add('lcd', sel, (through || behind(at(0.5))).map(function (x) { return inkMix(c.l, x, 1 - (through ? on('top') : whole).glass / 100); }), true);
    else show(sel, lcd);
  }
  display('.mpc-lcd', '', on('top') ? spots('top', at(0.2)) : null);
  show('.mpa-search', [glass(0.55)]);
  if (cx) show('.cx-eq', [glass(0.5)]);
  if (cx) show('.cx-eqp-on, #mp-app .cx-eqp-faders', [glass(0.4), glass(0.55)]);
  if (!mini) display('.mpa-browser', 'list');
  display('.mpl-screen', 'lyr');
  display('.mpc-pl-list', 'queue');
  show('.mpv-screen, #mp-app .cx-boot', [[0, 0, 0], [40, 40, 40]]);
  show('.mpv-item', [inkMix(c.l, BLACK, 0.82), inkMix(c.f, c.l, 0.2)]);
  add('body', '.mp-key', run(kt, kbt, cx ? [0.3, 0.5, 0.7] : [0.33, 0.5, 0.67]), false, small);
  if (cx) add('body', '.mpa-pl-reset', run(kt, kbt, [0.3, 0.5, 0.7]), false, small);

  // the sheet: for everything not named here, the inks for a plain display ...
  var root = inkLcd(c, [c.l, inkMix(c.f, c.l, 0.1)], false), base = '', B = '#mp-app ';
  function vars(v, bang) {
    return Object.keys(v).map(function (k) {
      var x = v[k];
      return x ? k + ': ' + (typeof x === 'string' ? x : inkCol(x)) + (bang ? ' !important' : '') + '; ' : '';
    }).join('');
  }
  if (!root.moved && ka === BLACK && kb === BLACK && !parts.some(function (p) { return p.r.moved; })) return '';     // nothing to help
  base = vars(root.v, true);
  if (cx) {
    if (ka === WHITE) base += '--cx-ka: #fff; ';
    if (kb === WHITE) base += '--cx-kb: #fff; ';
    if (kl === WHITE) base += '--cx-kl: #fff; --cx-vig: rgba(0, 0, 0, .1); ';
    if (ka === WHITE || kb === WHITE) base += '--cx-vigb: rgba(0, 0, 0, .12); ';
  }
  rule('html[data-mp-theme][data-mp-mode]', base);
  // ... then part by part
  parts.forEach(function (p) { if (p.r.edge.css !== 'none') anyEdge = true; });
  parts.forEach(function (p) {
    var v = vars(p.r.v) + (p.extra ? vars(p.extra) : ''), edge = p.r.edge.css, sel = B + p.sel;
    if (anyEdge) v += 'text-shadow: ' + edge + '; ';
    if (p.kind === 'body' && !/ws-head|cx-fk|cx-tl|mp-key/.test(p.sel)) v += 'color: ' + inkCol(p.r.v['--mp-shell-text']) + '; ';
    rule(sel, v);
    if (p.kind === 'lcd' && (!p.r.side || edge !== 'none')) rule(sel.split(', ').map(function (s) { return s + ' *'; }).join(', '), 'text-shadow: ' + (edge === 'none' ? 'none' : 'inherit') + ' !important; ');
    if (p.kind === 'body' && cx && (!p.r.side || edge !== 'none'))
      rule(sel + ' :is(.cx-id-jp, .cx-ws-en, .cx-np-title, .cx-fk-en, .mpa-nav-item, .mpa-nav-sec, .cx-stat), ' + sel + '.cx-fk .cx-fk-en', 'text-shadow: ' + (edge === 'none' ? 'none' : 'inherit') + ' !important; ');
    // (a picture's own layer keeps the theme's colours: they are laid over it)
    rule(sel.split(', ').map(function (s) { return s + ' > .mp-ar'; }).join(', '), p.extra ? '--mp-shell-b: ' + inkCol(c.b) + '; ' : '');
  });
  // the windows over the player: their body runs less from light to dark, so that it can be read from top to bottom
  var fk = 0.7, head = inkBack([c.a]), word = inkTo(c.st, head, 4.5, inkSide(head, c.st, false)), far = Math.abs(inkLum(c.a) - inkLum(c.b)) > 0.12, flat, end, w;
  while (far && fk < 0.95 && inkVs(word, inkBack([inkMix(c.a, c.b, fk)])) < 4) fk += 0.05;
  flat = inkMix(c.a, c.b, fk);
  end = far ? flat : c.b;
  w = inkBody(c, [c.a, inkMix(c.a, end, 0.5), end], false);
  rule('.mp-panel, #mp-editor, .mps', vars(w.v) + (far ? '--mp-shell-b: ' + inkCol(flat) + '; ' + (cx ? '--cx-kb: ' + inkCol(shade(flat, 0.2)) + '; ' : '') : '') + (w.edge.css !== 'none' || anyEdge ? 'text-shadow: ' + w.edge.css + '; ' : ''));
  w = inkBody(c, run(kt, cx ? inkMix(shade(end, 0.2), end, 0.3) : end, [0.33, 0.5, 0.67]), false);
  rule(':is(.mp-panel, #mp-editor, .mps) .mp-key', vars(w.v) + (w.edge.css !== 'none' || anyEdge ? 'text-shadow: ' + w.edge.css + '; ' : ''));
  // (its bar is a shade off the body in the terminal, and the displays in it have inks of their own)
  if (cx) {
    w = inkBody(c, [inkMix(ka, c.a, 0.3)], false);
    rule('.mp-panel .mp-panel-head', vars(w.v) + (w.edge.css !== 'none' || anyEdge ? 'text-shadow: ' + w.edge.css + '; ' : ''));
  }
  w = inkLcd(c, [c.l], false);
  rule(':is(.mp-panel, #mp-editor) :is(.mp-eq, .mp-user-msg, .mp-kbd)', vars(w.v) + 'text-shadow: ' + w.edge.css + '; ');
  w = inkLcd(c, [cx ? inkMix(kl, c.l, 0.25) : c.l, inkMix(c.f, c.l, 0.18)], false);
  rule('#mp-menu', vars(w.v));
  if (!w.side) rule('#mp-menu *', 'text-shadow: none !important; ');
  if (anyEdge) rule('#mp-app :is(.mpb-kanji, .mpl-kanji, .mpc-pl-kanji)', 'text-shadow: none !important; ');
  return out.join('\n');
}
// put the sheet in place: in the page, and in the floating compact player's window
function inkPut(css) {
  [document, FLOAT.win && FLOAT.win.document].forEach(function (doc) {
    if (!doc || (doc.__mpInks === css && (!doc.__mpInkSheet || doc.adoptedStyleSheets.indexOf(doc.__mpInkSheet) >= 0))) return;
    try {
      if (!doc.__mpInkSheet) doc.__mpInkSheet = new doc.defaultView.CSSStyleSheet();
      doc.__mpInkSheet.replaceSync(css);
      if (doc.adoptedStyleSheets.indexOf(doc.__mpInkSheet) < 0) doc.adoptedStyleSheets = doc.adoptedStyleSheets.concat([doc.__mpInkSheet]);
      doc.__mpInks = css;
    } catch (e) { dlog('the inks could not be set: ' + errText(e)); doc.__mpInks = css; }
  });
}

// Tell the app window how to paint its title bar. The displays are dark in
// every theme, so the page always runs in dark mode; the title bar takes the
// chassis colour.
//   theme|<page dark 0/1>|<caption RRGGBB>|<caption text RRGGBB>|<caption is dark 0/1>
function notifyHost() {
  var t = themeNow();
  var msg = 'theme|1|' + t.shellA.slice(1) + '|' + t.shellText.slice(1) + '|' + (isDark(t.shellA) ? 1 : 0);
  if (msg === notifyHost.last) return;
  notifyHost.last = msg;
  send(msg);
}

function setTheme(id) {
  var was = themeNow();
  if (id === 'cover' && S.theme !== 'cover') {
    // starts from the colours showing now and glides to the cover's
    COLOURS.forEach(function (c) { COVER.t[c[0]] = was[c[0]]; });
  }
  S.theme = id;
  store.set('theme', id);
  if (ui.cxBoot) cxBootEnd(true);          // (the start-up sequence is dressed for the theme it began with)
  // the built-in one to fall back on: when a theme of your own is deleted, and
  // for "Album cover" while nothing with a cover is playing
  if (!userTheme(id) && id !== 'cover') store.set('themeBase', id);
  retheme();
  if (id === 'cover') coverAim();
  syncPanel();
}

// The look changed: repaint everything that takes its colours from the theme.
function retheme() {
  applyTheme();
  fitRoom();                           // (the parts are not equally tall in every look)
  heroFit();                           // (nor are their letters equally wide)
  notifyHost();
  vizColors();
  vzColors();
  kickViz();
  npSync();
}

// ============================================================================
// Themes of your own
// The same six colours as a built-in theme, a name, and optionally
//   - lettering: one of a few fonts every computer has, or a font file
//   - something behind the player - a photo, a moving picture (GIF) or a
//     video - with how it is laid out (fit, size, place, how much of the body
//     colour lies over it, blur, how see-through the displays are)
//
//   the list      the page's storage, mp.userThemes (small: colours, settings
//                 and a thumbnail of the picture), with a spare copy beside
//                 the files (see saveUserThemes)
//   the files     a little database of their own, IndexedDB "mp-skins": the
//                 pictures, videos and fonts (too big for the other storage)
//   on the move   one .mpskin file per theme: plain JSON with the picture and
//                 the font inside it - the way a Winamp .wsz carries its
//                 pictures and colour files in one piece. Made on Windows it
//                 opens on the Mac version, and the other way round.
//
// Everything read from storage or from a file goes through cleanTheme /
// cleanPhoto / cleanFont first: colours must be #rrggbb, numbers are kept
// within range, lettering must be one of the names in FONTS, a picture or a
// video must really decode, a font file must really load as a font. Nothing
// from a file is ever used as markup or as a style rule.
// ============================================================================
var COLOURS = [
  ['shellA', 'Body, top'], ['shellB', 'Body, bottom'], ['shellText', 'Lettering'],
  ['lit', 'Lamps and lit keys'], ['lcdBg', 'Displays'], ['lcdFg', 'Display ink']
];
var HEX = /^#[0-9a-f]{6}$/i;
var FITS = [['cover', 'FILL'], ['contain', 'FIT'], ['stretch', 'STRETCH'], ['tile', 'TILE']];
// the photo's sliders: key, label, from, to, step, unit, where it starts
var PHOTO_KNOBS = [
  ['size', 'Size', 40, 300, 5, '%', 100],
  ['x', 'Left - right', 0, 100, 1, '%', 50],
  ['y', 'Up - down', 0, 100, 1, '%', 50],
  ['tint', 'Body colour over it', 0, 95, 1, '%', 35],
  ['blur', 'Blur', 0, 24, 1, 'px', 0],
  ['glass', 'See-through displays', 0, 90, 1, '%', 25],
  ['bright', 'Brightness', 30, 170, 5, '%', 100],
  ['sat', 'Colour strength', 0, 200, 5, '%', 100]
];
// The parts of the player that can have a picture of their own (each a
// photo, a moving GIF or a video, laid out with the knobs above):
//   app    behind the whole player (a theme's "photo", as it always was)
//   mini   behind the compact player, instead of the whole player's
//   top    the strip and the deck across the top
//   nav    the library down the left (full player)
//   list   the big list in the middle (full player)
//   lyr    the lyrics display
//   queue  the queue display
// tint: what is laid over the picture - the body colour, or (on a display)
// the display colour; glass: it has the "see-through displays" knob, for the
// displays that sit on it. (The visualizer draws over all of its panel, so it
// has none.)
var AREAS = [
  { k: 'app', en: 'WHOLE PLAYER', jp: '全体', tint: 'body', glass: true, say: 'Behind everything, in the full player and the compact one.' },
  { k: 'mini', en: 'COMPACT', jp: 'コンパクト', tint: 'body', glass: true, say: 'Behind the compact player only, instead of the whole player\'s picture. Ctrl+M shows it.' },
  { k: 'top', en: 'TOP', jp: '上部', tint: 'body', glass: true, say: 'The strip and the deck across the top: the clock, the song, the keys.' },
  { k: 'nav', en: 'LIBRARY', jp: 'ライブラリ', tint: 'body', say: 'The library down the left. Full player only.' },
  { k: 'list', en: 'LIST', jp: 'リスト', tint: 'lcd', say: 'The big list in the middle. Full player only.' },
  { k: 'lyr', en: 'LYRICS', jp: '歌詞', tint: 'lcd', say: 'The lyrics display (LYR on the deck).' },
  { k: 'queue', en: 'QUEUE', jp: '再生リスト', tint: 'lcd', say: 'The queue display (PL on the deck).' }
];
var SKIN_FORMAT = 'music-player-skin';
var PHOTO_MAX = 2560;             // longest side kept, in pixels (a large screen's worth)
// What goes behind the player can also move: a GIF (or animated WebP / PNG)
// and a video are kept just as they are, up to these sizes.
var ANIM_MAX = 30 * 1024 * 1024, VIDEO_MAX = 50 * 1024 * 1024;
var FONT_MAX = 12 * 1024 * 1024;  // a font file inside a theme
var SKIN_MAX = 150 * 1024 * 1024; // a skin file (what is inside it grows by a third on the way)
// Lettering a theme can pick. The named ones are fonts that Windows and macOS
// both have, so a theme looks the same on the other computer; 'own' is the
// font file kept inside the theme. Japanese falls through to the usual fonts.
var JP_FALLBACK = ', "Yu Gothic UI", "Meiryo UI", "Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif';
var FONTS = [
  ['', 'Standard', ''],
  ['courier', 'Typewriter', '"Courier New", Courier'],
  ['arial', 'Plain', 'Arial, Helvetica'],
  ['verdana', 'Wide', 'Verdana, Geneva'],
  ['trebuchet', 'Friendly', '"Trebuchet MS", "Lucida Grande"'],
  ['georgia', 'Book', 'Georgia, "Times New Roman"'],
  ['times', 'Newspaper', '"Times New Roman", Times'],
  ['impact', 'Poster', 'Impact, "Arial Narrow"'],
  ['comic', 'Comic', '"Comic Sans MS", "Chalkboard SE"']
];
// which lettering: [key in the theme, label in the editor]
var FONT_ROLES = [['lcd', 'Displays'], ['ui', 'Labels and keys']];

function newId(prefix) {
  var s = '', i;
  for (i = 0; i < 10; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36));
  return prefix + s;
}
function limit(v, lo, hi, d) { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
function cleanName(s, d) {
  s = String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  return s || d || 'My theme';
}
// (area: which part of the player it is for, for where the knobs start)
function cleanPhoto(p, key, area) {
  // kind: still (a photo) | anim (a moving picture) | video
  var out = { key: key, kind: p.kind === 'anim' || p.kind === 'video' ? p.kind : 'still', fit: 'cover', thumb: '' }, i, k;
  for (i = 0; i < FITS.length; i++) if (FITS[i][0] === p.fit) out.fit = p.fit;
  if (out.kind === 'video' && out.fit === 'tile') out.fit = 'cover';      // (a video cannot be tiled)
  for (i = 0; i < PHOTO_KNOBS.length; i++) {
    k = PHOTO_KNOBS[i];
    out[k[0]] = limit(p[k[0]], k[2], k[3],
      k[0] === 'tint' && areaInfo(area).tint === 'lcd' ? 55 :      // (a display wants more of its colour, for its lettering)
      k[0] === 'glass' && area === 'mini' ? 45 :                    // (the compact player is mostly displays: let more of its picture through)
      k[6]);
  }
  out.flip = p.flip === true;                              // mirrored, left to right
  out.ratio = p.ratio > 0 ? limit(p.ratio, 0.05, 20, 0) : 0;      // width / height of the picture (0: not known yet)
  if (typeof p.thumb === 'string' && p.thumb.length < 60000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+\/=]+$/.test(p.thumb)) out.thumb = p.thumb;
  return out;
}
function areaInfo(k) {
  for (var i = 0; i < AREAS.length; i++) if (AREAS[i].k === k) return AREAS[i];
  return AREAS[0];
}
// The picture a theme has for one part of the player (or null). The whole
// player's is the theme's "photo", where it always was; the others are kept
// under "areas".
function areaPhoto(t, k) {
  if (!t) return null;
  return k === 'app' ? (t.photo || null) : (t.areas && t.areas[k]) || null;
}
function setAreaPhoto(t, k, p) {
  if (k === 'app') { if (p) t.photo = p; else delete t.photo; return; }
  if (p) { if (!t.areas) t.areas = {}; t.areas[k] = p; }
  else if (t.areas) { delete t.areas[k]; if (!Object.keys(t.areas).length) delete t.areas; }
}
// every picture a theme keeps, as [part, picture]
function themePhotos(t) {
  var out = [];
  AREAS.forEach(function (a) { var p = areaPhoto(t, a.k); if (p) out.push([a.k, p]); });
  return out;
}
// The lettering of a theme: { lcd, ui, own: { key, name } } - or null for the skin's own.
function cleanFont(f) {
  if (!f || typeof f !== 'object') return null;
  var out = { lcd: '', ui: '' };
  function known(id) { return id === 'own' || FONTS.some(function (x) { return x[0] === id; }) ? id : ''; }
  out.lcd = known(f.lcd);
  out.ui = known(f.ui);
  if (f.own && typeof f.own === 'object' && /^f-[a-z0-9]{6,16}$/.test(f.own.key)) out.own = { key: f.own.key, name: cleanName(f.own.name, 'Font') };
  if (!out.own) { if (out.lcd === 'own') out.lcd = ''; if (out.ui === 'own') out.ui = ''; }
  return out.lcd || out.ui || out.own ? out : null;
}
// The font-family a theme wants for its displays ('lcd') or its labels ('ui');
// '' means the skin's own.
function fontStack(t, which) {
  var f = t.font, id = f ? f[which] : '', rec, i;
  if (!id) return '';
  if (id === 'own') {
    if (!f.own) return '';
    rec = USER.fonts[f.own.key];
    if (!rec) fontLoad(f.own.key);                       // not read yet: it arrives in a moment
    return rec && rec.ready ? '"' + rec.family + '"' + JP_FALLBACK : '';
  }
  for (i = 1; i < FONTS.length; i++) if (FONTS[i][0] === id) return FONTS[i][2] + JP_FALLBACK;
  return '';
}
// A theme as stored, or as read from a file -> one this app can trust (or null).
function cleanTheme(raw, keepId) {
  if (!raw || typeof raw !== 'object') return null;
  var t = { id: keepId && /^u-[a-z0-9]{6,16}$/.test(raw.id) ? raw.id : newId('u-'), name: cleanName(raw.name), jp: '', user: true }, i, k;
  for (i = 0; i < COLOURS.length; i++) {
    k = COLOURS[i][0];
    if (typeof raw[k] !== 'string' || !HEX.test(raw[k])) return null;
    t[k] = raw[k].toLowerCase();
  }
  if (raw.photo && typeof raw.photo === 'object' && /^p-[a-z0-9]{6,16}$/.test(raw.photo.key)) t.photo = cleanPhoto(raw.photo, raw.photo.key, 'app');
  // the other parts' pictures: only the parts there are, each picture once
  var used = {};
  if (t.photo) used[t.photo.key] = true;
  if (raw.areas && typeof raw.areas === 'object') AREAS.forEach(function (a) {
    var p = a.k === 'app' ? null : raw.areas[a.k];
    if (!p || typeof p !== 'object' || typeof p.key !== 'string' || !/^p-[a-z0-9]{6,16}$/.test(p.key) || used[p.key]) return;
    used[p.key] = true;
    setAreaPhoto(t, a.k, cleanPhoto(p, p.key, a.k));
  });
  var f = cleanFont(raw.font);
  if (f) t.font = f;
  return t;
}
function userTheme(id) {
  for (var i = 0; i < USER.list.length; i++) if (USER.list[i].id === id) return USER.list[i];
  return null;
}
// "Sunset", then "Sunset 2", "Sunset 3"...
function freeName(name) {
  var n = 1, out = name;
  while (USER.list.some(function (x) { return x.name === out; })) out = name.slice(0, 36) + ' ' + (++n);
  return out;
}
function saveUserThemes() {
  var list = USER.list.map(function (t) {
    var o = { id: t.id, name: t.name };
    COLOURS.forEach(function (c) { o[c[0]] = t[c[0]]; });
    if (t.photo) o.photo = t.photo;
    if (t.areas) o.areas = t.areas;
    if (t.font) o.font = t.font;
    return o;
  }).concat(USER.unread);
  spareThemes(list);
  return store.set('userThemes', list);
}
// The list is kept twice: in the page's storage, and a spare beside the photos
// (the page's storage is shared with Apple Music's own pages, which may empty
// it; the photos' database is this player's alone). At the start the spare is
// what is read when the page's storage has no list at all. An entry that this
// version cannot read is not shown, but it stays in the list as it was: it is
// never dropped because of an update.
var SPARE_LIST = '!themes';
function spareThemes(list) {
  try { photoPut(SPARE_LIST, JSON.stringify(list)).then(null, function () {}); } catch (e) {}
}
function readThemes(saved) {
  var i, t;
  for (i = 0; i < saved.length; i++) {
    t = USER.list.length < 80 ? cleanTheme(saved[i], true) : null;
    if (t) USER.list.push(t); else if (saved[i] && typeof saved[i] === 'object' && USER.unread.length < 80) USER.unread.push(saved[i]);
  }
}
(function () {
  var saved = store.get('userThemes', null);
  if (Array.isArray(saved)) {
    readThemes(saved);
    if (saved.length) spareThemes(saved);
    return;
  }
  setTimeout(function () {
    photoGet(SPARE_LIST).then(function (text) {
      var list = null;
      try { list = JSON.parse(text); } catch (e) {}
      if (!Array.isArray(list) || !list.length || USER.list.length) return;
      readThemes(list);
      store.set('userThemes', list);
      dlog('themes: the list was gone from the page storage; ' + USER.list.length + ' put back from the spare');
      try { renderUserThemes(); if (userTheme(S.theme)) retheme(); } catch (e) {}
    }).then(null, function () {});
  }, 0);
})();

// ---- the photos: kept in IndexedDB, shown through a blob: address ----
function skinDb() {
  if (!USER.dbP) USER.dbP = new Promise(function (ok, no) {
    var o;
    try { o = indexedDB.open('mp-skins', 1); } catch (e) { no(e); return; }
    o.onupgradeneeded = function () { o.result.createObjectStore('photos'); };
    o.onsuccess = function () { ok(o.result); };
    o.onerror = o.onblocked = function () { no(o.error || new Error('the photo storage is not available')); };
  });
  return USER.dbP;
}
function dbDo(mode, fn) {
  return skinDb().then(function (db) {
    return new Promise(function (ok, no) {
      var tx = db.transaction('photos', mode), rq = fn(tx.objectStore('photos'));
      tx.oncomplete = function () { ok(rq ? rq.result : undefined); };
      tx.onerror = tx.onabort = function () { no(tx.error || new Error('the photo storage refused')); };
    });
  });
}
function photoPut(key, blob) { return dbDo('readwrite', function (s) { return s.put(blob, key); }); }
function photoGet(key) { return dbDo('readonly', function (s) { return s.get(key); }); }
function photoDel(key) { return dbDo('readwrite', function (s) { return s.delete(key); }); }

// Read a theme's photo from storage (once); it shows as soon as it is there.
function loadPhoto(key) {
  if (USER.photos[key]) return;
  USER.photos[key] = { url: '', blob: null, saved: true };
  photoGet(key).then(function (blob) {
    if (!blob) { dlog('theme photo ' + key + ' is not in the storage'); return; }
    USER.photos[key] = { url: URL.createObjectURL(blob), blob: blob, saved: true };
    applyTheme();
    if (USER.draft) editFrame();
  }, function (e) { dlog('theme photos cannot be read: ' + errText(e)); });
}
function dropPhoto(key) {
  var rec = USER.photos[key];
  if (rec && rec.url) { try { URL.revokeObjectURL(rec.url); } catch (e) {} }
  delete USER.photos[key];
  photoDel(key).then(null, function () {});
}

// ---- a font file of your own: kept beside the photos, used under a name of its own ----
// Make the bytes usable as the font "mpf-<key>". Fails when they are not a font.
function fontUse(key, blob, saved) {
  return blob.arrayBuffer().then(function (buf) {
    var family = 'mpf-' + key, ff = new FontFace(family, buf);
    return ff.load().then(function () {
      document.fonts.add(ff);
      USER.fonts[key] = { family: family, ready: true, blob: blob, buf: buf, saved: !!saved, face: ff };
      if (FLOAT.win) fontsInto(FLOAT.win);
      applyTheme();
    });
  });
}
// (Mac) the floating compact player is a document of its own: it needs them too
function fontsInto(win) {
  Object.keys(USER.fonts).forEach(function (key) {
    var rec = USER.fonts[key];
    if (!rec.ready || !rec.buf) return;
    try { win.document.fonts.add(new win.FontFace(rec.family, rec.buf)); } catch (e) {}
  });
}
function fontLoad(key) {
  if (USER.fonts[key]) return;
  USER.fonts[key] = { family: 'mpf-' + key, ready: false, blob: null, saved: true };
  photoGet(key).then(function (blob) {
    if (!blob) { dlog('theme font ' + key + ' is not in the storage'); return null; }
    return fontUse(key, blob, true);
  }).then(null, function (e) { dlog('a theme font cannot be used: ' + errText(e)); });
}
function fontBlob(key) {
  var rec = USER.fonts[key];
  return rec && rec.blob ? Promise.resolve(rec.blob) : photoGet(key);
}
function fontForget(key) {                                 // out of this session (the storage is another matter)
  var rec = USER.fonts[key];
  if (rec && rec.face) { try { document.fonts.delete(rec.face); } catch (e) {} }
  delete USER.fonts[key];
}
function dropFont(key) {
  fontForget(key);
  photoDel(key).then(null, function () {});
}

// What is behind the player: a layer of #mp-app (player.css, "a photo
// behind the player"), steered with these variables on the element itself -
// so it goes along when the player moves to the Mac's floating window. A
// video cannot be a CSS background, so that one is an element of its own
// (ui.bgv), laid out by the same variables.
var PHOTO_VARS = ['--mp-photo', '--mp-photo-x', '--mp-photo-y', '--mp-photo-k', '--mp-photo-tint', '--mp-photo-blur', '--mp-glass', '--mp-photo-fx', '--mp-photo-flip'];
// the blur and the colour knobs of a picture, as a CSS filter - "none" when
// they leave it as it is (a filter that changes nothing still costs a pass
// of the graphics card)
function photoFilter(p) {
  var b = (p.bright || 100) / 100, s = (p.sat === 0 ? 0 : p.sat || 100) / 100, out = [];
  if (p.blur > 0) out.push('blur(' + p.blur + 'px)');
  if (b !== 1) out.push('brightness(' + b.toFixed(2) + ')');
  if (s !== 1) out.push('saturate(' + s.toFixed(2) + ')');
  return out.join(' ') || 'none';
}
// Blurred this much (16 px or more, as it shows: a picture shown smaller is
// blurred less on screen), a picture looks the same through the displays'
// own blur of what is behind them (player.css, "like smoked glass") - which
// costs the graphics card work at every frame the meter or a list moves.
function photoSoft(p) {
  return p.blur * (p.fit === 'tile' ? 1 : p.size / 100) >= 16;
}
function applyPhoto(t) {
  var app = ui.app;
  if (!app) return;
  // the compact player can have a picture of its own
  var p = (t.user || t.live) ? ((S.mode === 'compact' && areaPhoto(t, 'mini')) || t.photo) : null, rec = p ? USER.photos[p.key] : null;
  if (p && !rec) loadPhoto(p.key);                       // not read yet: it arrives in a moment
  var on = !!(p && rec && rec.url), video = on && p.kind === 'video';
  // mirrored: about the middle of the player, so the same part of the picture shows
  var vals = on ? [video ? 'none' : 'url("' + rec.url + '")', p.x + '%', p.y + '%', (p.size / 100).toFixed(2), p.tint + '%', p.blur + 'px', (1 - p.glass / 100).toFixed(2),
    photoFilter(p), p.flip ? (p.fit === 'tile' ? 'scaleX(-1)' : 'translateX(' + (100 - 2 * p.x) + '%) scaleX(-1)') : 'scaleX(1)'] : null;
  var sig = on ? p.fit + '|' + p.kind + '|' + rec.url + '|' + vals.join('|') : '';
  if (app.__mpPhoto === sig) { bgvSync(); return; }
  app.__mpPhoto = sig;
  PHOTO_VARS.forEach(function (name, i) { if (vals) app.style.setProperty(name, vals[i]); else app.style.removeProperty(name); });
  if (on) {
    app.setAttribute('data-photo', p.fit);
    app.setAttribute('data-photo-kind', t.live ? 'live' : p.kind);
  } else {
    app.removeAttribute('data-photo');
    app.removeAttribute('data-photo-kind');
  }
  // (the displays need not blur it again: see photoSoft)
  if (on && photoSoft(p)) app.setAttribute('data-photo-soft', '1'); else app.removeAttribute('data-photo-soft');
  bgVideo(video ? rec.url : '');
}

// The pictures for parts of the player: a layer in each part (built with the
// player, ui.ar), under what the part shows - see player.css, "pictures for
// parts of the player". #mp-app carries data-ar-<part> for each part that has
// one, so the part's own colours can step aside.
var AR_VARS = ['--ar-pic', '--ar-x', '--ar-y', '--ar-k', '--ar-tint', '--ar-b', '--ar-fx'];
function applyAreas(t) {
  if (!ui.app || !ui.ar) return;
  var own = !!(t.user || t.live), glass = '', soft = false;
  Object.keys(ui.ar).forEach(function (k) {
    var layer = ui.ar[k], p = own ? areaPhoto(t, k) : null, rec = p ? USER.photos[p.key] : null, on, video, vals, sig;
    if (p && !rec) loadPhoto(p.key);
    on = !!(p && rec && rec.url);
    video = on && p.kind === 'video';
    vals = on ? [video ? 'none' : 'url("' + rec.url + '")', p.x + '%', p.y + '%', (p.size / 100).toFixed(2), p.tint + '%', p.blur + 'px', photoFilter(p)] : null;
    if (on && k === 'top') { glass = (1 - p.glass / 100).toFixed(2); soft = photoSoft(p); }
    sig = on ? [p.fit, p.kind, p.flip ? 1 : 0, rec.url].concat(vals).join('|') : '';
    if (layer.__mpSig === sig) return;
    layer.__mpSig = sig;
    AR_VARS.forEach(function (name, i) { if (vals) layer.style.setProperty(name, vals[i]); else layer.style.removeProperty(name); });
    layer.setAttribute('data-on', on ? '1' : '0');
    layer.setAttribute('data-fit', on ? p.fit : '');
    layer.setAttribute('data-kind', on ? p.kind : '');
    layer.setAttribute('data-flip', on && p.flip ? '1' : '0');
    if (on) ui.app.setAttribute('data-ar-' + k, p.kind); else ui.app.removeAttribute('data-ar-' + k);
    arVideo(layer, video ? rec.url : '');
  });
  if (ui.app.style.getPropertyValue('--mp-glass-top') !== glass) {
    if (glass) ui.app.style.setProperty('--mp-glass-top', glass); else ui.app.style.removeProperty('--mp-glass-top');
  }
  // the displays on the top need not blur its picture again either (see
  // photoSoft) - as long as whatever shows around that picture, the one
  // behind the whole player, is soft too
  soft = soft && (!ui.app.hasAttribute('data-photo') || ui.app.hasAttribute('data-photo-soft'));
  if (soft !== ui.app.hasAttribute('data-ar-top-soft')) {
    if (soft) ui.app.setAttribute('data-ar-top-soft', '1'); else ui.app.removeAttribute('data-ar-top-soft');
  }
  bgvSync();
}
// a part's picture is a <div> with it as its background, or a <video>
function arVideo(layer, url) {
  var pic = layer.firstElementChild, v;
  if (!url) {
    if (pic && pic.tagName === 'VIDEO') {
      try { pic.pause(); pic.removeAttribute('src'); pic.load(); } catch (e) {}
      layer.replaceChild(h('div', { class: 'mp-ar-pic' }), pic);
    }
    return;
  }
  if (!pic || pic.tagName !== 'VIDEO') {
    v = h('video', { class: 'mp-ar-pic', 'aria-hidden': 'true', tabindex: '-1', muted: true, loop: true, playsinline: true, disablepictureinpicture: true, preload: 'auto' });
    v.muted = true;                                      // never any sound
    v.loop = true;
    if (pic) layer.replaceChild(v, pic); else layer.appendChild(v);
    pic = v;
  }
  if (pic.getAttribute('src') !== url) pic.setAttribute('src', url);
}
function bgVideo(url) {
  var v = ui.bgv;
  if (!url) {
    if (!v) return;
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
    v.remove();
    ui.bgv = null;
    return;
  }
  if (!v) {
    v = ui.bgv = h('video', { class: 'mp-bgv', 'aria-hidden': 'true', tabindex: '-1', muted: true, loop: true, playsinline: true, disablepictureinpicture: true, preload: 'auto' });
    v.muted = true;                                      // never any sound: the music is the player's
    v.loop = true;
  }
  if (v.parentNode !== ui.app) ui.app.insertBefore(v, ui.app.firstChild);
  if (v.getAttribute('src') !== url) v.setAttribute('src', url);
  bgvSync();
}
// A video plays only while the player is in sight - and, in a part of the
// player, while that part is there at all (a panel can be switched off, the
// library and the list are not in the compact player).
function bgvSync() {
  var all = [], pr;
  if (ui.bgv) all.push(ui.bgv);
  if (ui.ar) Object.keys(ui.ar).forEach(function (k) {
    var pic = ui.ar[k].firstElementChild;
    if (pic && pic.tagName === 'VIDEO') all.push(pic);
  });
  all.forEach(function (v) {
    if (S.seen && deckShown() && v.getClientRects().length) {
      if (v.paused) { try { pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    } else if (!v.paused) { try { v.pause(); } catch (e) {} }
  });
}

// A picture file -> what a theme keeps: the picture no bigger than a large
// screen needs (as WebP), and a tiny one for the list of themes. With `keep`
// (a photo out of a skin file) the bytes are kept as they are when they are
// already small enough, so nothing is lost on the way between computers.
function readPhoto(file, keep) {
  if (!file || (file.type && file.type.indexOf('image/') !== 0)) return Promise.reject(new Error('That file is not a picture'));
  if (file.size > 60 * 1024 * 1024) return Promise.reject(new Error('That picture is too big (over 60 MB)'));
  return createImageBitmap(file).then(function (bmp) {
    var k = Math.min(1, PHOTO_MAX / Math.max(bmp.width, bmp.height));
    var thumb = thumbOf(bmp, bmp.width, bmp.height), ratio = bmp.width / bmp.height;
    if (keep && k === 1 && file.type === 'image/webp') { if (bmp.close) bmp.close(); return { blob: file, thumb: thumb, ratio: ratio }; }
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    return new Promise(function (ok, no) {
      c.toBlob(function (blob) {
        if (blob) ok({ blob: blob, thumb: thumb, ratio: ratio }); else no(new Error('That picture could not be prepared'));
      }, 'image/webp', 0.9);
    });
  }, function () { throw new Error('That picture could not be read (try a JPEG or a PNG)'); });
}
// The tiny picture shown in the list of themes and in the editor: all of the
// picture, no more than 200 x 120.
function thumbOf(src, w, h0) {
  var th = document.createElement('canvas'), tk = Math.min(200 / w, 120 / h0);
  th.width = Math.max(1, Math.round(w * tk));
  th.height = Math.max(1, Math.round(h0 * tk));
  th.getContext('2d').drawImage(src, 0, 0, th.width, th.height);
  return th.toDataURL('image/jpeg', 0.72);
}

// Any file for behind the player -> { blob, thumb, kind }. A photo is scaled
// as above; a moving picture and a video are kept exactly as they are, once
// the browser has shown that it can really play them.
function readBackground(file, keep) {
  var type = (file && file.type) || '';
  if (!file) return Promise.reject(new Error('No file was chosen'));
  if (type.indexOf('video/') === 0) return readVideo(file);
  if (type && type.indexOf('image/') !== 0) return Promise.reject(new Error('That file is not a picture or a video'));
  return isMoving(file).then(function (moving) {
    if (!moving) return readPhoto(file, keep).then(function (r) { r.kind = 'still'; return r; });
    if (file.size > ANIM_MAX) throw new Error('That moving picture is too big (over 30 MB)');
    return createImageBitmap(file).then(function (bmp) {
      var thumb = thumbOf(bmp, bmp.width, bmp.height), ratio = bmp.width / bmp.height;
      if (bmp.close) bmp.close();
      return { blob: file, thumb: thumb, kind: 'anim', ratio: ratio };
    }, function () { throw new Error('That picture could not be read'); });
  });
}
// does this picture move? (a GIF, an animated WebP or PNG)
function isMoving(file) {
  var type = file.type || '';
  if (!/^image\/(gif|webp|png|apng|avif)$/.test(type) || typeof window.ImageDecoder !== 'function') return Promise.resolve(type === 'image/gif');
  return file.arrayBuffer().then(function (buf) {
    var dec = new window.ImageDecoder({ data: buf, type: type });
    return dec.tracks.ready.then(function () {
      var tr = dec.tracks.selectedTrack, yes = !!(tr && tr.animated);
      try { dec.close(); } catch (e) {}
      return yes;
    });
  }).then(null, function () { return false; });
}
function readVideo(file) {
  if (file.size > VIDEO_MAX) return Promise.reject(new Error('That video is too big (over 50 MB) - a short loop works best'));
  return new Promise(function (ok, no) {
    var v = document.createElement('video'), url = URL.createObjectURL(file), done = false, timer;
    function end(thumb) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      var ratio = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 0;
      try { v.removeAttribute('src'); v.load(); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (thumb) ok({ blob: file, thumb: thumb, kind: 'video', ratio: ratio });
      else no(new Error('That video cannot be played here (an MP4 or a WebM works best)'));
    }
    function snap() {
      if (!v.videoWidth) { end(''); return; }              // (sound only)
      try { end(thumbOf(v, v.videoWidth, v.videoHeight)); } catch (e) { end(''); }
    }
    v.muted = true;
    v.preload = 'auto';
    v.playsInline = true;
    v.onloadeddata = function () {
      // a little way in: many clips open on a black frame
      var at = Math.min(1, (isFinite(v.duration) ? v.duration : 0) / 10);
      if (at > 0.05) { v.onseeked = snap; try { v.currentTime = at; } catch (e) { snap(); } }
      else snap();
    };
    v.onerror = function () { end(''); };
    timer = setTimeout(function () { end(''); }, 15000);
    v.src = url;
  });
}

// ---- a theme as a file ----
function blobToBase64(blob) {
  return new Promise(function (ok, no) {
    var fr = new FileReader();
    fr.onload = function () { var s = String(fr.result); ok(s.slice(s.indexOf(',') + 1)); };
    fr.onerror = function () { no(fr.error || new Error('the photo could not be read')); };
    fr.readAsDataURL(blob);
  });
}
function photoBlob(key) {
  var rec = USER.photos[key];
  return rec && rec.blob ? Promise.resolve(rec.blob) : photoGet(key);
}
// The .mpskin file for a theme: its name, colours and pictures in one piece.
// version 1: colours and a photo. version 2: also a moving picture or a video
// behind the player, and lettering. version 3: also pictures for parts of the
// player ("areas"). A theme is written with the lowest version it needs, so a
// plain one still opens in a Music Player that has not been updated.
function skinFile(t) {
  var out = { format: SKIN_FORMAT, version: 1, name: t.name, colors: {} }, ready = Promise.resolve(), big = [], bytes = 0;
  // the big pieces (a video can be tens of megabytes) are put into the text
  // afterwards, at a marker, instead of being copied through JSON.stringify
  function later(b64) {
    var mark = 'MPSKIN-PART-' + newId('') + '-' + big.length;
    big.push({ mark: mark, b64: b64 });
    return mark;
  }
  COLOURS.forEach(function (c) { out.colors[c[0]] = t[c[0]]; });
  themePhotos(t).forEach(function (x) {
    var k = x[0], ph = x[1];
    ready = ready.then(function () { return photoBlob(ph.key); }).then(function (blob) {
      if (!blob) return null;                              // (its picture is gone: the rest still travels)
      bytes += blob.size;
      if (bytes * 4 / 3 > SKIN_MAX - 1024 * 1024)
        throw new Error('its pictures are too big to go into one file (over ' + Math.round((SKIN_MAX * 3 / 4) / 1048576) + ' MB together) - use smaller ones');
      return blobToBase64(blob).then(function (b64) {
        var p = { type: blob.type || 'image/webp', kind: ph.kind || 'still', fit: ph.fit, flip: !!ph.flip };
        PHOTO_KNOBS.forEach(function (n) { p[n[0]] = ph[n[0]]; });
        if (ph.ratio) p.ratio = Math.round(ph.ratio * 10000) / 10000;
        p.data = later(b64);
        if (k === 'app') {
          out.photo = p;
          if (p.kind !== 'still') out.version = Math.max(out.version, 2);
        } else {
          if (!out.areas) out.areas = {};
          out.areas[k] = p;
          out.version = 3;
        }
      });
    });
  });
  if (t.font) {
    ready = ready.then(function () {
      var f = { lcd: t.font.lcd, ui: t.font.ui };
      out.font = f;
      out.version = Math.max(out.version, 2);
      if (!t.font.own) return null;
      return fontBlob(t.font.own.key).then(function (blob) {
        if (!blob) { if (f.lcd === 'own') f.lcd = ''; if (f.ui === 'own') f.ui = ''; return null; }
        bytes += blob.size;
        return blobToBase64(blob).then(function (b64) { f.own = { name: t.font.own.name, type: blob.type || 'font/ttf', data: later(b64) }; });
      });
    });
  }
  return ready.then(function () {
    var txt = JSON.stringify(out), bits = [], at = 0;
    big.forEach(function (x) { x.at = txt.indexOf(x.mark); });
    big.sort(function (a, b) { return a.at - b.at; });
    big.forEach(function (x) {
      if (x.at < 0) return;
      bits.push(txt.slice(at, x.at), x.b64);
      at = x.at + x.mark.length;
    });
    bits.push(txt.slice(at));
    return new Blob(bits, { type: 'application/json' });
  });
}
function fileNameFor(t) {
  return (t.name.replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'My theme') + '.mpskin';
}
function download(blob, name) {
  var doc = drawDoc(), url = URL.createObjectURL(blob), a = doc.createElement('a');
  a.href = url;
  a.download = name;
  a.style.display = 'none';
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
}
// EXPORT: ask where to save (the window must be asked straight away, while
// the click still counts), then write the file. Where the browser has no
// "save as" of its own, it is an ordinary download.
function exportTheme(id) {
  var t = userTheme(id), w = drawWin(), name, pick = null;
  if (!t) return;
  name = fileNameFor(t);
  if (w.showSaveFilePicker) {
    try {
      pick = w.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Music Player skin', accept: { 'application/json': ['.mpskin'] } }] });
    } catch (e) { pick = null; }
  }
  (pick ? pick.then(null, function (e) { if (e && e.name === 'AbortError') throw e; return null; }) : Promise.resolve(null)).then(function (fh) {
    return skinFile(t).then(function (blob) {
      if (!fh) { download(blob, name); return name + ' - IN YOUR DOWNLOADS FOLDER'; }
      return fh.createWritable().then(function (wr) {
        return wr.write(blob).then(function () { return wr.close(); });
      }).then(function () { return fh.name; });
    });
  }).then(function (where) { userSay('EXPORTED: ' + where, true); }, function (e) {
    if (!e || e.name !== 'AbortError') userSay('COULD NOT EXPORT: ' + errText(e), false);
  });
}
// IMPORT: a .mpskin file -> a new theme in the list (it never replaces one).
function b64ToBlob(data, type) {
  var bin = atob(data), bytes = new Uint8Array(bin.length), i;
  for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type });
}
function importSkin(file) {
  if (!file) return Promise.reject(new Error('No file was chosen'));
  if (file.size > SKIN_MAX) return Promise.reject(new Error('That file is too big to be a skin'));
  return file.text().then(function (txt) {
    var d = null, raw, t, fo, fblob = null, fkey = '', trouble = [], bg, ft, blobs = {};
    try { d = JSON.parse(txt); } catch (e) {}
    txt = '';
    if (!d || typeof d !== 'object' || d.format !== SKIN_FORMAT || !d.colors || typeof d.colors !== 'object')
      throw new Error('That is not a Music Player skin file');
    if (+d.version > 3) throw new Error('That skin was made with a newer Music Player - update this one first');
    raw = { name: d.name };
    COLOURS.forEach(function (c) { raw[c[0]] = d.colors[c[0]]; });
    fo = d.font && typeof d.font === 'object' ? d.font : null;
    if (fo) {
      raw.font = { lcd: fo.lcd, ui: fo.ui };
      if (fo.own && typeof fo.own === 'object' && typeof fo.own.data === 'string') { fkey = newId('f-'); raw.font.own = { key: fkey, name: fo.own.name }; }
    }
    t = cleanTheme(raw, false);
    if (!t) throw new Error('That skin file is damaged (its colours cannot be read)');
    t.name = freeName(t.name);

    // the pictures - behind the player, and for parts of it: through the same
    // door as a file chosen here, so each must really be a picture or a video
    // this browser can show. One after another (they can be big).
    bg = Promise.resolve();
    AREAS.forEach(function (a) {
      var ph = a.k === 'app' ? d.photo : (d.areas && typeof d.areas === 'object' ? d.areas[a.k] : null), blob = null;
      if (!ph || typeof ph !== 'object') return;
      if (typeof ph.data !== 'string' || !/^(image\/(webp|jpeg|png|gif|apng|avif)|video\/[a-z0-9.+-]{2,30})$/.test(ph.type)) {
        trouble.push(a.k === 'app' ? 'ITS PICTURE COULD NOT BE READ' : 'ITS PICTURE FOR THE ' + a.en + ' COULD NOT BE READ');
        return;
      }
      bg = bg.then(function () {
        try { blob = b64ToBlob(ph.data, ph.type); } catch (e) { blob = null; }
        ph.data = '';
        return blob ? readBackground(blob, true) : Promise.reject(new Error('no picture'));
      }).then(function (r) {
        var p = cleanPhoto(ph, newId('p-'), a.k);
        p.kind = r.kind;                                   // (what it turned out to be, not what the file says)
        if (r.kind === 'video' && p.fit === 'tile') p.fit = 'cover';
        p.thumb = r.thumb;
        if (r.ratio) p.ratio = limit(r.ratio, 0.05, 20, 0);
        setAreaPhoto(t, a.k, p);
        blobs[a.k] = r.blob;
      }, function () {
        trouble.push(a.k === 'app' ? 'ITS PICTURE COULD NOT BE READ' : 'ITS PICTURE FOR THE ' + a.en + ' COULD NOT BE READ');
      });
    });

    // its own font: it must load as a font
    ft = Promise.resolve(null);
    if (fkey && t.font && t.font.own) {
      try { fblob = fo.own.data.length < FONT_MAX * 1.4 ? b64ToBlob(fo.own.data, /^(font|application)\/[a-z0-9.+-]{2,30}$/.test(fo.own.type) ? fo.own.type : 'font/ttf') : null; } catch (e) { fblob = null; }
      fo.own.data = '';
      ft = (fblob ? fontUse(fkey, fblob, false) : Promise.reject(new Error('no font'))).then(function () { return fblob; }, function () {
        delete t.font.own;
        t.font = cleanFont(t.font);
        if (!t.font) delete t.font;
        trouble.push('ITS FONT COULD NOT BE READ');
        return null;
      });
    }
    return bg.then(function () {
      return ft.then(function (fb) { return addTheme(t, blobs, trouble.join(', '), fb); });
    });
  });
}
// A new theme in the list, with its pictures ({ part: blob }) and font file.
function addTheme(t, blobs, trouble, fblob) {
  var done = Promise.resolve(), fkey = t.font && t.font.own ? t.font.own.key : '';
  themePhotos(t).forEach(function (x) {
    var k = x[0], key = x[1].key, blob = blobs && blobs[k];
    if (!blob) { setAreaPhoto(t, k, null); return; }
    USER.photos[key] = { url: URL.createObjectURL(blob), blob: blob, saved: false };
    done = done.then(function () {
      return photoPut(key, blob).then(function () { USER.photos[key].saved = true; },
        function (e) { trouble = 'ITS PICTURES WILL BE GONE WHEN THE APP CLOSES (' + errText(e) + ')'; });
    });
  });
  if (fkey && fblob) {
    done = done.then(function () {
      return photoPut(fkey, fblob).then(function () { if (USER.fonts[fkey]) USER.fonts[fkey].saved = true; },
        function (e) { trouble = 'ITS FONT WILL BE GONE WHEN THE APP CLOSES (' + errText(e) + ')'; });
    });
  }
  return done.then(function () {
    USER.list.push(t);
    if (!saveUserThemes()) trouble = 'IT COULD NOT BE KEPT: THE STORAGE IS FULL';
    renderUserThemes();
    setTheme(t.id);
    return { theme: t, trouble: trouble };
  });
}
function deleteTheme(id) {
  var t = userTheme(id);
  if (!t) return;
  USER.list = USER.list.filter(function (x) { return x.id !== id; });
  saveUserThemes();
  themePhotos(t).forEach(function (x) { dropPhoto(x[1].key); });
  if (t.font && t.font.own) dropFont(t.font.own.key);
  renderUserThemes();
  if (S.theme === id) setTheme(store.get('themeBase', 'midnight')); else syncPanel();
}

// ---- the editor: a drawer down the right-hand side; the player beside it
//      is the preview (it shows every change as it is made) ----
function editOpen(id) {
  var src = id ? userTheme(id) : null, now = themeNow(), d;
  if (USER.draft || !ui.editor) return;
  if (src) d = cleanTheme(src, true);                      // a copy: nothing is kept until SAVE
  else {
    d = { id: newId('u-'), name: freeName('My theme'), jp: '', user: true };
    COLOURS.forEach(function (c) { d[c[0]] = now[c[0]]; });   // starts from the colours showing now
  }
  if (!d) return;
  USER.draft = d;
  USER.draftKeysWas = src ? themePhotos(src).map(function (x) { return x[1].key; }) : [];
  USER.draftFontWas = src && src.font && src.font.own ? src.font.own.key : '';
  // the picture controls start on the whole player - or, when only parts of
  // it have pictures, on the first of those
  USER.edArea = src && !src.photo && themePhotos(src).length ? themePhotos(src)[0][0] : 'app';
  closePanel();
  editSay('');
  editFill();
  ui.editor.setAttribute('data-open', '1');
  document.documentElement.setAttribute('data-mp-edit', '1');
  editMini();
  retheme();
  requestCompactSize();                // (the compact window makes room for the editor beside it)
  setTimeout(function () { relayout(); editFrame(); }, 60);
}
function editHide() {
  if (ui.editor) ui.editor.setAttribute('data-open', '0');
  document.documentElement.removeAttribute('data-mp-edit');
  editMini();
  requestCompactSize();
  setTimeout(relayout, 60);
}
function editing() { return !!ui.editor && ui.editor.getAttribute('data-open') === '1'; }
var EDIT_W = 332;                      // the editor's width (player.css: #mp-editor)
// The player beside the editor is the preview. Unless the window is very wide
// there is no room for all of it there: it is shown smaller then - whole, and
// laid out exactly as it is without the editor (player.css: data-mp-mini) -
// instead of being squeezed into what is left.
var MINI_MIN = 560, MINI_MAX = 1640;
function editMini() {
  var root = document.documentElement, W = window.innerWidth;
  if (editing() && S.mode === 'full' && W >= MINI_MIN && W < MINI_MAX) {
    root.style.setProperty('--mp-mini', ((W - EDIT_W) / W).toFixed(4));
    root.setAttribute('data-mp-mini', '1');
  } else if (root.hasAttribute('data-mp-mini')) {
    root.removeAttribute('data-mp-mini');
    root.style.removeProperty('--mp-mini');
  }
}
// what the editor's controls show, from the theme being edited
function editFill() {
  var d = USER.draft, ed = ui.editor, els, i, k, p;
  if (!d || !ed) return;
  ui.edName.value = d.name;
  els = ed.querySelectorAll('[data-c]');
  for (i = 0; i < els.length; i++) els[i].value = d[els[i].getAttribute('data-c')];
  els = ed.querySelectorAll('[data-hx]');
  for (i = 0; i < els.length; i++) { els[i].value = d[els[i].getAttribute('data-hx')]; els[i].removeAttribute('data-bad'); }
  editFonts();
  editAreas();
  p = edPhoto();
  k = areaInfo(USER.edArea);
  ui.edAreaSay.textContent = k.en + ': ' + k.say;
  ui.edNoPhoto.hidden = !p;
  ui.edOpts.hidden = !p;
  editFrame();
  if (!p) return;
  els = ed.querySelectorAll('[data-fit]');
  for (i = 0; i < els.length; i++) {
    els[i].setAttribute('aria-pressed', els[i].getAttribute('data-fit') === p.fit ? 'true' : 'false');
    els[i].disabled = p.kind === 'video' && els[i].getAttribute('data-fit') === 'tile';     // (a video cannot be tiled)
  }
  ui.edFlip.setAttribute('aria-pressed', p.flip ? 'true' : 'false');
  // the knobs this part has, and what is laid over its picture
  els = ed.querySelectorAll('[data-row]');
  for (i = 0; i < els.length; i++) {
    if (els[i].getAttribute('data-row') === 'glass') els[i].hidden = !k.glass;
    if (els[i].getAttribute('data-row') === 'tint') {
      els[i].querySelector('.mpe-label').textContent = k.tint === 'lcd' ? 'Display colour' : 'Body colour';
      els[i].title = 'How much of the ' + (k.tint === 'lcd' ? 'display' : 'body') + ' colour lies over the picture (more: the lettering reads better)';
    }
  }
  editKnobs(true);
}
// the picture of the part being edited (or null)
function edPhoto() { return USER.draft ? areaPhoto(USER.draft, USER.edArea) : null; }
// the sliders and the framer, from the picture (quiet: the player is not repainted)
function editKnobs(quiet) {
  var p = edPhoto(), els, i;
  if (!p || !ui.editor) return;
  els = ui.editor.querySelectorAll('[data-p]');
  for (i = 0; i < els.length; i++) els[i].value = p[els[i].getAttribute('data-p')];
  editVals();
  editFrame();
  if (!quiet) applyTheme();
}
// the numbers beside the sliders
function editVals() {
  var p = edPhoto(), els = ui.editor.querySelectorAll('[data-v]'), i, j, k;
  for (i = 0; i < els.length; i++) {
    k = els[i].getAttribute('data-v');
    for (j = 0; j < PHOTO_KNOBS.length; j++) if (PHOTO_KNOBS[j][0] === k) els[i].textContent = p ? p[k] + PHOTO_KNOBS[j][5] : '';
  }
}
// The parts of the player, on the keys and on the little map: which one is
// being edited, which have a picture (a lamp, and the picture itself).
function editAreas() {
  var d = USER.draft, els, i, k, p, whole;
  if (!d || !ui.editor) return;
  els = ui.editor.querySelectorAll('[data-area]');
  for (i = 0; i < els.length; i++) {
    k = els[i].getAttribute('data-area');
    p = areaPhoto(d, k);
    els[i].setAttribute('aria-pressed', k === USER.edArea ? 'true' : 'false');
    els[i].setAttribute('data-has', p ? '1' : '0');
    if (els[i].classList.contains('mpe-reg')) els[i].style.backgroundImage = p && p.thumb ? 'url("' + p.thumb + '")' : '';
  }
  whole = areaPhoto(d, 'app');
  ui.edMap.style.backgroundImage = whole && whole.thumb ? 'url("' + whole.thumb + '")' : '';
}

// ---- the framer: all of the picture, with the point it is placed by (x, y)
//      and - when it fills its part - a frame around what shows of it there.
//      Drag on it to move that point, scroll on it to zoom. ----
function editFrame() {
  var fr = ui.edFrame, p = edPhoto(), rec, src, w, hh, img, box, vf;
  if (!fr) return;
  fr.setAttribute('data-has', p ? '1' : '0');
  fr.setAttribute('data-kind', p ? p.kind : '');
  ui.edAim.hidden = ui.edView.hidden = true;
  if (!p) { fr.style.backgroundImage = ''; return; }
  rec = USER.photos[p.key];
  src = p.kind !== 'video' && rec && rec.url ? rec.url : p.thumb;      // (a moving picture moves here too)
  fr.style.backgroundImage = src ? 'url("' + src + '")' : '';
  if (!p.ratio) frameRatio(p, rec);
  w = fr.clientWidth;
  hh = fr.clientHeight;
  if (!w || !hh) return;
  img = frameImage(p, w, hh);
  ui.edAim.style.left = (img.x + img.w * p.x / 100).toFixed(1) + 'px';
  ui.edAim.style.top = (img.y + img.h * p.y / 100).toFixed(1) + 'px';
  ui.edAim.hidden = false;
  box = p.fit === 'cover' && p.ratio ? areaBox(USER.edArea) : null;
  vf = box ? viewOf(p, box[0], box[1]) : null;
  if (!vf) return;
  ui.edView.style.left = (img.x + vf.x * img.w).toFixed(1) + 'px';
  ui.edView.style.top = (img.y + vf.y * img.h).toFixed(1) + 'px';
  ui.edView.style.width = (vf.w * img.w).toFixed(1) + 'px';
  ui.edView.style.height = (vf.h * img.h).toFixed(1) + 'px';
  ui.edView.hidden = false;
}
// where the picture sits in the framer (shown whole, in the middle)
function frameImage(p, w, hh) {
  var r = p.ratio || w / hh, iw, ih;
  if (w / hh > r) { ih = hh; iw = hh * r; } else { iw = w; ih = w / r; }
  return { x: (w - iw) / 2, y: (hh - ih) / 2, w: iw, h: ih };
}
// The part of a picture (as fractions of it) that shows in a part of the
// player W x H, when it fills it (FILL): drawn as big as it takes to cover the
// part (and the blur's margin round it), then zoomed by its size about the
// point (x, y) - as player.css does it.
function viewOf(p, W, H) {
  var r = p.ratio, k = p.size / 100, m = 2.5 * p.blur, LW = W + 2 * m, LH = H + 2 * m, c = Math.max(LW / r, LH), fx = p.x / 100, fy = p.y / 100;
  var x0 = fx + (m - fx * LW) / (k * r * c), x1 = fx + (m + W - fx * LW) / (k * r * c);
  var y0 = fy + (m - fy * LH) / (k * c), y1 = fy + (m + H - fy * LH) / (k * c);
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}
// How big a part of the player is (CSS pixels) - as it is when the editor is
// closed - or null when it is not on screen now.
function areaBox(k) {
  var W = window.innerWidth, H = window.innerHeight, compact = S.mode === 'compact', el;
  var ed = editing() && !document.documentElement.hasAttribute('data-mp-mini') && W >= (compact ? 780 : 900) ? EDIT_W : 0;
  if (k === 'app') return [compact ? W - ed : W, H];
  if (k === 'mini') return compact ? [W - ed, H] : compactSize();
  if (k === 'top') return ui.strip && ui.deck ? [compact ? W - ed : W, ui.strip.offsetHeight + ui.deck.offsetHeight] : null;
  el = k === 'nav' ? ui.nav : k === 'list' ? ui.browser : k === 'lyr' ? (ui.lyBody && ui.lyBody.parentNode) : k === 'queue' ? ui.list : null;
  if (!el || !el.clientWidth || !el.clientHeight) return null;
  return [el.clientWidth + (k === 'list' && !compact ? ed : 0), el.clientHeight];
}
// width / height of a picture that came without it (saved before this was kept)
function frameRatio(p, rec) {
  var v, im;
  if (!rec || !rec.url || USER.measuring[p.key]) return;
  USER.measuring[p.key] = true;
  function got(w, hh) {
    if (w && hh) { p.ratio = limit(w / hh, 0.05, 20, 0); editFrame(); }
  }
  if (p.kind === 'video') {
    v = document.createElement('video');
    v.muted = true;
    v.preload = 'metadata';
    v.onloadedmetadata = function () { got(v.videoWidth, v.videoHeight); try { v.removeAttribute('src'); v.load(); } catch (e) {} };
    v.src = rec.url;
  } else {
    im = new Image();
    im.onload = function () { got(im.naturalWidth, im.naturalHeight); };
    im.src = rec.url;
  }
}
// a point in the framer -> the point the picture is placed by
var FRAMER = { drag: false, raf: 0, ev: null };
function frameAt(e) {
  var p = edPhoto(), fr = ui.edFrame, rc, img;
  if (!p) return;
  rc = fr.getBoundingClientRect();
  img = frameImage(p, fr.clientWidth, fr.clientHeight);
  p.x = Math.round(limit((e.clientX - rc.left - fr.clientLeft - img.x) / img.w * 100, 0, 100, 50));
  p.y = Math.round(limit((e.clientY - rc.top - fr.clientTop - img.y) / img.h * 100, 0, 100, 50));
  editKnobs();
}
function frameMove(e) {
  FRAMER.ev = { clientX: e.clientX, clientY: e.clientY };
  if (FRAMER.raf) return;
  FRAMER.raf = requestAnimationFrame(function () {
    FRAMER.raf = 0;
    if (FRAMER.ev) frameAt(FRAMER.ev);
  });
}
function frameZoom(by) {
  var p = edPhoto();
  if (!p) return;
  p.size = limit(p.size + by, 40, 300, 100);
  editKnobs();
}
function bindFramer(fr) {
  fr.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    if (!edPhoto()) { ACT.editphoto(); return; }          // nothing here yet: choose a file
    e.preventDefault();
    FRAMER.drag = true;
    try { fr.setPointerCapture(e.pointerId); } catch (x) {}
    try { fr.focus({ preventScroll: true }); } catch (x) {}
    frameMove(e);
  });
  fr.addEventListener('pointermove', function (e) { if (FRAMER.drag) frameMove(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
    fr.addEventListener(ev, function () { FRAMER.drag = false; });
  });
  fr.addEventListener('wheel', function (e) {
    if (!edPhoto() || !e.deltaY) return;
    e.preventDefault();
    frameZoom(e.deltaY < 0 ? 5 : -5);
  }, { passive: false });
  // the keyboard: arrows move the point (with Shift, in bigger steps), + and - zoom
  fr.addEventListener('keydown', function (e) {
    var p = edPhoto(), step = e.shiftKey ? 5 : 1;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (!p) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); ACT.editphoto(); } return; }
    if (e.key === 'ArrowLeft') p.x = limit(p.x - step, 0, 100, 50);
    else if (e.key === 'ArrowRight') p.x = limit(p.x + step, 0, 100, 50);
    else if (e.key === 'ArrowUp') p.y = limit(p.y - step, 0, 100, 50);
    else if (e.key === 'ArrowDown') p.y = limit(p.y + step, 0, 100, 50);
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); e.stopPropagation(); frameZoom(5); return; }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); e.stopPropagation(); frameZoom(-5); return; }
    else return;
    e.preventDefault();
    e.stopPropagation();                                   // (not for Apple's page either)
    editKnobs();
  });
}
// the lettering: what the two lists offer and show, and the font file's name
function editFonts() {
  var d = USER.draft, f = d && d.font, own = f && f.own, els = ui.editor.querySelectorAll('[data-font]'), i, sel, want;
  for (i = 0; i < els.length; i++) {
    sel = els[i];
    want = (f && f[sel.getAttribute('data-font')]) || '';
    sel.replaceChildren();
    FONTS.forEach(function (x) { sel.appendChild(h('option', { value: x[0], text: x[1] })); });
    if (own) sel.appendChild(h('option', { value: 'own', text: 'Yours: ' + own.name }));
    sel.value = want;
  }
  ui.edFontName.textContent = own ? own.name : 'None. A font file of your own (TTF, OTF, WOFF) travels inside the theme.';
  ui.edNoFont.hidden = !own;
}
function editSay(text) {
  if (!ui.edMsg) return;
  ui.edMsg.textContent = text;
  ui.edMsg.hidden = !text;
}
function onEditInput(e) {
  var d = USER.draft, t = e.target, k, v, pair, j;
  if (!d || !t || !t.getAttribute) return;
  if (t === ui.edName) { d.name = t.value; return; }
  if ((k = t.getAttribute('data-font'))) {                 // lettering, from one of the two lists
    if (!d.font) d.font = { lcd: '', ui: '' };
    d.font[k] = t.value;
    d.font = cleanFont(d.font);
    if (!d.font) delete d.font;
    applyTheme();
    return;
  }
  if ((k = t.getAttribute('data-c'))) {                    // a colour, from the picker
    if (!HEX.test(t.value)) return;
    d[k] = t.value.toLowerCase();
    pair = ui.editor.querySelector('[data-hx="' + k + '"]');
    if (pair) { pair.value = d[k]; pair.removeAttribute('data-bad'); }
    retheme();
    return;
  }
  if ((k = t.getAttribute('data-hx'))) {                   // a colour, typed as a code: #1a2b3c, 1a2b3c or #abc
    v = t.value.trim();
    if (v.charAt(0) !== '#') v = '#' + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2) + v.charAt(3) + v.charAt(3);
    if (!HEX.test(v)) { t.setAttribute('data-bad', '1'); return; }
    t.removeAttribute('data-bad');
    d[k] = v.toLowerCase();
    pair = ui.editor.querySelector('[data-c="' + k + '"]');
    if (pair) pair.value = d[k];
    retheme();
    return;
  }
  if ((k = t.getAttribute('data-p')) && (pair = edPhoto())) {     // one of the picture's sliders
    for (j = 0; j < PHOTO_KNOBS.length; j++)
      if (PHOTO_KNOBS[j][0] === k) pair[k] = limit(t.value, PHOTO_KNOBS[j][2], PHOTO_KNOBS[j][3], PHOTO_KNOBS[j][6]);
    editVals();
    editFrame();
    applyTheme();
  }
}
// a picture that was picked in the editor (for this part) but never saved goes again
function editDropPhoto(area) {
  var p = areaPhoto(USER.draft, area), rec = p ? USER.photos[p.key] : null;
  if (!rec || rec.saved) return;
  if (rec.url) { try { URL.revokeObjectURL(rec.url); } catch (e) {} }
  delete USER.photos[p.key];
}
function editPhotoPicked(file) {
  var area = USER.edArea;                                  // (the part it was chosen for, whatever is picked meanwhile)
  editSay('READING THE FILE...');
  return readBackground(file, false).then(function (r) {
    var d = USER.draft, key = newId('p-'), was, p;
    if (!d) return;
    was = areaPhoto(d, area) || {};
    editDropPhoto(area);
    USER.photos[key] = { url: URL.createObjectURL(r.blob), blob: r.blob, saved: false };
    // a new picture keeps the settings of the one before
    p = cleanPhoto({ kind: r.kind, fit: was.fit, size: was.size, x: was.x, y: was.y, tint: was.tint, blur: was.blur, glass: was.glass,
      bright: was.bright, sat: was.sat, flip: was.flip, ratio: r.ratio }, key, area);
    p.thumb = r.thumb;
    setAreaPhoto(d, area, p);
    editSay('');
    editFill();
    applyTheme();
  }, function (e) { editSay(errText(e)); });
}
// a font file that was picked in the editor but never saved goes again
function editDropFont() {
  var d = USER.draft, key = d && d.font && d.font.own ? d.font.own.key : '', rec = key ? USER.fonts[key] : null;
  if (rec && !rec.saved) fontForget(key);
}
function editFontPicked(file) {
  var key = newId('f-');
  if (!file) return Promise.resolve();
  if (file.size > FONT_MAX) { editSay('That font file is too big (over 12 MB)'); return Promise.resolve(); }
  editSay('READING THE FONT...');
  return fontUse(key, file, false).then(function () {
    var d = USER.draft, f;
    if (!d) { fontForget(key); return; }
    editDropFont();
    f = d.font || { lcd: '', ui: '' };
    f.own = { key: key, name: cleanName(String(file.name || '').replace(/\.[a-z0-9]{2,5}$/i, ''), 'Font') };
    if (f.lcd !== 'own' && f.ui !== 'own') f.lcd = 'own';     // straight onto the displays, where it shows most
    d.font = f;
    editSay('');
    editFonts();
    applyTheme();
  }, function () { editSay('That file is not a font this app can use (try a TTF, OTF or WOFF file)'); });
}
function editNoFont() {
  var d = USER.draft;
  if (!d || !d.font || !d.font.own) return;
  editDropFont();
  delete d.font.own;
  d.font = cleanFont(d.font);
  if (!d.font) delete d.font;
  editFonts();
  applyTheme();
}
function editNoPhoto() {
  var d = USER.draft, area = USER.edArea;
  if (!d || !areaPhoto(d, area)) return;
  editDropPhoto(area);
  setAreaPhoto(d, area, null);
  editFill();
  applyTheme();
}
function editSave() {
  var d = USER.draft, put = Promise.resolve(), trouble = '';
  if (!d) return put;
  d.name = cleanName(d.name);
  // the pictures picked since the editor was opened go into the storage
  themePhotos(d).forEach(function (x) {
    var key = x[1].key, rec = USER.photos[key];
    if (!rec || rec.saved || !rec.blob) return;
    put = put.then(function () {
      return photoPut(key, rec.blob).then(function () { rec.saved = true; },
        function (e) { trouble = 'ITS PICTURES WILL BE GONE WHEN THE APP CLOSES (' + errText(e) + ')'; });
    });
  });
  put = put.then(function () {
    var fr = d.font && d.font.own ? USER.fonts[d.font.own.key] : null;
    if (!fr || fr.saved || !fr.blob) return null;
    return photoPut(d.font.own.key, fr.blob).then(function () { fr.saved = true; },
      function (e) { trouble = 'ITS FONT WILL BE GONE WHEN THE APP CLOSES (' + errText(e) + ')'; });
  });
  return put.then(function () {
    var at = -1, i, used = {}, oldFont = USER.draftFontWas;
    if (USER.draft !== d) return;
    for (i = 0; i < USER.list.length; i++) if (USER.list[i].id === d.id) at = i;
    if (at >= 0) USER.list[at] = d; else USER.list.push(d);
    if (!saveUserThemes()) trouble = 'IT COULD NOT BE KEPT: THE STORAGE IS FULL';
    // the pictures it had before and no longer uses
    themePhotos(d).forEach(function (x) { used[x[1].key] = true; });
    USER.draftKeysWas.forEach(function (key) { if (!used[key]) dropPhoto(key); });
    if (oldFont && (!d.font || !d.font.own || d.font.own.key !== oldFont)) dropFont(oldFont);
    USER.draft = null;
    editHide();
    renderUserThemes();
    setTheme(d.id);
    openPanel();
    userSay(trouble ? 'SAVED "' + d.name + '", BUT ' + trouble : 'SAVED: ' + d.name, !trouble);
  });
}
function editCancel() {
  if (!USER.draft) return;
  AREAS.forEach(function (a) { editDropPhoto(a.k); });
  editDropFont();
  USER.draft = null;
  editHide();
  retheme();
  openPanel();
}
// the player changed size without the window doing so (the editor came or went)
function relayout() {
  placeControls();
  if (CX.on && deckShown()) fitClock();
  if (deckShown()) { setMarquee(S.marquee, true); kickViz(); vzKick(); }
  if (S.mode === 'full' && B.vlist) B.vlist.update(false);
  if (USER.draft) editFrame();                            // (what shows of a picture depends on its part's size)
}

// ---- the list in the themes panel ----
// miniature of a theme: body (with its photo), lamp, display with bars
function swatchFor(t) {
  var prev = h('div', { class: 'mp-swatch-prev' });
  var dot = h('div', { class: 'mp-swatch-dot' }), lcd = h('div', { class: 'mp-swatch-lcd' });
  var body = 'linear-gradient(180deg,' + t.shellA + ',' + t.shellB + ')', a;
  // the picture behind the whole player - or, when only parts have one, the first of those
  var ph = (t.user || t.live) ? themePhotos(t).filter(function (x) { return x[1].thumb; })[0] : null;
  if (ph) {
    a = (ph[1].tint / 100).toFixed(2);
    body = 'linear-gradient(180deg,rgba(' + hexToRgb(t.shellA).join(',') + ',' + a + '),rgba(' + hexToRgb(t.shellB).join(',') + ',' + a + ')),' +
      'url("' + ph[1].thumb + '") center/cover';
  }
  prev.style.background = body;
  dot.style.background = t.lit;
  dot.style.boxShadow = '0 0 5px ' + t.lit;
  lcd.style.background = t.lcdBg;
  [0.5, 0.9, 0.65, 1, 0.4, 0.75, 0.55, 0.3, 0.6, 0.35].forEach(function (v) {
    var bar = h('i');
    bar.style.background = t.lcdFg;
    bar.style.height = Math.round(v * 100) + '%';
    lcd.appendChild(bar);
  });
  prev.appendChild(dot);
  prev.appendChild(lcd);
  return h('button', { class: 'mp-swatch', 'data-theme': t.id, type: 'button', 'aria-pressed': 'false', title: t.name },
    prev, h('div', { class: 'mp-swatch-name' }, h('span', { class: 'mp-swatch-en', text: t.name }), t.jp ? jp(t.jp, 'mp-swatch-jp') : null));
}
function renderUserThemes() {
  if (!ui.userGrid) return;
  var frag = document.createDocumentFragment();
  USER.list.forEach(function (t) { frag.appendChild(swatchFor(t)); });
  ui.userGrid.replaceChildren(frag);
  ui.userEmpty.hidden = USER.list.length > 0;
  syncPanel();
}
// a line in the panel (and on the player) about what just happened
function userSay(text, good) {
  if (ui.userMsg) {
    ui.userMsg.textContent = text;
    ui.userMsg.setAttribute('data-kind', good ? 'ok' : 'warn');
    ui.userMsg.hidden = false;
    clearTimeout(USER.msgTimer);
    USER.msgTimer = setTimeout(function () { ui.userMsg.hidden = true; }, 10000);
    if (S.panelOpen && ui.userMsg.scrollIntoView) ui.userMsg.scrollIntoView({ block: 'nearest' });   // (the list is at the foot of a long panel)
  }
  notice(text, good);
}
function disarmDelete() {
  clearTimeout(USER.armTimer);
  if (!ui.userDelete) return;
  ui.userDelete.removeAttribute('data-arm');
  ui.userDelete.querySelector('span').textContent = 'DELETE';
}

// The clock is sized for the skin's own digits. Other lettering can be wider,
// so it is made smaller until "-88:88" fits its display.
function fitClock() {
  var el = ui.time, cs, room, w, c;
  if (!el || !el.parentNode || !deckShown()) return;
  el.style.fontSize = '';
  try {
    cs = getComputedStyle(el);
    room = el.parentNode.clientWidth - 18 - 18 - 6 - 3;       // padding, the state sign, the gap
    c = fitClock.c || (fitClock.c = document.createElement('canvas').getContext('2d'));
    c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    w = c.measureText('-88:88').width;
    if (room > 40 && w > room) el.style.fontSize = Math.max(14, Math.floor(parseFloat(cs.fontSize) * room / w)) + 'px';
  } catch (e) {}
}

// ============================================================================
// The cover
// The picture of the song that is playing is read once per song. From it come
//   - six colours for the "Album cover" theme, which glides from one song's
//     colours to the next, with the cover itself, blurred, behind the player
//   - a small copy for the Windows app's "now playing" card
// Apple's picture server allows other pages to read the pixels; where a
// picture cannot be read (some uploaded songs), the theme keeps the colours of
// the last built-in theme and the card shows no picture.
// ============================================================================
function baseTheme() {
  var id = store.get('themeBase', 'midnight'), i;
  for (i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
  return THEMES[0];
}
(function () { var b = baseTheme(); COLOURS.forEach(function (c) { COVER.t[c[0]] = b[c[0]]; }); })();

function hexOf(r, g, b) { return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
function mixHex(a, b, t) {                // t = share of colour a
  var x = hexToRgb(a), y = hexToRgb(b);
  return hexOf(Math.round(x[0] * t + y[0] * (1 - t)), Math.round(x[1] * t + y[1] * (1 - t)), Math.round(x[2] * t + y[2] * (1 - t)));
}
function rgbToHsl(r, g, b) {              // -> [hue 0..360, saturation 0..1, lightness 0..1]
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, hh = 0, s = 0;
  if (d > 1e-6) {
    s = d / (1 - Math.abs(2 * l - 1));
    hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh *= 60;
    if (hh < 0) hh += 360;
  }
  return [hh, Math.min(1, s), l];
}
function hslHex(hh, s, l) {
  var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
  if (hh < 60) { r = c; g = x; } else if (hh < 120) { r = x; g = c; } else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; } else if (hh < 300) { r = x; b = c; } else { r = c; b = x; }
  return hexOf(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255));
}

// A cover's pixels (RGBA) -> the six colours of a theme. The body takes the
// colour there is most of (colourful ones count for more than black, white and
// grey), the lamps a strong colour away from it; lightness is always set here,
// so the lettering stays readable whatever the cover.
function coverPalette(px) {
  var bins = {}, keys, i, k, o, n = 0, body = null, acc = null, best = -1;
  for (i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    k = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
    o = bins[k] || (bins[k] = { n: 0, r: 0, g: 0, b: 0 });
    o.n++; o.r += px[i]; o.g += px[i + 1]; o.b += px[i + 2];
    n++;
  }
  if (!n) return null;
  keys = Object.keys(bins);
  keys.forEach(function (key) {
    var q = bins[key], sc;
    q.hsl = rgbToHsl(q.r / q.n, q.g / q.n, q.b / q.n);
    sc = q.n * (0.22 + q.hsl[1]) * (q.hsl[2] > 0.1 && q.hsl[2] < 0.88 ? 1 : 0.3);
    if (sc > best) { best = sc; body = q; }
  });
  best = 0;
  keys.forEach(function (key) {
    var q = bins[key], s = q.hsl[1], l = q.hsl[2], d, sc;
    if (q === body || q.n < 2 || s < 0.28 || l < 0.2 || l > 0.88) return;
    d = Math.abs(q.hsl[0] - body.hsl[0]);
    if (d > 180) d = 360 - d;
    sc = Math.sqrt(q.n) * s * (body.hsl[1] < 0.12 ? 1 : Math.min(1, d / 90));
    if (sc > best) { best = sc; acc = q; }
  });
  var H = body.hsl[0], S0 = body.hsl[1], grey = S0 < 0.1, sb = grey ? S0 * 0.6 : Math.min(0.62, Math.max(0.28, S0));
  var out = {
    shellA: hslHex(H, sb, 0.3), shellB: hslHex(H, sb, 0.16), shellText: hslHex(H, Math.min(sb, 0.45), 0.92),
    lcdBg: hslHex(H, Math.min(sb, 0.6), 0.05)
  };
  if (grey && !acc) { out.lit = '#f1f1f4'; out.lcdFg = '#dfe0e6'; }
  else {
    out.lit = acc ? hslHex(acc.hsl[0], Math.max(0.78, acc.hsl[1]), Math.max(0.6, Math.min(0.7, acc.hsl[2]))) : hslHex(H, 0.85, 0.68);
    out.lcdFg = grey ? hslHex(acc.hsl[0], 0.6, 0.8) : hslHex(H, Math.max(0.5, Math.min(0.9, S0)), 0.77);
  }
  return out;
}

// Called whenever the playing song may have changed, with its artwork address
// (a template with {w}x{h} in it), or '' when there is none.
function coverTrack(tpl) {
  tpl = tpl || '';
  if (tpl === COVER.key) return;
  COVER.key = tpl;
  COVER.jpeg = '';
  var tok = ++COVER.tok, url, img;
  function none() { COVER.pal = null; COVER.big = ''; coverAim(); npSync(); }
  if (!/^https:\/\//.test(tpl)) { none(); return; }
  url = tpl.replace('{w}', 300).replace('{h}', 300).replace('{f}', 'jpg').replace('{c}', 'bb');
  img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = function () {
    if (tok !== COVER.tok) return;                       // another song since
    try {
      var c = document.createElement('canvas'), s = document.createElement('canvas'), g;
      c.width = c.height = 96;
      c.getContext('2d').drawImage(img, 0, 0, 96, 96);
      s.width = s.height = 24;
      g = s.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 24, 24);
      COVER.pal = coverPalette(g.getImageData(0, 0, 24, 24).data);
      COVER.jpeg = (c.toDataURL('image/jpeg', 0.82).split(',')[1] || '').slice(0, 30000);
      COVER.big = url;
    } catch (e) { COVER.pal = null; COVER.jpeg = ''; COVER.big = ''; }
    coverAim();
    npSync();
  };
  img.onerror = function () { if (tok === COVER.tok) none(); };
  img.src = url;
}
// what the theme should look like for the song playing now
function coverLook() {
  var to = COVER.pal || baseTheme(), t = { id: 'cover', name: COVER.t.name, jp: COVER.t.jp, live: true };
  COLOURS.forEach(function (c) { t[c[0]] = to[c[0]]; });
  if (COVER.big) {
    t.photo = { key: 'cover', kind: 'still', fit: 'cover', size: 130, x: 50, y: 50, tint: 62, blur: 24, glass: 24,
      thumb: COVER.jpeg ? 'data:image/jpeg;base64,' + COVER.jpeg : '' };
  }
  return t;
}
// Head for those colours: at once while the theme is not in use (or nobody is
// looking: the window out of sight, or Apple's pages in front), gliding over
// about a second while it is.
function coverAim() {
  var to = coverLook(), same = true, was = {};
  COLOURS.forEach(function (c) { was[c[0]] = COVER.t[c[0]]; if (was[c[0]] !== to[c[0]]) same = false; });
  if (to.photo) { COVER.t.photo = to.photo; USER.photos.cover = { url: COVER.big, blob: null, saved: true }; }
  else delete COVER.t.photo;
  coverSwatch(to);
  if (S.theme !== 'cover' || USER.draft || !coverSeen() || same) {
    COLOURS.forEach(function (c) { COVER.t[c[0]] = to[c[0]]; });
    COVER.from = COVER.to = null;
    if (S.theme === 'cover' && !USER.draft) retheme();
    return;
  }
  COVER.from = was;
  COVER.to = to;
  COVER.t0 = 0;
  applyTheme();                                          // the picture behind changes now; the colours follow
  if (!COVER.raf) COVER.raf = nextFrame(coverStep);
}
// the glide is worth drawing: the player is in sight, and so is the deck
function coverSeen() { return S.seen && deckShown() && !drawDoc().hidden; }
function coverStep(now) {
  COVER.raf = 0;
  if (!COVER.to) return;
  if (!COVER.t0) COVER.t0 = now;
  var k = coverSeen() ? Math.min(1, Math.max(0, (now - COVER.t0) / 900)) : 1, e, on;
  // about 30 steps a second are smooth enough for colours: every step
  // restyles the whole page, and a 120 Hz screen would ask for four times
  // as many (the glide takes as long all the same: it goes by the clock)
  if (k < 1 && now - COVER.last < 30) { COVER.raf = nextFrame(coverStep); return; }
  COVER.last = now;
  e = k * k * (3 - 2 * k);
  on = S.theme === 'cover' && !USER.draft;
  COLOURS.forEach(function (c) { COVER.t[c[0]] = k === 1 ? COVER.to[c[0]] : mixHex(COVER.to[c[0]], COVER.from[c[0]], e); });
  if (on) {
    applyTheme();
    vizColors();
    vzColors();
    kickViz();
    if (k === 1 || ++COVER.n % 4 === 0) notifyHost();     // the title bar follows in a few steps
  }
  if (k < 1) { COVER.raf = nextFrame(coverStep); return; }
  COVER.from = COVER.to = null;
  if (on) npSync();
}
// its key in the themes panel shows the cover and the colours of the moment
function coverSwatch(look) {
  if (!ui.coverSw) return;
  var sw = swatchFor(look || coverLook());
  ui.coverSw.replaceWith(sw);
  ui.coverSw = sw;
  sw.setAttribute('aria-pressed', S.theme === 'cover' && !USER.draft ? 'true' : 'false');
}

// ============================================================================
// Now playing, for the app
// The Windows app can do two things with the song that is playing while the
// listener is busy with something else (src\NowPlaying.cs; on a Mac the
// extension's helper does the same: Music Player for Mac/helper):
//   - show a small card over whatever is in front when the song changes
//   - show the song on the listener's Discord profile
// The app says what it can do ("caps|popup,discord"); from then on the page
// tells it the settings and, on every change, the song:
//   popup|<0/1>|<corner tl/tr/bl/br>          popup|test  shows a card now
//   discord|<0/1>|<application id>
//   np|<state>|... with the fields below separated by the character 0x1F:
//      state (play / pause / stop), which song (id@place in the queue),
//      title, artist, album, length in ms, position in ms, address of the
//      cover, the theme's six colours, a small JPEG of the cover (base64)
// The app answers "discord|<state>" for the settings panel to show.
// ============================================================================
var NP = { caps: '', last: '', st: '', pos: 0, posAt: 0, dc: '', idTimer: 0, timer: 0 };
var US = '\u001f';
function npClean(s, max) { return String(s || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max || 160); }
function npId() { return /^\d{15,22}$/.test(S.discordId) ? S.discordId : ''; }

function npCaps(list) {
  NP.caps = list;
  document.documentElement.setAttribute('data-mp-caps', list.replace(/[^a-z]+/g, ' ').trim());
  eqSend(true);
  npSettings();
  NP.last = '';
  npSend();
  syncPanel();
}
function npSettings() {
  if (!NP.caps) return;
  send('popup|' + (S.popup ? 1 : 0) + '|' + S.popupPos);
  send('discord|' + (S.discord && npId() ? 1 : 0) + '|' + npId());
}
// Called from wherever something about the song may have changed. The telling
// itself happens a moment later, once: a change of song arrives in pieces (the
// place in the queue, the song, its state), and the app wants the outcome.
function npSync() {
  if (HOST_KIND === 'none' || !NP.caps || !ui.app || NP.timer) return;
  NP.timer = setTimeout(npSend, 220);
}
function npSend() {
  clearTimeout(NP.timer);
  NP.timer = 0;
  if (HOST_KIND === 'none' || !NP.caps || !ui.app) return;
  var it = nowItem(), info = itemInfo(it), now = performance.now(), pos = 0;
  var st = !it ? 'stop' : S.stable === 'playing' ? 'play' : S.stable === 'paused' ? 'pause' : 'stop';
  var look = S.theme === 'cover' && !USER.draft ? (COVER.to || COVER.t) : themeNow();
  var cols = COLOURS.map(function (c) { return look[c[0]].slice(1); }).join(',');
  var art = it && /^https:\/\//.test(info.art) ? info.art.replace('{w}', 512).replace('{h}', 512).replace('{f}', 'jpg').replace('{c}', 'bb') : '';
  var jpeg = it && info.art && COVER.key === info.art ? COVER.jpeg : '';
  try { pos = Math.round((S.music.currentPlaybackTime || 0) * 1000); } catch (e) {}
  var head = [st, it ? curKey() : '', npClean(it ? info.title : ''), npClean(info.artist), npClean(info.album), Math.round(info.dur * 1000)].join(US);
  var sig = head + US + (jpeg ? 1 : 0) + US + cols;
  // the position is only worth a message when it is not where the last one
  // said it would be by now (the listener moved through the song)
  var expect = NP.pos + (NP.st === 'play' ? now - NP.posAt : 0);
  if (sig === NP.last && Math.abs(expect - pos) < 2500) return;
  NP.last = sig;
  NP.st = st;
  NP.pos = pos;
  NP.posAt = now;
  send('np|' + head + US + pos + US + npClean(art, 400) + US + cols + US + jpeg);
}
// what the settings panel says about Discord
function npDiscordText() {
  if (!S.discord) return '';
  if (!npId()) return 'PASTE THE APPLICATION ID (17 TO 20 DIGITS)';
  return NP.dc === 'on' ? 'CONNECTED TO DISCORD'
    : NP.dc === 'wait' ? 'DISCORD IS NOT RUNNING ON THIS ' + (HOST_KIND === 'mac' ? 'MAC' : 'PC')
    : NP.dc === 'bad' ? 'DISCORD DID NOT ACCEPT THAT ID'
    : NP.dc === 'err' ? 'DISCORD CANNOT BE REACHED'
    : 'CONNECTING...';
}

// ============================================================================
// Equalizer (Mac)
// On a Mac the extension plays the music on to the speakers itself while the
// player hears it for the visualizer (Music Player for Mac/extension/
// offscreen.js), so it can shape the sound on the way: ten bands and a preamp,
// like the classic deck. The Windows app only listens to what it plays and
// cannot change it, so it does not offer "eq" among its caps.
//   eq|<0/1>|<preamp dB>|<the ten bands' dB, comma-separated>
// The sound only goes through the extension while the player hears it, so
// while the equalizer is on and a song plays, the page keeps asking for it
// (eqKeep), with the visualizer and the meter out of sight too.
// ============================================================================
var EQ_F = ['60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K'];
var EQ_PRESETS = [
  // name, preamp, the ten bands
  ['FLAT', 0, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ['ROCK', -3, [5, 3, -3, -5, -2, 2, 5, 6, 6, 6]],
  ['POP', -2, [-1, 3, 5, 5, 3, 0, -1, -1, -1, -1]],
  ['DANCE', -4, [8, 6, 2, 0, 0, -3, -4, -4, 0, 0]],
  ['BASS', -5, [8, 7, 5, 2, 0, -2, -3, -3, -3, -3]],
  ['TREBLE', -5, [-6, -6, -6, -2, 1, 6, 9, 9, 9, 10]],
  ['VOCAL', -2, [-3, -3, -1, 2, 4, 4, 3, 1, 0, -2]],
  ['CLASSICAL', 0, [0, 0, 0, 0, 0, 0, -5, -5, -5, -7]]
];
var EQS = { sent: '' };
function eqDb(v) { v = Math.round(+v || 0); return v < -12 ? -12 : v > 12 ? 12 : v; }
function eqBands(g) {
  var out = [], i;
  for (i = 0; i < 10; i++) out.push(eqDb(g && g[i]));
  return out;
}
function eqOk() { return /\beq\b/.test(NP.caps || ''); }
function eqSend(force) {
  if (!eqOk()) return;
  var t = 'eq|' + (S.eqOn ? 1 : 0) + '|' + S.eqPre + '|' + S.eqG.join(',');
  if (t === EQS.sent && !force) return;
  EQS.sent = t;
  send(t);
}
function eqStore() {
  store.set('eqOn', S.eqOn);
  store.set('eqPre', S.eqPre);
  store.set('eqG', S.eqG);
}
function eqKeep() {
  if (eqOk() && S.eqOn && S.stable === 'playing') auWant(performance.now());
}
function eqPreset(n) {
  var p = EQ_PRESETS[n];
  if (!p) return;
  S.eqPre = p[1];
  S.eqG = p[2].slice();
  eqStore();
  eqSync();
  eqSend();
}
// what the settings panel says about it
function eqStatusText() {
  if (!S.eqOn) return '';
  var ts = AU.tapState || '';
  if (ts === 'on') return 'ON - SHAPING THE SOUND';
  if (ts === 'click') return 'CLICK THE MUSIC PLAYER BUTTON IN THE BROWSER TOOLBAR ONCE, SO THE PLAYER CAN HEAR THE MUSIC';
  if (ts === 'busy') return 'APPLE MUSIC IN ANOTHER TAB IS BEING LISTENED TO: ONLY ONE TAB AT A TIME';
  if (ts.lastIndexOf('failed', 0) === 0) return 'COULD NOT HEAR THE MUSIC (' + ts.slice(7).toUpperCase() + ')';
  return S.stable === 'playing' ? 'STARTING...' : 'STARTS WHEN A SONG PLAYS';
}
function eqSync() {
  if (!ui.eqMore) return;
  ui.eqMore.hidden = !S.eqOn;
  var i, x, val, n;
  for (i = 0; i < ui.eqIn.length; i++) {
    x = ui.eqIn[i];
    val = i === 0 ? S.eqPre : S.eqG[i - 1];
    if (+x.r.value !== val) x.r.value = String(val);
    x.v.textContent = (val > 0 ? '+' : '') + val;
  }
  var keys = ui.eqPresets.querySelectorAll('[data-eqp]');
  for (i = 0; i < keys.length; i++) {
    n = EQ_PRESETS[+keys[i].getAttribute('data-eqp')];
    keys[i].setAttribute('aria-pressed', n[1] === S.eqPre && n[2].join() === S.eqG.join() ? 'true' : 'false');
  }
  var say = eqStatusText();
  ui.eqState.textContent = say;
  ui.eqState.hidden = !say;
  ui.eqState.setAttribute('data-kind', AU.tapState === 'on' ? 'ok' : 'warn');
}
function buildEq() {
  var box = h('div', { class: 'mp-eq-opts' });
  box.appendChild(h('div', { class: 'mp-panel-sub' }, h('span', { text: 'EQUALIZER' }), jp('イコライザー'), h('span', { class: 'mp-grip' })));
  box.appendChild(h('button', { class: 'mp-opt', 'data-opt': 'eqOn', type: 'button', role: 'switch', 'aria-checked': 'false' },
    h('span', { text: 'Shape the sound: ten bands and a preamp, like the classic deck' }),
    h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' }))));
  ui.eqBox = h('div', { class: 'mp-eq' });
  ui.eqIn = [];
  for (var i = -1; i < 10; i++) {
    var r = h('input', { class: 'mp-eq-range', type: 'range', min: '-12', max: '12', step: '1', 'data-eq': String(i),
      'aria-label': i < 0 ? 'Preamp, decibels' : EQ_F[i] + ' hertz, decibels', title: 'Double-click: back to 0' });
    var v = h('span', { class: 'mp-eq-val' });
    ui.eqIn.push({ r: r, v: v });
    ui.eqBox.appendChild(h('label', { class: 'mp-eq-band' + (i < 0 ? ' mp-eq-pre' : '') }, v, r, h('span', { class: 'mp-eq-f', text: i < 0 ? 'PRE' : EQ_F[i] })));
  }
  var change = function (r, val) {
    var i = +r.getAttribute('data-eq');
    val = eqDb(val);
    if (i < 0) S.eqPre = val; else S.eqG[i] = val;
    eqStore();
    eqSync();
    eqSend();
  };
  ui.eqBox.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('[data-eq]');
    if (r) change(r, r.value);
  });
  ui.eqBox.addEventListener('dblclick', function (e) {
    var r = e.target.closest && e.target.closest('[data-eq]');
    if (r) change(r, 0);
  });
  ui.eqPresets = h('div', { class: 'mp-opt-more mp-eq-presets' });
  EQ_PRESETS.forEach(function (p, n) {
    ui.eqPresets.appendChild(h('button', { class: 'mp-key mpe-fit', type: 'button', 'data-eqp': String(n), 'aria-pressed': 'false',
      title: p[0] === 'FLAT' ? 'Every band back to 0' : 'Set the bands for ' + p[0].toLowerCase(), text: p[0] }));
  });
  ui.eqState = h('div', { class: 'mp-user-msg mp-eq-state', role: 'status' });
  ui.eqMore = h('div', { class: 'mp-eq-more' }, ui.eqBox, ui.eqPresets, ui.eqState,
    h('div', { class: 'mp-hint', text: 'It works on the music the player hears, the same way the visualizer does. ' +
      'Turn the preamp down if boosting the bands makes loud songs crackle.' }));
  box.appendChild(ui.eqMore);
  return box;
}

// ------------------------------------------------------ playback (MusicKit) --
function MK() { return window.MusicKit || null; }

function stateName() {
  var m = S.music, mk = MK();
  if (!m || !mk || !mk.PlaybackStates) return 'none';
  return mk.PlaybackStates[m.playbackState] || 'none';
}
function authorized() {
  try { return !!(S.music && S.music.isAuthorized); } catch (e) { return false; }
}

function call(name) {
  var m = S.music;
  if (!m || typeof m[name] !== 'function') return;
  if (name === 'play' || name === 'skipToNextItem' || name === 'skipToPreviousItem' || name === 'changeToMediaAtIndex') rcWant();
  try {
    var r = m[name].apply(m, Array.prototype.slice.call(arguments, 1));
    if (r && typeof r.catch === 'function') r.catch(function () {});
  } catch (e) {}
}

function curIndex() {
  var m = S.music;
  if (!m) return -1;
  try {
    if (typeof m.nowPlayingItemIndex === 'number' && m.nowPlayingItemIndex >= 0) return m.nowPlayingItemIndex;
    if (m.queue && typeof m.queue.position === 'number') return m.queue.position;
  } catch (e) {}
  return -1;
}

function queueItems() {
  try { return (S.music && S.music.queue && S.music.queue.items) || []; } catch (e) { return []; }
}

function itemInfo(it) {
  var o = { title: 'Unknown', artist: '', album: '', dur: 0, art: '', id: '', cid: '' };
  if (!it) return o;
  try { o.title = it.title || (it.attributes && it.attributes.name) || 'Unknown'; } catch (e) {}
  try { o.artist = it.artistName || ''; } catch (e) {}
  try { o.album = it.albumName || ''; } catch (e) {}
  try { o.dur = (it.playbackDuration || 0) / 1000; } catch (e) {}
  try { o.art = it.artworkURL || (it.artwork && it.artwork.url) || ''; } catch (e) {}
  try { o.id = String(it.id || ''); } catch (e) {}
  try { o.cid = String((it.attributes && it.attributes.playParams && it.attributes.playParams.catalogId) || ''); } catch (e) {}
  return o;
}

function nowItem() {
  try { return (S.music && S.music.nowPlayingItem) || null; } catch (e) { return null; }
}

// Artwork addresses come as templates with {w}x{h} in them.
function artUrl(tpl, px) {
  if (!tpl) return '';
  var s = Math.round(px * Math.min(2, window.devicePixelRatio || 1));
  return tpl.replace('{w}', s).replace('{h}', s).replace('{f}', 'jpg').replace('{c}', 'bb');
}

function hookMusic() {
  var tries = 0;
  function attempt() {
    var m = null;
    try { m = MK() && MK().getInstance && MK().getInstance(); } catch (e) {}
    if (m && typeof m.addEventListener === 'function') { bindMusic(m); return true; }
    return false;
  }
  if (!attempt()) {
    var iv = setInterval(function () { if (attempt() || ++tries > 1200) clearInterval(iv); }, 300);
  }
  document.addEventListener('musickitloaded', attempt);
  document.addEventListener('musickitconfigured', attempt);
}

function bindMusic(m) {
  if (S.music === m) return;
  S.music = m;
  function on(ev, fn) { try { m.addEventListener(ev, fn); } catch (e) {} }
  on('playbackStateDidChange', onState);
  on('nowPlayingItemDidChange', onItem);
  on('playbackTimeDidChange', refreshTime);
  on('playbackTimeDidChange', clockSample);   // measure the precise clock at every tick, lyrics on screen or not
  on('playbackTimeDidChange', rcTick);        // and keep the note of where the music is (see "Coming back from a playback failure")
  on('playbackTimeDidChange', lyKick);        // (paused, the music moved by hand: the lyrics follow it - see lyKick)
  on('playbackDurationDidChange', refreshTime);
  on('queueItemsDidChange', onQueue);
  on('queuePositionDidChange', function () { refreshItem(); queueMore(); });
  on('playbackVolumeDidChange', refreshVolume);
  on('shuffleModeDidChange', refreshModes);
  on('repeatModeDidChange', refreshModes);
  on('mediaPlaybackError', onPlaybackError);
  on('authorizationStatusDidChange', function () { setTimeout(onAuthChange, 300); });
  onState();
  refreshAll();
  onAuthChange();
  rcBoot();
}

function onQueue() {
  if (!(S.more && S.more.busy) && performance.now() - QV.mine > 800) S.queueChangedAt = performance.now();
  rcQueue();
  clearTimeout(onQueue.t);
  onQueue.t = setTimeout(renderQueue, 80);
}

function onItem() {
  // A new track right after the queue was replaced means the listener picked
  // something to play (as opposed to the queue simply moving on by itself).
  if (performance.now() - S.queueChangedAt < 4000) S.pendingAuto = true;
  CK.have = false;      // the precise clock measures each track afresh
  CK.lastT = NaN;       // (not -1: a new song's first reading, 0, must not count as a tick)
  refreshItem();
  onState();
  lyRefresh();
  vzSongOsd();
  queueMore();
}

function onState() {
  var name = stateName();
  var stable = S.stable;
  if (name === 'playing') stable = 'playing';
  else if (name === 'paused') stable = 'paused';
  else if (name === 'none' || name === 'stopped' || name === 'ended' || name === 'completed') stable = 'idle';

  var started = stable === 'playing' && (S.stable !== 'playing' || S.pendingAuto);
  S.stable = stable;
  if (name === 'playing') {
    S.pendingAuto = false;
    if (started && S.autoCompact && S.mode !== 'compact') setMode('compact');
  }
  refreshState();
}

// ============================================================================
// Coming back from a playback failure
//
// Full songs are copy-protected. In the Windows app their keys are held by
// Windows' own PlayReady, outside the page. Now and then, after an hour or
// two of music (and more often with a game running), Apple's player reports
// "MEDIA_KEY ... The session is already closed" or a plain "Playback Error",
// or sits at "loading" - and then nothing plays again until the app is closed
// and opened. What the log shows fits the keys being taken back underneath
// the player (the engine closes every key session when the graphics device
// is reset), with the player carrying on with sessions that are gone. That
// is not proven: rcSysClosed and the "media error" line below are there to
// show it the next time.
//
// Closing and opening the app has cured it every time. The nearest thing the
// skin can do by itself is a fresh page, so it does that (whether a fresh
// page is always enough has not been seen yet either; the log will say).
// While music plays it keeps a note of what is queued, which song, and how
// far into it. After a failure:
//   1. a moment's wait: the player may have carried on by itself
//   2. the same queue is handed to the player again, at the same spot
//   3. if that fails too, or Windows was seen taking the keys away: the page
//      is loaded again (Windows app) and carries on from the note, left in
//      sessionStorage for the new page
//   4. if the music fails again after that: once more, with the app also
//      ending the engine's protected-playback helper (see ResetMediaHelper
//      in src\MusicPlayer.cs), so the new page gets a fresh one
// A failure need not come with a message: music wanted and no song moving
// for 20 s counts as one too (rcWatch).
// At most one of each in a row; after that the message stays up and it is the
// listener's turn. Failures that trying again cannot change (another device
// is playing, the subscription, a song that is not available) are only
// reported, and so is one that arrives while nothing was playing.
// ============================================================================
var RC = {
  ids: [],                        // the queue as song ids ('' where it holds something else), kept from the last time it was not empty
  id: '', pos: -1, t: 0,          // the song last heard playing, where in the queue, and how far in (seconds)
  at: -1e9,                       // when that was (performance.now())
  wantAt: -1e9,                   // when the listener last asked for music
  playSeen: -1e9,                 // when the player last said "playing" (whether or not the music moved)
  hungSince: 0,                   // since when music has been wanted but none heard (see rcWatch)
  gaveUp: false,                  // rcWatch tried what there is to try: quiet until music plays or is asked for again
  errAt: 0,                       // when the failure being dealt with came
  healthyAt: 0,                   // since when music has been playing without trouble
  streak: false,                  // a try is on record (see rcStreak)
  sysClosedAt: 0, sysClosedWhy: '',   // Windows closed a key session by itself
  asked: [],                      // the last few times the player asked Apple for a song or for its key (for the log)
  working: 0,                     // a try is under way (its number)
  timer: 0,
  note: null,                     // left by the page before this one: carry on with it (see rcBoot)
  reload: function () { location.reload(); }
};
var RC_SONG = /^(i\.[\w-]+|\d{3,})$/;

// What has been tried since music last played well: { n: tries, hard: the
// page was loaded again, at }. Kept in sessionStorage so that it is still
// known after such a reload; forgotten after ten minutes, or 90 seconds of
// music.
function rcStreak() {
  var s = null;
  try { s = JSON.parse(sessionStorage.getItem('mp.rc') || 'null'); } catch (e) {}
  if (!s || typeof s.at !== 'number' || !(Date.now() - s.at < 600000)) s = { n: 0, hard: false, at: 0 };
  return s;
}
function rcStreakSet(s) {
  RC.streak = !!s;
  RC.healthyAt = 0;
  try { if (s) sessionStorage.setItem('mp.rc', JSON.stringify(s)); else sessionStorage.removeItem('mp.rc'); } catch (e) {}
}

// A song's id that a list of songs handed to the player can hold. A song of a
// library playlist that is not in the library itself comes as
// "a.<catalogue id>": the catalogue id plays the same song.
function rcSongId(it) {
  var id = '', type = '', cid = '', a;
  try { id = String(it.id || ''); type = String(it.type || ''); } catch (e) {}
  if (type && !/song/i.test(type)) return '';      // a music video, a radio station: not something a list of songs can hold
  if (RC_SONG.test(id)) return id;
  try { cid = String((it.attributes && it.attributes.playParams && it.attributes.playParams.catalogId) || ''); } catch (e) {}
  if (/^\d{3,}$/.test(cid)) return cid;
  a = /^a\.(\d{3,})$/.exec(id);
  return a ? a[1] : '';
}
// which song an item is, for telling songs apart (also ones that cannot be handed back)
function rcItemId(it) {
  var id = '';
  try { id = String((it && it.id) || ''); } catch (e) {}
  return rcSongId(it) || id;
}
function rcIds(items) {
  var ids = [];
  for (var i = 0; i < items.length; i++) ids.push(rcSongId(items[i]));
  return ids;
}
// the queue changed (not written down while it is empty: a failure may be what emptied it)
function rcQueue() {
  var items = queueItems();
  if (items.length) RC.ids = rcIds(items);
}
// The listener asked for music (a start, play, a skip).
function rcWant() {
  RC.wantAt = performance.now();
  RC.gaveUp = false;
}
// Music is playing: where it is. Only a clock that moves counts as music
// heard - the player can say "playing" with the song standing still.
function rcTick() {
  var m = S.music, it = nowItem(), t = 0;
  if (!m || !it || stateName() !== 'playing') return;
  try { t = m.currentPlaybackTime || 0; } catch (e) {}
  if (!(t > 0)) return;
  var id = rcItemId(it), pos = curIndex();
  if (id === RC.id && pos === RC.pos && t === RC.t) return;      // no further on
  RC.id = id;
  RC.pos = pos;
  RC.t = t;
  RC.at = performance.now();
  RC.hungSince = 0;
  RC.gaveUp = false;
  if (!RC.streak) return;
  if (!RC.healthyAt) RC.healthyAt = RC.at;
  else if (RC.at - RC.healthyAt > 90000) rcStreakSet(null);     // all is well again: the next failure is a new one
}
// Was music playing (or saying so), or being asked for, just now?
function rcWanted() {
  var last = Math.max(RC.at, RC.wantAt, RC.playSeen);
  return last > S.haltAt && performance.now() - last < 60000;
}

// What to carry on with: a stretch of the queue around the song concerned
// (some songs back, QUEUE_CHUNK onwards), which of them it is, and how far in.
// null: nothing that can be handed back (an empty queue, a radio station).
function rcNote() {
  var m = S.music, items = queueItems(), ids = items.length ? rcIds(items) : RC.ids, pos = items.length ? curIndex() : RC.pos, t = 0, i;
  if (!(pos >= 0 && pos < ids.length)) pos = RC.id ? ids.indexOf(RC.id) : -1;     // (the player has lost its place)
  if (pos < 0 || !ids[pos]) return null;
  if (ids[pos] === RC.id) {
    t = RC.t;
    try { if (rcItemId(nowItem()) === RC.id && m.currentPlaybackTime > t) t = m.currentPlaybackTime; } catch (e) {}
  }
  var list = [], at = -1;
  for (i = Math.max(0, pos - 30); i < ids.length && list.length < QUEUE_CHUNK + 30; i++) {
    if (!ids[i]) continue;
    if (i === pos) at = list.length;
    list.push(ids[i]);
  }
  var note = { ids: list, pos: at, id: ids[pos], t: Math.floor(t), shuffle: shuffleOn(), repeat: null };
  note.more = ids.slice(i).filter(Boolean).concat(S.more ? S.more.ids : []);        // what is to follow these (keepMore)
  try { if (typeof m.repeatMode === 'number') note.repeat = m.repeatMode; } catch (e) {}
  return note;
}

// One line of circumstances for the log, to go with a failure.
function rcDetail(code) {
  var s = [], t = 0, now = performance.now(), i;
  try { t = S.music.currentPlaybackTime || 0; } catch (e) {}
  s.push('code ' + (code || '-'), 'state ' + stateName(), Math.round(t) + ' s in', 'song ' + (RC.id || '-'),
    RC.at > 0 ? 'last heard ' + Math.round((now - RC.at) / 1000) + ' s ago' : 'nothing heard yet',
    S.seen ? 'window in sight' : 'window out of sight', navigator.onLine ? 'online' : 'OFFLINE');
  if (RC.sysClosedAt) s.push('the system closed a key session ' + Math.round((now - RC.sysClosedAt) / 1000) + ' s ago (' + RC.sysClosedWhy + ')');
  try {
    var els = document.querySelectorAll('audio, video');
    for (i = 0; i < els.length; i++) {
      if (els[i].error) s.push(els[i].tagName.toLowerCase() + ' error ' + els[i].error.code + ' ' + String(els[i].error.message || '').slice(0, 110));
    }
  } catch (e) {}
  return s.join(', ');
}
function rcHint() {
  return HOST_KIND === 'windows' ? ' - CLOSE THE APP AND OPEN IT AGAIN' : ' - CLOSE THE PLAYER AND OPEN IT AGAIN';
}
// And a second line: when the player last asked Apple for a song and for a
// key (a key is asked for again every so often while a song plays). Only
// looked at, through the browser's own list of requests - nothing is changed.
function rcAsked() {
  var now = performance.now();
  return 'asked Apple for: ' + RC.asked.map(function (a) {
    return a.what + ' ' + Math.round((now - a.at) / 1000) + ' s ago' + (a.status ? ' (' + a.status + ')' : '') + (a.took > 3000 ? ' took ' + Math.round(a.took / 1000) + ' s' : '');
  }).join(', ');
}
try {
  new PerformanceObserver(function (list) {
    list.getEntries().forEach(function (e) {
      var hit = /\/(webPlayback|acquireWebPlaybackLicense)(\?|$)/.exec(String(e.name || ''));
      if (!hit) return;
      RC.asked.push({ what: hit[1] === 'webPlayback' ? 'song' : 'key', at: e.startTime, took: Math.round(e.duration), status: e.responseStatus || 0 });
      if (RC.asked.length > 6) RC.asked.shift();
    });
  }).observe({ type: 'resource', buffered: true });
} catch (e) {}

// Apple shows playback failures in a dialog on its own page, which is not
// drawn in our faces - so say it here, and try to get the music back.
function onPlaybackError(e) {
  var what = errText(e), code = '';
  try { code = String((e && (e.errorCode || e.name)) || ''); } catch (x) {}
  var all = code + ' ' + what;
  dlog('playback error: ' + what);
  dlog('  ' + rcDetail(code));
  if (RC.asked.length) dlog('  ' + rcAsked());
  if (RC.working < 0) return;                             // the page is about to be loaded again as it is
  if (RC.working) { rcNext(what, true); return; }          // the try that was under way has failed
  notice('PLAYBACK ERROR: ' + what);
  if (!rcWanted() || !navigator.onLine ||
      /More than one device|DEVICE_LIMIT|STREAM_UPSELL|SUBSCRIPTION|AUTHORIZATION|UNAUTHORIZED|TOKEN_EXPIRED|CONTENT_(UNAVAILABLE|RESTRICTED|UNSUPPORTED|EQUIVALENT)|AGE_VERIFICATION|GEO_BLOCK|USER_INTERACTION|NOT_FOUND/i.test(all)) return;
  // Windows took the keys away, and the player has just tripped over that:
  // only a fresh page gets it going again
  var fresh = /MEDIA_KEY|MEDIA_LICENSE|MEDIA_SESSION|MEDIA_CERTIFICATE|LICENSE|PLAYREADY|MediaKey/i.test(all) &&
    RC.sysClosedAt > 0 && performance.now() - RC.sysClosedAt < 900000;
  clearTimeout(RC.timer);
  RC.errAt = performance.now();
  RC.timer = setTimeout(function () { rcAfterError(what, fresh, 0); }, 2000);
}

// A little after a failure: has the player carried on by itself (it skips a
// song it cannot play), is it still at it, or has it given up? And has the
// listener picked something else meanwhile - then that is what plays, not
// the queue from before.
function rcAfterError(what, fresh, n) {
  var name = stateName();
  if (RC.wantAt > RC.errAt || S.haltAt > RC.errAt || starting()) {
    dlog('recover: the listener has done something else since, leaving it');
    return;
  }
  if (name === 'playing' && performance.now() - RC.at < 1200) return;              // music: nothing to do
  var busy = name === 'playing' || name === 'loading' || name === 'waiting' || name === 'stalled' || name === 'seeking';
  if (busy && n < 7) { RC.timer = setTimeout(function () { rcAfterError(what, fresh, n + 1); }, 1000); return; }   // a few seconds more
  rcNext(what, fresh);
}

// The next thing to try, if there is one left.
function rcNext(what, fresh) {
  var s = rcStreak(), note = rcWanted() ? rcNote() : null;
  var win = HOST_KIND === 'windows' && !USER.draft;                  // (not from under an open theme editor: what is in it would be lost)
  var soft = s.n === 0 && !(fresh && HOST_KIND === 'windows');
  var hard = win && !s.hard;
  // a new page has been tried already and the music failed again: once more,
  // and this time the app also ends the engine's protected-playback helper,
  // which a new page alone keeps (closing and opening the app has always
  // cured these; this is the part of that a reload leaves out)
  var reset = win && s.hard && !s.reset && /\bmedia\b/.test(NP.caps || '');
  clearTimeout(RC.timer);
  RC.working = 0;
  if (!note) return false;                                           // nothing that can be handed back: the message is all
  if (!soft && !hard && !reset) {
    dlog('recover: tried what there is to try, leaving it');
    notice('PLAYBACK ERROR: ' + what + rcHint());
    return false;
  }
  s.n++;
  s.at = Date.now();
  if (soft) {
    rcStreakSet(s);
    dlog('recover: handing the queue to the player again (' + note.ids.length + ' songs, number ' + (note.pos + 1) + ', ' + note.t + ' s in)');
    notice('PLAYBACK STOPPED - STARTING IT AGAIN');
    rcStart(note, false, what);
    return true;
  }
  if (hard) s.hard = true; else s.reset = true;
  note.at = Date.now();
  note.mode = S.mode === 'compact' ? 'compact' : 'full';
  note.auth = authorized();
  note.why = String(what).slice(0, 120);
  if (B.view && /^(recent|songs|albums|artists|playlist|album|artist)$/.test(B.view.kind)) note.view = B.view;
  try { sessionStorage.setItem('mp.resume', JSON.stringify(note)); }
  catch (e) { notice('PLAYBACK ERROR: ' + what + rcHint()); return false; }
  rcStreakSet(s);
  dlog('recover: loading the page again' + (hard ? '' : ' with a fresh protected-playback helper') + ' to carry on (' + note.ids.length + ' songs, number ' + (note.pos + 1) + ', ' + note.t + ' s in)');
  notice('PLAYBACK STOPPED - STARTING THE PLAYER AGAIN, ONE MOMENT');
  RC.working = -1;
  if (!hard) send('media|reset');
  setTimeout(function () { RC.reload(); }, hard ? 600 : 1500);
  return true;
}

// Hand the note's songs to the player and see that music comes of it.
// back: on a page that was loaded again for this.
function rcStart(note, back, what) {
  var m = S.music, mk = MK(), run = RC.working = (rcStart.n = (rcStart.n || 0) + 1), n = 0, since = performance.now();
  if (!m) { RC.working = 0; return; }
  if (back) {
    // (a fresh page starts with the player's own settings for these)
    try { if (typeof note.repeat === 'number') m.repeatMode = note.repeat; } catch (e) {}
    try { if (mk && mk.PlayerShuffleMode) m.shuffleMode = note.shuffle ? mk.PlayerShuffleMode.songs : mk.PlayerShuffleMode.off; } catch (e) {}
    refreshModes();
  }
  var rec = S.recIds;                      // the same queue again: its recommended songs stay marked
  startQueue({ songs: note.ids, startWith: note.pos }, undefined, { id: note.id, cid: note.id });
  S.recIds = rec;
  keepMore(note.ids, note.more || []);
  var tok = S.startTok, started = 0;
  S.starting.then(function () { started = performance.now(); });
  (function look() {
    if (RC.working !== run) return;                                          // failed meanwhile: dealt with elsewhere
    if (S.startTok !== tok || S.haltAt > since) { RC.working = 0; return; }  // the listener has done something else
    var it = nowItem(), t = 0, same = rcItemId(it) === note.id;
    try { t = m.currentPlaybackTime || 0; } catch (e) {}
    // (music heard after the queue was handed over: not what was left of the old one)
    if (started && stateName() === 'playing' && it && RC.at > started) {
      RC.working = 0;
      if (same && note.t > 5 && t < note.t - 3) call('seekToTime', note.t);
      dlog('recover: playing again' + (same ? '' : ' (another song: ' + rcItemId(it) + ')'));
      notice(back ? 'THE PLAYER WAS STARTED AGAIN - CARRYING ON' : 'PLAYING AGAIN', true);
      return;
    }
    if (++n < (back ? 120 : 60)) { setTimeout(look, 250); return; }
    dlog('recover: nothing playing after ' + Math.round(n / 4) + ' s, state ' + stateName());
    rcNext(what || 'Playback did not start', true);
  })();
}

// A page that was loaded again to get the music back: carry on once Apple's
// player is there (and signed in, if it was).
function rcBoot() {
  var note = RC.note, n = 0;
  if (!note) return;
  RC.note = null;
  RC.working = -1;
  (function ready() {
    if (!S.music) { RC.working = 0; return; }
    // the listener has already picked something on the new page: that wins
    if (S.startTok || RC.wantAt > -1e9 || S.haltAt) { RC.working = 0; dlog('recover: something else was picked on the new page, leaving it'); return; }
    if (note.auth && !authorized()) {
      if (++n < 80) { setTimeout(ready, 250); return; }
      RC.working = 0;
      dlog('recover: not signed in on the new page, leaving it');
      notice('PLAYBACK ERROR: ' + (note.why || 'Playback Error') + rcHint());
      return;
    }
    RC.wantAt = performance.now();
    dlog('recover: page loaded again, carrying on');
    rcStart(note, true, note.why);
  })();
}

// Music wanted and none heard for 20 seconds is the same failure without a
// message: "loading" that never ends, a start the player said "ok" to and
// then did nothing with, or - seen in the log - "playing" with the song's
// clock standing still for forty minutes, in silence, until the engine
// finally gave up with "No more data is available". (Checked once a second.)
function rcWatch() {
  var name = stateName(), now = performance.now(), it = nowItem();
  if (name === 'playing') RC.playSeen = now;
  var busy = name === 'loading' || name === 'waiting' || name === 'stalled' || name === 'seeking';
  var stuck = busy || (name === 'playing' && !!it && !!rcSongId(it)) ||          // (a live radio station's clock may well stand still)
    ((name === 'none' || name === 'stopped') && !!it && RC.wantAt > RC.at);       // (asked for, never started)
  if (!stuck || RC.working || RC.gaveUp || !navigator.onLine || !rcWanted()) { RC.hungSince = 0; return; }
  if (!RC.hungSince) RC.hungSince = now;
  // from the last sign of life: music heard, or the listener asking for it
  // (a fresh request gets a few seconds of its own, and a start under way
  // sees to itself)
  var since = Math.max(RC.hungSince, RC.at);
  if (now - since < 20000 || now - RC.wantAt < 8000 || starting()) return;
  RC.hungSince = 0;
  var froze = name === 'playing';
  dlog('playback: ' + (froze ? '"playing", but the song has not moved' : 'still ' + name) + ' for ' + Math.round((now - since) / 1000) + ' s');
  dlog('  ' + rcDetail('stuck'));
  if (RC.asked.length) dlog('  ' + rcAsked());
  if (!rcNext(froze ? 'Playback froze' : 'Nothing would play', true)) RC.gaveUp = true;
}

// Key sessions: note when one is closed that the page did not close itself.
function rcSysClosed(why) {
  RC.sysClosedAt = performance.now();
  RC.sysClosedWhy = String(why || 'no reason given').slice(0, 40);
  dlog('copy protection: the system closed a key session (' + RC.sysClosedWhy + '), state ' + stateName());
}
(function () {
  try {
    var P = window.MediaKeySession && window.MediaKeySession.prototype;
    if (!P || typeof P.generateRequest !== 'function' || typeof P.close !== 'function') return;
    var gen = P.generateRequest, shut = P.close, seen = new WeakSet(), ours = new WeakSet();
    P.generateRequest = function () {
      var s = this;
      try {
        if (!seen.has(s)) {
          seen.add(s);
          s.closed.then(function (why) { if (!ours.has(s)) rcSysClosed(why); }, function () {});
        }
      } catch (e) {}
      return gen.apply(this, arguments);
    };
    P.close = function () {
      try { ours.add(this); } catch (e) {}
      return shut.apply(this, arguments);
    };
  } catch (e) {}
})();
// what the audio element itself says went wrong (the engine's own words)
document.addEventListener('error', function (e) {
  var el = e.target, err = null;
  try { err = el && (el.tagName === 'AUDIO' || el.tagName === 'VIDEO') && !(el.classList && (el.classList.contains('mp-bgv') || el.classList.contains('mp-ar-pic'))) && el.error; } catch (x) {}
  if (err) dlog('media error ' + err.code + ': ' + String(err.message || '').slice(0, 220));
}, true);

// the note left by the page before this one, if this is such a reload
(function () {
  var n = null, i;
  try {
    n = JSON.parse(sessionStorage.getItem('mp.resume') || 'null');
    sessionStorage.removeItem('mp.resume');
    RC.streak = !!sessionStorage.getItem('mp.rc');
  } catch (e) {}
  if (!n || typeof n !== 'object' || !Array.isArray(n.ids) || !n.ids.length || n.ids.length > QUEUE_CHUNK + 30) return;
  if (!(Date.now() - n.at < 120000) || !(n.pos >= 0 && n.pos < n.ids.length) || n.pos !== Math.floor(n.pos)) return;
  for (i = 0; i < n.ids.length; i++) if (typeof n.ids[i] !== 'string' || !RC_SONG.test(n.ids[i])) return;
  n.more = (Array.isArray(n.more) ? n.more : []).filter(function (id) { return typeof id === 'string' && RC_SONG.test(id); });
  n.id = n.ids[n.pos];
  n.t = n.t > 0 && n.t < 86400 ? Math.floor(n.t) : 0;
  n.shuffle = !!n.shuffle;
  n.auth = !!n.auth;
  n.why = typeof n.why === 'string' ? n.why.slice(0, 120) : '';
  var v = n.view;
  n.view = (v && typeof v === 'object' && /^(recent|songs|albums|artists|playlist|album|artist)$/.test(v.kind)) ? v : null;
  RC.note = n;
  if (n.mode === 'compact') S.mode = 'compact';      // (and the app's window still has that shape)
})();

// A temporary message: on the browser's notice line and on the song line.
// good: news rather than trouble (shown for a shorter time, without the "!").
function notice(text, good) {
  if (ui.toast) {
    ui.toastText.textContent = text;
    ui.toast.setAttribute('data-kind', good ? 'ok' : 'warn');
    ui.toast.setAttribute('data-show', '1');
  }
  setMarquee((good ? '' : '! ') + text, true);
  clearTimeout(S.notice);
  S.notice = setTimeout(function () {
    S.notice = 0;
    if (ui.toast) ui.toast.setAttribute('data-show', '0');
    S.marquee = null;
    refreshItem();
  }, good ? 6000 : 9000);
}

// ----------------------------------------------------------- deck: refresh ---
function refreshState() {
  if (!ui.app) return;
  var name = stateName();
  var st = name === 'playing' ? 'play'
    : name === 'paused' ? 'pause'
    : (name === 'loading' || name === 'waiting' || name === 'stalled' || name === 'seeking') ? 'load'
    : 'stop';
  if (S.state !== st || ui.app.getAttribute('data-state') !== st) {
    S.state = st;
    ui.app.setAttribute('data-state', st);
    ui.chipState.textContent = JP_STATE[st];
    kickViz();
    vzKick();
    lyKick();
  }
  cxState();
  npSync();
}

function refreshTime() {
  if (!ui.app) return;
  var m = S.music, t = 0, d = 0, idle = true;
  if (m) {
    try { t = m.currentPlaybackTime || 0; d = m.currentPlaybackDuration || 0; idle = !m.nowPlayingItem; } catch (e) {}
  }
  if (S.dragSeek !== null) t = S.dragSeek * d;
  var text = idle ? '--:--' : (S.remaining && d ? '-' + clock(Math.max(0, d - t)) : clock(t));
  if (ui.time.textContent !== text) ui.time.textContent = text;
  if (S.dragSeek === null) setSlider(ui.seek, d ? t / d : 0);
  // (this runs several times a second: only what changed is written)
  setAttr(ui.seek, 'data-disabled', idle || !d ? '1' : '0');
  setAttr(ui.seek, 'aria-valuetext', fmt(t) + ' of ' + fmt(d));
  cxTime(t, d, idle);
  if (S.dragSeek === null) npSync();
}

function refreshItem() {
  if (!ui.app) return;
  var m = S.music, it = null;
  try { it = m && m.nowPlayingItem; } catch (e) {}
  var text, info = itemInfo(it);
  if (it) {
    var idx = curIndex();
    text = (idx >= 0 ? (idx + 1) + '. ' : '') + (info.artist ? info.artist + ' - ' : '') + info.title +
           (info.dur ? ' (' + fmt(info.dur) + ')' : '');
  } else {
    text = 'Nothing playing - pick a song or a playlist from your library';
  }
  if (!S.notice || !ui.toast || ui.toast.getAttribute('data-show') !== '1') setMarquee(text);
  ui.album.textContent = it ? info.album : '';

  var art = it && info.art ? artUrl(info.art, 80) : (__MP_ICON || '');
  if (ui.art.getAttribute('src') !== art) {
    if (art) ui.art.setAttribute('src', art); else ui.art.removeAttribute('src');
  }
  ui.art.setAttribute('data-empty', it && info.art ? '0' : '1');
  ui.art.style.visibility = art ? 'visible' : 'hidden';
  if (ui.chipAdd) ui.chipAdd.hidden = !it;
  coverTrack(it ? info.art : '');

  send('title|' + (it ? info.title + (info.artist ? ' - ' + info.artist : '') : ''));
  refreshChips();
  // bring the playing song into view in the queue only when it changed - not
  // every time this runs (a notice ending, say), which would undo the
  // listener's own scrolling
  var key = curKey();
  markCurrent(key !== S.itemKey);
  S.itemKey = key;
  refreshTime();
  markBrowserCurrent();
  cxItem(it, info);
}

function refreshChips() {
  if (!ui.app) return;
  var pos = '';
  var n = queueItems().length, idx = curIndex();
  if (n && idx >= 0) pos = 'TRACK ' + (idx + 1) + '/' + n;
  tempoChip(nowItem());
  ui.chipPos.textContent = pos;
  if (SG.open) sgSyncKeys();
  cxTrk();
}

// The song's tempo, where Winamp showed the bitrate (see "Tempo"): "128 BPM",
// or "— BPM" while it is being worked out or when it cannot be.
function tempoChip(it) {
  var c = ui.chipBpm, text = '', tip = '', busy = false;
  if (it) {
    tempoNow();
    var cid = itemCatalogId(it), bpm = cid && cid in TEMPO.map ? TEMPO.map[cid] : -1;
    if (bpm > 0) {
      text = bpm + ' BPM';
      tip = 'Tempo: ' + bpm + ' beats a minute (worked out from the song\'s preview)';
    } else {
      text = '— BPM';
      busy = TEMPO.state === 'busy';
      tip = busy ? 'Working out the tempo from the song\'s preview...'
        : bpm === 0 ? 'Tempo unknown: no steady beat in the song\'s preview'
        : !cid ? 'Tempo unknown: this song is not in Apple Music\'s catalogue (an upload?), so there is no preview to work it out from'
        : 'Tempo unknown: the song\'s preview could not be read';
    }
  }
  if (c.textContent !== text) c.textContent = text;
  if (c.title !== tip) c.title = tip;
  if (busy) c.setAttribute('data-busy', '1'); else c.removeAttribute('data-busy');
}

function refreshVolume() {
  if (!ui.app || !S.music) return;
  try {
    var pos = posFromVol(S.music.volume || 0);
    setSlider(ui.vol, pos);
    ui.vol.title = 'Volume ' + Math.round(pos * 100) + '%  (scroll over it for fine steps)';
    setAttr(ui.mute, 'aria-pressed', S.music.volume > 0 ? 'false' : 'true');
    ui.mute.title = S.music.volume > 0 ? 'Mute (M)' : 'Muted: press to hear it again (M)';
  } catch (e) {}
}

function refreshModes() {
  if (!ui.app) return;
  var m = S.music, mk = MK(), shuffle = false, repeat = 'none';
  try {
    if (m && mk) {
      // (held: switched off for a moment while a picked song starts, see startNow)
      shuffle = S.shuffleHeld || (!!mk.PlayerShuffleMode && m.shuffleMode !== mk.PlayerShuffleMode.off);
      if (mk.PlayerRepeatMode) repeat = mk.PlayerRepeatMode[m.repeatMode] || 'none';
    }
  } catch (e) {}
  ui.shuffle.setAttribute('data-on', shuffle ? '1' : '0');
  ui.shuffle.setAttribute('aria-pressed', shuffle ? 'true' : 'false');
  ui.repeat.setAttribute('data-on', repeat === 'none' ? '0' : '1');
  ui.repeat.setAttribute('aria-pressed', repeat === 'none' ? 'false' : 'true');
  ui.repeat.setAttribute('data-one', repeat === 'one' ? '1' : '0');
  ui.repeatLabel.textContent = repeat === 'one' ? 'REPEAT 1' : repeat === 'all' ? 'REPEAT ALL' : 'REPEAT';
}

function refreshAll() {
  refreshState();
  renderQueue();
  refreshItem();
  refreshVolume();
  refreshModes();
}

// The song line scrolls only when it does not fit.
function setMarquee(text, force) {
  if (!ui.marqueeIn) return;
  if (!force && S.marquee === text) return;
  S.marquee = text;
  var inner = ui.marqueeIn, first = h('span', { text: text });
  inner.classList.remove('scroll');
  inner.replaceChildren(first);
  if (!deckShown()) return;
  nextFrame(function () {
    if (S.marquee !== text || first.offsetWidth <= ui.marquee.clientWidth - 4) return;
    var gap = '   ***   ';
    inner.appendChild(h('span', { text: gap }));
    inner.appendChild(h('span', { text: text }));
    inner.appendChild(h('span', { text: gap }));
    inner.style.setProperty('--mp-dur', Math.max(9, (text.length + gap.length) * 0.24).toFixed(1) + 's');
    inner.classList.add('scroll');
  });
}

// ------------------------------------------------------------------ queue ----
// The queue on screen: what its rows were made from (sig: everything they
// show, in one string), the rows by place in the queue, and the one marked as
// playing. The player says "the queue changed" often, and going between the
// full and the compact player asks for the queue again too, while a long
// queue is thousands of rows: they are only made again when what they show
// is not the same.
// sel: the row chosen in it, on: it was the last thing clicked (its keys then
// belong to the queue), undo: what came next before the last change made here.
var QV = { sig: null, rows: [], cur: null, sel: null, on: false, undo: null, mine: -1e9, cutAt: -1e9 };
function renderQueue() {
  if (!ui.app) return;
  var items = queueItems(), list = ui.list;
  if (!items.length) {
    if (QV.sig !== '') {
      QV.sig = '';
      QV.rows = [];
      QV.cur = null;
      list.replaceChildren(ui.plKanji, h('div', { class: 'mpc-empty' },
        h('div', { text: 'The queue is empty. Play a song, album or playlist from your library and it shows up here.' })));
    }
    ui.count.textContent = '';
    ui.total.textContent = '0曲';
    ui.total.removeAttribute('title');
    refreshChips();
    queueKeys();
    return;
  }
  var total = 0, max = Math.min(items.length, 3000), infos = [], ids = [], recs = [], sig = [items.length], i, info;
  for (i = 0; i < max; i++) {
    info = infos[i] = itemInfo(items[i]);
    ids[i] = rcItemId(items[i]);
    recs[i] = isRecItem(items[i], info);
    total += info.dur;
    sig.push(ids[i], recs[i] ? 1 : 0, info.artist, info.title, info.dur);
  }
  sig = sig.join('\u001f');
  var made = sig !== QV.sig, keep = 0;
  if (made) {
    var frag = document.createDocumentFragment(), rows = [];
    keep = list.scrollTop;
    for (i = 0; i < max; i++) {
      info = infos[i];
      // a bar where songs from GET RECOMMENDATIONS start (not when the whole queue is theirs)
      if (recs[i] && i > 0 && !recs[i - 1]) frag.appendChild(h('div', { class: 'mpc-sep', 'aria-hidden': 'true' },
        h('span', { class: 'mpc-sep-t', text: 'RECOMMENDED' }), jp('おすすめ'), h('span', { class: 'mpc-sep-line' })));
      frag.appendChild(rows[i] = h('div', { class: 'mpc-row', 'data-i': String(i), 'data-id': ids[i], role: 'option' },
        h('span', { class: 'n', text: (i + 1) + '.' }),
        h('span', { class: 't', text: (info.artist ? info.artist + ' - ' : '') + info.title }),
        h('span', { class: 'd', text: info.dur ? fmt(info.dur) : '' })));
    }
    list.replaceChildren(ui.plKanji, frag);
    QV.sig = sig;
    QV.rows = rows;
    QV.cur = null;
  }
  // (a long list is handed over in pieces: how many songs are still to follow, see queueMore)
  var later = S.more ? S.more.ids.length : 0;
  var count = items.length + (items.length === 1 ? ' TRACK' : ' TRACKS'), sum = items.length + (later ? ' + ' + later : '') + '曲 / ' + fmt(total);     // 曲 = songs
  if (ui.count.textContent !== count) ui.count.textContent = count;
  if (ui.total.textContent !== sum) {
    ui.total.textContent = sum;
    if (later) ui.total.title = items.length + ' songs are in the queue, ' + later + ' more follow by themselves';
    else ui.total.removeAttribute('title');
  }
  if (made) queueReselect();
  queueKeys();
  refreshChips();
  // a new queue, or a new song playing: show it; songs added or moved: stay
  // where the listener was looking
  var key = curKey();
  if (key !== S.queueKey) { S.queueKey = key; markCurrent(true); }
  else { if (made) list.scrollTop = keep; markCurrent(false); }
}

// ---- changing what comes next ----
// The songs after the one playing can be taken out of the queue (the x on
// the row, or Delete), dragged to another place (or Alt with an arrow key),
// and cleared all at once; UNDO, on the CLEAR key for a while, brings back
// what there was. The song playing and the ones before it stay as they are:
// Apple's player knows its place in the queue by number, and does not notice
// when something before it goes.
function queueCan() { var q = S.music && S.music.queue; return !!q && typeof q.spliceQueueItems === 'function' && typeof q.queueItem === 'function'; }
function rowOpen(row) { return !!row && queueCan() && +row.getAttribute('data-i') > queuePos(); }
// where that row's song is by now (-1: not among the songs to come)
function queueAt(i, id) {
  var items = queueItems(), at = -1, k;
  if (items[i] && rcItemId(items[i]) === id) at = i;
  else for (k = 0; k < items.length; k++) if (rcItemId(items[k]) === id && (at < 0 || Math.abs(k - i) < Math.abs(at - i))) at = k;
  return at > queuePos() ? at : -1;
}
function queueSlice(from, to) {        // Apple's own entries for those places
  var q = S.music.queue, out = [], k;
  for (k = from; k < to; k++) out.push(q.queueItem(k));
  return out;
}
// Is there something to undo, and is this still the queue it was done to?
// (Another one may have been started since, on Apple's own page say.)
function undoGood() {
  var u = QV.undo, k, n = u && queueCan() ? queueItems().length : 0;
  for (k = 0; k < n; k++) if (u.all.has(S.music.queue.queueItem(k))) return true;
  return false;
}
// fn does it; what came next is kept, for UNDO
function queueChange(fn) {
  var pos = queuePos(), all = queueSlice(0, queueItems().length), more = S.more, given = more ? more.given : 0, prev = undoGood() ? QV.undo : null;
  QV.mine = performance.now();
  try { fn(S.music.queue, pos); } catch (e) { dlog('queue: could not be changed: ' + errText(e)); notice('THE QUEUE COULD NOT BE CHANGED'); return; }
  QV.undo = { all: new Set(all), was: all.slice(pos + 1), more: more, given: given, prev: prev };      // (one step back for each change)
  clearTimeout(QV.undoT);
  QV.undoT = setTimeout(function () { QV.undo = null; queueKeys(); }, 20000);
  renderQueue();
}
function queueRemove(i, id) {
  var at = queueAt(i, id);
  if (at < 0 || !queueCan()) return;
  queueChange(function (q) {
    q.spliceQueueItems(at, 1);
    if (S.more) S.more.given--;                          // (queueMore tells its own queue by its length)
  });
}
// to: the place it goes in front of
function queueMove(i, id, to) {
  var at = queueAt(i, id);
  to = Math.max(queuePos() + 1, Math.min(queueItems().length, to));
  if (at < 0 || !queueCan() || to === at || to === at + 1) return;
  queueChange(function (q) {
    var it = q.spliceQueueItems(at, 1);
    q.spliceQueueItems(to > at ? to - 1 : to, 0, it);
  });
}
function queueClear() {
  if (!queueCan() || queueItems().length - 1 <= queuePos()) return;
  queueChange(function (q, pos) {
    q.spliceQueueItems(pos + 1, queueItems().length - pos - 1);
    S.more = null;
  });
}
// UNDO: what came next comes next again - without what has been played
// meanwhile, and with what was added meanwhile behind it.
function queueUndo() {
  var u = undoGood() ? QV.undo : null, pos, now, seen, had;
  QV.undo = u && u.prev;
  if (u) {
    pos = queuePos();
    now = queueSlice(pos + 1, queueItems().length);
    seen = new Set(queueSlice(0, pos + 1));
    had = new Set(u.was);
    QV.mine = performance.now();
    try {
      S.music.queue.spliceQueueItems(pos + 1, now.length, u.was.filter(function (x) { return !seen.has(x); }).concat(now.filter(function (x) { return !had.has(x); })));
      if (u.more && (!S.more || S.more === u.more)) { S.more = u.more; S.more.given = u.given; }
    } catch (e) { dlog('queue: undo: ' + errText(e)); }
  }
  renderQueue();
}
// the CLEAR key, and UNDO in its place
function queueKeys() {
  var k = ui.qClear, undo = undoGood(), say = undo ? 'UNDO' : 'CLEAR';
  if (!k) return;
  k.hidden = !undo && !(queueCan() && queueItems().length - 1 > queuePos());
  if (k.textContent === say) return;
  k.textContent = say;
  k.title = undo ? 'Bring back what came next' : 'Take out everything after the song that is playing (it can be undone)';
}
function queueSelect(row) {
  var old = ui.list.querySelector('.mpc-row[data-sel="1"]');
  if (old && old !== row) old.removeAttribute('data-sel');
  QV.sel = row ? { i: +row.getAttribute('data-i'), id: row.getAttribute('data-id') || '' } : null;
  if (row) row.setAttribute('data-sel', '1');
}
// the rows were made again: the song that was chosen still is (or the one that took its place)
function queueReselect() {
  var s = QV.sel, best = null;
  if (!s) return;
  QV.rows.forEach(function (row, k) {
    if (row.getAttribute('data-id') === s.id && (!best || Math.abs(k - s.i) < Math.abs(+best.getAttribute('data-i') - s.i))) best = row;
  });
  queueSelect(best || (QV.on && QV.rows[Math.min(s.i, QV.rows.length - 1)]) || null);
}
// the x: one key, on the row under the pointer
function onQueueOver(e) {
  var row = e.target.closest && e.target.closest('.mpc-row');
  if (e.pointerType === 'touch' || (QDRAG && QDRAG.on)) return;
  if (!row || !rowOpen(row)) { ui.qx.remove(); return; }
  if (ui.qx.parentNode !== row) row.appendChild(ui.qx);
}
function queueKey(e) {
  var row = QV.on && deckShown() && panelOn('pl') ? ui.list.querySelector('.mpc-row[data-sel="1"]') : null, k = e.key, up = k === 'ArrowUp', i, id, next;
  if (!row || e.ctrlKey || e.metaKey || e.shiftKey) return false;
  i = +row.getAttribute('data-i');
  id = row.getAttribute('data-id') || '';
  if (!e.altKey && (k === 'Delete' || k === 'Backspace')) { queueRemove(i, id); return true; }
  if (up || k === 'ArrowDown') {
    if (e.altKey) { if (rowOpen(row)) queueMove(i, id, up ? i - 1 : i + 2); }
    else {
      if (S.mode !== 'full') return false;               // (compact: the volume)
      next = QV.rows[i + (up ? -1 : 1)];
      if (next) queueSelect(next);
    }
    row = ui.list.querySelector('.mpc-row[data-sel="1"]');
    if (row) row.scrollIntoView({ block: 'nearest' });
    return true;
  }
  if (k === 'Enter' && !e.altKey) { if (i !== curIndex()) jumpTo(i, id); return true; }
  return false;
}
// ---- dragging a song to another place in the queue ----
var QDRAG = null;
function onQueueDown(e) {
  var row = e.target.closest && e.target.closest('.mpc-row');
  if (e.button !== 0 || e.pointerType === 'touch' || !row || e.target.closest('.mpc-x') || !rowOpen(row)) return;
  QDRAG = { i: +row.getAttribute('data-i'), id: row.getAttribute('data-id') || '', x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, slot: -1 };
}
function onQueueMove(e) {
  var d = QDRAG;
  if (!d || e.pointerId !== d.pid) return;
  d.at = e.clientY;
  if (!d.on) {
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return;
    d.on = true;
    try { ui.list.setPointerCapture(e.pointerId); } catch (x) {}
    ui.qx.remove();
    d.mark = h('div', { class: 'mpa-drop mpc-drop' });
    ui.list.setAttribute('data-dragging', '1');
    queueRoll();
  }
  e.preventDefault();
  queueSlot();
}
// where it would land: the lit line
function queueSlot() {
  var d = QDRAG, list = ui.list, box = list.getBoundingClientRect(), y = Math.max(box.top + 2, Math.min(box.bottom - 3, d.at));
  var el = list.ownerDocument.elementFromPoint(box.left + 24, y), row = el && el.closest('.mpc-row'), n = QV.rows.length, last = QV.rows[n - 1], b;
  if (!last) return;
  if (row) { b = row.getBoundingClientRect(); d.slot = +row.getAttribute('data-i') + (y > b.top + b.height / 2 ? 1 : 0); }
  else if (y > last.getBoundingClientRect().bottom) d.slot = n;
  d.slot = Math.max(queuePos() + 1, Math.min(n, d.slot));
  if (!d.mark.isConnected) list.appendChild(d.mark);     // (also when the rows were made again meanwhile)
  row = QV.rows[d.i];
  if (row && row.getAttribute('data-id') === d.id) row.setAttribute('data-drag', '1');
  d.mark.style.top = (d.slot < n ? QV.rows[d.slot].offsetTop : last.offsetTop + last.offsetHeight) - 1 + 'px';
}
// held at the top or the foot of the list: it rolls on
function queueRoll() {
  var d = QDRAG, box, by;
  if (!d || !d.on) return;
  box = ui.list.getBoundingClientRect();
  by = d.at < box.top + 24 ? -6 : d.at > box.bottom - 24 ? 6 : 0;
  if (by) { ui.list.scrollTop += by; queueSlot(); }
  drawWin().requestAnimationFrame(queueRoll);
}
function onQueueUp(e) {
  var d = QDRAG, row;
  if (!d || (e && e.pointerId !== d.pid)) return;
  QDRAG = null;
  if (!d.on) return;
  try { ui.list.releasePointerCapture(d.pid); } catch (x) {}
  d.mark.remove();
  ui.list.removeAttribute('data-dragging');
  row = ui.list.querySelector('.mpc-row[data-drag]');
  if (row) row.removeAttribute('data-drag');
  if (e && e.type === 'pointerup' && d.slot >= 0) { QV.sel = { i: d.i, id: d.id }; queueMove(d.i, d.id, d.slot); }
}

// Songs queued from the recommendations window, by their ids (catalog and
// library), so the queue can show where they start. A new queue clears them.
function recMark(s) {
  if (!s) return;
  if (!S.recIds) S.recIds = {};
  if (s.id) S.recIds[String(s.id)] = 1;
  if (s.cid) S.recIds[String(s.cid)] = 1;
}
function isRecItem(it, info) {
  var r = S.recIds;
  if (!r) return false;
  info = info || itemInfo(it);
  return !!(r[rcItemId(it)] || (info.id && r[info.id]) || (info.cid && r[info.cid]));
}

// which song is playing, and where in the queue
function curKey() {
  var it = nowItem();
  return it ? String(it.id) + '@' + curIndex() : '';
}

function markCurrent(scroll) {
  if (!ui.list) return;
  var idx = curIndex(), old = QV.cur, row = idx >= 0 ? QV.rows[idx] || null : null;
  if (old && old !== row) old.removeAttribute('data-cur');
  QV.cur = row;
  if (row) {
    if (row !== old) row.setAttribute('data-cur', '1');
    if (scroll && deckShown() && panelOn('pl')) {
      try { row.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
  }
}

function onListClick(e) {
  var row = e.target.closest && e.target.closest('.mpc-row');
  if (!row) return;
  if (e.target.closest('.mpc-x')) {
    if (e.type !== 'click') return;
    var place = +row.getAttribute('data-i');
    QV.cutAt = performance.now();
    queueRemove(place, row.getAttribute('data-id') || '');
    if (rowOpen(QV.rows[place])) QV.rows[place].appendChild(ui.qx);        // (the next one is under the pointer now)
    return;
  }
  if (performance.now() - QV.cutAt < 600) return;        // (a second click on the x that found the row instead: not meant to play it)
  queueSelect(row);
  QV.on = true;
  if (e.type === 'dblclick') jumpTo(parseInt(row.getAttribute('data-i'), 10), row.getAttribute('data-id') || '');
}

// ---------------------------------------------------------------- sliders ----
function setSlider(el, v) {
  v = clamp01(v || 0);
  el._v = v;
  var s = v.toFixed(4);
  if (el.style.getPropertyValue('--v') !== s) el.style.setProperty('--v', s);
  setAttr(el, 'aria-valuenow', String(Math.round(v * 100)));
}
// an attribute, written only when it is not that already
function setAttr(el, name, value) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function makeSlider(label, onInput, onCommit) {
  var el = h('div', {
    class: 'mp-slider', role: 'slider', tabindex: '0', 'aria-label': label,
    'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0'
  }, h('div', { class: 'mp-slider-fill' }), h('div', { class: 'mp-slider-thumb mp-key' }));
  var dragging = false, box = null, thumb = 28;

  // where the slider is and how wide its knob: measured once as a drag starts,
  // not at every move of the pointer (each time would mean measuring the page)
  function measure() {
    box = el.getBoundingClientRect();
    thumb = parseFloat(getComputedStyle(el).getPropertyValue('--thumb')) || 28;
  }
  function ratioAt(e) {
    return clamp01((e.clientX - box.left - thumb / 2) / Math.max(1, box.width - thumb));
  }
  function disabled() { return el.getAttribute('data-disabled') === '1'; }

  el.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || disabled()) return;
    dragging = true;
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    measure();
    var v = ratioAt(e);
    setSlider(el, v);
    onInput(v);
    e.preventDefault();
  });
  el.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var v = ratioAt(e);
    setSlider(el, v);
    onInput(v);
  });
  function end(e) {
    if (!dragging) return;
    dragging = false;
    try { el.releasePointerCapture(e.pointerId); } catch (x) {}
    if (onCommit) onCommit(el._v || 0);
  }
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // the drag can also end without either (alt-tab in the middle of it): without
  // this the seek bar would stay stuck on the dragged position
  el.addEventListener('lostpointercapture', end);
  el.addEventListener('keydown', function (e) {
    var step = (e.key === 'ArrowRight' || e.key === 'ArrowUp') ? 0.05
      : (e.key === 'ArrowLeft' || e.key === 'ArrowDown') ? -0.05 : 0;
    if (!step || disabled()) return;
    e.preventDefault();
    e.stopPropagation();
    var v = clamp01((el._v || 0) + step);
    setSlider(el, v);
    onInput(v);
    if (onCommit) onCommit(v);
  });
  return el;
}

function seekTo(ratio) {
  var m = S.music, d = 0;
  try { d = (m && m.currentPlaybackDuration) || 0; } catch (e) {}
  if (d) call('seekToTime', Math.min(d - 0.5, Math.max(0, ratio * d)));
  // keep showing the dragged position until the player reports the new time
  setTimeout(function () { S.dragSeek = null; refreshTime(); }, 350);
}

function seekBy(seconds) {
  var m = S.music;
  if (!m) return;
  try {
    var d = m.currentPlaybackDuration || 0, t = m.currentPlaybackTime || 0;
    if (d) call('seekToTime', Math.min(d - 0.5, Math.max(0, t + seconds)));
  } catch (e) {}
}

function setVolume(v) {
  if (!S.music) return;
  try { S.music.volume = clamp01(v); } catch (e) {}
}

// The volume slider follows loudness, not signal strength: the player's volume
// is the cube of the slider position. Ears hear on a curve, so a straight
// slider is nearly full loudness from half way up and crams every quiet level
// into its first few millimetres. With the curve, half way is about a quarter
// as loud (-18 dB) and the quiet end gets most of the travel.
function volFromPos(x) { x = clamp01(x); return x * x * x; }
function posFromVol(v) { return Math.pow(clamp01(v), 1 / 3); }
function setVolumePos(x) { setVolume(volFromPos(x)); }
function nudgeVolume(d) {
  var v = 0;
  try { v = (S.music && S.music.volume) || 0; } catch (e) {}
  setVolumePos(posFromVol(v) + d);
}

// -------------------------------------------------------------- level bars ---
// The small spectrum on the clock display. It shows the same sound analysis
// the visualizer uses (see "Sound" below).
var viz = { raf: 0, n: 22, last: 0, fg: '#fff', hot: '#fff', off: '#222' };
viz.cur = new Float32Array(viz.n);
viz.peak = new Float32Array(viz.n);
viz.tgt = new Float32Array(viz.n);

function vizColors() {
  var t = themeNow();
  viz.fg = t.lcdFg;
  viz.hot = mix('#ffffff', t.lcdFg, 0.55);
  viz.off = mix(t.lcdFg, t.lcdBg, 0.13);
}

function kickViz() {
  if (!viz.raf && deckShown() && S.seen && ui.viz) viz.raf = nextFrame(vizFrame);
}

function vizFrame(now) {
  viz.raf = 0;
  var c = ui.viz, dpr = drawWin().devicePixelRatio || 1;
  var w = Math.round(c.clientWidth * dpr), ht = Math.round(c.clientHeight * dpr);
  if (!deckShown() || !S.seen || !w || !ht) { viz.last = 0; return; }
  if (viz.last && now - viz.last < 13) { viz.raf = nextFrame(vizFrame); return; }     // (a 144 Hz screen asks twice as often as the bars can show)
  if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }

  var dt = viz.last ? Math.min(64, now - viz.last) : 16;
  viz.last = now;
  var playing = S.state === 'play', n = viz.n, i;

  if (playing) auWant(now);
  auFrame(now);
  for (i = 0; i < n; i++) {
    // each bar shows the loudest point of its slice of the spectrum
    var a = 6 + Math.floor(i * 240 / n), b = 6 + Math.floor((i + 1) * 240 / n), top = 0, j;
    for (j = a; j < b; j++) if (AU.spec[j] > top) top = AU.spec[j];
    viz.tgt[i] = clamp01(top * 1.04);
  }

  var energy = 0;
  for (i = 0; i < n; i++) {
    var diff = viz.tgt[i] - viz.cur[i];
    viz.cur[i] = clamp01(viz.cur[i] + diff * Math.min(1, (diff > 0 ? 0.7 : 0.3) * dt / 16.7));
    viz.peak[i] = Math.max(viz.cur[i], viz.peak[i] - 0.00055 * dt);
    energy += viz.cur[i] + viz.peak[i];
  }

  var g = c.getContext('2d');
  g.clearRect(0, 0, w, ht);
  var gap = Math.max(1, Math.round(1.5 * dpr));
  var bw = (w - gap * (n - 1)) / n;
  var x, bwi, moving = false;

  if (S.meter === 'scope') {
    // the waveform itself, as on an oscilloscope
    var wl = AU.waveL, wr = AU.waveR, mid = ht / 2, amp = ht * 0.48, v, top2 = 0;
    g.fillStyle = viz.off;
    g.fillRect(0, Math.round(mid), w, Math.max(1, Math.round(dpr)));
    g.beginPath();
    for (i = 0; i < 256; i++) {
      v = (wl[i * 2] + wr[i * 2]) * 0.5;
      if (v > top2) top2 = v; else if (-v > top2) top2 = -v;
      v = mid - Math.max(-1, Math.min(1, v * 3)) * amp;
      if (i) g.lineTo(i * w / 255, v); else g.moveTo(0, v);
    }
    g.strokeStyle = viz.fg;
    g.lineWidth = Math.max(1, 1.4 * dpr);
    g.lineJoin = 'round';
    g.shadowColor = viz.fg;
    g.shadowBlur = 4 * dpr;
    g.stroke();
    g.shadowBlur = 0;
    moving = top2 > 0.004;
  } else if (S.meter === 'classic') {
    // solid bars that run from green through yellow to red, with falling caps
    if (!viz.grad || viz.gradH !== ht) {
      viz.grad = g.createLinearGradient(0, ht, 0, 0);
      viz.grad.addColorStop(0, '#16860a');
      viz.grad.addColorStop(0.3, '#2fce12');
      viz.grad.addColorStop(0.58, '#d8de28');
      viz.grad.addColorStop(0.8, '#d67a04');
      viz.grad.addColorStop(1, '#ef3110');
      viz.gradH = ht;
    }
    var step = Math.max(1, Math.round(2 * dpr)), cap = Math.max(1, Math.round(1.5 * dpr)), bh, py;
    for (i = 0; i < n; i++) {
      x = Math.round(i * (bw + gap)); bwi = Math.max(1, Math.round(bw));
      bh = Math.round(viz.cur[i] * ht / step) * step;          // in steps, like the rows of an old display
      if (bh > 0) { g.fillStyle = viz.grad; g.fillRect(x, ht - bh, bwi, bh); }
      py = Math.round(viz.peak[i] * ht / step) * step;
      if (viz.peak[i] > 0.03) { g.fillStyle = '#c9c9cf'; g.fillRect(x, Math.max(0, ht - py - cap), bwi, cap); }
    }
  } else {
    // rows of lamps in the theme's own ink
    var seg = Math.max(2, Math.round(3 * dpr)), segGap = Math.max(1, Math.round(dpr));
    var rows = Math.max(1, Math.floor((ht + segGap) / (seg + segGap)));
    for (i = 0; i < n; i++) {
      x = Math.round(i * (bw + gap)); bwi = Math.max(1, Math.round(bw));
      var lit = Math.round(viz.cur[i] * rows);
      for (var r = 0; r < rows; r++) {
        g.fillStyle = r < lit ? (r >= rows * 0.72 ? viz.hot : viz.fg) : viz.off;
        g.fillRect(x, ht - (r + 1) * (seg + segGap) + segGap, bwi, seg);
      }
      if (viz.peak[i] > 0.03) {
        var pr = Math.min(rows - 1, Math.round(viz.peak[i] * rows));
        g.fillStyle = viz.hot;
        g.fillRect(x, ht - (pr + 1) * (seg + segGap) + segGap, bwi, Math.max(1, Math.round(seg / 2)));
      }
    }
  }
  if (playing || energy > 0.02 || moving) viz.raf = nextFrame(vizFrame);
  else viz.last = 0;
}

// Click the small display to change what it shows.
var METERS = [['led', 'LAMPS'], ['classic', 'CLASSIC BARS'], ['scope', 'SCOPE']];
function meterNext() {
  var at = 0, i;
  for (i = 0; i < METERS.length; i++) if (METERS[i][0] === S.meter) at = i;
  at = (at + 1) % METERS.length;
  S.meter = METERS[at][0];
  store.set('meter', S.meter);
  meterTitle();
  kickViz();
}
function meterTitle() {
  var name = 'LAMPS', i;
  for (i = 0; i < METERS.length; i++) if (METERS[i][0] === S.meter) name = METERS[i][1];
  if (ui.viz) ui.viz.title = 'Showing: ' + name + '. Click to change (lamps, classic bars, scope)';
}

// ============================================================================
// Sound
// What the app is playing, as numbers the displays can draw.
//
// The app (MusicPlayer.exe) listens to its own sound output and, for as long
// as the page keeps asking ("tap|1"), sends the newest stretch about 60 times
// a second:
//     pcm|<base64>   8 bytes: frames captured so far, then 1024 stereo frames
//                    of 16-bit samples (left, right, left, right ...)
// From that this section keeps the spectrum (256 points spread evenly over
// pitch), its peaks, a steady stretch of the waveform, how strong bass / mid /
// treble are, and a pulse on every beat.
//
// When no sound arrives while a song is playing (an older MusicPlayer.exe,
// Windows before 10 version 2004, volume at zero) a built-in tune stands in so
// the displays keep moving. AU.mode says which it is: live | demo | idle.
// ============================================================================
var AU = {
  rate: 44100,
  N: 2048,                       // samples per analysis
  ringL: new Float32Array(8192), ringR: new Float32Array(8192), pos: 0,
  total: -1,                     // frame counter of the last message
  lastMsg: -1e9, lastLoud: -1e9, lastWant: -1e9, playAt: 0, wasPlaying: false,
  tapState: '',                  // what the app says about its listening: on / failed|<code>
  mode: 'idle',
  force: '',                     // for tests: 'demo' plays the built-in tune regardless
  stamp: -1, lastFrame: 0,
  pre: 1, minVol: 0.01,          // undoing the volume slider (see auFrame)
  // the fixed scale: spectrum decibels shown, tilt towards the top end, and
  // the size of the waveform. Tuned on eight real songs: loud modern pop sits
  // around the middle of the bars and reaches the red top only on its peaks
  // (2-6 % of the time); quiet piano stays low.
  dbRange: 60, dbOff: 46, dbTilt: 24, waveK: 0.45,
  spec: new Float32Array(256), peak: new Float32Array(256), hold: new Float32Array(256),
  waveL: new Float32Array(512), waveR: new Float32Array(512),
  bass: 0, mid: 0, treb: 0, level: 0, beat: 0, hit: false, flow: 0, avgE: 0, lastBeat: 0,
  demoN: 0, demoRnd: 0,
  tex: new Uint8Array(512 * 4)   // what the effects read: spectrum, left wave, right wave, peaks
};
(function () {
  var N = AU.N, bits = Math.round(Math.log(N) / Math.LN2), i, b, r, x;
  AU.re = new Float32Array(N);
  AU.im = new Float32Array(N);
  AU.mag = new Float32Array(N / 2 + 1);
  AU.win = new Float32Array(N);
  AU.cos = new Float32Array(N / 2);
  AU.sin = new Float32Array(N / 2);
  AU.rev = new Uint16Array(N);
  for (i = 0; i < N; i++) {
    AU.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    for (r = 0, x = i, b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
    AU.rev[i] = r;
  }
  for (i = 0; i < N / 2; i++) { AU.cos[i] = Math.cos(2 * Math.PI * i / N); AU.sin[i] = Math.sin(2 * Math.PI * i / N); }
  // where each of the 256 spectrum points sits in the analysis: 35 Hz ... 16 kHz
  AU.binAt = new Float32Array(257);
  for (i = 0; i <= 256; i++) AU.binAt[i] = 35 * Math.pow(16000 / 35, i / 256) / (AU.rate / N);
})();

// Ask the app for sound. Called from whatever is drawing; the app stops
// listening by itself a few seconds after the asking stops.
function auWant(now) {
  if (now - AU.lastWant < 400) return;
  AU.lastWant = now;
  send('tap|1');
}

function onHostMessage(e) {
  var d = e && e.data;
  if (typeof d !== 'string') return;
  if (d.lastIndexOf('pcm|', 0) === 0) auPcm(d);
  else if (d.lastIndexOf('seen|', 0) === 0) setSeen(d.charAt(5) !== '0');
  else if (d.lastIndexOf('tapstate|', 0) === 0) {
    AU.tapState = d.slice(9, 60);
    if (AU.tapState.lastIndexOf('failed', 0) === 0) dlog('sound capture ' + AU.tapState);
    vzStatus();
    eqSync();
  }
  else if (d.lastIndexOf('caps|', 0) === 0) npCaps(d.slice(5, 80));
  else if (d.lastIndexOf('discord|', 0) === 0) { NP.dc = d.slice(8, 20); syncPanel(); }
  else if (d.lastIndexOf('net|', 0) === 0) netDone(d);
  else if (d.lastIndexOf('ctl|', 0) === 0) onControl(d);
}

// Commands from another program on this computer - Focus, the focus clock -
// passed on by the app (Windows) or the helper (Mac), each with a number the
// answer goes back with:
//   ctl|<n>|play|<playlist name>   play that playlist of the library
//   ctl|<n>|pause                  ctl|<n>|resume (or play)   ctl|<n>|toggle
//   ctl|<n>|stop   ctl|<n>|prev   ctl|<n>|next
//   ctl|<n>|seek|<seconds>         ctl|<n>|volume|<slider position 0-1>
//   ctl|<n>|playlists              the names of the library's playlists
//   ctl|<n>|now                    what is playing, for Focus's own little deck
// answered  ctlr|<n>|ok   ctlr|<n>|err|<why>   ctlr|<n>|playlists|<name>\x1f<name>...
//           ctlr|<n>|now|<play/pause/stop/load>\x1f<position ms>\x1f<length ms>\x1f<volume
//                 slider position 0-1>\x1f<title>\x1f<artist>\x1f<cover address, 160 px>
function onControl(d) {
  var p = d.split('|'), id = p[1] || '', cmd = p[2] || '', arg = p.slice(3).join('|');
  if (!/^\d{1,9}$/.test(id)) return;
  function answer(t) { send('ctlr|' + id + '|' + t); }
  function withPlaylists(then) {
    if (DB.playlists) { then(DB.playlists); return; }
    if (!authorized()) { answer('err|Music Player is not signed in to Apple Music'); return; }
    loadPlaylists().then(then, function () { answer('err|Music Player could not load the playlists'); });
  }
  var playing = false;
  try { playing = !!S.music.isPlaying; } catch (e) {}
  if (cmd === 'pause') {
    if (playing) ACT.pause();
    answer('ok');
  } else if (cmd === 'resume' || (cmd === 'play' && !arg.trim())) {      // ("play" with a name is a playlist: below)
    if (!playing) ACT.play();
    answer('ok');
  } else if (cmd === 'toggle') {
    togglePlay();
    answer('ok');
  } else if (cmd === 'stop') { ACT.stop(); answer('ok'); }
  else if (cmd === 'prev') { ACT.prev(); answer('ok'); }
  else if (cmd === 'next') { ACT.next(); answer('ok'); }
  else if (cmd === 'seek') {
    var at = parseFloat(arg);
    if (at >= 0) call('seekToTime', at);
    answer('ok');
  } else if (cmd === 'volume') {
    var x = parseFloat(arg);
    if (x >= 0 && x <= 1) setVolumePos(x);
    answer('ok');
  } else if (cmd === 'now') {
    var it = nowItem(), info = itemInfo(it), pos = 0, vol = 0, US1 = '\x1f';
    var st = !it ? 'stop' : starting() ? 'load' : S.stable === 'playing' ? 'play' : S.stable === 'paused' ? 'pause' : 'stop';
    try { pos = Math.round((S.music.currentPlaybackTime || 0) * 1000); } catch (e) {}
    try { vol = posFromVol(S.music.volume || 0); } catch (e) {}
    var clean = function (t) { return String(t || '').replace(/[\x00-\x1f]+/g, ' ').slice(0, 300); };
    var art = it && /^https:\/\//.test(info.art) ? info.art.replace('{w}', 160).replace('{h}', 160).replace('{f}', 'jpg').replace('{c}', 'bb') : '';
    answer('now|' + [st, pos, Math.round(info.dur * 1000), vol.toFixed(3), clean(it ? info.title : ''), clean(info.artist), clean(art)].join(US1));
  } else if (cmd === 'playlists') {
    withPlaylists(function (list) {
      answer('playlists|' + list.map(function (x) { return String(x.n).replace(/[\x00-\x1f|]+/g, ' '); }).join('\x1f'));
    });
  } else if (cmd === 'play') {
    var want = arg.trim().toLowerCase();
    withPlaylists(function (list) {
      var pl = null;
      list.forEach(function (x) { if (!pl && String(x.n).trim().toLowerCase() === want) pl = x; });
      if (!pl) { answer('err|No playlist called "' + arg.trim() + '" in Music Player'); return; }
      if (!S.music) { answer('err|Music Player is still starting'); return; }
      dlog('focus clock: playing ' + pl.n);
      startQueue({ playlist: pl.id }, undefined);
      answer('ok');
    });
  } else answer('err|unknown command');
}

// The window went out of sight (minimised, covered by a game) or came back.
// Out of sight, nothing moves: the visualizer, the level bars, the lyrics and
// the CSS animations stop, and with them the sound capture. The music plays on.
function setSeen(on) {
  if (S.seen === on) return;
  S.seen = on;
  document.documentElement.setAttribute('data-mp-seen', on ? '1' : '0');
  bgvSync();
  if (!on) return;
  VZ.last = 0;
  AU.playAt = performance.now();      // the sound capture needs a moment to start again: no stand-in tune meanwhile
  kickViz();
  vzKick();
  lyKick();
  if (deckShown()) setMarquee(S.marquee, true);
}

function auPcm(d) {
  var bin;
  try { bin = atob(d.slice(4)); } catch (e) { return; }
  var n = (bin.length - 8) >> 2, i;
  if (n <= 0 || n > 4096) return;
  var total = 0;
  for (i = 5; i >= 0; i--) total = total * 256 + bin.charCodeAt(i);
  var fresh = (AU.total < 0 || total < AU.total || total - AU.total > n) ? n : total - AU.total;
  var now = performance.now();
  AU.total = total;
  AU.lastMsg = now;

  var L = AU.ringL, R = AU.ringR, mask = L.length - 1, pos = AU.pos, o = 8 + (n - fresh) * 4, l, r, peak = 0;
  // the built-in tune is playing: only real sound may take the stage back
  var keep = AU.mode !== 'demo';
  if (!keep) {
    for (i = 8; i < bin.length; i += 30) { l = bin.charCodeAt(i) | (bin.charCodeAt(i + 1) << 8); if (l > 32767) l = 65536 - l; if (l > peak) peak = l; }   // (30 bytes: alternates left and right)
    keep = peak > 4;
    peak = 0;
  }
  if (!keep) return;
  for (i = 0; i < fresh; i++, o += 4) {
    l = bin.charCodeAt(o) | (bin.charCodeAt(o + 1) << 8); if (l > 32767) l -= 65536;
    r = bin.charCodeAt(o + 2) | (bin.charCodeAt(o + 3) << 8); if (r > 32767) r -= 65536;
    if (l > peak) peak = l; else if (-l > peak) peak = -l;
    if (r > peak) peak = r; else if (-r > peak) peak = -r;
    L[pos] = l / 32768;
    R[pos] = r / 32768;
    pos = (pos + 1) & mask;
  }
  AU.pos = pos;
  if (peak > 4) AU.lastLoud = now;
}

// The stand-in tune: kick, bass, a chord, a hopping note, snare and hi-hat, so
// that spectrum, waveform and beat all have something believable to show.
function auDemo(n) {
  var L = AU.ringL, R = AU.ringR, mask = L.length - 1, pos = AU.pos, k = AU.demoN, rate = AU.rate, i;
  var spb = 60 / 122, TAU = 6.283185307, roots = [55, 55, 65.41, 49], hops = [8, 10, 12, 16, 12, 10];
  for (i = 0; i < n; i++, k++) {
    var t = k / rate, beat = t / spb, bi = Math.floor(beat), bt = (beat - bi) * spb;
    var f = roots[Math.floor(bi / 4) % 4];
    var kick = Math.sin(TAU * (44 * bt + 3.4 * (1 - Math.exp(-bt * 30)))) * Math.exp(-bt * 7.5);
    var late = bt - spb * 0.5, bass = late > 0 ? Math.sin(TAU * f * t) * Math.exp(-late * 7) * 0.45 : 0;
    var pad = (Math.sin(TAU * f * 4 * t) + Math.sin(TAU * f * 5 * t) + Math.sin(TAU * f * 6 * t)) * 0.07 * (0.6 + 0.4 * Math.sin(t * 0.9));
    var six = beat * 4, si = Math.floor(six), st = (six - si) * spb / 4;
    var hop = Math.sin(TAU * f * hops[si % 6] * t) * Math.exp(-st * 16) * 0.16;
    var rnd = Math.random() * 2 - 1, eight = beat * 2, ei = Math.floor(eight), et = (eight - ei) * spb / 2;
    var hat = (rnd - AU.demoRnd) * Math.exp(-et * 55) * (ei % 2 ? 0.16 : 0.07);
    AU.demoRnd = rnd;
    var snare = (bi % 2) ? (rnd * 0.22 + Math.sin(TAU * 185 * bt) * 0.12) * Math.exp(-bt * 16) : 0;
    var pan = 0.5 + 0.45 * Math.sin(t * 1.3);
    // (as loud as a finished record, so that it sits on the fixed scale like real music)
    L[pos] = (kick * 0.8 + bass + pad + hop * pan + hat + snare) * 1.2;
    R[pos] = (kick * 0.8 + bass + pad * 0.9 + hop * (1 - pan) + hat * 0.8 + snare) * 1.2;
    pos = (pos + 1) & mask;
  }
  AU.pos = pos;
  AU.demoN = k;
}

// In-place FFT of AU.re / AU.im (already in bit-reversed order).
function auFft() {
  var N = AU.N, re = AU.re, im = AU.im, cosT = AU.cos, sinT = AU.sin, len, step, i, j, k, a, b, wr, wi, tr, ti;
  for (len = 1; len < N; len <<= 1) {
    step = N / (len << 1);
    for (i = 0; i < N; i += len << 1) {
      for (j = 0, k = 0; j < len; j++, k += step) {
        wr = cosT[k]; wi = -sinT[k];
        a = i + j; b = a + len;
        tr = re[b] * wr - im[b] * wi;
        ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

// Work out everything for this frame. Safe to call from several drawing loops:
// it runs once per frame time.
function auFrame(now) {
  if (AU.stamp === now) return;
  var dt = AU.stamp < 0 ? 0.016 : Math.min(0.1, Math.max(0.001, (now - AU.lastFrame) / 1000));
  AU.stamp = now;
  AU.lastFrame = now;

  var playing = S.state === 'play';
  if (playing && !AU.wasPlaying) AU.playAt = now;
  AU.wasPlaying = playing;
  var fed = now - AU.lastMsg < 700, loud = now - AU.lastLoud < 500, mode;
  if (AU.force) mode = AU.force;
  else if (fed && loud) mode = 'live';
  else if (playing) {
    // a song is playing but nothing is heard: wait a moment (the app needs a
    // beat to start listening, songs open with silence) before the tune steps in
    if (fed) mode = now - Math.max(AU.lastLoud, AU.playAt) < 3000 ? 'live' : 'demo';
    else mode = now - Math.max(AU.lastMsg, AU.playAt) < 3000 ? 'idle' : 'demo';
  }
  else mode = fed ? 'live' : 'idle';
  if (mode !== AU.mode) { AU.mode = mode; vzStatus(); }

  var N = AU.N, L = AU.ringL, R = AU.ringR, mask = L.length - 1, i, j, k, v;
  var fresh = Math.min(4096, Math.round(dt * AU.rate));
  if (mode === 'demo') auDemo(fresh);
  else if (mode === 'idle') {
    for (i = 0; i < fresh; i++) { L[AU.pos] = R[AU.pos] = 0; AU.pos = (AU.pos + 1) & mask; }
  }

  // The sound arrives with the volume slider already applied. Undo that, so
  // the displays show how loud the music itself is, on a fixed scale: loud
  // passages fill the bars, quiet ones do not, and turning the volume down
  // does not shrink them (as on Winamp, or a hi-fi's own displays). Very low
  // volume settings (under about 1 %) are not made up for: there is too little
  // left of the sound to show.
  var start = (AU.pos - N) & mask, vol = 1;
  if (mode === 'live') { try { vol = S.music ? +S.music.volume : 1; } catch (e) {} }
  var wantPre = 1 / Math.max(AU.minVol, isFinite(vol) ? vol : 1);
  AU.pre += (wantPre - AU.pre) * Math.min(1, dt * 5);     // (the sound lags the slider a little)
  var g = AU.pre;

  // spectrum
  var re = AU.re, im = AU.im, mag = AU.mag, rev = AU.rev, win = AU.win, norm = 4 / N;
  for (i = 0; i < N; i++) { j = (start + i) & mask; re[rev[i]] = (L[j] + R[j]) * 0.5 * g * win[i]; }
  im.fill(0);
  auFft();
  for (i = 0, k = N >> 1; i < k; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]) * norm;
  mag[k] = 0;

  var spec = AU.spec, peak = AU.peak, hold = AU.hold, bin = AU.binAt, sum = 0, m, b0, b1;
  var up = Math.min(1, dt * 38), down = Math.min(1, dt * 9);
  for (i = 0; i < 256; i++) {
    b0 = bin[i]; b1 = bin[i + 1];
    if (b1 - b0 < 1) { k = b0 | 0; m = mag[k] + (mag[k + 1] - mag[k]) * (b0 - k); }
    else { m = 0; for (k = b0 | 0; k < b1; k++) if (mag[k] > m) m = mag[k]; }
    // decibels (0 = a full-scale tone), tilted up towards the top end (music
    // naturally has less there), on a fixed window of AU.dbRange decibels
    v = 8.6859 * Math.log(m + 1e-7);
    if (AU.rawOut) AU.rawOut[i] = v;                       // (tests: the levels before the scale)
    v = (v + AU.dbTilt * i / 256 + AU.dbOff) / AU.dbRange;
    v = v < 0 ? 0 : v > 1 ? 1 : v;
    spec[i] += (v - spec[i]) * (v > spec[i] ? up : down);
    if (spec[i] >= peak[i]) { peak[i] = spec[i]; hold[i] = 0.35; }
    else if (hold[i] > 0) hold[i] -= dt;
    else peak[i] = Math.max(spec[i], peak[i] - dt * 0.55);
    sum += spec[i];
  }

  var bs = 0, md = 0, tb = 0;
  for (i = 4; i < 70; i++) bs += spec[i];
  for (i = 70; i < 170; i++) md += spec[i];
  for (i = 170; i < 244; i++) tb += spec[i];
  var ease = Math.min(1, dt * 14);
  AU.bass += (bs / 66 - AU.bass) * ease;
  AU.mid += (md / 100 - AU.mid) * ease;
  AU.treb += (tb / 74 - AU.treb) * ease;
  AU.level += (sum / 256 - AU.level) * Math.min(1, dt * 6);

  // a beat: the low end suddenly well above its recent average
  var e = 0;
  for (i = 2; i < 9; i++) e += mag[i] * mag[i];
  AU.hit = false;
  if (e > AU.avgE * 1.5 + 0.0004 && now - AU.lastBeat > 190) { AU.hit = true; AU.lastBeat = now; AU.beat = 1; }
  AU.avgE += (e - AU.avgE) * Math.min(1, dt * 2.2);
  AU.beat *= Math.exp(-dt / 0.17);
  AU.flow += dt * (0.3 + 1.5 * AU.bass + 1.4 * AU.beat);

  // a steady stretch of the waveform: start where it crosses zero going up
  var from = (AU.pos - 1536) & mask, off = 0, p0, p1;
  for (i = 0; i < 500; i++) {
    j = (from + i) & mask; k = (from + i + 1) & mask;
    p0 = L[j] + R[j]; p1 = L[k] + R[k];
    if (p0 < 0 && p1 >= 0) { off = i; break; }
  }
  var wl = AU.waveL, wr = AU.waveR, wg = g * AU.waveK;
  for (i = 0; i < 512; i++) {
    j = (from + off + i * 2) & mask;
    v = L[j] * wg; wl[i] = v < -1 ? -1 : v > 1 ? 1 : v;
    v = R[j] * wg; wr[i] = v < -1 ? -1 : v > 1 ? 1 : v;
  }

  var t = AU.tex, s;
  for (i = 0; i < 512; i++) {
    s = i * 0.5; k = s | 0; j = k < 255 ? k + 1 : 255;
    t[i] = (spec[k] + (spec[j] - spec[k]) * (s - k)) * 255;
    t[512 + i] = 127.5 + wl[i] * 127.5;
    t[1024 + i] = 127.5 + wr[i] * 127.5;
    t[1536 + i] = (peak[k] + (peak[j] - peak[k]) * (s - k)) * 255;
  }
}

// ============================================================================
// Tempo
// The BPM on the song display. Apple's catalogue does not say how fast a song
// is, so the skin works it out itself, from the song's 30-second preview: the
// clip Apple's pages play to people without a subscription. Previews are plain
// AAC files that any page may read (audio-ssl.itunes.apple.com allows it),
// unlike the copy-protected songs themselves.
//
// The clip is decoded at 22 kHz and turned into an onset curve: for every
// 12 ms, how much the sound has just risen, summed over 36 bands spread evenly
// over pitch from 30 Hz to 11 kHz. Music with a beat repeats that curve at the
// beat, so the tempo is the beat length at which the curve best matches itself
// one, two, three and four beats later, weighed by how common that tempo is (a
// bell curve over octaves around 125 BPM, 0.8 of an octave wide), and then
// sharpened over eight beats. Tried on 52 songs with well-known tempos: 49
// within 4 % (46 to the BPM), the other three at half, double or two thirds of
// it - the old trouble of telling a beat from its half-time feel. A clip with
// no steady beat (some classical or ambient music) gets no BPM.
//
// Each song is worked out once (by its catalogue id) and kept in local storage.
// ============================================================================
var TEMPO = {
  list: [],                       // what has been worked out: [catalogue id, BPM] (0: no steady beat), oldest first
  map: Object.create(null),       // the same, by catalogue id
  miss: Object.create(null),      // could not be worked out this session (no preview, no network)
  jobs: Object.create(null),      // being worked out: catalogue id -> job
  wait: [], busy: 0, most: 3,     // jobs waiting, under way, and at most at once
  now: '', state: '',             // the song playing (its id), and '' | busy | ok | none
  N: 1024, hop: 256, rate: 22050, bands: 36
};
(function () {
  var saved = store.get('bpm', []), i, r;
  if (Array.isArray(saved)) {
    for (i = 0; i < saved.length; i++) {
      r = saved[i];
      if (r && typeof r[0] === 'string' && typeof r[1] === 'number' && r[1] >= 0 && r[1] < 400 && !(r[0] in TEMPO.map)) {
        TEMPO.list.push([r[0], r[1]]);
        TEMPO.map[r[0]] = r[1];
      }
    }
  }
  var N = TEMPO.N, bits = Math.round(Math.log(N) / Math.LN2), b, v, x;
  TEMPO.win = new Float32Array(N);
  TEMPO.rev = new Uint16Array(N);
  TEMPO.cos = new Float32Array(N / 2);
  TEMPO.sin = new Float32Array(N / 2);
  for (i = 0; i < N; i++) {
    TEMPO.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    for (v = 0, x = i, b = 0; b < bits; b++) { v = (v << 1) | (x & 1); x >>= 1; }
    TEMPO.rev[i] = v;
  }
  for (i = 0; i < N / 2; i++) { TEMPO.cos[i] = Math.cos(2 * Math.PI * i / N); TEMPO.sin[i] = Math.sin(2 * Math.PI * i / N); }
})();

// The song's id in Apple's catalogue, from one of the player's queue items ('' for an upload).
function itemCatalogId(it) {
  var info = itemInfo(it), id = info.id.replace(/^a\./, '');
  return info.cid || (/^\d+$/.test(id) ? id : '');
}
function itemPreview(it) {
  var p = '';
  try { p = it.previewURL || (it.attributes && it.attributes.previews && it.attributes.previews[0] && it.attributes.previews[0].url) || ''; } catch (e) {}
  return typeof p === 'string' ? p : '';
}

// The song playing may have changed: work its tempo out if that is still to do.
function tempoNow() {
  var it = nowItem(), cid = it ? itemCatalogId(it) : '', key = it ? cid || 'upload:' + itemInfo(it).id : '';
  if (key === TEMPO.now) return;
  TEMPO.now = key;
  if (!it) { TEMPO.state = ''; return; }
  if (!cid) { TEMPO.state = 'none'; return; }
  if (cid in TEMPO.map) { TEMPO.state = 'ok'; return; }
  TEMPO.state = 'busy';
  tempoOf(cid, itemPreview(it), true).then(function (bpm) {
    if (TEMPO.now !== key) return;
    TEMPO.state = bpm === null ? 'none' : 'ok';
    refreshChips();
  });
}

// The tempo of a song in Apple's catalogue. Resolves with its BPM (a whole
// number), 0 when it has no steady beat, or null when it could not be worked
// out. url: its preview, if known already (saves asking Apple for it).
// first: ahead of everything waiting (the song that is playing).
function tempoOf(cid, url, first) {
  cid = String(cid || '');
  if (!/^\d+$/.test(cid)) return Promise.resolve(null);
  if (cid in TEMPO.map) return Promise.resolve(TEMPO.map[cid]);
  if (TEMPO.miss[cid]) return Promise.resolve(null);
  var job = TEMPO.jobs[cid], at;
  if (job) {
    at = TEMPO.wait.indexOf(job);
    if (first && at > 0) { TEMPO.wait.splice(at, 1); TEMPO.wait.unshift(job); }
    return job.p;
  }
  job = { cid: cid, url: url || '' };
  job.p = new Promise(function (ok) { job.ok = ok; });
  TEMPO.jobs[cid] = job;
  if (first) TEMPO.wait.unshift(job); else TEMPO.wait.push(job);
  tempoPump();
  return job.p;
}
function tempoPump() {
  while (TEMPO.busy < TEMPO.most && TEMPO.wait.length) tempoRun(TEMPO.wait.shift());
}
function tempoRun(job) {
  TEMPO.busy++;
  (job.url ? Promise.resolve(job.url) : songInfo(job.cid).then(function (s) { return s.pv; }))
    .then(function (url) {
      if (!/^https:\/\/[\w.\-]+\.apple\.com\//.test(url || '')) throw new Error('no preview');
      return fetch(url, { credentials: 'omit' });
    })
    .then(function (r) { if (!r.ok) throw new Error('preview: ' + r.status); return r.arrayBuffer(); })
    .then(tempoDecode)
    .then(function (ab) { return tempoAnalyse(tempoMono(ab)); })
    .then(function (res) {
      var bpm = res && res.sure ? Math.round(res.bpm) : 0;
      tempoKeep(job.cid, bpm);
      return bpm;
    }, function () { TEMPO.miss[job.cid] = true; return null; })
    .then(function (bpm) {
      delete TEMPO.jobs[job.cid];
      TEMPO.busy--;
      job.ok(bpm);
      tempoPump();
    });
}
function tempoKeep(cid, bpm) {
  if (cid in TEMPO.map) return;
  TEMPO.map[cid] = bpm;
  TEMPO.list.push([cid, bpm]);
  if (TEMPO.list.length > 4000) TEMPO.list.splice(0, TEMPO.list.length - 4000).forEach(function (r) { delete TEMPO.map[r[0]]; });
  clearTimeout(tempoKeep.t);
  tempoKeep.t = setTimeout(function () { store.set('bpm', TEMPO.list); }, 2000);
}

// A preview, decoded at TEMPO.rate (the engine converts it), mixed down to one channel.
function tempoDecode(buf) {
  var Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return Promise.reject(new Error('no Web Audio'));
  var ctx = new Ctx(1, TEMPO.rate, TEMPO.rate);
  return new Promise(function (ok, bad) {
    var done = false;
    function yes(v) { if (!done) { done = true; ok(v); } }
    function no(e) { if (!done) { done = true; bad(e || new Error('the preview could not be decoded')); } }
    try {
      var p = ctx.decodeAudioData(buf, yes, no);
      if (p && typeof p.then === 'function') p.then(yes, no);
    } catch (e) { no(e); }
  });
}
function tempoMono(ab) {
  var n = ab.length, ch = ab.numberOfChannels, out = new Float32Array(n), c, i, d;
  for (c = 0; c < ch; c++) { d = ab.getChannelData(c); for (i = 0; i < n; i++) out[i] += d[i] / ch; }
  return out;
}

// In-place FFT of TEMPO.N points (re / im already in bit-reversed order).
function tempoFft(re, im) {
  var N = TEMPO.N, cosT = TEMPO.cos, sinT = TEMPO.sin, len, step, i, j, k, a, b, wr, wi, tr, ti;
  for (len = 1; len < N; len <<= 1) {
    step = N / (len << 1);
    for (i = 0; i < N; i += len << 1) {
      for (j = 0, k = 0; j < len; j++, k += step) {
        wr = cosT[k]; wi = -sinT[k];
        a = i + j; b = a + len;
        tr = re[b] * wr - im[b] * wi;
        ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

// The tempo of a clip (mono, at TEMPO.rate). Resolves with {bpm, sure} -
// sure: false when there is no steady beat to speak of - or null for a clip
// that is too short or silent. Works in slices of about 5 ms, in the page's
// spare moments where it has them, so the displays keep moving meanwhile
// (on a slow computer, or with three clips at once, a fixed number of steps
// a slice could take long enough to make them stutter).
function tempoAnalyse(x) {
  var N = TEMPO.N, hop = TEMPO.hop, nb = TEMPO.bands, rate = TEMPO.rate, i;
  var T = Math.floor((x.length - N) / hop) + 1;
  if (T < 300) return Promise.resolve(null);                // under 3.5 s
  var sum = 0;
  for (i = 0; i < x.length; i++) sum += x[i] * x[i];
  var rms = Math.sqrt(sum / x.length);
  if (!(rms > 1e-4)) return Promise.resolve(null);          // silence
  var g = 0.1 / rms;                                         // (how loud it is makes no difference)
  var edges = new Int32Array(nb + 1), hz = rate / N, lo = 30, hi = Math.min(11000, rate / 2 - 1);
  for (i = 0; i <= nb; i++) edges[i] = Math.max(1, Math.round(lo * Math.pow(hi / lo, i / nb) / hz));
  for (i = 1; i <= nb; i++) if (edges[i] <= edges[i - 1]) edges[i] = edges[i - 1] + 1;
  var re = new Float32Array(N), im = new Float32Array(N), win = TEMPO.win, rev = TEMPO.rev;
  var prev = new Float32Array(nb), cur = new Float32Array(nb), on = new Float32Array(T), t = 0;
  return new Promise(function (done) {
    function slice() {
      var stop = performance.now() + 5, k, j, e, a, z, o, flux, sw;
      for (; t < T && performance.now() < stop; t++) {
        o = t * hop;
        for (i = 0; i < N; i++) re[rev[i]] = x[o + i] * g * win[i];
        im.fill(0);
        tempoFft(re, im);
        flux = 0;
        for (k = 0; k < nb; k++) {
          a = edges[k]; z = edges[k + 1];
          for (e = 0, j = a; j < z && j < N / 2; j++) e += Math.sqrt(re[j] * re[j] + im[j] * im[j]);
          e = Math.log(1 + e / (z - a));
          cur[k] = e;
          if (t > 0 && e > prev[k]) flux += e - prev[k];
        }
        sw = prev; prev = cur; cur = sw;
        on[t] = flux;
      }
      if (t >= T) done(tempoFromOnsets(on, rate / hop));
      else if (window.requestIdleCallback) window.requestIdleCallback(slice, { timeout: 100 });
      else setTimeout(slice, 0);
    }
    slice();
  });
}

// From the onset curve (fr steps a second) to the tempo; see "Tempo" above.
function tempoFromOnsets(on, fr) {
  var T = on.length, half = Math.round(fr * 0.2), acc = 0, cnt = 0, nov = new Float32Array(T), m = 0, i, t, k, L, s, d, b, p;
  on[0] = on[1];
  // what sticks out above the average of the 0.2 s either side
  for (i = 0; i < Math.min(T, half); i++) { acc += on[i]; cnt++; }
  for (t = 0; t < T; t++) {
    if (t + half < T) { acc += on[t + half]; cnt++; }
    if (t - half - 1 >= 0) { acc -= on[t - half - 1]; cnt--; }
    d = on[t] - acc / cnt;
    nov[t] = d > 0 ? d : 0;
    m += nov[t];
  }
  m /= T;
  for (t = 0; t < T; t++) nov[t] -= m;
  // how well the curve matches itself L steps later, up to four beats at 50 BPM
  var maxLag = Math.min(T - 2, Math.ceil(60 * fr / 50 * 4) + 2), ac = new Float32Array(maxLag + 1);
  for (L = 0; L <= maxLag; L++) {
    for (s = 0, t = 0; t + L < T; t++) s += nov[t] * nov[t + L];
    ac[L] = s / (T - L);
  }
  if (!(ac[0] > 0)) return null;
  for (L = maxLag; L >= 0; L--) ac[L] /= ac[0];
  function at(l) {
    if (l >= maxLag) return 0;
    var f = Math.floor(l), u = l - f;
    return ac[f] * (1 - u) + ac[f + 1] * u;
  }
  function comb(bpm, beats) {          // the average match one, two ... beats later
    var lag = 60 * fr / bpm, sc = 0;
    for (k = 1; k <= beats; k++) sc += at(lag * k);
    return sc / beats;
  }
  var best = -1e9, bestB = 0, fine, fineS = -1e9;
  for (b = 50; b <= 220; b += 0.5) {
    p = Math.log(b / 125) / Math.LN2 / 0.8;
    s = comb(b, 4) * Math.exp(-0.5 * p * p);
    if (s > best) { best = s; bestB = b; }
  }
  fine = bestB;
  for (b = bestB * 0.98; b <= bestB * 1.02; b += 0.05) {
    s = comb(b, 8);
    if (s > fineS) { fineS = s; fine = b; }
  }
  return { bpm: fine, sure: comb(fine, 4) >= 0.08 };
}

// ============================================================================
// Visualizer
// Each effect is one small program for the graphics card (a fragment shader).
// Every frame it gets the previous picture (uPrev) and the sound (uAudio, the
// numbers from "Sound" above) and paints the next picture; effects that warp
// and fade the previous picture are what leave trails. To add an effect, add
// an entry to EFFECTS with a function  vec3 fx(vec2 uv, vec2 p)  where uv runs
// 0..1 across the picture and p is centred (y from -1 to 1, x wider by the
// picture's shape).
// ============================================================================
// One triangle that covers the whole picture (its corners come from a small
// vertex buffer: the most widely supported way to draw it).
var VZ_VERT = [
  '#version 300 es',
  'in vec2 aPos;',
  'out vec2 vUv;',
  'void main(){',
  '  vUv = aPos * 0.5 + 0.5;',
  '  gl_Position = vec4(aPos, 0.0, 1.0);',
  '}'
].join('\n');

// The same programs for WebGL 1 (older or limited graphics), which speaks
// GLSL ES 1.00. The effects themselves only use the helpers in VZ_HEAD, so
// translating the header, the vertex program and the two main()s is enough.
function vzGl1(src, fragment) {
  return src
    .replace('#version 300 es\n', '')
    .replace('precision highp float;', fragment
      ? '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif'
      : 'precision highp float;')
    .replace('precision highp sampler2D;\n', '')
    .replace('in vec2 aPos;', 'attribute vec2 aPos;')
    .replace('out vec2 vUv;', 'varying vec2 vUv;')
    .replace('in vec2 vUv;', 'varying vec2 vUv;')
    .replace('out vec4 outColor;\n', '')
    .replace(/\boutColor\b/g, 'gl_FragColor')
    .replace(/\btexture\(/g, 'texture2D(');
}

var VZ_HEAD = [
  '#version 300 es',
  'precision highp float;',
  'precision highp sampler2D;',
  'uniform sampler2D uPrev;        // the previous picture',
  'uniform sampler2D uAudio;       // rows: spectrum, left wave, right wave, spectrum peaks',
  'uniform vec2 uRes;              // picture size in pixels',
  'uniform float uTime;            // seconds',
  'uniform float uBass, uMid, uTreb, uLevel;   // 0..1',
  'uniform float uBeat;            // jumps to 1 on a beat, then fades',
  'uniform float uFlow;            // time that runs faster when the music pushes',
  'uniform float uSeed;',
  'uniform vec3 uC1, uC2;          // the theme: display ink, lamp colour',
  'uniform vec4 uRing[6];          // ripples: x, y, age in seconds, strength',
  'in vec2 vUv;',
  'out vec4 outColor;',
  '#define PI 3.14159265',
  '#define TAU 6.2831853',
  'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
  'vec2 hash22(vec2 p){ float n = hash21(p); return vec2(n, hash21(p + n + 17.17)); }',
  'float vnoise(vec2 p){',
  '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }',
  'vec3 pal(float t){ return 0.5 + 0.5 * cos(TAU * (t + vec3(0.0, 0.33, 0.67))); }     // rainbow',
  'mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }',
  'float spec(float x){ return texture(uAudio, vec2(clamp(x, 0.0, 1.0), 0.125)).r; }',
  'float wavL(float x){ return texture(uAudio, vec2(clamp(x, 0.002, 0.998), 0.375)).r * 2.0 - 1.0; }',
  'float wavR(float x){ return texture(uAudio, vec2(clamp(x, 0.002, 0.998), 0.625)).r * 2.0 - 1.0; }',
  'float peakAt(float x){ return texture(uAudio, vec2(clamp(x, 0.0, 1.0), 0.875)).r; }',
  'vec3 prev(vec2 uv){ return texture(uPrev, uv).rgb; }',
  'vec2 toUv(vec2 p){ return vec2(p.x * uRes.y / uRes.x, p.y) * 0.5 + 0.5; }',
  'float sat(float x){ return clamp(x, 0.0, 1.0); }',
  'float hush(){ return 1.0 - smoothstep(0.015, 0.09, uLevel); }     // 1 while nothing is heard',
  'vec3 keep(vec3 c, float k){ return max(c * k - 0.0025, 0.0); }     // what is left of the last picture (fades all the way to black)',
  ''
].join('\n');

var VZ_MAIN = [
  '',
  'void main(){',
  '  vec2 p = (vUv * 2.0 - 1.0) * vec2(uRes.x / uRes.y, 1.0);',
  '  outColor = vec4(clamp(fx(vUv, p), 0.0, 4.0), 1.0);',
  '}'
].join('\n');

var VZ_PRESENT = [
  '#version 300 es',
  'precision highp float;',
  'uniform sampler2D uTex;',
  'in vec2 vUv;',
  'out vec4 outColor;',
  'void main(){',
  '  vec3 c = clamp(texture(uTex, vUv).rgb, 0.0, 1.0);',
  '  c = pow(c, vec3(0.9));',
  '  vec2 q = vUv - 0.5;',
  '  c *= 1.0 - 0.5 * dot(q, q);',
  '  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // a little grain: no bands in dark skies',
  '  outColor = vec4(c, 1.0);',
  '}'
].join('\n');

var EFFECTS = [
  // Two glowing waveforms (left and right channel) flying into the screen.
  // With nothing playing they swell slowly instead of lying flat.
  { id: 'waves', name: 'Colour Waves', jp: '色波', src: [
    'float lineL(float x){ return 0.36 + (0.32 + 0.10 * uLevel) * wavL(x) + hush() * 0.085 * sin(x * 6.3 + uTime * 0.9) * cos(x * 2.1 - uTime * 0.55); }',
    'float lineR(float x){ return -0.36 + (0.32 + 0.10 * uLevel) * wavR(x) + hush() * 0.085 * sin(x * 5.1 - uTime * 0.8 + 2.0) * cos(x * 2.6 + uTime * 0.45); }',
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, px = 2.0 / uRes.y;',
    '  vec2 q = rot(0.012 * sin(uTime * 0.23) + 0.005) * p * (0.972 - 0.032 * uBeat);',
    '  q += 0.004 * vec2(sin(p.y * 2.5 + uTime * 0.6), cos(p.x * 2.5 + uTime * 0.5));',
    '  vec3 c = keep(prev(toUv(q)), 0.95);',
    '  c = mix(c, c.brg, 0.022);',
    '  float x = uv.x, e = 0.004;',
    '  float sl = (lineL(x + e) - lineL(x - e)) / (4.0 * e * asp), sr = (lineR(x + e) - lineR(x - e)) / (4.0 * e * asp);',
    '  float dl = abs(p.y - lineL(x)) / sqrt(1.0 + sl * sl), dr = abs(p.y - lineR(x)) / sqrt(1.0 + sr * sr);',
    '  float w = px * (2.0 + 2.4 * uBeat);',
    '  vec3 il = pal(uTime * 0.05 + x * 0.4), ir = pal(uTime * 0.05 + x * 0.4 + 0.45);',
    '  float gl = smoothstep(w, 0.0, dl), gr = smoothstep(w, 0.0, dr);',
    '  c = mix(c, il, sat(gl + 0.14 * w / (dl + w)));            // the line, and the light around it',
    '  c = mix(c, ir, sat(gr + 0.14 * w / (dr + w)));',
    '  c += (il * gl + ir * gr) * 0.45;                          // a hot core',
    '  return c;',
    '}'
  ] },

  // Flying through stars and drifting gas; the low end is the throttle.
  { id: 'stars', name: 'Starfield', jp: '星空', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  vec3 c = keep(prev(toUv(p * (0.985 - 0.02 * uBass))), 0.85 + 0.06 * uBass);',
    '  vec2 sp = rot(uTime * 0.015) * p;                         // the whole sky turns slowly',
    '  float n1 = fbm(sp * 1.1 + vec2(uTime * 0.012, uSeed)), n2 = fbm(sp * 2.3 - vec2(uSeed, uTime * 0.02));',
    '  vec3 gas = mix(vec3(0.10, 0.22, 0.60), vec3(0.60, 0.14, 0.48), smoothstep(0.3, 0.7, n2)) * smoothstep(0.36, 0.78, n1);',
    '  c += gas * 0.030 * (0.8 + 0.9 * uMid);',
    '  c += vec3(0.55, 0.65, 1.0) * 0.010 * exp(-length(p) * 3.5) * (0.6 + 2.5 * uBass);',
    '  float travel = uFlow * 0.16;',
    '  for (int i = 0; i < 8; i++) {',
    '    float fi = float(i);',
    '    float depth = fract(fi / 8.0 + travel);',
    '    float scale = mix(16.0, 0.5, depth);',
    '    float fade = smoothstep(0.0, 0.15, depth) * smoothstep(1.0, 0.92, depth);',
    '    vec2 g = sp * scale + vec2(fi * 37.3, fi * 11.9) + uSeed;',
    '    vec2 id = floor(g), f = fract(g) - 0.5;',
    '    vec2 h = hash22(id + fi * 3.7);',
    '    if (h.x > 0.34) continue;',
    '    vec2 off = (hash22(id + 91.7 + fi) - 0.5) * 0.6;',
    '    float d = length(f - off);',
    '    float size = (0.07 + 0.07 * h.y) * mix(1.0, 0.13, depth);',
    '    float tw = 0.75 + 0.25 * sin(uTime * (2.0 + 5.0 * h.y) + h.x * 60.0);',
    '    float s = smoothstep(size, 0.0, d);',
    '    s = s * s * (0.6 + 1.3 * uBeat + 0.9 * uTreb) * tw;',
    '    vec2 fd = abs(f - off) / scale;                         // the near, bright ones get a four-point glint',
    '    s += step(0.7, h.y) * depth * depth * 0.35 * (exp(-fd.x * 260.0 - fd.y * 18.0) + exp(-fd.y * 260.0 - fd.x * 18.0)) * tw;',
    '    vec3 tint = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.86, 0.68), fract(h.y * 7.0));',
    '    tint = mix(tint, pal(h.y + uTime * 0.02), 0.35);',
    '    c += tint * s * fade * 0.8;',
    '  }',
    '  return c;',
    '}'
  ] },

  // The classic: lit segments per band, falling peak caps, a reflection below.
  // Each segment is a small rounded lamp with a glow of its own; bars light
  // whole segments, the top one fading in and out so that they still move
  // smoothly. With nothing playing a faint wave runs along the bottom rows.
  { id: 'bars', name: 'Spectrum', jp: 'スペクトラム', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float n = floor(clamp(uRes.x / 15.0, 16.0, 72.0));',
    '  float base = 0.26, up = step(base, uv.y);',
    '  float bar = floor(uv.x * n), fr = fract(uv.x * n);',
    '  float x = 0.02 + (bar + 0.5) / n * 0.94;',
    '  float v = spec(x), pk = peakAt(x);',
    '  float rows = floor(uRes.y * (0.94 - base) / 7.0);',
    '  // how far up the bars this is (0..1); under the floor line the reflection',
    '  // shows them again, foreshortened',
    '  float Y = up > 0.5 ? (uv.y - base) / (0.94 - base) : (base - uv.y) / base * 0.62;',
    '  float ry = (1.0 - up) * (base - uv.y) / base;                             // 0 at the floor line, 1 at the bottom',
    '  vec2 cs = vec2(uRes.x / n, uRes.y * (0.94 - base) / rows * mix(0.617, 1.0, up));   // a segment, in pixels',
    '  float row = floor(Y * rows), on = step(Y, 1.0);',
    '  vec2 hb = vec2(0.37, 0.38) * cs;',
    '  float rr = min(1.5, 0.45 * min(hb.x, hb.y)), aa = 0.7 + 2.5 * ry;          // (the reflection is a little blurred)',
    '  float sd = length(max(abs(vec2(fr - 0.5, fract(Y * rows) - 0.62) * cs) - hb + rr, 0.0)) - rr;   // pixels to the edge of this segment',
    '  float seg = smoothstep(aa, -aa, sd) * on;',
    '  float lit = sat(v * rows - row);                                           // whole segments; the top one fades in and out',
    '  lit = max(lit, hush() * 0.16 * sat((0.07 + 0.05 * sin(bar * 0.45 - uTime * 1.3)) * rows - row));   // nothing playing: a faint wave',
    '  float hY = (row + 0.5) / rows;',
    '  vec3 ink = mix(uC1 * 0.6, uC1, smoothstep(0.0, 0.4, hY));                 // brighter further up, then the lamp colour, then white-hot',
    '  ink = mix(ink, uC2, smoothstep(0.4, 0.85, hY));',
    '  ink = mix(ink, vec3(1.0), smoothstep(0.8, 1.0, hY) * 0.5);',
    '  float xc = 0.02 + uv.x * 0.94, env = 0.0;',
    '  for (int k = -3; k <= 3; k++) env += spec(xc + float(k) * 0.94 / n);',
    '  env /= 7.0;                                                                 // the bars nearby, blurred: a haze of light behind them',
    '  vec3 c = mix(uC1, uC2, 0.5) * 0.09 * smoothstep(env + 0.25, env - 0.1, Y) * (1.0 - 0.5 * Y) * on * (1.0 - seg * lit);',
    '  c += uC1 * 0.06 * seg * (1.0 - lit);                                       // the unlit segments, faintly there',
    '  c += ink * seg * lit * (0.72 + 0.26 * smoothstep(-0.5, -2.5, sd)) * (1.0 + 0.1 * uBeat);   // lit, hotter in the middle',
    '  c += ink * lit * on * 0.14 * exp(-max(sd, 0.0) * 0.8);                     // each lit segment glows around itself',
    '  c += ink * 0.06 * smoothstep(v + 0.06, v - 0.02, Y) * on * (1.0 - seg);    // and the bar as a whole, softly',
    '  c += ink * 0.20 * exp(-max(Y - v, 0.0) * 16.0) * step(0.02, v) * (1.0 - lit) * on * (0.4 + 0.6 * seg);   // and onto the ones above',
    '  vec2 cq = vec2((fr - 0.5) * cs.x, (Y - pk - 0.5 / rows) * rows * cs.y);      // the peak cap, just above the highest point of late',
    '  float cd = length(max(abs(cq) - vec2(hb.x, 0.28 * cs.y) + rr, 0.0)) - rr, has = step(0.03, pk);',
    '  c += (mix(uC2, vec3(1.0), 0.5) * smoothstep(aa, -aa, cd) + uC2 * 0.22 * exp(-max(cd, 0.0) * 0.6)) * has;',
    '  c *= mix(1.0, 0.34 * (1.0 - ry) * (1.0 - ry), 1.0 - up);                     // the reflection: dimmer further down',
    '  float fl = abs(uv.y - base);',
    '  c += uC1 * (0.16 * exp(-fl * uRes.y * 0.6) + 0.05 * exp(-fl * 9.0)) * (0.5 + uBass);   // the floor line',
    '  return c;',
    '}'
  ] },

  // An oscilloscope: graticule, a glowing phosphor trace that is dimmer where it moves fast.
  // The phosphor keeps a soft afterglow that spreads as it fades; with nothing
  // playing the beam idles on a slow test wave instead of lying flat.
  { id: 'scope', name: 'Oscilloscope', jp: '波形', src: [
    'float mono(float x){ return 0.33 * (wavL(x) + wavR(x)) + hush() * 0.05 * sin(x * 12.566 + uTime * 1.1) * (0.75 + 0.25 * sin(uTime * 0.31)); }',
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, px = 2.0 / uRes.y;',
    '  vec2 o = 1.0 / uRes;',
    '  vec3 c = prev(uv) * 0.5 + (prev(uv + vec2(o.x, 0.0)) + prev(uv - vec2(o.x, 0.0)) + prev(uv + vec2(0.0, o.y)) + prev(uv - vec2(0.0, o.y))) * 0.125;',
    '  c = keep(c, 0.84);',
    '  // the graticule: dotted lines every division, the middle ones solid with ticks',
    '  vec2 dv = vec2(uRes.x / 10.0, uRes.y / 8.0);                              // a division, in pixels',
    '  vec2 g = abs(fract(uv * vec2(10.0, 8.0) + 0.5) - 0.5) * dv;',
    '  vec2 g10 = abs(fract(uv * vec2(100.0, 80.0) + 0.5) - 0.5) * dv * 0.1;',
    '  vec2 g5 = abs(fract(uv * vec2(50.0, 40.0) + 0.5) - 0.5) * dv * 0.2;',
    '  float grid = (1.0 - smoothstep(0.5, 1.4, g.x)) * (1.0 - smoothstep(0.6, 1.5, g10.y)) + (1.0 - smoothstep(0.5, 1.4, g.y)) * (1.0 - smoothstep(0.6, 1.5, g10.x));',
    '  vec2 ax = abs(uv - 0.5) * uRes;',
    '  float axis = 1.0 - smoothstep(0.5, 1.4, min(ax.x, ax.y));',
    '  float ticks = (1.0 - smoothstep(0.4, 1.2, g5.x)) * step(ax.y, 5.0) + (1.0 - smoothstep(0.4, 1.2, g5.y)) * step(ax.x, 5.0);',
    '  vec3 face = uC1 * (0.010 + 0.016 * smoothstep(0.75, 0.0, length(uv - 0.5)));   // the screen, faintly lit',
    '  c = max(c, face + uC1 * (0.20 * grid + 0.12 * axis + 0.22 * ticks));',
    '  // the trace: the true distance to the line through the samples nearest',
    '  // this point, so that it stays one unbroken line at any size',
    '  float n = 512.0, at = floor(uv.x * n - 0.5) - 3.0, d = 9.0, s = 0.0;',
    '  vec2 a = vec2(((at + 0.5) / n * 2.0 - 1.0) * asp, mono((at + 0.5) / n));',
    '  for (int k = 0; k < 7; k++) {',
    '    float xb = (at + float(k) + 1.5) / n;',
    '    vec2 b = vec2((xb * 2.0 - 1.0) * asp, mono(xb)), ab = b - a, ap = p - a;',
    '    d = min(d, length(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0)));',
    '    if (k == 3) s = ab.y / ab.x;',
    '    a = b;',
    '  }',
    '  float beam = (0.55 + 0.45 / (1.0 + 0.3 * abs(s))) * (1.0 + 0.3 * uBeat);',
    '  float core = exp(-d * d / (px * px * 1.4));',
    '  c = max(c, mix(uC1, vec3(1.0), 0.6) * core * beam);',
    '  c += uC1 * beam * (0.30 * core + 0.08 * exp(-d / (px * 4.0)) + 0.035 * px * 12.0 / (d + px * 12.0));   // and its glow',
    '  return c;',
    '}'
  ] },

  // A tunnel of lit panels: each ring shows the spectrum, and light runs down it.
  // Every panel is a grid of small lamps: the louder its band, the more of
  // them are on (the bass along the floor, the treble along the roof). On a
  // beat a ring of light rushes out of the far end.
  { id: 'tunnel', name: 'Tunnel', jp: 'トンネル', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float px = 2.0 / uRes.y, quiet = hush();',
    '  vec2 o = 0.18 * vec2(sin(uTime * 0.31), cos(uTime * 0.23)), q = p - o;   // the far end wanders',
    '  float r = length(q) + 0.0001, a = atan(q.y, q.x);',
    '  float zr = 0.5 / r, z = zr + uFlow * 0.5;                                // how deep: from here, and from the start of the ride',
    '  float u = a / TAU + 0.5 + 0.05 * sin(z * 0.45 + uTime * 0.2);',
    '  float cu = u * 24.0, cz = z * 2.4;',
    '  vec2 cell = vec2(mod(floor(cu), 24.0), floor(cz)), f = fract(vec2(cu, cz));',
    '  vec2 fw = vec2(3.82 / r, 1.2 / (r * r)) * px;                            // how much of a panel one pixel covers',
    '  float m = mod(cell.x - 5.5, 24.0), band = min(m, 24.0 - m) / 12.0;      // the bass along the floor, the treble along the roof',
    '  float v = spec(0.03 + band * 0.85);',
    '  vec2 id = vec2(cell.x, mod(cell.y, 97.0));                               // (counted round every 97 rings, so the numbers stay small)',
    '  float lit = smoothstep(0.22, 0.72, v * (0.75 + 0.5 * hash21(id)));',
    '  lit = max(lit, quiet * 0.32 * pow(0.5 + 0.5 * sin(cell.y * 0.45 + band * 4.0 - uTime * 0.7), 3.0));   // nothing playing: slow waves of light',
    '  // the lamps of a panel (sizes in pixels); far off they melt into an even glow',
    '  vec2 D = vec2(4.0, 6.0), dsz = 1.0 / (fw * D);',
    '  vec2 dq = abs(fract(f * D) - 0.5) * dsz, hb = 0.32 * dsz;',
    '  float rr = 0.45 * min(hb.x, hb.y), dd = length(max(dq - hb + rr, 0.0)) - rr;',
    '  float fine = smoothstep(2.0, 5.0, min(dsz.x, dsz.y));',
    '  float lamp = mix(0.38, smoothstep(0.8, -0.8, dd), fine);',
    '  float th = hash21(id * D + floor(f * D) + 0.37);',
    '  float on = mix(lit, smoothstep(th - 0.10, th + 0.06, lit), fine);',
    '  vec2 ep = min(f, 1.0 - f) / fw;                                           // pixels to the edge of the panel',
    '  float frame = mix(0.25, 1.0 - smoothstep(0.6, 1.8, min(ep.x, ep.y)), smoothstep(5.0, 14.0, min(1.0 / fw.x, 1.0 / fw.y)));',
    '  float run = pow(0.5 + 0.5 * sin(z * 1.4 - uTime * 2.4), 12.0);           // light running down the tunnel',
    '  float tb = -0.17 * log(max(uBeat, 0.001));                                // seconds since the beat',
    '  float sk = (zr - 3.2 * exp(-tb * 4.5)) * 2.6, shock = uBeat * exp(-sk * sk);',
    '  float light = run * (0.5 + 0.3 * quiet) + 1.4 * shock;',
    '  vec3 ink = pal(cell.y * 0.03 + band * 0.45 + uTime * 0.03);',
    '  ink = mix(ink * ink, ink, 0.55);                                          // deeper colours',
    '  vec3 c = ink * 0.045 * (1.0 + 2.0 * light);                               // the dark glass of the panel',
    '  c += ink * lamp * (0.05 + on * (0.85 + 0.35 * uBeat + 0.4 * light));',
    '  c += lamp * on * on * fine * smoothstep(-0.5, -2.5, dd) * 0.25;          // white-hot middles',
    '  c += mix(ink, vec3(1.0), 0.3) * frame * (0.10 + 0.9 * light);',
    '  vec3 end = pal(uTime * 0.05 + 0.3);',
    '  c = mix(end * (0.25 + 0.25 * uBass + 0.5 * uBeat) * (1.0 + 2.5 * exp(-r * 14.0)), c, smoothstep(0.0, 0.42, r));   // the far end swallows the panels in light',
    '  c += end * (0.05 + 0.2 * uBass + 0.4 * uBeat) * exp(-r * 6.0);',
    '  c += (prev(toUv(o + q * 0.985)) + prev(toUv(o + q * 0.955))) * 0.19;     // a glow that streams outwards',
    '  return c;',
    '}'
  ] },

  // Liquid light: colours folding into each other, stirred by the low end.
  { id: 'plasma', name: 'Plasma', jp: 'プラズマ', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float t = uTime * 0.06 + uFlow * 0.09;',
    '  vec2 q = p * (0.85 - 0.10 * uBass);',
    '  vec2 w1 = vec2(fbm(q + vec2(t, -0.7 * t) + uSeed), fbm(q + vec2(5.2 - 0.8 * t, 1.3 + t)));',
    '  vec2 w2 = vec2(fbm(q + 2.6 * w1 + vec2(1.7 + 0.6 * t, 9.2)), fbm(q + 2.6 * w1 + vec2(8.3, 2.8 - 0.5 * t)));',
    '  float v = fbm(q + 2.8 * w2 + 0.4 * t);',
    '  v += 0.05 * uTreb * sin(length(q + w2) * 22.0 - uTime * 4.0);',
    '  float k = v * 1.7 + length(w2) * 0.55 + uTime * 0.025 + 0.10 * uBeat;',
    '  vec3 c = 0.5 + 0.5 * cos(TAU * (k + vec3(0.0, 0.14, 0.33)));',
    '  c = mix(c, c * c * 1.2, 0.5);',
    '  c *= 0.50 + 0.75 * smoothstep(0.15, 0.85, v);',
    '  c += vec3(1.0, 0.92, 0.85) * smoothstep(0.035, 0.0, abs(fract(k * 2.0) - 0.5)) * (0.05 + 0.5 * uTreb);   // bright seams, with the treble',
    '  c = mix(c, prev(uv), 0.25);',
    '  return c * (0.82 + 0.14 * uLevel + 0.14 * uBeat);',
    '}'
  ] },

  // A ride down a three-sided hall of mirrors that never ends. Its walls are
  // ribs carved in rainbow stripes, with jewels set in the rings; the same
  // tracery runs again, smaller, along the top of every rib, and a second
  // wall shows far behind. The colours pass through three moods (the whole
  // spectrum, embers, jade). The music drives the ride: the low end pushes
  // it on, each stripe and jewel lights with its own band, and a beat sends
  // a pulse out along the ribs. With nothing playing it glides on, lights low.
  { id: 'kaleido', name: 'Kaleidoscope', jp: '万華鏡', src: [
    '// one stripe: a turn of the spectrum between dark edges, in the colours of the hour (w: prism, ember, jade)',
    'vec3 stripe(float x, vec3 w){',
    '  vec3 a = clamp(1.4 - abs(4.4 * x - vec3(1.1, 2.2, 3.3)), 0.0, 1.0);          // red, yellow, green, blue',
    '  a = a * a * (3.0 - 2.0 * a);',
    '  vec3 ember = min(vec3(a.r + a.g + 0.85 * a.b, 0.62 * a.g + 0.1 * a.r + 0.3 * a.r * a.g, 0.7 * a.b), 1.0);',
    '  vec3 jade = vec3(0.55 * a.b + 0.25 * a.r, 0.75 * a.g + 0.3 * a.r + 0.1 * a.b, 0.6 * a.b + 0.2 * a.g) * 0.85;',
    '  return (a * w.x + ember * w.y + jade * w.z) * smoothstep(0.0, 0.10, x) * smoothstep(1.0, 0.90, x);',
    '}',
    '// A wall of the hall, tile by tile: a frame round each tile and an eight-sided ring in it.',
    '// x = how high the ribs stand, y = how far from them, z = how far out from the middle of the tile, w = which tile',
    'vec4 wall(vec2 z, float k){',
    '  vec2 q = abs(fract(z) - 0.5);',
    '  if (q.x < q.y) q = q.yx;',
    '  float oct = max(q.x, (q.x + q.y) * 0.7071);',
    '  float d = min(abs(oct - 0.27 - k), 0.5 - q.x);',
    '  return vec4(max(1.0 - d / 0.15, 0.0), d, oct / (0.12 + k), hash21(floor(z) + 3.7));',
    '}',
    '// the picture -> the three walls of the hall: x across a wall (mirrored at its middle), y how far down the hall',
    'vec2 hall(vec2 p){',
    '  float a = atan(p.x, p.y), s = PI / 3.0;',
    '  float b = mod(a + s, 2.0 * s) - s;',
    '  return vec2(abs(tan(b)) / tan(s) * 1.5, log(length(p) * cos(b) + 0.08) * 0.6);',
    '}',
    'vec3 fx(vec2 uv, vec2 p){',
    '  float tm = uTime * 0.05 + uFlow * 0.06;                                         // the ride: on and on, faster when the music pushes',
    '  vec2 q = rot(0.25 * sin(uTime * 0.05) + 0.1 * tm) * p * (1.0 - 0.06 * uBass - 0.03 * uBeat);',
    '  float e = 2.0 / uRes.y, k = 0.04 * sin(tm * 0.7);',
    '  vec2 dz = vec2(0.0, -tm), hq = hall(q);',
    '  vec4 w0 = wall(hq + dz, k);',
    '  float h = w0.x, hx = wall(hall(q + vec2(e, 0.0)) + dz, k).x, hy = wall(hall(q + vec2(0.0, e)) + dz, k).x;',
    '  vec2 g = vec2(hx - h, hy - h) / e;                                             // which way the rib slopes here',
    '  float m = mod(uTime / 36.0 + uSeed, 3.0);',
    '  vec3 mood = smoothstep(0.65, 0.35, abs(mod(m - vec3(0.0, 1.0, 2.0) + 1.5, 3.0) - 1.5));',
    '  // the ribs: stripes that follow their shape, each lit by its own band of the music',
    '  float F = 2.4, x = h * F + 0.6 * tm + 0.12 * uBeat;',
    '  float fade = sat(1.0 / (length(g) * F * e * 3.2 + 0.0001));                    // stripes too fine to draw melt into one colour',
    '  vec3 c = mix(stripe(0.4, mood) * 0.5, stripe(fract(x), mood), fade);',
    '  c *= 0.85 + 0.7 * spec(0.05 + 0.8 * fract(floor(x) * 0.37));',
    '  vec3 nrm = normalize(vec3(-g * 0.03, 1.0));',
    '  c *= 0.7 + 0.5 * max(dot(nrm, normalize(vec3(0.4, 0.5, 0.75))), 0.0);',
    '  c *= (0.4 + 0.8 * pow(h, 0.6)) * (0.8 + 0.3 * sin(hq.y * 9.0 - uTime * 0.8 - 3.0 * tm));   // round ribs, and light running down the hall',
    '  c += pow(max(dot(nrm, normalize(vec3(0.2, 0.4, 1.0))), 0.0), 24.0) * 0.25;',
    '  // along the top of each rib runs the same tracery again, four times smaller',
    '  vec4 w1 = wall((hq + dz) * 4.0 + 0.5, 0.0);',
    '  float fade1 = sat(1.0 / (length(g) * 6.0 * e * 3.2 + 0.0001));',
    '  vec3 inlay = stripe(fract(w1.x * 1.5 + 0.5 - 0.6 * tm), mood) * smoothstep(0.05, 0.3, w1.x) * 1.15;',
    '  c = mix(c, mix(stripe(0.4, mood) * 0.45, inlay, fade1), smoothstep(0.74, 0.79, h));',
    '  // between the ribs: a second wall far behind ...',
    '  float rib = smoothstep(0.02, 0.12, h);',
    '  vec4 wb = wall(vec2(hq.x * 2.0 / 1.5, hq.y * 2.0 - 0.8 * tm + 0.37), -k);',
    '  vec3 back = stripe(fract(wb.x * 2.0 - 0.4 * tm), mood) * smoothstep(0.02, 0.12, wb.x) * mix(0.35, 1.0, fade1) * 0.3;',
    '  // ... and in some of the rings a jewel, cut like a stone (a flat top, a bright edge)',
    '  float gem = step(w0.z, 1.0) * step(w0.w, 0.6);',
    '  vec3 jewel = stripe(0.14 + 0.72 * fract(w0.w * 17.3 + 0.2 * tm), mood) * (0.3 + 0.7 * w0.z * w0.z) * (0.5 + 1.3 * spec(0.04 + 0.8 * fract(w0.w * 13.0)));',
    '  jewel *= 1.0 + 0.45 * step(w0.z, 0.5);',
    '  jewel += vec3(1.0, 0.97, 0.9) * (smoothstep(0.80, 0.98, w0.z) * 0.7 + smoothstep(0.06, 0.0, abs(w0.z - 0.5)) * 0.25);',
    '  c = mix(mix(back, jewel, gem), c, rib);',
    '  c += stripe(0.5, mood) * 0.3 * exp(-max(w0.y - 0.15, 0.0) * 30.0) * (1.0 - rib) * (1.0 - gem) * (0.6 + 0.8 * uBass);   // the glow of the ribs in the dark between them',
    '  float r = length(p);',
    '  c += stripe(0.38, mood) * exp(-r * r * 26.0) * (0.35 + 0.6 * uBeat);            // the light at the end of the hall',
    '  c *= (1.08 - 0.2 * r) * (1.0 + 0.15 * uBeat);',
    '  // what was drawn before drifts outwards, each colour a little further: a glow with rainbow edges',
    '  vec3 was = vec3(prev(toUv(p * 0.988)).r, prev(toUv(p * 0.982)).g, prev(toUv(p * 0.976)).b);',
    '  return mix(c, was, 0.24);',
    '}'
  ] },

  // Fireflies over a meadow at night; each one glows with its own band.
  // Three depths of them between the rows of grass (the nearest out of focus),
  // blinking in slow pulses of their own; on a beat some flash together, as
  // fireflies do. The grass catches their light.
  { id: 'hotaru', name: 'Fireflies', jp: '蛍', src: [
    'float blades(vec2 p, float n, float hgt, float base, float seed){',
    '  float gx = p.x * n, id = floor(gx), f = fract(gx) - 0.5;',
    '  float h = hgt * (0.4 + 0.6 * hash21(vec2(id, seed)));',
    '  float y = (p.y - base) / h;                                               // 0 on the ground, 1 at the tip',
    '  float lean = (hash21(vec2(id, seed + 3.0)) - 0.5) * 0.5 + 0.10 * sin(uTime * 0.8 + id * 0.7) * (0.5 + uBass);',
    '  float wd = 0.30 * (1.0 - y), aa = n * 1.5 / uRes.y;',
    '  return step(y, 1.0) * smoothstep(wd + aa, wd - aa, abs(f - lean * y * y));',
    '}',
    '// One depth of fireflies. Each cell of a grid that drifts with the air holds',
    '// at most one, wandering about its home, so only the four cells nearest a',
    '// point can reach it. lo, hi: the heights they keep to; blur: 1 = out of focus.',
    'vec3 flies(vec2 p, float scale, float lo, float hi, float dens, float blur, float seed){',
    '  vec2 g = p * scale + vec2(mod(uTime * 0.06, 256.0) + seed, seed * 1.7);   // (counted round every 256 cells, which nothing shows)',
    '  vec2 id0 = floor(g), o = step(0.5, g - id0) - 1.0;',
    '  vec3 L = vec3(0.0);',
    '  for (int j = 0; j < 2; j++) {',
    '    for (int i = 0; i < 2; i++) {',
    '      vec2 id = id0 + o + vec2(float(i), float(j));',
    '      vec2 h = hash22(mod(id, 256.0) * 0.73 + seed);',
    '      float y = (id.y + 0.5 - seed * 1.7) / scale;',
    '      if (h.x > dens * smoothstep(lo - 0.3, lo, y) * smoothstep(hi + 0.3, hi, y)) continue;',
    '      float t = uTime * (0.35 + 0.35 * h.y) + h.x * 40.0;',
    '      vec2 at = id + 0.5 + 0.27 * vec2(sin(t * 1.1 + h.y * 9.0), sin(t * 0.8 + h.x * 7.0));',
    '      vec2 was = id + 0.5 + 0.27 * vec2(sin(t * 1.1 + h.y * 9.0 - 0.3), sin(t * 0.8 + h.x * 7.0 - 0.22));   // a moment ago',
    '      vec2 ab = at - was, ap = g - was;',
    '      float k = clamp(dot(ap, ab) / (dot(ab, ab) + 0.00001), 0.0, 1.0);',
    '      float d = length(g - at), dt = length(ap - ab * k);',
    '      float band = spec(0.03 + h.y * 0.85);',
    '      float ph = fract(uTime / (2.0 + 2.0 * h.x) + h.y * 7.0);                  // its own slow pulse',
    '      float blink = 0.10 + 1.4 * smoothstep(0.0, 0.05, ph) * exp(-ph * 7.0) + 0.9 * uBeat * step(h.y, 0.4);',
    '      float r0 = 0.035 * (0.8 + 0.9 * band), rb = 0.16 + 0.1 * band;',
    '      float glow = mix(exp(-d * d / (r0 * r0)) + 0.35 * k * exp(-dt * dt / (r0 * r0 * 0.5)), smoothstep(rb, rb * 0.4, d) * 0.16, blur);',
    '      glow += 0.4 * r0 * r0 * 9.0 / (d * d + r0 * r0 * 9.0) * (1.0 - smoothstep(0.25, 0.7, d));   // and its halo (gone before the next cells)',
    '      vec3 ink = mix(vec3(0.72, 1.0, 0.32), vec3(1.0, 0.86, 0.3), h.y);',
    '      L += mix(ink, uC1, 0.2 * h.x) * glow * blink * (0.75 + 0.7 * band);',
    '    }',
    '  }',
    '  return L;',
    '}',
    'vec3 fx(vec2 uv, vec2 p){',
    '  vec3 c = mix(vec3(0.024, 0.062, 0.07), vec3(0.003, 0.010, 0.030), smoothstep(-0.45, 0.9, p.y));   // the night sky',
    '  vec2 sg = p * 22.0, sh = hash22(floor(sg) + uSeed);',
    '  c += vec3(0.7, 0.8, 1.0) * 0.32 * step(0.9, sh.x) * smoothstep(0.09, 0.0, length(fract(sg) - 0.5 - (sh - 0.5) * 0.6)) * smoothstep(-0.2, 0.6, p.y) * (0.65 + 0.35 * sin(uTime * (1.0 + 3.0 * sh.y) + sh.x * 40.0));',
    '  float hill = -0.28 + 0.07 * sin(p.x * 1.2 + 1.3) + 0.035 * sin(p.x * 3.1 + 0.4);',
    '  c = mix(c, vec3(0.010, 0.026, 0.034), smoothstep(hill + 0.004, hill - 0.004, p.y));      // far hills',
    '  float tx = p.x * 16.0, tr = floor(tx);',
    '  float trees = -0.40 + 0.03 * sin(p.x * 2.3) + (0.05 + 0.08 * hash21(vec2(tr, 4.0))) * (1.0 - abs(fract(tx) - 0.5) * 2.0) * step(0.25, hash21(vec2(tr, 9.0)));',
    '  c = mix(c, vec3(0.004, 0.012, 0.014), smoothstep(trees + 0.004, trees - 0.004, p.y));   // and a line of trees',
    '  float my = (p.y + 0.46) / 0.16, mist = exp(-my * my) * (0.55 + 0.45 * vnoise(vec2(p.x * 1.6 - uTime * 0.06, p.y * 5.0 + uTime * 0.02)));',
    '  vec3 lf = flies(p, 9.0, -0.55, -0.15, 0.55, 0.0, 1.0);                     // far',
    '  vec3 lm = flies(p, 4.5, -0.80, 0.35, 0.35, 0.0, 7.0);                      // middle',
    '  vec3 ln = flies(p, 2.2, -0.90, 0.60, 0.22, 1.0, 13.0);                     // near, out of focus',
    '  vec3 lamp = lf + lm;',
    '  c += (vec3(0.04, 0.09, 0.08) * (0.6 + 0.8 * uBass) + lamp * 0.3) * mist;   // mist over the meadow, lit from inside',
    '  c += lf;',
    '  c = mix(c, vec3(0.003, 0.016, 0.014) + lamp * 0.08, blades(p, 34.0, 0.12, -0.56, 1.0));   // grass: far, middle, near',
    '  c += lm;',
    '  c = mix(c, vec3(0.001, 0.008, 0.007) + lamp * 0.10, blades(p + vec2(0.31, 0.0), 17.0, 0.24, -0.80, 3.0));',
    '  c = mix(c, vec3(0.0, 0.003, 0.004) + (lm + ln) * 0.05, blades(p, 8.0, 0.45, -1.04, 5.0));',
    '  c += ln;',
    '  return c;',
    '}'
  ] },

  // Cherry petals on the wind under the moon; the low end is the wind.
  { id: 'sakura', name: 'Sakura Storm', jp: '桜吹雪', src: [
    'float petal(vec2 q){',
    '  float lens = max(length(q - vec2(0.0, 0.35)), length(q + vec2(0.0, 0.35))) - 0.62;',
    '  return max(lens, 0.12 - length(q - vec2(0.55, 0.0)));',
    '}',
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y;',
    '  vec3 c = mix(vec3(0.20, 0.06, 0.15), vec3(0.03, 0.02, 0.10), smoothstep(0.0, 0.9, uv.y));',
    '  c += vec3(0.34, 0.11, 0.17) * exp(-3.5 * uv.y) * (0.6 + 0.6 * uBass);',
    '  float md = length(p - vec2(asp * 0.50, 0.48));',
    '  c += vec3(1.0, 0.94, 0.9) * (smoothstep(0.18, 0.17, md) * 0.82 + 0.06 / (md + 0.12));',
    '  c += vec3(1.0, 0.75, 0.85) * 0.05 * exp(-md * 2.5) * (1.0 + 2.0 * uBeat);',
    '  for (int i = 0; i < 5; i++) {',
    '    float fl = 4.0 - float(i);                                               // the far ones first',
    '    float scale = 1.25 + fl * 1.45;',
    '    vec2 g = p * scale;',
    '    g.x += uFlow * (0.42 - 0.05 * fl) + 0.35 * sin(p.y * 1.5 + uTime * 0.4 + fl);',
    '    g.y += uTime * 0.24 * (1.3 - 0.15 * fl) + fl * 3.7;',
    '    vec2 id = floor(g), f = fract(g) - 0.5;',
    '    vec2 h = hash22(id + fl * 13.1 + uSeed);',
    '    if (h.x > 0.5) continue;',
    '    vec2 off = (hash22(id * 1.7 + 3.3) - 0.5) * 0.5;',
    '    float spin = h.y * TAU + uTime * (0.6 + h.x) * (h.y > 0.5 ? 1.0 : -1.0);',
    '    float flip = 0.55 + 0.45 * sin(uTime * (1.2 + h.x * 2.0) + h.y * 30.0);',
    '    vec2 q = rot(spin) * (f - off) / 0.2;',
    '    q.y /= max(0.28, flip);',
    '    float aa = scale * 2.0 / uRes.y / 0.2 * (fl < 0.5 ? 7.0 : 1.5);          // the nearest ones are out of focus',
    '    float cov = smoothstep(aa, -aa, petal(q));',
    '    vec3 ink = mix(vec3(1.0, 0.66, 0.80), vec3(1.0, 0.90, 0.94), h.y) * (0.72 + 0.28 * flip);',
    '    ink = mix(ink, vec3(1.0, 0.50, 0.68), 0.35 * smoothstep(0.5, -0.6, q.x));    // pinker towards the stem',
    '    c = mix(c, ink, cov * (fl < 0.5 ? 0.55 : 0.92 - 0.12 * fl));',
    '  }',
    '  c += vec3(1.0, 0.6, 0.75) * 0.07 * uBeat;',
    '  return c;',
    '}'
  ] },

  // Still water at night: a ring for every beat, and the moon broken up in it.
  { id: 'hamon', name: 'Ripples', jp: '波紋', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, hgt = 0.0, drop = 0.0;',
    '  vec2 slope = vec2(0.0);',
    '  for (int i = 0; i < 6; i++) {',
    '    vec4 rg = uRing[i];',
    '    if (rg.w <= 0.0) continue;',
    '    vec2 dv = p - rg.xy;',
    '    float d = length(dv) + 0.0001;',
    '    float x = d - rg.z * 0.42;',
    '    float env = rg.w * exp(-rg.z * 0.7) * exp(-x * x * 8.0) * smoothstep(0.0, 0.08, d);',
    '    hgt += cos(x * 34.0) * env;',
    '    slope += dv / d * (-sin(x * 34.0)) * env;',
    '    drop += rg.w * exp(-rg.z * 7.0) * smoothstep(0.09, 0.0, d);              // the splash itself',
    '  }',
    '  vec2 sw = vec2(cos(p.x * 2.6 + uTime * 0.5) * sin(p.y * 2.1 - uTime * 0.4), sin(p.x * 2.6 + uTime * 0.5) * cos(p.y * 2.1 - uTime * 0.4));',
    '  slope += sw * (0.10 + 0.25 * uBass);',
    '  slope += 0.06 * (vec2(vnoise(p * 9.0 + uTime * 0.7), vnoise(p * 9.0 - uTime * 0.6 + 4.0)) - 0.5);   // a breath of wind',
    '  vec3 nrm = normalize(vec3(-slope * 0.6, 1.0));',
    '  vec2 look = p + nrm.xy * 0.5;                                              // the bit of sky this bit of water shows',
    '  vec3 c = mix(vec3(0.0, 0.018, 0.04), uC1 * 0.12, 0.4);',
    '  c += mix(vec3(0.02, 0.05, 0.10), uC1 * 0.20, 0.3) * smoothstep(-0.4, 1.3, look.y);',
    '  vec2 mo = look - vec2(0.36 * asp, 0.52);',
    '  c += vec3(1.0, 0.96, 0.86) * (0.62 * smoothstep(0.21, 0.14, length(mo)) + 0.05 / (dot(mo, mo) * 6.0 + 0.25));',
    '  vec3 sun = normalize(vec3(-0.35, 0.55, 0.75));',
    '  float diff = max(dot(nrm, sun), 0.0);',
    '  float glint = pow(max(dot(reflect(-sun, nrm), vec3(0.0, 0.0, 1.0)), 0.0), 60.0);',
    '  c += uC1 * 0.42 * pow(diff, 2.5) + mix(uC2, vec3(1.0), 0.6) * glint * 0.9;',
    '  c += uC1 * 0.25 * max(hgt, 0.0) + vec3(0.5) * drop;',
    '  c *= 0.78 + 0.22 * smoothstep(1.6, 0.2, length(p));',
    '  return c;',
    '}'
  ] },

  // Northern lights over a lake: three curtains that reach higher where the music is.
  { id: 'aurora', name: 'Aurora', jp: 'オーロラ', src: [
    'vec3 night(vec2 p){',
    '  vec3 c = vec3(0.0, 0.012, 0.035) + vec3(0.02, 0.01, 0.05) * smoothstep(-0.5, 1.0, p.y);',
    '  vec2 g = p * 34.0;',
    '  vec2 id = floor(g), f = fract(g) - 0.5, h = hash22(id);',
    '  c += vec3(0.8, 0.9, 1.0) * smoothstep(0.07, 0.0, length(f - (h - 0.5) * 0.6)) * step(0.80, h.x) * (0.5 + 0.5 * sin(uTime * 3.0 * h.y + h.x * 50.0));',
    '  for (int i = 0; i < 3; i++) {',
    '    float fi = float(i);',
    '    float x = p.x * (0.9 + 0.25 * fi) + fi * 2.1;',
    '    float t = uTime * (0.10 + 0.04 * fi) + uFlow * 0.08;',
    '    float n = fbm(vec2(x * 1.3 + t, t * 0.7 + fi * 5.0));',
    '    float low = -0.62 + 0.42 * n + 0.10 * fi;',
    '    float band = spec(fract(abs(x) * 0.13 + 0.08 * fi));',
    '    float reach = 0.6 + 0.7 * band + 0.3 * uMid;',
    '    float y = (p.y - low) / reach;',
    '    float body = smoothstep(0.0, 0.05, y) * (exp(-y * 2.3) + 0.5 * exp(-y * 16.0));      // brightest along the lower edge',
    '    float rays = (0.55 + 0.45 * vnoise(vec2(x * 22.0 + t * 3.0, 0.5 + fi))) * (0.75 + 0.25 * vnoise(vec2(x * 61.0 - t * 5.0, 3.0 + fi)));',
    '    vec3 ink = mix(vec3(0.1, 1.0, 0.45), vec3(0.6, 0.25, 0.95), smoothstep(0.1, 0.9, y));',
    '    ink = mix(ink, vec3(1.0, 0.35, 0.6), 0.45 * exp(-y * 16.0));',
    '    c += mix(ink, uC1, 0.18) * body * rays * (0.38 + 0.22 * hush() + 0.5 * band + 0.35 * uBeat) * (0.85 - 0.2 * fi);',
    '  }',
    '  return c;',
    '}',
    'vec3 fx(vec2 uv, vec2 p){',
    '  float hz = -0.56;                                   // the far shore',
    '  vec3 c;',
    '  if (p.y >= hz) c = night(p);',
    '  else {',
    '    float dy = hz - p.y;                              // the same sky, upside down in the water',
    '    vec2 q = vec2(p.x + 0.012 * sin(dy * 70.0 + uTime * 1.6) + 0.02 * sin(dy * 23.0 - uTime), hz + 0.05 + dy * 2.4);',
    '    c = night(q) * vec3(0.40, 0.48, 0.52) * (1.0 - 0.5 * dy);',
    '  }',
    '  float hills = hz + 0.035 + 0.07 * fbm(vec2(p.x * 1.6 + 3.0, 1.0));',
    '  float tree = floor(p.x * 15.0);                     // firs along the ridge',
    '  hills += 0.05 * (1.0 - abs(fract(p.x * 15.0) - 0.5) * 2.0) * step(0.3, hash21(vec2(tree, 2.0))) * (0.5 + 0.5 * hash21(vec2(tree, 6.0)));',
    '  c = mix(c, vec3(0.0, 0.006, 0.012), smoothstep(hills, hills - 0.008, p.y) * smoothstep(hz - 0.012, hz, p.y));',
    '  return c;',
    '}'
  ] },

  // A sun: its face boils, its rim is pushed out by the spectrum, light streams off it.
  { id: 'corona', name: 'Corona', jp: '光環', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float px = 2.0 / uRes.y, quiet = hush();',
    '  vec2 q = rot(0.004 + 0.008 * uBass) * p * (0.972 - 0.02 * uBeat);',
    '  vec3 c = keep(prev(toUv(q)), 0.90);',
    '  float r = length(p), a = atan(p.y, p.x);',
    '  float m = abs(a) / PI;',
    '  float v = spec(0.03 + m * 0.8);',
    '  float core = 0.25 + 0.05 * uBass + 0.012 * quiet * sin(uTime * 0.8);',
    '  float rim = core + 0.02 + 0.32 * v + quiet * 0.035 * (0.5 + 0.5 * sin(m * 28.0 + uTime * 1.6)) * (0.6 + 0.4 * sin(m * 9.0 - uTime));',
    '  vec3 ink = pal(m * 0.55 + uTime * 0.04);',
    '  c = mix(c, ink, smoothstep(px * 2.5, 0.0, abs(r - rim)));                              // the rim',
    '  c = mix(c, ink, 0.10 * smoothstep(rim, core, r) * step(core, r) * (0.3 + 0.7 * v));',
    '  float ray = pow(vnoise(vec2(m * 26.0, uTime * 0.35)), 3.0) + 0.5 * pow(vnoise(vec2(m * 61.0 + 9.0, uTime * 0.6)), 4.0);',
    '  c += ink * ray * smoothstep(rim + 0.7, rim, r) * step(rim, r) * (0.012 + 0.07 * v + 0.03 * uBeat);   // light streaming off',
    '  c += vec3(1.0, 0.72, 0.38) * 0.035 * exp(-(r - core) * 8.0) * step(core, r);',
    '  float boil = 0.6 * fbm(p * 9.0 + vec2(uTime * 0.2, -uTime * 0.15)) + 0.4 * fbm(rot(1.0) * p * 17.0 - uTime * 0.25);',
    '  vec3 hot = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.97, 0.80), smoothstep(0.30, 0.68, boil));',
    '  hot *= (0.95 + 0.25 * boil + 0.45 * uBeat) * (0.72 + 0.28 * sqrt(max(1.0 - r * r / (core * core), 0.0)));',
    '  c = mix(c, hot, smoothstep(core, core - px * 3.0, r));',
    '  return c;',
    '}'
  ] },

  // Synthwave: a striped sun, mountains that follow the spectrum, a grid floor rushing in.
  { id: 'outrun', name: 'Outrun', jp: 'アウトラン', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, px = 2.0 / uRes.y;',
    '  float hz = -0.12;',
    '  vec3 c;',
    '  if (p.y > hz) {',
    '    float hh = (p.y - hz) / (1.0 - hz);',
    '    c = mix(vec3(0.55, 0.12, 0.45), vec3(0.03, 0.015, 0.12), smoothstep(0.0, 0.85, hh));',
    '    vec2 sg = p * 24.0, sh = hash22(floor(sg) + uSeed);',
    '    c += vec3(0.9, 0.85, 1.0) * step(0.86, sh.x) * smoothstep(0.10, 0.0, length(fract(sg) - 0.5 - (sh - 0.5) * 0.6)) * smoothstep(0.3, 0.8, hh) * (0.45 + 0.35 * sin(uTime * 2.5 * sh.y + sh.x * 40.0));',
    '    vec2 sc = vec2(0.0, hz + 0.30);',
    '    float sr = 0.29 + 0.05 * uBass + 0.03 * uBeat;',
    '    float d = length(p - sc);',
    '    float below = clamp((sc.y - p.y) / sr, 0.0, 1.0);',
    '    float cut = below * 0.55, sf = fract((p.y + uTime * 0.04) * 16.0), saa = 16.0 * px;',
    '    float stripe = smoothstep(cut - saa, cut + saa, sf);',
    '    float sun = smoothstep(sr, sr - px * 1.5, d) * mix(1.0, stripe, step(0.0001, below));',
    '    vec3 sunInk = mix(vec3(1.0, 0.88, 0.32), vec3(1.0, 0.22, 0.58), clamp((sc.y + sr - p.y) / (2.0 * sr), 0.0, 1.0));',
    '    c += vec3(1.0, 0.3, 0.6) * (0.30 * exp(-d * 3.2) + 0.10 * uBeat * exp(-d * 2.0));',
    '    c = mix(c, sunInk * (1.0 + 0.15 * uBeat), sun);',
    '    float x = abs(p.x) / asp;',
    '    float far = hz + 0.02 + 0.10 * fbm(vec2(p.x * 2.2 + 11.0, 0.5)) + 0.05 * x;       // a far range, in haze',
    '    c = mix(c, vec3(0.17, 0.05, 0.23), smoothstep(far + px, far - px, p.y));',
    '    float mh = hz + 0.025 + 0.32 * spec(0.05 + x * 0.6) * (0.3 + 0.7 * x) + 0.03 * x * (0.5 + 0.5 * sin(p.x * 9.0));',
    '    c = mix(c, vec3(0.05, 0.015, 0.11), smoothstep(mh + px, mh - px, p.y));',
    '    c += uC2 * (0.85 * smoothstep(px * 2.2, 0.0, abs(p.y - mh)) + 0.09 * exp(-abs(p.y - mh) * 50.0));',
    '  } else {',
    '    float dy = hz - p.y + 0.0001;',
    '    float z = 0.35 / dy;',
    '    float gx = p.x * z * 3.0;',
    '    float gz = z * 2.0 + uFlow * 1.2;',
    '    float dX = abs(fract(gx + 0.5) - 0.5);',
    '    float dZ = abs(fract(gz + 0.5) - 0.5);',
    '    float wX = z * 3.0 * px * 1.4, wZ = 0.7 / (dy * dy) * px * 1.4;',
    '    float line = max(smoothstep(wX, 0.0, dX), smoothstep(wZ, 0.0, dZ));',
    '    float halo = max(wX / (dX + wX), wZ / (dZ + wZ));',
    '    float fade = smoothstep(0.0, 0.3, dy);',
    '    vec3 lineC = mix(vec3(1.0, 0.2, 0.75), vec3(0.2, 0.9, 1.0), 0.5 + 0.5 * sin(uTime * 0.2));',
    '    c = vec3(0.035, 0.0, 0.07) + lineC * (line + 0.16 * halo * halo) * fade * (0.7 + 0.6 * uBeat);',
    '    c += vec3(1.0, 0.3, 0.6) * 0.20 * exp(-dy * 9.0);',
    '    c += vec3(1.0, 0.55, 0.35) * 0.16 * exp(-abs(p.x) * 2.6) * exp(-dy * 2.2) * (0.8 + 0.6 * uBass);    // the sun on the road',
    '  }',
    '  return c;',
    '}'
  ] },

  // Fireworks over a bay; shells go up faster when the music pushes.
  { id: 'hanabi', name: 'Fireworks', jp: '花火', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, hz = -0.66;',
    '  if (p.y < hz) {                                                     // the bay: the sky of a moment ago, upside down',
    '    float dy = hz - p.y;',
    '    vec2 m = vec2(p.x + (0.004 + 0.03 * dy) * sin(dy * 120.0 + uTime * 2.2), hz + 0.02 + dy * 4.2);',
    '    return prev(toUv(m)) * vec3(0.42, 0.46, 0.60) * (1.0 - 1.5 * dy) + vec3(0.0, 0.002, 0.008);',
    '  }',
    '  vec3 c = keep(prev(toUv(p * 0.997 + vec2(0.0, 0.0022))), 0.90);     // sparks hang in the air and sink',
    '  c = max(c, mix(vec3(0.016, 0.012, 0.055), vec3(0.0, 0.0, 0.016), uv.y));',
    '  for (int i = 0; i < 5; i++) {',
    '    float fi = float(i);',
    '    float run = uTime * 0.22 + uFlow * 0.12 + fi * 0.37;',
    '    float t = fract(run), n = floor(run);',
    '    float live = fi < 2.5 ? 1.0 : 1.0 - hush();                       // a quieter show while nothing is playing',
    '    vec2 hs = hash22(vec2(n * 3.1 + fi, fi * 7.3 + uSeed));',
    '    vec2 ctr = vec2((hs.x * 2.0 - 1.0) * asp * 0.72, 0.12 + 0.55 * hs.y);',
    '    vec3 ink = pal(hs.x * 3.0 + hs.y);',
    '    if (t < 0.15) {                                                   // the shell climbing',
    '      float up = t / 0.15;',
    '      vec2 rp = vec2(ctr.x + 0.012 * sin(up * 14.0 + fi), mix(hz, ctr.y, 1.0 - (1.0 - up) * (1.0 - up)));',
    '      float dr = length(p - rp);',
    '      c += vec3(1.0, 0.82, 0.55) * 0.5 * live * exp(-dr * dr * 5000.0);',
    '      continue;',
    '    }',
    '    float tb = (t - 0.15) / 0.85, tb0 = max(tb - 0.09, 0.0);          // now, and a moment ago (each spark draws a streak)',
    '    float size = (0.40 + 0.25 * hs.x) * (0.8 + 0.5 * uLevel + 0.2 * hs.y);',
    '    float spread = size * (1.0 - exp(-tb * 5.0)), spread0 = size * (1.0 - exp(-tb0 * 5.0));',
    '    float fall = 0.30 * tb * tb, fall0 = 0.30 * tb0 * tb0;',
    '    float glow = (1.0 - tb) * (1.0 - tb) * (1.0 - 0.6 * tb) * live;',
    '    vec2 dc = p - ctr + vec2(0.0, fall);',
    '    c += mix(ink, vec3(1.0), 0.6) * exp(-tb * 40.0) * exp(-dot(dc, dc) * 220.0) * 0.5 * live;      // the flash',
    '    if (dot(dc, dc) > (spread + 0.09) * (spread + 0.09)) continue;     // this shell is nowhere near',
    '    vec3 ink2 = pal(hs.x * 3.0 + hs.y + 0.36);                         // the heart of the shell has its own colour',
    '    for (int k = 0; k < 28; k++) {',
    '      float fk = float(k);',
    '      vec2 hk = hash22(vec2(fk * 1.7 + n * 0.37, fi * 3.3 + fk * 0.61));',
    '      float a = (fk + 0.8 * hk.x) / 28.0 * TAU;',
    '      vec2 dir = vec2(cos(a), sin(a)) * (0.18 + 0.82 * sqrt(hk.y));',
    '      vec2 pa = ctr + dir * spread - vec2(0.0, fall), ab = dir * (spread0 - spread) + vec2(0.0, fall - fall0), ap = p - pa;',
    '      float along = clamp(dot(ap, ab) / (dot(ab, ab) + 0.000001), 0.0, 1.0);',
    '      float d = length(ap - ab * along), dh = length(ap);',
    '      float tw = 0.65 + 0.35 * sin(uTime * (14.0 + 20.0 * hk.x) + fk * 2.4);',
    '      vec3 sk = mix(mix(ink, ink2, step(hk.y, 0.22)), vec3(1.0), 0.45 * glow);',
    '      c += sk * glow * tw * (exp(-d * d * 5200.0) * (1.0 - 0.8 * along) * 0.30 + exp(-dh * dh * 3600.0) * 0.22 + 0.007 * exp(-dh * 36.0));',
    '    }',
    '  }',
    '  float shore = hz + 0.012 + 0.03 * fbm(vec2(p.x * 2.4 + 5.0, 2.0));',
    '  c = mix(c, vec3(0.0, 0.0, 0.012), smoothstep(shore + 0.004, shore - 0.004, p.y));',
    '  float lx = p.x * 40.0, lh = hash21(vec2(floor(lx), 3.0));',
    '  c = max(c, mix(vec3(1.0, 0.8, 0.5), vec3(0.7, 0.85, 1.0), step(0.93, lh)) * (lh - 0.2) * step(0.74, lh) * smoothstep(0.011, 0.0, length(vec2((fract(lx) - 0.5) / 40.0, p.y - hz - 0.007))));   // a few lights along the shore',
    '  return c;',
    '}'
  ] },

  // A city at night across the water: each tower is a band of the spectrum,
  // windows flicker with the treble, roof lights jump on the beat.
  // The water shows the last picture of the town upside down, rippled and drawn
  // out into streaks, with the moon's path on it in glints.
  { id: 'city', name: 'Neon City', jp: '夜景', src: [
    'vec3 fx(vec2 uv, vec2 p){',
    '  float asp = uRes.x / uRes.y, px = 2.0 / uRes.y, water = -0.45;',
    '  vec2 mo = vec2(asp * 0.55, 0.62);                                           // the moon',
    '  if (p.y < water) {',
    '    float dy = water - p.y, sc = 1.0 + 5.0 * dy;',
    '    float wy = dy * 140.0 / sc - mod(uTime * 0.6, 97.0), row = mod(floor(wy), 97.0);   // bands of little waves, wider nearer by',
    '    float wav = (hash21(vec2(row, 3.3)) - 0.5) * 2.0 + 0.5 * sin(dy * 23.0 - uTime * 1.3 + p.x * 2.0);',
    '    vec2 m = vec2(p.x + (0.002 + 0.03 * dy) * wav, water + dy + 0.004);',
    '    vec3 r = prev(toUv(m)) * 0.22 + prev(toUv(m + vec2(0.0, 0.02))) * 0.2 + prev(toUv(m + vec2(0.0, 0.045))) * 0.18;',
    '    r += prev(toUv(m + vec2(0.0, 0.075))) * 0.16 + prev(toUv(m + vec2(0.0, 0.11))) * 0.13 + prev(toUv(m + vec2(0.0, 0.15))) * 0.11;   // drawn out into streaks',
    '    vec3 w = r * vec3(0.42, 0.48, 0.60) * (1.0 - 0.9 * dy) + vec3(0.003, 0.003, 0.010);',
    '    vec2 gq = vec2(p.x * 90.0 / sc, wy), gi = mod(floor(gq), 97.0), gf = fract(gq) - 0.5;',
    '    float glint = step(0.86, hash21(gi + mod(floor(uTime * 4.0 + hash21(gi * 0.37) * 4.0), 61.0))) * smoothstep(0.5, 0.15, length(gf * vec2(1.0, 2.2)));',
    '    float gp = (p.x - mo.x) / (0.04 + 0.3 * dy);',
    '    w += vec3(1.0, 0.95, 0.85) * glint * exp(-gp * gp);                       // the path of the moon on the water, in glints',
    '    return w;',
    '  }',
    '  float up = p.y - water;',
    '  vec3 c = mix(vec3(0.10, 0.045, 0.17), vec3(0.008, 0.008, 0.045), smoothstep(0.0, 1.1, up));',
    '  c += mix(uC2, vec3(1.0, 0.35, 0.7), 0.5) * 0.11 * exp(-up * 3.2) * (0.7 + 0.9 * uBass);      // the glow of the town on the sky',
    '  float cl = smoothstep(0.48, 0.8, fbm(vec2(p.x * 1.1 + uTime * 0.012, p.y * 3.4) + uSeed));',
    '  c += mix(vec3(0.16, 0.09, 0.22), uC2 * 0.25, 0.35) * cl * (0.25 + 0.75 * exp(-up * 1.8));   // clouds, lit from below by the town',
    '  vec2 sg = p * 26.0, sh = hash22(floor(sg) + uSeed);',
    '  c += vec3(0.8, 0.86, 1.0) * step(0.88, sh.x) * smoothstep(0.09, 0.0, length(fract(sg) - 0.5 - (sh - 0.5) * 0.6)) * smoothstep(0.3, 0.9, up) * (0.4 + 0.3 * sin(uTime * 2.0 * sh.y + sh.x * 40.0)) * (1.0 - cl);',
    '  float md = length(p - mo);',
    '  c += vec3(1.0, 0.95, 0.85) * 0.03 / (md + 0.08);',
    '  if (md < 0.11) {                                                              // its face: darker seas, a dimmer rim',
    '    vec2 mq = (p - mo) / 0.1;',
    '    float face = (0.9 + 0.1 * vnoise(mq * 3.0 + 7.0) - 0.16 * smoothstep(0.5, 0.75, vnoise(mq * 1.4 + 2.0))) * (1.0 - 0.22 * dot(mq, mq));',
    '    c = mix(c, vec3(1.0, 0.95, 0.85) * 0.95 * face, smoothstep(0.1, 0.096, md) * (1.0 - 0.6 * cl));',
    '  }',
    '  float fc = (p.x / asp * 0.5 + 0.5) * 47.0 + 3.0, fcol = floor(fc), ffr = fract(fc);       // the far side of town: lower, in haze',
    '  float ftop = 0.08 + 0.30 * hash21(vec2(fcol, 1.7)) * hash21(vec2(floor(fcol / 5.0), 4.4));',
    '  if (up < ftop && ffr > 0.07) {',
    '    c = mix(vec3(0.045, 0.035, 0.10), c, 0.25);',
    '    vec2 fw = vec2(ffr * 3.0, up * 46.0);',
    '    c += vec3(1.0, 0.82, 0.5) * 0.20 * step(0.80, hash21(floor(fw) + fcol * 7.0)) * step(0.3, fract(fw.x)) * step(0.4, fract(fw.y));',
    '  }',
    '  float n = 26.0;',
    '  float cx = (p.x / asp * 0.5 + 0.5) * n;',
    '  float col = floor(cx), fr = fract(cx);',
    '  float v = spec(0.03 + (col / n) * 0.85);',
    '  float top = 0.12 + 0.35 * hash21(vec2(col, 3.7)) + 0.55 * v;',
    '  float lft = 0.08 + 0.12 * hash21(vec2(col, 9.1));',
    '  vec3 neon = pal(hash21(vec2(col, 5.5)) + uTime * 0.02);',
    '  float tw = (0.94 - lft) * uRes.x / n, ft = (fr - lft) / (0.94 - lft);        // the tower: its width in pixels, and 0..1 across it',
    '  float hc = hash21(vec2(col, 7.7)), side = min(ft, 1.0 - ft) * tw;            // (pixels in from its sides)',
    '  float roof = top - 0.05 * step(0.55, hc) * step(0.3, abs(ft - 0.5));        // some step in at the top',
    '  float body = smoothstep(-0.5, 0.5, side) * smoothstep(0.5, -0.5, (up - roof) / px);',
    '  if (body > 0.0) {',
    '    float shade = step(ft, 0.22);                                               // the face away from the moon',
    '    vec2 wg = vec2(shade > 0.5 ? ft / 0.22 : (ft - 0.22) / 0.26, up * 30.0), wid = floor(wg), wf = fract(wg);',
    '    vec2 e = (abs(wf - vec2(0.5, 0.55)) - vec2(0.3, 0.24)) * vec2(tw * (shade > 0.5 ? 0.22 : 0.26), 1.0 / (30.0 * px));',
    '    float pane = smoothstep(0.6, -0.6, max(e.x, e.y));                         // (e: pixels outside the window)',
    '    float lit = step(0.52, hash21(wid + col * 13.0 + shade * 5.0 + mod(floor(uTime * 0.1 + hash21(wid) * 3.0), 61.0)));   // now and then a light goes on or off',
    '    lit = abs(lit - step(1.0 - 0.2 * uTreb, hash21(wid * 1.7 + col * 5.0 + mod(floor(uTime * 5.0 + hash21(wid + col) * 5.0), 61.0))));   // and with the treble some flicker',
    '    vec3 lamp = mix(vec3(1.0, 0.78, 0.42), vec3(0.62, 0.86, 1.0), step(0.68, hash21(vec2(col, 2.2))));     // warm rooms, and some cold offices',
    '    vec3 wall = mix(vec3(0.03, 0.03, 0.065), uC1 * 0.07, 0.5) * (1.0 + 0.9 * exp(-up * 5.0)) * (1.0 - 0.45 * shade);',
    '    wall += mix(lamp, uC2, 0.2) * lit * (0.55 + 0.45 * hash21(wid + col * 3.1)) * (pane + 0.1 * exp(-max(max(e.x, e.y), 0.0) * 0.7)) * (0.5 + 0.5 * v) * (1.0 - 0.4 * shade);',
    '    wall += vec3(0.45, 0.5, 0.7) * 0.06 * smoothstep(1.5, 0.0, (1.0 - ft) * tw);   // the moonlit edge',
    '    wall += neon * smoothstep(1.6, 0.0, (1.0 - ft) * tw) * step(0.72, hash21(vec2(col, 8.8))) * (0.35 + 0.5 * uMid + 0.4 * uBeat);   // a neon strip down some',
    '    wall += neon * smoothstep(0.014, 0.0, roof - up) * (0.7 + uBeat);           // the roof line',
    '    c = mix(c, wall, body);',
    '  }',
    '  c += neon * 0.2 * exp(-(up - roof) * 40.0) * (0.5 + uBeat) * smoothstep(-0.5, 1.5, side) * step(roof, up);   // and its glow',
    '  if (hc < 0.25) {                                                              // a mast, with a red light',
    '    float ax = abs(ft - 0.5) * tw, ah = top + 0.07;',
    '    c = mix(c, vec3(0.015, 0.015, 0.03), smoothstep(1.0, 0.4, ax) * step(roof, up) * step(up, ah));',
    '    vec2 dd = vec2(ax * px, up - ah);',
    '    float blink = 0.25 + 0.75 * smoothstep(0.6, 1.0, sin(uTime * 2.6 + hc * 40.0)) + uBeat;',
    '    c += vec3(1.0, 0.16, 0.1) * blink * (0.9 * exp(-dot(dd, dd) / 0.000036) + 0.25 * exp(-length(dd) * 90.0));',
    '  }',
    '  float lx = fract(p.x * 12.0 + 0.3) - 0.5;                                    // the embankment, and its lamps',
    '  vec2 ld = vec2(lx / 12.0, up - 0.014);',
    '  c = mix(c, vec3(0.012, 0.01, 0.025), smoothstep(0.010, 0.007, up));',
    '  c += vec3(1.0, 0.8, 0.5) * (0.8 * exp(-dot(ld, ld) / 0.000012) + 0.12 * exp(-length(ld) * 70.0)) + vec3(1.0, 0.6, 0.5) * 0.04 * exp(-up * 25.0);',
    '  return c;',
    '}'
  ] }
];

var VZ = {
  effect: store.get('vizEffect', 'waves'),
  auto: store.get('vizAuto', true),   // move on to the next effect every so often
  gl: null, dead: false, lost: false, isFloat: false,
  api: 0,              // 2 = WebGL 2, 1 = WebGL 1 (older graphics), 0 = none (yet)
  bad2: false,         // WebGL 2 was there but refused to set up: use WebGL 1
  forceApi: 0,         // (tests: 1 or 2)
  tries: 0, retryAt: 0, why: '', renderer: '', glErrors: 0,
  raf: 0, last: 0, t: 0, since: 0, frames: 0, ms: 0,
  vs: null, present: null, progs: {}, bad: {}, errors: [],
  tex: [null, null], fbo: [null, null], cur: 0, w: 0, h: 0, audioTex: null, audioFmt: 0, vao: null, buf: null,
  rings: [], ringAt: 0, ringData: new Float32Array(24),
  seed: Math.random() * 50, osdTimer: 0, idleTimer: 0, c1: [0.5, 0.8, 1], c2: [1, 0.8, 0.4]
};

function vzVisible() { return !!ui.vzPanel && panelOn('viz') && deckShown() && S.seen && !drawDoc().hidden; }
function vzKick() { if (!VZ.raf && vzVisible()) VZ.raf = nextFrame(vzFrame); }

function vzColors() {
  var t = themeNow(), a = hexToRgb(t.vz ? t.vz[0] : t.lcdFg), b = hexToRgb(t.vz ? t.vz[1] : t.lit);
  // a very dark lamp colour (some themes) would vanish on a black picture
  if (!t.vz && isDark(t.lit)) b = hexToRgb(t.lcdFg).map(function (v) { return Math.min(255, v + 60); });
  VZ.c1 = [a[0] / 255, a[1] / 255, a[2] / 255];
  VZ.c2 = [b[0] / 255, b[1] / 255, b[2] / 255];
}

function vzEffectAt() {
  for (var i = 0; i < EFFECTS.length; i++) if (EFFECTS[i].id === VZ.effect) return i;
  return 0;
}

function vzCompile(type, src) {
  var gl = VZ.gl, s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    var log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log || 'shader did not compile');
  }
  return s;
}
function vzProgram(fragSrc) {
  var gl = VZ.gl, p = gl.createProgram(), fs = vzCompile(gl.FRAGMENT_SHADER, VZ.api === 1 ? vzGl1(fragSrc, true) : fragSrc);
  gl.attachShader(p, VZ.vs);
  gl.attachShader(p, fs);
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    var log = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error(log || 'program did not link');
  }
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, info;
  for (i = 0; i < n; i++) {
    info = gl.getActiveUniform(p, i);
    if (info) u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
  }
  return { p: p, u: u };
}

// Get a drawing context and the things every effect shares: WebGL 2 if the
// computer offers it, else WebGL 1 (older or limited graphics). If neither
// works it tries again a few times (the browser's graphics part may just be
// restarting), and only then settles for plain 2D bars - saying why on the
// panel, with a key to try again.
var VZ_ATTRS = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };

function vzHook(c) {
  if (c._mpHooked) return;
  c._mpHooked = true;
  c.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    if (c !== ui.vzCanvas) return;
    VZ.gl = null; VZ.lost = true; VZ.progs = {}; VZ.tex = [null, null]; VZ.fbo = [null, null]; VZ.w = VZ.h = 0;
    VZ.errors.push('the graphics context was lost');
  });
  c.addEventListener('webglcontextrestored', function () { if (c === ui.vzCanvas) { VZ.lost = false; vzKick(); } });
}

// A canvas keeps the kind of context it first had: a fresh one for each new try.
function vzNewCanvas() {
  var old = ui.vzCanvas, c = h('canvas', { class: 'mpv-canvas', 'aria-hidden': 'true' });
  if (old && old.parentNode) old.parentNode.replaceChild(c, old);
  ui.vzCanvas = c;
  VZ.gl = null; VZ.api = 0; VZ.lost = false; VZ.progs = {}; VZ.tex = [null, null]; VZ.fbo = [null, null];
  VZ.w = VZ.h = 0; VZ.vs = VZ.present = VZ.audioTex = VZ.vao = VZ.buf = null;
}

function vzSetup() {
  var gl = VZ.gl, two = VZ.api === 2;
  VZ.isFloat = two && !!gl.getExtension('EXT_color_buffer_float');
  VZ.vs = vzCompile(gl.VERTEX_SHADER, two ? VZ_VERT : vzGl1(VZ_VERT, false));
  VZ.present = vzProgram(VZ_PRESENT);
  if (two) { VZ.vao = gl.createVertexArray(); gl.bindVertexArray(VZ.vao); }
  VZ.buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, VZ.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  VZ.audioFmt = two ? gl.RED : gl.LUMINANCE;
  VZ.audioTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, VZ.audioTex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, two ? gl.R8 : gl.LUMINANCE, 512, 4, 0, VZ.audioFmt, gl.UNSIGNED_BYTE, AU.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  var err = gl.getError();
  if (err) throw new Error('graphics error 0x' + err.toString(16) + ' while setting up');
  var d = gl.getExtension('WEBGL_debug_renderer_info');
  VZ.renderer = String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '').slice(0, 120);
}

function vzStart() {
  if (VZ.gl) return true;
  if (VZ.dead || VZ.lost) return false;
  var now = performance.now();
  if (now < VZ.retryAt) return false;
  var apis = VZ.forceApi ? [VZ.forceApi] : VZ.bad2 ? [1] : [2, 1], k, api, gl;
  for (k = 0; k < apis.length; k++) {
    api = apis[k];
    gl = null;
    vzHook(ui.vzCanvas);
    try { gl = ui.vzCanvas.getContext(api === 2 ? 'webgl2' : 'webgl', VZ_ATTRS); }
    catch (e) { VZ.errors.push('WebGL ' + api + ': ' + errText(e)); }
    if (!gl) { if (VZ.errors.length < 40) VZ.errors.push('WebGL ' + api + ' is not available'); continue; }
    VZ.gl = gl;
    VZ.api = api;
    try {
      vzSetup();
      VZ.tries = 0;
      VZ.progs = {};
      VZ.w = VZ.h = 0;
      dlog('visualizer: WebGL ' + api + ', ' + VZ.renderer);
      vzNote();
      return true;
    } catch (e) {
      VZ.errors.push('setting up WebGL ' + api + ': ' + errText(e));
      if (api === 2) VZ.bad2 = true;
      vzNewCanvas();
    }
  }
  if (++VZ.tries >= 4) {
    vzGiveUp(VZ.errors.some(function (x) { return /setting up/.test(x); })
      ? 'the graphics card refused the effects (' + VZ.errors[VZ.errors.length - 1].slice(0, 90) + ')'
      : 'the browser is not letting this page use the graphics card. In the browser\'s settings (System), turn on "Use graphics acceleration when available", then restart Music Player.');
    return false;
  }
  VZ.retryAt = now + 2500 * VZ.tries;
  return false;
}

// Settle for plain 2D bars, and say why on the panel.
function vzGiveUp(why) {
  VZ.dead = true;
  VZ.why = why;
  dlog('visualizer: ' + why + ' | ' + VZ.errors.slice(-4).join(' | '));
  try { console.warn('Music Player visualizer: ' + why, VZ.errors); } catch (e) {}
  vzNewCanvas();                       // (a canvas that had a WebGL context cannot draw in 2D)
  vzNote();
}

// Start again from scratch (the TRY AGAIN key).
function vzRetry() {
  VZ.dead = false; VZ.tries = 0; VZ.retryAt = 0; VZ.bad2 = false; VZ.bad = {}; VZ.errors = []; VZ.why = ''; VZ.glErrors = 0;
  vzNewCanvas();
  vzNote();
  vzKick();
}

// What the panel says about the graphics: a line on the picture when only the
// plain bars can be drawn, and the details at the bottom of the effects list.
function vzNote() {
  if (ui.vzNote) {
    ui.vzNoteText.textContent = VZ.dead ? 'PLAIN BARS ONLY: ' + VZ.why : '';
    ui.vzNote.hidden = !VZ.dead;
  }
  if (ui.vzInfo) {
    var bad = EFFECTS.filter(function (fx) { return VZ.bad[fx.id]; }).length;
    ui.vzInfo.textContent = VZ.dead ? 'Graphics: not available - ' + VZ.why
      : VZ.api ? 'Graphics: WebGL ' + VZ.api + (VZ.renderer ? '  ·  ' + VZ.renderer : '') + (bad ? '  ·  ' + bad + ' effect(s) could not start here' : '')
      : 'Graphics: starting...';
  }
  vzMenuSync();
}

// The two pictures the effects paint into in turn.
function vzTargets(w, h) {
  var gl = VZ.gl, i, t;
  for (i = 0; i < 2; i++) {
    if (VZ.tex[i]) gl.deleteTexture(VZ.tex[i]);
    if (!VZ.fbo[i]) VZ.fbo[i] = gl.createFramebuffer();
    t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (VZ.isFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, VZ.api === 2 ? gl.RGBA8 : gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // (WebGL 1 only allows clamping on pictures whose sides are not powers of two)
    var wrap = VZ.api === 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.bindFramebuffer(gl.FRAMEBUFFER, VZ.fbo[i]);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    VZ.tex[i] = t;
    if (VZ.isFloat && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      VZ.isFloat = false;                 // no high-precision pictures here: use ordinary ones
      vzTargets(w, h);
      return;
    }
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  VZ.w = w; VZ.h = h; VZ.cur = 0;
}

function vzProgFor(fx) {
  if (VZ.progs[fx.id]) return VZ.progs[fx.id];
  if (VZ.bad[fx.id]) return null;
  try {
    VZ.progs[fx.id] = vzProgram(VZ_HEAD + fx.src.join('\n') + VZ_MAIN);
  } catch (e) {
    VZ.bad[fx.id] = String(e && e.message || e).replace(/\s+/g, ' ').slice(0, 300) || 'could not start';
    VZ.errors.push(fx.id + ': ' + VZ.bad[fx.id]);
    dlog('visualizer: effect ' + fx.id + ' could not start: ' + VZ.bad[fx.id]);
    vzNote();
    return null;
  }
  return VZ.progs[fx.id];
}

function vzFrame(now) {
  VZ.raf = 0;
  if (!vzVisible()) return;
  VZ.raf = nextFrame(vzFrame);
  if (now - VZ.last < (S.state === 'play' ? 11.5 : 30)) return;     // 60 to 85 pictures a second, however fast the screen is (about 30 with nothing playing)
  var dt = VZ.last ? Math.min(0.1, (now - VZ.last) / 1000) : 0.016;
  VZ.last = now;
  VZ.t += dt;
  VZ.since += dt;

  if (S.state === 'play') auWant(now);
  auFrame(now);

  // ripples: one per beat, or a slow drip when nothing is playing
  if (AU.hit || VZ.t - VZ.ringAt > (AU.mode === 'idle' ? 2.6 : 1.4)) {
    VZ.ringAt = VZ.t;
    VZ.rings.push({ x: (Math.random() * 2 - 1) * 0.8, y: (Math.random() * 2 - 1) * 0.7, t: VZ.t, s: AU.hit ? 0.8 + 0.5 * AU.bass : 0.45 });
    if (VZ.rings.length > 6) VZ.rings.shift();
  }
  // on AUTO: move on after a while, on a beat if one comes along
  if (VZ.auto && ui.vzMenu.hidden && VZ.since > 34 && (AU.hit || VZ.since > 42)) vzStep(1, true);

  var t0 = performance.now();
  if (vzStart()) vzDraw(); else if (VZ.dead) vzDraw2d();
  VZ.ms += (performance.now() - t0 - VZ.ms) * 0.1;
  VZ.frames++;
}

function vzSize() {
  var box = ui.vzScreen, cw = box.clientWidth, ch = box.clientHeight;
  if (cw < 8 || ch < 8) return null;
  var k = Math.min(drawWin().devicePixelRatio || 1, 1.5);
  var w = Math.round(cw * k), h = Math.round(ch * k), over = (w * h) / 1400000;
  if (over > 1) { k = 1 / Math.sqrt(over); w = Math.round(w * k); h = Math.round(h * k); }
  var c = ui.vzCanvas;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return [w, h];
}

function vzDraw() {
  var gl = VZ.gl, size = vzSize(), fx, pr, tries = 0, u, i, r;
  if (!size) return;
  if (VZ.w !== size[0] || VZ.h !== size[1]) vzTargets(size[0], size[1]);

  fx = EFFECTS[vzEffectAt()];
  pr = vzProgFor(fx);
  while (!pr && ++tries <= EFFECTS.length) {            // an effect this card refuses: move on
    VZ.effect = EFFECTS[(vzEffectAt() + 1) % EFFECTS.length].id;
    fx = EFFECTS[vzEffectAt()];
    pr = vzProgFor(fx);
  }
  if (!pr) {
    if (VZ.api === 2 && !VZ.forceApi) {                  // perhaps they run in the older mode
      VZ.bad2 = true; VZ.bad = {};
      VZ.errors.push('no effect started with WebGL 2: trying WebGL 1');
      vzNewCanvas();
      return;
    }
    vzGiveUp('none of the effects could start on this graphics card (' + String(VZ.errors[VZ.errors.length - 1] || '').slice(0, 90) + ')');
    return;
  }

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, VZ.audioTex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 4, VZ.audioFmt, gl.UNSIGNED_BYTE, AU.tex);

  var src = VZ.cur, dst = 1 - src;
  gl.bindFramebuffer(gl.FRAMEBUFFER, VZ.fbo[dst]);
  gl.viewport(0, 0, VZ.w, VZ.h);
  gl.useProgram(pr.p);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, VZ.tex[src]);
  u = pr.u;
  if (u.uPrev) gl.uniform1i(u.uPrev, 0);
  if (u.uAudio) gl.uniform1i(u.uAudio, 1);
  if (u.uRes) gl.uniform2f(u.uRes, VZ.w, VZ.h);
  if (u.uTime) gl.uniform1f(u.uTime, VZ.t);
  if (u.uBass) gl.uniform1f(u.uBass, AU.bass);
  if (u.uMid) gl.uniform1f(u.uMid, AU.mid);
  if (u.uTreb) gl.uniform1f(u.uTreb, AU.treb);
  if (u.uLevel) gl.uniform1f(u.uLevel, AU.level);
  if (u.uBeat) gl.uniform1f(u.uBeat, AU.beat);
  if (u.uFlow) gl.uniform1f(u.uFlow, AU.flow % 4096);
  if (u.uSeed) gl.uniform1f(u.uSeed, VZ.seed);
  if (u.uC1) gl.uniform3f(u.uC1, VZ.c1[0], VZ.c1[1], VZ.c1[2]);
  if (u.uC2) gl.uniform3f(u.uC2, VZ.c2[0], VZ.c2[1], VZ.c2[2]);
  if (u.uRing) {
    for (i = 0; i < 6; i++) {
      r = VZ.rings[i];
      VZ.ringData[i * 4] = r ? r.x * VZ.w / VZ.h : 0;
      VZ.ringData[i * 4 + 1] = r ? r.y : 0;
      VZ.ringData[i * 4 + 2] = r ? VZ.t - r.t : 0;
      VZ.ringData[i * 4 + 3] = r && VZ.t - r.t < 7 ? r.s : 0;
    }
    gl.uniform4fv(u.uRing, VZ.ringData);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, VZ.w, VZ.h);
  gl.useProgram(VZ.present.p);
  gl.bindTexture(gl.TEXTURE_2D, VZ.tex[dst]);
  if (VZ.present.u.uTex) gl.uniform1i(VZ.present.u.uTex, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  VZ.cur = dst;

  // Now and then: did the graphics card complain? Three times in a row and
  // this effect is put aside (and if that leaves none, the older mode or the
  // plain bars take over, saying why).
  if (VZ.frames % 30 === 0) {
    var err = gl.getError();
    if (!err) { VZ.glErrors = 0; return; }
    VZ.errors.push(fx.id + ': graphics error 0x' + err.toString(16) + ' while drawing');
    if (++VZ.glErrors >= 3) {
      VZ.glErrors = 0;
      VZ.bad[fx.id] = 'graphics error 0x' + err.toString(16) + ' while drawing';
      delete VZ.progs[fx.id];
      vzNote();
    }
  }
}

// Without WebGL: plain bars and a scope line.
function vzDraw2d() {
  var size = vzSize(), c = ui.vzCanvas, g, i, w, h, n = 48, t = themeNow();
  if (!size) return;
  try { g = c.getContext('2d'); } catch (e) { return; }
  if (!g) return;
  w = size[0]; h = size[1];
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.fillStyle = t.lcdFg;
  for (i = 0; i < n; i++) {
    var v = AU.spec[4 + Math.floor(i * 240 / n)], bh = Math.round(v * h * 0.8);
    g.fillRect(Math.round(i * w / n) + 1, h - bh, Math.max(1, Math.floor(w / n) - 2), bh);
  }
  g.strokeStyle = '#fff';
  g.lineWidth = Math.max(1, h / 300);
  g.beginPath();
  for (i = 0; i < 512; i++) {
    var y = h * 0.3 - AU.waveL[i] * h * 0.22;
    if (i) g.lineTo(i * w / 511, y); else g.moveTo(0, y);
  }
  g.stroke();
}

// ---- visualizer: choosing effects, messages on the picture ----
function vzSet(id, byUser) {
  var fx = null, i;
  for (i = 0; i < EFFECTS.length; i++) if (EFFECTS[i].id === id) fx = EFFECTS[i];
  if (!fx) return;
  // say so, rather than seeming to ignore the choice
  if (VZ.dead) { vzOsd(fx.jp, 'EFFECTS CANNOT RUN HERE - SEE THE NOTE ON THE PICTURE'); return; }
  if (VZ.bad[id]) { vzOsd(fx.jp, fx.name.toUpperCase() + ' CANNOT RUN ON THIS COMPUTER'); return; }
  VZ.effect = id;
  VZ.since = 0;
  if (byUser) store.set('vizEffect', id);
  vzOsd(fx.jp, fx.name.toUpperCase());
  vzMenuSync();
  vzKick();
}
function vzStep(d, auto) {
  var n = EFFECTS.length, i = vzEffectAt(), tries = 0;
  do { i = (i + d + n) % n; } while (VZ.bad[EFFECTS[i].id] && ++tries < n);
  vzSet(EFFECTS[i].id, !auto);
}
function vzSetAuto(on, keep) {
  VZ.auto = !!on;
  VZ.since = 0;
  if (keep !== false) store.set('vizAuto', VZ.auto);
  if (ui.vzAuto) {
    ui.vzAuto.setAttribute('data-on', VZ.auto ? '1' : '0');
    ui.vzAuto.setAttribute('aria-pressed', VZ.auto ? 'true' : 'false');
  }
}
function vzOsd(ja, en) {
  if (!ui.vzOsd) return;
  ui.vzOsdJp.textContent = ja || '';
  ui.vzOsdEn.textContent = en || '';
  ui.vzOsd.setAttribute('data-show', '1');
  clearTimeout(VZ.osdTimer);
  VZ.osdTimer = setTimeout(function () { ui.vzOsd.setAttribute('data-show', '0'); }, 2600);
}
// in the big view, name the song when it changes
function vzSongOsd() {
  if (!S.vizBig || !panelOn('viz')) return;
  var info = itemInfo(nowItem());
  if (info.id) vzOsd('♪', (info.artist ? info.artist + ' - ' : '') + info.title);
}
function vzMenuSync() {
  if (!ui.vzMenu) return;
  var items = ui.vzMenu.querySelectorAll('[data-effect]'), i, id;
  for (i = 0; i < items.length; i++) {
    id = items[i].getAttribute('data-effect');
    items[i].setAttribute('aria-pressed', id === VZ.effect && !VZ.dead ? 'true' : 'false');
    if (VZ.bad[id] || VZ.dead) { items[i].setAttribute('data-bad', '1'); items[i].title = 'Cannot run on this computer: ' + (VZ.bad[id] || VZ.why); }
    else { items[i].removeAttribute('data-bad'); items[i].removeAttribute('title'); }
  }
}
function vzMenu(open) {
  if (!ui.vzMenu) return;
  var doc = ui.vzMenu.ownerDocument, back = !open && ui.vzMenu.contains(doc.activeElement), key;
  ui.vzMenu.hidden = !open;
  if (open) vzMenuSync();
  // from the keyboard: the effect that is on is the one the arrows start at;
  // closed again, the key that opened it has the focus
  if (open && byKey()) key = ui.vzMenu.querySelector('[aria-pressed="true"]') || ui.vzMenu.querySelector('.mpv-item');
  else if (back) key = ui.vzPanel.querySelector('[data-act="vizlist"]');
  if (key) key.focus();
}
// LIVE = drawing the real sound, DEMO = the built-in tune stands in
function vzStatus() {
  if (!ui.vzSrc) return;
  var m = AU.mode, ts = AU.tapState, failed = ts.lastIndexOf('failed', 0) === 0;
  ui.vzSrc.textContent = m === 'live' ? 'LIVE' : m === 'demo' ? 'DEMO' : '';
  ui.vzSrc.setAttribute('data-s', m);
  ui.vzSrc.title = m === 'live' ? 'Moving with the sound the app is playing'
    : m === 'demo' ? 'The app cannot hear the music right now' + (failed ? ' (' + ts + ')' : '') + ', so a built-in animation is shown'
    : '';
  vzHintSync();
}

// Mac: the visualizer hears the music once the extension has been invoked on
// the tab (its button in the toolbar; see background.js). Until then it says
// so on the picture, over the built-in tune.
function vzHintSync() {
  if (!ui.vzHint) return;
  var m = AU.mode, ts = AU.tapState, why = '';
  if (HOST_KIND === 'mac' && m === 'demo' && !VZ.hintOff) {
    if (ts === 'click') why = 'DEMO BEAT - to make it follow your music, click the Music Player button in the browser toolbar ' +
      '(puzzle-piece menu if not pinned) while Apple Music is the tab in front. Once per visit.';
    else if (ts === 'busy') why = 'DEMO BEAT - it is listening to Apple Music in another tab; only one tab can be heard at a time.';
    else if (ts.lastIndexOf('failed', 0) === 0) why = 'DEMO BEAT - listening to the music did not work (' + ts.slice(7) + '). ' +
      'Click the Music Player button in the browser toolbar to try again.';
  }
  ui.vzHintText.textContent = why;
  ui.vzHint.title = why;
  ui.vzHint.hidden = !why;
  if (why) ui.vzSrc.title = why;
}
// big view: the strip of keys hides while the mouse rests
function vzIdle(idle) {
  if (!ui.vzPanel) return;
  clearTimeout(VZ.idleTimer);
  ui.vzPanel.setAttribute('data-idle', idle ? '1' : '0');
  if (!idle && S.vizBig) VZ.idleTimer = setTimeout(function () { if (S.vizBig && ui.vzMenu.hidden) vzIdle(true); }, 2600);
}
function setVizBig(on) {
  on = !!on && deckShown();
  if (on && !S.showViz) setPanel('viz', true);
  if (on && !panelOn('viz')) { FIT.back = FIT.peek; fitPeek('viz'); }     // (folded, in a small window)
  S.vizBig = on;
  syncPanels();
  if (!on && FIT.back != null) { fitPeek(FIT.back); FIT.back = null; }
  vzIdle(false);
  if (on) vzSongOsd();
  lyBigLine();
  vzKick();
}

// ============================================================================
// Lyrics
// Apple's own lyrics for the song that is playing, fetched the way Apple's
// page does. Most come timed line by line, many word by word; Japanese (and
// other non-Latin) songs can also carry a romanised reading and an English
// translation.
// ============================================================================

// ---- a precise clock for the current song ----
// The player only reports whole seconds. The <audio> element underneath knows
// the exact position, but on its own timeline (songs can be joined end to
// end), so the offset between the two is measured: at the moment the player's
// seconds tick over, the true position is that second minus a half (it rounds).
var CK = { el: null, off: 0, have: false, lastT: -1, hist: [] };
function mediaEl() {
  if (!CK.el || !CK.el.isConnected) CK.el = document.getElementById('apple-music-player');
  return CK.el;
}
function clockSample() {
  var m = S.music, el = mediaEl(), T, e;
  if (!m || !el) return;
  try { T = m.currentPlaybackTime; e = el.currentTime; } catch (x) { return; }
  if (typeof T !== 'number' || typeof e !== 'number' || isNaN(e)) return;
  if (!CK.have) { CK.hist = []; CK.off = e - T; }
  if (T === CK.lastT + 1 && !el.paused) {
    CK.hist.push(e - (T - 0.5));
    if (CK.hist.length > 6) CK.hist.shift();
    CK.off = Math.min.apply(null, CK.hist);       // the tick is noticed a little late, never early
    CK.have = true;
  }
  CK.lastT = T;
}
function songTime() {
  var m = S.music, el = mediaEl(), t = 0;
  try { t = (m && m.currentPlaybackTime) || 0; } catch (x) {}
  if (!el) return t;
  var p = el.currentTime - CK.off;
  return Math.abs(p - t) < 1.6 ? p : t;           // never far from what the player says
}

var LY = {
  roma: store.get('lyrRoma', true),     // show the romanised reading when there is one
  trans: store.get('lyrTrans', true),   // show the translation when there is one
  key: '',              // id of the song the panel is showing
  state: 'idle',        // idle | empty (nothing playing) | loading | ready | none | error
  data: null,           // {lines, synced, hasRo, hasTr, writers, lang}
  cache: {}, cached: [],
  token: 0, rows: [], active: -1, raf: 0, last: 0, userAt: -1e9,
  drawn: null, at: -1   // the lyrics last followed, and the place in the song they were drawn for
};

function lyVisible() { return !!ui.lyPanel && panelOn('lyr') && deckShown(); }
// The lyrics follow the song while it plays. Paused, a single look does: one
// more only when the lines are new or the music was moved (a seek) - this is
// asked every second (the safety net) and at every move of the music.
function lyKick() {
  if (LY.raf || !lyVisible() || !S.seen || !LY.data || !LY.data.synced || drawDoc().hidden) return;
  if (S.state !== 'play' && LY.drawn === LY.data && LY.at === lyTime()) return;
  LY.raf = nextFrame(lyFrame);
}
// the place in the song the lyrics are drawn for
// (LY.testTime: a made-up position, so the following can be checked without playing)
function lyTime() { return (typeof LY.testTime === 'number' ? LY.testTime : songTime()) + 0.06; }

function ttTime(s) {                    // "5.932", "1:21.726", "1:02:03.5" -> seconds
  if (!s) return -1;
  var parts = String(s).split(':'), t = 0, i;
  for (i = 0; i < parts.length; i++) t = t * 60 + (parseFloat(parts[i]) || 0);
  return t;
}

// Apple sends lyrics as TTML (an XML subtitle format).
function parseTtml(xml) {
  var doc;
  try { doc = new DOMParser().parseFromString(xml, 'text/xml'); } catch (e) { return null; }
  if (!doc || !doc.documentElement || doc.getElementsByTagName('parsererror').length) return null;
  var root = doc.documentElement, timing = root.getAttribute('itunes:timing') || '';
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i], i); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  // translations and romanised readings, by line key
  var tr = {}, ro = {};
  each(doc.getElementsByTagName('translation'), function (t) {
    each(t.getElementsByTagName('text'), function (x) { tr[x.getAttribute('for')] = clean(x.textContent); });
  });
  each(doc.getElementsByTagName('transliteration'), function (t) {
    each(t.getElementsByTagName('text'), function (x) { ro[x.getAttribute('for')] = clean(x.textContent); });
  });

  var lines = [], firstAgent = '', hasRo = false, hasTr = false;
  each(doc.getElementsByTagName('p'), function (p) {
    var parts = [], text = '';
    (function walk(node, bg) {
      each(node.childNodes, function (ch) {
        if (ch.nodeType === 3) {
          var s = ch.data.replace(/\s+/g, ' ');
          if (s) { parts.push({ t: s, b: -1, e: -1, bg: bg }); text += s; }
          return;
        }
        if (ch.nodeType !== 1) return;
        var b = ch.getAttribute('begin');
        if (b && !ch.getElementsByTagName('span').length) {
          parts.push({ t: ch.textContent, b: ttTime(b), e: ttTime(ch.getAttribute('end')), bg: bg });
          text += ch.textContent;
        } else {
          walk(ch, bg || ch.getAttribute('ttm:role') === 'x-bg');
        }
      });
    })(p, false);
    text = clean(text);
    if (!text) return;
    var key = p.getAttribute('itunes:key') || '', agent = p.getAttribute('ttm:agent') || '';
    if (agent && !firstAgent) firstAgent = agent;
    var same = function (a) { return a.toLowerCase() === text.toLowerCase(); };
    var ln = {
      b: ttTime(p.getAttribute('begin')), e: ttTime(p.getAttribute('end')), t: text,
      parts: parts.some(function (x) { return x.b >= 0; }) ? parts : null,
      ro: ro[key] && !same(ro[key]) ? ro[key] : '',
      tr: tr[key] && !same(tr[key]) ? tr[key] : '',
      side: agent && agent !== firstAgent && agent !== 'v1000' ? 'r' : ''     // a second singer sits on the right
    };
    if (ln.ro) hasRo = true;
    if (ln.tr) hasTr = true;
    lines.push(ln);
  });
  if (!lines.length) return null;
  var synced = timing !== 'None' && lines.every(function (l) { return l.b >= 0; });

  // a row of dots for the intro and for long stretches without words
  var out = [], prevEnd = 0;
  lines.forEach(function (l, i) {
    if (synced && l.b - prevEnd > (i === 0 ? 4 : 8))
      out.push({ b: i === 0 ? 0 : prevEnd + 0.5, e: l.b, t: '', gap: true, parts: null, ro: '', tr: '', side: '' });
    out.push(l);
    prevEnd = Math.max(l.b, l.e);
  });

  var writers = [];
  each(doc.getElementsByTagName('songwriter'), function (w) { var s = clean(w.textContent); if (s) writers.push(s); });
  return { lines: out, synced: synced, hasRo: hasRo, hasTr: hasTr, writers: writers, lang: root.getAttribute('xml:lang') || '' };
}

function lyFetch(cid) {
  var sf = 'us';
  try { sf = S.music.storefrontId || 'us'; } catch (e) {}
  var q = { 'l[lyrics]': 'en-US', 'l[script]': 'en-Latn', extend: 'ttmlLocalizations' };
  function get(kind) {
    return api('/v1/catalog/' + sf + '/songs/' + cid + '/' + kind, q).then(function (d) {
      var a = d && d.data && d.data[0] && d.data[0].attributes;
      var xml = a && (a.ttmlLocalizations || a.ttml);
      return xml ? parseTtml(xml) : null;
    });
  }
  // word-by-word first; songs that only have line timing (or none) answer the plain request
  return get('syllable-lyrics').then(function (r) { return r || get('lyrics'); }, function () { return get('lyrics'); });
}

function lyMsg(big, small, key) {
  LY.data = null;
  LY.rows = [];
  LY.active = -1;
  ui.lyBody.replaceChildren(h('div', { class: 'mpl-msg' }, h('div', { class: 'big', text: big }), small ? h('div', { text: small }) : null, key || null));
  ui.lyBody.scrollTop = 0;
  ui.lyPanel.setAttribute('data-synced', '0');
  ui.lyRo.hidden = ui.lyTr.hidden = true;
  lyBigLine();
}
function lyNone() {
  LY.state = 'none';
  lyMsg('NO LYRICS FOR THIS SONG', '歌詞なし');
}

// Show the lyrics of the song that is playing (fetching them if need be).
function lyRefresh(force) {
  if (!ui.lyPanel || LY.hold) return;          // (LY.hold, LY.testItem: for tests)
  // not on screen: a forced refresh (signed in, say) is done when it is shown again
  if (!lyVisible()) { if (force) LY.state = 'idle'; return; }
  var it = LY.testItem || nowItem(), info = itemInfo(it);
  if (!it) {
    if (LY.state === 'empty') return;
    LY.key = ''; LY.state = 'empty'; LY.token++;
    lyMsg('NOTHING PLAYING', 'Lyrics show up here when a song with lyrics plays.');
    return;
  }
  if (!force && LY.key === info.id && LY.state !== 'idle') return;
  LY.key = info.id;
  LY.token++;
  if (!authorized()) { LY.state = 'none'; lyMsg('SIGN IN TO SEE LYRICS', 'Lyrics come with an Apple Music subscription.'); return; }
  var cid = info.cid || (/^\d+$/.test(info.id) ? info.id : ''), has = null;
  try { has = it.attributes.hasLyrics; } catch (e) {}
  if (!cid || has === false) { lyNone(); return; }
  if (LY.cache[cid] !== undefined) { if (LY.cache[cid]) lyShow(LY.cache[cid]); else lyNone(); return; }

  LY.state = 'loading';
  lyMsg('LOADING LYRICS', '読込中');
  var tok = LY.token;
  lyFetch(cid).then(function (data) {
    LY.cache[cid] = data || null;
    LY.cached.push(cid);
    if (LY.cached.length > 40) delete LY.cache[LY.cached.shift()];
    if (tok !== LY.token) return;
    if (data) lyShow(data); else lyNone();
  }, function (e) {
    if (tok !== LY.token) return;
    if (/40[34]|not found|no related/i.test(errText(e))) { lyNone(); return; }
    // a network hiccup: ask again by itself, twice, before giving up
    if (LY.triesFor !== cid) { LY.triesFor = cid; LY.tries = 0; }
    if (++LY.tries < 3) {
      setTimeout(function () { if (tok === LY.token) lyRefresh(true); }, 4000 * LY.tries);
      return;
    }
    LY.state = 'error';
    lyMsg('COULD NOT LOAD LYRICS', errText(e), textKey('lyrretry', 'TRY AGAIN', null, 'Ask for the lyrics again'));
  });
}

function lyShow(data) {
  LY.data = data;
  LY.state = 'ready';
  LY.active = -1;
  LY.rows = [];
  LY.drawn = null;                    // (new lines: none of them lit yet, also while paused)
  var frag = document.createDocumentFragment();
  data.lines.forEach(function (ln, i) {
    var t = h('div', { class: 'mpl-t' }), words = null;
    if (ln.gap) { t.appendChild(h('i')); t.appendChild(h('i')); t.appendChild(h('i')); }
    else if (ln.parts) {
      words = [];
      ln.parts.forEach(function (x) {
        if (x.b < 0) { t.appendChild(document.createTextNode(x.t)); return; }
        var w = h('span', { class: x.bg ? 'w bg' : 'w', text: x.t });
        t.appendChild(w);
        words.push({ el: w, b: x.b, e: Math.max(x.e, x.b + 0.05), p: -1 });
      });
    } else t.textContent = ln.t;
    var row = h('div', { class: 'mpl-line', 'data-i': String(i), 'data-gap': ln.gap ? '1' : null, 'data-side': ln.side || null, lang: data.lang || null },
      t, ln.ro ? h('div', { class: 'mpl-ro', lang: 'en', text: ln.ro }) : null, ln.tr ? h('div', { class: 'mpl-tr', lang: 'en', text: ln.tr }) : null);
    row._w = words;
    frag.appendChild(row);
    LY.rows.push(row);
  });
  if (data.writers.length) frag.appendChild(h('div', { class: 'mpl-credit', text: 'Written by ' + data.writers.join(', ') }));
  if (!data.synced) frag.appendChild(h('div', { class: 'mpl-credit', text: 'These lyrics are not timed, so they do not follow the song.' }));
  ui.lyBody.replaceChildren(frag);
  ui.lyBody.scrollTop = 0;
  ui.lyPanel.setAttribute('data-synced', data.synced ? '1' : '0');
  ui.lyRo.hidden = !data.hasRo;
  ui.lyTr.hidden = !data.hasTr;
  lySyncKeys();
  lyBigLine();                        // (the big view may still show the previous song's line)
  LY.userAt = -1e9;
  lyKick();
}

function lySyncKeys() {
  if (!ui.lyPanel) return;
  ui.lyPanel.setAttribute('data-roma', LY.roma ? '1' : '0');
  ui.lyPanel.setAttribute('data-trans', LY.trans ? '1' : '0');
  [[ui.lyRo, LY.roma], [ui.lyTr, LY.trans]].forEach(function (x) {
    x[0].setAttribute('data-on', x[1] ? '1' : '0');
    x[0].setAttribute('aria-pressed', x[1] ? 'true' : 'false');
  });
}

// Follow the song: light the line being sung, fill its words, keep it in view.
function lyFrame(now) {
  LY.raf = 0;
  if (!lyVisible() || !S.seen || !LY.data || !LY.data.synced || drawDoc().hidden) return;
  // (about 33 looks a second while the music plays; paused, this one: see lyKick)
  if (S.state === 'play') {
    LY.raf = nextFrame(lyFrame);
    if (now - LY.last < 30) return;
  }
  LY.last = now;
  clockSample();
  var L = LY.data.lines, t = lyTime(), i = LY.active, lo, hi, mid;
  LY.drawn = LY.data;
  LY.at = t;
  if (i < 0 || i >= L.length || t < L[i].b || (i + 1 < L.length && t >= L[i + 1].b)) {
    lo = 0; hi = L.length - 1; i = -1;
    while (lo <= hi) { mid = (lo + hi) >> 1; if (L[mid].b <= t) { i = mid; lo = mid + 1; } else hi = mid - 1; }
  }
  // past the end of the last line: the outro, nothing is being sung
  if (i === L.length - 1 && !L[i].gap && L[i].e > L[i].b && t > L[i].e + 0.5) i = -1;
  if (i !== LY.active) lySetActive(i, now);
  var row = i >= 0 ? LY.rows[i] : null, ws = row && row._w, k, w, p;
  if (ws) {
    for (k = 0; k < ws.length; k++) {
      w = ws[k];
      p = t >= w.e ? 1 : t <= w.b ? 0 : (t - w.b) / (w.e - w.b);
      if (p !== w.p) { w.p = p; w.el.style.setProperty('--p', p.toFixed(3)); }
    }
  }
}

function lySetActive(i, now) {
  var old = LY.rows[LY.active], row = i >= 0 ? LY.rows[i] : null;
  if (old) old.removeAttribute('data-on');
  LY.active = i;
  if (row) {
    row.setAttribute('data-on', '1');
    // leave the list alone for a moment after the listener scrolled it themselves
    if (now - LY.userAt > 3500) {
      var body = ui.lyBody, top = row.offsetTop - (body.clientHeight - row.offsetHeight) * 0.36;
      try { body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { body.scrollTop = Math.max(0, top); }
    }
  }
  lyBigLine();
}

// The line being sung, laid over the big visualizer.
function lyBigLine() {
  if (!ui.vzLyric) return;
  var ln = S.vizBig && (panelOn('lyr') || S.showLyr) && LY.data && LY.data.synced && LY.active >= 0 ? LY.data.lines[LY.active] : null;
  if (!ln || ln.gap) { ui.vzLyric.setAttribute('data-show', '0'); return; }
  ui.vzLyricT.textContent = ln.t;
  ui.vzLyricS.textContent = (LY.roma && ln.ro) || (LY.trans && ln.tr) || '';
  ui.vzLyric.setAttribute('data-show', '1');
}

function onLyricsClick(e) {
  var key = e.target.closest && e.target.closest('[data-act]');
  if (key) { onActClick(e); return; }
  var row = e.target.closest && e.target.closest('.mpl-line');
  if (!row || !LY.data || !LY.data.synced) return;
  var ln = LY.data.lines[+row.getAttribute('data-i')];
  if (!ln || ln.gap) return;
  LY.userAt = -1e9;
  call('seekToTime', Math.max(0, ln.b + 0.01));
}

// ============================================================================
// Library data. Everything comes from the page's MusicKit instance
// (music.api.music), i.e. the same requests Apple's own pages make. Results
// are kept in memory, and the big lists are also saved locally so the next
// start shows them at once and refreshes them in the background.
// ============================================================================
var DB = {
  playlists: null,      // [{id, n, art}]
  recent: null,         // [{id, kind, n, a, art}]
  albums: null,         // [{id, kind:'album', n, a, art, tc}]
  artists: null,        // [{id, n}]
  songs: [],            // [{id, cid, n, a, al, d, art, tn}] - may have holes while loading
  songsTotal: -1,
  songsState: 'idle',   // idle | loading | done
  songsErr: null,       // what went wrong the last time they were loaded
  tracks: {},           // 'playlist:<id>' / 'album:<id>' -> songs
  artistAlbums: {},     // artist id -> albums
  kept: {},             // 'c.songs' / 'c.albums' / 'c.artists' -> the list as the saved copy holds it (keepList)
  busy: {}
};

function api(path, params) {
  var m = S.music;
  if (!m || !m.api || typeof m.api.music !== 'function') return Promise.reject(new Error('player not ready'));
  return m.api.music(path, params || {}).then(function (res) {
    var d = (res && res.data) || {}, first = d.errors && d.errors[0];
    // (Apple refusing something is an answer too: one with "errors" in it and
    // nothing else. Taken for a list, that would be an empty one - which is
    // right for "not found", the answer for a playlist without songs.)
    if (first && !d.data && !d.results && String(first.status) !== '404') {
      var e = new Error(first.detail || first.title || 'Apple Music answered ' + first.status);
      e.status = +first.status || 0;
      throw e;
    }
    return d;
  });
}

function packSong(x) {
  var a = x.attributes || {}, pp = a.playParams || {};
  return { id: x.id, cid: pp.catalogId ? String(pp.catalogId) : '', n: a.name || 'Unknown', a: a.artistName || '',
           al: a.albumName || '', d: Math.round((a.durationInMillis || 0) / 1000),
           art: (a.artwork && a.artwork.url) || '', tn: a.trackNumber || 0 };
}
function packTile(x) {      // albums and playlists, library or catalog
  var a = x.attributes || {}, isPl = /playlists$/.test(x.type || '');
  var t = { id: x.id, kind: isPl ? 'playlist' : 'album', n: a.name || 'Untitled',
            a: a.artistName || a.curatorName || '', art: (a.artwork && a.artwork.url) || '', tc: a.trackCount || 0 };
  if (isPl && typeof a.canEdit === 'boolean') t.ed = a.canEdit;      // can songs be added to it
  return t;
}
function packArtist(x) { return { id: x.id, n: (x.attributes && x.attributes.name) || 'Unknown' }; }

// Every page of a list from Apple's API (100 to a page). Each answer takes a
// second or so, so once the first page has said how many there are in all
// (meta.total), the rest are asked for four at a time instead of one after
// another: a library of 1700 songs comes in about four times sooner. Without
// a total, page after page. onChunk gets the list so far, always in order.
var FETCH_LANES = 4;
function fetchAll(path, params, pack, onChunk) {
  function ask(offset) {
    var p = { limit: 100, offset: offset }, k;
    for (k in (params || {})) p[k] = params[k];
    return api(path, p);
  }
  function serial(out, offset) {
    return ask(offset).then(function (d) {
      var arr = (d.data || []).map(pack);
      out = out.concat(arr);
      if (onChunk) onChunk(out);
      return (d.next && arr.length) ? serial(out, offset + arr.length) : out;
    });
  }
  return ask(0).then(function (d) {
    var first = (d.data || []).map(pack), total = +(d.meta && d.meta.total) || 0;
    if (onChunk) onChunk(first);
    if (!d.next || !first.length) return first;
    if (!(total > first.length)) return serial(first, first.length);
    var offs = [], parts = [], shown = 0, at = 0, more = null, dead = false, o, l;
    for (o = first.length; o < total; o += 100) offs.push(o);
    function show() {                        // hand on what has come in, in order
      var n = shown;
      while (shown < offs.length && parts[shown]) shown++;
      if (shown > n && onChunk) onChunk(first.concat.apply(first, parts.slice(0, shown)));
    }
    function lane() {                        // once one page fails the others stop
      if (dead || at >= offs.length) return null;
      var i = at++;
      return ask(offs[i]).then(function (d2) {
        if (dead) return null;
        parts[i] = (d2.data || []).map(pack);
        if (i === offs.length - 1 && d2.next && parts[i].length) more = offs[i] + parts[i].length;
        show();
        return lane();
      }, function (e) { dead = true; throw e; });
    }
    var lanes = [];
    for (l = 0; l < Math.min(FETCH_LANES, offs.length); l++) lanes.push(lane());
    return Promise.all(lanes).then(function () {
      var out = first.concat.apply(first, parts);
      return more ? serial(out, more) : out;         // (it grew while being read)
    });
  });
}

// Run a loader once at a time per key.
function once(key, fn) {
  if (DB.busy[key]) return DB.busy[key];
  var p = fn().then(function (v) { delete DB.busy[key]; return v; }, function (e) { delete DB.busy[key]; throw e; });
  DB.busy[key] = p;
  return p;
}

function loadPlaylists() {
  return once('playlists', function () {
    return fetchAll('/v1/me/library/playlists', {}, packTile).then(function (list) {
      DB.playlists = list;
      store.set('c.playlists', list);
      renderNavPlaylists();
      return list;
    });
  });
}
function loadRecent() {
  return once('recent', function () {
    return api('/v1/me/library/recently-added', { limit: 25 }).then(function (d) {
      var first = (d.data || []).map(packTile);
      if (!d.next) return first;
      return api('/v1/me/library/recently-added', { limit: 25, offset: 25 })
        .then(function (d2) { return first.concat((d2.data || []).map(packTile)); }, function () { return first; });
    }).then(function (list) { DB.recent = list; store.set('c.recent', list); return list; });
  });
}
function loadAlbums(onChunk) {
  return once('albums', function () {
    return fetchAll('/v1/me/library/albums', {}, packTile, DB.albums ? null : onChunk).then(function (list) {
      DB.albums = list; keepList('c.albums', list); return list;
    });
  });
}
function loadArtists(onChunk) {
  return once('artists', function () {
    return fetchAll('/v1/me/library/artists', {}, packArtist, DB.artists ? null : onChunk).then(function (list) {
      DB.artists = list; keepList('c.artists', list); return list;
    });
  });
}
// A big list saved for the next start - unless the saved copy holds the very
// same already (DB.kept: each list as it was last saved, or read back), field
// for field: writing a long list out holds the page up for a moment, and
// most refreshes bring back the same library.
function keepList(key, list) {
  if (sameList(list, DB.kept[key])) return;
  DB.kept[key] = store.set(key, list) ? list : null;
}
function sameList(a, b) {
  var i, k, x, y;
  if (!a || !b || a.length !== b.length) return false;
  for (i = 0; i < a.length; i++) {
    x = a[i]; y = b[i];
    if (x === y) continue;
    if (!x || !y) return false;
    for (k in x) if (x[k] !== y[k]) return false;
    for (k in y) if (!(k in x)) return false;
  }
  return true;
}

// All songs: the first page tells how many there are, the rest are fetched
// three pages at a time. With a saved copy on screen the fresh list replaces
// it once complete; without one, rows fill in as pages arrive.
function loadSongs(onProgress) {
  if (DB.songsState !== 'idle') return;
  DB.songsState = 'loading';
  DB.songsErr = null;
  var haveCopy = DB.songs.length > 0;
  // one page of the list. When it fails it is asked for again, a little later
  // each time: one request in a hundred going wrong is nothing unusual
  function ask(offset, tries) {
    return api('/v1/me/library/songs', { limit: 100, offset: offset }).then(null, function (e) {
      if (tries < 1) throw e;
      return pause(4000 / tries).then(function () { return ask(offset, tries - 1); });
    });
  }
  ask(0, 2).then(function (d) {
    var total = (d.meta && d.meta.total) || (d.data || []).length;
    var fresh = new Array(total);
    function put(offset, data) { for (var i = 0; i < data.length; i++) fresh[offset + i] = packSong(data[i]); }
    put(0, d.data || []);
    function show() {
      if (!haveCopy) { DB.songs = fresh; DB.songsTotal = total; if (onProgress) onProgress(); }
    }
    show();
    var offsets = [], o;
    for (o = 100; o < total; o += 100) offsets.push(o);
    function worker() {
      if (!offsets.length || DB.songsErr) return Promise.resolve();
      var off = offsets.shift();
      return ask(off, 3)
        .then(function (dd) { put(off, dd.data || []); show(); }, function (e) { DB.songsErr = e; })
        .then(worker);
    }
    return Promise.all([worker(), worker(), worker()]).then(function () {
      DB.songsState = DB.songsErr ? 'idle' : 'done';       // (idle: asked for again the next time Songs is opened)
      if (DB.songsErr) dlog('songs: not all of them could be loaded: ' + errText(DB.songsErr));
      // Not all of it came: the copy from last time, if there is one, is the
      // better list and stays. Otherwise what did come, without the gaps.
      if (!DB.songsErr || !haveCopy) {
        DB.songs = fresh.filter(Boolean).filter(notGone('songs'));
        DB.songsTotal = DB.songs.length;
      }
      if (!DB.songsErr) saveSongs();
      if (onProgress) onProgress();
    });
  }).catch(function (e) { DB.songsErr = e; DB.songsState = 'idle'; if (onProgress) onProgress(); });
}

// Songs are saved as plain arrays to keep the copy small - and, as with
// keepList, only when they are not the very songs saved already (the fields
// that are saved, compared one by one).
function saveSongs() {
  var rows = [], was = DB.kept['c.songs'], same = !!was && was.length === DB.songs.length, i, s, w;
  for (i = 0; i < DB.songs.length; i++) {
    s = DB.songs[i];
    if (!s) return;
    w = same ? was[i] : null;
    if (same && !(w && w.id === s.id && w.cid === s.cid && w.n === s.n && w.a === s.a && w.al === s.al &&
                  w.d === s.d && w.art === s.art && w.tn === s.tn)) same = false;
  }
  if (same) return;
  for (i = 0; i < DB.songs.length; i++) {
    s = DB.songs[i];
    rows.push([s.id, s.cid, s.n, s.a, s.al, s.d, s.art, s.tn]);
  }
  if (store.set('c.songs', rows)) DB.kept['c.songs'] = DB.songs;
  else { DB.kept['c.songs'] = null; store.del('c.songs'); }   // too big for local storage: go without
}
function readCache() {
  DB.playlists = store.get('c.playlists', null);
  DB.recent = store.get('c.recent', null);
  DB.albums = DB.kept['c.albums'] = store.get('c.albums', null);
  DB.artists = DB.kept['c.artists'] = store.get('c.artists', null);
  var rows = store.get('c.songs', null);
  if (rows && rows.length) {
    DB.songs = rows.map(function (r) { return { id: r[0], cid: r[1], n: r[2], a: r[3], al: r[4], d: r[5], art: r[6], tn: r[7] }; });
    DB.songsTotal = DB.songs.length;
    DB.kept['c.songs'] = DB.songs;
  }
}
function dropCache() {
  ['c.playlists', 'c.recent', 'c.albums', 'c.artists', 'c.songs'].forEach(store.del);
  DB.playlists = DB.recent = DB.albums = DB.artists = null;
  DB.songs = []; DB.songsTotal = -1; DB.songsState = 'idle'; DB.tracks = {}; DB.artistAlbums = {}; DB.kept = {};
}

function isLibId(kind, id) { return kind === 'playlist' ? /^p\./.test(id) : kind === 'artist' ? /^r\./.test(id) : /^l\./.test(id); }
function tracksPath(kind, id) {
  var sf = 'us';
  try { sf = S.music.storefrontId || 'us'; } catch (e) {}
  var lib = isLibId(kind, id), coll = kind === 'playlist' ? 'playlists' : 'albums';
  return (lib ? '/v1/me/library/' : '/v1/catalog/' + sf + '/') + coll + '/' + id + '/tracks';
}
// What was just taken out of the library or a playlist. Apple's lists go on
// naming it for a while after, and are not believed about it until then.
var GONE = {};
function setGone(where, id, on) { if (on) GONE[where + '|' + id] = performance.now() + 120000; else delete GONE[where + '|' + id]; }
function notGone(where) {
  return function (s) { return !s || !(GONE[where + '|' + s.id] > performance.now()); };
}
// The songs of an album or playlist. One load per list at a time; whoever
// asks while it is under way (a page opened while the pointer's rest on it
// already started the load: prefetchTracks) gets its pieces as they come.
// fresh: ask Apple even when there is a copy - which stays in DB.tracks, and
// in use, until the new one is in.
var TRK = {};
function loadTracks(kind, id, onChunk, fresh) {
  var key = kind + ':' + id, run = TRK[key];
  if (DB.tracks[key] && !fresh) return Promise.resolve(DB.tracks[key]);
  if (!run) {
    run = TRK[key] = { part: null, subs: [] };
    run.p = fetchAll(tracksPath(kind, id), {}, packSong, function (part) {
      run.part = part = part.filter(notGone(key));
      for (var i = 0; i < run.subs.length; i++) run.subs[i](part);
    }).then(function (list) { list = list.filter(notGone(key)); DB.tracks[key] = list; delete TRK[key]; return list; },
      function (e) { delete TRK[key]; throw e; });
  }
  if (onChunk) {
    run.subs.push(onChunk);
    if (run.part) onChunk(run.part);
  }
  return run.p;
}
// The pointer resting on a playlist for a moment: start loading its songs,
// so that most of the wait is over by the time it is clicked.
function prefetchTracks(kind, id) {
  var key = kind + ':' + id;
  if (!id || DB.tracks[key] || TRK[key] || !authorized()) return;
  loadTracks(kind, id).then(null, function () {});
}

// ============================================================================
// Browser (the big display in the full face)
// ============================================================================

// A list that only builds the rows that are on screen, so thousands of songs
// scroll as easily as twenty.
function VList(scroller, makeRow, bindRow) {
  var self = this;
  this.el = scroller;
  this.count = 0;
  this.live = {};
  this.pool = [];
  this.make = makeRow;
  this.bind = bindRow;
  this.raf = 0;
  this.space = h('div', { class: 'mpv-space' });
  scroller.replaceChildren(this.space);
  // While the list is being flung, rows skip their artwork (this.fast) and
  // get it once the scrolling settles - that is what keeps a fling smooth.
  this.fast = false;
  this.lastTop = 0;
  this.settle = 0;
  this.onScroll = function () {
    if (self.raf) return;
    self.raf = requestAnimationFrame(function () {
      self.raf = 0;
      var top = self.el.scrollTop;
      var flung = Math.abs(top - self.lastTop) > ROW_H * 5;
      self.lastTop = top;
      if (flung) {
        self.fast = true;
        clearTimeout(self.settle);
        self.settle = setTimeout(function () { self.fast = false; self.update(true); }, 130);
      }
      self.update(false);
    });
  };
  scroller.addEventListener('scroll', this.onScroll, { passive: true });
}
VList.prototype.setCount = function (n) {
  this.count = n;
  this.space.style.height = (n * ROW_H) + 'px';
  this.update(true);
};
VList.prototype.update = function (rebind) {
  // (the rows start below the list's top padding: the big header's room)
  var top = Math.max(0, this.el.scrollTop - this.space.offsetTop), view = this.el.clientHeight || 700;
  var first = Math.max(0, Math.floor(top / ROW_H) - 8);
  var last = Math.min(this.count - 1, Math.ceil((top + view) / ROW_H) + 8);
  var k, i, el;
  for (k in this.live) {
    i = +k;
    if (i < first || i > last) { el = this.live[k]; delete this.live[k]; el.style.display = 'none'; this.pool.push(el); }
  }
  for (i = first; i <= last; i++) {
    el = this.live[i];
    if (!el) {
      el = this.pool.pop() || this.make();
      if (!el.parentNode) this.space.appendChild(el);
      el.style.display = '';
      el.style.transform = 'translateY(' + (i * ROW_H) + 'px)';
      el.setAttribute('data-i', String(i));
      this.live[i] = el;
      this.bind(el, i);
    } else if (rebind) {
      this.bind(el, i);
    }
  }
};
VList.prototype.reveal = function (i) {
  var top = this.space.offsetTop + i * ROW_H, view = this.el.clientHeight || 700;
  if (top < this.el.scrollTop) this.el.scrollTop = top;
  else if (top + ROW_H > this.el.scrollTop + view) this.el.scrollTop = top + ROW_H - view;
};
VList.prototype.destroy = function () {
  this.el.removeEventListener('scroll', this.onScroll);
  if (this.raf) cancelAnimationFrame(this.raf);
  clearTimeout(this.settle);
};

var B = {
  view: null,     // what the browser is showing: {kind, ...}
  hist: [],       // where "back" goes
  token: 0,       // bumps on every navigation; late answers for an old view are dropped
  failed: -1,     // the token of a view that could not be loaded (see showFail)
  vlist: null,
  items: null,    // rows of the current table
  numbered: false,
  sel: -1,
  play: null,     // function (index) for the current table
  shuffle: null,
  secs: {},       // search results: section name -> {items, play}
  tiles: null,    // items behind the tiles on screen
  grid: null,     // ...and the element holding those tiles
  results: false, // are search results on screen
  redraw: null,   // draws the list on screen again (in another order, or filtered)
  artRow: null,   // (watches how many artists fit in their row)
  searchTimer: 0
};

function viewKey(v) {
  if (!v) return '';
  if (v.kind === 'playlist' || v.kind === 'album' || v.kind === 'artist') return v.kind + ':' + v.id;
  if (v.kind === 'search') return 'search:' + v.term;
  return v.kind;
}
function go(view) {
  // (one search replacing another as it is typed is not kept; results that
  // were left by opening something from them are, so Back returns to them)
  if (B.view && viewKey(B.view) !== viewKey(view) && !(B.view.kind === 'search' && view.kind === 'search')) {
    notePlace();
    B.hist.push(B.view);
    if (B.hist.length > 40) B.hist.shift();
  }
  B.view = view;
  B.navAt = performance.now();
  fitPeek('');                          // (a panel standing in the list's place makes way for the page asked for)
  renderView();
}
// Every view remembers how far down it was scrolled (view.top), so Back - and
// the way back from the compact player and from Apple's page - returns to the
// same place, not to the top.
function notePlace() {
  if (B.view && !B.place && S.mode === 'full' && ui.bBody.clientHeight) B.view.top = ui.bBody.scrollTop;
}
// Lists arrive in pieces, and may be drawn twice (the saved copy, then the
// fresh one): the place is taken once there is enough of the list, and held
// for a moment - until somebody scrolls (see where bBody is made).
function takePlace(v, tok) {
  clearTimeout(B.placeTimer);
  B.place = v.top > 0 ? { top: v.top, until: performance.now() + 8000, held: false } : null;
  if (!B.place) return;
  B.placeTimer = setTimeout(function look() {
    var p = B.place, el = ui.bBody, room = el.scrollHeight - el.clientHeight, now = performance.now();
    if (!p || tok !== B.token) return;
    if (now > p.until) {
      if (!p.held && el.clientHeight) el.scrollTop = Math.min(p.top, room);       // (the list got shorter)
      B.place = null;
      notePlace();
      return;
    }
    if (el.clientHeight && room >= p.top - 1) {
      if (Math.abs(el.scrollTop - p.top) > 1) el.scrollTop = p.top;
      if (!p.held) { p.held = true; p.until = now + 700; }
    }
    B.placeTimer = setTimeout(look, 40);
  }, 0);
}
function goBack() {
  var v = B.hist.pop();
  if (!v) return;
  if (ui.search) ui.search.value = v.kind === 'search' ? v.term : '';
  B.view = v;
  B.navAt = performance.now();
  renderView();
}

function clearBody(kind) {
  closeMenu();
  if (B.vlist) { B.vlist.destroy(); B.vlist = null; }
  B.items = null; B.play = null; B.shuffle = null; B.sel = -1; B.secs = {}; B.tiles = null; B.grid = null;
  B.results = false; B.arranged = false; B.redraw = null;
  if (B.artRow) { B.artRow.disconnect(); B.artRow = null; }
  ui.bBody.removeAttribute('data-stale');
  ui.browser.setAttribute('data-kind', kind);
  ui.bBody.className = 'mpb-body';
  ui.bBody.replaceChildren();
  ui.bBody.scrollTop = 0;
  ui.browser.removeAttribute('data-fold');
}

// head: {title, jp, meta, art, canPlay}
// o.kind ('PLAYLIST', 'ALBUM') with o.art: an album's or a playlist's own
// page, which gets the big header (data-hero): a large cover, its colours
// glowing behind, the keys under the name. heroFold folds it to the small
// bar while the list is scrolled down.
var HERO_PX = 168;
function setHead(o) {
  var hero = !!(o.kind && o.art), url = o.art ? artUrl(o.art, hero ? HERO_PX : 56) : '';
  ui.bBack.hidden = !B.hist.length;
  ui.bTitle.textContent = o.title || '';
  ui.bTitleJp.textContent = o.jp || '';
  ui.bKindEn.textContent = o.kind || '';
  ui.bKindJp.textContent = o.kind ? o.jp || '' : '';
  ui.bMeta.textContent = o.meta || '';
  if (url) { ui.bArt.setAttribute('src', url); ui.bArt.hidden = false; }
  else { ui.bArt.hidden = true; ui.bArt.removeAttribute('src'); }
  B.heroWant = hero;
  if (hero) ui.bHead.style.setProperty('--mpb-glow', 'url("' + url.replace(/["\\\s]/g, '') + '")');
  else ui.bHead.style.removeProperty('--mpb-glow');
  syncHero();
  heroFit();
  ui.bPlay.disabled = ui.bShuffle.disabled = !o.canPlay;
  ui.bActions.style.display = o.hideActions ? 'none' : '';
  syncAddKey();
}
function setMeta(text) { ui.bMeta.textContent = text; }

// The big header, where there is room for it with a few songs under it; a
// short display (a small window) keeps the small bar.
var HERO_MIN_H = 380;
function syncHero() {
  var b = ui.browser, on = !!B.heroWant && b.clientHeight >= HERO_MIN_H;
  if (on === (b.getAttribute('data-hero') === '1')) return;
  if (on) b.setAttribute('data-hero', '1');
  else { b.removeAttribute('data-hero'); b.removeAttribute('data-fold'); }
  heroDist.v = null;
}
// The name in the big header: as large as the look sets it (--mpb-hero-t), and
// a long one smaller, over two or three lines, until all of it can be read
// (at the big size "Dune: Part Two (Original Motion Picture Soundtrack)" was
// "Dune:..."). Measured on a copy beside it, bProbe: the name itself gets
// smaller while the header folds.
var HERO_T_MIN = 16;
function heroFit() {
  var head = ui.bHead, b = ui.browser, p = ui.bProbe;
  if (!head || !p) return;
  head.style.removeProperty('--mpb-hero-t');
  head.style.removeProperty('--mpb-lines');
  if (b.getAttribute('data-hero') !== '1' || !head.clientWidth) return;
  var cs = getComputedStyle(head), ts = getComputedStyle(ui.bTitle), now = parseFloat(ts.fontSize) || 20;
  var px = function (name) { return parseFloat(cs.getPropertyValue(name)) || 0; };
  var cover = px('--mpb-hero'), size = px('--mpb-hero-t') || now, lines;
  var lh = (parseFloat(ts.lineHeight) || now * 1.15) / now, ls = (parseFloat(ts.letterSpacing) || 0) / now;
  // beside the cover, over the line of details and the keys (the sizes of "the header, open" in player.css)
  var room = cover - 70;
  p.textContent = ui.bTitle.textContent;
  p.style.width = Math.max(60, head.clientWidth - 54 - px('--mpb-bw') - cover) + 'px';
  p.style.lineHeight = lh;
  for (;; size = Math.max(HERO_T_MIN, size * .93)) {
    lines = Math.max(1, Math.min(3, Math.floor(room / (size * lh))));
    p.style.fontSize = size + 'px';
    p.style.letterSpacing = (ls * size) + 'px';
    if (size <= HERO_T_MIN || p.offsetHeight <= lines * size * lh + 2) break;
  }
  p.textContent = '';
  head.style.setProperty('--mpb-hero-t', size.toFixed(1) + 'px');
  head.style.setProperty('--mpb-lines', lines);
}

// The big header folds in step with the scroll (player.css, "the fold");
// once it has folded all the way, the name keeps to one line (data-fold).
function heroFold() {
  var b = ui.browser;
  if (!b) return;
  var want = b.getAttribute('data-hero') === '1' && ui.bBody.scrollTop >= heroDist() - 1;
  if (want === (b.getAttribute('data-fold') === '1')) return;
  if (want) b.setAttribute('data-fold', '1'); else b.removeAttribute('data-fold');
}
// how far the list scrolls while the header folds: the list's top padding
// (asked again after setHead or a change of size)
function heroDist() {
  if (heroDist.v == null) heroDist.v = parseFloat(getComputedStyle(ui.bBody).paddingTop) || 0;
  return heroDist.v;
}
// wheel turns over the header scroll the list (and so fold the header)
function heroWheel(e) {
  if (ui.browser.getAttribute('data-hero') !== '1' || e.ctrlKey || !e.deltaY) return;
  ui.bBody.scrollTop += e.deltaY * (e.deltaMode === 1 ? ROW_H : e.deltaMode === 2 ? ui.bBody.clientHeight : 1);
  e.preventDefault();
}

function showMsg(big, small, key) {
  clearBody('msg');
  var box = h('div', { class: 'mpb-msg' }, h('div', { class: 'big', text: big }), small ? h('div', { text: small }) : null, key || null);
  ui.bBody.appendChild(box);
}

// A list that could not be had - not to be mistaken for an empty one. The key
// asks for it again, and so does the computer coming back online.
function showFail(e) {
  dlog('could not load ' + (B.view ? B.view.kind : '') + ': ' + errText(e));
  showMsg('COULD NOT LOAD', navigator.onLine ? 'Apple Music did not answer as it should: ' + errText(e) : 'There is no internet connection.',
    h('button', { class: 'mp-key mpc-lib', 'data-act': 'again', type: 'button' }, h('span', { text: 'TRY AGAIN' }), jp('再試行')));
  B.failed = B.token;
}
// "Not found": how Apple answers when it is asked for the songs of a library
// playlist that has none.
function notFound(e) {
  var d = (e && e.data) || {};
  return !!e && (e.status === 404 || d.status === 404 || (d.errors && d.errors[0] && String(d.errors[0].status) === '404') ||
                 /not[ _]?found|no related resources|\b404\b/i.test(errText(e)));
}

function sumDur(items) {
  var t = 0;
  for (var i = 0; i < items.length; i++) if (items[i]) t += items[i].d || 0;
  return t;
}
function songsMeta(n, items) { return n + '曲' + (items && items.length ? ' / ' + fmt(sumDur(items)) : ''); }

// ---- track table ----
function makeTrackRow() {
  return h('div', { class: 'mpr', role: 'row' },
    h('span', { class: 'n' }, h('img', { class: 'mpr-art', alt: '', decoding: 'async' }), h('span', { class: 'mpr-num' })),
    h('span', { class: 't' }), h('span', { class: 'a' }), h('span', { class: 'al' }), h('span', { class: 'd' }),
    // keys that show while the pointer is on the row (or the row is selected)
    h('span', { class: 'x' },
      h('button', { class: 'mpr-key', type: 'button', 'data-row': 'add', title: 'Add to your library', 'aria-label': 'Add to your library' }, svg(I.plus)),
      h('button', { class: 'mpr-key', type: 'button', 'data-row': 'menu', title: 'More: play next, its artist, its album, add, remove ... (or right-click the row)', 'aria-label': 'More' }, svg(I.more))));
}
// the song a row stands for, and what double-clicking it would do
function rowSong(row) {
  if (!row) return null;
  var i = +row.getAttribute('data-i'), sec = row.getAttribute('data-sec');
  if (sec) return (B.secs[sec] && B.secs[sec].items && B.secs[sec].items[i]) || null;
  return (B.items && B.items[i]) || null;
}
function rowPlay(row) {
  var i = +row.getAttribute('data-i'), sec = row.getAttribute('data-sec');
  if (sec) return B.secs[sec] && B.secs[sec].play ? function () { B.secs[sec].play(i); } : null;
  return B.play ? function () { B.play(i); } : null;
}
function isCurrent(s) {
  var c = B.cur;
  if (!c || !s) return false;
  return s.id === c.id || (!!s.cid && (s.cid === c.id || s.cid === c.cid)) || (!!c.cid && s.id === c.cid);
}
function fillTrackRow(el, s, i, numbered, selected, skipArt) {
  var c = el.children, img = c[0].firstChild;
  if (!s) {
    el.setAttribute('data-empty', '1');
    img.removeAttribute('src');
    c[0].lastChild.textContent = '';
    c[1].textContent = '. . .';
    c[2].textContent = c[3].textContent = c[4].textContent = '';
    el.removeAttribute('data-cur');
    el.removeAttribute('data-sel');
    el.removeAttribute('data-lib');
    return;
  }
  el.removeAttribute('data-empty');
  if (numbered) { el.setAttribute('data-num', '1'); c[0].lastChild.textContent = String(s.tn || i + 1); }
  else {
    el.removeAttribute('data-num');
    var src = skipArt ? '' : artUrl(s.art, 26);
    if ((img.getAttribute('src') || '') !== src) { if (src) img.setAttribute('src', src); else img.removeAttribute('src'); }
  }
  c[1].textContent = s.n;
  c[2].textContent = s.a;
  c[3].textContent = s.al;
  c[4].textContent = s.d ? fmt(s.d) : '';
  if (isCurrent(s)) el.setAttribute('data-cur', '1'); else el.removeAttribute('data-cur');
  if (selected) el.setAttribute('data-sel', '1'); else el.removeAttribute('data-sel');
  rowFlag(el, s);
}
function bindTrackRow(el, i) {
  fillTrackRow(el, B.items && B.items[i], i, B.numbered, i === B.sel, !!(B.vlist && B.vlist.fast));
}

// ---- sorting and filtering the lists ----
// A click on a column's name puts the list in its order: up, down, and with
// a third click the list's own order again. The magnifier beside them (or
// Ctrl/Cmd+F) opens a line that leaves only what has every word typed into it.
// The order is remembered for each list (mp.sort), the words with the page
// (view.find), so Back returns to them. PLAY and SHUFFLE, and a song picked,
// play the list as it is shown.
var LISTS = /^(songs|playlist|album|albums|artists)$/;       // the pages that have it
var SORTS = store.get('sort', null) || {};
var TXT = new WeakMap();      // what a song (album, artist) is found and sorted by; never kept on the song itself
var COLL = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
var NOT_WORD = /[^\p{L}\p{N}\s]+/gu;
// Accents, capitals, wide and narrow letters, hiragana and katakana: all the
// same to the one who is looking for something.
function foldText(t) {
  return String(t || '').normalize('NFKD').replace(/[\u0300-\u036f'\u2018\u2019`]/g, '').normalize('NFC').toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, function (k) { return String.fromCharCode(k.charCodeAt(0) - 96); });
}
function bareName(t) { return String(t || '').trim().replace(/^["'\u2018\u201c(\[]+/, '').replace(/^(the|an?)\s+(?=\S)/i, ''); }    // "The Weeknd" is under W
function textOf(x) {
  var t = TXT.get(x), all;
  if (!t) {
    all = foldText(x.n + '\n' + (x.a || '') + '\n' + (x.al || ''));
    TXT.set(x, t = { all: all + '\n' + all.replace(NOT_WORD, ''), n: bareName(x.n), a: bareName(x.a), al: bareName(x.al) });
  }
  return t;
}
function findWords(v) { return v && v.find ? foldText(v.find).split(/\s+/).filter(Boolean) : []; }
function hasWords(x, words) {
  var all = textOf(x).all;
  return words.every(function (w) {
    var bare = w.replace(NOT_WORD, '');            // (acdc finds AC/DC, and ac/dc ACDC)
    return all.indexOf(w) >= 0 || (!!bare && all.indexOf(bare) >= 0);
  });
}
function listKey(v) { return v && LISTS.test(v.kind) ? viewKey(v) : ''; }
function sortOf(v) { return SORTS[listKey(v)] || ''; }      // 'a': by artist; '-a': the other way round
// what decides between two that are the same: an artist's songs go album by album, an album's in its own order
var SORT_THEN = { n: ['a', 'al'], a: ['al', 'art', 'tn', 'n'], al: ['art', 'tn', 'n'], d: ['n'] };
function sortCmp(x, y, by) {
  if (by === 'd' || by === 'tn') return (x[by] || 0) - (y[by] || 0);
  if (by === 'art') return x.art === y.art ? 0 : x.art < y.art ? -1 : 1;      // (one album, one cover: two called "Greatest Hits" are kept apart)
  var p = textOf(x)[by], q = textOf(y)[by];
  return !p !== !q ? (p ? -1 : 1) : COLL.compare(p, q);                       // (those without one: at the end)
}
// A list as it is to be shown: what the filter leaves of it, in the order
// asked for. null: all of it, as it is.
function arrange(list) {
  var v = B.view, by = sortOf(v), words = findWords(v), up = by.charAt(0) !== '-', key = by.replace('-', ''), then = SORT_THEN[key], out;
  if (!then && !words.length) return null;
  out = list.filter(function (x) { return !!x && (!words.length || hasWords(x, words)); });
  if (then) out.sort(function (x, y) {
    var d = up ? sortCmp(x, y, key) : sortCmp(y, x, key), i;
    for (i = 0; !d && i < then.length; i++) d = sortCmp(x, y, then[i]);
    return d;
  });
  return out;
}
// after each drawing of such a list. shown: what arrange said
function listDrawn(total, shown, redraw) {
  var v = B.view, none = !!shown && !shown.length && findWords(v).length > 0;
  B.redraw = redraw;
  ui.bFindN.textContent = v.find ? (shown ? shown.length : total) + ' / ' + total : '';
  if (none) { ui.bNoneWhat.textContent = v.find; ui.bBody.appendChild(ui.bNone); } else ui.bNone.remove();
}
function relist() {
  clearTimeout(B.findTimer);
  if (!B.redraw) return;
  B.redraw();
  B.place = null;
  // from the top (a big header that is folded stays folded: nothing jumps under the pointer)
  ui.bBody.scrollTop = ui.browser.getAttribute('data-hero') === '1' ? Math.min(ui.bBody.scrollTop, heroDist()) : 0;
  notePlace();
}
// the column names and the filter's line, for the page on screen
function syncCols() {
  var v = B.view, key = listKey(v), by = key ? sortOf(v) : '', open = !!key && typeof v.find === 'string';
  ui.browser.setAttribute('data-list', key ? v.kind : '');
  ui.browser.setAttribute('data-find', open ? '1' : '0');
  ui.bFindKey.setAttribute('aria-pressed', open ? 'true' : 'false');
  ui.bColName.textContent = v.kind === 'artists' ? 'NAME' : 'TITLE';
  if (ui.bFind.value !== (open ? v.find : '')) ui.bFind.value = open ? v.find : '';
  if (!open || !v.find) ui.bFindN.textContent = '';
  ui.bCols.querySelectorAll('[data-sort]').forEach(function (b) {
    var k = b.getAttribute('data-sort'), dir = by === k ? '1' : by === '-' + k ? '-1' : null;
    if (dir) b.setAttribute('data-dir', dir); else b.removeAttribute('data-dir');
    b.title = dir === '1' ? 'In this order: press to turn it round' : dir === '-1' ? 'In this order, turned round: press for the list\'s own order' : 'Sort the list by this';
  });
}
function setSort(k) {
  var v = B.view, key = listKey(v), by = sortOf(v), keys;
  if (!key) return;
  delete SORTS[key];                                          // (the one used last comes last)
  if (by !== '-' + k) SORTS[key] = by === k ? '-' + k : k;
  keys = Object.keys(SORTS);
  if (keys.length > 100) delete SORTS[keys[0]];
  store.set('sort', SORTS);
  syncCols();
  relist();
}
// Is there a list on screen that can be filtered?
function canFind() { return S.mode === 'full' && !S.vizBig && !!listKey(B.view) && !!B.redraw && ui.bCols.offsetHeight > 0; }
function openFind() {
  var v = B.view;
  if (typeof v.find !== 'string') { v.find = ''; syncCols(); heroDist.v = null; if (B.vlist) B.vlist.update(false); }
  ui.bFind.focus();
  ui.bFind.select();
}
function closeFind() {
  var v = B.view, had = !!v.find, was = B.items && B.items[B.sel], inIt = document.activeElement === ui.bFind;
  if (typeof v.find !== 'string') return;
  delete v.find;
  syncCols();
  heroDist.v = null;
  if (had) relist(); else if (B.vlist) B.vlist.update(false);
  if (had && was && B.vlist && B.sel >= 0) B.vlist.reveal(B.sel);       // (the song found and chosen stays in sight)
  if (inIt) ui.bBody.focus({ preventScroll: true });
}
function onFindInput() {
  B.view.find = ui.bFind.value;
  clearTimeout(B.findTimer);
  B.findTimer = setTimeout(relist, 60);
}
// Enter or the down arrow in the filter: on to what it found
function findDown() {
  var tile;
  relist();
  if (B.vlist) {
    if (!B.vlist.count) return;
    ui.bBody.focus({ preventScroll: true });
    selectRow(B.sel >= 0 ? B.sel : 0);
  } else if ((tile = ui.bBody.querySelector('.mpg-tile'))) tile.focus();
}

// o: {items, total, numbered, play(i), shuffle()}
function showTable(o) {
  var was = B.items && B.items[B.sel], shown;
  // a list is reused only for the same view (a refresh), never for another
  // one, which would inherit its selection and scroll position
  if (!B.vlist || ui.browser.getAttribute('data-kind') !== 'table' || B.tableKey !== viewKey(B.view)) {
    clearBody('table');
    B.vlist = new VList(ui.bBody, makeTrackRow, bindTrackRow);
    B.tableKey = viewKey(B.view);
  }
  shown = arrange(o.items);
  B.items = shown || o.items;
  B.numbered = !!o.numbered;
  B.play = !shown ? o.play : function (i) { var s = shown[i]; if (s) startSongs(songIdsFrom(i, shown), undefined, { id: s.id, cid: s.cid }); };
  B.shuffle = !shown ? o.shuffle : function () { if (shown.length) startSongs(randomIds(shown, shown.length), true); };
  // (the song that was chosen still is, wherever it is now)
  if (was && (shown || B.arranged)) B.sel = B.items.findIndex(function (s) { return !!s && s.id === was.id; });
  B.arranged = !!shown;
  if (shown && !shown.length) ui.bPlay.disabled = ui.bShuffle.disabled = true;
  // an album's own page has no use for the album column
  ui.browser.setAttribute('data-numbered', o.numbered ? '1' : '0');
  B.vlist.setCount(shown ? shown.length : o.total);
  listDrawn(o.total, shown, o.redraw);
}

function markBrowserCurrent() {
  var m = S.music, it = null;
  try { it = m && m.nowPlayingItem; } catch (e) {}
  var info = itemInfo(it);
  B.cur = it ? { id: info.id, cid: info.cid } : null;
  if (S.mode !== 'full' || !ui.bBody) return;
  if (B.vlist) { B.vlist.update(true); return; }
  var rows = ui.bBody.querySelectorAll('.mpr[data-sec]');
  for (var i = 0; i < rows.length; i++) {
    var sec = B.secs[rows[i].getAttribute('data-sec')];
    var s = sec && sec.items[+rows[i].getAttribute('data-i')];
    if (isCurrent(s)) rows[i].setAttribute('data-cur', '1'); else rows[i].removeAttribute('data-cur');
  }
}

// ---- tiles ----
function makeTile(t, i, sec) {
  var sub = t.kind === 'playlist' && !t.a ? jp('プレイリスト') : h('span', { text: t.a });
  var img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
  if (t.art) img.setAttribute('src', artUrl(t.art, 150));
  else if (t.kind === 'artist') img = h('span', { class: 'mpg-ph' }, svg(I.person));    // (a library artist: no photo)
  else if (__MP_ICON) img.setAttribute('src', __MP_ICON);
  return h('button', { class: 'mpg-tile', type: 'button', 'data-i': String(i), 'data-sec': sec || null, 'data-kind': t.kind || null, title: t.n },
    img, h('span', { class: 'nm', text: t.n }), h('span', { class: 'sb' }, sub));
}
function showTiles(items) {
  clearBody('tiles');
  B.tiles = items;
  var grid = B.grid = h('div', { class: 'mpg' });
  for (var i = 0; i < items.length; i++) grid.appendChild(makeTile(items[i], i));
  ui.bBody.appendChild(grid);
}
// The tiles on screen brought up to date with a fresh copy of their list.
// Only what differs is made again: the same list changes nothing, pages of
// it still coming in are added at the end, and a list that did change keeps
// its tiles up to the first difference - and stays where it was scrolled to
// (not back at the top, a few seconds after the page was opened).
function updateTiles(items) {
  var was = B.tiles, grid = B.grid, n = 0, cut, top = 0, frag, i;
  if (!was || !grid) { showTiles(items); return; }
  while (n < was.length && n < items.length && sameTile(was[n], items[n])) n++;
  B.tiles = items;
  if (n === was.length && n === items.length) return;
  cut = n < was.length;
  if (cut) top = ui.bBody.scrollTop;
  while (grid.children.length > n) grid.lastChild.remove();
  frag = document.createDocumentFragment();
  for (i = n; i < items.length; i++) frag.appendChild(makeTile(items[i], i));
  grid.appendChild(frag);
  if (cut) ui.bBody.scrollTop = top;
}
// (what a tile shows: the same in both, it need not be made again)
function sameTile(a, b) {
  return a === b || (!!a && !!b && a.id === b.id && a.kind === b.kind && a.n === b.n && a.a === b.a && a.art === b.art);
}
function openTile(t) {
  if (!t) return;
  go({ kind: t.kind, id: t.id, name: t.n, artist: t.a, art: t.art });
}

// ---- playing things ----
function shuffleOn() {
  var m = S.music, mk = MK();
  try {
    return S.shuffleHeld || (!!m && !!mk && !!mk.PlayerShuffleMode && m.shuffleMode !== mk.PlayerShuffleMode.off);
  } catch (e) { return false; }
}

// shuffle true / false: set the shuffle switch first (the SHUFFLE keys do).
// Left out: the listener picked one particular song, and that song has to
// play first whatever the switch says.
// want: that song ({id, cid} as the lists know it), so the start can check
// that it is the one that plays (see startNow).
function startQueue(opts, shuffle, want) {
  var m = S.music, mk = MK();
  if (!m) return;
  // Starts run one after another (two at once trip the player up); when
  // several are waiting, only the newest is carried out.
  var tok = ++S.startTok;
  S.recIds = {};                           // a new queue: no recommended songs in it yet
  QV.undo = null;                          // nor anything to bring back
  S.more = null;                           // and nothing to follow it
  rcWant();
  function done() { if (tok === S.startTok) S.startDone = tok; }
  S.starting = S.starting.then(function () {
    return tok === S.startTok ? startNow(m, mk, opts, shuffle, want, tok) : null;
  }).then(done, done);
}
// Is a start waiting or under way?
function starting() { return S.startDone !== S.startTok; }

// A long list goes to the player in pieces. It gets the first QUEUE_CHUNK
// songs, and the next QUEUE_MORE of them whenever it comes near the end of
// what it has: PLAY and SHUFFLE in Songs go through the whole library.
function startSongs(ids, shuffle, want) {
  var given = ids.slice(0, QUEUE_CHUNK);
  startQueue({ songs: given }, shuffle, want);
  keepMore(given, ids.slice(QUEUE_CHUNK));
}
function keepMore(given, rest) {
  S.more = rest.length ? { tok: S.startTok, ids: rest, tail: given.slice(-20), given: given.length, busy: false, fails: 0 } : null;
}
function queueMore() {
  var m = S.music, q = S.more, items, seen = {}, ours = false, i, ids;
  if (!m || !q || q.busy || starting() || q.tok !== S.startTok || typeof m.playLater !== 'function') return;
  items = queueItems();
  if (!items.length || items.length - 1 - queuePos() > QUEUE_LOW) return;
  // (something else was started meanwhile, on Apple's own page say: that is left as it is)
  q.tail.forEach(function (id) { seen[id] = 1; });
  for (i = items.length - 1; i >= 0 && !ours; i--) ours = !!seen[rcItemId(items[i])];
  if (!ours || items.length < q.given / 2) { dlog('queue: another one is playing, nothing more to add to it'); S.more = null; return; }
  ids = q.ids.slice(0, QUEUE_MORE);
  q.busy = true;                            // (onQueue: these are not something new that was picked)
  Promise.resolve().then(function () { return m.playLater({ songs: ids }); }).then(function () {
    q.ids = q.ids.slice(ids.length);
    q.tail = ids.slice(-20);
    q.given += ids.length;
    q.fails = 0;
    dlog('queue: ' + ids.length + ' more songs, ' + q.ids.length + ' to follow');
    if (!q.ids.length && S.more === q) S.more = null;
  }, function (e) {
    dlog('queue: could not add more songs: ' + errText(e));
    if (++q.fails > 5 && S.more === q) S.more = null;              // (tried again with each new song until then)
  }).then(function () { setTimeout(function () { q.busy = false; }, 500); });
}

function reallyPlaying() {
  var s = stateName();
  return !!nowItem() && s !== 'none' && s !== 'stopped' && s !== 'ended' && s !== 'completed';
}

// Is this item of the player's queue that song? Apple gives one song several
// names: a library id (i.…), the catalogue id, and in a library playlist a
// song that is not in the library itself comes as "a.<catalogue id>".
function itemIs(it, want) {
  if (!it || !want) return false;
  var keys = [], pp = null, i, k;
  try { keys.push(String(it.id || '')); } catch (e) {}
  try { pp = it.attributes && it.attributes.playParams; } catch (e) {}
  if (pp) { keys.push(String(pp.id || ''), String(pp.catalogId || '')); }
  for (i = 0; i < keys.length; i++) {
    k = keys[i].replace(/^a\./, '');
    if (k && (k === String(want.id || '').replace(/^a\./, '') || k === String(want.cid || ''))) return true;
  }
  return false;
}
// Where that song is in the queue: the match nearest to where it is expected
// (a playlist can hold a song twice). -1: not there.
function placeOf(want, near) {
  var items = queueItems(), best = -1, i;
  if (!(near >= 0)) near = 0;
  for (i = 0; i < items.length; i++) {
    if (itemIs(items[i], want) && (best < 0 || Math.abs(i - near) < Math.abs(best - near))) best = i;
  }
  return best;
}
function queuePos() {
  try { if (S.music.queue && typeof S.music.queue.position === 'number') return S.music.queue.position; } catch (e) {}
  return curIndex();
}

// Ask the player to play what is queued - and make sure it does. A start that
// comes within about a third of a second of the previous one falls flat: the
// player answers "ok" and plays nothing. Asking again a moment later works.
// (since: when this start was asked for; a Stop or Pause after that ends it,
// and so does a newer start: tok.)
function playForSure(m, since, tok) {
  var tries = 0;
  function over() { return S.haltAt > since || (tok !== undefined && tok !== S.startTok); }
  function attempt() {
    return Promise.resolve().then(function () { return m.play(); }).then(function () {
      if (!reallyPlaying() && tries === 4 && !over()) dlog('start: nothing playing after 5 tries, state ' + stateName());
      if (reallyPlaying() || ++tries > 4 || over()) return null;
      return new Promise(function (go) { setTimeout(go, 300); }).then(function () {
        return (reallyPlaying() || over()) ? null : attempt();
      });
    });
  }
  return attempt();
}

function startNow(m, mk, opts, shuffle, want, tok) {
  var PM = mk && mk.PlayerShuffleMode, resume = false, settled = false, since = performance.now();
  RC.wantAt = since;
  dlog('start: ' + Object.keys(opts).map(function (k) { return k === 'songs' ? 'songs x' + opts.songs.length : k; }).join(' ') + ', state ' + stateName());
  try {
    if (PM && shuffle !== undefined) { S.shuffleHeld = false; m.shuffleMode = shuffle ? PM.songs : PM.off; }
    else if (PM && (S.shuffleHeld || m.shuffleMode !== PM.off)) {
      // Shuffle is on and one song was picked. Handed over like that, the
      // player shuffles the list and then starts at the picked song's old
      // *position* - on some other song. So: queue in order with shuffle off,
      // start the picked song, and only then switch shuffle back on. That
      // keeps what is playing and shuffles everything else behind it.
      // (Held already: an earlier start that has not finished switched it
      // off; this one takes over switching it back on.)
      resume = true;
      S.shuffleHeld = true;            // the SHUFFLE lamp stays lit meanwhile
      m.shuffleMode = PM.off;
    }
  } catch (e) {}
  function current() { return tok === undefined || tok === S.startTok; }
  function settle() {
    if (settled) return;
    settled = true;
    // (the listener may have switched shuffle off meanwhile; and a newer
    // start that is waiting takes the switch over: it is still held for it)
    if (!resume || !S.shuffleHeld || !current()) return;
    S.shuffleHeld = false;
    try { m.shuffleMode = PM.songs; } catch (e) {}
    refreshModes();
  }
  var work = Promise.resolve()
    .then(function () { return m.setQueue(opts); })
    .then(function () {
      if (!current()) return null;     // a newer pick is waiting: the playing is up to it
      // The song to start at is given by its place in the list on screen. The
      // player leaves out of its queue what cannot be played (a song no longer
      // on Apple Music, in a playlist), so from there on its places are not
      // the list's: it would start some song further on. Start the picked one.
      var pos = queuePos(), at = want ? placeOf(want, pos) : -1;
      if (at >= 0 && at !== pos) {
        dlog('start: the picked song is number ' + (at + 1) + ' in the queue, not ' + (pos + 1) + ': starting it there');
        return Promise.resolve().then(function () { return m.changeToMediaAtIndex(at); })
          .then(null, function () {}).then(function () { return playForSure(m, since, tok); });
      }
      return playForSure(m, since, tok);
    })
    .then(function () {
      // and say so in the log if it is not the picked one all the same
      var it = nowItem();
      if (want && it && current() && S.haltAt <= since && !itemIs(it, want)) {
        var at = placeOf(want, curIndex());
        dlog('start: the player started ' + String(it.id).slice(0, 30) + ', not the picked ' + String(want.id).slice(0, 30) + (at >= 0 ? ': moving to number ' + (at + 1) : ' (it is not in the queue)'));
        if (at >= 0) return Promise.resolve().then(function () { return m.changeToMediaAtIndex(at); }).then(null, function () {});
      }
    })
    .then(settle, function (e) {
      settle();
      dlog('start: failed: ' + errText(e));
      if (current()) notice('COULD NOT START PLAYBACK: ' + errText(e));
    });
  // ...but never wait on the player for ever. If it has not answered in 9 s
  // the next start may go ahead; shuffle stays held until this one has
  // finished (switched back on while the queue is still being made, the
  // player would shuffle it and start some other song), at most 40 s.
  setTimeout(settle, 40000);
  return Promise.race([work, new Promise(function (done) {
    setTimeout(function () { if (!settled) dlog('start: the player has not answered in 9 s, state ' + stateName()); done(); }, 9000);
  })]);
}
// Play the song in the queue at place i - the one the listener sees there (id).
// After any start that is under way, and by the song rather than the place:
// shuffling, or a new queue, moves the songs about under the list on screen.
function jumpTo(i, id) {
  rcWant();
  S.starting = S.starting.then(function () {
    var items = queueItems(), at = i, k;
    if (id && !(items[at] && rcItemId(items[at]) === id)) {
      at = -1;
      for (k = 0; k < items.length; k++) if (rcItemId(items[k]) === id && (at < 0 || Math.abs(k - i) < Math.abs(at - i))) at = k;
    }
    if (at < 0) { notice('THAT SONG IS NO LONGER IN THE QUEUE'); renderQueue(); return; }
    call('changeToMediaAtIndex', at);
  });
}
// (a song of a library playlist that is not in the library itself is called
// a.<catalogue id> there: only the playlist is known by such names)
function playId(s) { return /^a\./.test(s.id) ? s.cid || String(s.id).slice(2) : s.id; }
function idsFrom(items, start, max) {
  var ids = [];
  for (var i = start; i < items.length && ids.length < max; i++) if (items[i]) ids.push(playId(items[i]));
  return ids;
}
function randomIds(items, max) {
  var pool = [], i, j, t;
  for (i = 0; i < items.length; i++) if (items[i]) pool.push(playId(items[i]));
  for (i = pool.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, max);
}
// What to play when song i is picked in a list (the Songs page's, or one that
// was sorted or filtered): normally it and all the ones listed after it; with
// shuffle on, it and then the rest of the list in any order. (startSongs
// hands these over in pieces.)
function songIdsFrom(i, list) {
  var first = list[i], id;
  if (!first || !shuffleOn()) return idsFrom(list, i, list.length);
  id = playId(first);
  return [id].concat(randomIds(list, list.length).filter(function (x) { return x !== id; }));
}

// ============================================================================
// Changing the library: add a song (or a whole album / playlist) to the
// library, add a song to a playlist, make a new playlist.
//
// These are the requests Apple's own page makes for the same things. What
// they change is the account's iCloud Music Library - the one copy that every
// device signed in to the account shows - so a song added here turns up in the
// Music app on a phone by itself (as long as "Sync Library" is on there).
// ============================================================================
function storefront() { try { return (S.music && S.music.storefrontId) || 'us'; } catch (e) { return 'us'; } }
function pause(ms) { return new Promise(function (go) { setTimeout(go, ms); }); }
function isLibrarySong(s) { return /^i\./.test(String(s && s.id)); }
// A song's id in Apple Music's catalogue ('' for something only this library has, e.g. an upload).
// (a.<id>: how a library playlist calls a song that is not in the library itself)
function catalogIdOf(s) { return !s ? '' : isLibrarySong(s) ? String(s.cid || '') : String(s.id).replace(/^a\./, ''); }
function songFromItem(it) {           // a song as the lists know it, from one of the player's queue items
  var info = itemInfo(it);
  return { id: info.id, cid: info.cid, n: info.title, a: info.artist, al: info.album, d: Math.round(info.dur), art: info.art, tn: 0 };
}

// A request that changes something. Refusals come back as an answer with
// "errors" in it rather than as a failure, so they are turned into one here.
function apiWrite(method, path, params, body) {
  var m = S.music;
  if (!m || !m.api || typeof m.api.music !== 'function') return Promise.reject(new Error('the player is not ready'));
  var opts = { method: method };
  if (body !== undefined) opts.body = JSON.stringify(body);
  opts.fetchOptions = { method: method, body: opts.body };       // (the documented spelling of the same thing)
  return m.api.music(path, params || {}, opts).then(function (res) {
    var data = (res && res.data) || {};
    var errs = (res && res.errors && res.errors.length ? res.errors : null) || (data.errors && data.errors.length ? data.errors : null);
    var status = res && typeof res.status === 'number' ? res.status : 200;
    if (errs || status >= 400) {
      var first = (errs && errs[0]) || {};
      var e = new Error(first.detail || first.title || ('Apple refused the request (' + status + ')'));
      e.status = +first.status || status;
      throw e;
    }
    return data;
  });
}

// Which of these catalogue items are in the library already?
// kind: songs | albums | playlists.  Resolves with {catalogueId: libraryId}.
function inLibrary(kind, ids) {
  var out = {}, chunks = [], i;
  ids = ids.filter(function (id) { return /^[\w.\-]+$/.test(String(id)); });
  for (i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
  return Promise.all(chunks.map(function (part) {
    var q = { ids: part.join(','), relate: 'library' };
    q['fields[' + kind + ']'] = 'inLibrary';
    return api('/v1/catalog/' + storefront() + '/' + kind, q).then(function (d) {
      (d.data || []).forEach(function (x) {
        var lib = x.relationships && x.relationships.library && x.relationships.library.data && x.relationships.library.data[0];
        if (lib || (x.attributes && x.attributes.inLibrary)) out[x.id] = lib ? String(lib.id) : true;
      });
    });
  })).then(function () { return out; });
}

// Add one catalogue item to the library, then watch for it to arrive there.
// Resolves with its library id, or null if Apple took the request but the
// item had not shown up after about ten seconds (it usually takes two).
function addToLibrary(kind, catalogId) {
  if (!catalogId) return Promise.reject(new Error('it is not in the Apple Music catalogue'));
  var q = { representation: 'ids' };
  q['ids[' + kind + ']'] = catalogId;
  return apiWrite('POST', '/v1/me/library', q).then(function () {
    var looks = 0;
    function look() {
      return inLibrary(kind, [catalogId]).then(function (map) {
        if (map[catalogId]) return map[catalogId];
        return ++looks >= 6 ? null : pause(1600).then(look);
      }, function () { return null; });
    }
    return pause(900).then(look);
  });
}

// The songs of one of the listener's playlists, fresh from Apple.
function playlistSongs(id) {
  delete DB.tracks['playlist:' + id];
  return loadTracks('playlist', id).then(null, function () { return []; });     // an empty playlist answers "not found"
}
function sameSong(a, b) {
  if (!a || !b) return false;
  var ca = catalogIdOf(a), cb = catalogIdOf(b);
  return a.id === b.id || (!!ca && ca === cb);
}

// Add a song to a playlist (once: a song that is in it already is left alone).
function addToPlaylist(pl, s) {
  return playlistSongs(pl.id).then(function (songs) {
    if (songs.some(function (t) { return sameSong(t, s); })) {
      var dup = new Error('it is already in that playlist');
      dup.already = true;
      throw dup;
    }
    var item = isLibrarySong(s) ? { id: s.id, type: 'library-songs' } : { id: catalogIdOf(s), type: 'songs' };
    return apiWrite('POST', '/v1/me/library/playlists/' + pl.id + '/tracks', { representation: 'resources' }, { data: [item] });
  }).then(function () {
    // watch for it to arrive
    var looks = 0;
    function look() {
      return playlistSongs(pl.id).then(function (songs) {
        if (songs.some(function (t) { return sameSong(t, s); })) return true;
        return ++looks >= 5 ? false : pause(1500).then(look);
      });
    }
    return pause(800).then(look);
  });
}

// Make a new playlist holding this one song. Resolves with the playlist.
function newPlaylist(name, s) {
  var item = isLibrarySong(s) ? { id: s.id, type: 'library-songs' } : { id: catalogIdOf(s), type: 'songs' };
  return apiWrite('POST', '/v1/me/library/playlists', {}, { attributes: { name: name }, relationships: { tracks: { data: [item] } } })
    .then(function (d) {
      var made = d && d.data && d.data[0];
      return made ? packTile(made) : null;
    });
}

// After a change: bring the lists on screen (and the saved copies) up to date.
function libraryChanged() {
  clearTimeout(libraryChanged.t);
  libraryChanged.t = setTimeout(function () {
    if (!authorized()) return;
    loadRecent().then(function () { if (S.mode === 'full' && B.view && B.view.kind === 'recent') renderView(); }, function () {});
    if (DB.songsState !== 'loading') {
      DB.songsState = 'idle';
      loadSongs(function () { if (S.mode === 'full' && B.view && B.view.kind === 'songs') renderView(); });
    }
    loadAlbums().catch(function () {});
    loadArtists().catch(function () {});
  }, 3500);
}
function playlistChanged(id) {
  delete DB.tracks['playlist:' + id];
  loadPlaylists().catch(function () {});
  if (S.mode === 'full' && B.view && B.view.kind === 'playlist' && B.view.id === id) renderView();
}

// ---- what the keys and the menu do with all that ----
function doAddToLibrary(s) {
  if (!s || s.adding) return;
  if (!authorized()) { notice('SIGN IN TO ADD SONGS TO YOUR LIBRARY'); return; }
  s.adding = true;
  syncRowFlags();
  notice('ADDING TO YOUR LIBRARY: ' + s.n, true);
  dlog('library add: ' + catalogIdOf(s));
  addToLibrary('songs', catalogIdOf(s)).then(function (libId) {
    s.adding = false;
    s.lib = true;
    if (typeof libId === 'string') { s.libId = libId; setGone('songs', libId, false); }
    dlog('library add ' + (libId ? 'confirmed' : 'sent, not confirmed'));
    notice(libId ? 'ADDED TO YOUR LIBRARY: ' + s.n + '   (it shows up on your other devices too)'
                 : 'SENT TO YOUR LIBRARY: ' + s.n + '   (Apple has not shown it in the library yet)', true);
    syncRowFlags();
    libraryChanged();
  }, function (e) {
    s.adding = false;
    dlog('library add failed: ' + errText(e));
    notice('COULD NOT ADD TO YOUR LIBRARY: ' + errText(e));
    syncRowFlags();
  });
}

function doAddToPlaylist(s, pl) {
  if (!s || !pl) return;
  if (!authorized()) { notice('SIGN IN TO CHANGE YOUR PLAYLISTS'); return; }
  notice('ADDING TO ' + pl.n + ': ' + s.n, true);
  dlog('playlist add');
  setGone('playlist:' + pl.id, s.id, false);
  addToPlaylist(pl, s).then(function (seen) {
    dlog('playlist add ' + (seen ? 'confirmed' : 'sent, not confirmed'));
    notice(seen ? 'ADDED TO ' + pl.n + ': ' + s.n : 'SENT TO ' + pl.n + ': ' + s.n + '   (Apple has not shown it in the playlist yet)', true);
    if (!isLibrarySong(s)) { s.lib = true; syncRowFlags(); libraryChanged(); }   // a catalogue song joins the library with it
    playlistChanged(pl.id);
  }, function (e) {
    if (e && e.already) { notice(s.n + ' IS ALREADY IN ' + pl.n, true); return; }
    dlog('playlist add failed: ' + errText(e));
    notice('COULD NOT ADD TO ' + pl.n + ': ' + errText(e));
  });
}

function doNewPlaylist(name, s) {
  if (!s || !name) return;
  if (!authorized()) { notice('SIGN IN TO CHANGE YOUR PLAYLISTS'); return; }
  notice('MAKING PLAYLIST ' + name, true);
  dlog('playlist create');
  newPlaylist(name, s).then(function (pl) {
    dlog('playlist create ok');
    notice('MADE PLAYLIST ' + name + ' WITH ' + s.n, true);
    if (!isLibrarySong(s)) { s.lib = true; syncRowFlags(); libraryChanged(); }
    setTimeout(function () { loadPlaylists().catch(function () {}); }, 1200);
    if (pl && DB.playlists && !DB.playlists.some(function (p) { return p.id === pl.id; })) {
      pl.ed = true;
      DB.playlists.push(pl);
      renderNavPlaylists();
    }
  }, function (e) {
    dlog('playlist create failed: ' + errText(e));
    notice('COULD NOT MAKE THE PLAYLIST: ' + errText(e));
  });
}

// A whole album or playlist of Apple's, from its page (the ADD key).
function doAddCollection(v) {
  if (!v || v.adding || v.lib) return;
  if (!authorized()) { notice('SIGN IN TO ADD TO YOUR LIBRARY'); return; }
  var kind = v.kind === 'playlist' ? 'playlists' : 'albums';
  v.adding = true;
  syncAddKey();
  notice('ADDING TO YOUR LIBRARY: ' + v.name, true);
  addToLibrary(kind, v.id).then(function (libId) {
    v.adding = false;
    v.lib = true;
    notice(libId ? 'ADDED TO YOUR LIBRARY: ' + v.name + '   (it shows up on your other devices too)'
                 : 'SENT TO YOUR LIBRARY: ' + v.name + '   (Apple has not shown it in the library yet)', true);
    syncAddKey();
    libraryChanged();
    if (kind === 'playlists') setTimeout(function () { loadPlaylists().catch(function () {}); }, 2500);
  }, function (e) {
    v.adding = false;
    notice('COULD NOT ADD TO YOUR LIBRARY: ' + errText(e));
    syncAddKey();
  });
}
// the ADD key in the browser's head: only on Apple's own albums and playlists
function syncAddKey() {
  if (!ui.bAdd) return;
  var v = B.view, cat = !!v && (v.kind === 'album' || v.kind === 'playlist') && !isLibId(v.kind, v.id);
  ui.bAdd.hidden = !cat;
  if (!cat) return;
  ui.bAdd.disabled = !!v.adding || !!v.lib;
  ui.bAddLabel.textContent = v.lib ? 'IN LIBRARY' : v.adding ? 'ADDING' : 'ADD';
  ui.bAdd.setAttribute('data-done', v.lib ? '1' : '0');
}

// Who made a song, and the album it is on: Apple Music's pages of them, or
// the library's own for something Apple Music does not have.
// {artists: [{id, n, art}], album: {id, n, a, art} or null}
var LINKS = {};
function songLinks(s) {
  var cid = catalogIdOf(s), key = cid || s.id, path;
  if (LINKS[key]) return Promise.resolve(LINKS[key]);
  path = cid ? '/v1/catalog/' + storefront() + '/songs/' + cid : '/v1/me/library/songs/' + s.id;
  return api(path, { include: 'artists,albums' }).then(function (d) {
    var x = (d.data && d.data[0]) || {}, rel = x.relationships || {}, al = rel.albums && rel.albums.data && rel.albums.data[0], a;
    if (!d.data) throw new Error('it is not in Apple Music any more');
    if (al && !al.attributes) al = null;
    a = (al && al.attributes) || {};
    return (LINKS[key] = {
      artists: ((rel.artists && rel.artists.data) || []).filter(function (r) { return r.attributes && r.attributes.name; }).map(function (r) {
        return { id: r.id, n: r.attributes.name, art: (r.attributes.artwork && r.attributes.artwork.url) || '' };
      }),
      album: al ? { id: al.id, n: a.name || s.al || 'Album', a: a.artistName || '', art: (a.artwork && a.artwork.url) || s.art || '' } : null
    });
  });
}
// GO TO ARTIST, GO TO ALBUM (from the compact player: on the full one). A
// song by several asks which of them, in the menu itself.
function goLink(s, what) {
  songLinks(s).then(function (l) {
    if (MENU.song !== s) return;                         // (closed meanwhile)
    if (what === 'artist' && l.artists.length > 1) { MENU.who = l.artists; menuPage('who'); placeMenu(); menuFocus(false, '[data-m="who"]'); return; }
    var a = l.artists[0], al = l.album;
    if (what === 'artist' ? !a : !al) throw new Error('Apple Music does not say');
    closeMenu();
    openPage(what === 'artist' ? { kind: 'artist', id: a.id, name: a.n, art: a.art } : { kind: 'album', id: al.id, name: al.n, artist: al.a, art: al.art });
  }).catch(function (e) {
    if (MENU.song === s) closeMenu();
    notice('COULD NOT FIND ITS ' + what.toUpperCase() + ': ' + errText(e));
  });
}
function openPage(v) {
  if (S.vizBig) setVizBig(false);
  if (S.mode !== 'full') setMode('full');
  if (ui.search) ui.search.value = '';
  go(v);
}

// Take a song out of a playlist (of the listener's own), or out of the
// library: the requests Apple's own page makes for the same.
function removeFromPlaylist(pl, s) {
  var q = { mode: 'all' };                               // (all: also where it is in there twice)
  q['ids[library-songs]'] = s.id;
  return apiWrite('DELETE', '/v1/me/library/playlists/' + pl.id + '/tracks', q);
}
function removeFromLibrary(s) {
  var id = isLibrarySong(s) ? s.id : s.libId, cid = catalogIdOf(s);
  return (id ? Promise.resolve(id) : inLibrary('songs', [cid]).then(function (map) { return map[cid]; })).then(function (id) {
    if (typeof id !== 'string') throw new Error('it is not in your library');
    return apiWrite('DELETE', '/v1/me/library/songs/' + id).then(function () { return id; });
  });
}
function withoutSong(list, id) { return list.filter(function (t) { return !t || t.id !== id; }); }
// the page on screen drawn again, where it was scrolled to
function redrawPage() {
  if (S.mode !== 'full') return;
  notePlace();
  renderView();
}
function doRemoveFromPlaylist(s, pl) {
  var key = 'playlist:' + pl.id;
  notice('TAKING IT OUT OF ' + pl.n + ': ' + s.n, true);
  dlog('playlist remove');
  removeFromPlaylist(pl, s).then(function () {
    setGone(key, s.id, true);
    if (DB.tracks[key]) DB.tracks[key] = withoutSong(DB.tracks[key], s.id);
    notice('TAKEN OUT OF ' + pl.n + ': ' + s.n, true);
    if (viewKey(B.view) === key) redrawPage();
  }, function (e) {
    dlog('playlist remove failed: ' + errText(e));
    notice('COULD NOT TAKE IT OUT OF ' + pl.n + ': ' + errText(e));
  });
}
function doRemoveFromLibrary(s) {
  if (s.adding) return;
  notice('TAKING IT OUT OF YOUR LIBRARY: ' + s.n, true);
  dlog('library remove');
  removeFromLibrary(s).then(function (id) {
    var k;
    setGone('songs', id, true);
    if (!isLibrarySong(s)) { s.lib = false; s.libId = ''; }
    DB.songs = withoutSong(DB.songs, id);
    if (DB.songsTotal > 0 && DB.songsState !== 'loading') { DB.songsTotal = DB.songs.length; saveSongs(); }
    for (k in DB.tracks) if (k.indexOf('album:l.') === 0) { setGone(k, id, true); DB.tracks[k] = withoutSong(DB.tracks[k], id); }
    notice('TAKEN OUT OF YOUR LIBRARY: ' + s.n, true);
    if (B.view && (B.view.kind === 'songs' || (B.view.kind === 'album' && isLibId('album', B.view.id)))) redrawPage();
    else syncRowFlags();
    libraryChanged();
  }, function (e) {
    dlog('library remove failed: ' + errText(e));
    notice('COULD NOT TAKE IT OUT OF YOUR LIBRARY: ' + errText(e));
  });
}

// Play a song after the current one, or at the end of the queue.
function queueSong(s, next) {
  var m = S.music;
  if (!m || !s) return;
  if (!queueItems().length) { startQueue({ songs: [s.id] }, undefined, { id: s.id, cid: s.cid }); return; }
  var fn = next ? m.playNext : m.playLater;
  if (typeof fn !== 'function') { notice('THIS PLAYER CANNOT DO THAT'); return; }
  Promise.resolve().then(function () { return fn.call(m, { song: s.id }); }).then(function () {
    notice((next ? 'PLAYING NEXT: ' : 'ADDED TO THE QUEUE: ') + s.n, true);
  }, function (e) { notice('COULD NOT QUEUE IT: ' + errText(e)); });
}

// Lamps on the rows: which of Apple's songs on screen are in the library.
function fetchRowFlags(items) {
  if (!authorized() || !items) return;
  var ask = items.filter(function (s) { return s && !isLibrarySong(s) && s.lib === undefined; });
  if (!ask.length) return;
  ask.forEach(function (s) { s.lib = null; });                // asked
  inLibrary('songs', ask.map(function (s) { return String(s.id); })).then(function (map) {
    ask.forEach(function (s) { s.lib = !!map[s.id]; if (typeof map[s.id] === 'string') s.libId = map[s.id]; });
    syncRowFlags();
  }, function () { ask.forEach(function (s) { s.lib = undefined; }); });
}
function rowFlag(el, s) {
  var v = !s || isLibrarySong(s) ? null : s.adding ? 'adding' : s.lib === true ? '1' : s.lib === false ? '0' : null;
  if (v === null) el.removeAttribute('data-lib'); else el.setAttribute('data-lib', v);
}
function syncRowFlags() {
  if (!ui.bBody) return;
  if (B.vlist) { B.vlist.update(true); return; }
  var rows = ui.bBody.querySelectorAll('.mpr[data-sec]'), i, sec;
  for (i = 0; i < rows.length; i++) {
    sec = B.secs[rows[i].getAttribute('data-sec')];
    rowFlag(rows[i], sec && sec.items[+rows[i].getAttribute('data-i')]);
  }
}

// ---- the song menu (right-click, or the ... key on a row) ----
var MENU = { song: null, opts: null, page: 'main' };

function menuKey(what, icon, en, ja, off, arg) {
  return h('button', { class: 'mpm-item', type: 'button', 'data-m': what, 'data-arg': arg || null, disabled: off ? true : null },
    icon ? svg(icon) : h('i'), h('span', { class: 'mpm-en', text: en }), ja ? jp(ja) : null);
}

function menuPage(page) {
  var s = MENU.song, o = MENU.opts || {}, box = ui.menu, signedIn = authorized();
  if (!s || !box) return;
  var had = MENU.page === page && box.contains(box.ownerDocument.activeElement) ? box.ownerDocument.activeElement : null,
    typed = had && page === 'pl' && ui.menuName ? ui.menuName.value : '', hadM = had && had.getAttribute('data-m'), hadArg = had && had.getAttribute('data-arg');
  MENU.page = page;
  var kids = [h('div', { class: 'mpm-head' }, h('span', { class: 'mpm-title', text: s.n }), h('span', { class: 'mpm-sub', text: s.a || '' }))];
  if (page === 'main') {
    var have = isLibrarySong(s) || s.lib === true;
    if (o.play) kids.push(menuKey('play', I.play, 'Play', '再生'));
    kids.push(menuKey('next', I.next, 'Play next', '次に再生'));
    if (o.q) kids.push(menuKey('unq', I.close, 'Remove from the queue', '削除'));
    else kids.push(menuKey('later', I.list, 'Add to queue', 'キューに追加'));
    kids.push(h('div', { class: 'mpm-sep' }));
    kids.push(menuKey('artist', I.person, MENU.wait === 'artist' ? 'Looking it up...' : 'Go to artist', 'アーティスト', !!MENU.wait || !(s.a || catalogIdOf(s))));
    kids.push(menuKey('album', I.disc, MENU.wait === 'album' ? 'Looking it up...' : 'Go to album', 'アルバム', !!MENU.wait || !(s.al || catalogIdOf(s))));
    kids.push(h('div', { class: 'mpm-sep' }));
    if (have) kids.push(menuKey('', I.check, 'In your library', 'ライブラリにあります', true));
    else kids.push(menuKey('lib', I.plus, signedIn ? (s.adding ? 'Adding to library' : 'Add to library') : 'Sign in to add to library', 'ライブラリに追加', !signedIn || !!s.adding || !catalogIdOf(s)));
    kids.push(menuKey('pl', I.go, 'Add to a playlist', 'プレイリストに追加', !signedIn));
    if (signedIn && (o.pl || have)) {
      kids.push(h('div', { class: 'mpm-sep' }));
      if (o.pl) kids.push(menuKey('unpl', I.trash, 'Remove from this playlist', '削除'));
      if (have) kids.push(menuKey('unlib', I.trash, 'Remove from your library', '削除'));
    }
  } else if (page === 'who') {
    kids.push(menuKey('back', I.back, 'Go to artist', 'アーティスト'));
    kids.push(h('div', { class: 'mpm-sep' }));
    (MENU.who || []).forEach(function (a, i) { kids.push(menuKey('who', I.person, a.n, null, false, String(i))); });
  } else if (page === 'unpl' || page === 'unlib') {      // are you sure?
    var twice = page === 'unpl' && (DB.tracks['playlist:' + o.pl.id] || []).filter(function (t) { return t && t.id === s.id; }).length;
    kids.push(h('div', { class: 'mpm-note mpm-ask', text: page === 'unpl'
      ? 'Take it out of the playlist "' + o.pl.n + '"?' + (twice > 1 ? ' It is in there ' + twice + ' times: all of them go.' : '') + ' It stays in your library.'
      : 'Take it out of your library, on all your devices?' }));
    kids.push(menuKey('back', I.back, 'No, keep it', 'やめる'));
    kids.push(menuKey('sure', I.trash, 'Yes, remove it', '削除する', false, page));
  } else {
    var mine = orderedPlaylists().filter(function (p) { return p.ed === true; });
    kids.push(menuKey('back', I.back, 'Add to a playlist', 'プレイリストに追加'));
    ui.menuName = h('input', { type: 'text', class: 'mpm-input', maxlength: '80', placeholder: 'New playlist name', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Name for a new playlist' });
    kids.push(h('div', { class: 'mpm-new' }, ui.menuName, h('button', { class: 'mp-key mpm-make', type: 'button', 'data-m': 'create', text: 'MAKE' })));
    kids.push(h('div', { class: 'mpm-sep' }));
    var list = h('div', { class: 'mpm-scroll' });
    mine.forEach(function (p) { list.appendChild(menuKey('topl', I.list, p.n, null, false, p.id)); });
    if (!mine.length) list.appendChild(h('div', { class: 'mpm-note', text: DB.playlists ? 'No playlists of your own yet. Make one above.' : 'Loading your playlists...' }));
    kids.push(list);
  }
  box.replaceChildren.apply(box, kids);
  if (typed) ui.menuName.value = typed;
  if (!had) return;
  if (hadM === null) { if (ui.menuName) ui.menuName.focus(); return; }
  keysIn(box, '.mpm-item').forEach(function (k) { if (k.getAttribute('data-m') === hadM && k.getAttribute('data-arg') === hadArg) k.focus(); });
}

function placeMenu(x, y) {
  var box = ui.menu;
  if (typeof x === 'number') { MENU.x = x; MENU.y = y; }
  box.style.left = '0px';
  box.style.top = '0px';
  var w = box.offsetWidth, hgt = box.offsetHeight, pad = 8, win = drawWin();
  box.style.left = Math.max(pad, Math.min(MENU.x, win.innerWidth - w - pad)) + 'px';
  box.style.top = Math.max(pad, Math.min(MENU.y, win.innerHeight - hgt - pad)) + 'px';
}

// opts.play: what "Play" does for this row (left out where the song is playing already)
function openSongMenu(s, x, y, opts) {
  if (!s || !ui.menu || !s.id) return;
  MENU.song = s;
  MENU.opts = opts || {};
  MENU.wait = '';
  menuPage('main');
  ui.menu.setAttribute('data-open', '1');
  placeMenu(x, y);
  menuFocus(true);
  // Apple's song, not known yet whether it is in the library: find out
  if (!isLibrarySong(s) && typeof s.lib !== 'boolean' && authorized()) {
    inLibrary('songs', [catalogIdOf(s)]).then(function (map) {
      if (typeof s.lib !== 'boolean') s.lib = !!map[catalogIdOf(s)];
      if (MENU.song === s && MENU.page === 'main') { menuPage('main'); placeMenu(); }
    }, function () {});
  }
  // the playlists that can be added to (the saved copy may predate that knowledge)
  if (authorized() && (!DB.playlists || DB.playlists.some(function (p) { return p.ed === undefined; })))
    loadPlaylists().then(function () { if (MENU.song === s && MENU.page === 'pl') { menuPage('pl'); placeMenu(); } }, function () {});
}
function closeMenu() {
  if (!ui.menu || !MENU.song) return;
  MENU.song = null;
  if (MENU.from && MENU.from.isConnected && ui.menu.contains(ui.menu.ownerDocument.activeElement)) MENU.from.focus();
  MENU.from = null;
  ui.menu.setAttribute('data-open', '0');
}
function menuOpen() { return !!MENU.song; }

// ---- menus from the keyboard ----
// Move the focus among these keys to the next one in the arrow's direction, by
// where they are on the screen (a list, or a grid as the effects are).
function stepFocus(items, key, doc) {
  var at = items.indexOf(doc.activeElement), a, r, i, dx, dy, far, best = -1, least = 1e9;
  if (!items.length) return;
  if (key === 'Home' || (at < 0 && key !== 'End' && key !== 'ArrowUp')) best = 0;
  else if (key === 'End' || at < 0) best = items.length - 1;
  else {
    a = items[at].getBoundingClientRect();
    for (i = 0; i < items.length; i++) {
      if (i === at) continue;
      r = items[i].getBoundingClientRect();
      dx = (r.left + r.right - a.left - a.right) / 2;
      dy = (r.top + r.bottom - a.top - a.bottom) / 2;
      if (key === 'ArrowDown') far = r.top >= a.bottom - 3 ? dy * 100 + Math.abs(dx) : -1;
      else if (key === 'ArrowUp') far = r.bottom <= a.top + 3 ? -dy * 100 + Math.abs(dx) : -1;
      else if (Math.abs(dy) > a.height / 2) far = -1;
      else far = key === 'ArrowRight' ? dx : -dx;
      if (far > 0 && far < least) { least = far; best = i; }
    }
    if (best < 0) best = key === 'ArrowDown' ? 0 : key === 'ArrowUp' ? items.length - 1 : at;       // (round again)
  }
  items[best].focus();
}
function keysIn(box, sel) {
  return Array.prototype.filter.call(box.querySelectorAll(sel), function (x) { return !x.disabled && x.getClientRects().length > 0; });
}
// An arrow (Home, End) pressed while a menu is open belongs to the menu.
function menuKeys(e) {
  var vz = !menuOpen() && ui.vzMenu && !ui.vzMenu.hidden, box = vz ? ui.vzMenu : menuOpen() ? ui.menu : null, k = e.key, t = e.target;
  if (!box || e.ctrlKey || e.altKey || e.metaKey || !/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(k)) return false;
  if (t && t.tagName === 'INPUT' && /^(ArrowLeft|ArrowRight|Home|End)$/.test(k)) return false;
  if (!vz && k === 'ArrowLeft') { if (MENU.page !== 'main') menuBack(); return true; }
  if (!vz && k === 'ArrowRight') { if (t && /^(pl|artist|unpl|unlib)$/.test(t.getAttribute('data-m'))) t.click(); return true; }
  stepFocus(keysIn(box, vz ? '.mpv-item' : '.mpm-item, .mpm-input'), k, box.ownerDocument);
  return true;
}
// Opened with a key (not the mouse): the first line is ready to be picked,
// and closing it gives the focus back to where it came from.
function byKey() { return performance.now() - (S.keyAt || -1e9) < 350; }
function menuFocus(first, sel) {
  var doc = ui.menu.ownerDocument, k;
  if (!byKey()) { if (first) MENU.from = null; return; }
  if (first) MENU.from = doc.activeElement;
  k = keysIn(ui.menu, sel || '.mpm-item');
  if (!k.length) k = keysIn(ui.menu, '.mpm-item, .mpm-input');
  if (k.length) k[0].focus();
}
// from a page of the menu back to the menu, at the line that led there
function menuBack() {
  var from = MENU.page === 'who' ? 'artist' : MENU.page;
  MENU.wait = '';
  menuPage('main');
  placeMenu();
  menuFocus(false, '[data-m="' + from + '"]');
}
// A name that is cut short is there in full when the pointer rests on it.
function onTip(e) {
  var el = e.target && e.target.closest && e.target.closest('.mpr .t, .mpr .a, .mpr .al, .mpg-tile .sb, .mpc-row .t, .mpb-title .tx, .mpb-meta, .cx-np-artist, .mpc-album, .mpm-title, .mpm-sub, .mpm-en, .mpc-pl-total');
  if (!el) return;
  if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 3) el.title = el.textContent;
  else if (el.title) el.removeAttribute('title');
}

function onMenuClick(e) {
  var key = e.target.closest && e.target.closest('[data-m]');
  if (!key || key.disabled) return;
  var s = MENU.song, o = MENU.opts || {}, what = key.getAttribute('data-m'), arg = key.getAttribute('data-arg');
  if (!s) return;
  if (what === 'pl') { menuPage('pl'); placeMenu(); menuFocus(false, '[data-m="topl"]'); return; }
  if (what === 'back') { menuBack(); return; }
  if (what === 'unpl' || what === 'unlib') { menuPage(what); placeMenu(); menuFocus(false, '[data-m="back"]'); return; }
  if (what === 'artist' || what === 'album') {
    MENU.wait = what;
    // (known already, or here in a moment: then the words do not change first)
    setTimeout(function () { if (MENU.song === s && MENU.wait && MENU.page === 'main') { menuPage('main'); placeMenu(); } }, 180);
    goLink(s, what);
    return;
  }
  if (what === 'who') {
    var who = (MENU.who || [])[+arg];
    closeMenu();
    if (who) openPage({ kind: 'artist', id: who.id, name: who.n, art: who.art });
    return;
  }
  if (what === 'create') {
    var name = (ui.menuName ? ui.menuName.value : '').trim();
    if (!name) { if (ui.menuName) ui.menuName.focus(); return; }
    closeMenu();
    doNewPlaylist(name, s);
    return;
  }
  closeMenu();
  if (what === 'play' && o.play) o.play();
  else if (what === 'next') { if (o.q) queueMove(o.q.i, o.q.id, queuePos() + 1); else queueSong(s, true); }      // (in the queue already: moved up)
  else if (what === 'unq') queueRemove(o.q.i, o.q.id);
  else if (what === 'later') queueSong(s, false);
  else if (what === 'lib') doAddToLibrary(s);
  else if (what === 'sure') { if (arg === 'unpl') { if (o.pl) doRemoveFromPlaylist(s, o.pl); } else doRemoveFromLibrary(s); }
  else if (what === 'topl') {
    var pl = null;
    (DB.playlists || []).forEach(function (p) { if (p.id === arg) pl = p; });
    doAddToPlaylist(s, pl);
  }
}

// ---- the views ----
function viewRecent(tok) {
  setHead({ title: 'Recently Added', jp: '最近追加', meta: DB.recent ? DB.recent.length + ' items' : 'loading...', hideActions: true });
  if (DB.recent) showTiles(DB.recent); else showMsg('LOADING', '読込中');
  loadRecent().then(function (list) {
    if (tok !== B.token) return;             // (gone to another page meanwhile)
    setMeta(list.length + ' items');
    updateTiles(list);
  }).catch(function (e) { if (tok === B.token && !DB.recent) showFail(e); });
}

function viewSongs(tok) {
  function draw() {
    if (tok !== B.token) return;
    var total = DB.songsTotal;
    if (total < 0 && DB.songsErr) {
      setHead({ title: 'Songs', jp: '曲', meta: '', hideActions: true });
      showFail(DB.songsErr);
      return;
    }
    setHead({ title: 'Songs', jp: '曲', canPlay: total > 0,
              meta: total < 0 ? 'loading...' : total + '曲' + (DB.songsState === 'loading' ? '  (refreshing)' : DB.songsErr ? '  (could not be brought up to date)' : '') });
    if (total < 0) { showMsg('LOADING', '読込中'); return; }
    showTable({
      items: DB.songs, total: total,
      play: function (i) { var s = DB.songs[i]; startSongs(songIdsFrom(i, DB.songs), undefined, s ? { id: s.id, cid: s.cid } : null); },
      shuffle: function () { startSongs(randomIds(DB.songs, DB.songs.length), true); },
      redraw: draw
    });
  }
  if (DB.songsState === 'idle') loadSongs(draw);
  draw();
}

function viewAlbums(tok) {
  var first = true;
  function draw(list, done) {
    if (tok !== B.token) return;             // (gone to another page meanwhile)
    setHead({ title: 'Albums', jp: 'アルバム', meta: list.length + ' albums' + (done ? '' : '  (loading)'), hideActions: true });
    // the page starts at the top; what comes after (more pages, the fresh
    // copy) only brings those tiles up to date
    var shown = arrange(list);
    if (first) { first = false; showTiles(shown || list); } else updateTiles(shown || list);
    listDrawn(list.length, shown, function () { draw(list, done); });
  }
  if (DB.albums) draw(DB.albums, true); else { setHead({ title: 'Albums', jp: 'アルバム', meta: 'loading...', hideActions: true }); showMsg('LOADING', '読込中'); }
  loadAlbums(function (part) { draw(part, false); })
    .then(function (list) { draw(list, true); })
    .catch(function (e) { if (tok === B.token && !DB.albums) showFail(e); });
}

function makeArtistRow() {
  return h('div', { class: 'mpr', role: 'row', 'data-kind': 'artist' },
    h('span', { class: 'n' }, svg(I.person)), h('span', { class: 't' }), h('span', { class: 'n' }, svg(I.go)));
}
function viewArtists(tok) {
  function draw(list, done) {
    if (tok !== B.token) return;
    setHead({ title: 'Artists', jp: 'アーティスト', meta: list.length + ' artists' + (done ? '' : '  (loading)'), hideActions: true });
    if (!B.vlist || ui.browser.getAttribute('data-kind') !== 'artists') {
      clearBody('artists');
      B.vlist = new VList(ui.bBody, makeArtistRow, function (el, i) {
        var a = B.items && B.items[i];
        el.children[1].textContent = a ? a.n : '';
        if (i === B.sel) el.setAttribute('data-sel', '1'); else el.removeAttribute('data-sel');
      });
    }
    var was = B.items && B.items[B.sel], shown = arrange(list);
    B.items = shown || list;
    if (was && (shown || B.arranged)) B.sel = B.items.findIndex(function (a) { return a.id === was.id; });
    B.arranged = !!shown;
    B.play = function (i) { var a = B.items[i]; if (a) go({ kind: 'artist', id: a.id, name: a.n }); };       // (Enter)
    B.vlist.setCount(B.items.length);
    listDrawn(list.length, shown, function () { draw(list, done); });
  }
  if (DB.artists) draw(DB.artists, true); else { setHead({ title: 'Artists', jp: 'アーティスト', meta: 'loading...', hideActions: true }); showMsg('LOADING', '読込中'); }
  loadArtists(function (part) { draw(part, false); })
    .then(function (list) { draw(list, true); })
    .catch(function (e) { if (tok === B.token && !DB.artists) showFail(e); });
}

function viewArtist(v, tok) {
  if (!isLibId('artist', v.id)) { viewCatalogArtist(v, tok); return; }
  setHead({ title: v.name, jp: 'アーティスト', meta: 'loading...', hideActions: true });
  var have = DB.artistAlbums[v.id];
  if (have) { setMeta(have.length + ' albums'); showTiles(have); return; }
  showMsg('LOADING', '読込中');
  fetchAll('/v1/me/library/artists/' + v.id + '/albums', {}, packTile).then(function (list) {
    DB.artistAlbums[v.id] = list;
    if (tok !== B.token) return;
    setMeta(list.length + ' albums');
    if (list.length) showTiles(list); else none();
  }).catch(function (e) {
    if (tok !== B.token) return;
    setMeta('');
    if (notFound(e)) none(); else showFail(e);
  });
  function none() { showMsg('NO ALBUMS', 'Nothing by this artist is saved as an album.'); }
}

// An artist from Apple Music (reached from search): their photo, their top
// songs, then their albums and singles.
function viewCatalogArtist(v, tok) {
  var head = { title: v.name, jp: 'アーティスト', kind: v.art ? 'ARTIST' : '', art: v.art || '', hideActions: true };
  setHead(Object.assign({ meta: 'loading...' }, head));
  showMsg('LOADING', '読込中');
  api('/v1/catalog/' + storefront() + '/artists/' + v.id, { views: 'top-songs,full-albums,singles' }).then(function (d) {
    if (tok !== B.token) return;
    var x = (d.data && d.data[0]) || {}, vw = x.views || {}, a = x.attributes || {};
    function arr(k, pack) { return ((vw[k] && vw[k].data) || []).map(pack); }
    var top = arr('top-songs', packSong), albums = arr('full-albums', packTile), singles = arr('singles', packTile);
    if (!v.art && a.artwork && a.artwork.url) { v.art = a.artwork.url; head.kind = 'ARTIST'; head.art = v.art; }
    setHead(Object.assign({ meta: [top.length && 'top songs', albums.length && albums.length + ' albums'].filter(Boolean).join('  ·  ') }, head));
    if (!top.length && !albums.length && !singles.length) { showMsg('NOTHING HERE', 'Apple Music has nothing by this artist.'); return; }
    var pg = flowPage();
    if (top.length) { pg.sec('TOP SONGS', '人気曲'); pg.songs('top', top); }
    if (albums.length) { pg.sec('ALBUMS', 'アルバム'); pg.tiles('albums', albums); }
    if (singles.length) { pg.sec('SINGLES & EPS', 'シングル'); pg.tiles('singles', singles); }
    fetchRowFlags(top);
  }).catch(function (e) { if (tok === B.token) showFail(e); });
}

// a playlist or an album
function viewCollection(v, tok) {
  var isPl = v.kind === 'playlist';
  var opt = isPl ? 'playlist' : 'album';
  var fromApple = !isLibId(v.kind, v.id);
  // one of Apple's albums or playlists: is it in the library already? (for the ADD key)
  if (fromApple && v.lib === undefined && authorized()) {
    v.lib = null;
    inLibrary(isPl ? 'playlists' : 'albums', [v.id]).then(function (map) {
      v.lib = !!map[v.id];
      if (B.view === v) syncAddKey();
    }, function () { v.lib = undefined; });
  }
  function draw(list, done) {
    if (tok !== B.token) return;
    setHead({ title: v.name, kind: isPl ? 'PLAYLIST' : 'ALBUM', jp: isPl ? 'プレイリスト' : 'アルバム', art: v.art || '', canPlay: list.length > 0,
              meta: (v.artist ? v.artist + '  ·  ' : '') + songsMeta(list.length, list) + (done ? '' : '  (loading)') });
    if (done && !list.length) { showMsg('EMPTY', isPl ? 'This playlist has no songs yet.' : 'No songs found.'); return; }
    var q = {}; q[opt] = v.id;
    showTable({
      items: list, total: list.length, numbered: !isPl,
      play: function (i) { var o = {}, s = list[i]; o[opt] = v.id; o.startWith = i; startQueue(o, undefined, s ? { id: s.id, cid: s.cid } : null); },
      shuffle: function () { startQueue(q, true); },
      redraw: function () { draw(list, done); }
    });
    if (done && fromApple) fetchRowFlags(list);
  }
  var have = DB.tracks[v.kind + ':' + v.id];
  if (have) {
    draw(have, true);
    // the copy is from earlier this session: the playlist may have changed
    // since (here, or on another device). Ask again and redraw if it did.
    // The copy stays meanwhile, so the page opened again before the answer
    // is in shows it too (not LOADING).
    if (!fromApple) {
      loadTracks(v.kind, v.id, null, true).then(function (list) {
        var same = list.length === have.length && list.every(function (s, k) { return s && have[k] && s.id === have[k].id; });
        if (!same && tok === B.token) draw(list, true);
      }, function () {});
    }
    return;
  }
  setHead({ title: v.name, kind: isPl ? 'PLAYLIST' : 'ALBUM', jp: isPl ? 'プレイリスト' : 'アルバム', art: v.art, meta: 'loading...' });
  showMsg('LOADING', '読込中');
  loadTracks(v.kind, v.id, function (part) { draw(part, false); })
    .then(function (list) { draw(list, true); })
    .catch(function (e) {
      if (tok !== B.token) return;
      // an empty library playlist answers "not found"
      if (isPl && notFound(e)) { draw([], true); return; }
      setHead({ title: v.name, kind: isPl ? 'PLAYLIST' : 'ALBUM', jp: isPl ? 'プレイリスト' : 'アルバム', art: v.art, meta: '' });
      showFail(e);
    });
}

// A page of sections (search results, an artist from Apple Music): a heading,
// then songs as rows or albums, playlists and artists as tiles.
// rest: where the others of a section come from, if Apple has more of them
// (searchRest); the section then ends in a SHOW MORE key.
function flowPage() {
  clearBody('flow');
  ui.bBody.className = 'mpb-body mpb-flow';
  var body = ui.bBody, head = null;
  function section(name, items, rest, box, make) {
    var s = B.secs[name] = { items: items, rest: rest || null, key: null };
    s.add = function (from) {
      var frag = document.createDocumentFragment();
      for (var i = from; i < items.length; i++) frag.appendChild(make(i));
      if (box) box.appendChild(frag); else body.insertBefore(frag, s.key);
    };
    if (box) body.appendChild(box);
    s.add(0);
    if (rest && rest.left()) body.appendChild(s.key = h('button', { class: 'mpb-more', type: 'button', 'data-more': name }, h('span', { text: 'SHOW MORE' }), jp('もっと見る')));
    return s;
  }
  return {
    sec: function (title, ja) { body.appendChild(head = h('div', { class: 'mpb-sec' }, h('span', { text: title }), jp(ja))); },
    songs: function (name, items, rest) {
      section(name, items, rest, null, function (i) {
        var row = makeTrackRow();
        row.setAttribute('data-i', String(i));
        row.setAttribute('data-sec', name);
        fillTrackRow(row, items[i], i, false, false);
        return row;
      }).play = function (i) { var s = items[i]; startQueue({ songs: idsFrom(items, 0, QUEUE_CHUNK), startWith: i }, undefined, s ? { id: s.id, cid: s.cid } : null); };
    },
    tiles: function (name, items, rest) {
      section(name, items, rest, h('div', { class: 'mpg' }), function (i) { return makeTile(items[i], i, name); });
    },
    // artists: one slim row of them; a key in the heading opens the others
    artists: function (name, items) {
      var grid = h('div', { class: 'mpg mpg-artists' }), all = h('button', { class: 'mpb-all', type: 'button', 'data-all': name });
      head.appendChild(all);
      section(name, items, null, grid, function (i) { return makeArtistChip(items[i], i, name); });
      B.secs[name].fold = function (open) {
        if (open !== undefined) grid.setAttribute('data-open', open ? '1' : '0');
        var on = grid.getAttribute('data-open') === '1', cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length, c = grid.children, i;
        for (i = 0; i < c.length; i++) c[i].hidden = !on && i >= cols;
        all.hidden = c.length <= cols;
        all.textContent = on ? 'SHOW LESS' : 'SHOW ALL ' + c.length;
        all.setAttribute('aria-expanded', on ? 'true' : 'false');
      };
      B.secs[name].fold(false);
      if (window.ResizeObserver) (B.artRow = new ResizeObserver(function () { if (B.secs[name] && B.secs[name].fold) B.secs[name].fold(); })).observe(grid);
    }
  };
}
// SHOW MORE: the next ones of that section, under the ones there are.
function moreOf(name) {
  var s = B.secs[name], tok = B.token, have = {}, from;
  if (!s || !s.rest || !s.key || s.key.disabled) return;
  s.key.disabled = true;
  s.key.firstChild.textContent = 'LOADING';
  s.rest.next().then(function (list) {
    from = s.items.length;
    s.items.forEach(function (x) { have[x.id] = 1; });
    list.forEach(function (x) { if (!have[x.id]) { have[x.id] = 1; s.items.push(x); } });       // (Apple's pages overlap a little)
    if (tok !== B.token || B.secs[name] !== s) return;       // (gone to another page: they will be there on the way back)
    s.add(from);
    s.key.disabled = false;
    s.key.firstChild.textContent = 'SHOW MORE';
    if (!s.rest.left()) { s.key.remove(); s.key = null; }
    if (s.play) fetchRowFlags(s.items.slice(from));
  }, function (e) {
    if (tok !== B.token || !s.key) return;
    s.key.disabled = false;
    s.key.firstChild.textContent = 'COULD NOT LOAD: TRY AGAIN';
    dlog('search: more of ' + name + ': ' + errText(e));
  });
}

// An artist found by the search: Apple Music's come with a photo and what
// they play (g); the library's have neither until markArtists has asked.
function artistTile(x, lib) {
  var a = x.attributes || {};
  return { id: x.id, kind: 'artist', n: a.name || 'Unknown', a: '', g: (a.genreNames && a.genreNames[0]) || '', lib: !!lib, art: (a.artwork && a.artwork.url) || '' };
}
function makeArtistChip(t, i, sec) {
  var el = h('button', { class: 'mpg-tile mpg-artist', type: 'button', 'data-i': String(i), 'data-sec': sec, 'data-kind': 'artist', title: t.n });
  fillArtistChip(el, t);
  return el;
}
function fillArtistChip(el, t) {
  var img = t.art ? h('img', { alt: '', loading: 'lazy', decoding: 'async', src: artUrl(t.art, 40) }) : h('span', { class: 'mpg-ph' }, svg(I.person));
  el.replaceChildren(img, h('span', { class: 'mpg-at' }, h('span', { class: 'nm', text: t.n }),
    h('span', { class: 'sb' }, t.lib ? h('span', { class: 'mpg-in', title: 'In your library' }, svg(I.check)) : null,
      h('span', { text: t.g || (t.lib ? 'In your library' : 'Artist') }))));
}
// Which of the artists found are in the library? Several can have the same
// name, so the library's own entry says which one it is - and what the
// library's artists look like and play.
function markArtists(artists, tok) {
  if (!authorized() || !artists.length) return;
  (DB.artists ? Promise.resolve(DB.artists) : loadArtists()).then(function (all) {
    var names = {}, ids;
    artists.forEach(function (a) { names[a.n.toLowerCase()] = 1; });
    ids = all.filter(function (a) { return names[a.n.toLowerCase()]; }).map(function (a) { return a.id; }).slice(0, 25);
    if (!ids.length) return null;
    return api('/v1/me/library/artists', { ids: ids.join(','), include: 'catalog' });
  }).then(function (d) {
    var mine = {}, row = B.secs.artists;
    ((d && d.data) || []).forEach(function (x) {
      var c = x.relationships && x.relationships.catalog && x.relationships.catalog.data && x.relationships.catalog.data[0];
      if (c) { mine[c.id] = 1; mine[x.id] = c.attributes || {}; }
    });
    artists.forEach(function (a, i) {
      var c = mine[a.id], was = [a.lib, a.g, a.art].join();
      if (c === 1) a.lib = true;
      else if (c) { a.g = a.g || (c.genreNames && c.genreNames[0]) || ''; a.art = a.art || (c.artwork && c.artwork.url) || ''; }
      if (tok === B.token && row && row.items === artists && was !== [a.lib, a.g, a.art].join()) {
        var el = ui.bBody.querySelector('.mpg-artist[data-i="' + i + '"]');
        if (el) fillArtistChip(el, a);
      }
    });
  }).catch(function () {});
}

// The rest of one kind of result, 25 at a time. from: the places it comes
// from, one after the other: {path, type, pack, at: how many are there already}
var SEARCH_N = 15, SEARCH_MORE = 25;
function searchRest(term, from) {
  return {
    left: function () { return from.length > 0; },
    next: function () {
      var p = from[0];
      if (!p) return Promise.resolve([]);
      return api(p.path, { term: term, types: p.type, limit: SEARCH_MORE, offset: p.at }).then(function (d) {
        var r = (d.results || {})[p.type] || {}, list = r.data || [];
        p.at += list.length;
        if (!r.next || !list.length) from.shift();
        return list.map(p.pack);
      });
    }
  };
}

// Search: the artists first (their profiles, in one slim row), then the
// songs, the albums, and the playlists last - the library's ahead of Apple
// Music's in each. While the next search is on its way (one more letter) the
// results of the last one stay, dimmed. What was found is kept with the view
// (v.res): back from an album, the results are there at once.
function viewSearch(v, tok) {
  var sf = storefront(), bad = null, badOne = '', libPath = '/v1/me/library/search', catPath = '/v1/catalog/' + sf + '/search';
  setHead({ title: 'Search: ' + v.term, jp: '検索', meta: v.res ? '' : 'searching...', hideActions: true });
  if (v.res) { draw(v.res); return; }
  if (B.results) ui.bBody.setAttribute('data-stale', '1'); else showMsg('SEARCHING', '検索中');
  // (one of the two may fail and the other still have something to show)
  function results(p, who) {
    return p.then(function (d) { return d.results || {}; }, function (e) { bad = bad || e; badOne = who; return {}; });
  }
  var lib = authorized()
    ? results(api(libPath, { term: v.term, types: 'library-songs,library-albums,library-playlists,library-artists', limit: SEARCH_N }), 'your library')
    : Promise.resolve({});
  var cat = results(api(catPath, { term: v.term, types: 'artists,songs,albums,playlists', limit: SEARCH_N }), 'Apple Music');

  Promise.all([lib, cat]).then(function (res) {
    var L = res[0], C = res[1], f = {};
    function arr(o, k, pack) { return ((o[k] && o[k].data) || []).map(pack); }
    // (Apple says "there is more" for its own results; a full page says it for the library's)
    function rest(kind, pack) {
      var from = [], l = L['library-' + kind], c = C[kind], n;
      if (l && l.data && l.data.length >= SEARCH_N) from.push({ path: libPath, type: 'library-' + kind, pack: pack, at: l.data.length });
      if (c && c.next) { n = /[?&]offset=(\d+)/.exec(c.next); from.push({ path: catPath, type: kind, pack: pack, at: n ? +n[1] : c.data.length }); }
      return from;
    }
    var songs = rest('songs', packSong);
    f.libSongs = arr(L, 'library-songs', packSong);
    f.catSongs = arr(C, 'songs', packSong);
    f.moreLib = searchRest(v.term, songs.filter(function (p) { return p.path === libPath; }));
    f.moreCat = searchRest(v.term, songs.filter(function (p) { return p.path === catPath; }));
    f.albums = arr(L, 'library-albums', packTile).concat(arr(C, 'albums', packTile));
    f.moreAlbums = searchRest(v.term, rest('albums', packTile));
    f.pls = arr(L, 'library-playlists', packTile).concat(arr(C, 'playlists', packTile));
    f.morePls = searchRest(v.term, rest('playlists', packTile));
    // the artists: Apple Music's (with their photos and whole catalogue), and
    // right behind the first of them any in the library that Apple Music's
    // results did not name (there, they are in the row whatever its length)
    f.artists = arr(C, 'artists', function (x) { return artistTile(x, false); });
    var named = {}, mine;
    f.artists.forEach(function (a) { named[a.n.toLowerCase()] = 1; });
    mine = arr(L, 'library-artists', function (x) { return artistTile(x, true); }).filter(function (a) { return !named[a.n.toLowerCase()]; });
    f.artists.splice.apply(f.artists, [1, 0].concat(mine));
    f.n = f.artists.length + f.libSongs.length + f.catSongs.length + f.albums.length + f.pls.length;
    f.say = bad ? '  (' + badOne + ' did not answer)' : '';
    if (!bad) v.res = f;
    if (tok !== B.token) return;
    if (!f.n && bad) { setMeta(''); showFail(bad); return; }
    draw(f);
  });

  function draw(f) {
    var more = [f.moreLib, f.moreCat, f.moreAlbums, f.morePls].some(function (m) { return m.left(); });
    setMeta(f.n ? f.n + (more ? '+' : '') + ' results' + f.say : 'nothing found');
    if (!f.n) { showMsg('NOTHING FOUND', '見つかりません'); return; }
    var pg = flowPage();
    B.results = true;
    if (f.artists.length) { pg.sec('ARTISTS', 'アーティスト'); pg.artists('artists', f.artists); }
    if (f.libSongs.length) { pg.sec('SONGS: YOUR LIBRARY', 'ライブラリの曲'); pg.songs('libSongs', f.libSongs, f.moreLib); }
    if (f.catSongs.length) { pg.sec(f.libSongs.length ? 'SONGS: APPLE MUSIC' : 'SONGS', 'カタログの曲'); pg.songs('catSongs', f.catSongs, f.moreCat); }
    if (f.albums.length) { pg.sec('ALBUMS', 'アルバム'); pg.tiles('albums', f.albums, f.moreAlbums); }
    if (f.pls.length) { pg.sec('PLAYLISTS', 'プレイリスト'); pg.tiles('pls', f.pls, f.morePls); }
    fetchRowFlags(f.catSongs);          // which of Apple's songs are in the library already
    markArtists(f.artists, tok);        // ...and which artists
    markBrowserCurrent();
  }
}

function viewSignIn() {
  setHead({ title: 'Not signed in', jp: 'サインイン', meta: '', hideActions: true });
  showMsg('SIGN IN TO SEE YOUR LIBRARY',
    'Signing in happens on Apple\'s own page. Search still works without it (30-second previews).',
    h('button', { class: 'mp-key mpc-lib', 'data-act': 'apple', type: 'button' }, h('span', { text: 'OPEN APPLE MUSIC' }), jp('サインイン')));
}

// The page the player opens on: the one it was left on (a search is not kept).
function keepView(v) {
  if (v && /^(recent|songs|albums|artists|playlist|album|artist)$/.test(v.kind))
    store.set('view', { kind: v.kind, id: v.id, name: v.name, artist: v.artist, art: v.art });
}
function lastView() {
  var v = store.get('view', null), k = v && v.kind;
  if (/^(songs|albums|artists)$/.test(k)) return { kind: k };
  // (a playlist that has been deleted since is not opened again)
  if (/^(playlist|album|artist)$/.test(k) && v.id && !(k === 'playlist' && isLibId(k, v.id) && DB.playlists &&
      !DB.playlists.some(function (p) { return p.id === v.id; }))) return v;
  return { kind: 'recent' };
}

function renderView() {
  var v = B.view;
  if (!v || !ui.browser) return;
  var tok = ++B.token;
  syncNav();
  keepView(v);
  clearTimeout(B.findTimer);
  syncCols();
  takePlace(v, tok);
  if (!S.music) {
    setHead({ title: 'Music Player', jp: 'ミュージックプレーヤー', meta: '', hideActions: true });
    showMsg('STARTING UP', '起動中');
    return;
  }
  if (v.kind === 'search') { viewSearch(v, tok); return; }
  // Apple Music's own albums, playlists and artists (reached from search) can be
  // opened without signing in; everything from the library cannot.
  var fromCatalog = (v.kind === 'album' || v.kind === 'playlist' || v.kind === 'artist') && !isLibId(v.kind, v.id);
  if (!authorized() && !fromCatalog) { viewSignIn(); return; }
  switch (v.kind) {
    case 'recent': viewRecent(tok); break;
    case 'songs': viewSongs(tok); break;
    case 'albums': viewAlbums(tok); break;
    case 'artists': viewArtists(tok); break;
    case 'artist': viewArtist(v, tok); break;
    case 'playlist':
    case 'album': viewCollection(v, tok); break;
  }
}

// ---- library panel ----
function navItem(goKey, icon, label, ja) {
  return h('button', { class: 'mpa-nav-item', type: 'button', 'data-go': goKey, title: label },
    svg(icon), h('span', { class: 'nm', text: label }), ja ? jp(ja) : null);
}
function renderNavPlaylists() {
  if (!ui.navPls) return;
  var list = orderedPlaylists(), frag = document.createDocumentFragment(), item;
  for (var i = 0; i < list.length; i++) {
    item = navItem('playlist:' + list[i].id, I.list, list[i].n, null);
    item.title = list[i].n + '  (drag it to reorder your playlists)';
    frag.appendChild(item);
  }
  ui.navPls.replaceChildren(frag);
  ui.navPlCount.textContent = list.length ? String(list.length) : '';
  if (ui.navPlReset) {
    ui.navPlReset.hidden = !list.length || !(PLWAS || store.get('plOrder', null));
    ui.navPlReset.textContent = PLWAS ? 'UNDO' : 'RESET';
    ui.navPlReset.title = PLWAS ? 'Bring your own order of the playlists back' : 'Put your playlists back in Apple Music\'s order (it can be undone)';
  }
  syncNav();
  cxStats();                                 // (their number, at once: it said -- until the next look, up to 5 s later)
}

// ---- the listener's own order for the playlists ----
// Apple Music has no order of its own for playlists, so the one dragged into
// shape here is kept on this computer. Playlists it does not know yet (new
// ones) go at the end, in Apple's order; deleted ones simply drop out.
function orderedPlaylists() {
  var list = (DB.playlists || []).slice(), order = store.get('plOrder', null);
  if (!order || !order.length) return list;
  var rank = {}, i;
  for (i = 0; i < order.length; i++) rank[order[i]] = i;
  return list.map(function (p, k) { return { p: p, r: rank.hasOwnProperty(p.id) ? rank[p.id] : 100000 + k }; })
    .sort(function (a, b) { return a.r - b.r; })
    .map(function (x) { return x.p; });
}
function savePlaylistOrder(ids) {
  PLWAS = null;
  store.set('plOrder', ids);
  renderNavPlaylists();
}
// RESET: Apple's order again. The key then says UNDO, until a playlist is
// dragged or the player is closed: the order that was there comes back.
var PLWAS = null;
function resetPlaylistOrder() {
  var was = store.get('plOrder', null);
  if (PLWAS) { savePlaylistOrder(PLWAS); notice('YOUR OWN ORDER IS BACK', true); return; }
  if (!was) return;
  store.del('plOrder');
  PLWAS = was;
  renderNavPlaylists();
  notice('PLAYLISTS IN APPLE MUSIC\'S ORDER   (UNDO brings yours back)', true);
}
function navPlItems() {
  return Array.prototype.filter.call(ui.navPls.children, function (c) { return c.classList && c.classList.contains('mpa-nav-item'); });
}
// move one playlist to place `to` (0 = top), counted in the list without it
function movePlaylist(id, to) {
  var ids = orderedPlaylists().map(function (p) { return p.id; }), from = ids.indexOf(id);
  if (from < 0) return;
  ids.splice(from, 1);
  to = Math.max(0, Math.min(ids.length, to));
  ids.splice(to, 0, id);
  savePlaylistOrder(ids);
}

// Dragging: press on a playlist, move a few pixels, a lit line shows where it
// will land, let go. A press without moving stays an ordinary click.
var PLDRAG = null;
function onPlDown(e) {
  if (e.button !== 0 || !ui.navPls) return;
  var item = e.target.closest && e.target.closest('.mpa-nav-item');
  if (!item || item.parentNode !== ui.navPls) return;
  PLDRAG = { item: item, id: item.getAttribute('data-go').slice(9), x: e.clientX, y: e.clientY, pid: e.pointerId, moved: false, to: -1 };
}
function onPlMove(e) {
  var d = PLDRAG;
  if (!d || e.pointerId !== d.pid) return;
  if (!d.moved) {
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return;
    d.moved = true;
    try { ui.navPls.setPointerCapture(e.pointerId); } catch (x) {}
    d.item.setAttribute('data-drag', '1');
    ui.navPls.setAttribute('data-dragging', '1');
    d.mark = h('div', { class: 'mpa-drop' });
    ui.navPls.appendChild(d.mark);
  }
  e.preventDefault();
  if (!d.mark.parentNode) ui.navPls.appendChild(d.mark);   // (the list was redrawn meanwhile)
  var items = navPlItems(), box = ui.navPls.getBoundingClientRect(), i, r, n = items.length;
  if (!n) return;
  // a column (wide window) or a row of tabs (narrow window)?
  var across = n > 1 && Math.abs(items[0].getBoundingClientRect().top - items[1].getBoundingClientRect().top) < 4;
  var pos = across ? e.clientX : e.clientY, slot = n;
  for (i = 0; i < n; i++) {
    r = items[i].getBoundingClientRect();
    if (pos < (across ? r.left + r.width / 2 : r.top + r.height / 2)) { slot = i; break; }
  }
  d.slot = slot;
  // the lit line, between two playlists
  var ref = items[Math.min(slot, n - 1)].getBoundingClientRect(), s = d.mark.style;
  if (across) {
    var x = (slot < n ? ref.left - 3 : ref.right + 1) - box.left + ui.navPls.scrollLeft;
    s.left = x + 'px'; s.top = (ref.top - box.top + ui.navPls.scrollTop) + 'px'; s.width = '2px'; s.height = ref.height + 'px';
  } else {
    var y = (slot < n ? ref.top - 2 : ref.bottom) - box.top + ui.navPls.scrollTop;
    s.top = y + 'px'; s.left = '4px'; s.right = '4px'; s.width = ''; s.height = '2px';
  }
  // near the edge of a list that scrolls: scroll along
  if (!across) {
    if (e.clientY < box.top + 24) ui.navPls.scrollTop -= 8;
    else if (e.clientY > box.bottom - 24) ui.navPls.scrollTop += 8;
  } else if (ui.nav && ui.nav.scrollWidth > ui.nav.clientWidth) {   // (narrow window: the row scrolls sideways)
    var nb = ui.nav.getBoundingClientRect();
    if (e.clientX < nb.left + 30) ui.nav.scrollLeft -= 10;
    else if (e.clientX > nb.right - 30) ui.nav.scrollLeft += 10;
  }
}
function onPlUp(e) {
  var d = PLDRAG;
  if (!d || e.pointerId !== d.pid) return;
  PLDRAG = null;
  if (!d.moved) return;                  // an ordinary click: the click handler opens the playlist
  e.preventDefault();
  try { ui.navPls.releasePointerCapture(e.pointerId); } catch (x) {}
  if (d.mark && d.mark.parentNode) d.mark.parentNode.removeChild(d.mark);
  d.item.removeAttribute('data-drag');
  ui.navPls.removeAttribute('data-dragging');
  PLDRAG_NOCLICK = performance.now() + 400;          // the click that follows a drag is not a click
  if (e.type === 'pointercancel' || d.slot === undefined) return;
  var from = orderedPlaylists().map(function (p) { return p.id; }).indexOf(d.id);   // (as shown)
  movePlaylist(d.id, d.slot > from ? d.slot - 1 : d.slot);
}
var PLDRAG_NOCLICK = 0;
function syncNav() {
  if (!ui.nav) return;
  var v = B.view, key = '';
  if (v) {
    key = v.kind === 'playlist' ? 'playlist:' + v.id
      : v.kind === 'album' ? 'albums'
      : v.kind === 'artist' ? 'artists'
      : v.kind;
  }
  var items = ui.nav.querySelectorAll('[data-go]');
  for (var i = 0; i < items.length; i++)
    items[i].setAttribute('aria-current', items[i].getAttribute('data-go') === key ? 'true' : 'false');
}
function onNavClick(e) {
  if (performance.now() < PLDRAG_NOCLICK) { e.preventDefault(); return; }
  var b = e.target.closest && e.target.closest('[data-go]');
  if (!b) { onActClick(e); return; }
  if (e.detail > 0) b.blur();
  var key = b.getAttribute('data-go');
  if (ui.search) ui.search.value = '';
  if (key.indexOf('playlist:') === 0) {
    var id = key.slice(9), pl = null, list = DB.playlists || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) pl = list[i];
    go({ kind: 'playlist', id: id, name: pl ? pl.n : 'Playlist', art: pl ? pl.art : '' });
  } else {
    go({ kind: key });
  }
}

// ---- clicks and keys in the browser ----
function selectRow(i) {
  B.sel = i;
  if (B.vlist) { B.vlist.update(true); B.vlist.reveal(i); }
}
function onBodyClick(e) {
  var t = e.target;
  if (!t.closest) return;
  // the second half of a double-click whose first half opened a tile: not meant for the new view
  if (e.detail > 1 && performance.now() - (B.tileAt || -1e9) < 500) return;
  var tile = t.closest('.mpg-tile');
  if (tile) {
    if (e.detail >= 1) B.tileAt = performance.now();
    var sn = tile.getAttribute('data-sec'), idx = +tile.getAttribute('data-i');
    openTile(sn ? (B.secs[sn] && B.secs[sn].items[idx]) : (B.tiles && B.tiles[idx]));
    return;
  }
  var row = t.closest('.mpr'), more = t.closest('[data-more], [data-all]');
  if (more) {                          // (search results: SHOW MORE under a section, SHOW ALL beside the artists)
    if (e.type !== 'click') return;
    var sc = B.secs[more.getAttribute('data-all')];
    if (sc && sc.fold) sc.fold(more.getAttribute('aria-expanded') !== 'true');
    else moreOf(more.getAttribute('data-more'));
    return;
  }
  if (!row) { onActClick(e); return; }
  var key = t.closest('[data-row]');
  if (key) {                           // one of the row's own keys: + (add to library) or ... (menu)
    var song = rowSong(row);
    if (e.type !== 'click' || !song) return;
    if (e.detail > 0) key.blur();
    if (key.getAttribute('data-row') === 'add') doAddToLibrary(song);
    else {
      var box = key.getBoundingClientRect();
      openSongMenu(song, box.right - 236, box.bottom + 4, rowOpts(row));
    }
    return;
  }
  var i = +row.getAttribute('data-i'), secName = row.getAttribute('data-sec');
  if (row.getAttribute('data-kind') === 'artist') {
    var a = secName ? B.secs[secName].items[i] : (B.items && B.items[i]);
    if (a) go({ kind: 'artist', id: a.id, name: a.n });
    return;
  }
  if (secName) {                       // a song among search results
    var old = ui.bBody.querySelector('.mpr[data-sel="1"]');
    if (old) old.removeAttribute('data-sel');
    row.setAttribute('data-sel', '1');
    if (e.type === 'dblclick' && B.secs[secName].play) B.secs[secName].play(i);
    return;
  }
  if (!B.items || !B.items[i]) return;
  selectRow(i);
  if (e.type === 'dblclick' && B.play) B.play(i);
}

// what the menu of a row can do besides: play it, take it out of the playlist on screen
function rowOpts(row) {
  var v = B.view, o = { play: rowPlay(row) };
  if (v && v.kind === 'playlist' && !row.getAttribute('data-sec') && isLibId('playlist', v.id))
    (DB.playlists || []).forEach(function (p) { if (p.id === v.id && p.ed === true) o.pl = p; });
  return o;
}
// right-click on a song: its menu
function onBodyMenu(e) {
  var row = e.target.closest && e.target.closest('.mpr');
  if (!row || row.getAttribute('data-kind') === 'artist') return;
  var song = rowSong(row);
  if (!song || !song.id) return;
  e.preventDefault();
  if (row.getAttribute('data-sec')) {
    var old = ui.bBody.querySelector('.mpr[data-sel="1"]');
    if (old) old.removeAttribute('data-sel');
    row.setAttribute('data-sel', '1');
  } else {
    B.sel = +row.getAttribute('data-i');
    if (B.vlist) B.vlist.update(true);
  }
  openSongMenu(song, e.clientX, e.clientY, rowOpts(row));
}
// ...and on a row of the queue
function onListMenu(e) {
  var row = e.target.closest && e.target.closest('.mpc-row');
  if (!row) return;
  var i = parseInt(row.getAttribute('data-i'), 10), it = queueItems()[i];
  if (!it) return;
  e.preventDefault();
  queueSelect(row);
  QV.on = true;
  openSongMenu(songFromItem(it), e.clientX, e.clientY, i === curIndex() ? {} : {
    play: function () { jumpTo(i, row.getAttribute('data-id') || ''); },
    q: rowOpen(row) ? { i: i, id: row.getAttribute('data-id') || '' } : null
  });
}

function onSearchInput() {
  clearTimeout(B.searchTimer);
  // (one letter may be the first of many: a little more time. One sign can
  // also be all there is to type - 嵐 is a band - so it is looked for, too.)
  B.searchTimer = setTimeout(function () {
    var term = ui.search.value.trim();
    if (!term) {
      if (B.view && B.view.kind === 'search') {
        var v = B.hist.pop() || { kind: 'recent' };
        B.view = v;
        renderView();
      }
      return;
    }
    go({ kind: 'search', term: term });
  }, ui.search.value.trim().length === 1 ? 600 : 320);
}

// What changed when signing in or out, or when the player first appears.
function onAuthChange() {
  if (!S.music) return;
  dlog(authorized() ? 'signed in' : 'not signed in');
  if (authorized()) {
    renderNavPlaylists();
    loadPlaylists().catch(function () {});
    // warm the big lists a little later so the first screen comes up first
    setTimeout(function () { if (authorized() && DB.songsState === 'idle') loadSongs(function () { if (B.view && B.view.kind === 'songs') renderView(); }); }, 2500);
    setTimeout(function () { if (authorized()) { loadAlbums().catch(function () {}); loadArtists().catch(function () {}); } }, 6000);
  } else {
    dropCache();
    renderNavPlaylists();
  }
  if (S.mode === 'full') renderView();
  lyRefresh(true);
}

// ============================================================================
// Other sites, through the app
// Apple's page may only talk to Apple (its Content-Security-Policy says so),
// so what the recommendations need from elsewhere - Deezer's public lists of
// related artists - is fetched for it by the app: MusicPlayer.exe on Windows,
// the extension on a Mac. Both carry nothing but GET requests to
// api.deezer.com, and say they can by having "net" among their caps.
//   page -> app   net|<n>|<address>
//   app -> page   net|<n>|<status>|<text>      (status 0: no answer)
// ============================================================================
var NET = { n: 0, wait: Object.create(null) };
function netOk() { return /\bnet\b/.test(NP.caps || ''); }
function netGet(url) {
  var site = String(url).split('/')[2] || 'the site';
  if (!netOk()) return Promise.reject(new Error('this copy of the app cannot ask other sites'));
  return new Promise(function (ok, bad) {
    var id = String(++NET.n);
    var timer = setTimeout(function () { delete NET.wait[id]; bad(new Error('no answer from ' + site)); }, 15000);
    NET.wait[id] = function (status, text) {
      clearTimeout(timer);
      delete NET.wait[id];
      if (status >= 200 && status < 300) ok(text);
      else bad(new Error(status ? site + ' answered ' + status : 'could not reach ' + site));
    };
    send('net|' + id + '|' + url);
  });
}
function netDone(d) {                  // net|<n>|<status>|<text>
  var a = d.indexOf('|', 4), b = a < 0 ? -1 : d.indexOf('|', a + 1), fn;
  if (b < 0) return;
  fn = NET.wait[d.slice(4, a)];
  if (fn) fn(parseInt(d.slice(a + 1, b), 10) || 0, d.slice(b + 1));
}

// ============================================================================
// Recommendations
// GET RECOMMENDATIONS (under the queue) opens a small window of songs that go
// with the one playing. They are worked out here, not asked of Apple:
//   1. Who is related to the song's artist: Deezer's public list of related
//      artists (no account or key needed; asked through the app, see above),
//      with the artist found by the song's ISRC. Without it (an app that
//      cannot ask, or no answer) they come from the artist's own best-known
//      songs and the chart of the song's genre.
//   2. What to choose from: those artists' best-known songs, found in Apple
//      Music's catalogue by ISRC, a few of the artist's own, and songs in the
//      listener's library by any of them.
//   3. A score for each: how closely related its artist is (38 %), how many
//      genres it shares with the song (22 %), how near its tempo is (22 %;
//      half or double time counts half; the tempos come from the previews,
//      as on the deck - see "Tempo"), how near in years (10 %), and how well
//      known it is (8 %).
//   4. The best eight, at most two per artist (one by the song's own), none
//      that is playing, queued, or was shown already. MORE: the next eight.
// Each can be played now (the queue stays), next, or at the end of the queue;
// right-click for the song menu (add to the library or a playlist).
// ============================================================================
var SG = {
  open: false, tok: 0, busy: false,
  seed: null,                    // the song they are for: {cid, n, a, g, y, isrc, ar, pv, bpm}
  pool: [],                      // what to choose from (see sgCand), best first
  shown: [],                     // the ones on screen
  seen: Object.create(null),     // catalogue ids shown for this song already
  src: '', err: ''               // where the related artists came from ('deezer' or ''), or why not
};

// ---- names, for comparing ----
// lower case, no accents, no punctuation (letters of every script stay)
var NAME_GAP = (function () {
  try { return new RegExp('[^\\p{L}\\p{N}]+', 'gu'); } catch (e) { return /[\s!-\/:-@\[-`{-~\u00a0-\u00bf\u2000-\u206f\u3000-\u303f\uff01-\uff0f]+/g; }
})();
function nameKey(s) {
  s = String(s || '').toLowerCase();
  try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  return s.replace(/&/g, ' and ').replace(NAME_GAP, ' ').trim();
}
// "Daft Punk, Pharrell Williams & Nile Rodgers" -> "Daft Punk" (for telling artists apart)
function firstArtist(s) {
  s = String(s || '').trim();
  return s.split(/\s*,\s*|\s+(?:&|feat\.?|ft\.?|featuring|with|x)\s+/i)[0].trim() || s;
}
function artistKey(s) { return nameKey(firstArtist(s)); }
// "Get Lucky (Radio Edit)" and "Get Lucky - Remastered" are the same song
function titleKey(s) { return nameKey(String(s || '').replace(/\s*[(\[][^)\]]*[)\]]/g, '').replace(/\s+-\s+.*$/, '')); }
// Is the artist (artistKey) among those credited? "Earth, Wind & Fire" as a whole,
// or one of "Daft Punk, Pharrell Williams & Nile Rodgers" - but not "Justice Crew" for "Justice".
function hasArtist(name, key) {
  if (!key) return false;
  var full = nameKey(name);
  if (full === key) return true;
  if ((' ' + full + ' ').indexOf(' ' + key + ' ') < 0) return false;
  return String(name || '').split(/\s*,\s*|\s+(?:&|and|feat\.?|ft\.?|featuring|with|x|vs\.?)\s+/i)
    .some(function (p) { return nameKey(p) === key; });
}

// ---- Apple's catalogue: what it says about songs ----
var SONGS = Object.create(null);         // catalogue id -> songPack()
function songPack(x) {
  var a = x.attributes || {}, ar = x.relationships && x.relationships.artists && x.relationships.artists.data, pv = a.previews && a.previews[0];
  return {
    cid: String(x.id), n: a.name || 'Unknown', a: a.artistName || '', al: a.albumName || '',
    d: Math.round((a.durationInMillis || 0) / 1000), art: (a.artwork && a.artwork.url) || '', tn: a.trackNumber || 0,
    g: (a.genreNames || []).filter(function (g) { return g && g !== 'Music'; }),
    date: a.releaseDate || '', y: parseInt(String(a.releaseDate || '').slice(0, 4), 10) || 0,
    isrc: String(a.isrc || '').toUpperCase(), pv: (pv && pv.url) || '', ar: ar && ar[0] ? String(ar[0].id) : '',
    clean: a.contentRating === 'clean'
  };
}
function songInfo(cid) {
  cid = String(cid || '');
  if (SONGS[cid]) return Promise.resolve(SONGS[cid]);
  if (!/^\d+$/.test(cid)) return Promise.reject(new Error('not in Apple Music\'s catalogue'));
  return api('/v1/catalog/' + storefront() + '/songs/' + cid).then(function (d) {
    var x = d.data && d.data[0];
    if (!x) throw new Error('not in Apple Music\'s catalogue');
    return (SONGS[cid] = songPack(x));
  });
}
// Several at once; resolves when all that Apple knows are in SONGS.
function songInfos(cids) {
  var need = [], parts = [], i;
  cids.forEach(function (c) { c = String(c || ''); if (/^\d+$/.test(c) && !SONGS[c] && need.indexOf(c) < 0) need.push(c); });
  for (i = 0; i < need.length; i += 100) parts.push(need.slice(i, i + 100));
  return Promise.all(parts.map(function (part) {
    return api('/v1/catalog/' + storefront() + '/songs', { ids: part.join(',') }).then(function (d) {
      (d.data || []).forEach(function (x) { SONGS[String(x.id)] = songPack(x); });
    }, function () {});
  }));
}
// The songs with these ISRCs, one each. A recording comes on several albums:
// the first one out that has a preview, and not the "clean" edit if there is
// another. Resolves with {ISRC: songPack()}.
function songsByIsrc(isrcs) {
  var uniq = [], out = Object.create(null), parts = [], i;
  isrcs.forEach(function (x) { x = String(x || '').toUpperCase(); if (/^[A-Z0-9]{12}$/.test(x) && uniq.indexOf(x) < 0) uniq.push(x); });
  for (i = 0; i < uniq.length; i += 10) parts.push(uniq.slice(i, i + 10));
  return Promise.all(parts.map(function (part) {
    return api('/v1/catalog/' + storefront() + '/songs', { 'filter[isrc]': part.join(',') }).then(function (d) {
      (d.data || []).forEach(function (x) {
        var s = songPack(x), have = out[s.isrc];
        if (!s.isrc || !s.pv) return;
        if (!have || (have.clean && !s.clean) || (have.clean === s.clean && s.date && (!have.date || s.date < have.date))) out[s.isrc] = s;
      });
    }, function () {});
  })).then(function () {
    Object.keys(out).forEach(function (k) { if (!SONGS[out[k].cid]) SONGS[out[k].cid] = out[k]; });
    return out;
  });
}
// The catalogue's copy of a song that is only in the library (an upload), by name.
function songByName(title, artist) {
  var ak = artistKey(artist), tk = titleKey(title);
  return api('/v1/catalog/' + storefront() + '/search', { term: (firstArtist(artist) + ' ' + title).slice(0, 120), types: 'songs', limit: 10 }).then(function (d) {
    var list = (d.results && d.results.songs && d.results.songs.data) || [], i, s;
    for (i = 0; i < list.length; i++) {
      s = songPack(list[i]);
      if (titleKey(s.n) === tk && hasArtist(s.a, ak)) { SONGS[s.cid] = s; return s; }
    }
    return null;
  });
}
// An artist's best-known songs, from the catalogue (for when Deezer cannot be asked).
function appleTop(artistId, n) {
  if (!artistId) return Promise.resolve([]);
  return api('/v1/catalog/' + storefront() + '/artists/' + encodeURIComponent(artistId) + '/view/top-songs', { limit: n }).then(function (d) {
    return (d.data || []).map(function (x) { var s = songPack(x); if (!SONGS[s.cid]) SONGS[s.cid] = s; return s; });
  }, function () { return []; });
}
// The chart of the song's first genre (other than "Music").
function appleChart(cid, n) {
  return api('/v1/catalog/' + storefront() + '/songs/' + cid + '/genres').then(function (d) {
    var g = (d.data || []).filter(function (x) { return x.attributes && x.attributes.name !== 'Music'; })[0];
    if (!g) return [];
    return api('/v1/catalog/' + storefront() + '/charts', { types: 'songs', genre: g.id, limit: n }).then(function (c) {
      var ch = c.results && c.results.songs && c.results.songs[0];
      return ((ch && ch.data) || []).map(function (x) { var s = songPack(x); if (!SONGS[s.cid]) SONGS[s.cid] = s; return s; });
    });
  }).then(null, function () { return []; });
}

// ---- Deezer: who is related to whom ----
function dzGet(path) {
  return netGet('https://api.deezer.com/' + path).then(function (text) {
    var j = JSON.parse(text);
    if (j && j.error) throw new Error('Deezer: ' + (j.error.message || j.error.type || 'refused'));
    return j;
  });
}
// The song's artist on Deezer: by the song's ISRC (the very recording), else by name.
function dzArtistOf(seed) {
  var byIsrc = seed.isrc ? dzGet('track/isrc:' + encodeURIComponent(seed.isrc)).then(function (t) {
    return t && t.artist && t.artist.id ? { dz: String(t.artist.id), n: t.artist.name || '' } : null;
  }, function () { return null; }) : Promise.resolve(null);
  return byIsrc.then(function (a) {
    var name = firstArtist(seed.a), want = [nameKey(seed.a), nameKey(name)];
    if (a || !name) return a;
    return dzGet('search/artist?limit=5&q=' + encodeURIComponent(name)).then(function (j) {
      var list = (j && j.data) || [], i;
      for (i = 0; i < list.length; i++) if (want.indexOf(nameKey(list[i].name)) >= 0) return { dz: String(list[i].id), n: list[i].name };
      return null;
    });
  });
}
// Resolves with {list: [{dz, n, rank}] most related first, self: the song's own artist, src}.
function sgRelated(seed) {
  if (!netOk()) return Promise.resolve({ list: [], self: null, src: '', err: 'the app cannot ask Deezer' });
  return dzArtistOf(seed).then(function (a) {
    if (!a) return { list: [], self: null, src: '', err: 'Deezer does not know the artist' };
    return dzGet('artist/' + a.dz + '/related?limit=20').then(function (j) {
      var list = ((j && j.data) || []).filter(function (x) { return x && x.id && x.name; })
        .map(function (x, i) { return { dz: String(x.id), n: x.name, rank: i }; });
      return { list: list, self: a, src: list.length ? 'deezer' : '', err: list.length ? '' : 'Deezer lists no related artists' };
    });
  });
}
// An artist's best-known songs on Deezer, with their ISRCs: n at most, one per title.
// (A search by the name, kept to the artist's own tracks by its id: Deezer's
// artist:"..." filter matches almost nothing, and its "top" list has no ISRCs.)
function dzTop(a, n) {
  return dzGet('search/track?limit=40&q=' + encodeURIComponent(String(a.n).slice(0, 80))).then(function (j) {
    var out = [], had = Object.create(null);
    ((j && j.data) || []).filter(function (t) { return t && t.isrc && t.artist && String(t.artist.id) === a.dz; })
      .sort(function (x, y) { return (y.rank || 0) - (x.rank || 0); })
      .forEach(function (t) {
        var k = titleKey(t.title_short || t.title || '');
        if (out.length >= n || !k || had[k]) return;
        had[k] = true;
        out.push({ isrc: String(t.isrc).toUpperCase(), rank: t.rank || 0 });
      });
    return out;
  }, function () { return []; });
}

// ---- working them out ----
// A candidate. s: the song as the lists know it (what PLAY, the queue and the
// song menu take); cat: its catalogue id; and what it is scored on.
function sgCand(info, lib) {
  var s = lib || { id: info.cid, cid: '', n: info.n, a: info.a, al: info.al, d: info.d, art: info.art, tn: info.tn };
  return {
    s: s, cat: info ? info.cid : String((lib && lib.cid) || ''),
    g: info ? info.g : [], y: info ? info.y : 0, pv: info ? info.pv : '',
    bpm: undefined,              // undefined: not worked out yet, null: cannot be, else BPM (0: no steady beat)
    rel: 0, pop: 0.4, own: false, lib: !!lib, like: '', score: 0
  };
}

function sgCompute(seedCid, say) {
  var seed, rel = { list: [], self: null, src: '', err: '' };
  return songInfo(seedCid).then(function (s) {
    seed = { cid: s.cid, n: s.n, a: s.a, g: s.g, y: s.y, isrc: s.isrc, ar: s.ar, pv: s.pv, bpm: null };
    return Promise.all([
      tempoOf(s.cid, s.pv, true).then(function (b) { seed.bpm = b; }),
      sgRelated(seed).then(function (r) { rel = r; }, function (e) { rel.err = errText(e); })
    ]);
  }).then(function () {
    if (rel.err) dlog('recommendations: no related artists: ' + rel.err);
    say('LOOKING FOR THEIR SONGS');
    return sgGather(seed, rel);
  }).then(function (pool) {
    return { seed: seed, pool: pool, src: rel.src, err: rel.err };
  });
}

// What to choose from (see "Recommendations" above), scored without tempos yet.
function sgGather(seed, rel) {
  var pool = [], byCat = Object.create(null), seedKey = titleKey(seed.n) + '|' + artistKey(seed.a), jobs = [];
  function add(info, lib, how) {
    var cat = info ? info.cid : String((lib && lib.cid) || '');
    if (cat && cat === seed.cid) return;
    var name = info ? info.n : lib.n, who = info ? info.a : lib.a;
    if (titleKey(name) + '|' + artistKey(who) === seedKey) return;
    var c = cat && byCat[cat];
    if (c) {                                          // found twice: keep the better reason, and that it is in the library
      if (how.rel > c.rel) { c.rel = how.rel; c.like = how.like || ''; c.own = !!how.own; }
      if (lib && !c.lib) { c.s = lib; c.lib = true; }
      if (how.pop > c.pop) c.pop = how.pop;
      return;
    }
    c = sgCand(info, lib);
    c.rel = how.rel; c.like = how.like || ''; c.own = !!how.own;
    if (how.pop !== undefined) c.pop = how.pop;
    pool.push(c);
    if (cat) byCat[cat] = c;
  }
  var top = rel.list.slice(0, 10), ownKey = artistKey(seed.a);
  if (top.length) {
    // the related artists' best-known songs (Deezer gives their ISRCs), and the artist's own
    jobs.push(Promise.all(top.map(function (r) { return dzTop(r, 3); }).concat([rel.self ? dzTop(rel.self, 4) : Promise.resolve([])]))
      .then(function (lists) {
        var want = [], most = 1;
        lists.forEach(function (l, i) {
          l.forEach(function (t) {
            most = Math.max(most, t.rank);
            want.push({ isrc: t.isrc, rank: t.rank, r: top[i] || null });
          });
        });
        return songsByIsrc(want.map(function (w) { return w.isrc; })).then(function (map) {
          want.forEach(function (w) {
            var s = map[w.isrc];
            if (!s) return;
            var pop = Math.sqrt(w.rank / most);
            if (w.r) add(s, null, { rel: 1 - w.r.rank / 14, like: w.r.n, pop: pop });
            else add(s, null, { rel: 0.55, own: true, pop: pop });
          });
        });
      }));
  } else {
    // nothing from Deezer: the artist's own best-known songs, and the genre's chart
    jobs.push(appleTop(seed.ar, 6).then(function (list) {
      list.forEach(function (s, i) { add(s, null, { rel: 0.55, own: hasArtist(s.a, ownKey), pop: 1 - i / 12 }); });
    }));
    jobs.push(appleChart(seed.cid, 40).then(function (list) {
      list.forEach(function (s, i) { add(s, null, { rel: hasArtist(s.a, ownKey) ? 0.55 : 0.25, own: hasArtist(s.a, ownKey), pop: 1 - i / 60 }); });
    }));
  }
  // the listener's own songs by any of those artists (three each at most, a fresh pick every time)
  var who = top.map(function (r) { return { key: nameKey(r.n), rel: 1 - r.rank / 14, like: r.n, own: false }; });
  if (ownKey) who.push({ key: ownKey, rel: 0.55, like: '', own: true });
  var mine = [], per = Object.create(null), order = [], i, j, s;
  for (i = 0; i < DB.songs.length; i++) order.push(i);
  for (i = order.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); s = order[i]; order[i] = order[j]; order[j] = s; }
  for (i = 0; i < order.length && mine.length < 40; i++) {
    s = DB.songs[order[i]];
    if (!s) continue;
    for (j = 0; j < who.length; j++) {
      if (!hasArtist(s.a, who[j].key)) continue;
      if ((per[j] || 0) < 3) { per[j] = (per[j] || 0) + 1; mine.push({ s: s, w: who[j] }); }
      break;
    }
  }
  jobs.push(songInfos(mine.map(function (x) { return x.s.cid; })).then(function () {
    mine.forEach(function (x) { add(SONGS[x.s.cid] || null, x.s, { rel: x.w.rel, like: x.w.like, own: x.w.own }); });
  }));
  return Promise.all(jobs).then(function () {
    pool.forEach(function (c) { c.score = sgScore(seed, c); });
    pool.sort(function (a, b) { return b.score - a.score; });
    return pool;
  });
}

function sgGenres(a, b) {
  if (!a.length || !b.length) return 0.3;
  var n = 0;
  a.forEach(function (g) { if (b.indexOf(g) >= 0) n++; });
  return n / (a.length + b.length - n);
}
function sgTempo(a, b) {
  if (!(a > 0) || !(b > 0)) return 0.4;                // not known: neither for nor against
  var d = Math.abs(Math.log(b / a) / Math.LN2), d2 = Math.abs(d - 1);
  return Math.max(Math.exp(-0.5 * (d / 0.07) * (d / 0.07)), 0.5 * Math.exp(-0.5 * (d2 / 0.07) * (d2 / 0.07)));
}
function sgYears(a, b) { return a && b ? Math.exp(-Math.abs(a - b) / 10) : 0.5; }
function sgScore(seed, c) {
  return 0.38 * c.rel + 0.22 * sgGenres(seed.g, c.g) + 0.22 * sgTempo(seed.bpm, c.bpm) + 0.10 * sgYears(seed.y, c.y) + 0.08 * c.pop;
}

// The next eight: the best dozen not shown yet get their tempos worked out
// first, then all are scored again and the eight picked - at most two per
// artist (one by the song's own). Picked ones whose tempo is still to do (they
// rose on the others' falling) get theirs too, and the picking is done again
// (twice at most), so the eight shown nearly always have their BPM.
function sgBatch(tok, say) {
  var seed = SG.seed, queued = Object.create(null), first = [], round = 0, done = 0, total = 0, i, c;
  queueItems().forEach(function (it) { var k = itemCatalogId(it); if (k) queued[k] = true; });
  function open(c) { return !SG.seen[c.cat || 'lib:' + c.s.id] && !(c.cat && queued[c.cat]); }
  function untimed(c) {
    if (c.bpm !== undefined) return false;
    if (c.cat in TEMPO.map) { c.bpm = TEMPO.map[c.cat]; return false; }
    return true;
  }
  function time(list) {
    list = list.filter(untimed);
    if (!list.length) return Promise.resolve();
    total += list.length;
    say('LISTENING TO ' + total + ' PREVIEWS FOR THEIR TEMPO');
    return Promise.all(list.map(function (c) {
      return tempoOf(c.cat, c.pv).then(function (b) {
        c.bpm = b;
        if (tok === SG.tok) say('LISTENING TO PREVIEWS FOR THEIR TEMPO  ' + (++done) + '/' + total);
      });
    }));
  }
  function pickEight() {
    SG.pool.forEach(function (c) { c.score = sgScore(seed, c); });
    SG.pool.sort(function (a, b) { return b.score - a.score; });
    var pick = [], per = Object.create(null), j, x, k;
    for (j = 0; j < SG.pool.length && pick.length < 8; j++) {
      x = SG.pool[j];
      if (!open(x)) continue;
      k = artistKey(x.s.a);
      if ((per[k] || 0) >= (x.own ? 1 : 2)) continue;
      per[k] = (per[k] || 0) + 1;
      pick.push(x);
    }
    return pick;
  }
  for (i = 0; i < SG.pool.length && first.length < 12; i++) {
    c = SG.pool[i];
    if (open(c) && untimed(c)) first.push(c);
  }
  return time(first).then(function again() {
    if (tok !== SG.tok) return null;
    var pick = pickEight(), left = pick.filter(untimed);
    if (left.length && ++round <= 2) return time(left).then(again);
    pick.forEach(function (x) { SG.seen[x.cat || 'lib:' + x.s.id] = true; });
    return pick;
  });
}

// ---- the window ----
function sgOpen() {
  if (!ui.sg) return;
  closeMenu();
  SG.open = true;
  ui.sg.setAttribute('data-open', '1');
  if (ui.sgKey) ui.sgKey.setAttribute('aria-expanded', 'true');
  sgPlace();
  var it = nowItem(), cid = it ? itemCatalogId(it) : '';
  // the same song as last time, or still at work on it: the same list (MORE for others)
  if (SG.seed && it && (cid ? cid === SG.seed.cid : SG.seed.from === itemInfo(it).id) && (SG.shown.length || SG.busy)) { if (!SG.busy) sgRender(); return; }
  sgRun();
}
function sgClose() {
  if (!ui.sg || !SG.open) return;
  SG.open = false;
  ui.sg.setAttribute('data-open', '0');
  if (ui.sgKey) ui.sgKey.setAttribute('aria-expanded', 'false');
}
// Beside GET RECOMMENDATIONS: above it (growing upwards) when there is more
// room there, else below it; in a corner when the key is out of sight.
function sgPlace() {
  if (!ui.sg || !SG.open) return;
  var win = drawWin(), W = win.innerWidth, H = win.innerHeight, st = ui.sg.style, pad = 8;
  var r = ui.sgKey && ui.sgKey.isConnected ? ui.sgKey.getBoundingClientRect() : null;
  st.left = st.top = st.right = st.bottom = st.maxHeight = '';
  if (!r || !r.width || !r.height) return;                                 // (player.css: the bottom right corner)
  var w = Math.min(440, W - 2 * pad), left = Math.max(pad, Math.min(r.right - w, W - w - pad));
  st.left = Math.round(left) + 'px';
  st.right = 'auto';
  if (r.top - pad >= H - r.bottom - pad) {
    st.bottom = Math.round(H - r.top + 6) + 'px';
    st.maxHeight = Math.round(Math.max(160, Math.min(560, r.top - 6 - pad))) + 'px';
  } else {
    st.top = Math.round(r.bottom + 6) + 'px';
    st.bottom = 'auto';
    st.maxHeight = Math.round(Math.max(160, Math.min(560, H - r.bottom - 6 - pad))) + 'px';
  }
}

// Work them out afresh for the song playing.
function sgRun() {
  var it = nowItem(), tok = ++SG.tok;
  SG.shown = [];
  SG.pool = [];
  SG.seen = Object.create(null);
  if (!it) {
    SG.seed = null;
    SG.busy = false;
    sgRender();
    sgSay('PLAY A SONG FIRST: THE RECOMMENDATIONS ARE FOR THE SONG THAT IS PLAYING', 'warn');
    return;
  }
  var info = itemInfo(it), cid = itemCatalogId(it);
  SG.busy = true;
  SG.seed = { cid: cid, n: info.title, a: info.artist, g: [], y: 0, bpm: null, from: info.id };
  sgRender();
  function say(text) { if (tok === SG.tok) sgSay(text, 'busy'); }
  say('FINDING SONGS THAT GO WITH ' + info.title.toUpperCase());
  dlog('recommendations: for ' + (cid || 'an upload'));
  (cid ? Promise.resolve(cid) : songByName(info.title, info.artist).then(function (s) {
    if (!s) throw new Error('this song is not in Apple Music\'s catalogue');
    return s.cid;
  })).then(function (c) {
    return sgCompute(c, say);
  }).then(function (res) {
    if (tok !== SG.tok) return null;
    res.seed.from = info.id;
    SG.seed = res.seed;
    SG.pool = res.pool;
    SG.src = res.src;
    SG.err = res.err;
    return sgBatch(tok, say);
  }).then(function (pick) {
    if (tok !== SG.tok || !pick) return;
    SG.busy = false;
    SG.shown = pick;
    sgRender();
    sgSay(pick.length ? '' : 'NO RECOMMENDATIONS FOUND FOR THIS SONG', pick.length ? '' : 'warn');
    dlog('recommendations: ' + pick.length + ' of ' + SG.pool.length + (SG.src ? ', related artists from ' + SG.src : ', without related artists'));
  }, function (e) {
    if (tok !== SG.tok) return;
    SG.busy = false;
    sgRender();
    sgSay('COULD NOT GET RECOMMENDATIONS: ' + errText(e).toUpperCase(), 'warn');
    dlog('recommendations failed: ' + errText(e));
  });
}

function sgMore() {
  if (SG.busy || !SG.seed || !SG.pool.length) { if (!SG.busy) sgRun(); return; }
  var tok = ++SG.tok;
  SG.busy = true;
  sgSyncKeys();
  function say(text) { if (tok === SG.tok) sgSay(text, 'busy'); }
  sgBatch(tok, say).then(function (pick) {
    if (tok !== SG.tok || !pick) return;
    SG.busy = false;
    if (pick.length) { SG.shown = pick; sgRender(); sgSay(''); }
    else { sgSyncKeys(); sgSay('THAT IS ALL FOR THIS SONG - PLAY ANOTHER AND ASK AGAIN', 'warn'); }
  }, function (e) {
    if (tok !== SG.tok) return;
    SG.busy = false;
    sgSyncKeys();
    sgSay('COULD NOT GET MORE: ' + errText(e).toUpperCase(), 'warn');
  });
}

function sgSay(text, kind) {
  if (!ui.sgNote) return;
  ui.sgNote.textContent = text || '';
  ui.sgNote.hidden = !text;
  ui.sgNote.setAttribute('data-kind', kind || '');
}

// Why it is on the list, in a few words.
function sgWhy(c) {
  var seed = SG.seed || {}, bits = [], shared = (seed.g || []).filter(function (g) { return c.g.indexOf(g) >= 0; });
  if (c.own) bits.push('same artist');
  else if (c.like) bits.push('related artist');
  if (shared.length) bits.push(shared[0]);
  if (seed.bpm > 0 && c.bpm > 0) {
    var r = c.bpm / seed.bpm;
    if (Math.abs(r - 1) <= 0.02) bits.push('same tempo');
    else if (Math.abs(r - 1) <= 0.06) bits.push('similar tempo');
    else if (Math.abs(r - 2) <= 0.12 || Math.abs(r - 0.5) <= 0.03) bits.push(r > 1 ? 'double time' : 'half time');
  }
  if (c.lib) bits.push('in your library');
  return bits.join(' · ');
}
function sgBpmText(c) { return c.bpm > 0 ? c.bpm + ' BPM' : '— BPM'; }

function sgRender() {
  if (!ui.sg) return;
  var seed = SG.seed, frag = document.createDocumentFragment();
  // the song they are for
  var kids = [h('span', { class: 'mps-for-k', text: 'FOR' })];
  if (seed) {
    var bits = [];
    if (seed.bpm > 0) bits.push(seed.bpm + ' BPM');
    if (seed.g && seed.g.length) bits.push(seed.g.slice(0, 2).join(', '));
    kids.push(h('span', { class: 'mps-for-t', text: seed.n + (seed.a ? ' — ' + seed.a : '') }));
    if (bits.length) kids.push(h('span', { class: 'mps-for-m', text: bits.join(' · ') }));
  } else kids.push(h('span', { class: 'mps-for-t', text: 'the song that is playing' }));
  ui.sgFor.replaceChildren.apply(ui.sgFor, kids);
  SG.shown.forEach(function (c, i) {
    var why = sgWhy(c);
    frag.appendChild(h('div', { class: 'mps-row', 'data-i': String(i), role: 'listitem', title: c.s.n + ' - ' + c.s.a + '\nDouble-click to play it now; right-click for more' },
      h('img', { class: 'mps-art', alt: '', src: c.s.art ? artUrl(c.s.art, 40) : (__MP_ICON || null), loading: 'lazy' }),
      h('div', { class: 'mps-tx' },
        h('div', { class: 'mps-t', text: c.s.n }),
        h('div', { class: 'mps-a' }, h('span', { class: 'mps-who', text: c.s.a }), why ? h('span', { class: 'mps-why', text: '  ·  ' + why }) : null)),
      h('span', { class: 'mps-bpm', text: sgBpmText(c) }),
      h('span', { class: 'mps-keys' },
        h('button', { class: 'mp-key mps-key', type: 'button', 'data-sg': 'play', title: 'Play it now (the queue stays as it is)', 'aria-label': 'Play ' + c.s.n + ' now' }, svg(I.play)),
        h('button', { class: 'mp-key mps-key', type: 'button', 'data-sg': 'next', title: 'Play it next', 'aria-label': 'Play ' + c.s.n + ' next' }, svg(I.next)),
        h('button', { class: 'mp-key mps-key', type: 'button', 'data-sg': 'later', title: 'Add it to the end of the queue', 'aria-label': 'Add ' + c.s.n + ' to the queue' }, svg(I.plus)))));
  });
  if (!SG.shown.length && !SG.busy && seed) frag.appendChild(h('div', { class: 'mps-empty', text: 'Nothing to show.' }));
  ui.sgList.replaceChildren(frag);
  ui.sgList.scrollTop = 0;
  ui.sgFrom.textContent = SG.src === 'deezer' ? 'Related artists from Deezer · tempos from Apple\'s previews · picked here'
    : seed && !SG.busy && SG.pool.length ? 'Without related artists (' + (SG.err || 'not asked') + '): the artist\'s own songs and the genre\'s chart' : '';
  sgSyncKeys();
}
// MORE and QUEUE ALL only when they can do something; "FOR THIS SONG" when another one plays now.
function sgSyncKeys() {
  if (!ui.sg) return;
  var it = nowItem(), cid = it ? itemCatalogId(it) : '', seed = SG.seed;
  var other = !!it && (!seed || (cid ? cid !== seed.cid : itemInfo(it).id !== seed.from));
  ui.sgMore.disabled = SG.busy || !SG.pool.length;
  ui.sgAll.disabled = SG.busy || !SG.shown.length;
  ui.sgNow.hidden = !other || SG.busy;
}

// The songs on the list: play now, next, later.
function sgPlay(c) {
  var m = S.music;
  if (!m || !c) return;
  if (!queueItems().length || typeof m.playNext !== 'function') { startQueue({ songs: [c.s.id] }, undefined, { id: c.s.id, cid: c.s.cid }); recMark(c.s); return; }
  // in after the one playing, then on to it (one start at a time, as in jumpTo)
  recMark(c.s);
  rcWant();
  S.starting = S.starting.then(function () {
    return Promise.resolve().then(function () { return m.playNext({ song: c.s.id }); }).then(function () {
      var at = curIndex();
      if (at >= 0 && queueItems().length > at + 1) call('changeToMediaAtIndex', at + 1);
      else call('skipToNextItem');
      notice('PLAYING: ' + c.s.n, true);
    }, function (e) { notice('COULD NOT PLAY IT: ' + errText(e)); });
  });
}
function sgQueueAll() {
  var m = S.music, list = SG.shown.slice();
  if (!m || !list.length) return;
  if (!queueItems().length) { startQueue({ songs: list.map(function (c) { return c.s.id; }) }, undefined, { id: list[0].s.id, cid: list[0].s.cid }); list.forEach(function (c) { recMark(c.s); }); return; }
  if (typeof m.playLater !== 'function') { notice('THIS PLAYER CANNOT DO THAT'); return; }
  list.forEach(function (c) { recMark(c.s); });
  list.reduce(function (p, c) {
    return p.then(function () { return m.playLater({ song: c.s.id }); });
  }, Promise.resolve()).then(function () {
    notice('ADDED TO THE QUEUE: ' + list.length + ' RECOMMENDED SONGS', true);
  }, function (e) { notice('COULD NOT QUEUE THEM ALL: ' + errText(e)); });
}

function onSgClick(e) {
  var t = e.target, row = t.closest && t.closest('.mps-row'), key = t.closest && t.closest('[data-sg]');
  if (!row) return;
  var c = SG.shown[+row.getAttribute('data-i')];
  if (!c) return;
  if (key) {
    if (e.type !== 'click') return;
    if (e.detail > 0 && typeof key.blur === 'function') key.blur();
    var what = key.getAttribute('data-sg');
    if (what === 'play') sgPlay(c);
    else if (what === 'next' || what === 'later') { queueSong(c.s, what === 'next'); recMark(c.s); }
    return;
  }
  var prev = ui.sgList.querySelector('.mps-row[data-sel="1"]');
  if (prev && prev !== row) prev.removeAttribute('data-sel');
  row.setAttribute('data-sel', '1');
  if (e.type === 'dblclick') sgPlay(c);
}
function onSgMenu(e) {
  var row = e.target.closest && e.target.closest('.mps-row');
  if (!row) return;
  var c = SG.shown[+row.getAttribute('data-i')];
  if (!c) return;
  e.preventDefault();
  openSongMenu(c.s, e.clientX, e.clientY, { play: function () { sgPlay(c); } });
}

function buildSuggest() {
  ui.sgFor = h('div', { class: 'mps-for' });
  ui.sgNow = h('button', { class: 'mp-key mpc-lib mps-now', 'data-act': 'sgnow', type: 'button', hidden: true,
    title: 'Another song is playing now: get recommendations for that one' }, h('span', { text: 'FOR THE SONG PLAYING NOW' }));
  ui.sgList = h('div', { class: 'mps-list', role: 'list', 'aria-label': 'Recommended songs' });
  ui.sgNote = h('div', { class: 'mps-note', role: 'status', hidden: true });
  ui.sgMore = textKey('sgmore', 'MORE', '他', 'Eight more songs that go with it (ones not shown yet)', I.go);
  ui.sgAll = textKey('sgall', 'QUEUE ALL', null, 'Add all of these to the end of the queue', I.list);
  ui.sgFrom = h('span', { class: 'mps-from' });
  var box = h('div', { class: 'mps', role: 'dialog', 'aria-label': 'Recommendations' },
    h('div', { class: 'mp-panel-head mps-head' },
      svg(I.spark, 'mps-spark'),
      h('span', { class: 'mp-panel-title', text: 'RECOMMENDATIONS' }), jp('おすすめ', 'mp-panel-title-jp'),
      h('span', { class: 'mp-grip' }),
      ui.sgMore,
      h('button', { class: 'mp-key mp-x', 'data-act': 'sgclose', type: 'button', title: 'Close (Esc)', 'aria-label': 'Close' }, svg(I.close))),
    h('div', { class: 'mps-body' },
      h('div', { class: 'mps-top' }, ui.sgFor, ui.sgNow),
      ui.sgList, ui.sgNote),
    h('div', { class: 'mps-foot' }, ui.sgAll, ui.sgFrom));
  ui.sg = h('div', { id: 'mp-sugg', class: 'mp-ui', 'data-open': '0' }, box);
  ui.sg.addEventListener('click', onActClick);
  ui.sg.addEventListener('click', onSgClick);
  ui.sg.addEventListener('dblclick', onSgClick);
  ui.sg.addEventListener('contextmenu', onSgMenu);
  window.addEventListener('resize', function () { if (SG.open && !FLOAT.win) sgPlace(); });
  return ui.sg;
}

// ============================================================================
// Floating compact player (Mac)
// A browser window cannot stay above other apps' windows, but a
// Picture-in-Picture window can - and Chrome, Edge and Brave (116 and later)
// can show a whole page in one (Document Picture-in-Picture). So on a Mac,
// with "keep on top" on (the pin key; on by default there), the compact
// player moves into one: it floats above every other window, the browser's
// own included, whatever app is in front. Its parts are the same ones, moved
// over and still driven from here; they come back when it closes. Meanwhile
// the tab shows a plate saying where the player went. Closing the floating
// window (or its "back to tab" key) brings back the full player.
//
// Only a click or a key press may open such a window. When the compact player
// comes up by itself ("shrink when music starts", a while after the click), or
// the browser cannot float a page, it is the ordinary compact window instead.
// ============================================================================
var FLOAT = { win: null, opening: false, gen: 0, resizeTimer: 0 };

function floatOk() { return HOST_KIND === 'mac' && !!window.documentPictureInPicture; }
// the window, and the page, the player is drawn in now
function drawWin() { return FLOAT.win || window; }
function drawDoc() { return FLOAT.win ? FLOAT.win.document : document; }

// requestAnimationFrame in the window the player is in, with the time reckoned
// as on this page (performance.now() here). A frame asked for before the
// player moved is dropped: the loop starts again in the new window.
function nextFrame(fn) {
  var w = drawWin(), gen = FLOAT.gen, off = 0;
  if (w !== window) { try { off = w.performance.timeOrigin - performance.timeOrigin; } catch (e) {} }
  try { return w.requestAnimationFrame(function (t) { if (gen === FLOAT.gen) fn(t + off); }); }
  catch (e) { return 0; }
}

// Open the floating window and move the player into it. False when that
// cannot be done here and now (the ordinary compact window is used then).
function floatOpen() {
  if (FLOAT.win || FLOAT.opening) return true;
  if (!floatOk() || (navigator.userActivation && !navigator.userActivation.isActive)) return false;
  var size = compactSize(), p;
  try { p = window.documentPictureInPicture.requestWindow({ width: size[0], height: size[1] }); }
  catch (e) { dlog('floating player: ' + errText(e)); return false; }
  FLOAT.opening = true;
  applyTheme();
  Promise.resolve(p).then(function (win) {
    FLOAT.opening = false;
    if (S.mode === 'compact' && S.onTop && !FLOAT.win) { floatMove(win); return; }
    try { win.close(); } catch (e) {}                     // (changed meanwhile)
    applyTheme();
    if (S.mode === 'compact') requestCompactSize();
  }, function (e) {
    FLOAT.opening = false;
    dlog('floating player refused: ' + errText(e));
    applyTheme();
    if (S.mode === 'compact') requestCompactSize();       // the ordinary compact window, then
  });
  return true;
}

function floatMove(win) {
  var doc = win.document, css = skinCss();
  FLOAT.win = win;
  try {
    var sheet = new win.CSSStyleSheet();
    sheet.replaceSync(css);
    doc.adoptedStyleSheets = [sheet];
  } catch (e) {
    var st = doc.createElement('style');
    st.textContent = css;
    doc.head.appendChild(st);
  }
  doc.title = 'Music Player';
  doc.documentElement.setAttribute('data-mp-floating', '1');
  fontsInto(win);
  applyTheme();
  doc.body.appendChild(ui.root);
  floatFresh();

  win.addEventListener('keydown', onKey, true);
  win.addEventListener('pointerdown', function (e) {
    if (menuOpen() && ui.menu && !ui.menu.contains(e.target)) closeMenu();
  }, true);
  win.addEventListener('blur', function () { closeMenu(); });
  win.addEventListener('resize', function () {
    clearTimeout(FLOAT.resizeTimer);
    FLOAT.resizeTimer = setTimeout(function () {
      if (FLOAT.win === win && deckShown()) { setMarquee(S.marquee, true); kickViz(); vzKick(); sgPlace(); }
    }, 120);
  });
  doc.addEventListener('visibilitychange', function () {
    if (FLOAT.win === win && !doc.hidden) { kickViz(); vzKick(); lyKick(); }
  });
  // closed by hand, or with its "back to tab" key: the full player, in the tab
  win.addEventListener('pagehide', function () {
    if (FLOAT.win !== win) return;                        // (closed from here: taken care of)
    floatHome();
    if (S.mode === 'compact') setMode('full');
  });
  dlog('floating player: ' + win.innerWidth + 'x' + win.innerHeight);
}

// The small display under the clock. Also a key: a click changes what it shows.
function meterCanvas() {
  return h('canvas', { class: 'mpc-viz', 'data-act': 'meter', role: 'button', tabindex: '0', 'aria-label': 'Change what the small display shows' });
}

// After a move: fresh pictures for the two displays (a graphics context
// belongs with its page), and the moving parts started again where the
// player is now.
function floatFresh() {
  FLOAT.gen++;
  viz.raf = VZ.raf = LY.raf = COVER.raf = 0;          // (a frame asked of the old page never comes)
  viz.last = VZ.last = 0;
  if (ui.viz && ui.viz.parentNode) {
    var c = meterCanvas();
    ui.viz.parentNode.replaceChild(c, ui.viz);
    ui.viz = c;
    meterTitle();
  }
  if (VZ.gl) { try { var x = VZ.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} }
  if (ui.vzCanvas && ui.vzCanvas.parentNode) vzNewCanvas();
  closeMenu();
  setTimeout(function () {
    kickViz(); vzKick(); lyKick();
    if (COVER.to && !COVER.raf) COVER.raf = nextFrame(coverStep);   // a colour glide carries on
    markCurrent(true);
    if (deckShown()) setMarquee(S.marquee, true);
  }, 60);
}

// The player back into the page (the floating window is going).
function floatHome() {
  var win = FLOAT.win;
  FLOAT.win = null;
  clearTimeout(FLOAT.resizeTimer);
  if (document.body && ui.root) document.body.appendChild(ui.root);
  applyTheme();
  floatFresh();
  return win;
}

// The player leaves the floating window (LIBRARY, Ctrl+M, the pin): close it,
// and bring the tab - where the player is again - to the front.
function floatClose(focusTab) {
  if (!FLOAT.win) return false;
  var win = floatHome();
  try { win.close(); } catch (e) {}
  if (focusTab) send('focus|1');
  return true;
}

// The floating window as tall as what is open in it (as wide as it was left).
// The browser allows that right after a click or key in it, which is when
// the panels change.
function floatFit(height) {
  var w = FLOAT.win;
  try { w.resizeTo(w.outerWidth, height + (w.outerHeight - w.innerHeight)); } catch (e) {}
}

// (safety net) the floating window went without saying so: the player comes home
function floatCheck() {
  if (FLOAT.win && FLOAT.win.closed) { floatHome(); if (S.mode === 'compact') setMode('full'); }
}

// Apple's page re-renders itself: keep our pieces in it (or in the floating window).
function keepAttached() {
  if (!document.body || !ui.root) return;
  if (!ui.root.isConnected || (!FLOAT.win && ui.root.ownerDocument !== document)) document.body.appendChild(ui.root);
  if (ui.away && !ui.away.isConnected) document.body.appendChild(ui.away);
}

// Styles for the Mac's extras (added after player.css).
var MAC_CSS = [
  '/* ---- Mac: the floating compact player, and the plate the tab shows meanwhile ---- */',
  'html[data-mp-floating="1"] { color-scheme: dark; }',
  'html[data-mp-floating="1"] body { margin: 0; }',
  '#mp-away { display: none; }',
  'html[data-mp-float="1"] #mp-away {',
  '  position: fixed; inset: 0; z-index: 2147483601;',
  '  display: grid; place-items: center; padding: 24px; overflow: auto;',
  '  color: var(--mp-shell-text);',
  '  background: var(--mp-shippo), linear-gradient(180deg, var(--mp-shell-a), var(--mp-shell-b));',
  '  font-family: var(--mp-f-ui);',
  '  -webkit-user-select: none; user-select: none;',
  '}',
  '.mpw-box { display: grid; justify-items: center; gap: 16px; width: min(440px, 100%); text-align: center; }',
  '.mpw-brand { display: flex; align-items: center; gap: 9px; }',
  '.mpw-lcd {',
  '  display: grid; gap: 8px; width: 100%; padding: 18px 22px; border-radius: 8px;',
  '  border: 1px solid var(--mp-edge); color: var(--mp-lcd-fg); background: var(--mp-lcd-bg);',
  '  box-shadow: inset 0 2px 7px rgba(0, 0, 0, .65), 0 1px 0 var(--mp-hi);',
  '}',
  '.mpw-jp { font-size: 22px; letter-spacing: .3em; text-shadow: var(--mp-glow); }',
  '.mpw-title { font: 700 13px/1.3 var(--mp-f-mono); letter-spacing: .18em; color: var(--mp-lcd-text); text-shadow: var(--mp-glow); }',
  '.mpw-text { font: 12px/1.55 var(--mp-f-ui); color: var(--mp-lcd-soft); }',
  '#mp-away .mpc-lib { height: 30px; padding: 0 14px; }',
  '/* ---- Mac: how to let the visualizer hear the music ---- */',
  '.mpv-hint { font-size: 10.5px; line-height: 1.4; max-height: calc(100% - 16px); overflow: hidden; }',
  '.mpv-hint span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }',
  '.mpv-note:not([hidden]) ~ .mpv-hint { top: auto; bottom: 8px; }'
].join('\n');

// ------------------------------------------------------------- actions -------
// V2, the terminal (on), or V1, the classic layout (off). Settings → VERSION
// switches both ways; in V1 the V2 key in the top strip switches back too.
function setCx(on) {
  S.cx = !!on;
  store.set('cxUi', S.cx);
  CX.bootAsk = S.cx;                   // (into V2: its start-up sequence, if that is on)
  applyTheme();
  cxSync();
  syncPanel();
}

var ACT = {
  full: function () { setMode('full'); },
  compact: function () { setMode('compact'); },
  apple: function () { setMode('apple'); },
  theme: function () { openPanel(); },
  v2: function () { setCx(true); },     // (V1's key back to the terminal)
  addview: function () { doAddCollection(B.view); },
  again: function () { if (B.view) B.view.res = null; renderView(); },                  // (a list that could not be loaded: once more)
  plreset: function () { resetPlaylistOrder(); },
  qclear: function () { if (undoGood()) queueUndo(); else queueClear(); },
  nowmenu: function () {                 // the "+ ADD" on the song display: the menu for the song that is playing
    var it = nowItem();
    if (!it || !ui.chipAdd) return;
    if (menuOpen()) { closeMenu(); return; }
    var box = ui.chipAdd.getBoundingClientRect();
    openSongMenu(songFromItem(it), box.left, box.bottom + 6, {});
  },
  closepanel: function () { closePanel(); },
  // the terminal's channels
  cxlib: function () { cxLib(); },                      // (the terminal's F1: the library column)
  cxeq: function () { cxEqToggle(); },                   // (the terminal's equalizer)
  cxeqprev: function () { cxEqStep(-1); },
  cxeqnext: function () { cxEqStep(1); },
  cxeqset: function () { cxEqp(ui.cxEqp.hidden); },     // (its panel: the bands and the presets)
  // recommendations (see "Recommendations")
  suggest: function () { if (SG.open) sgClose(); else sgOpen(); },
  sgclose: function () { sgClose(); },
  sgmore: function () { sgMore(); },
  sgnow: function () { sgRun(); },
  sgall: function () { sgQueueAll(); },
  // themes of your own
  themenew: function () { editOpen(''); },
  themeedit: function () { if (userTheme(S.theme)) editOpen(S.theme); },
  themeexport: function () { exportTheme(S.theme); },
  themeimport: function () { if (ui.userFile) { ui.userFile.value = ''; ui.userFile.click(); } },
  themedelete: function () {                      // asks once more: press it twice
    var t = userTheme(S.theme), b = ui.userDelete;
    if (!t || !b) return;
    if (b.getAttribute('data-arm') === '1') { disarmDelete(); deleteTheme(t.id); userSay('DELETED: ' + t.name, true); return; }
    b.setAttribute('data-arm', '1');
    b.querySelector('span').textContent = 'SURE? PRESS AGAIN';
    clearTimeout(USER.armTimer);
    USER.armTimer = setTimeout(disarmDelete, 3500);
  },
  editsave: function () { editSave(); },
  editcancel: function () { editCancel(); },
  editphoto: function () { if (ui.edFile) { ui.edFile.value = ''; ui.edFile.click(); } },
  editnophoto: function () { editNoPhoto(); },
  editflip: function () { var p = edPhoto(); if (!p) return; p.flip = !p.flip; editFill(); applyTheme(); },
  editfont: function () { if (ui.edFontFile) { ui.edFontFile.value = ''; ui.edFontFile.click(); } },
  editnofont: function () { editNoFont(); },
  meter: function () { meterNext(); },
  poptest: function () { npSettings(); NP.last = ''; npSend(); send('popup|test'); },
  ontop: function () { setOnTop(!S.onTop); },
  pl: function () { panelKey('pl'); },
  viz: function () { panelKey('viz'); },
  lyr: function () { panelKey('lyr'); },
  vizprev: function () { vzStep(-1); },
  viznext: function () { vzStep(1); },
  vizlist: function () { vzMenu(ui.vzMenu.hidden); },
  vizauto: function () { vzSetAuto(!VZ.auto); vzOsd('自動', VZ.auto ? 'AUTO: NEW EFFECT EVERY 40 SECONDS' : 'AUTO OFF'); },
  vizbig: function () { setVizBig(!S.vizBig); },
  vizretry: function () { vzRetry(); },
  vizhint: function () { VZ.hintOff = true; vzHintSync(); },
  lyrroma: function () { LY.roma = !LY.roma; store.set('lyrRoma', LY.roma); lySyncKeys(); lyBigLine(); },
  lyrtrans: function () { LY.trans = !LY.trans; store.set('lyrTrans', LY.trans); lySyncKeys(); lyBigLine(); },
  lyrretry: function () { lyRefresh(true); },
  back: function () { goBack(); },
  playview: function () { if (B.play) B.play(B.sel >= 0 ? B.sel : 0); },
  shuffleview: function () { if (B.shuffle) B.shuffle(); },
  mute: function () {                    // the speaker beside the volume: silent, and back to where it was
    var m = S.music;
    if (!m) return;
    try {
      if (m.volume > 0) { store.set('volWas', m.volume); m.volume = 0; }
      else m.volume = +store.get('volWas', 0) || 0.5;
    } catch (e) {}
    refreshVolume();
  },
  find: function () { if (typeof (B.view || {}).find === 'string') closeFind(); else if (canFind()) openFind(); },
  findclose: function () { closeFind(); },
  timemode: function () { S.remaining = !S.remaining; store.set('remaining', S.remaining); refreshTime(); },
  play: function () { call('play'); },
  pause: function () { S.haltAt = performance.now(); call('pause'); },
  stop: function () { S.haltAt = performance.now(); call('stop'); },
  next: function () { call('skipToNextItem'); },
  prev: function () {
    // like a CD player: early in a track goes back one, later restarts it
    var t = 0;
    try { t = S.music.currentPlaybackTime || 0; } catch (e) {}
    if (t > 3) call('seekToTime', 0); else call('skipToPreviousItem');
  },
  shuffle: function () {
    var m = S.music, mk = MK();
    if (!m || !mk || !mk.PlayerShuffleMode) return;
    try {
      if (S.shuffleHeld) {
        // pressed while a picked song is still starting (lamp lit, switch held
        // off): the listener wants it off, so simply do not switch it back on
        S.shuffleHeld = false;
      } else {
        m.shuffleMode = m.shuffleMode === mk.PlayerShuffleMode.off ? mk.PlayerShuffleMode.songs : mk.PlayerShuffleMode.off;
      }
    } catch (e) {}
    setTimeout(refreshModes, 60);
    setTimeout(queueMore, 400);              // (in the other order this song may be near the end)
  },
  repeat: function () {
    var m = S.music, mk = MK();
    if (!m || !mk || !mk.PlayerRepeatMode) return;
    var R = mk.PlayerRepeatMode;
    try { m.repeatMode = m.repeatMode === R.none ? R.all : m.repeatMode === R.all ? R.one : R.none; } catch (e) {}
    setTimeout(refreshModes, 60);
  }
};

function togglePlay() {
  var playing = false;
  try { playing = !!S.music.isPlaying; } catch (e) {}
  if (playing) S.haltAt = performance.now();
  call(playing ? 'pause' : 'play');
}

function onActClick(e) {
  var b = e.target.closest && e.target.closest('[data-act]');
  if (!b) return;
  // after a mouse click, drop focus so Space keeps meaning play / pause
  if (e.detail > 0 && typeof b.blur === 'function') b.blur();
  var fn = ACT[b.getAttribute('data-act')];
  if (fn) fn();
}

// Switch between the three faces.
function setMode(mode) {
  if (mode !== 'full' && mode !== 'compact' && mode !== 'apple') return;
  if (S.mode === mode) return;
  if (S.vizBig) { S.vizBig = false; syncPanels(); }
  if (mode === 'apple') sgClose();
  S.mode = mode;
  applyTheme();
  cxSync();                            // (before the compact size is measured: the deck is back)
  editMini();
  syncPanels();                        // (a small window: how much of it the panels may take, fitRoom)
  notifyHost();
  closePanel();
  if (mode === 'compact') {
    // Mac, with "keep on top": a floating window of its own, if one can be had
    if (!(S.onTop && floatOpen())) requestCompactSize();
  } else {
    floatClose(true);
    send('compact|0');
  }

  if (mode === 'apple') {
    send('tap|0');
    bgvSync();
    watchApple(true);
    // Apple's page was not being drawn; let it measure itself again
    setTimeout(function () { placeControls(); try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 60);
    return;
  }
  watchApple(false);
  S.marquee = null;
  refreshAll();
  vizColors();
  kickViz();
  if (mode === 'full') {
    if (!B.view) B.view = { kind: 'recent' };
    // sizes changed with the window: let lists and the song line re-measure
    setTimeout(function () { if (S.mode === 'full') { renderView(); setMarquee(S.marquee, true); } }, 80);
  }
  setTimeout(function () { kickViz(); vzKick(); lyRefresh(); lyKick(); fitClock(); bgvSync(); sgPlace(); }, 150);
}

// The compact window is as tall as what is open in it: the deck alone, or the
// deck with any of the three panels stacked under it.
function requestCompactSize() {
  if (S.mode !== 'compact') return;
  var size = compactSize();
  if (FLOAT.win) { floatFit(size[1]); return; }
  if (FLOAT.opening) return;
  // while a theme is being edited, the window is wider by the editor, which
  // sits beside the compact player instead of over it (player.css)
  send('compact|1|' + (size[0] + (editing() ? EDIT_W : 0)) + '|' + size[1]);
}
function compactSize() {
  var base = ui.strip.offsetHeight + ui.deck.offsetHeight;
  var n = (S.showViz ? 1 : 0) + (S.showLyr ? 1 : 0) + (S.showPl ? 1 : 0), height = base;
  if (n === 1 && S.showPl) height = COMPACT_H;
  else if (n) height = base + 10 + (n - 1) * 6 + (S.showViz ? CP_VIZ : 0) + (S.showLyr ? CP_LYR : 0) + (S.showPl ? CP_PL : 0);
  var room = (window.screen && screen.availHeight ? screen.availHeight : 900) - 56;
  return [COMPACT_W, Math.round(Math.max(base, Math.min(height, room)))];
}

// Switch one of the panels on or off: 'viz', 'lyr' or 'pl' (the queue).
function setPanel(which, on) {
  var key = PANEL_KEY[which];
  S[key] = !!on;
  store.set(key, S[key]);
  if (which === 'viz' && !on) { S.vizBig = false; vzMenu(false); }
  syncPanels();
  requestCompactSize();
  panelWake(which, on);
}
// a panel came up (or went): get it going, and let the parts around it re-measure
function panelWake(which, on) {
  if (which === 'pl' && on) markCurrent(true);
  if (which === 'viz' && on) { VZ.last = 0; vzKick(); }
  if (which === 'lyr' && on) { lyRefresh(); lyKick(); }
  lyBigLine();
  // the column changed width: let the lists and the song line re-measure
  setTimeout(function () {
    if (S.mode === 'full' && B.vlist) B.vlist.update(false);
    if (deckShown()) setMarquee(S.marquee, true);
  }, 80);
}
var PANEL_KEY = { viz: 'showViz', lyr: 'showLyr', pl: 'showPl' };
// Is this panel on the screen's plan? Usually that is its switch; while the
// panels are folded away (a small window, below), only the one called up is.
function panelOn(which) { return fitFolded() ? FIT.peek === which : S[PANEL_KEY[which]]; }
// The panel's key, VIS LYR PL, F2 F3 F4 or the cross in its corner: on or
// off - or, while the panels are folded, up in the list's place and back.
function panelKey(which) {
  if (fitFolded()) { fitPeek(FIT.peek === which ? '' : which); return; }
  setPanel(which, !S[PANEL_KEY[which]]);
  if (fitFolded() && S[PANEL_KEY[which]]) fitPeek(which);      // (it did not fit under the list)
}

// ---- small windows: room for the list ----
// The list in the middle always gets about five songs (FIT_LIST: its heading,
// the line over the columns and the rows). In a window too low for that, the
// rest makes way, in this order (#mp-app[data-fit]; what each part looks like
// then is in player.css, "small windows: room for the list"):
//   0  all as usual; only the panels under the list get lower, down to FIT_BAY
//   1  the player's own bar goes slim (data-slim)
//   2  the panels fold away as well. Their keys then bring one up in the
//      list's place (data-peek) and put it back. The switches stay the way
//      the user set them: with room again, the panels are back.
// Only windows narrower than 860px need it: wider ones have the panels in a
// column of their own beside the list.
var FIT_LIST = 268, FIT_BAY = 150;
var FIT = { level: 0, peek: '', back: null, sig: '', mq: window.matchMedia ? matchMedia('(max-width: 859px)') : null };
function fitFolded() { return FIT.level === 2 && S.mode === 'full'; }
function fitSig() {
  return [S.mode, window.innerWidth, window.innerHeight, S.theme, CX.on, S.showViz, S.showLyr, S.showPl, !!(ui.app && ui.app.offsetHeight)].join();
}
function fitRoom() {
  var app = ui.app, was = FIT.level, level = 0, room = 0, any, H = window.innerHeight;
  if (!app || !ui.browser) return;
  FIT.sig = fitSig();
  if (S.mode === 'full' && FIT.mq && FIT.mq.matches && app.offsetHeight > 0) {
    any = S.showViz || S.showLyr || S.showPl;
    app.setAttribute('data-fit-try', '1');              // (the panels are out of the way while the room is measured)
    for (; level < 3; level++) {
      app.setAttribute('data-fit', level);
      app.setAttribute('data-slim', level ? '1' : '0');
      room = ui.browser.offsetHeight - FIT_LIST;
      if (level === 2 || room >= (any ? FIT_BAY : 0)) break;
    }
    app.removeAttribute('data-fit-try');
    app.style.setProperty('--mp-bay', Math.max(FIT_BAY, Math.min(room, Math.round(H * (!CX.on ? .31 : window.innerWidth < 600 ? .3 : .34)))) + 'px');
  } else {
    app.setAttribute('data-fit', '0');
    app.setAttribute('data-slim', '0');
    app.style.removeProperty('--mp-bay');
  }
  FIT.level = level;
  if (level !== 2) FIT.peek = '';
  panelMarks();
  if (level !== was) fitWake();
  inkApply();                          // (the inks go by where the parts are)
}
// bring a folded panel up in the list's place ('' = back to the list)
function fitPeek(which) {
  if (!fitFolded()) which = '';
  if (FIT.peek === which) return;
  FIT.peek = which;
  if (which !== 'viz') { S.vizBig = false; vzMenu(false); }
  syncPanels();
  fitWake();
}
function fitWake() {
  ['viz', 'lyr', 'pl'].forEach(function (w) { if (panelOn(w)) panelWake(w, true); });
  panelWake('', false);
}

function syncPanels() { fitRoom(); }
function panelMarks() {
  if (!ui.app) return;
  ui.app.setAttribute('data-pl', panelOn('pl') ? '1' : '0');
  ui.app.setAttribute('data-viz', panelOn('viz') ? '1' : '0');
  ui.app.setAttribute('data-lyr', panelOn('lyr') ? '1' : '0');
  ui.app.setAttribute('data-vizbig', S.vizBig ? '1' : '0');
  if (FIT.peek) ui.app.setAttribute('data-peek', FIT.peek); else ui.app.removeAttribute('data-peek');
  [[ui.tgViz, panelOn('viz')], [ui.tgLyr, panelOn('lyr')], [ui.tgPl, panelOn('pl')]].forEach(function (x) {
    if (!x[0]) return;
    x[0].setAttribute('data-on', x[1] ? '1' : '0');
    x[0].setAttribute('aria-pressed', x[1] ? 'true' : 'false');
  });
  bgvSync();                           // (a video in a panel that was switched off stops)
  cxPanels();
}

function setOnTop(on) {
  S.onTop = !!on;
  store.set('compactOnTop', S.onTop);
  send('ontop|' + (S.onTop ? 1 : 0));
  if (ui.pinBtn) {
    ui.pinBtn.setAttribute('data-on', S.onTop ? '1' : '0');
    ui.pinBtn.setAttribute('aria-pressed', S.onTop ? 'true' : 'false');
  }
  syncPanel();
  // Mac: the compact player floats now, or goes back to being the ordinary compact window
  if (floatOk() && S.mode === 'compact') {
    if (S.onTop && !FLOAT.win) { if (floatOpen()) send('compact|0'); }
    else if (!S.onTop && floatClose(true)) requestCompactSize();
  }
}

// ============================================================================
// The terminal (音響端末)
// A second face for the full player, laid out like the screen of a cyberdeck:
//   - the top strip becomes a system bar: the search across it, then the
//     song's tempo and the equalizer
//   - a rail of function keys down the left: the library column, the
//     lyrics, the visualizer, the queue, themes, Apple Music, compact
//   - the library's directory, then the library itself, in the middle
//   - the "now playing" column on the right: the cover on a record (it
//     turns while a song plays) ringed by the song's progress, the names
//     (decoded when the song changes), the clock and the keys; under them the
//     panels that are on (visualizer, lyrics, queue), as in the classic
//     layout - one takes the room under the deck; for two or three the deck
//     folds up
//   - the song's timeline along the bottom
//   - at the right end of the top bar, the song's tempo and the equalizer
//     (Mac), whose bands open in a panel under it
// Nothing is built twice: the classic deck's parts are moved into these
// places while the terminal is on (cxMount) and put back after (cxUnmount),
// so every key and display keeps working the way it always has. The compact
// player keeps its own layout, in the terminal's look (player.css).
// Settings: "Terminal interface" (S.cx) and its start-up sequence (S.cxBoot).
// ============================================================================
var CX = {
  on: false,              // laid out as the terminal now
  built: false,
  home: [],               // [part, its parent, what came after it]: where the moved parts go back to
  nav: store.get('cxNav', true),  // the library column is out (wide windows)
  mq: null,               // narrow windows (the library column is a drawer there)
  key: null,              // the song the disc and the names show
  p: -1,                  // the progress the ring shows (0..1)
  txt: {},                // what each readout shows (written only when it changes)
  booted: false,          // the start-up sequence ran (or was skipped) for this page
  bootAsk: false,         // the terminal was just switched on: show the sequence again
  bootTimer: 0,
  glitchTimer: 0,
  sayTimer: 0,
  gl: 0,
  dir: false,             // the directory slid out over the middle (narrow windows)
  spin: null,             // the disc's turn (a song loads or plays), or its slowing down after (an animation)
  tick: 0
};
// what the names run through while they are decoded
var CX_GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝABCDEFGHJKLMNPRSTVXYZ0123456789#$%&*+=<>/';

function cxWanted() { return !!(S.cx && S.mode !== 'compact' && ui.app); }
function cxCalm() {                     // the system asks for less motion
  try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function cxSet(el, k, text) {           // a readout: written only when it changes
  if (CX.txt[k] === text) return;
  CX.txt[k] = text;
  el.textContent = text;
}
// width in half-width letters (Japanese and other wide letters take two)
function cxWide(s) {
  var n = 0, i, c;
  for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); n += c >= 0x2e80 && c < 0xff61 ? 2 : 1; }
  return n;
}

// A function key on the rail: its number, a lamp, its name, its Japanese name.
function cxKey(act, fk, en, ja, title) {
  return h('button', { class: 'cx-fk', 'data-act': act, type: 'button', title: title, 'aria-label': title, 'aria-pressed': 'false', 'data-on': '0' },
    h('span', { class: 'cx-fk-n', text: fk }), h('i', { class: 'mp-led' }),
    h('span', { class: 'cx-fk-en', text: en }), jp(ja, 'cx-fk-jp'));
}

function cxBuild() {
  if (CX.built) return;
  CX.built = true;

  // ---- the system bar: new parts in the top strip (the search takes the
  //      rest of it: the song is on the deck already) ----
  var strip = ui.strip;
  ui.cxId = h('div', { class: 'cx-id cx-only', 'aria-hidden': 'true' },
    h('b', { class: 'cx-id-jp', lang: 'ja', text: '音響端末' }),
    h('span', { class: 'cx-id-en' }, h('span', { text: 'MUSIC//PLAYER' }), h('small', { text: 'TERMINAL MP-77' })));
  strip.insertBefore(ui.cxId, strip.querySelector('.mp-grip'));

  // ---- the rail of function keys ----
  ui.cxFk = {
    lib: cxKey('cxlib', 'F1', 'LIB', 'ライブラリ', 'The library and playlists, down the left'),
    lyr: cxKey('lyr', 'F2', 'LYR', '歌詞', 'Lyrics, beside the library (L)'),
    vis: cxKey('viz', 'F3', 'VIS', '映像', 'The visualizer, beside the library (G)'),
    que: cxKey('pl', 'F4', 'QUE', '再生リスト', 'The queue (Q)'),
    big: cxKey('vizbig', 'F5', 'FUL', '全画面', 'The visualizer, filling the window (F)')
  };
  ui.cxRail = h('nav', { class: 'cx-rail cx-only', 'aria-label': 'Function keys' },
    ui.cxFk.lib, ui.cxFk.lyr, ui.cxFk.vis,
    h('i', { class: 'cx-rail-sep' }),
    ui.cxFk.que, ui.cxFk.big,
    h('span', { class: 'cx-rail-gap' }),
    cxKey('theme', 'F6', 'THM', 'テーマ', 'Themes and settings'),
    cxKey('apple', 'F7', 'APL', 'ブラウズ', 'Apple Music pages: browse, radio, account'),
    cxKey('compact', 'F8', 'MIN', '小型', 'The small player (Ctrl+M)'));
  ui.cxRail.addEventListener('click', onActClick);
  // (narrow windows: the library column becomes a drawer; the lamp follows)
  CX.mq = window.matchMedia ? window.matchMedia('(max-width: 1059px)') : null;
  if (CX.mq && CX.mq.addEventListener) CX.mq.addEventListener('change', function () { if (!cxNarrow()) cxDir(false); cxPanels(); });

  // ---- at the right end of the bar: the song's tempo, then the equalizer
  //      (Mac: the app shapes the sound). Its little bars and its preset
  //      open a panel under it, to set the bands by hand ----
  ui.cxBpm = h('b', { text: '---' });
  ui.cxEqBars = [];
  var eqBars = h('span', { class: 'cx-eq-bars', 'aria-hidden': 'true' }), b;
  for (b = 0; b < 10; b++) { ui.cxEqBars.push(h('i')); eqBars.appendChild(ui.cxEqBars[b]); }
  ui.cxEqAdj = h('button', { class: 'cx-eq-adj', type: 'button', 'data-act': 'cxeqset', 'aria-expanded': 'false',
    title: 'Set the bands', 'aria-label': 'Equalizer bands' }, eqBars);
  ui.cxEqName = h('button', { class: 'cx-eq-name', type: 'button', 'data-act': 'cxeqset', 'aria-expanded': 'false',
    title: 'The presets, and the bands', text: 'FLAT' });
  ui.cxEqKey = h('button', { class: 'cx-eq-on', type: 'button', 'data-act': 'cxeq', 'aria-pressed': 'false', title: 'Equalizer on or off' },
    h('i', { class: 'mp-led' }), h('span', { text: 'EQ' }));
  ui.cxEq = h('div', { class: 'cx-eq cx-only', 'data-on': '0', 'data-eq': '0' },
    h('span', { class: 'cx-eq-bpm', title: 'The song\'s tempo, in beats a minute' }, h('span', { text: 'BPM' }), ui.cxBpm),
    ui.cxEqKey, ui.cxEqAdj,
    h('button', { class: 'cx-eq-step', type: 'button', 'data-act': 'cxeqprev', title: 'Previous preset', 'aria-label': 'Previous preset', text: '‹' }),
    ui.cxEqName,
    h('button', { class: 'cx-eq-step', type: 'button', 'data-act': 'cxeqnext', title: 'Next preset', 'aria-label': 'Next preset', text: '›' }));
  strip.appendChild(ui.cxEq);
  strip.appendChild(cxEqpBuild());
  // (the panel closes when anything else is pressed; its own keys open and close it)
  window.addEventListener('pointerdown', function (e) {
    if (ui.cxEqp.hidden || ui.cxEqp.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-act="cxeqset"]')) return;
    cxEqp(false);
  }, true);

  // ---- the directory: a readout of what the library holds, under the playlists ----
  ui.cxStats = {};
  var stats = h('div', { class: 'cx-stats cx-only', 'aria-hidden': 'true' });
  [['songs', 'SONGS'], ['albums', 'ALBUMS'], ['artists', 'ARTISTS'], ['pls', 'PLAYLISTS']].forEach(function (x) {
    var bar = h('i'), num = h('b', { text: '--' });
    ui.cxStats[x[0]] = [bar, num];
    stats.appendChild(h('div', { class: 'cx-stat' }, h('span', { text: x[1] }), bar, num));
  });
  ui.nav.appendChild(stats);
  // (narrow windows: the directory slides out over the channel; picking something closes it)
  ui.nav.addEventListener('click', function (e) { if (CX.dir && e.target.closest && e.target.closest('[data-go]')) cxDir(false); });

  // ---- the channel in the middle ----
  ui.cxWsBody = h('div', { class: 'cx-ws-body' });
  ui.cxWs = h('section', { class: 'cx-ws cx-only' },
    h('div', { class: 'cx-ws-head', 'aria-hidden': 'true' },
      h('span', { class: 'cx-ws-ch' }, h('span', { text: 'CH' }), h('b', { class: 'cx-ws-n', text: '01' })),
      h('span', { class: 'cx-ws-en', text: 'LIBRARY' }), jp('ライブラリ', 'cx-ws-jp'),
      h('span', { class: 'cx-rule' }), h('span', { class: 'cx-ws-mem', text: 'MEM 0x01F0' }), h('span', { class: 'cx-ws-hz' })),
    ui.cxWsBody);

  // ---- now playing ----
  ui.cxArt = h('img', { class: 'cx-disc-art', alt: '', decoding: 'async' });
  ui.cxPct = h('span', { class: 'cx-disc-l cx-l-tr', text: '---%' });
  ui.cxDiscBpm = h('span', { class: 'cx-disc-l cx-l-bl' });
  ui.cxRem = h('span', { class: 'cx-disc-l cx-l-br' });
  ui.cxDisc = h('div', { class: 'cx-disc', 'data-empty': '1', 'aria-hidden': 'true' },
    h('i', { class: 'cx-disc-ticks' }),
    h('i', { class: 'cx-disc-prog' }),
    ui.cxPlat = h('div', { class: 'cx-disc-plat' }, ui.cxArt, h('i', { class: 'cx-disc-grooves' })),
    h('i', { class: 'cx-disc-sheen' }),
    h('i', { class: 'cx-disc-hub' }),
    h('span', { class: 'cx-disc-l cx-l-tl', text: 'DISC-A' }),
    ui.cxPct, ui.cxDiscBpm, ui.cxRem, aeroBubbles());
  ui.cxTitle = h('div', { class: 'cx-np-title' });
  ui.cxArtist = h('div', { class: 'cx-np-artist' });
  ui.cxMeta = h('div', { class: 'cx-np-meta' });       // the album and the chips (moved in)
  ui.cxClock = h('div', { class: 'cx-np-clock' });     // the clock display (moved in)
  ui.cxCtl = h('div', { class: 'cx-np-ctl' });         // the keys, the switches, the volume (moved in)
  ui.cxTrk = h('span', { class: 'cx-np-trk' });
  ui.cxBay = h('div', { class: 'cx-np-bay' });         // the visualizer, the lyrics, the queue (moved in)
  ui.cxSay = h('div', { class: 'ae-say', 'aria-hidden': 'true' });   // (Aero) comments over the disc: aeroSay
  ui.cxNpTop = h('div', { class: 'cx-np-top' },
    h('div', { class: 'cx-np-head' }, h('span', { class: 'cx-lbl', text: 'NOW PLAYING' }), jp('再生中'), h('span', { class: 'cx-rule' }), ui.cxTrk),
    ui.cxDisc, ui.cxSay,
    h('div', { class: 'cx-np-names' }, ui.cxTitle, ui.cxArtist),
    ui.cxMeta, ui.cxClock, ui.cxCtl);
  ui.cxNpTop.addEventListener('click', onActClick);
  ui.cxWs.addEventListener('pointerdown', function () { if (CX.dir) cxDir(false); });
  ui.cxNp = h('aside', { class: 'cx-np cx-only', 'aria-label': 'Now playing' }, ui.cxNpTop, ui.cxBay);

  // ---- the timeline ----
  ui.cxT0 = h('span', { class: 'cx-tl-t', text: '--:--' });
  ui.cxT1 = h('span', { class: 'cx-tl-t', text: '--:--' });
  ui.cxLen = h('span', { class: 'cx-tl-len', text: '--:--' });
  ui.cxTlTrack = h('div', { class: 'cx-tl-track' });
  ui.cxTl = h('div', { class: 'cx-tl cx-only' },
    h('span', { class: 'cx-tl-k', text: 'T+' }), ui.cxT0, ui.cxTlTrack, ui.cxT1,
    h('span', { class: 'cx-tl-k' }, h('span', { text: 'LEN' }), ui.cxLen));
  ui.cxThumb = ui.seek.querySelector('.mp-slider-thumb');

  ui.app.appendChild(ui.cxRail);
  ui.app.appendChild(ui.cxWs);
  ui.app.appendChild(ui.cxNp);
  ui.app.appendChild(ui.cxTl);
}

// The bubbles that rise from the disc when the song changes (the Aero
// themes: player.css "Aero"; in the other themes they are not shown). Each
// has its own place, size, drift and moment, so they never rise as one.
function aeroBubbles() {
  var box = h('div', { class: 'ae-fx', 'aria-hidden': 'true' }), i, x, sz;
  for (i = 0; i < 16; i++) {
    x = (i * 37 + 11) % 100;                      // spread across, in no obvious order
    sz = 7 + ((i * 53) % 19);
    box.appendChild(h('i', { style: '--x:' + x + '%;--s:' + sz + 'px;--d:' + ((i * 71) % 520) + 'ms;' +
      '--t:' + (1500 + (i * 97) % 900) + 'ms;--w:' + (((i * 29) % 41) - 20) + 'px' }));
  }
  return box;
}

// (Aero) When the song changes, a few comments fly once across the disc from
// right to left, as viewers' comments cross a video on Nico Nico Douga. Four
// of these, picked at random, each on its own line and at its own moment.
var AERO_SAY = ['8888888', '神曲', 'きたー！', 'かわいい', '♪♪♪', 'wwww', 'エモい', '最高！', 'ここ好き',
  '好き♥', 'リピート確定', 'うぽつ', '鳥肌', 'ｷﾀ━━(ﾟ∀ﾟ)━━!!', '神', '名曲', 'いい曲', '耳が幸せ'];
function aeroSay() {
  var box = ui.cxSay, pick = AERO_SAY.slice(), i, k, txt;
  if (!box) return;
  box.textContent = '';
  clearTimeout(CX.sayTimer);
  for (i = 0; i < 4; i++) {
    k = Math.floor(Math.random() * pick.length);
    txt = pick.splice(k, 1)[0];
    box.appendChild(h('span', { text: txt, style: '--y:' + (4 + i * 22 + Math.floor(Math.random() * 10)) + '%;' +
      '--d:' + (i * 240 + Math.floor(Math.random() * 260)) + 'ms;--t:' + (3000 + Math.floor(Math.random() * 900)) + 'ms' }));
  }
  CX.sayTimer = setTimeout(function () { box.textContent = ''; }, 5000);
}

// On or off, as the setting and the face ask (the compact player keeps its own layout).
function cxSync() {
  var want = cxWanted();
  if (want && !CX.on) cxMount();
  else if (!want && CX.on) cxUnmount();
}

function cxMove(part, into) {
  if (!part || !into || part.parentNode === into) return;
  CX.home.push([part, part.parentNode, part.nextSibling]);
  into.appendChild(part);
}

function cxMount() {
  cxBuild();
  CX.home = [];
  cxMove(ui.time.parentNode, ui.cxClock);        // the clock display: state, time, level bars
  cxMove(ui.album.parentNode, ui.cxMeta);        // the album and the chips
  cxMove(ui.volBox.parentNode, ui.cxCtl);        // the keys, the switches, the volume
  cxMove(ui.seek, ui.cxTlTrack);
  cxMove(ui.browser, ui.cxWsBody);
  cxMove(ui.panels, ui.cxBay);                   // the visualizer, the lyrics and the queue, under the deck
  // a theme's pictures for the top and for the library go with those parts:
  // the deck is the top of the now-playing column now, and the library can
  // fold away or slide out
  if (ui.ar) { cxMove(ui.ar.top, ui.cxNpTop); cxMove(ui.ar.nav, ui.nav); }
  CX.on = true;
  CX.key = null;
  CX.p = -1;
  CX.txt = {};
  ui.app.setAttribute('data-cx', '1');
  ui.app.setAttribute('data-cxnav', CX.nav ? '1' : '0');
  syncPanels();
  cxEq();
  refreshItem();
  refreshState();
  cxSecond();
  setTimeout(cxBoot, 0);                         // (once the playlists are in: it counts them)
  setTimeout(cxSettle, 60);
}

function cxUnmount() {
  var i, x;
  cxDir(false);
  cxEqp(false);
  if (CX.spin) { CX.spin.cancel(); CX.spin = null; }
  CX.on = false;
  cxStopDecode(ui.cxTitle);
  cxStopDecode(ui.cxArtist);
  clearTimeout(CX.glitchTimer);
  clearTimeout(CX.sayTimer);
  if (ui.cxSay) ui.cxSay.textContent = '';
  cxBootEnd(true);
  for (i = CX.home.length - 1; i >= 0; i--) {
    x = CX.home[i];
    x[1].insertBefore(x[0], x[2] && x[2].parentNode === x[1] ? x[2] : null);
  }
  CX.home = [];
  ui.app.removeAttribute('data-cx');
  ui.app.removeAttribute('data-cxnav');
  S.vizBig = false;
  syncPanels();
  setTimeout(cxSettle, 60);
}

// after a move: the displays measure their new places
function cxSettle() {
  if (!deckShown()) return;
  fitClock();
  setMarquee(S.marquee, true);
  markCurrent(true);
  kickViz(); vzKick(); lyRefresh(); lyKick();
  if (S.mode === 'full' && B.vlist) B.vlist.update(false);
}

// F1: the library down the left - a column that folds away, or in a
// narrow window a drawer that slides out over the middle
function cxNarrow() { return !!(CX.mq && CX.mq.matches); }
function cxLib() {
  if (!CX.on) return;
  if (cxNarrow()) { cxDir(!CX.dir); return; }
  CX.nav = !CX.nav;
  store.set('cxNav', CX.nav);
  ui.app.setAttribute('data-cxnav', CX.nav ? '1' : '0');
  cxPanels();
  setTimeout(cxSettle, 60);                      // (the library got wider or narrower)
}

// the lamps on the rail
function cxPanels() {
  if (!CX.built) return;
  var on = { lib: cxNarrow() ? CX.dir : CX.nav, lyr: panelOn('lyr'), vis: panelOn('viz'), que: panelOn('pl'), big: S.vizBig }, k;
  for (k in ui.cxFk) {
    setAttr(ui.cxFk[k], 'data-on', on[k] ? '1' : '0');
    setAttr(ui.cxFk[k], 'aria-pressed', on[k] ? 'true' : 'false');
  }
}

// The equalizer at the right end of the bar: on or off, the ten bands as
// little bars, and the preset (CUSTOM when the bands were set by hand). Where
// the app cannot shape the sound (Windows), only the tempo shows there.
function cxEqIndex() {
  var i, p;
  for (i = 0; i < EQ_PRESETS.length; i++) {
    p = EQ_PRESETS[i];
    if (p[1] === S.eqPre && p[2].join(',') === S.eqG.join(',')) return i;
  }
  return -1;
}
function cxEq() {
  if (!ui.cxEq) return;
  var ok = eqOk(), i, n, v;
  setAttr(ui.cxEq, 'data-eq', ok ? '1' : '0');
  if (!ok) cxEqp(false);
  if (!ok || !CX.on) return;
  setAttr(ui.cxEq, 'data-on', S.eqOn ? '1' : '0');
  setAttr(ui.cxEqKey, 'data-on', S.eqOn ? '1' : '0');          // (its lamp)
  setAttr(ui.cxEqKey, 'aria-pressed', S.eqOn ? 'true' : 'false');
  for (i = 0; i < 10; i++) {
    v = ((eqDb(S.eqG[i]) + 12) / 24).toFixed(3);       // -12..+12 dB: an empty bar to a full one
    if (ui.cxEqBars[i].__v !== v) { ui.cxEqBars[i].__v = v; ui.cxEqBars[i].style.setProperty('--lv', v); }
  }
  n = cxEqIndex();
  cxSet(ui.cxEqName, 'eqn', n < 0 ? 'CUSTOM' : EQ_PRESETS[n][0]);
  if (!ui.cxEqp.hidden) cxEqpSync();
}
function cxEqToggle() {
  S.eqOn = !S.eqOn;
  eqStore(); syncPanel(); eqSend(); eqKeep();
  cxEq();
}
function cxEqStep(d) {
  var n = cxEqIndex(), len = EQ_PRESETS.length;
  n = n < 0 ? (d > 0 ? 0 : len - 1) : (n + d + len) % len;
  eqPreset(n);
  syncPanel();
  cxEq();
}

// The equalizer's panel, under the bar: the preamp and the ten bands as
// faders (the same settings as Settings → EQUALIZER), and the presets.
// Moving a fader or picking a preset here switches the equalizer on, so the
// change is heard.
function cxEqpBuild() {
  var faders = h('div', { class: 'cx-eqp-faders' }), keys = h('div', { class: 'cx-eqp-keys' }), i, r, v;
  faders.appendChild(h('div', { class: 'cx-eqp-scale', 'aria-hidden': 'true' },
    h('span', { text: '+12' }), h('span', { text: '0' }), h('span', { text: '-12' })));
  ui.cxEqpIn = [];
  for (i = -1; i < 10; i++) {
    r = h('input', { class: 'cx-eqp-range', type: 'range', min: '-12', max: '12', step: '1', 'data-eq': String(i),
      'aria-label': i < 0 ? 'Preamp, decibels' : EQ_F[i] + ' hertz, decibels', title: 'Double-click: back to 0' });
    v = h('span', { class: 'cx-eqp-v' });
    ui.cxEqpIn.push({ r: r, v: v });
    faders.appendChild(h('label', { class: 'cx-eqp-band' + (i < 0 ? ' cx-eqp-pre' : '') }, v, r,
      h('span', { class: 'cx-eqp-f', text: i < 0 ? 'PRE' : EQ_F[i] })));
  }
  EQ_PRESETS.forEach(function (p, n) {
    keys.appendChild(h('button', { class: 'mp-key', type: 'button', 'data-eqp': String(n), 'aria-pressed': 'false',
      title: p[0] === 'FLAT' ? 'Every band back to 0' : 'Set the bands for ' + p[0].toLowerCase(), text: p[0] }));
  });
  ui.cxEqpOn = h('button', { class: 'cx-eqp-on', type: 'button', 'data-act': 'cxeq', role: 'switch', 'aria-checked': 'false', 'data-on': '0',
    title: 'Equalizer on or off' }, h('i', { class: 'mp-led' }), h('span', { text: 'OFF' }));
  ui.cxEqpSay = h('div', { class: 'cx-eqp-say', role: 'status', hidden: true });
  ui.cxEqp = h('div', { class: 'cx-eqp cx-only', role: 'dialog', 'aria-label': 'Equalizer', hidden: true, 'data-on': '0' },
    h('div', { class: 'cx-eqp-in' },
      h('div', { class: 'cx-eqp-head' }, h('span', { class: 'cx-lbl', text: 'EQUALIZER' }), jp('イコライザー'),
        h('span', { class: 'cx-rule' }), h('span', { class: 'cx-eqp-db', text: 'dB' }), ui.cxEqpOn),
      faders, keys, ui.cxEqpSay));
  faders.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('[data-eq]');
    if (r) cxEqpSet(+r.getAttribute('data-eq'), r.value);
  });
  faders.addEventListener('dblclick', function (e) {
    var r = e.target.closest && e.target.closest('[data-eq]');
    if (r) cxEqpSet(+r.getAttribute('data-eq'), 0);
  });
  keys.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('[data-eqp]');
    if (!k) return;
    if (e.detail > 0) k.blur();
    eqPreset(+k.getAttribute('data-eqp'));
    cxEqpOn();
  });
  return ui.cxEqp;
}
function cxEqp(open) {
  if (!ui.cxEqp) return;
  open = !!open && CX.on && eqOk();
  if (ui.cxEqp.hidden === !open) return;
  ui.cxEqp.hidden = !open;
  setAttr(ui.cxEq, 'data-open', open ? '1' : '0');
  setAttr(ui.cxEqAdj, 'aria-expanded', open ? 'true' : 'false');
  setAttr(ui.cxEqName, 'aria-expanded', open ? 'true' : 'false');
  if (open) cxEqpSync();
}
// a fader moved (i: -1 the preamp, 0 to 9 the bands)
function cxEqpSet(i, val) {
  val = eqDb(val);
  if (i < 0) S.eqPre = val; else S.eqG[i] = val;
  eqStore();
  eqSync();
  eqSend();
  cxEqpOn();
}
// (after a change here: on, if it was off, so the change is heard)
function cxEqpOn() {
  if (S.eqOn) cxEq();
  else cxEqToggle();
}
function cxEqpSync() {
  var n = cxEqIndex(), keys = ui.cxEqp.querySelectorAll('[data-eqp]'), say = eqStatusText(), i, x, val;
  setAttr(ui.cxEqp, 'data-on', S.eqOn ? '1' : '0');
  setAttr(ui.cxEqpOn, 'data-on', S.eqOn ? '1' : '0');
  setAttr(ui.cxEqpOn, 'aria-checked', S.eqOn ? 'true' : 'false');
  cxSet(ui.cxEqpOn.lastChild, 'eqpon', S.eqOn ? 'ON' : 'OFF');
  for (i = 0; i < ui.cxEqpIn.length; i++) {
    x = ui.cxEqpIn[i];
    val = i === 0 ? eqDb(S.eqPre) : eqDb(S.eqG[i - 1]);
    if (+x.r.value !== val) x.r.value = String(val);
    x.r.style.setProperty('--lv', ((val + 12) / 24).toFixed(3));
    x.v.textContent = (val > 0 ? '+' : '') + val;
    setAttr(x.v, 'data-s', val > 0 ? '1' : val < 0 ? '-1' : '0');
  }
  for (i = 0; i < keys.length; i++) setAttr(keys[i], 'aria-pressed', +keys[i].getAttribute('data-eqp') === n ? 'true' : 'false');
  if (ui.cxEqpSay.textContent !== say) ui.cxEqpSay.textContent = say;
  ui.cxEqpSay.hidden = !say;
  setAttr(ui.cxEqpSay, 'data-kind', AU.tapState === 'on' ? 'ok' : 'warn');
}

// A new song (refreshItem): the disc and the names.
function cxItem(it, info) {
  if (!CX.on) return;
  var key = it ? info.id + '|' + info.title + '|' + info.artist + '|' + info.art : '';
  if (key !== CX.key) {
    var first = CX.key === null, art = it && info.art ? artUrl(info.art, 360) : '';
    CX.key = key;
    var ae = aeroOn();
    cxDecode(ui.cxTitle, it ? info.title : ae ? 'Nothing playing' : 'NO SIGNAL', first);
    cxDecode(ui.cxArtist, it ? (info.artist || (ae ? 'Unknown artist' : 'UNKNOWN ARTIST')) : ae ? 'Pick a song or a playlist' : 'PICK A SONG OR A PLAYLIST', first);
    if (art) { if (ui.cxArt.getAttribute('src') !== art) ui.cxArt.setAttribute('src', art); }
    else ui.cxArt.removeAttribute('src');
    ui.cxDisc.setAttribute('data-empty', art ? '0' : '1');
    if (!first && it) cxGlitch();
  }
  cxTrk();
}

// The time (refreshTime): the ring, the timeline's numbers, the readouts on the disc.
function cxTime(t, d, idle) {
  if (!CX.on) return;
  var has = !idle && d > 0, p = has ? clamp01(t / d) : 0, q = Math.round(p * 1000) / 1000;
  if (q !== CX.p) { CX.p = q; ui.cxDisc.style.setProperty('--cx-p', String(q)); }
  cxSet(ui.cxT0, 't0', idle ? '--:--' : clock(t));
  cxSet(ui.cxT1, 't1', has ? '-' + clock(Math.max(0, d - t)) : '--:--');
  cxSet(ui.cxLen, 'len', has ? clock(d) : '--:--');
  cxSet(ui.cxPct, 'pct', has ? ('00' + Math.floor(p * 100)).slice(-3) + '%' : '---%');
  cxSet(ui.cxRem, 'rem', has ? 'T-' + clock(Math.max(0, d - t)) : '');
  var tag = idle ? '' : clock(t);
  if (ui.cxThumb && CX.txt.thumb !== tag) { CX.txt.thumb = tag; ui.cxThumb.setAttribute('data-t', tag); }
}

// The disc turns like a record while the song plays, and quicker while one
// loads (MusicKit says loading, waiting, stalled or seeking), as a drive
// spins to read one. Paused or stopped, it slows to a stop where it is and
// holds there. (A moment's loading, such as a quick seek, does not set a
// still disc going. The sweep round the ticks runs while it loads too:
// player.css. With the system's "reduce motion" on, it stays still.)
var CX_TURN = { load: 1300, play: 9000 };   // ms a turn
function cxState() {
  if (!CX.on) return;
  cxSpin(cxCalm() ? '' : S.state === 'load' || S.state === 'play' ? S.state : '');
}
function cxSpin(mode) {
  var el = ui.cxPlat, a = CX.spin, at, left, v;
  if (!el || !el.animate) return;
  if (a ? a.cxMode === mode : !mode) return;
  at = a ? cxAngle(el) : 0;
  if (a) a.cancel();
  CX.spin = null;
  if (mode) {
    CX.spin = el.animate([{ transform: 'rotate(' + at + 'deg)' }, { transform: 'rotate(' + (at + 360) + 'deg)' }],
      { duration: CX_TURN[mode], iterations: Infinity, delay: a ? 0 : mode === 'load' ? 150 : 0 });
  } else if (a && a.cxMode && !cxCalm()) {
    // setting off at the speed it turned at and slowing to a stop, then
    // holding there (fill), so the next turn starts from where it stopped
    v = 360 / CX_TURN[a.cxMode];              // degrees a ms
    left = a.cxMode === 'load' ? 90 : 18;
    CX.spin = el.animate([{ transform: 'rotate(' + at + 'deg)' }, { transform: 'rotate(' + (at + left) + 'deg)' }],
      { duration: 1.5 * left / v, easing: 'cubic-bezier(.25, .375, .6, 1)', fill: 'forwards' });
  } else if (a) {
    CX.spin = el.animate([{ transform: 'rotate(' + at + 'deg)' }, { transform: 'rotate(' + at + 'deg)' }], { duration: 1, fill: 'forwards' });
  }
  if (CX.spin) CX.spin.cxMode = mode;
}
// how far round the disc is now, in degrees (0 to 360)
function cxAngle(el) {
  var m = /^matrix\(([^,]+),\s*([^,]+)/.exec(getComputedStyle(el).transform || '');
  return m ? (Math.atan2(+m[2], +m[1]) * 180 / Math.PI + 360) % 360 : 0;
}

// the tempo and the place in the queue, as the chips show them
function cxTrk() {
  if (!CX.on) return;
  var b = (ui.chipBpm.textContent || '').replace(/\s*BPM$/, ''), bpm = /^\d+$/.test(b) ? b : '---';
  cxSet(ui.cxBpm, 'bpm', bpm);
  cxSet(ui.cxDiscBpm, 'dbpm', bpm === '---' ? '' : bpm + ' BPM');
  cxSet(ui.cxTrk, 'trk', (ui.chipPos.textContent || '').replace('TRACK', 'TRK'));
}

// every second (the safety net): the tempo, the place in the queue, the equalizer
function cxSecond() {
  if (!CX.on || !S.seen) return;
  cxTrk();
  cxEq();
  if (++CX.tick % 5 === 1) cxStats();
}

// the directory's readout: how many songs, albums, artists and playlists (bars on a log scale)
function cxStats() {
  if (!CX.on || !ui.cxStats) return;
  var n = {
    songs: DB.songsTotal > 0 ? DB.songsTotal : (DB.songs ? DB.songs.length : 0),     // (-1: not known yet)
    albums: DB.albums ? DB.albums.length : 0,
    artists: DB.artists ? DB.artists.length : 0,
    pls: navPlItems().length
  }, top = Math.max(1, n.songs, n.albums, n.artists, n.pls), k, f;
  for (k in n) {
    cxSet(ui.cxStats[k][1], 'n-' + k, n[k] ? String(n[k]) : '--');
    f = n[k] ? (Math.log(1 + n[k]) / Math.log(1 + top)).toFixed(3) : '0';
    if (CX.txt['f-' + k] !== f) { CX.txt['f-' + k] = f; ui.cxStats[k][0].style.setProperty('--f', f); }
  }
}

// the directory over the channel (narrow windows)
function cxDir(on) {
  CX.dir = !!on && CX.on;
  if (ui.app) setAttr(ui.app, 'data-cxdir', CX.dir ? '1' : '0');
  cxPanels();
}

// A name "decoded": it runs through random signs that settle, left to right.
function cxDecode(el, text, now) {
  cxStopDecode(el);
  el.title = text;
  // (the Aero themes: the name is simply there; bubbles mark the change)
  if (now || !S.seen || cxCalm() || !text || aeroOn()) { el.textContent = text; return; }
  var n = text.length, dur = Math.min(950, 300 + n * 24), t0 = performance.now(), job = { dead: false };
  el.__cx = job;
  (function step() {
    if (job.dead) return;
    var k = Math.min(1, (performance.now() - t0) / dur), done = Math.floor(k * n), out = text.slice(0, done), i, c;
    for (i = done; i < n; i++) {
      c = text.charAt(i);
      out += c === ' ' ? ' ' : CX_GLYPHS.charAt((Math.random() * CX_GLYPHS.length) | 0);
    }
    el.textContent = out;
    if (k < 1) nextFrame(step); else el.__cx = null;
  })();
}
function cxStopDecode(el) {
  if (!el || !el.__cx) return;
  el.__cx.dead = true;
  el.__cx = null;
  el.textContent = el.title;
}

// a short glitch on the "now playing" column when the song changes
function cxGlitch() {
  if (!S.seen || cxCalm()) return;
  CX.gl = CX.gl === 1 ? 2 : 1;                   // (two names, so it starts over each time)
  ui.cxNp.setAttribute('data-glitch', String(CX.gl));
  clearTimeout(CX.glitchTimer);
  // (the Aero themes' bubbles take longer to rise than the glitch lasts)
  CX.glitchTimer = setTimeout(function () { ui.cxNp.removeAttribute('data-glitch'); }, aeroOn() ? 2800 : 700);
  if (aeroOn()) aeroSay();
}

// The start-up sequence: as the player starts (or the terminal is switched
// on), a few lines of a system coming up, then the terminal. A click or any
// key skips it; it is left out when the system asks for less motion.
function cxBoot() {
  var ask = CX.bootAsk;
  CX.bootAsk = false;
  if (!CX.on || (CX.booted && !ask)) return;
  CX.booted = true;
  if (!S.cxBoot || !S.seen || document.hidden || cxCalm()) return;
  if (!ask && performance.now() > 20000) return;           // only as the player starts
  cxBootEnd(true);
  if (aeroOn()) {
    // the Aero themes: a welcome, as a 2007 desktop gave - a glass orb that
    // lights up over the sky, then the player
    ui.cxBoot = h('div', { class: 'ae-boot', 'aria-hidden': 'true' },
      h('div', { class: 'ae-boot-in' },
        h('i', { class: 'ae-boot-orb' }, svg(I.play)),
        h('b', { class: 'ae-boot-hi', text: 'Welcome' }),
        h('span', { class: 'ae-boot-jp', lang: 'ja', text: 'ようこそ' })));
    ui.cxBoot.addEventListener('pointerdown', function () { cxBootEnd(false); });
    ui.app.appendChild(ui.cxBoot);
    CX.bootTimer = setTimeout(function () { cxBootEnd(false); }, 1500);
    return;
  }
  var pls = navPlItems().length, lines = [
    ['MP-77 SONIC TERMINAL', 'BIOS 4.2'],
    ['MEMORY', '65536K OK'],
    ['AUDIO BUS', 'ONLINE'],
    ['PLAYLISTS', pls ? pls + ' INDEXED' : 'SCANNING'],
    ['APPLE MUSIC LINK', S.music ? 'ESTABLISHED' : 'HANDSHAKE'],
    ['INTERFACE', 'READY']
  ];
  var list = h('div', { class: 'cx-boot-lines' });
  lines.forEach(function (x, i) {
    list.appendChild(h('div', { class: 'cx-boot-ln', style: '--i:' + i }, h('span', { text: x[0] }), h('i'), h('b', { text: x[1] })));
  });
  ui.cxBoot = h('div', { class: 'cx-boot', 'aria-hidden': 'true' },
    h('div', { class: 'cx-boot-in' },
      h('div', { class: 'cx-boot-logo' }, h('b', { lang: 'ja', text: '音響端末' }), h('span', { text: 'MUSIC//PLAYER — TERMINAL MP-77' })),
      list,
      h('div', { class: 'cx-boot-bar' }, h('i'))));
  ui.cxBoot.addEventListener('pointerdown', function () { cxBootEnd(false); });
  ui.app.appendChild(ui.cxBoot);
  CX.bootTimer = setTimeout(function () { cxBootEnd(false); }, 1250);
}
function cxBootEnd(now) {
  var b = ui.cxBoot;
  if (!b) return;
  ui.cxBoot = null;
  clearTimeout(CX.bootTimer);
  if (now) { b.remove(); return; }
  b.setAttribute('data-out', '1');
  setTimeout(function () { b.remove(); }, 450);
}

// --------------------------------------------------------------- build UI ----
function keyBtn(act, icon, label, cls) {
  return h('button', { class: 'mp-key ' + cls, 'data-act': act, title: label, 'aria-label': label, type: 'button' }, svg(icon));
}
// A small key with text (and optionally an icon and a Japanese reading).
function textKey(act, en, ja, title, icon, extra) {
  return h('button', { class: 'mp-key mpc-lib' + (extra ? ' ' + extra : ''), 'data-act': act, type: 'button', title: title || en },
    icon ? svg(icon) : null, h('span', { text: en }), ja ? jp(ja) : null);
}
// A larger key with an English label over its Japanese reading.
function labelKey(act, icon, en, ja, title, lamp) {
  var label = h('span', { class: 'mp-btn-label' }, h('span', { class: 'mp-btn-en', text: en }), jp(ja, 'mp-btn-jp'));
  return h('button', { class: 'mp-key mp-btn', 'data-act': act, type: 'button', title: title, 'aria-label': title },
    lamp ? h('i', { class: 'mp-led', 'data-on': '1' }) : null, svg(icon), label);
}

function buildApp() {
  var root = h('div', { id: 'mp-app', class: 'mp-ui', 'data-state': 'stop' });

  // ---- top strip ----
  ui.pinBtn = keyBtn('ontop', I.pin, 'Keep on top of other windows', 'mpc-ibtn only-compact');
  ui.pinBtn.setAttribute('data-on', S.onTop ? '1' : '0');
  ui.pinBtn.setAttribute('aria-pressed', S.onTop ? 'true' : 'false');
  ui.search = h('input', { type: 'search', placeholder: 'Search artists, songs, albums, playlists  検索', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Search your library and Apple Music' });
  ui.search.addEventListener('input', onSearchInput);
  ui.strip = h('div', { class: 'mpc-strip' },
    __MP_ICON ? h('img', { class: 'mpc-logo', src: __MP_ICON, alt: '' }) : null,
    h('span', { class: 'mpc-brand', text: 'MUSIC PLAYER' }),
    jp('ミュージックプレーヤー', 'mpc-brand-jp'),                       // "music player"
    h('span', { class: 'mp-grip' }),
    h('label', { class: 'mpa-search only-full' }, svg(I.search), ui.search),
    keyBtn('theme', I.theme, 'Themes and settings', 'mpc-ibtn'),
    ui.pinBtn,
    // V1 only (V2 hides it): back to the terminal. Settings → VERSION switches back to V1.
    textKey('v2', 'V2', null, 'Switch to V2, the terminal (Settings → VERSION switches back to V1)', I.term, 'only-full mpc-v2'),
    textKey('compact', 'COMPACT', null, 'Small player (Ctrl+M)', I.mini, 'only-full'),
    textKey('full', 'LIBRARY', null, 'Back to the full player (Ctrl+M)', null, 'only-compact'));
  ui.strip.addEventListener('click', onActClick);

  // ---- deck ----
  ui.time = h('button', { class: 'mpc-time', 'data-act': 'timemode', title: 'Click to switch between elapsed and remaining time', type: 'button', text: '--:--' });
  ui.viz = meterCanvas();
  meterTitle();
  var clockLcd = h('div', { class: 'mpc-lcd mpc-clock' },
    h('div', { class: 'mpc-state' }, svg(I.play, 's-play'), svg(I.pause, 's-pause'), svg(I.stop, 's-stop')),
    ui.time, ui.viz);

  ui.marqueeIn = h('div', { class: 'mpc-marquee-in' });
  ui.marquee = h('div', { class: 'mpc-marquee' }, ui.marqueeIn);
  ui.album = h('div', { class: 'mpc-album' });
  ui.chipState = h('span', { class: 'mpc-chip mpc-chip-state', lang: 'ja', text: JP_STATE.stop });
  ui.chipBpm = h('span', { class: 'mpc-chip mpc-chip-bpm' });       // the tempo (see "Tempo")
  ui.chipPos = h('span', { class: 'mpc-chip' });
  // add the song that is playing to the library or to a playlist
  ui.chipAdd = h('button', { class: 'mpc-chip mpc-chip-key', 'data-act': 'nowmenu', type: 'button', hidden: true,
    title: 'Add this song to your library or to a playlist', text: '+ ADD' });
  ui.art = h('img', { class: 'mpc-art', alt: '' });
  var infoLcd = h('div', { class: 'mpc-lcd mpc-info' },
    ui.marquee,
    h('div', { class: 'mpc-meta' }, ui.album, h('div', { class: 'mpc-chips' }, ui.chipState, ui.chipBpm, ui.chipPos, ui.chipAdd)),
    ui.art);

  ui.seek = makeSlider('Position',
    function (v) { S.dragSeek = v; refreshTime(); },
    function (v) { seekTo(v); });
  ui.seek.classList.add('mpc-seek');

  ui.vol = makeSlider('Volume', setVolumePos, null);
  ui.repeatLabel = h('span', { text: 'REPEAT' });
  ui.shuffle = h('button', { class: 'mp-key mpc-toggle', 'data-act': 'shuffle', type: 'button', 'aria-pressed': 'false', title: 'Shuffle' },
    h('i', { class: 'mp-led' }), svg(I.shuffle, 'mpc-tg-ic'), h('span', { text: 'SHUFFLE' }));      // (the sign: in place of the word, in very narrow windows)
  ui.repeat = h('button', { class: 'mp-key mpc-toggle', 'data-act': 'repeat', type: 'button', 'aria-pressed': 'false', title: 'Repeat: off, all, one' },
    h('i', { class: 'mp-led' }), svg(I.repeat, 'mpc-tg-ic'), ui.repeatLabel);
  // the three panel switches, in the spirit of Winamp's EQ / PL keys
  ui.tgViz = smallToggle('viz', 'VIS', 'Visualizer (G)');
  ui.tgLyr = smallToggle('lyr', 'LYR', 'Lyrics (L)');
  ui.tgPl = smallToggle('pl', 'PL', 'Queue (Q)');
  var controls = h('div', { class: 'mpc-controls' },
    h('div', { class: 'mpc-transport' },
      keyBtn('prev', I.prev, 'Previous (Z)', ''),
      keyBtn('play', I.play, 'Play (X)', ''),
      keyBtn('pause', I.pause, 'Pause (C)', ''),
      keyBtn('stop', I.stop, 'Stop (V)', ''),
      keyBtn('next', I.next, 'Next (B)', '')),
    h('div', { class: 'mpc-toggles' }, ui.shuffle, ui.repeat, h('span', { class: 'mp-grip' }), ui.tgViz, ui.tgLyr, ui.tgPl),
    ui.volBox = h('div', { class: 'mpc-vol' }, ui.mute = h('button', { class: 'mpc-mute', 'data-act': 'mute', type: 'button', title: 'Mute (M)', 'aria-label': 'Mute', 'aria-pressed': 'false' }, svg(I.speaker), svg(I.muted)), ui.vol));
  // the mouse wheel over the volume (speaker included): small steps either way
  ui.volBox.addEventListener('wheel', function (e) {
    if (!e.deltaY) return;
    e.preventDefault();
    nudgeVolume(e.deltaY < 0 ? 0.02 : -0.02);
  }, { passive: false });

  ui.deck = h('div', { class: 'mpc-deck' }, clockLcd, infoLcd, ui.seek, controls);
  ui.deck.addEventListener('click', onActClick);

  // ---- library panel (full) ----
  ui.navPls = h('div', { class: 'mpa-nav-pls' });
  ui.navPlCount = h('span', { class: 'mpc-pl-count' });
  ui.nav = h('nav', { class: 'mpa-nav only-full', 'aria-label': 'Library' },
    h('div', { class: 'mpa-nav-sec' }, h('span', { text: 'LIBRARY' }), jp('ライブラリ'), h('span', { class: 'mp-grip' })),
    h('div', { class: 'mpa-nav-list' },
      navItem('recent', I.recent, 'Recently Added', '最近追加'),
      navItem('songs', I.note, 'Songs', '曲'),
      navItem('albums', I.disc, 'Albums', 'アルバム'),
      navItem('artists', I.person, 'Artists', 'アーティスト')),
    h('div', { class: 'mpa-nav-sec' }, h('span', { text: 'PLAYLISTS' }), jp('プレイリスト'), ui.navPlCount, h('span', { class: 'mp-grip' }),
      ui.navPlReset = h('button', { class: 'mpa-pl-reset', type: 'button', 'data-act': 'plreset', hidden: true,
        title: 'Back to Apple Music\'s order', text: 'RESET' })),
    ui.navPls,
    h('div', { class: 'mpa-nav-foot' },
      labelKey('theme', I.theme, 'THEMES', 'テーマ', 'Themes and settings', false),
      labelKey('apple', I.go, 'APPLE', 'ブラウズ', 'Apple Music pages: browse, radio, account', false)));
  ui.nav.addEventListener('click', onNavClick);
  // narrow (classic): the library is one row of tabs, and an ordinary mouse wheel moves along it
  ui.nav.addEventListener('wheel', function (e) {
    if (!e.deltaY || e.deltaX || e.ctrlKey || getComputedStyle(ui.nav).flexDirection !== 'row' || ui.nav.scrollWidth <= ui.nav.clientWidth) return;
    ui.nav.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);
    e.preventDefault();
  }, { passive: false });
  // dragging playlists into the order the listener wants
  ui.navPls.addEventListener('pointerdown', onPlDown);
  ui.navPls.addEventListener('pointerover', function (e) {
    var b = e.target.closest && e.target.closest('[data-go^="playlist:"]');
    clearTimeout(prefetchTracks.t);
    if (b) prefetchTracks.t = setTimeout(function () { prefetchTracks('playlist', b.getAttribute('data-go').slice(9)); }, 120);
  });
  ui.navPls.addEventListener('pointerleave', function () { clearTimeout(prefetchTracks.t); });
  ui.navPls.addEventListener('pointermove', onPlMove);
  ui.navPls.addEventListener('pointerup', onPlUp);
  ui.navPls.addEventListener('pointercancel', onPlUp);

  // ---- browser (full) ----
  ui.bBack = keyBtn('back', I.back, 'Back (Backspace)', 'mpb-back');
  ui.bBack.hidden = true;
  ui.bArt = h('img', { class: 'mpb-art', alt: '', hidden: true });
  ui.bTitle = h('span', { class: 'tx' });
  ui.bTitleJp = jp('');
  ui.bMeta = h('div', { class: 'mpb-meta', lang: 'ja' });
  ui.bKindEn = h('span', { text: '' });
  ui.bKindJp = jp('');
  ui.bKind = h('div', { class: 'mpb-kind' }, ui.bKindEn, ui.bKindJp);     // PLAYLIST プレイリスト, over the name in the big header
  ui.bPlay = textKey('playview', 'PLAY', '再生', 'Play from the top (or from the selected song)', I.play);
  ui.bShuffle = textKey('shuffleview', 'SHUFFLE', null, 'Play in random order', I.shuffle);
  // on Apple's own albums and playlists: add the whole thing to the library
  ui.bAddLabel = h('span', { text: 'ADD' });
  ui.bAdd = h('button', { class: 'mp-key mpc-lib', 'data-act': 'addview', type: 'button', hidden: true, 'data-done': '0',
    title: 'Add this to your library (it shows up on your other devices too)' }, svg(I.plus), ui.bAddLabel, jp('追加'));
  ui.bActions = h('div', { class: 'mpb-actions' }, ui.bAdd, ui.bPlay, ui.bShuffle);
  var head = ui.bHead = h('div', { class: 'mpb-head' },
    ui.bBack, ui.bArt,
    h('div', { class: 'mpb-titles' }, ui.bKind, h('div', { class: 'mpb-title' }, ui.bTitle, ui.bTitleJp, ui.bProbe = h('span', { class: 'mpb-probe', 'aria-hidden': 'true' })), ui.bMeta),
    ui.bActions);
  head.addEventListener('click', onActClick);
  function colKey(cls, by, text) {
    return h('button', { class: cls, type: 'button', 'data-sort': by }, h('span', { text: text }), h('i', { class: 'mpb-dir' }));
  }
  ui.bFindKey = h('button', { class: 'n', type: 'button', 'data-act': 'find', title: 'Filter this list (' + (HOST_KIND === 'windows' ? 'Ctrl' : 'Cmd') + '+F)', 'aria-label': 'Filter this list', 'aria-pressed': 'false' }, svg(I.search));
  ui.bFind = h('input', { type: 'text', placeholder: 'Filter this list  絞り込み', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Filter this list' });
  ui.bFind.addEventListener('input', onFindInput);
  ui.bFindN = h('span', { class: 'cnt', 'aria-live': 'polite' });
  var cols = ui.bCols = h('div', { class: 'mpb-cols' },
    ui.bFindKey, colKey('t', 'n', 'TITLE'), colKey('a', 'a', 'ARTIST'), colKey('al', 'al', 'ALBUM'), colKey('d', 'd', 'TIME'),
    h('div', { class: 'mpb-find' }, ui.bFind, ui.bFindN, keyBtn('findclose', I.close, 'Close the filter (Esc)', 'mpc-ibtn')));
  ui.bColName = cols.children[1].firstChild;
  cols.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sort]');
    if (!b) { onActClick(e); return; }
    if (e.detail > 0) b.blur();
    setSort(b.getAttribute('data-sort'));
  });
  ui.bNone = h('div', { class: 'mpb-none' }, h('div', { class: 'big' }, h('span', { text: 'NOTHING HERE HAS' }), jp('見つかりません')), ui.bNoneWhat = h('div', { class: 'what' }),
    h('button', { class: 'mp-key mpc-lib', 'data-act': 'findclose', type: 'button' }, h('span', { text: 'SHOW ALL' }), jp('すべて')));
  ui.bBody = h('div', { class: 'mpb-body', tabindex: '-1' });
  ui.bBody.addEventListener('click', onBodyClick);
  ui.bBody.addEventListener('dblclick', onBodyClick);
  ui.bBody.addEventListener('contextmenu', onBodyMenu);
  ui.bBody.addEventListener('scroll', closeMenu, { passive: true });
  ui.bBody.addEventListener('scroll', heroFold, { passive: true });
  ui.bBody.addEventListener('scroll', notePlace, { passive: true });
  ['wheel', 'pointerdown', 'touchstart'].forEach(function (n) {       // (scrolled by hand: no longer held where it was)
    ui.bBody.addEventListener(n, function () { B.place = null; }, { passive: true });
  });
  head.addEventListener('wheel', heroWheel, { passive: false });
  cols.addEventListener('wheel', heroWheel, { passive: false });
  // the keys' width (the folded name stops short of them) and the fold's
  // length (heroDist) follow the window's and the panels' sizes
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      heroDist.v = null;
      if (ui.browser) { syncHero(); heroFit(); }
      ui.bHead.style.setProperty('--mpb-aw', ui.bActions.offsetWidth + 'px');
    });
    ro.observe(ui.bActions);
    ro.observe(ui.bBody);
  }
  ui.toastText = h('span');
  ui.toast = h('div', { class: 'mpb-toast', role: 'status', 'data-show': '0' }, ui.toastText);
  ui.browser = h('section', { class: 'mpa-browser only-full', 'data-kind': 'msg', 'aria-label': 'Browser' },
    head, cols, ui.bBody,
    h('div', { class: 'mpb-kanji', lang: 'ja', 'aria-hidden': 'true', text: '音楽' }),     // "music"
    ui.toast);

  // ---- queue ----
  ui.count = h('span', { class: 'mpc-pl-count' });
  ui.plHead = h('div', { class: 'mpp-head' },
    h('span', { text: 'QUEUE' }), jp('再生リスト'), ui.count, h('span', { class: 'mp-grip' }),      // "play list"
    ui.qClear = h('button', { class: 'mpa-pl-reset mpc-q-clear', type: 'button', 'data-act': 'qclear', hidden: true }),
    keyBtn('pl', I.close, 'Hide the queue (Q)', 'mpc-ibtn'));
  ui.list = h('div', { class: 'mpc-pl-list', role: 'listbox', 'aria-label': 'Queue' });
  ui.total = h('span', { class: 'mpc-pl-total', lang: 'ja' });
  // (the words get shorter in a narrow queue: player.css)
  ui.sgKey = h('button', { class: 'mp-key mpc-lib mpc-sg-key', 'data-act': 'suggest', type: 'button', 'aria-expanded': 'false',
    title: 'Get recommendations: songs that go with the one playing' },
    svg(I.spark),
    h('span', { class: 'mpc-sg-long' }, h('span', { class: 'mpc-sg-get', text: 'GET ' }), document.createTextNode('RECOMMENDATIONS')),
    h('span', { class: 'mpc-sg-short', text: 'SUGGEST' }),
    jp('おすすめ'));                                                                          // "recommended"
  var foot = h('div', { class: 'mpc-pl-foot' }, ui.total,
    h('span', { class: 'mpc-pl-keys' }, ui.sgKey,
      textKey('full', 'OPEN LIBRARY', 'ライブラリ', 'Open the full player to play something else', null, 'only-compact')));
  var pl = h('div', { class: 'mpp mpc-pl' },
    arLayer('queue'), ui.plHead, ui.list, foot);
  ui.plKanji = h('div', { class: 'mpc-pl-kanji', lang: 'ja', 'aria-hidden': 'true', text: '音楽' });    // (renderQueue puts it in the list)
  pl.addEventListener('click', onActClick);
  ui.qx = h('button', { class: 'mpc-x', type: 'button', tabindex: '-1', title: 'Take it out of the queue (Delete)', 'aria-label': 'Take it out of the queue' }, svg(I.close));
  ui.list.addEventListener('pointerover', onQueueOver, { passive: true });
  ui.list.addEventListener('pointerleave', function () { ui.qx.remove(); });
  ui.list.addEventListener('pointerdown', onQueueDown);
  ui.list.addEventListener('pointermove', onQueueMove);
  ui.list.addEventListener('pointerup', onQueueUp);
  ui.list.addEventListener('pointercancel', onQueueUp);
  ui.list.addEventListener('click', onListClick);
  ui.list.addEventListener('dblclick', onListClick);
  ui.list.addEventListener('contextmenu', onListMenu);

  // ---- the column of panels: visualizer, lyrics, queue ----
  ui.panels = h('div', { class: 'mpa-side' }, buildVizPanel(), buildLyricsPanel(), pl);

  root.appendChild(ui.strip);
  root.appendChild(ui.deck);
  root.appendChild(ui.nav);
  root.appendChild(ui.browser);
  root.appendChild(ui.panels);
  // pictures for parts of the player (applyAreas): the top and the library
  // are laid over their places in the grid; the list's is inside it
  root.appendChild(arLayer('top'));
  root.appendChild(arLayer('nav'));
  ui.browser.insertBefore(arLayer('list'), ui.browser.firstChild);
  ui.app = root;
  syncPanels();
  cxSync();
  return root;
}
// the layer that holds a part's picture (made once; applyAreas fills it)
function arLayer(k) {
  if (!ui.ar) ui.ar = {};
  return (ui.ar[k] = h('div', { class: 'mp-ar mp-ar-' + k, 'data-on': '0', 'aria-hidden': 'true' }, h('div', { class: 'mp-ar-pic' })));
}

// A small key with a lamp, for things that are on or off.
function smallToggle(act, label, title) {
  return h('button', { class: 'mp-key mpc-toggle', 'data-act': act, type: 'button', 'aria-pressed': 'false', title: title },
    h('i', { class: 'mp-led' }), h('span', { text: label }));
}

function buildVizPanel() {
  ui.vzCanvas = h('canvas', { class: 'mpv-canvas', 'aria-hidden': 'true' });
  ui.vzOsdJp = jp('');
  ui.vzOsdEn = h('span');
  ui.vzOsd = h('div', { class: 'mpv-osd', 'data-show': '0' }, ui.vzOsdJp, ui.vzOsdEn);
  ui.vzLyricT = h('div', { class: 'mpv-lyric-t' });
  ui.vzLyricS = h('div', { class: 'mpv-lyric-s' });
  ui.vzLyric = h('div', { class: 'mpv-lyric', 'data-show': '0' }, ui.vzLyricT, ui.vzLyricS);
  ui.vzMenu = h('div', { class: 'mpv-menu', hidden: true });
  EFFECTS.forEach(function (fx) {
    ui.vzMenu.appendChild(h('button', { class: 'mpv-item', type: 'button', 'data-effect': fx.id, 'aria-pressed': 'false' },
      jp(fx.jp), h('span', { text: fx.name })));
  });
  // which graphics the effects run on (or why they cannot), under the list
  ui.vzInfo = h('div', { class: 'mpv-info', text: 'Graphics: starting...' });
  ui.vzMenu.appendChild(ui.vzInfo);
  // shown on the picture when only the plain bars can be drawn
  ui.vzNoteText = h('span');
  ui.vzNote = h('div', { class: 'mpv-note', hidden: true }, ui.vzNoteText,
    h('button', { class: 'mp-key mpv-retry', type: 'button', 'data-act': 'vizretry', text: 'TRY AGAIN' }));
  // (Mac) how to let it hear the music, while it cannot
  ui.vzHintText = h('span');
  ui.vzHint = h('div', { class: 'mpv-note mpv-hint', hidden: true }, ui.vzHintText,
    h('button', { class: 'mp-key mpv-retry', type: 'button', 'data-act': 'vizhint', title: 'Hide this until Apple Music is opened again', text: 'OK' }));
  ui.vzScreen = h('div', { class: 'mpp-screen mpv-screen' }, ui.vzCanvas, ui.vzLyric, ui.vzOsd, ui.vzNote, ui.vzHint, ui.vzMenu);
  ui.vzSrc = h('span', { class: 'mpp-chip', 'data-s': 'idle' });
  ui.vzAuto = smallToggle('vizauto', 'AUTO', 'Move on to another effect every 40 seconds');
  var head = h('div', { class: 'mpp-head' },
    h('span', { text: 'VISUALIZER' }), jp('映像'), ui.vzSrc, h('span', { class: 'mp-grip' }),          // "picture"
    keyBtn('vizprev', I.back, 'Previous effect ([)', 'mpc-ibtn'),
    keyBtn('vizlist', I.grid, 'Choose an effect', 'mpc-ibtn'),
    keyBtn('viznext', I.go, 'Next effect (])', 'mpc-ibtn'),
    ui.vzAuto,
    keyBtn('vizbig', I.expand, 'Fill the window (F, or double-click the picture)', 'mpc-ibtn'),
    keyBtn('viz', I.close, 'Hide the visualizer (G)', 'mpc-ibtn'));
  ui.vzPanel = h('section', { class: 'mpp mpp-viz', 'aria-label': 'Visualizer', 'data-idle': '0' }, head, ui.vzScreen);
  head.addEventListener('click', onActClick);
  ui.vzScreen.addEventListener('dblclick', function (e) {
    if (!e.target.closest('.mpv-menu')) setVizBig(!S.vizBig);
  });
  ui.vzScreen.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-act]')) { onActClick(e); return; }      // TRY AGAIN
    var item = e.target.closest && e.target.closest('[data-effect]');
    if (item) {                       // picking one by hand means: stay on it
      vzSetAuto(false);
      vzSet(item.getAttribute('data-effect'), true);
      vzMenu(false);
    } else if (!ui.vzMenu.hidden) vzMenu(false);
  });
  ui.vzPanel.addEventListener('mousemove', function () { if (S.vizBig) vzIdle(false); });
  vzSetAuto(VZ.auto, false);
  vzColors();
  return ui.vzPanel;
}

function buildLyricsPanel() {
  ui.lyBody = h('div', { class: 'mpl-body', tabindex: '-1' });
  ui.lyRo = smallToggle('lyrroma', 'ROMAJI', 'Show how each line is pronounced (romanised)');
  ui.lyTr = smallToggle('lyrtrans', 'ENGLISH', 'Show the English translation under each line');
  ui.lyRo.hidden = ui.lyTr.hidden = true;
  var head = h('div', { class: 'mpp-head' },
    h('span', { text: 'LYRICS' }), jp('歌詞'), h('span', { class: 'mp-grip' }), ui.lyRo, ui.lyTr,
    keyBtn('lyr', I.close, 'Hide the lyrics (L)', 'mpc-ibtn'));
  ui.lyPanel = h('section', { class: 'mpp mpp-lyr', 'aria-label': 'Lyrics', 'data-synced': '0' }, head,
    h('div', { class: 'mpp-screen mpl-screen' }, arLayer('lyr'), ui.lyBody,
      h('div', { class: 'mpl-kanji', lang: 'ja', 'aria-hidden': 'true', text: '歌詞' })));     // "lyrics"
  head.addEventListener('click', onActClick);
  ui.lyBody.addEventListener('click', onLyricsClick);
  // scrolling by hand pauses the automatic scrolling for a moment
  ['wheel', 'pointerdown', 'touchstart'].forEach(function (ev) {
    ui.lyBody.addEventListener(ev, function () { LY.userAt = performance.now(); }, { passive: true });
  });
  lySyncKeys();
  return ui.lyPanel;
}

// Keys shown in Apple's sidebar while its pages are on screen.
function sideButtons() {
  return [
    labelKey('full', I.full, 'PLAYER', 'プレーヤー', 'Back to the player (Ctrl+M)', true),
    labelKey('theme', I.theme, 'THEMES', 'テーマ', 'Themes and settings', false)
  ];
}

// Brand plate for the top of Apple's sidebar.
function buildBrand() {
  return h('div', { class: 'mp-brand mp-ui' },
    __MP_ICON ? h('img', { class: 'mp-brand-logo', src: __MP_ICON, alt: '' }) : null,
    h('div', { class: 'mp-brand-text' }, h('span', { class: 'mp-brand-en', text: 'MUSIC PLAYER' }), jp('ミュージックプレーヤー', 'mp-brand-jp')),
    h('span', { class: 'mp-seal', lang: 'ja', 'aria-hidden': 'true', text: '音' }));   // "sound"
}

// The ring + watermark drawn around Apple's content area.
function buildFrame() {
  var f = h('div', { id: 'mp-frame', 'aria-hidden': 'true' });
  ['mpf-glass', 'mpf-top', 'mpf-bottom', 'mpf-left', 'mpf-c1', 'mpf-c2'].forEach(function (c) {
    f.appendChild(h('i', { class: c }));
  });
  f.appendChild(h('i', { class: 'mpf-kanji', lang: 'ja', text: '音楽' }));
  return f;
}

function buildPanel() {
  var wrap = h('div', { id: 'mp-panel-wrap', class: 'mp-ui', 'data-open': '0' });
  var panel = h('div', { class: 'mp-panel', role: 'dialog', 'aria-label': 'Themes and settings' });

  // two pages, each behind its tab: the themes, and everything that can be set
  ui.panelTabs = [['themes', 'THEMES', 'テーマ'], ['settings', 'SETTINGS', '設定']].map(function (x) {
    return h('button', { class: 'mp-tab', type: 'button', role: 'tab', 'data-tab': x[0], id: 'mp-tab-' + x[0], 'aria-controls': 'mp-page-' + x[0] },
      h('span', { class: 'mp-panel-title', text: x[1] }), jp(x[2], 'mp-panel-title-jp'));
  });
  var tabs = h('div', { class: 'mp-tabs', role: 'tablist', 'aria-label': 'Themes and settings' }, ui.panelTabs[0], ui.panelTabs[1]);
  tabs.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    panelTab(S.panelTab === 'themes' ? 'settings' : 'themes');
    ui.panelTabs[S.panelTab === 'themes' ? 0 : 1].focus();
  });
  panel.appendChild(h('div', { class: 'mp-panel-head' }, tabs,
    h('span', { class: 'mp-grip' }),
    h('button', { class: 'mp-key mp-x', 'data-act': 'closepanel', type: 'button', title: 'Close', 'aria-label': 'Close' }, svg(I.close))));

  ui.panelBody = h('div', { class: 'mp-panel-body' });
  var body = h('div', { class: 'mp-page', role: 'tabpanel', id: 'mp-page-themes', 'aria-labelledby': 'mp-tab-themes' });
  var setup = h('div', { class: 'mp-page', role: 'tabpanel', id: 'mp-page-settings', 'aria-labelledby': 'mp-tab-settings' });
  ui.panelPages = { themes: body, settings: setup };
  ui.panelBody.appendChild(body);
  ui.panelBody.appendChild(setup);
  var grid = h('div', { class: 'mp-themes' });
  THEMES.forEach(function (t) { grid.appendChild(swatchFor(t)); });
  // the one that takes its colours from the cover of the song playing
  ui.coverSw = swatchFor(coverLook());
  grid.appendChild(ui.coverSw);
  body.appendChild(grid);

  // ---- themes of your own: make, pick, edit, and carry to another computer ----
  body.appendChild(h('div', { class: 'mp-panel-sub mp-user-head' }, h('span', { text: 'MY THEMES' }), jp('マイテーマ'), h('span', { class: 'mp-grip' }),
    textKey('themenew', 'NEW', '新規', 'Make a theme of your own: your colours, and a photo behind the player', I.plus),
    textKey('themeimport', 'IMPORT', '読込', 'Open a skin file (.mpskin) made here or on your other computer')));
  ui.userEmpty = h('div', { class: 'mp-hint mp-user-empty', text: 'None yet. NEW starts one from the colours showing now: change any colour, put a photo behind the player, ' +
    'then EXPORT it as a file that also opens in Music Player on your other computer (IMPORT there).' });
  ui.userGrid = h('div', { class: 'mp-themes mp-themes-user' });
  ui.userDelete = textKey('themedelete', 'DELETE', '削除', 'Delete the theme in use (asks once more)');
  ui.userTools = h('div', { class: 'mp-user-tools', hidden: true },
    textKey('themeedit', 'EDIT', '編集', 'Change the colours or the photo of the theme in use'),
    textKey('themeexport', 'EXPORT', '書出', 'Save the theme in use as a file (.mpskin) that opens on Windows and on a Mac'),
    ui.userDelete);
  ui.userMsg = h('div', { class: 'mp-user-msg', hidden: true, role: 'status' });
  ui.userFile = h('input', { type: 'file', accept: '.mpskin,.json,application/json', hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
  ui.userFile.addEventListener('change', function () {
    var f = ui.userFile.files && ui.userFile.files[0];
    if (!f) return;
    importSkin(f).then(function (res) {
      userSay('IMPORTED: ' + res.theme.name + (res.trouble ? ' - BUT ' + res.trouble : ''), !res.trouble);
    }, function (e) { userSay('COULD NOT IMPORT: ' + errText(e), false); });
  });
  body.appendChild(ui.userEmpty);
  body.appendChild(ui.userGrid);
  body.appendChild(ui.userTools);
  body.appendChild(ui.userMsg);
  body.appendChild(ui.userFile);

  // ---- the other page: the settings ----
  body = setup;
  body.appendChild(h('div', { class: 'mp-panel-sub' }, h('span', { text: 'INTERFACE' }), jp('画面'), h('span', { class: 'mp-grip' })));   // "screen"
  // (V1 or V2, the layout itself: the last switch, at the bottom)
  body.appendChild(h('button', { class: 'mp-opt', 'data-opt': 'cxBoot', type: 'button', role: 'switch', 'aria-checked': 'false' },
    h('span', { text: 'Show the terminal\'s start-up sequence when the player opens (V2)' }),
    h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' }))));
  body.appendChild(h('div', { class: 'mp-panel-sub' }, h('span', { text: 'COMPACT PLAYER' }), jp('設定'), h('span', { class: 'mp-grip' })));   // "settings"
  body.appendChild(h('button', { class: 'mp-opt', 'data-opt': 'autoCompact', type: 'button', role: 'switch', 'aria-checked': 'false' },
    h('span', { text: 'Shrink to the compact player when music starts' }),
    h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' }))));
  body.appendChild(h('button', { class: 'mp-opt', 'data-opt': 'onTop', type: 'button', role: 'switch', 'aria-checked': 'false' },
    h('span', { text: HOST_KIND === 'mac' ? 'Keep the compact player on top of other windows (it floats in a small window of its own, above every app)'
      : 'Keep the compact player above everything - fullscreen browsers, and games set to windowed fullscreen' }),
    h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' }))));

  // ---- while something else is in front (the Windows app says when it can:
  //      data-mp-caps): the "now playing" card, and Discord ----
  var optSwitch = function (key, text) {
    return h('button', { class: 'mp-opt', 'data-opt': key, type: 'button', role: 'switch', 'aria-checked': 'false' },
      h('span', { text: text }), h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' })));
  };
  var away = h('div', { class: 'mp-away-opts' });
  away.appendChild(h('div', { class: 'mp-panel-sub' }, h('span', { text: 'WHILE YOU PLAY' }), jp('ゲーム中'), h('span', { class: 'mp-grip' })));   // "in a game"
  away.appendChild(optSwitch('popup', HOST_KIND === 'mac' ? 'Show a small "now playing" card when the song changes, over whatever app is in front - a full-screen one too'
    : 'Show a small "now playing" card when the song changes, over whatever is in front - a game set to windowed fullscreen too'));
  ui.popRow = h('div', { class: 'mp-opt-more' });
  [['tl', 'TOP LEFT'], ['tr', 'TOP RIGHT'], ['bl', 'BOTTOM LEFT'], ['br', 'BOTTOM RIGHT']].forEach(function (x) {
    ui.popRow.appendChild(h('button', { class: 'mp-key mpe-fit', type: 'button', 'data-pop': x[0], 'aria-pressed': 'false', title: 'The corner of the screen the card slides into', text: x[1] }));
  });
  ui.popRow.appendChild(textKey('poptest', 'SHOW ONE', '表示', 'Show the card now, to see where it lands'));
  away.appendChild(ui.popRow);
  away.appendChild(optSwitch('discord', 'Show the song you are listening to on your Discord profile'));
  ui.dcId = h('input', { class: 'mpm-input mp-dc-id', type: 'text', inputmode: 'numeric', maxlength: '22', spellcheck: 'false', autocomplete: 'off',
    placeholder: 'Application ID', 'aria-label': 'Discord application ID' });
  ui.dcId.value = S.discordId;
  ui.dcId.addEventListener('input', function () {
    S.discordId = ui.dcId.value.replace(/\D+/g, '').slice(0, 22);
    if (ui.dcId.value !== S.discordId) ui.dcId.value = S.discordId;
    store.set('discordId', S.discordId);
    NP.dc = '';
    syncPanel();
    clearTimeout(NP.idTimer);
    NP.idTimer = setTimeout(function () { npSettings(); NP.last = ''; npSend(); }, 700);
  });
  ui.dcState = h('div', { class: 'mp-user-msg mp-dc-state', role: 'status' });
  ui.dcRow = h('div', { class: 'mp-dc' },
    h('label', { class: 'mp-opt-more' }, h('span', { class: 'mp-opt-label', text: 'Application ID' }), ui.dcId),
    ui.dcState,
    h('div', { class: 'mp-hint', text: 'Discord shows a song under an "application" of yours. Make one once: at discord.com/developers/applications press ' +
      'New Application and give it the name your friends should see (it reads "Listening to" and that name), then copy its Application ID into the box. ' +
      'While this is on, the title, artist, album and cover of what you play go to Discord.' }));
  away.appendChild(ui.dcRow);
  body.appendChild(away);
  body.appendChild(buildEq());              // (Mac: data-mp-caps has "eq")

  // ---- what the keys do (see onKey) ----
  body.appendChild(h('div', { class: 'mp-panel-sub' }, h('span', { text: 'KEYS' }), jp('キー操作'), h('span', { class: 'mp-grip' })));   // "working the keys"
  var keys = h('div', { class: 'mp-keys' }), mac = HOST_KIND === 'mac';
  [
    ['Space', 'play / pause'],
    ['Z X C V B', 'previous, play, pause, stop, next'],
    ['← →', '5 seconds back / on'],
    ['M', 'sound off / on'],
    ['↑ ↓', 'go through the songs (compact: volume)'],
    ['Enter', 'play the song chosen'],
    ['Shift+F10', 'its menu (or right-click it)'],
    ['Delete', 'take the song chosen out of the queue'],
    [mac ? 'Option+↑ Option+↓' : 'Alt+↑ Alt+↓', 'move it, or a playlist'],
    ['/', 'search'],
    [mac ? 'Cmd+F' : 'Ctrl+F', 'filter the list on screen'],
    ['Backspace', 'back'],
    ['Ctrl+M', 'compact / full'],
    ['G L Q', 'visualizer, lyrics, queue'],
    ['[ ]', 'another effect'],
    ['F', 'the visualizer fills the window'],
    ['F1 ... F8', 'the keys down the left side (V2)' + (mac ? '; with fn' : '')],
    ['Esc', 'close what is open']
  ].forEach(function (x) {
    var caps = h('span', { class: 'mp-kbds' });
    x[0].split(' ').forEach(function (k) { caps.appendChild(k === '...' ? document.createTextNode('-') : h('span', { class: 'mp-kbd', text: k })); });
    keys.appendChild(h('div', { class: 'mp-keyrow' }, caps, h('span', { text: x[1] })));
  });
  body.appendChild(keys);

  // ---- the version: V2 is the terminal (音響端末), V1 the classic layout, with
  //      the cyberpunk themes dressing it (CP_THEMES) ----
  body.appendChild(h('div', { class: 'mp-panel-sub mp-ver-head' }, h('span', { text: 'VERSION' }), jp('バージョン'), h('span', { class: 'mp-grip' })));
  var v1Text = h('span', { class: 'mp-ver-text' }, h('b', { class: 'mp-ver', text: 'V1' }));
  v1Text.appendChild(document.createTextNode('The classic layout, with the cyberpunk themes (Terminal, VFD, Hazard, Neon Noir). Off: V2, the terminal'));
  body.appendChild(h('button', { class: 'mp-opt', 'data-opt': 'v1', type: 'button', role: 'switch', 'aria-checked': 'false' },
    v1Text, h('span', { class: 'mp-switch' }, h('i', { class: 'mp-led' }))));
  panel.appendChild(ui.panelBody);

  wrap.appendChild(panel);
  wrap.addEventListener('click', function (e) {
    if (e.target === wrap) { closePanel(); return; }
    var tab = e.target.closest('[data-tab]');
    if (tab) { panelTab(tab.getAttribute('data-tab')); return; }
    var sw = e.target.closest('[data-theme]');
    if (sw) { setTheme(sw.getAttribute('data-theme')); return; }
    var opt = e.target.closest('[data-opt]');
    if (opt) {
      var key = opt.getAttribute('data-opt');
      if (key === 'onTop') setOnTop(!S.onTop);
      // V1 on: the classic layout; off: V2, the terminal (with its start-up sequence)
      else if (key === 'v1') setCx(!S.cx);
      else if (key === 'cxBoot') { S.cxBoot = !S.cxBoot; store.set('cxBoot', S.cxBoot); syncPanel(); }
      else if (key === 'autoCompact') { S.autoCompact = !S.autoCompact; store.set('autoCompact', S.autoCompact); syncPanel(); }
      else if (key === 'eqOn') { S.eqOn = !S.eqOn; eqStore(); syncPanel(); eqSend(); eqKeep(); }
      else if (key === 'popup' || key === 'discord') {
        S[key] = !S[key];
        store.set(key, S[key]);
        NP.dc = '';
        syncPanel();
        npSettings();
        NP.last = '';
        npSend();
      }
      return;
    }
    var eqp = e.target.closest('[data-eqp]');
    if (eqp) { eqPreset(+eqp.getAttribute('data-eqp')); return; }
    var pop = e.target.closest('[data-pop]');
    if (pop) {
      S.popupPos = pop.getAttribute('data-pop');
      store.set('popupPos', S.popupPos);
      syncPanel();
      npSettings();
      return;
    }
    onActClick(e);
  });
  ui.panelWrap = wrap;
  panelTab('themes');
  renderUserThemes();
  return wrap;
}

// The editor for a theme of your own (see "Themes of your own").
function buildEditor() {
  var ed = h('div', { id: 'mp-editor', class: 'mp-ui', 'data-open': '0', role: 'dialog', 'aria-label': 'Edit theme' });
  var sub = function (en, ja) { return h('div', { class: 'mp-panel-sub' }, h('span', { text: en }), jp(ja), h('span', { class: 'mp-grip' })); };
  ed.appendChild(h('div', { class: 'mp-panel-head' },
    h('span', { class: 'mp-panel-title', text: 'EDIT THEME' }), jp('テーマ編集', 'mp-panel-title-jp'),
    h('span', { class: 'mp-grip' }),
    h('button', { class: 'mp-key mp-x', 'data-act': 'editcancel', type: 'button', title: 'Close without saving', 'aria-label': 'Close without saving' }, svg(I.close))));

  var body = h('div', { class: 'mpe-body' });
  body.appendChild(h('div', { class: 'mp-hint mpe-hint', text: 'The player beside this shows every change as you make it. Nothing is kept until you press SAVE.' }));
  ui.edName = h('input', { class: 'mpm-input mpe-name', type: 'text', maxlength: '40', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Name of the theme' });
  body.appendChild(h('label', { class: 'mpe-row' }, h('span', { class: 'mpe-label', text: 'Name' }), ui.edName));

  body.appendChild(sub('COLOURS', '色'));
  COLOURS.forEach(function (c) {
    body.appendChild(h('div', { class: 'mpe-row' },
      h('span', { class: 'mpe-label', text: c[1] }),
      h('input', { class: 'mpe-colour', type: 'color', 'data-c': c[0], 'aria-label': c[1], title: c[1] + ': click to pick a colour' }),
      h('input', { class: 'mpm-input mpe-hex', type: 'text', maxlength: '7', spellcheck: 'false', autocomplete: 'off', 'data-hx': c[0],
        'aria-label': c[1] + ', as a colour code', title: 'Or type a colour code, like #ff4fa3' })));
  });

  // ---- lettering: one of the fonts every computer has, or a font file of your own ----
  body.appendChild(sub('LETTERING', '文字'));
  FONT_ROLES.forEach(function (r) {
    body.appendChild(h('label', { class: 'mpe-row' }, h('span', { class: 'mpe-label', text: r[1] }),
      h('select', { class: 'mpm-input mpe-select', 'data-font': r[0], 'aria-label': 'Lettering for ' + r[1].toLowerCase() })));
  });
  ui.edFontName = h('span', { class: 'mpe-font-name' });
  ui.edNoFont = textKey('editnofont', 'REMOVE', '削除', 'Take the font file out of this theme');
  body.appendChild(h('div', { class: 'mpe-font' }, ui.edFontName,
    h('div', { class: 'mpe-photo-keys' },
      textKey('editfont', 'CHOOSE FONT FILE', '選択', 'Use a font file from this computer (TTF, OTF, WOFF). It is kept inside the theme, so it travels with it', I.plus),
      ui.edNoFont)));
  ui.edFontFile = h('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2', hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
  ui.edFontFile.addEventListener('change', function () {
    if (ui.edFontFile.files && ui.edFontFile.files[0]) editFontPicked(ui.edFontFile.files[0]);
  });
  body.appendChild(ui.edFontFile);

  // ---- pictures: behind the whole player, and for parts of it ----
  body.appendChild(sub('PICTURES', '画像'));
  body.appendChild(h('div', { class: 'mp-hint mpe-hint', text: 'Pick a part of the player, then choose a photo, a moving GIF or a short video for it. Every part can have one of its own.' }));
  ui.edWhere = h('div', { class: 'mpe-where', role: 'group', 'aria-label': 'Behind the whole player, or the compact one' });
  ['app', 'mini'].forEach(function (k) {
    var a = areaInfo(k);
    ui.edWhere.appendChild(h('button', { class: 'mp-key mpe-area', type: 'button', 'data-area': k, 'aria-pressed': 'false', title: a.say },
      h('i', { class: 'mp-led' }), h('span', { text: a.en }), jp(a.jp)));
  });
  // a little map of the full player: each part a key (the visualizer draws
  // over all of its panel, so it is there only to make the map read right)
  ui.edMap = h('div', { class: 'mpe-map', role: 'group', 'aria-label': 'Parts of the player' });
  ['top', 'nav', 'list', 'viz', 'lyr', 'queue'].forEach(function (k) {
    var a = k === 'viz' ? null : areaInfo(k), el;
    if (!a) el = h('div', { class: 'mpe-reg', 'data-none': '1', title: 'The visualizer draws over all of its panel: it has no picture' }, h('span', { text: 'VIS' }));
    else el = h('button', { class: 'mpe-reg', type: 'button', 'data-area': k, 'data-display': a.tint === 'lcd' ? '1' : null, 'aria-pressed': 'false', title: a.say },
      h('i', { class: 'mp-led' }), h('span', { text: a.en }));
    el.style.gridArea = k;
    ui.edMap.appendChild(el);
  });
  body.appendChild(ui.edWhere);
  body.appendChild(ui.edMap);
  ui.edAreaSay = h('div', { class: 'mp-hint mpe-hint mpe-area-say' });
  body.appendChild(ui.edAreaSay);
  ui.edAim = h('i', { class: 'mpe-aim', hidden: true });
  ui.edView = h('i', { class: 'mpe-view', hidden: true });
  ui.edFrame = h('div', { class: 'mpe-frame', tabindex: '0', 'data-has': '0', role: 'group',
    'aria-label': 'The picture for this part. Drag on it (or use the arrow keys) to choose which part of it shows; scroll on it (or press + and -) to zoom' },
    ui.edView, ui.edAim);
  bindFramer(ui.edFrame);
  body.appendChild(ui.edFrame);
  ui.edNoPhoto = textKey('editnophoto', 'REMOVE', '削除', 'Take this part\'s picture out of the theme');
  body.appendChild(h('div', { class: 'mpe-photo-keys mpe-photo-row' },
    textKey('editphoto', 'CHOOSE FILE', '選択', 'A photo, a moving GIF or a short video from this computer, for this part of the player', I.plus), ui.edNoPhoto));
  body.appendChild(h('div', { class: 'mp-hint mpe-hint', text: 'A photo, a moving GIF, or a short video (MP4 or WebM, played without its sound). ' +
    'Drag on the picture to choose what shows (the frame marks it), scroll on it to zoom.' }));
  ui.edOpts = h('div', { class: 'mpe-opts', hidden: true });
  var fits = h('div', { class: 'mpe-fits', role: 'group', 'aria-label': 'How the picture fills its part' });
  FITS.forEach(function (f) {
    fits.appendChild(h('button', { class: 'mp-key mpe-fit', type: 'button', 'data-fit': f[0], 'aria-pressed': 'false', text: f[1] }));
  });
  ui.edFlip = h('button', { class: 'mp-key mpe-fit mpe-flip', type: 'button', 'data-act': 'editflip', 'aria-pressed': 'false', title: 'Mirror the picture, left to right', text: 'MIRROR' });
  fits.appendChild(ui.edFlip);
  ui.edOpts.appendChild(fits);
  PHOTO_KNOBS.forEach(function (k) {
    ui.edOpts.appendChild(h('label', { class: 'mpe-row', 'data-row': k[0] }, h('span', { class: 'mpe-label', text: k[1] }),
      h('input', { class: 'mpe-range', type: 'range', min: String(k[2]), max: String(k[3]), step: String(k[4]), 'data-p': k[0] }),
      h('span', { class: 'mpe-val', 'data-v': k[0] })));
  });
  body.appendChild(ui.edOpts);
  ui.edMsg = h('div', { class: 'mp-user-msg mpe-msg', hidden: true, role: 'status' });
  body.appendChild(ui.edMsg);
  ui.edFile = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm,video/quicktime,.gif,.webp,.apng,.mp4,.m4v,.webm,.mov', hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
  ui.edFile.addEventListener('change', function () {
    if (ui.edFile.files && ui.edFile.files[0]) editPhotoPicked(ui.edFile.files[0]);
  });
  body.appendChild(ui.edFile);
  ed.appendChild(body);

  ed.appendChild(h('div', { class: 'mpe-foot' },
    textKey('editsave', 'SAVE', '保存', 'Keep this theme: it goes into MY THEMES', I.check),
    textKey('editcancel', 'CANCEL', '取消', 'Close without saving')));

  ed.addEventListener('input', onEditInput);
  // a typed colour code is tidied once the box is left
  ed.addEventListener('change', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-hx');
    if (k && USER.draft) { e.target.value = USER.draft[k]; e.target.removeAttribute('data-bad'); }
  });
  ed.addEventListener('click', function (e) {
    var f = e.target.closest && e.target.closest('[data-fit]'), ar = e.target.closest && e.target.closest('[data-area]'), p = edPhoto();
    if (ar && USER.draft) {                                // another part of the player
      USER.edArea = ar.getAttribute('data-area');
      editSay('');
      editFill();
      return;
    }
    if (f && p) {
      p.fit = f.getAttribute('data-fit');
      editFill();
      applyTheme();
      return;
    }
    onActClick(e);
  });
  ui.editor = ed;
  return ed;
}

function syncPanel() {
  if (!ui.panelWrap) return;
  var sw = ui.panelWrap.querySelectorAll('[data-theme]'), i;
  if (ui.userTools) { ui.userTools.hidden = !userTheme(S.theme); disarmDelete(); }
  for (i = 0; i < sw.length; i++)
    sw[i].setAttribute('aria-pressed', sw[i].getAttribute('data-theme') === themeNow().id ? 'true' : 'false');
  var opts = ui.panelWrap.querySelectorAll('[data-opt]'), key;
  for (i = 0; i < opts.length; i++) {
    key = opts[i].getAttribute('data-opt');
    opts[i].setAttribute('aria-checked', (key === 'v1' ? !S.cx : S[key]) ? 'true' : 'false');   // (V1: the terminal is off)
  }
  if (ui.popRow) {
    ui.popRow.hidden = !S.popup;
    var pops = ui.popRow.querySelectorAll('[data-pop]');
    for (i = 0; i < pops.length; i++) pops[i].setAttribute('aria-pressed', pops[i].getAttribute('data-pop') === S.popupPos ? 'true' : 'false');
    ui.dcRow.hidden = !S.discord;
    var say = npDiscordText();
    ui.dcState.textContent = say;
    ui.dcState.hidden = !say;
    ui.dcState.setAttribute('data-kind', NP.dc === 'on' && npId() ? 'ok' : 'warn');
  }
  eqSync();
}

// themes | settings
function panelTab(k) {
  S.panelTab = k;
  ui.panelTabs.forEach(function (b) {
    var on = b.getAttribute('data-tab') === k;
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
  });
  for (var x in ui.panelPages) ui.panelPages[x].hidden = x !== k;
  ui.panelBody.scrollTop = 0;
}
// It opens on the themes, with the one in use in sight.
function openPanel() {
  if (!ui.panelWrap || USER.draft) return;             // (a theme is being edited: SAVE or CANCEL first)
  var was = S.panelOpen, now, a, b;
  S.panelOpen = true;
  if (!was) panelTab('themes');
  syncPanel();
  ui.panelWrap.setAttribute('data-open', '1');
  if (!was) ui.panelBody.scrollTop = 0;                // (a hidden box keeps where it was scrolled to)
  now = !was && ui.panelPages.themes.querySelector('.mp-swatch[aria-pressed="true"]');
  if (now) {
    a = now.getBoundingClientRect();
    b = ui.panelBody.getBoundingClientRect();
    if (a.bottom > b.bottom) ui.panelBody.scrollTop += a.bottom - b.bottom + b.height / 3;
  }
  if (!was && byKey()) {
    S.panelFrom = ui.panelWrap.ownerDocument.activeElement;
    ui.panelTabs[0].focus();
  }
}
function closePanel() {
  if (!ui.panelWrap) return;
  var from = S.panelFrom, doc = ui.panelWrap.ownerDocument;
  // (the keyboard goes back to where it was)
  if (S.panelOpen && ui.panelWrap.contains(doc.activeElement)) { if (from && from.isConnected && from !== doc.body) from.focus(); else doc.activeElement.blur(); }
  S.panelFrom = null;
  S.panelOpen = false;
  ui.panelWrap.setAttribute('data-open', '0');
}

function buildUi() {
  if (ui.root) return;
  ui.root = h('div', { id: 'mp-root' });

  // pieces that live inside Apple's sidebar (apple face)
  ui.brand = buildBrand();
  var sb = sideButtons();
  ui.side = h('div', { class: 'mp-side mp-ui' }, sb[0], sb[1]);
  ui.side.addEventListener('click', onActClick);
  var fb = sideButtons();
  ui.fab = h('div', { id: 'mp-fab', class: 'mp-ui', 'data-show': '0' }, fb[0], fb[1]);
  ui.fab.addEventListener('click', onActClick);
  ui.frame = buildFrame();

  ui.root.appendChild(ui.frame);
  ui.root.appendChild(buildApp());
  ui.root.appendChild(ui.fab);
  ui.root.appendChild(buildPanel());
  ui.root.appendChild(buildEditor());

  // the song menu (one, shared by every list)
  ui.menu = h('div', { id: 'mp-menu', class: 'mp-ui', 'data-open': '0', role: 'menu' });
  ui.menu.addEventListener('click', onMenuClick);
  ui.menu.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target !== ui.menuName) return;
    e.preventDefault();
    var make = ui.menu.querySelector('[data-m="create"]');
    if (make) make.click();
  });
  ui.root.appendChild(ui.menu);
  ui.root.appendChild(buildSuggest());
  // the engine's own right-click menu (Back, Reload, Inspect ...) has no place in the player
  ui.root.addEventListener('pointerover', onTip, { passive: true });
  // (a click elsewhere: Delete and the arrows are no longer the queue's)
  ui.root.addEventListener('pointerdown', function (e) { if (!ui.list.contains(e.target) && !ui.menu.contains(e.target)) QV.on = false; }, { passive: true });
  ui.root.addEventListener('contextmenu', function (e) {
    var t = e.target, tag = (t && t.tagName) || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault();
  });
  // (Mac) what the tab shows while the compact player floats; stays in the page
  if (floatOk()) ui.away = buildAway();
  vizColors();
}

function buildAway() {
  var a = h('div', { id: 'mp-away', class: 'mp-ui' },
    h('div', { class: 'mpw-box' },
      h('div', { class: 'mpw-brand' },
        __MP_ICON ? h('img', { class: 'mpc-logo', src: __MP_ICON, alt: '' }) : null,
        h('span', { class: 'mpc-brand', text: 'MUSIC PLAYER' }), jp('ミュージックプレーヤー', 'mpc-brand-jp')),
      h('div', { class: 'mpw-lcd' },
        jp('最前面', 'mpw-jp'),                                                   // "frontmost"
        h('div', { class: 'mpw-title', text: 'FLOATING ON TOP' }),
        h('div', { class: 'mpw-text', text: 'The compact player is in its own small window, above all your other windows - ' +
          'whatever app you are using. Close it, or press LIBRARY on it, to bring the player back here.' })),
      textKey('full', 'BACK TO THE FULL PLAYER', 'ライブラリ', 'Bring the player back into this tab (Ctrl+M)', I.full)));
  a.addEventListener('click', onActClick);
  return a;
}

// ------------------------------------------------- apple face: housekeeping --
// Apple's page re-renders itself, so keep our pieces where they belong. Only
// runs while Apple's pages are on screen.
function placeControls() {
  if (!document.body || !ui.root) return;
  keepAttached();
  if (S.mode !== 'apple') return;

  // Is Apple showing its sidebar (wide window) or a top bar (narrow window)?
  var nav = document.querySelector('nav.navigation');
  var layout = 'top', left = 0, top = 0;
  if (nav) {
    var nr = nav.getBoundingClientRect();
    if (nr.height > window.innerHeight * 0.6 && nr.width > 100 && nr.width < window.innerWidth * 0.6) {
      layout = 'side';
      left = Math.round(nr.right);
    } else {
      top = Math.round(Math.max(0, nr.bottom));
    }
  }
  var root = document.documentElement;
  if (root.getAttribute('data-mp-layout') !== layout) root.setAttribute('data-mp-layout', layout);
  ui.frame.style.setProperty('--mpf-left', left + 'px');
  ui.frame.style.setProperty('--mpf-top', top + 'px');

  var head = document.querySelector('.navigation__header');
  if (head && ui.brand.parentNode !== head) head.insertBefore(ui.brand, head.firstChild);

  var slot = document.querySelector('.navigation__native-cta');
  if (slot && ui.side.parentNode !== slot) slot.insertBefore(ui.side, slot.firstChild);
  var r = ui.side.isConnected ? ui.side.getBoundingClientRect() : null;
  var visible = !!r && r.width > 60 && r.height > 10 && r.right > 0 && r.left < window.innerWidth &&
                r.bottom > 0 && r.top < window.innerHeight;
  ui.fab.setAttribute('data-show', visible ? '0' : '1');

  // Japanese readings beside the sidebar entries
  var labels = document.querySelectorAll('.navigation-item__label:not([data-jp-seen])');
  for (var i = 0; i < labels.length; i++) {
    var reading = JP_NAV[(labels[i].textContent || '').trim()];
    labels[i].setAttribute('data-jp-seen', '1');
    if (reading) labels[i].setAttribute('data-jp', reading);
  }
}

var appleWatch = null, applePending = 0;
function watchApple(on) {
  if (on && !appleWatch) {
    appleWatch = new MutationObserver(function () {
      if (applePending) return;
      applePending = setTimeout(function () { applePending = 0; placeControls(); }, 400);
    });
    appleWatch.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  } else if (!on && appleWatch) {
    appleWatch.disconnect();
    appleWatch = null;
  }
}

// ---------------------------------------------------------------- keyboard ---
function moveSel(delta) {
  if (!B.vlist || !B.items) return false;
  var n = B.vlist.count;
  if (!n) return false;
  var i = Math.max(0, Math.min(n - 1, (B.sel < 0 ? (delta > 0 ? -1 : n) : B.sel) + delta));
  selectRow(i);
  return true;
}

// One of the function keys, F1 to F8: what the key of that name on the
// terminal's rail does (the classic layout has no rail; the keys work there
// too, but for F1: folding the library away is the terminal's own). F6, F7
// and F8 also lead back from where they went.
function fnKey(n) {
  if (n === 6) { if (S.panelOpen) closePanel(); else openPanel(); return; }
  if (n === 7) { setMode(S.mode === 'apple' ? 'full' : 'apple'); return; }
  if (n === 8) { setMode(S.mode === 'full' ? 'compact' : 'full'); return; }
  if (S.mode === 'apple' || S.panelOpen) return;
  if (n === 1) { if (S.mode === 'full') cxLib(); }
  else ACT[['lyr', 'viz', 'pl', 'vizbig'][n - 2]]();
}
function onKey(e) {
  var typing = false, t = e.target, tag = (t && t.tagName) || '';
  S.keyAt = performance.now();
  if (ui.cxBoot) cxBootEnd(false);        // (any key skips the terminal's start-up sequence)
  B.place = null;                         // (and lets go of a list held at its old place: takePlace)
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) typing = true;

  if (e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && (e.key === 'm' || e.key === 'M')) {
    e.preventDefault(); e.stopImmediatePropagation();
    setMode(S.mode === 'full' ? 'compact' : 'full');
    return;
  }
  if (e.key === 'Escape') {
    if (QDRAG && QDRAG.on) { e.preventDefault(); e.stopImmediatePropagation(); onQueueUp(null); return; }
    if (menuOpen()) { e.preventDefault(); e.stopImmediatePropagation(); closeMenu(); return; }
    if (S.panelOpen) { e.preventDefault(); e.stopImmediatePropagation(); closePanel(); return; }
    if (ui.vzMenu && !ui.vzMenu.hidden) { e.preventDefault(); e.stopImmediatePropagation(); vzMenu(false); return; }
    if (ui.cxEqp && !ui.cxEqp.hidden) { e.preventDefault(); e.stopImmediatePropagation(); cxEqp(false); return; }
    if (S.vizBig) { e.preventDefault(); e.stopImmediatePropagation(); setVizBig(false); return; }
    if (FIT.peek) { e.preventDefault(); e.stopImmediatePropagation(); fitPeek(''); return; }
    if (SG.open && S.mode !== 'apple') { e.preventDefault(); e.stopImmediatePropagation(); sgClose(); return; }
    if (S.mode === 'full' && t === ui.bFind) {
      if (e.isComposing) return;           // (that one is for the Japanese keyboard)
      e.preventDefault(); e.stopImmediatePropagation();
      closeFind();
      return;
    }
    if (S.mode === 'full' && t === ui.search) {
      e.preventDefault(); e.stopImmediatePropagation();
      ui.search.value = '';
      ui.search.blur();
      onSearchInput();
      return;
    }
  }
  // (on what the filter found: Esc brings the whole list back)
  if (e.key === 'Escape' && !typing && !S.panelOpen && canFind() && typeof B.view.find === 'string') { e.preventDefault(); e.stopImmediatePropagation(); closeFind(); return; }
  if (menuKeys(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  // F1 to F8 are the keys down the terminal's left side, also while something
  // is being typed. They never reach the browser: its own F5 would load the
  // page again, and that stops the music.
  if (/^F[1-8]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) fnKey(+e.key.charAt(1));
    return;
  }
  if (S.mode === 'apple' || S.panelOpen) {
    // (what is typed into the settings panel's own box stays there)
    if (S.panelOpen && typing && ui.panelWrap && ui.panelWrap.contains(t)) e.stopPropagation();
    return;
  }

  // Ctrl/Cmd+F: filter the list on screen (where there is none, and with /: the search)
  if ((!typing || t === ui.search || t === ui.bFind) && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'f' || e.key === 'F') && canFind()) {
    e.preventDefault(); e.stopImmediatePropagation();
    openFind();
    return;
  }
  if (t === ui.bFind && !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'Enter' || e.key === 'ArrowDown')) {
    e.preventDefault(); e.stopImmediatePropagation();
    findDown();
    return;
  }
  // search shortcuts (full face)
  if (S.mode === 'full' && !typing &&
      ((e.key === '/' && !e.ctrlKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'f' || e.key === 'F')))) {
    e.preventDefault(); e.stopImmediatePropagation();
    ui.search.focus();
    ui.search.select();
    return;
  }
  if (typing) {
    // keep Apple's own page shortcuts away from what is typed into our own boxes
    if (t === ui.search || t === ui.bFind || (ui.menu && ui.menu.contains(t)) || (ui.editor && ui.editor.contains(t))) e.stopPropagation();
    return;
  }
  // the editor's framer has keys of its own (arrows move the picture, + and - zoom)
  if (t && t === ui.edFrame) return;
  // a song chosen in the queue: Delete takes it out, the arrows go on from it, with Alt they move it
  if (queueKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  // Alt + Up / Down on a playlist in the library panel: move it up or down
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && t && ui.navPls && t.parentNode === ui.navPls) {
    e.preventDefault(); e.stopImmediatePropagation();
    var plId = t.getAttribute('data-go').slice(9), plAt = navPlItems().indexOf(t);
    movePlaylist(plId, plAt + (e.key === 'ArrowUp' ? -1 : 1));
    navPlItems().forEach(function (x) { if (x.getAttribute('data-go') === 'playlist:' + plId) x.focus(); });
    return;
  }
  if (S.mode === 'full' && e.altKey && e.key === 'ArrowLeft') {
    e.preventDefault(); e.stopImmediatePropagation();
    goBack();
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  var onControl = t && t.closest && t.closest('button, .mp-slider, [data-act][tabindex]');
  // (a key that is no button of the browser's own: the small display under the clock)
  if ((e.key === ' ' || e.key === 'Enter') && onControl && onControl.matches('[data-act]:not(button)')) {
    e.preventDefault(); e.stopImmediatePropagation();
    onControl.click();
    return;
  }
  // the menu of the song chosen in the list (or of the one the focus is on)
  if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
    var chosen = ui.root.querySelector('.mpr[data-sel="1"]:not([style*="none"]) [data-row="menu"]'), qrow = QV.on && panelOn('pl') ? ui.list.querySelector('.mpc-row[data-sel="1"]') : null, qb;
    if (qrow) {
      qb = qrow.getBoundingClientRect();
      e.preventDefault(); e.stopImmediatePropagation();
      onListMenu({ target: qrow, clientX: qb.left + 40, clientY: qb.bottom, preventDefault: function () {} });
      return;
    }
    if (chosen && S.mode === 'full') { e.preventDefault(); e.stopImmediatePropagation(); chosen.click(); }
    return;
  }
  var handled = true;
  switch (e.key) {
    case ' ':          if (onControl) return; togglePlay(); break;
    case 'ArrowLeft':  if (onControl) return; seekBy(-5); break;
    case 'ArrowRight': if (onControl) return; seekBy(5); break;
    case 'ArrowUp':
      if (onControl) return;
      if (S.mode === 'full') { if (!moveSel(-1)) handled = false; }
      else nudgeVolume(0.05);
      break;
    case 'ArrowDown':
      if (onControl) return;
      if (S.mode === 'full') { if (!moveSel(1)) handled = false; }
      else nudgeVolume(-0.05);
      break;
    case 'PageDown': if (S.mode !== 'full' || !moveSel(12)) handled = false; break;
    case 'PageUp':   if (S.mode !== 'full' || !moveSel(-12)) handled = false; break;
    case 'Enter':
      if (onControl || S.mode !== 'full' || !B.play || B.sel < 0) return;
      B.play(B.sel);
      break;
    case 'Backspace': if (S.mode !== 'full') return; goBack(); break;
    case 'z': case 'Z': ACT.prev(); break;
    case 'x': case 'X': ACT.play(); break;
    case 'c': case 'C': togglePlay(); break;
    case 'v': case 'V': ACT.stop(); break;
    case 'b': case 'B': ACT.next(); break;
    case 'm': case 'M': ACT.mute(); break;
    case 'g': case 'G': ACT.viz(); break;
    case 'l': case 'L': ACT.lyr(); break;
    case 'q': case 'Q': ACT.pl(); break;
    case 'f': case 'F': ACT.vizbig(); break;
    case '[': if (panelOn('viz')) vzStep(-1); else handled = false; break;
    case ']': if (panelOn('viz')) vzStep(1); else handled = false; break;
    default: handled = false;
  }
  if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
}

// ------------------------------------------------------------------- boot ----
function whenRoot(cb) {
  if (document.documentElement) { cb(); return; }
  var mo = new MutationObserver(function () {
    if (document.documentElement) { mo.disconnect(); cb(); }
  });
  mo.observe(document, { childList: true });
}
function whenBody(cb) {
  if (document.body) cb();
  else document.addEventListener('DOMContentLoaded', cb, { once: true });
}

window.addEventListener('keydown', onKey, true);
// sound from the app, for the visualizer and the level bars
if (host && typeof host.addEventListener === 'function') host.addEventListener('message', onHostMessage);
// mouse "back" button
window.addEventListener('mouseup', function (e) {
  if (e.button === 3 && S.mode === 'full') { e.preventDefault(); goBack(); }
}, true);
// the song menu closes when anything else is pressed, or the window loses focus
window.addEventListener('pointerdown', function (e) {
  if (menuOpen() && ui.menu && !ui.menu.contains(e.target)) closeMenu();
}, true);
window.addEventListener('blur', function () { closeMenu(); });

whenRoot(function () {
  installCss();
  applyTheme();
});

whenBody(function () {
  installCss();
  applyTheme();
  readCache();
  buildUi();
  placeControls();
  renderNavPlaylists();
  // (a page loaded again to get the music back shows what the one before it showed)
  B.view = (RC.note && RC.note.view) || lastView();
  renderView();
  refreshAll();
  hookMusic();

  notifyHost();
  if (S.mode === 'compact') requestCompactSize(); else send('compact|0');
  send('ontop|' + (S.onTop ? 1 : 0));
  send('hello|2');                     // (the app answers with what it can do: see "Now playing, for the app")
  setInterval(eqKeep, 1000);           // (the equalizer, while it is on: see "Equalizer")
  dlog('skin started, ' + innerWidth + 'x' + innerHeight + ', theme ' + S.theme);

  // Apple's player never came up (no network when the app started, say):
  // load the page again once the network is back, or every so often, at most
  // three times in a row
  window.addEventListener('online', function () {
    if (!S.music) location.reload();
    else if (B.failed === B.token) setTimeout(function () { if (B.failed === B.token) renderView(); }, 1500);      // (the network says so a little early)
  });
  setTimeout(function retry() {
    if (S.music) { try { sessionStorage.removeItem('mp.reloads'); } catch (e) {} return; }
    var n = 0;
    try { n = +sessionStorage.getItem('mp.reloads') || 0; } catch (e) {}
    if (navigator.onLine && n < 3) {
      try { sessionStorage.setItem('mp.reloads', String(n + 1)); } catch (e) {}
      dlog('Apple\'s player did not start: loading the page again');
      location.reload();
    } else setTimeout(retry, 60000);
  }, 45000);
  lyRefresh();
  // draw the (idle) level bars and the visualizer once they have a size
  setTimeout(function () { kickViz(); vzKick(); }, 150);

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    editMini();
    fitRoom();                                              // (at once: the list keeps its room while the window is dragged)
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(relayout, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitRoom(); heroFit(); });
  // back on screen (un-minimised, uncovered): pick the moving parts up again
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { kickViz(); vzKick(); lyKick(); }
  });

  // safety net: keep things in place even if an event is missed
  setInterval(function () {
    installCss();
    applyTheme();
    floatCheck();
    keepAttached();
    rcWatch();
    if (deckShown()) { refreshState(); refreshTime(); vzKick(); lyRefresh(); lyKick(); cxSecond(); }
    if (S.mode === 'full' && fitSig() !== FIT.sig) fitRoom();
  }, 1000);
});

// handy when poking around in DevTools (F12)
window.__mp = {
  state: S, themes: THEMES, db: DB, browser: B, cx: CX, cxSync: cxSync, cxBoot: cxBoot, refreshAll: refreshAll, setTheme: setTheme, setMode: setMode, go: go, float: FLOAT,
  sound: AU, viz: VZ, effects: EFFECTS, lyrics: LY, clock: CK,
  setPanel: setPanel, setEffect: vzSet, setVizBig: setVizBig, vizRetry: vzRetry, setOnTop: setOnTop,
  parseTtml: parseTtml, fetchLyrics: lyFetch, showLyrics: lyShow, songIdsFrom: songIdsFrom,
  user: USER, userThemes: { edit: editOpen, save: editSave, cancel: editCancel, photo: editPhotoPicked, noPhoto: editNoPhoto,
    font: editFontPicked, noFont: editNoFont, file: skinFile, importSkin: importSkin, remove: deleteTheme, fileName: fileNameFor },
  cover: COVER, coverPalette: coverPalette, nowPlaying: NP, hostMessage: onHostMessage,
  recover: RC, playbackError: onPlaybackError, recoverNote: rcNote, recoverWatch: rcWatch, recoverStreak: rcStreak, recoverAsked: rcAsked,
  bindMusic: bindMusic, startQueue: startQueue, queueMore: queueMore, jumpTo: jumpTo, itemIs: itemIs, placeOf: placeOf, starting: starting, recoverTick: rcTick, renderQueue: renderQueue,
  areas: AREAS, areaPhoto: areaPhoto, areaLayers: function () { return ui.ar; }, viewOf: viewOf, areaBox: areaBox, framer: { at: frameAt, zoom: frameZoom },
  tempo: TEMPO, tempoOf: tempoOf, tempoAnalyse: tempoAnalyse, tempoDecode: tempoDecode, tempoMono: tempoMono,
  net: NET, netGet: netGet, songInfo: songInfo, songsByIsrc: songsByIsrc, songs: SONGS,
  suggest: SG, suggestOpen: sgOpen, suggestClose: sgClose, suggestRun: sgRun, suggestMore: sgMore, suggestScore: sgScore,
  suggestRelated: sgRelated, suggestGather: sgGather, suggestQueueAll: sgQueueAll
};
