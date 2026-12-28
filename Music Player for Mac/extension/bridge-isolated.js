// Music Player for Mac - bridge, extension side.
//
// Carries out what the skin asks of the window it is in:
//   compact|1|<w>|<h>   make the window's inside w x h (the compact player,
//                       when it is not floating in a window of its own)
//   compact|0           put the window back the way it was
//   focus|1             bring this tab and its window to the front
//   tap|1               the visualizer wants to hear the music (asked again
//                       and again while it does; see background.js)
//   theme|<dark>|<RRGGBB>|...   title bar colour, where the browser uses it
//   net|<n>|<address>   a GET from Deezer's public catalogue, for the
//                       recommendations (the page may only talk to Apple;
//                       background.js asks, and only api.deezer.com)
//   hello|<n>           the skin has started: told what this side can do
//   eq|<0/1>|<preamp>|<ten bands>   the equalizer (background.js hands it to
//                       offscreen.js, which plays the sound on)
//   popup|...  discord|...  np|...  the "now playing" card and Discord: for
//                       the helper (Music Player for Mac/helper), which
//                       background.js starts while a player is open
// and hands the skin what comes back:
//   pcm|<base64>        a stretch of the sound
//   tapstate|<state>    on | off | click | busy | failed|<why>
//   net|<n>|<status>|<text>   the answer (status 0: none)
//   caps|net,eq[,popup,discord]   what this side can do, beyond the above
//                       (popup and discord once the helper has answered)
//   discord|<state>     what the helper says about Discord
//   log|<text>          one line of the player's log: shown in the page's console
// Everything else (keep on top the Windows way) needs the Windows app and is
// ignored here.
(function () {
  'use strict';
  if (window.top !== window) return;
  // opened again by the Music Player app in the Dock (see background.js): the
  // mark is not part of the page's address
  if (location.hash === '#mp-show') {
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
  }
  var small = null;           // the compact player's size, [w, h] (null: it is not compact)
  var before = null;          // the window as it was before that
  var frame = null;           // the size of what the browser puts around the page
  var fitting = false, fitAgain = false, fitTries = 0;
  var port = null;            // to background.js, for the sound
  var askAt = 0;
  var eqNow = '';             // the newest eq|... from the skin
  var keep = {};              // the newest popup|... and discord|... (a helper started again gets them)
  var CAPS = 'net,eq';

  function noop() {}
  function toExtension(o) {
    try {
      var p = chrome.runtime.sendMessage(o);
      if (p && typeof p.catch === 'function') p.catch(noop);
    } catch (e) {}            // (the extension was reloaded: this page has to be reloaded too)
  }
  // the same, with an answer (null: none came)
  function askExtension(o, then) {
    try {
      chrome.runtime.sendMessage(o, function (r) {
        if (chrome.runtime.lastError) r = null;           // (read, or the browser complains)
        then(r || null);
      });
    } catch (e) { then(null); }
  }
  // Bring the window to the size that is wanted now. One request at a time;
  // what is wanted may change meanwhile, so it looks again when one is done.
  function fitWindow() {
    if (fitting) { fitAgain = true; return; }
    var to = small;
    if (!to && !before) return;
    fitting = true;
    if (to) {
      askExtension({ kind: 'compact', width: to[0], height: to[1], frame: frame, innerWidth: window.innerWidth, innerHeight: window.innerHeight }, function (r) {
        if (r) { before = before || r.was; frame = r.frame; }
        done();
      });
    } else {
      askExtension({ kind: 'restore', was: before }, done);
      before = null;
    }
    function done() {
      fitting = false;
      if (fitAgain) { fitAgain = false; fitWindow(); return; }
      // is it that size now? (leaving full screen takes a while, and the frame is another one then)
      if (to) setTimeout(function () {
        if (small !== to || fitting || fitTries < 1) return;
        if (Math.abs(window.innerWidth - to[0]) < 3 && Math.abs(window.innerHeight - to[1]) < 3) return;
        fitTries--;
        frame = null;
        fitWindow();
      }, fitTries > 1 ? 400 : 1500);
    }
  }
  function toPage(text) { window.postMessage({ __mpFromHost: text }, location.origin); }

  // what the helper says (through background.js)
  try {
    chrome.runtime.onMessage.addListener(function (m) {
      if (m && m.kind === 'fromHelper' && typeof m.t === 'string' && /^(discord|caps|ctl)\|/.test(m.t)) {
        toPage(m.t.lastIndexOf('caps|', 0) === 0 ? 'caps|' + CAPS + (m.t.length > 5 ? ',' + m.t.slice(5) : '') : m.t);
      }
    });
  } catch (e) {}

  function link() {
    if (port) return port;
    try { port = chrome.runtime.connect({ name: 'mp-page' }); } catch (e) { port = null; return null; }
    port.onMessage.addListener(function (m) {
      if (!m) return;
      if (m.kind === 'pcm' && typeof m.b64 === 'string') toPage('pcm|' + m.b64);
      else if (m.kind === 'tapstate' && typeof m.s === 'string') toPage('tapstate|' + m.s);
    });
    port.onDisconnect.addListener(function () { port = null; });
    return port;
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window || !e.data || typeof e.data.__mpToHost !== 'string') return;
    var p = e.data.__mpToHost.split('|');
    if (p[0] === 'compact') {
      if (p[1] === '1' && p.length >= 4) {
        var w = +p[2], h = +p[3];
        if (!(w > 0 && h > 0)) return;
        if (!small) frame = null;               // (measured afresh: another screen, another browser setting)
        small = [w, h];
        fitTries = 2;
        fitWindow();
      } else if (p[1] === '0' && small) {
        small = null;
        fitWindow();
      }
    } else if (p[0] === 'tap') {
      if (p[1] !== '1') { askAt = 0; return; }
      var now = Date.now();
      if (now - askAt < 900) return;          // (the skin asks every 400 ms; once a second is plenty)
      askAt = now;
      var pt = link();
      if (pt) { try { pt.postMessage({ kind: 'tap', on: true, eq: eqNow }); } catch (x) { port = null; } }
    } else if (p[0] === 'log') {
      // what the Windows app writes to player.log (starts, failures, the
      // recovery's steps): here, the page's console (View > Developer >
      // JavaScript Console), so "sometimes it does not play" can be looked into
      try { console.info('Music Player: ' + e.data.__mpToHost.slice(4)); } catch (x) {}
    } else if (p[0] === 'focus') {
      toExtension({ kind: 'focus' });
    } else if (p[0] === 'hello') {
      toPage('caps|' + CAPS);
      // the helper adds what it can do, once it is running (no helper: nothing more)
      try {
        chrome.runtime.sendMessage({ kind: 'helper', t: 'hello' }, function (caps) {
          if (chrome.runtime.lastError) return;
          if (typeof caps === 'string' && /^[a-z,]{1,60}$/.test(caps)) toPage('caps|' + CAPS + ',' + caps);
        });
      } catch (x) {}
    } else if (p[0] === 'eq') {
      eqNow = e.data.__mpToHost.slice(0, 200);
      toExtension({ kind: 'eq', t: eqNow });
    } else if (p[0] === 'ctlr') {
      // the answer to a command from another program (see onControl in skin.js)
      toExtension({ kind: 'helper', t: e.data.__mpToHost.slice(0, 64000) });
    } else if (p[0] === 'popup' || p[0] === 'discord' || p[0] === 'np') {
      var t = e.data.__mpToHost.slice(0, 64000);
      if (p[0] === 'discord' || (p[0] === 'popup' && p[1] !== 'test')) keep[p[0]] = t;
      toExtension({ kind: 'helper', t: t, keep: keep });
    } else if (p[0] === 'net') {
      var id = p[1] || '', url = e.data.__mpToHost.slice(5 + id.length);
      if (!/^\d{1,9}$/.test(id)) return;
      var answer = function (res) {
        res = res && typeof res.text === 'string' ? res : { status: 0, text: '' };
        toPage('net|' + id + '|' + (res.status | 0) + '|' + res.text);
      };
      try {
        chrome.runtime.sendMessage({ kind: 'net', url: url }, function (res) {
          if (chrome.runtime.lastError) res = null;     // (read, or the browser complains)
          answer(res);
        });
      } catch (x) { answer(null); }                     // (the extension was reloaded)
    } else if (p[0] === 'theme' && /^[0-9a-fA-F]{6}$/.test(p[2] || '')) {
      var colour = '#' + p[2];
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      if (!metas.length && document.head) {
        var m = document.createElement('meta');
        m.name = 'theme-color';
        document.head.appendChild(m);
        metas = [m];
      }
      for (var i = 0; i < metas.length; i++) metas[i].content = colour;
    }
  });
})();
