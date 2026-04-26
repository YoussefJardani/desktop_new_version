// ─── Chaghaf ERP · Main Process (v4.0) ─────────────────────────
const { app, BrowserWindow, ipcMain, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// ── Data directory setup
const userDataPath = app.getPath('userData');
const dataDir = path.join(userDataPath, 'chaghaf-data');
const photosDir = path.join(dataDir, 'photos');
const roomPhotosDir = path.join(dataDir, 'room-photos');
const productPhotosDir = path.join(dataDir, 'product-photos');
const exportsDir = path.join(dataDir, 'exports');
[dataDir, photosDir, roomPhotosDir, productPhotosDir, exportsDir].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// ── Shared DB support
let dbPath = path.join(dataDir, 'chaghaf.db');
const configPath = path.join(dataDir, 'db-config.json');
try {
  if (fs.existsSync(configPath)) {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (cfg.sharedDbPath && fs.existsSync(path.dirname(cfg.sharedDbPath))) {
      dbPath = cfg.sharedDbPath;
    }
  }
} catch (e) { }

const Database = require('better-sqlite3');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ═══ DATABASE SCHEMA ═══
db.exec(`
  CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    is_system INTEGER NOT NULL DEFAULT 0,
    permissions TEXT NOT NULL DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    prenom TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    telephone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'caissier',
    role_id INTEGER REFERENCES roles(id),
    avatar TEXT DEFAULT '?',
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS membres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    prenom TEXT NOT NULL,
    email TEXT UNIQUE,
    telephone TEXT,
    cin TEXT,
    adresse TEXT,
    ville TEXT,
    avatar TEXT DEFAULT '?',
    photo_path TEXT DEFAULT NULL,
    pack_type TEXT DEFAULT NULL,
    pack_duration TEXT DEFAULT NULL,
    pack_status TEXT DEFAULT 'inactif',
    pack_start TEXT DEFAULT NULL,
    pack_end TEXT DEFAULT NULL,
    pack_persons INTEGER DEFAULT 1,
    linked_abonnement_id INTEGER DEFAULT NULL,
    notes TEXT,
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS abonnements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    membre_id INTEGER NOT NULL REFERENCES membres(id),
    pack_type TEXT NOT NULL,
    duration TEXT NOT NULL,
    price REAL NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    persons_count INTEGER NOT NULL DEFAULT 1,
    group_members TEXT DEFAULT NULL,
    status TEXT NOT NULL DEFAULT 'actif',
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS acces_journee (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    membre_id INTEGER REFERENCES membres(id),
    nom_visiteur TEXT,
    prenom_visiteur TEXT,
    telephone_visiteur TEXT,
    access_type TEXT NOT NULL,
    price REAL NOT NULL,
    access_date TEXT NOT NULL,
    time_slot TEXT DEFAULT 'journee',
    status TEXT DEFAULT 'actif',
    qr_token TEXT,
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS salles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    emoji TEXT DEFAULT '🏢',
    capacity TEXT DEFAULT '',
    capacity_number INTEGER DEFAULT 10,
    half_day_price REAL NOT NULL DEFAULT 20,
    full_day_price REAL NOT NULL DEFAULT 30,
    hourly_price REAL NOT NULL DEFAULT 0,
    amenities TEXT DEFAULT '[]',
    photos TEXT DEFAULT '[]',
    description TEXT,
    color TEXT DEFAULT '#6366f1',
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    membre_id INTEGER REFERENCES membres(id),
    nom_externe TEXT,
    telephone_externe TEXT,
    salle_id TEXT NOT NULL,
    salle_name TEXT NOT NULL,
    date_reservation TEXT NOT NULL,
    time_start TEXT,
    time_end TEXT,
    duration TEXT NOT NULL,
    price REAL NOT NULL,
    status TEXT DEFAULT 'confirmée',
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS operation_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'autre',
    is_system INTEGER NOT NULL DEFAULT 0,
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS caisses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    description TEXT,
    montant REAL NOT NULL,
    mode_paiement TEXT DEFAULT 'espèces',
    operation_type_id INTEGER REFERENCES operation_types(id),
    reference_id INTEGER,
    reference_type TEXT,
    caissier_id INTEGER REFERENCES users(id),
    annule INTEGER DEFAULT 0,
    annule_reason TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stock_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    color TEXT DEFAULT '#6366f1',
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    category_id INTEGER REFERENCES stock_categories(id),
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT DEFAULT 'unité',
    min_quantity REAL NOT NULL DEFAULT 0,
    buy_price REAL NOT NULL DEFAULT 0,
    sell_price REAL NOT NULL DEFAULT 0,
    description TEXT,
    actif INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL REFERENCES stocks(id),
    type TEXT NOT NULL,
    quantity REAL NOT NULL,
    old_quantity REAL NOT NULL DEFAULT 0,
    new_quantity REAL NOT NULL DEFAULT 0,
    unit_price REAL NOT NULL DEFAULT 0,
    total_price REAL NOT NULL DEFAULT 0,
    note TEXT,
    caisse_id INTEGER REFERENCES caisses(id),
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id INTEGER,
    details TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ── Migration helper
function addCol(t, c, type) {
  try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${type}`); } catch (e) { }
}
addCol('membres', 'photo_path', 'TEXT DEFAULT NULL');
addCol('membres', 'cin', 'TEXT');
addCol('membres', 'adresse', 'TEXT');
addCol('membres', 'ville', 'TEXT');
addCol('membres', 'linked_abonnement_id', 'INTEGER DEFAULT NULL');
addCol('abonnements', 'group_members', 'TEXT DEFAULT NULL');
addCol('abonnements', 'notes', 'TEXT');
addCol('abonnements', 'updated_at', "TEXT DEFAULT (datetime('now'))");
addCol('caisses', 'operation_type_id', 'INTEGER');
addCol('caisses', 'updated_at', "TEXT DEFAULT (datetime('now'))");
addCol('caisses', 'annule', 'INTEGER DEFAULT 0');
addCol('caisses', 'annule_reason', 'TEXT');
addCol('reservations', 'updated_at', "TEXT DEFAULT (datetime('now'))");
addCol('reservations', 'nom_externe', 'TEXT');
addCol('reservations', 'telephone_externe', 'TEXT');
addCol('reservations', 'time_start', 'TEXT');
addCol('reservations', 'time_end', 'TEXT');
addCol('users', 'role_id', 'INTEGER');
addCol('stocks', 'category_id', 'INTEGER');
addCol('stocks', 'photo_path', 'TEXT DEFAULT NULL');
addCol('salles', 'capacity_number', 'INTEGER DEFAULT 10');
addCol('salles', 'hourly_price', 'REAL DEFAULT 0');
addCol('salles', 'amenities', "TEXT DEFAULT '[]'");
addCol('salles', 'color', "TEXT DEFAULT '#6366f1'");
addCol('acces_journee', 'prenom_visiteur', 'TEXT');
addCol('acces_journee', 'telephone_visiteur', 'TEXT');
addCol('acces_journee', 'time_slot', "TEXT DEFAULT 'journee'");
addCol('acces_journee', 'notes', 'TEXT');
addCol('activity_log', 'entity_type', 'TEXT');
addCol('activity_log', 'entity_id', 'INTEGER');

// ═══ PERMISSIONS SYSTEM ═══
const ALL_PERMISSIONS = {
  dashboard: { view: 1, export: 1 },
  membres: { view: 1, create: 1, edit: 1, delete: 1 },
  abonnements: { view: 1, create: 1, edit: 1, delete: 1 },
  acces: { view: 1, create: 1, edit: 1, delete: 1 },
  reservations: { view: 1, create: 1, edit: 1, delete: 1 },
  salles: { view: 1, create: 1, edit: 1, delete: 1 },
  caisse: { view: 1, create: 1, edit: 1, delete: 1 },
  stocks: { view: 1, create: 1, edit: 1, delete: 1 },
  users: { view: 1, create: 1, edit: 1, delete: 1 },
  roles: { view: 1, manage: 1 },
  settings: { view: 1, edit: 1 },
  operation_types: { manage: 1 }
};

const CAISSIER_PERMS = {
  dashboard: { view: 1 },
  membres: { view: 1, create: 1, edit: 1 },
  abonnements: { view: 1, create: 1 },
  acces: { view: 1, create: 1 },
  reservations: { view: 1, create: 1 },
  salles: { view: 1 },
  caisse: { view: 1, create: 1 },
  stocks: { view: 1, create: 1 }
};

// ── Seed roles
if (!db.prepare("SELECT id FROM roles WHERE name='admin'").get()) {
  db.prepare("INSERT INTO roles (name,label,is_system,permissions) VALUES(?,?,1,?)").run('admin', 'Administrateur', JSON.stringify(ALL_PERMISSIONS));
  db.prepare("INSERT INTO roles (name,label,is_system,permissions) VALUES(?,?,1,?)").run('caissier', 'Caissier', JSON.stringify(CAISSIER_PERMS));
  db.prepare("INSERT INTO roles (name,label,is_system,permissions) VALUES(?,?,0,?)").run('manager', 'Manager', JSON.stringify({
    ...CAISSIER_PERMS,
    abonnements: { view: 1, create: 1, edit: 1, delete: 1 },
    reservations: { view: 1, create: 1, edit: 1, delete: 1 },
    caisse: { view: 1, create: 1, edit: 1 },
    stocks: { view: 1, create: 1, edit: 1 }
  }));
}

const bcrypt = require('bcryptjs');
if (!db.prepare("SELECT id FROM users WHERE role='admin'").get()) {
  const ar = db.prepare("SELECT id FROM roles WHERE name='admin'").get();
  const cr = db.prepare("SELECT id FROM roles WHERE name='caissier'").get();
  db.prepare("INSERT INTO users (nom,prenom,email,password_hash,role,role_id,avatar) VALUES(?,?,?,?,?,?,?)").run('Admin', 'Chaghaf', 'admin@chaghaf.ma', bcrypt.hashSync('chaghaf2025', 10), 'admin', ar?.id, 'A');
  db.prepare("INSERT INTO users (nom,prenom,email,password_hash,role,role_id,avatar) VALUES(?,?,?,?,?,?,?)").run('Caissier', 'Demo', 'caissier@chaghaf.ma', bcrypt.hashSync('caisse123', 10), 'caissier', cr?.id, 'C');
}

if (db.prepare('SELECT COUNT(*) as n FROM salles').get().n === 0) {
  db.prepare("INSERT INTO salles (code,name,emoji,capacity,capacity_number,half_day_price,full_day_price,hourly_price,color,amenities) VALUES(?,?,?,?,?,?,?,?,?,?)").run('s1', 'Salle de Réunion', '🏛️', '1–8 personnes', 8, 20, 30, 10, '#6366f1', '["WiFi","Projecteur","Tableau blanc"]');
  db.prepare("INSERT INTO salles (code,name,emoji,capacity,capacity_number,half_day_price,full_day_price,hourly_price,color,amenities) VALUES(?,?,?,?,?,?,?,?,?,?)").run('s2', 'Salle Photo', '📸', '1–3 personnes', 3, 20, 30, 10, '#EC4899', '["Éclairage studio","Fond blanc"]');
  db.prepare("INSERT INTO salles (code,name,emoji,capacity,capacity_number,half_day_price,full_day_price,hourly_price,color,amenities) VALUES(?,?,?,?,?,?,?,?,?,?)").run('s3', 'Studio Podcast', '🎙️', '1–4 personnes', 4, 20, 30, 10, '#F59E0B', '["Micro","Mixeur","Insonorisation"]');
}

if (db.prepare('SELECT COUNT(*) as n FROM operation_types').get().n === 0) {
  [
    ['abonnement', 'Abonnement', 'recette', 1],
    ['reservation', 'Réservation', 'recette', 1],
    ['acces_journee', 'Accès Journée', 'recette', 1],
    ['produit', 'Vente Produit', 'recette', 1],
    ['stock_achat', 'Achat Stock', 'depense', 1],
    ['charge_eau', 'Eau', 'depense', 1],
    ['charge_electricite', 'Électricité', 'depense', 1],
    ['charge_wifi', 'Internet / WiFi', 'depense', 1],
    ['charge_loyer', 'Loyer', 'depense', 1],
    ['charge_autre', 'Autre Charge', 'depense', 1],
    ['autre_recette', 'Autre Recette', 'recette', 1],
    ['autre_depense', 'Autre Dépense', 'depense', 1],
    ['remboursement', 'Remboursement', 'depense', 1]
  ].forEach(o => db.prepare("INSERT OR IGNORE INTO operation_types (name,label,category,is_system) VALUES(?,?,?,?)").run(...o));
}

if (db.prepare('SELECT COUNT(*) as n FROM stock_categories').get().n === 0) {
  [['boissons', 'Boissons', '#3B82F6'], ['snacks', 'Snacks', '#F59E0B'], ['fournitures', 'Fournitures', '#8B5CF6'], ['nettoyage', 'Nettoyage', '#10B981'], ['general', 'Général', '#6B7280']].forEach(c => db.prepare("INSERT OR IGNORE INTO stock_categories (name,label,color) VALUES(?,?,?)").run(...c));
}

[['app_name', 'Chaghaf Community'], ['app_ville', 'Agadir, Maroc'], ['tva', '20'], ['currency', 'MAD'], ['theme', 'dark'], ['acces_half_day_price', '20'], ['acces_full_day_price', '30']].forEach(([k, v]) => db.prepare('INSERT OR IGNORE INTO settings (key,value) VALUES(?,?)').run(k, v));

// ═══ WINDOW ═══
let mainWindow;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1200, minHeight: 700,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') },
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#09090B', show: false,
    icon: path.join(__dirname, '../../build/icon.png'), frame: true
  });
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  mainWindow.once('ready-to-show', () => { mainWindow.show(); mainWindow.maximize(); });
  Menu.setApplicationMenu(null);
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11') { mainWindow.setFullScreen(!mainWindow.isFullScreen()); event.preventDefault(); }
    if (input.key === 'F12') { mainWindow.webContents.toggleDevTools(); event.preventDefault(); }
  });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// ═══ HELPER: Log activity ═══
function logActivity(userId, action, entityType, entityId, details) {
  try {
    db.prepare('INSERT INTO activity_log (user_id,action,entity_type,entity_id,details) VALUES(?,?,?,?,?)').run(userId, action, entityType || null, entityId || null, details || null);
  } catch (e) { }
}

// ═══ PACK CONFIG ═══
const PACK_PRICES = { ONE_PERSON: { MONTHLY: 249, ANNUAL: 2490 }, TWO_PERSONS: { MONTHLY: 399, ANNUAL: 3990 }, THREE_PERSONS: { MONTHLY: 549, ANNUAL: 5490 } };
const PACK_PERSONS = { ONE_PERSON: 1, TWO_PERSONS: 2, THREE_PERSONS: 3 };

// ═══════════════════════════════════════════════════════════════
// IPC HANDLERS
// ═══════════════════════════════════════════════════════════════

// ── AUTH
ipcMain.handle('auth:login', async (_, { email, password }) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE email=? AND actif=1').get(email);
    if (!user) return { success: false, message: 'Email ou mot de passe incorrect' };
    if (!bcrypt.compareSync(password, user.password_hash)) return { success: false, message: 'Email ou mot de passe incorrect' };
    logActivity(user.id, 'LOGIN', 'user', user.id, `Connexion ${process.platform}`);
    let permissions = ALL_PERMISSIONS;
    if (user.role_id) {
      const role = db.prepare('SELECT permissions FROM roles WHERE id=?').get(user.role_id);
      if (role) permissions = JSON.parse(role.permissions);
    } else if (user.role === 'caissier') permissions = CAISSIER_PERMS;
    const { password_hash, ...safe } = user;
    return { success: true, user: { ...safe, permissions } };
  } catch (e) { return { success: false, message: e.message }; }
});

// ── ROLES
ipcMain.handle('roles:list', async () => db.prepare('SELECT * FROM roles ORDER BY is_system DESC,name ASC').all().map(r => ({ ...r, permissions: JSON.parse(r.permissions) })));
ipcMain.handle('roles:create', async (_, { name, label, permissions }) => {
  try {
    const r = db.prepare("INSERT INTO roles (name,label,permissions) VALUES(?,?,?)").run(name, label, JSON.stringify(permissions || {}));
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('roles:update', async (_, { id, data }) => {
  try {
    if (data.label) db.prepare("UPDATE roles SET label=? WHERE id=?").run(data.label, id);
    if (data.permissions) db.prepare("UPDATE roles SET permissions=? WHERE id=?").run(JSON.stringify(data.permissions), id);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('roles:delete', async (_, id) => {
  try {
    if (db.prepare('SELECT is_system FROM roles WHERE id=?').get(id)?.is_system) return { success: false, message: 'Rôle système non supprimable' };
    db.prepare('UPDATE users SET role_id=NULL WHERE role_id=?').run(id);
    db.prepare('DELETE FROM roles WHERE id=?').run(id);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('roles:allPermissions', async () => ALL_PERMISSIONS);

// ── USERS
ipcMain.handle('users:list', async () => db.prepare('SELECT u.id,u.nom,u.prenom,u.email,u.telephone,u.role,u.role_id,u.avatar,u.actif,u.created_at,r.label as role_label,r.permissions as role_permissions FROM users u LEFT JOIN roles r ON u.role_id=r.id ORDER BY u.created_at DESC').all().map(u => {
  if (u.role_permissions) { try { u.role_permissions = JSON.parse(u.role_permissions); } catch (e) { u.role_permissions = {}; } }
  return u;
}));
ipcMain.handle('users:create', async (_, data) => {
  try {
    const r = db.prepare("INSERT INTO users (nom,prenom,email,telephone,password_hash,role,role_id,avatar) VALUES(?,?,?,?,?,?,?,?)").run(data.nom, data.prenom, data.email, data.telephone || null, bcrypt.hashSync(data.password, 10), data.role || 'caissier', data.role_id || null, (data.prenom || '?').charAt(0).toUpperCase());
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('users:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['nom', 'prenom', 'email', 'telephone', 'role'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    if (data.role_id !== undefined) { f.push('role_id=?'); v.push(data.role_id); }
    if (data.actif !== undefined) { f.push('actif=?'); v.push(data.actif ? 1 : 0); }
    if (data.password) { f.push('password_hash=?'); v.push(bcrypt.hashSync(data.password, 10)); }
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE users SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('users:delete', async (_, id) => {
  try { db.prepare('UPDATE users SET actif=0 WHERE id=?').run(id); return { success: true }; }
  catch (e) { return { success: false, message: e.message }; }
});

// ── MEMBRES
ipcMain.handle('membres:list', async () => db.prepare('SELECT * FROM membres WHERE actif=1 ORDER BY created_at DESC').all());
ipcMain.handle('membres:listAll', async () => db.prepare('SELECT * FROM membres ORDER BY created_at DESC').all());
ipcMain.handle('membres:get', async (_, id) => ({
  membre: db.prepare('SELECT * FROM membres WHERE id=?').get(id),
  abonnements: db.prepare('SELECT * FROM abonnements WHERE membre_id=? ORDER BY created_at DESC').all(id),
  reservations: db.prepare('SELECT r.*,s.emoji as salle_emoji FROM reservations r LEFT JOIN salles s ON r.salle_id=s.code WHERE r.membre_id=? ORDER BY r.created_at DESC LIMIT 20').all(id),
  accesJournee: db.prepare('SELECT * FROM acces_journee WHERE membre_id=? ORDER BY created_at DESC LIMIT 20').all(id),
  linkedAbonnement: db.prepare("SELECT a.*,m.nom as owner_nom,m.prenom as owner_prenom FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id WHERE a.id=(SELECT linked_abonnement_id FROM membres WHERE id=?) AND a.status='actif'").get(id),
  groupMembers: db.prepare("SELECT m.id,m.nom,m.prenom,m.email,m.pack_status FROM membres m WHERE m.linked_abonnement_id IN (SELECT id FROM abonnements WHERE membre_id=? AND status='actif')").all(id)
}));
ipcMain.handle('membres:create', async (_, data) => {
  try {
    const r = db.prepare("INSERT INTO membres (nom,prenom,email,telephone,cin,adresse,ville,avatar,notes) VALUES(?,?,?,?,?,?,?,?,?)").run(data.nom, data.prenom, data.email || null, data.telephone || null, data.cin || null, data.adresse || null, data.ville || null, (data.prenom || '?').charAt(0).toUpperCase(), data.notes || null);
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('membres:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['nom', 'prenom', 'email', 'telephone', 'cin', 'adresse', 'ville', 'notes'].forEach(k => {
      if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k] || null); }
    });
    if (data.actif !== undefined) { f.push('actif=?'); v.push(data.actif ? 1 : 0); }
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE membres SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('membres:delete', async (_, id) => {
  try {
    const activeAbos = db.prepare("SELECT id,price FROM abonnements WHERE membre_id=? AND status='actif'").all(id);
    activeAbos.forEach(abo => {
      db.prepare("UPDATE abonnements SET status='annulé',updated_at=datetime('now') WHERE id=?").run(abo.id);
      db.prepare("UPDATE caisses SET annule=1,annule_reason='Membre supprimé',updated_at=datetime('now') WHERE reference_id=? AND reference_type='abonnement'").run(abo.id);
      db.prepare("UPDATE membres SET linked_abonnement_id=NULL,pack_status='inactif',pack_type=NULL,updated_at=datetime('now') WHERE linked_abonnement_id=?").run(abo.id);
    });
    db.prepare('UPDATE membres SET actif=0,pack_status=\'inactif\',pack_type=NULL,updated_at=datetime(\'now\') WHERE id=?').run(id);
    return { success: true, cancelledAbos: activeAbos.length };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('membres:search', async (_, q) => {
  const like = `%${q}%`;
  return db.prepare("SELECT * FROM membres WHERE (nom LIKE ? OR prenom LIKE ? OR email LIKE ? OR telephone LIKE ? OR cin LIKE ?) AND actif=1 LIMIT 20").all(like, like, like, like, like);
});
ipcMain.handle('membres:savePhoto', async (_, { membreId, photoBase64, extension }) => {
  try {
    const fn = `membre_${membreId}_${Date.now()}.${extension || 'jpg'}`;
    fs.writeFileSync(path.join(photosDir, fn), Buffer.from(photoBase64, 'base64'));
    db.prepare("UPDATE membres SET photo_path=?,updated_at=datetime('now') WHERE id=?").run(fn, membreId);
    return { success: true, filename: fn };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('membres:getPhoto', async (_, filename) => {
  try {
    const fp = path.join(photosDir, filename);
    if (!fs.existsSync(fp)) return { success: false };
    const ext = path.extname(filename).toLowerCase().replace('.', '');
    return { success: true, data: fs.readFileSync(fp).toString('base64'), mimeType: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] || 'image/jpeg' };
  } catch (e) { return { success: false }; }
});

// ── ABONNEMENTS (with group member linking)
ipcMain.handle('abonnements:create', async (_, { membreId, packType, duration, customPrice, groupMembers, notes, modePaiement, userId, startDate, endDate }) => {
  try {
    const price = customPrice || PACK_PRICES[packType][duration];
    const persons = PACK_PERSONS[packType];
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || new Date(Date.now() + (duration === 'MONTHLY' ? 30 : 365) * 86400000).toISOString().split('T')[0];

    // Expire old active subscriptions
    db.prepare("UPDATE abonnements SET status='expiré',updated_at=datetime('now') WHERE membre_id=? AND status='actif'").run(membreId);

    // Unlink previously linked members
    db.prepare("UPDATE membres SET linked_abonnement_id=NULL,pack_status='inactif',pack_type=NULL,pack_start=NULL,pack_end=NULL WHERE linked_abonnement_id IN (SELECT id FROM abonnements WHERE membre_id=? AND status='expiré')").run(membreId);

    const gm = groupMembers?.length ? JSON.stringify(groupMembers) : null;
    const r = db.prepare("INSERT INTO abonnements (membre_id,pack_type,duration,price,start_date,end_date,persons_count,group_members,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)").run(membreId, packType, duration, price, start, end, persons, gm, notes || null, userId);
    const aboId = r.lastInsertRowid;

    // Update main member
    db.prepare("UPDATE membres SET pack_type=?,pack_duration=?,pack_status='actif',pack_start=?,pack_end=?,pack_persons=?,linked_abonnement_id=NULL,updated_at=datetime('now') WHERE id=?").run(packType, duration, start, end, persons, membreId);

    // Link group members
    if (groupMembers?.length) {
      groupMembers.forEach(gm => {
        db.prepare("UPDATE membres SET pack_type=?,pack_duration=?,pack_status='actif',pack_start=?,pack_end=?,pack_persons=?,linked_abonnement_id=?,updated_at=datetime('now') WHERE id=?").run(packType, duration, start, end, persons, aboId, gm.id);
      });
    }

    // Caisse entry
    const ot = db.prepare("SELECT id FROM operation_types WHERE name='abonnement'").get();
    db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('recette', `Abonnement ${packType} ${duration}`, price, modePaiement || 'espèces', ot?.id, aboId, 'abonnement', userId);

    logActivity(userId, 'CREATE', 'abonnement', aboId, `Pack ${packType} ${duration} - ${price} MAD`);
    return { success: true, id: aboId };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('abonnements:list', async () => {
  const today = new Date().toISOString().split('T')[0];
  db.prepare("UPDATE abonnements SET status='expiré',updated_at=datetime('now') WHERE status='actif' AND end_date<?").run(today);
  db.prepare("UPDATE membres SET pack_status='expiré',updated_at=datetime('now') WHERE pack_status='actif' AND pack_end<?").run(today);
  return db.prepare("SELECT a.*,m.nom,m.prenom,m.email,m.telephone FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id ORDER BY a.created_at DESC LIMIT 200").all();
});

// NOUVEAU: abonnements:listExpanded avec membres liés
ipcMain.handle('abonnements:listExpanded', async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    db.prepare("UPDATE abonnements SET status='expiré',updated_at=datetime('now') WHERE status='actif' AND end_date<?").run(today);
    db.prepare("UPDATE membres SET pack_status='expiré',updated_at=datetime('now') WHERE pack_status='actif' AND pack_end<?").run(today);
    const abos = db.prepare(`SELECT a.*,m.nom,m.prenom,m.email,m.telephone,m.photo_path,m.avatar FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id ORDER BY a.created_at DESC LIMIT 500`).all();
    if (!abos.length) return [];
    const aboIds = abos.map(a => a.id).join(',');
    const linked = db.prepare(`SELECT m.id,m.nom,m.prenom,m.email,m.telephone,m.photo_path,m.avatar,m.pack_status,m.linked_abonnement_id FROM membres m WHERE m.linked_abonnement_id IN (${aboIds}) AND m.actif=1`).all();
    const lmap = {};
    linked.forEach(m => { if (!lmap[m.linked_abonnement_id]) lmap[m.linked_abonnement_id]=[]; lmap[m.linked_abonnement_id].push(m); });
    abos.forEach(a => { a.linked = lmap[a.id] || []; });
    return abos;
  } catch(e) { return []; }
});

ipcMain.handle('abonnements:update', async (_, { id, data, userId }) => {
  try {
    const f = [], v = [];
    ['notes', 'end_date'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });

    if (data.status) {
      f.push('status=?'); v.push(data.status);

      // If cancelling, refund in caisse
      if (data.status === 'annulé') {
        const abo = db.prepare('SELECT * FROM abonnements WHERE id=?').get(id);
        if (abo) {
          // Mark related caisse entry as annulé
          db.prepare("UPDATE caisses SET annule=1,annule_reason='Abonnement annulé',updated_at=datetime('now') WHERE reference_id=? AND reference_type='abonnement'").run(id);

          // Add refund entry
          const ot = db.prepare("SELECT id FROM operation_types WHERE name='remboursement'").get();
          db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('depense', `Remboursement abonnement #${id}`, abo.price, 'espèces', ot?.id, id, 'remboursement_abo', userId);

          // Unlink group members
          db.prepare("UPDATE membres SET linked_abonnement_id=NULL,pack_status='inactif',pack_type=NULL,pack_start=NULL,pack_end=NULL,updated_at=datetime('now') WHERE linked_abonnement_id=?").run(id);

          // Update main member
          if (!db.prepare("SELECT id FROM abonnements WHERE membre_id=? AND status='actif' AND id!=?").get(abo.membre_id, id)) {
            db.prepare("UPDATE membres SET pack_status='inactif',pack_type=NULL,pack_start=NULL,pack_end=NULL,updated_at=datetime('now') WHERE id=?").run(abo.membre_id);
          }
        }
      }

      if (data.status === 'expiré') {
        const abo = db.prepare('SELECT membre_id FROM abonnements WHERE id=?').get(id);
        if (abo) {
          db.prepare("UPDATE membres SET linked_abonnement_id=NULL,pack_status='inactif',updated_at=datetime('now') WHERE linked_abonnement_id=?").run(id);
          if (!db.prepare("SELECT id FROM abonnements WHERE membre_id=? AND status='actif' AND id!=?").get(abo.membre_id, id))
            db.prepare("UPDATE membres SET pack_status='inactif',updated_at=datetime('now') WHERE id=?").run(abo.membre_id);
        }
      }
    }

    if (data.group_members !== undefined) {
      f.push('group_members=?');
      v.push(data.group_members ? JSON.stringify(data.group_members) : null);
    }

    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE abonnements SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('abonnements:delete', async (_, { id, userId }) => {
  try {
    const abo = db.prepare('SELECT * FROM abonnements WHERE id=?').get(id);
    if (!abo) return { success: false, message: 'Abonnement introuvable' };

    db.prepare("UPDATE abonnements SET status='annulé',updated_at=datetime('now') WHERE id=?").run(id);

    // Refund
    db.prepare("UPDATE caisses SET annule=1,annule_reason='Abonnement annulé',updated_at=datetime('now') WHERE reference_id=? AND reference_type='abonnement'").run(id);
    const ot = db.prepare("SELECT id FROM operation_types WHERE name='remboursement'").get();
    db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('depense', `Remboursement abonnement #${id}`, abo.price, 'espèces', ot?.id, id, 'remboursement_abo', userId);

    // Unlink
    db.prepare("UPDATE membres SET linked_abonnement_id=NULL,pack_status='inactif',pack_type=NULL,updated_at=datetime('now') WHERE linked_abonnement_id=?").run(id);
    if (!db.prepare("SELECT id FROM abonnements WHERE membre_id=? AND status='actif'").get(abo.membre_id))
      db.prepare("UPDATE membres SET pack_status='inactif',pack_type=NULL,updated_at=datetime('now') WHERE id=?").run(abo.membre_id);

    logActivity(userId, 'DELETE', 'abonnement', id, `Annulé + remboursé ${abo.price} MAD`);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

// Get group info for an abonnement
ipcMain.handle('abonnements:getGroup', async (_, id) => {
  try {
    const abo = db.prepare('SELECT a.*,m.nom,m.prenom,m.email,m.telephone,m.photo_path,m.avatar FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id WHERE a.id=?').get(id);
    if (!abo) return { success: false, message: 'Abonnement introuvable' };
    const linkedMembers = db.prepare("SELECT m.id,m.nom,m.prenom,m.email,m.telephone,m.photo_path,m.avatar,m.pack_status FROM membres m WHERE m.linked_abonnement_id=?").all(id);
    let groupNames = [];
    if (abo.group_members) { try { groupNames = JSON.parse(abo.group_members); } catch(e) {} }
    return { success: true, abo, linkedMembers, groupNames };
  } catch (e) { return { success: false, message: e.message }; }
});

// ── ACCES JOURNEE
ipcMain.handle('acces:create', async (_, { membreId, nomVisiteur, prenomVisiteur, telephoneVisiteur, accessType, timeSlot, notes, modePaiement, customPrice, userId }) => {
  try {
    const settings = Object.fromEntries(db.prepare('SELECT key,value FROM settings').all().map(r => [r.key, r.value]));
    const defaultPrices = { HALF_DAY: parseFloat(settings.acces_half_day_price) || 20, FULL_DAY: parseFloat(settings.acces_full_day_price) || 30 };
    const price = customPrice || defaultPrices[accessType];
    const today = new Date().toISOString().split('T')[0];
    const qr = `CHAGHAF-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const r = db.prepare("INSERT INTO acces_journee (membre_id,nom_visiteur,prenom_visiteur,telephone_visiteur,access_type,price,access_date,time_slot,notes,qr_token,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(membreId || null, nomVisiteur || null, prenomVisiteur || null, telephoneVisiteur || null, accessType, price, today, timeSlot || 'journee', notes || null, qr, userId);

    const ot = db.prepare("SELECT id FROM operation_types WHERE name='acces_journee'").get();
    db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('recette', `Accès ${accessType === 'HALF_DAY' ? 'Demi-journée' : 'Journée complète'}`, price, modePaiement || 'espèces', ot?.id, r.lastInsertRowid, 'acces_journee', userId);

    logActivity(userId, 'CREATE', 'acces', r.lastInsertRowid, `${accessType} - ${price} MAD`);
    return { success: true, id: r.lastInsertRowid, qrToken: qr };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('acces:list', async (_, opts = {}) => {
  let q = "SELECT a.*,m.nom as membre_nom,m.prenom as membre_prenom,u.nom as creator_nom FROM acces_journee a LEFT JOIN membres m ON a.membre_id=m.id LEFT JOIN users u ON a.created_by=u.id";
  if (opts.date) return db.prepare(q + " WHERE a.access_date=? ORDER BY a.created_at DESC").all(opts.date);
  if (opts.dateFrom && opts.dateTo) return db.prepare(q + " WHERE a.access_date BETWEEN ? AND ? ORDER BY a.created_at DESC").all(opts.dateFrom, opts.dateTo);
  return db.prepare(q + " ORDER BY a.created_at DESC LIMIT 200").all();
});

ipcMain.handle('acces:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['status', 'notes', 'access_type', 'price'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    v.push(id);
    db.prepare(`UPDATE acces_journee SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('acces:delete', async (_, { id, userId }) => {
  try {
    const acces = db.prepare('SELECT * FROM acces_journee WHERE id=?').get(id);
    if (!acces) return { success: false, message: 'Accès introuvable' };
    db.prepare("UPDATE acces_journee SET status='annulé' WHERE id=?").run(id);
    db.prepare("UPDATE caisses SET annule=1,annule_reason='Accès annulé' WHERE reference_id=? AND reference_type='acces_journee'").run(id);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

// ── SALLES
ipcMain.handle('salles:list', async () => db.prepare('SELECT * FROM salles WHERE actif=1 ORDER BY code ASC').all().map(s => {
  try { s.amenities = JSON.parse(s.amenities || '[]'); } catch (e) { s.amenities = []; }
  try { s.photos = JSON.parse(s.photos || '[]'); } catch (e) { s.photos = []; }
  return s;
}));
ipcMain.handle('salles:get', async (_, id) => {
  const s = db.prepare('SELECT * FROM salles WHERE id=?').get(id);
  if (s) {
    try { s.amenities = JSON.parse(s.amenities || '[]'); } catch (e) { s.amenities = []; }
    try { s.photos = JSON.parse(s.photos || '[]'); } catch (e) { s.photos = []; }
  }
  return s;
});
ipcMain.handle('salles:create', async (_, data) => {
  try {
    const code = 's' + Date.now();
    const r = db.prepare("INSERT INTO salles (code,name,emoji,capacity,capacity_number,half_day_price,full_day_price,hourly_price,description,color,amenities) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(code, data.name, data.emoji || '🏢', data.capacity || '', data.capacity_number || 10, data.half_day_price || 20, data.full_day_price || 30, data.hourly_price || 0, data.description || null, data.color || '#6366f1', JSON.stringify(data.amenities || []));
    return { success: true, id: r.lastInsertRowid, code };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('salles:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['name', 'emoji', 'capacity', 'capacity_number', 'half_day_price', 'full_day_price', 'hourly_price', 'description', 'color'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    if (data.amenities) { f.push('amenities=?'); v.push(JSON.stringify(data.amenities)); }
    if (data.photos) { f.push('photos=?'); v.push(JSON.stringify(data.photos)); }
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE salles SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('salles:delete', async (_, id) => {
  try { db.prepare('UPDATE salles SET actif=0 WHERE id=?').run(id); return { success: true }; }
  catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('salles:savePhoto', async (_, { salleId, photoBase64, extension }) => {
  try {
    const fn = `salle_${salleId}_${Date.now()}.${extension || 'jpg'}`;
    fs.writeFileSync(path.join(roomPhotosDir, fn), Buffer.from(photoBase64, 'base64'));
    const s = db.prepare('SELECT photos FROM salles WHERE id=?').get(salleId);
    let photos = []; try { photos = JSON.parse(s.photos || '[]'); } catch (e) { }
    photos.push(fn);
    db.prepare("UPDATE salles SET photos=?,updated_at=datetime('now') WHERE id=?").run(JSON.stringify(photos), salleId);
    return { success: true, filename: fn };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('salles:getPhoto', async (_, filename) => {
  try {
    const fp = path.join(roomPhotosDir, filename);
    if (!fs.existsSync(fp)) return { success: false };
    const ext = path.extname(filename).toLowerCase().replace('.', '');
    return { success: true, data: fs.readFileSync(fp).toString('base64'), mimeType: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] || 'image/jpeg' };
  } catch (e) { return { success: false }; }
});

// ── RESERVATIONS (improved with external guest support)
ipcMain.handle('reservations:create', async (_, { membreId, nomExterne, telephoneExterne, salleId, date, timeStart, timeEnd, duration, notes, modePaiement, customPrice, userId }) => {
  try {
    const salle = db.prepare('SELECT * FROM salles WHERE (id=? OR code=?) AND actif=1').get(salleId, salleId);
    if (!salle) return { success: false, message: 'Salle introuvable' };

    let price = customPrice;
    if (!price) {
      if (duration === 'HALF_DAY') price = salle.half_day_price;
      else if (duration === 'FULL_DAY') price = salle.full_day_price;
      else if (duration === 'HOURLY' && timeStart && timeEnd) {
        const hours = (parseInt(timeEnd.split(':')[0]) - parseInt(timeStart.split(':')[0])) || 1;
        price = hours * (salle.hourly_price || salle.half_day_price);
      } else price = salle.half_day_price;
    }

    // Check conflicts
    const existing = db.prepare("SELECT id FROM reservations WHERE salle_id=? AND date_reservation=? AND status!='annulée'").all(salle.code, date);
    // Simple conflict check - could be enhanced with time slots

    const r = db.prepare("INSERT INTO reservations (membre_id,nom_externe,telephone_externe,salle_id,salle_name,date_reservation,time_start,time_end,duration,price,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(membreId || null, nomExterne || null, telephoneExterne || null, salle.code, salle.name, date, timeStart || null, timeEnd || null, duration, price, notes || null, userId);

    const ot = db.prepare("SELECT id FROM operation_types WHERE name='reservation'").get();
    db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('recette', `Réservation ${salle.name} - ${date}`, price, modePaiement || 'espèces', ot?.id, r.lastInsertRowid, 'reservation', userId);

    logActivity(userId, 'CREATE', 'reservation', r.lastInsertRowid, `${salle.name} ${date} ${price} MAD`);
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('reservations:list', async (_, opts = {}) => {
  let q = "SELECT r.*,m.nom,m.prenom,m.telephone as membre_tel FROM reservations r LEFT JOIN membres m ON r.membre_id=m.id";
  if (opts.date) return db.prepare(q + " WHERE r.date_reservation=? ORDER BY r.created_at DESC").all(opts.date);
  if (opts.salleId) return db.prepare(q + " WHERE r.salle_id=? ORDER BY r.date_reservation DESC").all(opts.salleId);
  return db.prepare(q + " ORDER BY r.date_reservation DESC,r.created_at DESC LIMIT 200").all();
});

ipcMain.handle('reservations:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['status', 'date_reservation', 'duration', 'notes', 'time_start', 'time_end', 'price'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE reservations SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('reservations:delete', async (_, { id, userId }) => {
  try {
    const res = db.prepare('SELECT * FROM reservations WHERE id=?').get(id);
    db.prepare("UPDATE reservations SET status='annulée',updated_at=datetime('now') WHERE id=?").run(id);
    if (res) {
      db.prepare("UPDATE caisses SET annule=1,annule_reason='Réservation annulée' WHERE reference_id=? AND reference_type='reservation'").run(id);
      const ot = db.prepare("SELECT id FROM operation_types WHERE name='remboursement'").get();
      db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('depense', `Remboursement réservation #${id}`, res.price, 'espèces', ot?.id, id, 'remboursement_res', userId);
    }
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('reservations:byDate', async (_, { date, salleId }) => {
  if (salleId) return db.prepare("SELECT r.*,m.nom,m.prenom FROM reservations r LEFT JOIN membres m ON r.membre_id=m.id WHERE r.date_reservation=? AND r.salle_id=? AND r.status!='annulée'").all(date, salleId);
  return db.prepare("SELECT r.*,m.nom,m.prenom FROM reservations r LEFT JOIN membres m ON r.membre_id=m.id WHERE r.date_reservation=? AND r.status!='annulée'").all(date);
});

// ── CAISSE
ipcMain.handle('caisse:list', async (_, opts = {}) => {
  let q = "SELECT c.*,u.nom as caissier_nom,u.prenom as caissier_prenom,ot.label as operation_type_label FROM caisses c LEFT JOIN users u ON c.caissier_id=u.id LEFT JOIN operation_types ot ON c.operation_type_id=ot.id";
  const where = [];
  const params = [];

  if (opts.hideAnnule) { where.push('c.annule=0'); }
  if (opts.dateFrom && opts.dateTo) { where.push('DATE(c.created_at) BETWEEN ? AND ?'); params.push(opts.dateFrom, opts.dateTo); }
  else if (opts.date) { where.push('DATE(c.created_at)=?'); params.push(opts.date); }
  if (opts.type) { where.push('c.type=?'); params.push(opts.type); }
  if (opts.operationTypeId) { where.push('c.operation_type_id=?'); params.push(opts.operationTypeId); }
  if (opts.modePaiement) { where.push('c.mode_paiement=?'); params.push(opts.modePaiement); }
  if (opts.search) { where.push("c.description LIKE ?"); params.push('%'+opts.search+'%'); }

  if (where.length) q += ' WHERE ' + where.join(' AND ');
  q += ' ORDER BY c.created_at DESC LIMIT 500';

  return db.prepare(q).all(...params);
});

// MODIFICATION: caisse:add avec synchronisation stock
ipcMain.handle('caisse:add', async (_, { type, description, montant, mode_paiement, operation_type_id, stockId, stockQuantity, userId }) => {
  try {
    const isConsomm = type === 'consommation';
    const finalType = isConsomm ? 'depense' : type;
    const finalMontant = isConsomm ? 0 : (montant || 0);

    const r = db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,caissier_id) VALUES(?,?,?,?,?,?)").run(finalType, description, finalMontant, mode_paiement || 'espèces', operation_type_id || null, userId);

    // Stock sync
    if (stockId && stockQuantity > 0) {
      const stock = db.prepare('SELECT * FROM stocks WHERE id=?').get(stockId);
      if (stock) {
        const oldQty = stock.quantity;
        const mvType = isConsomm ? 'consommation' : 'entree';
        const newQty = mvType === 'entree' ? oldQty + stockQuantity : Math.max(0, oldQty - stockQuantity);
        const unitP = (!isConsomm && stockQuantity > 0) ? (finalMontant / stockQuantity) : 0;
        db.prepare("INSERT INTO stock_movements (stock_id,type,quantity,old_quantity,new_quantity,unit_price,total_price,note,caisse_id,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)").run(stockId, mvType, stockQuantity, oldQty, newQty, unitP, isConsomm ? 0 : finalMontant, description, r.lastInsertRowid, userId);
        db.prepare("UPDATE stocks SET quantity=?,updated_at=datetime('now') WHERE id=?").run(newQty, stockId);
      }
    }

    logActivity(userId, 'CREATE', 'caisse', r.lastInsertRowid, `${finalType} ${finalMontant} MAD`);
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('caisse:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['description', 'montant', 'mode_paiement', 'type', 'operation_type_id'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE caisses SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('caisse:delete', async (_, id) => {
  try {
    const movement = db.prepare('SELECT * FROM stock_movements WHERE caisse_id=?').get(id);
    if (movement) {
      const stock = db.prepare('SELECT * FROM stocks WHERE id=?').get(movement.stock_id);
      if (stock) {
        const reversedQty = movement.type === 'entree'
          ? Math.max(0, stock.quantity - movement.quantity)
          : stock.quantity + movement.quantity;
        db.prepare("UPDATE stocks SET quantity=?,updated_at=datetime('now') WHERE id=?").run(reversedQty, movement.stock_id);
        db.prepare("INSERT INTO stock_movements (stock_id,type,quantity,old_quantity,new_quantity,unit_price,total_price,note,created_by) VALUES(?,?,?,?,?,?,?,?,?)").run(movement.stock_id, 'annulation', movement.quantity, stock.quantity, reversedQty, 0, 0, 'Annulation opération caisse #' + id, null);
      }
    }
    db.prepare("UPDATE caisses SET annule=1,annule_reason='Supprimé manuellement',updated_at=datetime('now') WHERE id=?").run(id);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('caisse:stats', async (_, opts = {}) => {
  const today = new Date().toISOString().split('T')[0];
  const from = opts.dateFrom || today.substring(0, 8) + '01';
  const to = opts.dateTo || today;

  return {
    today: {
      recettes: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND DATE(created_at)=?").get(today).t,
      depenses: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='depense' AND annule=0 AND DATE(created_at)=?").get(today).t
    },
    period: {
      recettes: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(from, to).t,
      depenses: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='depense' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(from, to).t,
      from, to
    },
    byOperationType: db.prepare("SELECT ot.label,ot.name,c.type,SUM(c.montant) as total,COUNT(*) as count FROM caisses c LEFT JOIN operation_types ot ON c.operation_type_id=ot.id WHERE c.annule=0 AND DATE(c.created_at) BETWEEN ? AND ? GROUP BY c.operation_type_id,c.type ORDER BY total DESC").all(from, to),
    byPaymentMode: db.prepare("SELECT mode_paiement,SUM(montant) as total,COUNT(*) as count FROM caisses WHERE annule=0 AND DATE(created_at) BETWEEN ? AND ? GROUP BY mode_paiement").all(from, to),
    daily30: db.prepare("SELECT DATE(created_at) as day,SUM(CASE WHEN type='recette' AND annule=0 THEN montant ELSE 0 END) as recettes,SUM(CASE WHEN type='depense' AND annule=0 THEN montant ELSE 0 END) as depenses FROM caisses WHERE DATE(created_at)>=DATE('now','-30 days') GROUP BY day ORDER BY day").all()
  };
});

// ── OPERATION TYPES
ipcMain.handle('operationTypes:list', async () => db.prepare('SELECT * FROM operation_types WHERE actif=1 ORDER BY category,label').all());
ipcMain.handle('operationTypes:create', async (_, data) => {
  try {
    const r = db.prepare("INSERT INTO operation_types (name,label,category) VALUES(?,?,?)").run(data.name, data.label, data.category || 'autre');
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('operationTypes:update', async (_, { id, data }) => {
  try {
    db.prepare("UPDATE operation_types SET label=?,category=? WHERE id=? AND is_system=0").run(data.label, data.category, id);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('operationTypes:delete', async (_, id) => {
  try { db.prepare('UPDATE operation_types SET actif=0 WHERE id=? AND is_system=0').run(id); return { success: true }; }
  catch (e) { return { success: false, message: e.message }; }
});

// ── STOCK CATEGORIES
ipcMain.handle('stockCategories:list', async () => db.prepare('SELECT * FROM stock_categories WHERE actif=1 ORDER BY label ASC').all());
ipcMain.handle('stockCategories:create', async (_, data) => {
  try {
    const r = db.prepare("INSERT INTO stock_categories (name,label,color) VALUES(?,?,?)").run(data.name, data.label, data.color || '#6366f1');
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('stockCategories:delete', async (_, id) => {
  try { db.prepare('UPDATE stock_categories SET actif=0 WHERE id=?').run(id); return { success: true }; }
  catch (e) { return { success: false, message: e.message }; }
});

// ── STOCKS
ipcMain.handle('stocks:list', async () => db.prepare('SELECT s.*,sc.label as category_label,sc.color as category_color FROM stocks s LEFT JOIN stock_categories sc ON s.category_id=sc.id WHERE s.actif=1 ORDER BY s.name ASC').all());
ipcMain.handle('stocks:create', async (_, data) => {
  try {
    const r = db.prepare("INSERT INTO stocks (name,category,category_id,quantity,unit,min_quantity,buy_price,sell_price,description) VALUES(?,?,?,?,?,?,?,?,?)").run(data.name, data.category || 'general', data.category_id || null, data.quantity || 0, data.unit || 'unité', data.min_quantity || 0, data.buy_price || 0, data.sell_price || 0, data.description || null);
    return { success: true, id: r.lastInsertRowid };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('stocks:update', async (_, { id, data }) => {
  try {
    const f = [], v = [];
    ['name', 'category', 'category_id', 'unit', 'min_quantity', 'buy_price', 'sell_price', 'description'].forEach(k => { if (data[k] !== undefined) { f.push(`${k}=?`); v.push(data[k]); } });
    f.push("updated_at=datetime('now')");
    v.push(id);
    db.prepare(`UPDATE stocks SET ${f.join(', ')} WHERE id=?`).run(...v);
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('stocks:delete', async (_, id) => {
  try { db.prepare('UPDATE stocks SET actif=0 WHERE id=?').run(id); return { success: true }; }
  catch (e) { return { success: false, message: e.message }; }
});

// MODIFICATION: stocks:movement avec type 'consommation'
ipcMain.handle('stocks:movement', async (_, { stockId, type, quantity, unitPrice, note, userId }) => {
  try {
    const stock = db.prepare('SELECT * FROM stocks WHERE id=?').get(stockId);
    if (!stock) return { success: false, message: 'Produit introuvable' };
    const oldQty = stock.quantity;
    let newQty;
    if (type === 'entree') newQty = oldQty + quantity;
    else if (type === 'consommation' || type === 'sortie' || type === 'vente') {
      if (quantity > oldQty) return { success: false, message: 'Stock insuffisant' };
      newQty = oldQty - quantity;
    } else newQty = quantity;

    const tp = quantity * (unitPrice || stock.sell_price);
    const r = db.prepare("INSERT INTO stock_movements (stock_id,type,quantity,old_quantity,new_quantity,unit_price,total_price,note,created_by) VALUES(?,?,?,?,?,?,?,?,?)").run(stockId, type, quantity, oldQty, newQty, unitPrice || 0, tp, note || null, userId);
    db.prepare("UPDATE stocks SET quantity=?,updated_at=datetime('now') WHERE id=?").run(newQty, stockId);

    if (type === 'entree' && unitPrice > 0) {
      const ot = db.prepare("SELECT id FROM operation_types WHERE name='stock_achat'").get();
      db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('depense', `Achat stock: ${stock.name} (×${quantity})`, tp, 'espèces', ot?.id, r.lastInsertRowid, 'stock_achat', userId);
    } else if (type === 'vente') {
      const sellT = quantity * (unitPrice || stock.sell_price);
      const ot = db.prepare("SELECT id FROM operation_types WHERE name='produit'").get();
      db.prepare("INSERT INTO caisses (type,description,montant,mode_paiement,operation_type_id,reference_id,reference_type,caissier_id) VALUES(?,?,?,?,?,?,?,?)").run('recette', `Vente: ${stock.name} (×${quantity})`, sellT, 'espèces', ot?.id, r.lastInsertRowid, 'stock_vente', userId);
    }
    return { success: true, id: r.lastInsertRowid, newQty };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('stocks:movements', async (_, stockId) => {
  const q = 'SELECT sm.*,s.name as stock_name,u.nom as user_nom FROM stock_movements sm LEFT JOIN stocks s ON sm.stock_id=s.id LEFT JOIN users u ON sm.created_by=u.id';
  if (stockId) return db.prepare(q + ' WHERE sm.stock_id=? ORDER BY sm.created_at DESC LIMIT 100').all(stockId);
  return db.prepare(q + ' ORDER BY sm.created_at DESC LIMIT 200').all();
});

// ── STOCK PHOTOS
ipcMain.handle('stocks:savePhoto', async (_, { stockId, photoBase64, extension }) => {
  try {
    const fn = `stock_${stockId}_${Date.now()}.${extension || 'jpg'}`;
    fs.writeFileSync(path.join(productPhotosDir, fn), Buffer.from(photoBase64, 'base64'));
    db.prepare("UPDATE stocks SET photo_path=?,updated_at=datetime('now') WHERE id=?").run(fn, stockId);
    return { success: true, filename: fn };
  } catch (e) { return { success: false, message: e.message }; }
});
ipcMain.handle('stocks:getPhoto', async (_, filename) => {
  try {
    const fp = path.join(productPhotosDir, filename);
    if (!fs.existsSync(fp)) return { success: false };
    const ext = path.extname(filename).toLowerCase().replace('.', '');
    return { success: true, data: fs.readFileSync(fp).toString('base64'), mimeType: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] || 'image/jpeg' };
  } catch (e) { return { success: false }; }
});

// ── DASHBOARD
ipcMain.handle('dashboard:stats', async (_, opts = {}) => {
  const today = new Date().toISOString().split('T')[0], month = today.substring(0, 7);
  const from = opts.dateFrom || today.substring(0, 8) + '01', to = opts.dateTo || today;

  const recentActivity = db.prepare(`
    SELECT act_type,act_time,nom,detail FROM(
      SELECT 'abonnement' as act_type,a.created_at as act_time,m.nom||' '||m.prenom as nom,a.pack_type||' '||a.duration as detail FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id WHERE DATE(a.created_at)>=DATE('now','-3 days')
      UNION ALL SELECT 'acces',aj.created_at,COALESCE(m.nom||' '||m.prenom,aj.nom_visiteur),aj.access_type FROM acces_journee aj LEFT JOIN membres m ON aj.membre_id=m.id WHERE DATE(aj.created_at)>=DATE('now','-3 days')
      UNION ALL SELECT 'reservation',r.created_at,COALESCE(m.nom||' '||m.prenom,r.nom_externe),r.salle_name FROM reservations r LEFT JOIN membres m ON r.membre_id=m.id WHERE DATE(r.created_at)>=DATE('now','-3 days')
    )sub ORDER BY act_time DESC LIMIT 15
  `).all();

  return {
    totalMembres: db.prepare('SELECT COUNT(*) as n FROM membres WHERE actif=1').get().n,
    membresActifs: db.prepare("SELECT COUNT(*) as n FROM membres WHERE pack_status='actif' AND actif=1").get().n,
    accesAujourdhui: db.prepare("SELECT COUNT(*) as n FROM acces_journee WHERE access_date=?").get(today).n,
    revenuJour: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND DATE(created_at)=?").get(today).t,
    depenseJour: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='depense' AND annule=0 AND DATE(created_at)=?").get(today).t,
    revenuPeriode: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(from, to).t,
    depensePeriode: db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='depense' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(from, to).t,
    reservationsAujourdhui: db.prepare("SELECT COUNT(*) as n FROM reservations WHERE date_reservation=? AND status!='annulée'").get(today).n,
    expirantBientot: db.prepare("SELECT COUNT(*) as n FROM membres WHERE pack_status='actif' AND date(pack_end) BETWEEN date('now') AND date('now','+7 days')").get().n,
    newMembresMonth: db.prepare("SELECT COUNT(*) as n FROM membres WHERE strftime('%Y-%m',created_at)=?").get(month).n,
    totalAbonnements: db.prepare("SELECT COUNT(*) as n FROM abonnements WHERE status='actif'").get().n,
    totalReservations: db.prepare("SELECT COUNT(*) as n FROM reservations WHERE DATE(created_at) BETWEEN ? AND ? AND status!='annulée'").get(from, to).n,
    byOperationType: db.prepare("SELECT ot.label,ot.name,c.type,SUM(c.montant) as total,COUNT(*) as count FROM caisses c LEFT JOIN operation_types ot ON c.operation_type_id=ot.id WHERE c.annule=0 AND DATE(c.created_at) BETWEEN ? AND ? GROUP BY c.operation_type_id,c.type ORDER BY total DESC").all(from, to),
    topProducts: db.prepare("SELECT s.name,SUM(sm.quantity) as total_sold,SUM(sm.total_price) as total_revenue FROM stock_movements sm LEFT JOIN stocks s ON sm.stock_id=s.id WHERE sm.type='vente' AND DATE(sm.created_at) BETWEEN ? AND ? GROUP BY sm.stock_id ORDER BY total_sold DESC LIMIT 5").all(from, to),
    lowStock: db.prepare("SELECT * FROM stocks WHERE actif=1 AND quantity<=min_quantity ORDER BY quantity ASC LIMIT 5").all(),
    dailyChart: db.prepare("SELECT DATE(created_at) as day,SUM(CASE WHEN type='recette' AND annule=0 THEN montant ELSE 0 END) as recettes,SUM(CASE WHEN type='depense' AND annule=0 THEN montant ELSE 0 END) as depenses FROM caisses WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY day ORDER BY day").all(from, to),
    monthlyChart: db.prepare("SELECT strftime('%Y-%m',created_at) as month,SUM(CASE WHEN type='recette' AND annule=0 THEN montant ELSE 0 END) as recettes,SUM(CASE WHEN type='depense' AND annule=0 THEN montant ELSE 0 END) as depenses FROM caisses WHERE DATE(created_at)>=DATE('now','-12 months') GROUP BY month ORDER BY month").all(),
    totalAccesPeriode: db.prepare("SELECT COUNT(*) as n FROM acces_journee WHERE access_date BETWEEN ? AND ?").get(from, to).n,
    totalReservationsPeriode: db.prepare("SELECT COUNT(*) as n FROM reservations WHERE DATE(created_at) BETWEEN ? AND ? AND status!='annulée'").get(from, to).n,
    byPaymentMode: db.prepare("SELECT mode_paiement,SUM(montant) as total,COUNT(*) as count FROM caisses WHERE annule=0 AND DATE(created_at) BETWEEN ? AND ? GROUP BY mode_paiement").all(from, to),
    recentActivity,
    period: { from, to }
  };
});

ipcMain.handle('dashboard:export', async (_, { dateFrom, dateTo }) => ({
  transactions: db.prepare("SELECT c.*,u.nom as caissier_nom,u.prenom as caissier_prenom,ot.label as operation_type_label FROM caisses c LEFT JOIN users u ON c.caissier_id=u.id LEFT JOIN operation_types ot ON c.operation_type_id=ot.id WHERE DATE(c.created_at) BETWEEN ? AND ? ORDER BY c.created_at DESC").all(dateFrom, dateTo),
  summary: (() => {
    const r = db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(dateFrom, dateTo).t;
    const d = db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='depense' AND annule=0 AND DATE(created_at) BETWEEN ? AND ?").get(dateFrom, dateTo).t;
    return { recettes: r, depenses: d, net: r - d };
  })(),
  membres: db.prepare("SELECT COUNT(*) as total FROM membres WHERE actif=1").get().total,
  membresActifs: db.prepare("SELECT COUNT(*) as total FROM membres WHERE pack_status='actif' AND actif=1").get().total,
  abonnements: db.prepare("SELECT COUNT(*) as total FROM abonnements WHERE status='actif'").get().total,
  abonnementsList: db.prepare("SELECT a.*,m.nom,m.prenom,m.email FROM abonnements a LEFT JOIN membres m ON a.membre_id=m.id WHERE DATE(a.created_at) BETWEEN ? AND ? ORDER BY a.created_at DESC").all(dateFrom, dateTo),
  reservationsList: db.prepare("SELECT r.*,m.nom,m.prenom FROM reservations r LEFT JOIN membres m ON r.membre_id=m.id WHERE DATE(r.created_at) BETWEEN ? AND ? ORDER BY r.created_at DESC").all(dateFrom, dateTo),
  period: { from: dateFrom, to: dateTo },
  settings: Object.fromEntries(db.prepare('SELECT key,value FROM settings').all().map(r => [r.key, r.value]))
}));

// ── AI Insights (enhanced)
ipcMain.handle('ai:insights', async () => {
  try {
    const insights = [];
    const today = new Date().toISOString().split('T')[0];

    // Expiring subscriptions
    const expiring = db.prepare("SELECT m.prenom,m.nom,m.pack_end,m.telephone FROM membres m WHERE m.pack_status='actif' AND date(m.pack_end) BETWEEN date('now') AND date('now','+7 days') ORDER BY m.pack_end ASC").all();
    if (expiring.length > 0) insights.push({
      type: 'warning', icon: 'clock',
      title: `${expiring.length} abonnement(s) expirent dans 7 jours`,
      detail: expiring.slice(0, 3).map(e => `${e.prenom} ${e.nom} — ${e.pack_end}`).join(' · '),
      action: 'Contacter ces membres pour renouvellement',
      data: expiring
    });

    // Low stock
    const lowStock = db.prepare("SELECT name,quantity,min_quantity,unit FROM stocks WHERE actif=1 AND quantity<=min_quantity").all();
    if (lowStock.length > 0) insights.push({
      type: 'danger', icon: 'package',
      title: `${lowStock.length} produit(s) en rupture / stock bas`,
      detail: lowStock.map(s => `${s.name}: ${s.quantity} ${s.unit}`).join(' · '),
      action: 'Réapprovisionner ces produits'
    });

    // Revenue trend
    const thisMonth = db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND strftime('%Y-%m',created_at)=strftime('%Y-%m','now')").get().t;
    const lastMonth = db.prepare("SELECT COALESCE(SUM(montant),0) as t FROM caisses WHERE type='recette' AND annule=0 AND strftime('%Y-%m',created_at)=strftime('%Y-%m','now','-1 month')").get().t;
    if (lastMonth > 0) {
      const change = ((thisMonth - lastMonth) / lastMonth * 100).toFixed(0);
      insights.push({
        type: change >= 0 ? 'success' : 'warning', icon: 'trending',
        title: `Revenu ${change >= 0 ? 'en hausse' : 'en baisse'} de ${Math.abs(change)}%`,
        detail: `Ce mois: ${Math.round(thisMonth)} MAD vs mois dernier: ${Math.round(lastMonth)} MAD`,
        action: change < 0 ? 'Analyser les sources de baisse de revenu' : 'Continuer sur cette lancée !'
      });
    }

    // Best product
    const bestProduct = db.prepare("SELECT s.name,SUM(sm.quantity) as qty,SUM(sm.total_price) as rev FROM stock_movements sm JOIN stocks s ON sm.stock_id=s.id WHERE sm.type='vente' AND DATE(sm.created_at)>=DATE('now','-30 days') GROUP BY sm.stock_id ORDER BY qty DESC LIMIT 1").get();
    if (bestProduct) insights.push({
      type: 'success', icon: 'star',
      title: `Produit star du mois: ${bestProduct.name}`,
      detail: `${bestProduct.qty} vendus — ${Math.round(bestProduct.rev)} MAD de revenu`,
      action: 'Assurer le réapprovisionnement de ce produit'
    });

    // Inactive members
    const inactive = db.prepare("SELECT COUNT(*) as n FROM membres WHERE pack_status='inactif' AND actif=1").get().n;
    const total = db.prepare("SELECT COUNT(*) as n FROM membres WHERE actif=1").get().n;
    if (inactive > 0 && total > 0) {
      const pct = (inactive / total * 100).toFixed(0);
      insights.push({
        type: 'info', icon: 'users',
        title: `${pct}% de membres inactifs (${inactive}/${total})`,
        detail: 'Opportunité de récupération avec des promotions ciblées',
        action: 'Envisager une campagne de réactivation'
      });
    }

    // Peak day
    const weekdays = db.prepare("SELECT CASE CAST(strftime('%w',date_reservation) AS INTEGER) WHEN 0 THEN 'Dimanche' WHEN 1 THEN 'Lundi' WHEN 2 THEN 'Mardi' WHEN 3 THEN 'Mercredi' WHEN 4 THEN 'Jeudi' WHEN 5 THEN 'Vendredi' WHEN 6 THEN 'Samedi' END as jour,COUNT(*) as cnt FROM reservations WHERE DATE(created_at)>=DATE('now','-60 days') AND status!='annulée' GROUP BY jour ORDER BY cnt DESC LIMIT 1").get();
    if (weekdays) insights.push({
      type: 'info', icon: 'calendar',
      title: `Jour le plus fréquenté: ${weekdays.jour}`,
      detail: `${weekdays.cnt} réservations sur les 60 derniers jours`,
      action: 'Proposer des promotions les jours creux'
    });

    // Today summary
    const todayAccess = db.prepare("SELECT COUNT(*) as n FROM acces_journee WHERE access_date=?").get(today).n;
    const todayRes = db.prepare("SELECT COUNT(*) as n FROM reservations WHERE date_reservation=? AND status!='annulée'").get(today).n;
    if (todayAccess > 0 || todayRes > 0) {
      insights.push({
        type: 'success', icon: 'calendar',
        title: `Aujourd'hui: ${todayAccess} accès + ${todayRes} réservation(s)`,
        detail: `Journée en cours — restez attentif aux besoins des visiteurs`,
        action: 'Vérifier la disponibilité des salles'
      });
    }

    return { success: true, insights };
  } catch (e) { return { success: false, insights: [], message: e.message }; }
});

// ── SETTINGS
ipcMain.handle('settings:get', async () => Object.fromEntries(db.prepare('SELECT key,value FROM settings').all().map(r => [r.key, r.value])));
ipcMain.handle('settings:set', async (_, data) => {
  const u = db.prepare("INSERT OR REPLACE INTO settings (key,value,updated_at) VALUES(?,?,datetime('now'))");
  db.transaction(entries => { for (const [k, v] of entries) u.run(k, String(v)); })(Object.entries(data));
  return { success: true };
});

// ── DB & APP
ipcMain.handle('db:getConfig', async () => {
  try {
    if (fs.existsSync(configPath)) return JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return { sharedDbPath: null, currentPath: dbPath };
  } catch (e) { return { sharedDbPath: null, currentPath: dbPath }; }
});
ipcMain.handle('db:setConfig', async (_, config) => {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    return { success: true, message: 'Config sauvegardée. Redémarrez l\'app.' };
  } catch (e) { return { success: false, message: e.message }; }
});

ipcMain.handle('app:info', async () => ({ version: app.getVersion(), platform: process.platform, dataDir, dbPath, photosDir, exportsDir }));
ipcMain.handle('app:openDataDir', async () => shell.openPath(dataDir));
ipcMain.handle('app:minimize', () => mainWindow.minimize());
ipcMain.handle('app:maximize', () => { if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize(); });
ipcMain.handle('app:close', () => mainWindow.close());
ipcMain.handle('app:toggleFullscreen', () => { mainWindow.setFullScreen(!mainWindow.isFullScreen()); return mainWindow.isFullScreen(); });

// ── ACTIVITY LOG
ipcMain.handle('activity:list', async (_, opts = {}) => {
  let q = "SELECT al.*,u.nom as user_nom,u.prenom as user_prenom FROM activity_log al LEFT JOIN users u ON al.user_id=u.id";
  if (opts.entityType) return db.prepare(q + " WHERE al.entity_type=? ORDER BY al.created_at DESC LIMIT 100").all(opts.entityType);
  return db.prepare(q + " ORDER BY al.created_at DESC LIMIT 200").all();
});

require('./api-bridge');
require('./ipc-backend');