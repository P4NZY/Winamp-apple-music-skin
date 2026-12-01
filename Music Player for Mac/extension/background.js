// Music Player for Mac - the extension's own side.
//
// What the page cannot do for itself, the extension does for it:
//   - resize the player's window for the compact player (when it is not
//     floating: see "Floating compact player" in skin.js)
//   - bring the player's tab to the front again (the floating compact player
//     handing back to the full player)
//   - let the visualizer hear the music. The page cannot: the songs are
//     copy-protected and the browser keeps their sound away from the page.
//     But an extension may capture what a tab plays (chrome.tabCapture) -
//     once it has been invoked on that tab (a click on its button in the
//     toolbar), and from then on until the tab loads another page. Capturing
//     takes the sound away from the tab, so offscreen.html plays it on to the
//     speakers, unchanged, and measures it; the measurements go to the page in
//     the same "pcm|..." messages the Windows app sends (see "Sound" in skin.js).
//
// With the page (bridge-isolated.js), over a port named "mp-page":
//   page -> here   {kind:'tap', on:true}     the visualizer wants sound (about once a second)
//   here -> page   {kind:'pcm', b64}         a stretch of sound
//                  {kind:'tapstate', s}      on | off | click | busy | failed|<why>
// and one-off messages from it: {kind:'resize', left, top, width, height}, {kind:'focus'},
// and {kind:'net', url} - a GET from Deezer's public catalogue for the
// recommendations (see "Recommendations" in skin.js), answered {status, text}.
// The page may only talk to Apple; this side may also ask api.deezer.com
// (manifest.json), and nothing else: only GET, no cookies, 4 at once, 10 s.
// With offscreen.html: here -> there by runtime.sendMessage({target:'mp-offscreen', ...}),
// there -> here over a port named "mp-offscreen".
//
// The equalizer: {kind:'eq', t:'eq|<0/1>|<preamp>|<ten bands>'} from the page
// (and the newest one again with every 'tap'), handed to offscreen.html, which
// shapes the sound it plays on.
//
// The helper (Music Player for Mac/helper; install.sh registers it with the
// browser as "com.musicplayer.helper"): the "now playing" card and Discord.
// The page's {kind:'helper', t:'popup|...' / 'discord|...' / 'np|...'} go to
// it, and what it answers ('discord|<state>') goes back to the player pages as
// {kind:'fromHelper', t}. It is started when a player page says hello, runs
// while one is open, and quits when the last one closes - Discord forgets the
// song then.
//
// And for the Music Player app in the Dock (install.sh): when it is clicked
// and the player's window is not on screen, it asks the browser for the player
// page again, marked #mp-show. If a player is open already, that one comes back
// (out of the Dock, if it was minimized) and the new window goes away again.
'use strict';

var MUSIC = 'https://music.apple.com/';
var TITLE_OFF = 'Music Player: click while Apple Music is in front to let the visualizer hear the music';
var TITLE_ON = 'Music Player: the visualizer is hearing the music in this tab';

var pages = {};                 // tab id -> port to the player in that tab
var cap = {
  tab: -1,                      // the tab being listened to (-1: none)
  state: 'off',                 // off | starting | on
  tok: Date.now(),              // counts starts (from the clock: still unique after this worker restarts)
  failTab: -1, failAt: 0,       // the last refusal: not asked again for a moment
  closeTimer: 0
};

function noop() {}
function quiet(p) { if (p && typeof p.catch === 'function') p.catch(noop); }
function isMusic(url) { return typeof url === 'string' && url.lastIndexOf(MUSIC, 0) === 0; }

// ---- one-off messages from the page ----
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !sender || !sender.tab || sender.tab.windowId === undefined) return;
  if (msg.kind === 'helper') {
    if (!isMusic(sender.tab.url || sender.url) || typeof msg.t !== 'string') return;
    return fromPageForHelper(sender.tab.id, msg, sendResponse);
  }
  if (msg.kind === 'eq') {
    if (typeof msg.t === 'string') eqSet(msg.t);
    return;
  }
  if (msg.kind === 'net') {
    if (!isMusic(sender.tab.url || sender.url)) return;
    netAsk(msg.url).then(sendResponse);
    return true;                                  // (the answer comes later)
  }
  if (msg.kind === 'resize') {
    var o = { state: 'normal' };
    ['left', 'top', 'width', 'height'].forEach(function (k) {
      if (typeof msg[k] === 'number' && isFinite(msg[k])) o[k] = Math.round(msg[k]);
    });
    quiet(chrome.windows.update(sender.tab.windowId, o));
  } else if (msg.kind === 'focus') {
    quiet(chrome.tabs.update(sender.tab.id, { active: true }));
    quiet(chrome.windows.update(sender.tab.windowId, { focused: true }));
  }
});

// ---- Deezer, for the recommendations ----
var NET = { host: 'api.deezer.com', most: 4, busy: 0, wait: [] };
function netAsk(url) {
  return new Promise(function (ok) {
    NET.wait.push({ url: url, ok: ok });
    netPump();
  });
}
function netPump() {
  while (NET.busy < NET.most && NET.wait.length) {
    var job = NET.wait.shift();
    NET.busy++;
    netGet(job.url).then(function (job) {
      return function (res) { NET.busy--; job.ok(res); netPump(); };
    }(job));
  }
}
function netGet(url) {
  var none = { status: 0, text: '' }, u;
  try { u = new URL(String(url)); } catch (e) { return Promise.resolve(none); }
  if (u.protocol !== 'https:' || u.hostname !== NET.host || u.port || u.username || u.password) return Promise.resolve(none);
  var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 10000);
  return fetch(u.href, { method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-store', signal: ctl.signal, headers: { Accept: 'application/json' } })
    .then(function (r) {
      return r.text().then(function (t) { return t.length > 512 * 1024 ? none : { status: r.status, text: t }; });
    })
    .catch(function () { return none; })
    .then(function (res) { clearTimeout(timer); return res; });
}

// ---- the ports ----
chrome.runtime.onConnect.addListener(function (port) {
  if (port.name === 'mp-page') {
    var s = port.sender || {}, tab = s.tab;
    if (!tab || typeof tab.id !== 'number' || s.frameId) { port.disconnect(); return; }
    var id = tab.id;
    if (pages[id] && pages[id] !== port) { try { pages[id].disconnect(); } catch (e) {} }
    pages[id] = port;
    port.onMessage.addListener(function (m) { onPage(id, m); });
    port.onDisconnect.addListener(function () {
      if (pages[id] !== port) return;
      delete pages[id];
      if (cap.tab === id) stopCapture();      // the tab closed, or loaded another page
    });
    if (cap.tab === id && cap.state === 'on') tell(id, 'on');
  } else if (port.name === 'mp-offscreen') {
    port.onMessage.addListener(onOffscreen);
  }
});

chrome.tabs.onRemoved.addListener(function (id) { if (cap.tab === id) stopCapture(); helperForget(id); });
chrome.tabs.onUpdated.addListener(function (id, change) {
  if (change && typeof change.url === 'string' && !isMusic(change.url)) helperForget(id);
});

// ---- "show the player", from the Music Player app in the Dock ----
var SHOW = '#mp-show';
chrome.tabs.onCreated.addListener(function (tab) {
  var url = (tab && (tab.pendingUrl || tab.url)) || '';
  if (!isMusic(url) || url.slice(-SHOW.length) !== SHOW) return;
  chrome.tabs.query({ url: MUSIC + '*' }).then(function (tabs) {
    var others = (tabs || []).filter(function (t) { return t.id !== tab.id; });
    var old = others.filter(function (t) { return pages[t.id]; })[0] || others[0];
    if (!old) return;                                   // no player open: the new window is it
    quiet(chrome.tabs.remove(tab.id));
    quiet(chrome.tabs.update(old.id, { active: true }));
    chrome.windows.get(old.windowId).then(function (w) {
      var o = { focused: true };
      if (w && w.state === 'minimized') o.state = 'normal';
      quiet(chrome.windows.update(old.windowId, o));
    }, noop);
  }, noop);
});

function onPage(id, m) {
  if (!m || m.kind !== 'tap' || !m.on) return;
  if (typeof m.eq === 'string' && m.eq) eqSet(m.eq);
  if (cap.tab === id && cap.state !== 'off') { toOffscreen({ kind: 'want' }); return; }
  if (cap.tab !== -1) { tell(id, 'busy'); return; }                       // listening to another tab
  if (cap.failTab === id && Date.now() - cap.failAt < 5000) return;       // refused a moment ago
  startCapture(id);
}

// ---- the toolbar button: "let the visualizer hear the music in this tab" ----
chrome.action.onClicked.addListener(function (tab) {
  if (!tab || typeof tab.id !== 'number') return;
  if (pages[tab.id] || isMusic(tab.url)) {
    cap.failTab = -1;
    if (cap.tab === tab.id && cap.state !== 'off') { if (cap.state === 'on') tell(tab.id, 'on'); return; }
    startCapture(tab.id);
    return;
  }
  // somewhere else: go to the player (or open Apple Music); the click that
  // lets it listen has to come while that tab is in front
  chrome.tabs.query({ url: MUSIC + '*' }).then(function (tabs) {
    var t = tabs && tabs[0];
    if (t) {
      quiet(chrome.tabs.update(t.id, { active: true }));
      quiet(chrome.windows.update(t.windowId, { focused: true }));
    } else quiet(chrome.tabs.create({ url: MUSIC }));
  }, noop);
});

// ---- listening ----
function startCapture(id) {
  var tok = ++cap.tok;
  cap.tab = id;
  cap.state = 'starting';
  clearTimeout(cap.closeTimer);
  // whatever offscreen.html may still be listening to goes first (a tab can
  // only be captured once at a time)
  return toOffscreen({ kind: 'stop' }).then(function () {
    if (tok !== cap.tok) return null;
    return chrome.tabCapture.getMediaStreamId({ targetTabId: id });
  }).then(function (streamId) {
    if (tok !== cap.tok || !streamId) return null;
    return makeOffscreen().then(function () {
      if (tok !== cap.tok) return null;
      return toOffscreen({ kind: 'start', streamId: streamId, tab: id, run: tok, eq: EQ.t });
    });
  }).catch(function (e) {
    if (tok !== cap.tok) return;
    var why = String((e && e.message) || e || 'unknown error');
    cap.tab = -1;
    cap.state = 'off';
    cap.failTab = id;
    cap.failAt = Date.now();
    // "Extension has not been invoked for the current page (see activeTab permission). ..."
    tell(id, /invoked|activeTab/i.test(why) ? 'click' : 'failed|' + why.slice(0, 90));
    badge(id, false);
    closeOffscreenSoon();
  });
}

function stopCapture() {
  var tab = cap.tab;
  cap.tok++;                    // whatever is under way is out of date now
  cap.tab = -1;
  cap.state = 'off';
  badge(tab, false);
  return toOffscreen({ kind: 'stop' }).then(closeOffscreenSoon);
}

function onOffscreen(m) {
  if (!m) return;
  if (m.kind === 'pcm') {
    var p = m.run === cap.tok && pages[m.tab];
    if (p) { try { p.postMessage({ kind: 'pcm', b64: m.b64 }); } catch (e) {} }
  } else if (m.kind === 'hello') {
    // this worker was restarted while offscreen.html went on listening
    if (cap.tab === -1 && typeof m.tab === 'number' && m.tab >= 0) {
      cap.tab = m.tab; cap.state = 'on'; cap.tok = m.run;
      badge(m.tab, true);
    }
  } else if (m.kind === 'state') {
    if (m.run !== cap.tok) return;
    if (m.s === 'on') {
      cap.state = 'on';
      tell(m.tab, 'on');
      badge(m.tab, true);
    } else {
      var tab = cap.tab;
      cap.tab = -1;
      cap.state = 'off';
      if (m.s === 'failed') { cap.failTab = tab; cap.failAt = Date.now(); }
      tell(tab, m.s === 'failed' ? 'failed|' + String(m.why || '').slice(0, 90) : 'off');
      badge(tab, false);
      closeOffscreenSoon();
    }
  }
  // (m.kind 'ping': offscreen.html keeping this worker awake while it listens)
}

function tell(id, s) {
  var p = pages[id];
  if (p) { try { p.postMessage({ kind: 'tapstate', s: s }); } catch (e) {} }
}

function badge(id, on) {
  if (typeof id !== 'number' || id < 0) return;
  try {
    quiet(chrome.action.setBadgeText({ tabId: id, text: on ? 'ON' : '' }));
    if (on) quiet(chrome.action.setBadgeBackgroundColor({ tabId: id, color: '#1f9d55' }));
    quiet(chrome.action.setTitle({ tabId: id, title: on ? TITLE_ON : TITLE_OFF }));
  } catch (e) {}
}

// ---- offscreen.html ----
function toOffscreen(m) {
  m.target = 'mp-offscreen';
  var p;
  try { p = chrome.runtime.sendMessage(m); } catch (e) { return Promise.resolve(); }
  return Promise.resolve(p).catch(noop);         // (no offscreen page open: nothing to tell)
}

var making = null;
function hasOffscreen() {
  if (chrome.runtime.getContexts) {
    return chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] }).then(function (c) { return c.length > 0; });
  }
  return chrome.offscreen.hasDocument ? chrome.offscreen.hasDocument() : Promise.resolve(false);
}
function makeOffscreen() {
  clearTimeout(cap.closeTimer);
  if (!making) {
    making = hasOffscreen().then(function (yes) {
      if (yes) return;
      return chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['USER_MEDIA'],
        justification: 'Plays the captured music on to the speakers and measures it for the visualizer.'
      });
    }).then(function () { making = null; }, function (e) { making = null; throw e; });
  }
  return making;
}
// once nothing is being listened to, the offscreen page closes after a while
function closeOffscreenSoon() {
  clearTimeout(cap.closeTimer);
  cap.closeTimer = setTimeout(function () {
    if (cap.state !== 'off') return;
    hasOffscreen().then(function (yes) { if (yes && cap.state === 'off') return chrome.offscreen.closeDocument(); }).catch(noop);
  }, 20000);
}

// ---- the equalizer ----
var EQ = { t: '' };
function eqSet(t) {
  t = String(t).slice(0, 200);
  if (!/^eq\|[01]\|-?\d{1,2}\|(-?\d{1,2},){9}-?\d{1,2}$/.test(t) || t === EQ.t) return;
  EQ.t = t;
  if (cap.state !== 'off') toOffscreen({ kind: 'eq', eq: t });
}

// ---- the helper: the "now playing" card and Discord ----
var HELPER = {
  name: 'com.musicplayer.helper',
  port: null,
  caps: null,                   // what it can do, once it has said (null: not yet)
  waiting: [],                  // pages waiting to hear that
  tabs: {},                     // the player pages using it
  keep: {},                     // the pages' newest settings, for a helper started again
  missing: false                // it did not start (not installed): not tried again
};

function fromPageForHelper(tab, msg, reply) {
  HELPER.tabs[tab] = true;
  if (msg.keep && typeof msg.keep === 'object') {
    ['popup', 'discord'].forEach(function (k) {
      if (typeof msg.keep[k] === 'string' && msg.keep[k].lastIndexOf(k + '|', 0) === 0) HELPER.keep[k] = msg.keep[k].slice(0, 200);
    });
  }
  if (msg.t === 'hello') {
    if (!helperLink()) { reply(''); return; }
    if (HELPER.caps !== null) { reply(HELPER.caps); return; }
    HELPER.waiting.push(reply);
    return true;                                  // (the answer comes later)
  }
  var p = helperLink();
  if (p) { try { p.postMessage({ t: msg.t }); } catch (e) {} }
}

function helperLink() {
  if (HELPER.port) return HELPER.port;
  if (HELPER.missing) return null;
  var port;
  try { port = chrome.runtime.connectNative(HELPER.name); }
  catch (e) { HELPER.missing = true; helperAnswer(''); return null; }
  HELPER.port = port;
  HELPER.caps = null;
  port.onMessage.addListener(function (m) {
    if (HELPER.port !== port || !m || typeof m.t !== 'string') return;
    if (m.t.lastIndexOf('caps|', 0) === 0) {
      HELPER.caps = m.t.slice(5, 60).replace(/[^a-z,]+/g, '');
      helperAnswer(HELPER.caps);
    } else if (m.t.lastIndexOf('discord|', 0) === 0) helperToPages(m.t.slice(0, 40));
    // a command from another program on this Mac (Focus): to the player page
    else if (m.t.lastIndexOf('ctl|', 0) === 0) helperToPages(m.t.slice(0, 400));
  });
  port.onDisconnect.addListener(function () {
    var why = chrome.runtime.lastError && chrome.runtime.lastError.message;
    if (HELPER.port !== port) return;
    var was = HELPER.caps !== null;
    HELPER.port = null;
    HELPER.caps = null;
    if (!was) {
      // it never answered: not installed (an older install.sh), or it would not start
      HELPER.missing = true;
      console.warn('Music Player: the helper did not start' + (why ? ': ' + why : ''));
    }
    helperAnswer('');
    if (was) helperToPages('caps|');              // it went away: the pages stop offering the card and Discord
  });
  try {
    port.postMessage({ t: 'hello' });
    // the settings the pages gave the last one
    Object.keys(HELPER.keep).forEach(function (k) { port.postMessage({ t: HELPER.keep[k] }); });
  } catch (e) {}
  return port;
}

function helperAnswer(caps) {
  var w = HELPER.waiting;
  HELPER.waiting = [];
  w.forEach(function (f) { try { f(caps); } catch (e) {} });
}

function helperToPages(t) {
  Object.keys(HELPER.tabs).forEach(function (id) {
    quiet(chrome.tabs.sendMessage(+id, { kind: 'fromHelper', t: t }));
  });
}

// a player page closed (or went somewhere else): with none left, the helper quits
function helperForget(id) {
  if (!HELPER.tabs[id]) return;
  delete HELPER.tabs[id];
  if (Object.keys(HELPER.tabs).length) return;
  var p = HELPER.port;
  HELPER.port = null;
  HELPER.caps = null;
  if (p) { try { p.disconnect(); } catch (e) {} }
}
