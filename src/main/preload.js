// ─── Chaghaf ERP · Preload Script (v4.1) ───────────────────────
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  login: (data) => ipcRenderer.invoke('auth:login', data),

  roles: {
    list: () => ipcRenderer.invoke('roles:list'),
    create: (data) => ipcRenderer.invoke('roles:create', data),
    update: (id, data) => ipcRenderer.invoke('roles:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('roles:delete', id),
    allPermissions: () => ipcRenderer.invoke('roles:allPermissions'),
  },

  users: {
    list: () => ipcRenderer.invoke('users:list'),
    create: (data) => ipcRenderer.invoke('users:create', data),
    update: (id, data) => ipcRenderer.invoke('users:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('users:delete', id),
  },

  membres: {
    list: () => ipcRenderer.invoke('membres:list'),
    listAll: () => ipcRenderer.invoke('membres:listAll'),
    get: (id) => ipcRenderer.invoke('membres:get', id),
    create: (data) => ipcRenderer.invoke('membres:create', data),
    update: (id, data) => ipcRenderer.invoke('membres:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('membres:delete', id),
    search: (q) => ipcRenderer.invoke('membres:search', q),
    savePhoto: (data) => ipcRenderer.invoke('membres:savePhoto', data),
    getPhoto: (filename) => ipcRenderer.invoke('membres:getPhoto', filename),
  },

  abonnements: {
    create: (data) => ipcRenderer.invoke('abonnements:create', data),
    list: () => ipcRenderer.invoke('abonnements:list'),
    listExpanded: () => ipcRenderer.invoke('abonnements:listExpanded'),
    update: (id, data, userId) => ipcRenderer.invoke('abonnements:update', { id, data, userId }),
    delete: (id, userId) => ipcRenderer.invoke('abonnements:delete', { id, userId }),
    getGroup: (id) => ipcRenderer.invoke('abonnements:getGroup', id),
  },

  acces: {
    create: (data) => ipcRenderer.invoke('acces:create', data),
    list: (opts) => ipcRenderer.invoke('acces:list', opts),
    update: (id, data) => ipcRenderer.invoke('acces:update', { id, data }),
    delete: (id, userId) => ipcRenderer.invoke('acces:delete', { id, userId }),
  },

  salles: {
    list: () => ipcRenderer.invoke('salles:list'),
    get: (id) => ipcRenderer.invoke('salles:get', id),
    create: (data) => ipcRenderer.invoke('salles:create', data),
    update: (id, data) => ipcRenderer.invoke('salles:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('salles:delete', id),
    savePhoto: (data) => ipcRenderer.invoke('salles:savePhoto', data),
    getPhoto: (filename) => ipcRenderer.invoke('salles:getPhoto', filename),
  },

  reservations: {
    create: (data) => ipcRenderer.invoke('reservations:create', data),
    list: (opts) => ipcRenderer.invoke('reservations:list', opts),
    update: (id, data) => ipcRenderer.invoke('reservations:update', { id, data }),
    delete: (id, userId) => ipcRenderer.invoke('reservations:delete', { id, userId }),
    byDate: (data) => ipcRenderer.invoke('reservations:byDate', data),
  },

  caisse: {
    list: (opts) => ipcRenderer.invoke('caisse:list', opts),
    add: (data) => ipcRenderer.invoke('caisse:add', data),
    update: (id, data) => ipcRenderer.invoke('caisse:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('caisse:delete', id),
    stats: (opts) => ipcRenderer.invoke('caisse:stats', opts),
  },

  operationTypes: {
    list: () => ipcRenderer.invoke('operationTypes:list'),
    create: (data) => ipcRenderer.invoke('operationTypes:create', data),
    update: (id, data) => ipcRenderer.invoke('operationTypes:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('operationTypes:delete', id),
  },

  stockCategories: {
    list: () => ipcRenderer.invoke('stockCategories:list'),
    create: (data) => ipcRenderer.invoke('stockCategories:create', data),
    delete: (id) => ipcRenderer.invoke('stockCategories:delete', id),
  },

  stocks: {
    list: () => ipcRenderer.invoke('stocks:list'),
    create: (data) => ipcRenderer.invoke('stocks:create', data),
    update: (id, data) => ipcRenderer.invoke('stocks:update', { id, data }),
    delete: (id) => ipcRenderer.invoke('stocks:delete', id),
    movement: (data) => ipcRenderer.invoke('stocks:movement', data),
    movements: (stockId) => ipcRenderer.invoke('stocks:movements', stockId),
    savePhoto: (data) => ipcRenderer.invoke('stocks:savePhoto', data),
    getPhoto: (filename) => ipcRenderer.invoke('stocks:getPhoto', filename),
  },

  dashboard: {
    stats: (opts) => ipcRenderer.invoke('dashboard:stats', opts),
    export: (opts) => ipcRenderer.invoke('dashboard:export', opts),
  },

  ai: {
    insights: () => ipcRenderer.invoke('ai:insights'),
  },

  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (data) => ipcRenderer.invoke('settings:set', data),
  },

  db: {
    getConfig: () => ipcRenderer.invoke('db:getConfig'),
    setConfig: (config) => ipcRenderer.invoke('db:setConfig', config),
  },

  activity: {
    list: (opts) => ipcRenderer.invoke('activity:list', opts),
  },

  app: {
    info: () => ipcRenderer.invoke('app:info'),
    openDataDir: () => ipcRenderer.invoke('app:openDataDir'),
    minimize: () => ipcRenderer.invoke('app:minimize'),
    maximize: () => ipcRenderer.invoke('app:maximize'),
    close: () => ipcRenderer.invoke('app:close'),
    toggleFullscreen: () => ipcRenderer.invoke('app:toggleFullscreen'),
  },

  // ═══ BACKEND API (Spring Boot) ═══════════════════════════════════
  backend: {
    connect: (url, email, password) =>
      ipcRenderer.invoke('backend:connect', { url, email, password }),
    disconnect: () =>
      ipcRenderer.invoke('backend:disconnect'),
    status: () =>
      ipcRenderer.invoke('backend:status'),

    // Live stats & occupation
    liveStats: () =>
      ipcRenderer.invoke('backend:live-stats'),
    occupation: () =>
      ipcRenderer.invoke('backend:occupation'),
    sseStatus: () =>
      ipcRenderer.invoke('backend:sse-status'),

    // Reservations from API
    reservations: (filters) =>
      ipcRenderer.invoke('backend:reservations', filters || {}),

    // Catalog (boissons & snacks)
    catalog: {
      list: (type) =>
        ipcRenderer.invoke('backend:catalog:list', type || null),
      create: (item) =>
        ipcRenderer.invoke('backend:catalog:create', item),
      update: (id, item) =>
        ipcRenderer.invoke('backend:catalog:update', { id, item }),
      delete: (id) =>
        ipcRenderer.invoke('backend:catalog:delete', id),
      toggle: (id) =>
        ipcRenderer.invoke('backend:catalog:toggle', id),
      stock: (id, delta) =>
        ipcRenderer.invoke('backend:catalog:stock', { id, delta }),
    },

    // QR validation
    qr: {
      validate: (token) =>
        ipcRenderer.invoke('backend:qr:validate', token),
    },

    // Messaging
    message: {
      send: (data) =>
        ipcRenderer.invoke('backend:message:send', data),
      broadcast: (data) =>
        ipcRenderer.invoke('backend:message:broadcast', data),
    },

    // Social post
    post: {
      create: (data) =>
        ipcRenderer.invoke('backend:post:create', data),
    },

    // Clients (mobile app users)
    clients: {
      list: () =>
        ipcRenderer.invoke('backend:clients:list'),
      get: (id) =>
        ipcRenderer.invoke('backend:clients:get', id),
      update: (id, data) =>
        ipcRenderer.invoke('backend:clients:update', { id, data }),
      resetPassword: (id, newPassword) =>
        ipcRenderer.invoke('backend:clients:reset-password', { id, newPassword }),
    },

    // Notifications
    notifications: {
      list: (opts) =>
        ipcRenderer.invoke('backend:notifications:user', opts || {}),
    },

    // Access / Check-in (présence dans l'espace)
    access: {
      occupancy: () =>
        ipcRenderer.invoke('backend:access:occupancy'),
      qrToken: () =>
        ipcRenderer.invoke('backend:access:qr-token'),
      checkIn: (qrToken) =>
        ipcRenderer.invoke('backend:access:check-in', qrToken),
      checkOut: () =>
        ipcRenderer.invoke('backend:access:check-out'),
    },

    // Subscription change requests
    subs: {
      changePending: () =>
        ipcRenderer.invoke('backend:subs:change-pending'),
      changeApprove: (id, note) =>
        ipcRenderer.invoke('backend:subs:change-approve', { id, note }),
      changeReject: (id, note) =>
        ipcRenderer.invoke('backend:subs:change-reject', { id, note }),
    },

    // Snack orders (commandes mobiles)
    snackOrders: {
      list: (status) =>
        ipcRenderer.invoke('backend:snack-orders:list', status || null),
      updateStatus: (id, status) =>
        ipcRenderer.invoke('backend:snack-orders:status', { id, status }),
    },

    // SSE real-time event listeners
    // Each registers a one-time-removable IPC listener
    onSseStatus: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:status', handler);
      return () => ipcRenderer.removeListener('sse:status', handler);
    },
    onQrScan: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:qr-scan', handler);
      return () => ipcRenderer.removeListener('sse:qr-scan', handler);
    },
    onNotification: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:new-notification', handler);
      return () => ipcRenderer.removeListener('sse:new-notification', handler);
    },
    onCatalog: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:catalog-updated', handler);
      return () => ipcRenderer.removeListener('sse:catalog-updated', handler);
    },
    onAdminPost: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:admin-post', handler);
      return () => ipcRenderer.removeListener('sse:admin-post', handler);
    },
    onReservation: (cb) => {
      const handler = (_, data) => cb(data);
      ipcRenderer.on('sse:reservation', handler);
      return () => ipcRenderer.removeListener('sse:reservation', handler);
    },
    // Remove ALL sse listeners at once (called on page navigation)
    removeSseListeners: () => {
      ['sse:status','sse:qr-scan','sse:new-notification',
       'sse:catalog-updated','sse:admin-post','sse:reservation',
       'sse:event'].forEach(ch => ipcRenderer.removeAllListeners(ch));
    },
  },
});