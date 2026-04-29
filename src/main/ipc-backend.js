// ─── Chaghaf ERP · IPC Backend Handlers (v4.1) ──────────────────
// Add:  require('./ipc-backend')  in main.js (after existing code)
'use strict';

const { ipcMain } = require('electron');
const api = require('./api-bridge');
const sse = require('./sse-manager');

// ── Connection ───────────────────────────────────────────────────

ipcMain.handle('backend:connect', async (_, { url, email, password }) => {
  const result = await api.connect(url, email, password);
  if (result.success) {
    sse.connect(url, api.token);
  }
  return result;
});

ipcMain.handle('backend:disconnect', () => {
  api.disconnect();
  sse.disconnect();
  return { success: true };
});

ipcMain.handle('backend:status', () => ({
  connected: api.isConnected(),
  sseRunning: sse.isRunning(),
  baseUrl: api.baseUrl
}));

// ── Live Stats & Occupation ───────────────────────────────────────

ipcMain.handle('backend:live-stats', async () => {
  try { return await api.get('/api/admin/live-stats'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:occupation', async () => {
  try { return await api.get('/api/admin/occupation'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:sse-status', async () => {
  try { return await api.get('/api/admin/sse-status'); }
  catch(e) { return { error: e.message }; }
});

// ── Reservations ─────────────────────────────────────────────────

ipcMain.handle('backend:reservations', async (_, filters = {}) => {
  const params = new URLSearchParams();
  if (filters.date)    params.set('date',    filters.date);
  if (filters.status)  params.set('status',  filters.status);
  if (filters.salleId) params.set('salleId', filters.salleId);
  const q = params.toString() ? '?' + params.toString() : '';
  try { return await api.get('/api/admin/reservations' + q); }
  catch(e) { return { error: e.message }; }
});

// ── Catalog (Boissons & Snacks) ───────────────────────────────────

ipcMain.handle('backend:catalog:list', async (_, type) => {
  const path = type ? `/api/catalog/type/${type}` : '/api/catalog/all';
  try { return await api.get(path); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:catalog:create', async (_, item) => {
  try { return await api.post('/api/catalog', item); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:catalog:update', async (_, { id, item }) => {
  try { return await api.put('/api/catalog/' + id, item); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:catalog:delete', async (_, id) => {
  try { await api.del('/api/catalog/' + id); return { success: true }; }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:catalog:toggle', async (_, id) => {
  try { return await api.patch('/api/catalog/' + id + '/toggle'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:catalog:stock', async (_, { id, delta }) => {
  try { return await api.patch('/api/catalog/' + id + '/stock', { delta }); }
  catch(e) { return { error: e.message }; }
});

// ── QR Scan ──────────────────────────────────────────────────────

ipcMain.handle('backend:qr:validate', async (_, token) => {
  try { return await api.post('/api/admin/qr/validate', { token }); }
  catch(e) { return { error: e.message }; }
});

// ── Messaging ────────────────────────────────────────────────────

ipcMain.handle('backend:message:send', async (_, { targetUserId, title, body, type }) => {
  try { return await api.post('/api/admin/message/send', { targetUserId, title, body, type }); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:message:broadcast', async (_, { title, body, type }) => {
  try { return await api.post('/api/admin/broadcast', { title, body, type }); }
  catch(e) { return { error: e.message }; }
});

// ── Admin Social Post ─────────────────────────────────────────────

ipcMain.handle('backend:post:create', async (_, { content, notifyAll }) => {
  // Backend field is "notifyEveryone" per CreateAdminPostRequest DTO
  try { return await api.post('/api/admin/social/post', { content, notifyEveryone: notifyAll }); }
  catch(e) { return { error: e.message }; }
});

// ── Client Management ─────────────────────────────────────────────

ipcMain.handle('backend:clients:list', async () => {
  try { return await api.get('/api/admin/clients'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:clients:get', async (_, id) => {
  try { return await api.get('/api/admin/clients/' + id); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:clients:update', async (_, { id, data }) => {
  try { return await api.put('/api/admin/clients/' + id, data); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:clients:reset-password', async (_, { id, newPassword }) => {
  try { return await api.post('/api/admin/clients/' + id + '/reset-password', { newPassword }); }
  catch(e) { return { error: e.message }; }
});

// ── Notifications (via backend) ───────────────────────────────────

ipcMain.handle('backend:notifications:user', async (_, { userId, page = 0, size = 20 } = {}) => {
  try { return await api.get(`/api/notifications?page=${page}&size=${size}`); }
  catch(e) { return { error: e.message }; }
});

// ── Access / Check-in (Présence physique) ─────────────────────────

ipcMain.handle('backend:access:occupancy', async () => {
  try { return await api.get('/api/access/occupancy'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:access:qr-token', async () => {
  try { return await api.get('/api/access/qr-token'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:access:check-in', async (_, qrToken) => {
  try { return await api.post('/api/access/check-in', { qrToken }); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:access:check-out', async () => {
  try { return await api.post('/api/access/check-out'); }
  catch(e) { return { error: e.message }; }
});

// ── Subscription change requests (validation admin) ───────────────

ipcMain.handle('backend:subs:change-pending', async () => {
  try { return await api.get('/api/subscriptions/change-requests/pending'); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:subs:change-approve', async (_, { id, note }) => {
  try { return await api.post(`/api/subscriptions/change-requests/${id}/approve`, { note: note || null }); }
  catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:subs:change-reject', async (_, { id, note }) => {
  try { return await api.post(`/api/subscriptions/change-requests/${id}/reject`, { note: note || null }); }
  catch(e) { return { error: e.message }; }
});

// ── Snack orders (commandes mobiles → suivi ERP) ──────────────────

ipcMain.handle('backend:snack-orders:list', async (_, status) => {
  try {
    const q = status ? '?status=' + encodeURIComponent(status) : '';
    return await api.get('/api/admin/snack-orders' + q);
  } catch(e) { return { error: e.message }; }
});

ipcMain.handle('backend:snack-orders:status', async (_, { id, status }) => {
  try { return await api.patch('/api/admin/snack-orders/' + id + '/status', { status }); }
  catch(e) { return { error: e.message }; }
});

console.log('[IPC Backend] handlers registered');