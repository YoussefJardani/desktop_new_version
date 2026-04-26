// ─── Chaghaf ERP · SSE Manager ───────────────────────────────────
// Maintains a persistent SSE connection to the backend's /api/admin/stream.
// When an event arrives it is forwarded to all BrowserWindows via ipcMain.
'use strict';

const http   = require('http');
const https  = require('https');
const { BrowserWindow } = require('electron');

let _req     = null;
let _retry   = null;
let _running = false;
let _token   = null;
let _baseUrl = null;

function broadcast(channel, data) {
  BrowserWindow.getAllWindows().forEach(w => {
    if (!w.isDestroyed()) w.webContents.send(channel, data);
  });
}

function connect(baseUrl, token) {
  if (_running) disconnect();
  _running = true;
  _baseUrl = baseUrl;
  _token   = token;
  _open();
}

function disconnect() {
  _running = false;
  if (_req)   { try { _req.destroy(); } catch(e){} _req = null; }
  if (_retry) { clearTimeout(_retry);               _retry = null; }
  broadcast('sse:status', { connected: false });
}

function _open() {
  if (!_running) return;
  try {
    const url  = new URL(_baseUrl + '/api/admin/stream');
    const lib  = url.protocol === 'https:' ? https : http;

    _req = lib.request({
      hostname: url.hostname,
      port:     url.port || (url.protocol === 'https:' ? 443 : 80),
      path:     url.pathname,
      method:   'GET',
      headers:  {
        'Accept':        'text/event-stream',
        'Authorization': 'Bearer ' + _token,
        'Cache-Control': 'no-cache',
        'Connection':    'keep-alive'
      },
      timeout:       0,
      rejectUnauthorized: false
    }, (res) => {
      if (res.statusCode !== 200) {
        console.warn('[SSEManager] server returned', res.statusCode);
        _scheduleRetry();
        return;
      }
      broadcast('sse:status', { connected: true });
      console.log('[SSEManager] SSE stream connected');

      let buf = '';
      let eventName = 'message';

      res.on('data', chunk => {
        buf += chunk.toString();
        const lines = buf.split('\n');
        buf = lines.pop();  // keep incomplete last line

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            const raw = line.slice(5).trim();
            if (!raw) continue;
            let payload;
            try { payload = JSON.parse(raw); } catch { payload = raw; }

            // Forward to renderer
            broadcast('sse:event', { event: eventName, data: payload });
            // Also broadcast on a dedicated channel per event type
            broadcast('sse:' + eventName, payload);

            eventName = 'message'; // reset
          }
          // blank line = end of event (already handled above)
        }
      });

      res.on('end',   () => { console.log('[SSEManager] stream ended'); _scheduleRetry(); });
      res.on('error', e  => { console.warn('[SSEManager] stream error:', e.message); _scheduleRetry(); });
    });

    _req.on('error', e => { console.warn('[SSEManager] req error:', e.message); _scheduleRetry(); });
    _req.end();

  } catch (e) {
    console.error('[SSEManager] _open error:', e.message);
    _scheduleRetry();
  }
}

function _scheduleRetry(ms = 5000) {
  broadcast('sse:status', { connected: false });
  if (!_running) return;
  if (_retry) clearTimeout(_retry);
  _retry = setTimeout(_open, ms);
  console.log('[SSEManager] reconnecting in', ms, 'ms');
}

module.exports = { connect, disconnect, isRunning: () => _running };