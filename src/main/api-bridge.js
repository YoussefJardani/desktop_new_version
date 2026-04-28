// ─── Chaghaf ERP · API Bridge ────────────────────────────────────
// Handles all HTTP communication with the Spring Boot backend.
// Runs in the Electron main process (Node.js environment).
'use strict';

const https = require('https');
const http  = require('http');

class ApiBridge {
  constructor() {
    this.baseUrl   = null;   // e.g. http://localhost:8080
    this.token     = null;
    this.connected = false;
    this._refreshTimer = null;
  }

  isConnected() { return this.connected && !!this.token; }

  /** Login to the backend and store JWT. */
  async connect(baseUrl, email, password) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    try {
      const data = await this._request('POST', '/api/auth/login', { email, password }, false);

      // ✅ Support both "token" (Spring) and "accessToken" (other backends)
      const jwt = data.token || data.accessToken;
      if (!jwt) throw new Error('No token in response');

      this.token     = jwt;
      this.connected = true;
      console.log('[ApiBridge] Connected as', email);
      return { success: true, user: data };
    } catch (err) {
      this.connected = false;
      console.error('[ApiBridge] connect failed:', err.message);
      return { success: false, message: err.message };
    }
  }

  disconnect() {
    this.token     = null;
    this.connected = false;
    if (this._refreshTimer) { clearTimeout(this._refreshTimer); this._refreshTimer = null; }
  }

  async get(path) {
    return this._request('GET', path);
  }

  async post(path, body) {
    return this._request('POST', path, body);
  }

  async put(path, body) {
    return this._request('PUT', path, body);
  }

  async patch(path, body) {
    return this._request('PATCH', path, body);
  }

  async del(path) {
    return this._request('DELETE', path);
  }

  // ── Core HTTP requester ──────────────────────────────────────────
  _request(method, path, body = null, auth = true) {
    return new Promise((resolve, reject) => {
      if (!this.baseUrl) return reject(new Error('Backend not configured'));
      if (auth && !this.token) return reject(new Error('Not authenticated'));

      const url   = new URL(this.baseUrl + path);
      const lib   = url.protocol === 'https:' ? https : http;
      const bodyStr = body ? JSON.stringify(body) : null;

      const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
      if (auth) headers['Authorization'] = 'Bearer ' + this.token;
      if (bodyStr) headers['Content-Length'] = Buffer.byteLength(bodyStr);

      const opts = {
        hostname: url.hostname,
        port:     url.port || (url.protocol === 'https:' ? 443 : 80),
        path:     url.pathname + url.search,
        method,
        headers,
        timeout:  20000,
        rejectUnauthorized: false   // allow self-signed in dev
      };

      const req = lib.request(opts, (res) => {
        let raw = '';
        res.on('data', c => raw += c);
        res.on('end', () => {
          try {
            const parsed = raw ? JSON.parse(raw) : {};
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              reject(new Error(parsed.error || parsed.message || `HTTP ${res.statusCode}`));
            }
          } catch (e) {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(raw);
            else reject(new Error(`HTTP ${res.statusCode}: ${raw.substring(0, 200)}`));
          }
        });
      });

      req.on('timeout', () => { req.destroy(); reject(new Error('Request timeout')); });
      req.on('error',   err => reject(err));
      if (bodyStr) req.write(bodyStr);
      req.end();
    });
  }
}

// Export singleton
module.exports = new ApiBridge();