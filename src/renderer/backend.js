// ─── Chaghaf ERP · Backend Integration UI ────────────────────────
// Drop this file in src/renderer/ and add:
//   <script src="backend.js"></script>
// at the BOTTOM of index.html (after app.js)
//
// Also add to index.html nav:
//   <a class="nav-item admin-only" data-page="backend-live">  Live Monitor  </a>
//   <a class="nav-item admin-only" data-page="backend-reservations"> Réservations API </a>
//   <a class="nav-item admin-only" data-page="catalog">       Catalogue     </a>
//   <a class="nav-item admin-only" data-page="qr-monitor">    QR Monitor    </a>
//   <a class="nav-item admin-only" data-page="messaging">     Messagerie    </a>
//   <a class="nav-item admin-only" data-page="backend-clients">Clients API  </a>
//   <a class="nav-item admin-only" data-page="backend-settings">Connexion API</a>
'use strict';

// ── Helpers (shared with app.js) ─────────────────────────────────
const bfmt  = n => Number(n||0).toLocaleString('fr-MA',{maximumFractionDigits:0})+' MAD';
const besc  = s => s ? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') : '';
const bdate = d => d ? new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
const bdtm  = d => d ? new Date(d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}) : '—';

// SSE status indicator (top right)
let _sseConnected = false;
if (window.api) {
  window.api.backend.onSseStatus(data => {
    _sseConnected = data.connected;
    const el = document.getElementById('sse-indicator');
    if (el) {
      el.className = 'sse-dot ' + (data.connected ? 'sse-dot-on' : 'sse-dot-off');
      el.title = data.connected ? 'Backend connecté (temps réel)' : 'Backend déconnecté';
    }
  });
}

// ══════════════════════════════════════════════════════════════════
// BACKEND SETTINGS — configure & connect
// ══════════════════════════════════════════════════════════════════
async function renderBackendSettings(el) {
  const status = await window.api.backend.status();
  const saved  = (() => { try { return JSON.parse(localStorage.getItem('chaghaf-backend') || '{}'); } catch { return {}; } })();

  el.innerHTML = `<div class="page">
    <div class="page-header"><div class="page-title">Connexion Backend API</div></div>
    <div class="backend-connect-grid">
      <div class="card">
        <div class="card-title" style="margin-bottom:16px">⚙️ Configuration</div>
        <div class="form-group"><label class="form-label">URL du backend</label>
          <input id="bs-url" class="form-input" placeholder="http://localhost:8080" value="${besc(saved.url || '')}"/></div>
        <div class="form-group"><label class="form-label">Email admin</label>
          <input id="bs-email" type="email" class="form-input" value="${besc(saved.email || '')}"/></div>
        <div class="form-group"><label class="form-label">Mot de passe</label>
          <input id="bs-pwd" type="password" class="form-input"/></div>
        <div class="flex gap-2">
          <button class="btn btn-primary" id="bs-connect-btn">🔗 Connecter</button>
          ${status.connected ? '<button class="btn btn-danger" id="bs-disconnect-btn">Déconnecter</button>' : ''}
        </div>
        <div id="bs-msg" style="margin-top:12px"></div>
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:16px">📊 Statut</div>
        <div class="settings-row"><div class="settings-label">Backend</div>
          <div>${status.connected ? '<span class="badge badge-success">Connecté</span>' : '<span class="badge badge-danger">Déconnecté</span>'}</div></div>
        <div class="settings-row"><div class="settings-label">SSE Temps réel</div>
          <div>${status.sseRunning ? '<span class="badge badge-success">Actif</span>' : '<span class="badge badge-muted">Inactif</span>'}</div></div>
        <div class="settings-row"><div class="settings-label">URL</div>
          <div class="text-sm text-muted">${besc(status.baseUrl || '—')}</div></div>
        ${status.connected ? `<div class="settings-row"><div class="settings-label">Clients ERP connectés</div>
          <div id="sse-count" class="fw-700">…</div></div>` : ''}
      </div>
    </div>
  </div>`;

  if (status.connected) {
    window.api.backend.status().then(s => {
      const el2 = document.getElementById('sse-count');
      if (el2) el2.textContent = s.sseRunning ? '1+' : '0';
    });
  }

  document.getElementById('bs-connect-btn').addEventListener('click', async () => {
    const url   = document.getElementById('bs-url').value.trim();
    const email = document.getElementById('bs-email').value.trim();
    const pwd   = document.getElementById('bs-pwd').value;
    const msg   = document.getElementById('bs-msg');
    if (!url || !email || !pwd) { msg.innerHTML = '<span class="text-danger">Tous les champs sont requis</span>'; return; }
    msg.innerHTML = '⏳ Connexion en cours…';
    const r = await window.api.backend.connect(url, email, pwd);
    if (r.success) {
      localStorage.setItem('chaghaf-backend', JSON.stringify({ url, email }));
      msg.innerHTML = '<span class="badge badge-success">✅ Connecté !</span>';
      setTimeout(() => renderBackendSettings(el), 1000);
    } else {
      msg.innerHTML = `<span class="text-danger">❌ ${besc(r.message)}</span>`;
    }
  });

  document.getElementById('bs-disconnect-btn')?.addEventListener('click', async () => {
    await window.api.backend.disconnect();
    renderBackendSettings(el);
  });
}

// ══════════════════════════════════════════════════════════════════
// LIVE MONITOR — real-time stats + occupation
// ══════════════════════════════════════════════════════════════════
async function renderBackendLive(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">📡 Live Monitor</div>
        <div class="page-subtitle">Temps réel depuis le backend</div></div>
      <div class="page-actions">
        <div id="sse-indicator" class="sse-dot sse-dot-off" title="SSE"></div>
        <button class="btn btn-secondary" id="live-refresh">🔄 Actualiser</button>
      </div>
    </div>
    <div id="live-stats-grid" class="stats-grid"></div>
    <div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="card" id="occupation-card">
        <div class="card-header"><div class="card-title">🏢 Occupation de l'espace</div></div>
        <div id="occupation-body">Chargement…</div>
      </div>
      <div class="card" id="live-feed">
        <div class="card-header"><div class="card-title">⚡ Flux temps réel</div></div>
        <div id="live-events" class="activity-list" style="max-height:300px;overflow-y:auto">
          <div class="text-muted text-sm" style="padding:12px">En attente d'événements…</div>
        </div>
      </div>
    </div>
  </div>`;

  async function loadStats() {
    const [stats, occ] = await Promise.all([
      window.api.backend.liveStats().catch(() => null),
      window.api.backend.occupation().catch(() => null)
    ]);

    if (stats && !stats.error) {
      document.getElementById('live-stats-grid').innerHTML = `
        <div class="stat-card primary"><div class="stat-icon-box">👥</div><div class="stat-content"><div class="stat-label">Utilisateurs</div><div class="stat-value">${stats.totalUsers}</div><div class="stat-change">${stats.activeUsers} actifs</div></div></div>
        <div class="stat-card success"><div class="stat-icon-box">🎫</div><div class="stat-content"><div class="stat-label">Abonnements actifs</div><div class="stat-value">${stats.activeSubscriptions}</div></div></div>
        <div class="stat-card info"><div class="stat-icon-box">📅</div><div class="stat-content"><div class="stat-label">Réservations aujourd'hui</div><div class="stat-value">${stats.todayReservations}</div></div></div>
        <div class="stat-card"><div class="stat-icon-box">📱</div><div class="stat-content"><div class="stat-label">ERP connectés</div><div class="stat-value">${stats.connectedErpClients}</div><div class="stat-change">Sessions actives</div></div></div>
      `;
    } else {
      document.getElementById('live-stats-grid').innerHTML = `<div class="text-muted" style="padding:20px">⚠️ Backend non connecté — <button class="btn btn-sm btn-primary" onclick="navigateTo('backend-settings')">Configurer</button></div>`;
    }

    if (occ && !occ.error) {
      const pctColor = occ.occupationPercent >= 80 ? 'var(--danger)' : occ.occupationPercent >= 50 ? 'var(--warning)' : 'var(--success)';
      document.getElementById('occupation-body').innerHTML = `
        <div style="text-align:center;padding:12px 0">
          <div class="occupation-ring" style="position:relative;width:120px;height:120px;margin:0 auto">
            <svg viewBox="0 0 36 36" style="width:120px;height:120px;transform:rotate(-90deg)">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--border)" stroke-width="3"/>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="${pctColor}" stroke-width="3"
                stroke-dasharray="${occ.occupationPercent} ${100-occ.occupationPercent}" stroke-linecap="round"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column">
              <div style="font-size:22px;font-weight:900;color:${pctColor}">${occ.occupationPercent}%</div>
            </div>
          </div>
          <div style="margin-top:12px;color:var(--text-muted)">${occ.currentOccupied} / ${occ.totalCapacity} places</div>
        </div>
        <div style="display:grid;gap:8px;margin-top:8px">
          ${(occ.rooms || []).map(r => `
            <div class="activity-item">
              <span style="font-size:18px">${r.emoji}</span>
              <div class="activity-text"><div class="activity-name">${besc(r.salleName)}</div>
                <div class="activity-detail">${r.capacity}</div></div>
              <span class="badge ${r.reservationsToday > 0 ? 'badge-warning' : 'badge-success'}">${r.reservationsToday > 0 ? '📍 Réservée' : '✅ Libre'}</span>
            </div>`).join('')}
        </div>`;
    }
  }

  loadStats();
  document.getElementById('live-refresh').addEventListener('click', loadStats);

  // Auto-refresh every 30 seconds
  const autoRefresh = setInterval(loadStats, 30000);

  // Listen to real-time SSE events
  function addLiveEvent(icon, text, detail) {
    const feed = document.getElementById('live-events');
    if (!feed) { clearInterval(autoRefresh); return; }
    const item = document.createElement('div');
    item.className = 'activity-item live-flash';
    item.innerHTML = `<span style="font-size:20px">${icon}</span>
      <div class="activity-text"><div class="activity-name">${besc(text)}</div>
        <div class="activity-detail">${besc(detail)}</div></div>
      <div class="activity-time">${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div>`;
    feed.prepend(item);
    // Keep only last 50 events
    while (feed.children.length > 50) feed.lastChild.remove();
  }

  window.api.backend.onQrScan(d => {
    addLiveEvent(d.valid ? '✅' : '❌', d.memberName || 'Inconnu', d.message || '');
    if (d.valid) loadStats();
  });
  window.api.backend.onNotification(d => addLiveEvent('🔔', d.title, d.body));
  window.api.backend.onAdminPost(d   => addLiveEvent('📢', 'Admin Post', d.content?.substring(0,60) || ''));
  window.api.backend.onReservation(d => { addLiveEvent('📅', 'Nouvelle réservation', d.salleName || ''); loadStats(); });

  // Cleanup on navigation
  const origNav = window.navigateTo;
  window.navigateTo = function(page) {
    clearInterval(autoRefresh);
    window.api.backend.removeSseListeners();
    window.navigateTo = origNav;
    origNav(page);
  };
}

// ══════════════════════════════════════════════════════════════════
// BACKEND RESERVATIONS — filterable list from API
// ══════════════════════════════════════════════════════════════════
async function renderBackendReservations(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header"><div class="page-title">📅 Réservations (API)</div></div>
    <div class="card" style="margin-bottom:16px;padding:14px">
      <div class="flex gap-2 flex-wrap items-center">
        <input type="date" id="br-date" class="form-input" style="width:160px"/>
        <select id="br-status" class="form-select" style="width:150px">
          <option value="">Tous statuts</option>
          <option value="CONFIRMED">Confirmée</option>
          <option value="CANCELLED">Annulée</option>
        </select>
        <select id="br-salle" class="form-select" style="width:160px">
          <option value="">Toutes salles</option>
          <option value="s1">Salle de Réunion</option>
          <option value="s2">Salle Photo</option>
          <option value="s3">Studio Podcast</option>
        </select>
        <button class="btn btn-primary" id="br-search">🔍 Filtrer</button>
        <button class="btn btn-secondary" id="br-clear">Effacer</button>
      </div>
    </div>
    <div class="table-container"><table><thead><tr>
      <th>Membre</th><th>Salle</th><th>Date</th><th>Durée</th><th>Prix</th><th>Statut</th>
    </tr></thead><tbody id="br-tbody"><tr><td colspan="6"><div class="empty-state">Cliquez sur Filtrer</div></td></tr></tbody></table></div>
  </div>`;

  async function load() {
    const filters = {
      date:    document.getElementById('br-date').value || undefined,
      status:  document.getElementById('br-status').value || undefined,
      salleId: document.getElementById('br-salle').value || undefined
    };
    const tbody = document.getElementById('br-tbody');
    tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">⏳ Chargement…</div></td></tr>';
    const data = await window.api.backend.reservations(filters);
    if (data.error) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state text-danger">❌ ${besc(data.error)}</div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.length ? data.map(r => `<tr>
      <td><div class="fw-700">${besc(r.userName)}</div><div class="text-sm text-muted">#${r.userId}</div></td>
      <td>${besc(r.salleName)}</td>
      <td>${bdate(r.reservationDate)}</td>
      <td><span class="badge ${r.duration === 'HALF_DAY' ? 'badge-info' : 'badge-primary'}">${r.duration === 'HALF_DAY' ? '½ Journée' : 'Journée'}</span></td>
      <td class="fw-700">${bfmt(r.price)}</td>
      <td><span class="badge ${r.status === 'CONFIRMED' ? 'badge-success' : r.status === 'CANCELLED' ? 'badge-danger' : 'badge-muted'}">${r.status}</span></td>
    </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">Aucune réservation</div></td></tr>';
  }

  document.getElementById('br-search').addEventListener('click', load);
  document.getElementById('br-clear').addEventListener('click', () => {
    ['br-date','br-status','br-salle'].forEach(id => document.getElementById(id).value = '');
    load();
  });
  load();
}

// ══════════════════════════════════════════════════════════════════
// CATALOG — Boissons & Snacks with images
// ══════════════════════════════════════════════════════════════════
async function renderCatalog(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">🍽️ Catalogue</div><div class="page-subtitle">Boissons & Snacks</div></div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="cat-filter-boisson">☕ Boissons</button>
        <button class="btn btn-secondary" id="cat-filter-snack">🍿 Snacks</button>
        <button class="btn btn-secondary" id="cat-filter-all">Tout</button>
        <button class="btn btn-primary" id="cat-add">+ Ajouter</button>
      </div>
    </div>
    <div id="cat-grid" class="catalog-grid">
      <div class="empty-state">⏳ Chargement du catalogue…</div>
    </div>
  </div>`;

  let currentType = null;

  async function loadCatalog() {
    const grid  = document.getElementById('cat-grid');
    grid.innerHTML = '<div class="empty-state">⏳ Chargement…</div>';
    const items = await window.api.backend.catalog.list(currentType);
    if (items.error) {
      grid.innerHTML = `<div class="empty-state text-danger">❌ ${besc(items.error)}<br><button class="btn btn-sm btn-primary" style="margin-top:8px" onclick="navigateTo('backend-settings')">Configurer le backend</button></div>`;
      return;
    }
    if (!items.length) { grid.innerHTML = '<div class="empty-state">Aucun article</div>'; return; }

    grid.innerHTML = items.map(item => `
      <div class="catalog-card ${!item.available ? 'catalog-unavailable' : ''}">
        <div class="catalog-img-wrap">
          ${item.imageBase64
            ? `<img src="data:${item.imageMimeType || 'image/jpeg'};base64,${item.imageBase64}" class="catalog-img" onclick="showCatalogImageLightbox('${item.imageMimeType}','${item.imageBase64}')"/>`
            : `<div class="catalog-img-placeholder">${item.emoji || (item.type === 'BOISSON' ? '☕' : '🍿')}</div>`}
          <span class="catalog-type-badge ${item.type === 'BOISSON' ? 'badge-info' : 'badge-warning'}">${item.type}</span>
        </div>
        <div class="catalog-body">
          <div class="catalog-name">${besc(item.name)}</div>
          <div class="catalog-desc">${besc(item.description || '')}</div>
          <div class="catalog-price">${bfmt(item.price)}</div>
          ${item.type === 'SNACK' ? `<div class="catalog-stock ${item.stockQuantity <= 5 ? 'stock-low' : ''}">Stock: ${item.stockQuantity}</div>` : ''}
        </div>
        <div class="catalog-actions">
          <button class="btn btn-sm btn-secondary" onclick="editCatalogItem(${item.id})">✏️</button>
          <button class="btn btn-sm ${item.available ? 'btn-warning' : 'btn-success'}" onclick="toggleCatalogItem(${item.id})" title="${item.available ? 'Désactiver' : 'Activer'}">${item.available ? '👁️' : '🚫'}</button>
          ${item.type === 'SNACK' ? `<button class="btn btn-sm btn-info" onclick="adjustStock(${item.id}, '${besc(item.name)}')" title="Ajuster stock">📦</button>` : ''}
          <button class="btn btn-sm btn-danger" onclick="deleteCatalogItem(${item.id}, '${besc(item.name)}')">🗑️</button>
        </div>
      </div>`).join('');
  }

  document.getElementById('cat-filter-boisson').addEventListener('click', () => { currentType = 'BOISSON'; loadCatalog(); });
  document.getElementById('cat-filter-snack').addEventListener('click',   () => { currentType = 'SNACK';   loadCatalog(); });
  document.getElementById('cat-filter-all').addEventListener('click',     () => { currentType = null;      loadCatalog(); });
  document.getElementById('cat-add').addEventListener('click', () => showCatalogModal(null, loadCatalog));

  window.editCatalogItem    = async (id) => {
    const items = await window.api.backend.catalog.list();
    const item  = (items.error ? [] : items).find(i => i.id === id);
    if (item) showCatalogModal(item, loadCatalog);
  };
  window.toggleCatalogItem  = async (id) => {
    const r = await window.api.backend.catalog.toggle(id);
    if (r.error) alert(r.error); else loadCatalog();
  };
  window.deleteCatalogItem  = async (id, name) => {
    if (!confirm(`Supprimer "${name}" ?`)) return;
    const r = await window.api.backend.catalog.delete(id);
    if (r.error) alert(r.error); else loadCatalog();
  };
  window.adjustStock = (id, name) => {
    openModal('Ajuster le stock : ' + name, `
      <div class="form-group"><label class="form-label">Variation (+ entrée, - sortie)</label>
        <input id="stock-delta" type="number" class="form-input" value="0"/></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" id="stock-save-btn">Enregistrer</button>
      </div>`);
    document.getElementById('stock-save-btn').addEventListener('click', async () => {
      const delta = parseInt(document.getElementById('stock-delta').value) || 0;
      const r = await window.api.backend.catalog.stock(id, delta);
      if (r.error) { alert(r.error); return; }
      closeModal(); loadCatalog();
    });
  };
  window.showCatalogImageLightbox = (mime, b64) => showPhotoLightbox(`data:${mime};base64,${b64}`);

  // Reload on catalog SSE event
  window.api.backend.onCatalog(() => loadCatalog());

  loadCatalog();
}

function showCatalogModal(item, onSaved) {
  const isEdit = !!item;
  let photoB64 = null, photoMime = null;

  openModal(isEdit ? 'Modifier article' : 'Nouvel article', `
    <div style="text-align:center;margin-bottom:14px">
      <div class="avatar avatar-xl catalog-photo-preview" id="cat-img-prev" style="width:80px;height:80px;font-size:32px;cursor:pointer;margin:0 auto;background-size:cover;background-position:center;border:2px dashed var(--border)"
        ${isEdit && item.imageBase64 ? `style="background-image:url(data:${item.imageMimeType};base64,${item.imageBase64});background-size:cover;color:transparent;width:80px;height:80px"` : ''}>
        ${isEdit && item.imageBase64 ? '' : (item?.emoji || '📷')}
      </div>
      <input type="file" id="cat-img-input" accept="image/*" style="display:none"/>
      <div class="text-muted text-sm" style="margin-top:4px">Cliquer pour photo</div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Type *</label>
        <select id="cat-type" class="form-select">
          <option value="BOISSON" ${isEdit && item.type==='BOISSON'?'selected':''}>☕ Boisson</option>
          <option value="SNACK"   ${isEdit && item.type==='SNACK'  ?'selected':''}>🍿 Snack</option>
        </select></div>
      <div class="form-group"><label class="form-label">Emoji</label>
        <input id="cat-emoji" class="form-input" style="width:70px" value="${besc(item?.emoji||'')}"/></div>
    </div>
    <div class="form-group"><label class="form-label">Nom *</label>
      <input id="cat-name" class="form-input" value="${besc(item?.name||'')}"/></div>
    <div class="form-group"><label class="form-label">Description</label>
      <input id="cat-desc" class="form-input" value="${besc(item?.description||'')}"/></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Prix (MAD) *</label>
        <input id="cat-price" type="number" step="0.5" class="form-input" value="${item?.price||0}"/></div>
      <div class="form-group"><label class="form-label">Catégorie</label>
        <input id="cat-category" class="form-input" placeholder="ex: Chaude, Sucré…" value="${besc(item?.category||'')}"/></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Stock initial</label>
        <input id="cat-stock" type="number" class="form-input" value="${item?.stockQuantity||0}"/></div>
      <div class="form-group"><label class="form-label">Disponible</label>
        <select id="cat-avail" class="form-select">
          <option value="true"  ${!isEdit || item?.available ? 'selected':''}>Oui</option>
          <option value="false" ${isEdit && !item?.available ? 'selected':''}>Non</option>
        </select></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
      <button class="btn btn-primary" id="cat-save-btn">${isEdit ? 'Enregistrer' : 'Créer'}</button>
    </div>`, 'modal-lg');

  const prev = document.getElementById('cat-img-prev');
  document.getElementById('cat-img-input').addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const [header, b64] = ev.target.result.split(',');
      photoB64  = b64;
      photoMime = file.type;
      prev.style.backgroundImage = `url(${ev.target.result})`;
      prev.style.color = 'transparent';
      prev.textContent = '';
    };
    reader.readAsDataURL(file);
  });
  prev.addEventListener('click', () => document.getElementById('cat-img-input').click());

  document.getElementById('cat-save-btn').addEventListener('click', async () => {
    const data = {
      type:          document.getElementById('cat-type').value,
      name:          document.getElementById('cat-name').value.trim(),
      description:   document.getElementById('cat-desc').value.trim(),
      price:         parseFloat(document.getElementById('cat-price').value) || 0,
      emoji:         document.getElementById('cat-emoji').value.trim(),
      category:      document.getElementById('cat-category').value.trim(),
      stockQuantity: parseInt(document.getElementById('cat-stock').value) || 0,
      available:     document.getElementById('cat-avail').value === 'true',
    };
    if (!data.name) { alert('Nom requis'); return; }
    if (photoB64)   { data.imageBase64 = photoB64; data.imageMimeType = photoMime; }

    const r = isEdit
      ? await window.api.backend.catalog.update(item.id, data)
      : await window.api.backend.catalog.create(data);

    if (r.error) { alert(r.error); return; }
    closeModal();
    if (onSaved) onSaved();
  });
}

// ══════════════════════════════════════════════════════════════════
// QR MONITOR — real-time scan events
// ══════════════════════════════════════════════════════════════════
async function renderQrMonitor(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">📷 QR Monitor</div>
        <div class="page-subtitle">Validation en temps réel</div></div>
      <div class="page-actions">
        <div id="sse-indicator" class="sse-dot sse-dot-off"></div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <!-- Manual validation -->
      <div class="card">
        <div class="card-title" style="margin-bottom:14px">🔍 Valider un QR manuellement</div>
        <div class="form-group"><label class="form-label">Token QR</label>
          <input id="qr-token-input" class="form-input" placeholder="Scanner ou coller le token QR"/></div>
        <button class="btn btn-primary btn-full" id="qr-validate-btn">✅ Valider</button>
        <div id="qr-result" style="margin-top:14px"></div>
      </div>
      <!-- Live feed -->
      <div class="card">
        <div class="card-title" style="margin-bottom:10px">⚡ Scans en direct</div>
        <div id="qr-feed" style="max-height:400px;overflow-y:auto">
          <div class="text-muted text-sm" style="padding:12px">En attente de scans…</div>
        </div>
      </div>
    </div>
  </div>`;

  document.getElementById('qr-validate-btn').addEventListener('click', async () => {
    const token = document.getElementById('qr-token-input').value.trim();
    if (!token) return;
    const r = await window.api.backend.qr.validate(token);
    renderQrResult(r);
  });

  document.getElementById('qr-token-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('qr-validate-btn').click();
  });

  function renderQrResult(r) {
    const el = document.getElementById('qr-result');
    if (!r || r.error) {
      el.innerHTML = `<div class="qr-result qr-fail">❌ ${besc(r?.error || 'Erreur')}</div>`;
      return;
    }
    el.innerHTML = `<div class="qr-result ${r.valid ? (r.alreadyUsed ? 'qr-warn' : 'qr-ok') : 'qr-fail'}">
      <div class="qr-result-icon">${r.valid ? (r.alreadyUsed ? '⚠️' : '✅') : '❌'}</div>
      <div class="qr-result-body">
        <div class="qr-result-name">${besc(r.memberName || 'Inconnu')}</div>
        <div class="qr-result-detail">${besc(r.message)}</div>
        ${r.accessType ? `<div class="text-sm text-muted">${r.accessType} · ${r.accessDate || ''}</div>` : ''}
      </div>
    </div>`;
  }

  function addFeedItem(r) {
    const feed = document.getElementById('qr-feed');
    if (!feed) return;
    if (feed.querySelector('.text-muted')) feed.innerHTML = '';
    const item = document.createElement('div');
    item.className = `qr-feed-item ${r.valid ? (r.alreadyUsed ? 'qr-warn' : 'qr-ok') : 'qr-fail'}`;
    item.innerHTML = `<span class="qr-feed-icon">${r.valid ? (r.alreadyUsed ? '⚠️' : '✅') : '❌'}</span>
      <div style="flex:1;min-width:0">
        <div class="fw-700 text-sm">${besc(r.memberName || 'Inconnu')}</div>
        <div class="text-sm text-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${besc(r.message)}</div>
      </div>
      <div class="text-sm text-muted">${new Date().toLocaleTimeString('fr-FR')}</div>`;
    feed.prepend(item);
    while (feed.children.length > 30) feed.lastChild.remove();
    // If this came from SSE, also populate the manual result area
    renderQrResult(r);
  }

  window.api.backend.onQrScan(addFeedItem);
}

// ══════════════════════════════════════════════════════════════════
// MESSAGING — send notifications to users
// ══════════════════════════════════════════════════════════════════
async function renderMessaging(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header"><div class="page-title">💬 Messagerie Admin</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <!-- Direct message -->
      <div class="card">
        <div class="card-title" style="margin-bottom:14px">📩 Message à un utilisateur</div>
        <div class="form-group"><label class="form-label">Destinataire</label>
          <input id="msg-search" class="form-input" placeholder="Rechercher par email ou nom"/>
          <div id="msg-search-res" style="margin-top:6px"></div>
          <div id="msg-target-badge" style="margin-top:6px"></div>
        </div>
        <div class="form-group"><label class="form-label">Titre *</label>
          <input id="msg-title" class="form-input" placeholder="Titre de la notification"/></div>
        <div class="form-group"><label class="form-label">Message *</label>
          <textarea id="msg-body" class="form-textarea" placeholder="Votre message…" style="min-height:80px"></textarea></div>
        <button class="btn btn-primary btn-full" id="msg-send-btn">📤 Envoyer</button>
        <div id="msg-result" style="margin-top:10px"></div>
      </div>
      <!-- Broadcast -->
      <div class="card">
        <div class="card-title" style="margin-bottom:14px">📢 Broadcast (tous les utilisateurs)</div>
        <div class="form-group"><label class="form-label">Titre *</label>
          <input id="bc-title" class="form-input" placeholder="Titre"/></div>
        <div class="form-group"><label class="form-label">Message *</label>
          <textarea id="bc-body" class="form-textarea" style="min-height:80px" placeholder="Message à tous…"></textarea></div>
        <button class="btn btn-warning btn-full" id="bc-send-btn">📣 Envoyer à tous</button>
        <div id="bc-result" style="margin-top:10px"></div>
      </div>
    </div>
    <!-- Admin Post with notification -->
    <div class="card" style="margin-top:16px">
      <div class="card-title" style="margin-bottom:14px">📝 Publier un post + notifier</div>
      <div class="form-group"><label class="form-label">Contenu du post</label>
        <textarea id="post-content" class="form-textarea" style="min-height:100px" placeholder="Actualité, annonce, événement…"></textarea></div>
      <div class="flex gap-3 items-center">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="post-notify" checked/>
          <span class="text-sm">Notifier tous les utilisateurs</span>
        </label>
        <button class="btn btn-primary" id="post-create-btn">🚀 Publier</button>
      </div>
      <div id="post-result" style="margin-top:10px"></div>
    </div>
  </div>`;

  let targetUserId = null;

  // Client search for direct message
  document.getElementById('msg-search').addEventListener('input', async e => {
    const q = e.target.value.trim();
    if (q.length < 2) { document.getElementById('msg-search-res').innerHTML = ''; return; }
    const clients = await window.api.backend.clients.list().catch(() => []);
    const filtered = Array.isArray(clients) ? clients.filter(c =>
      c.fullName?.toLowerCase().includes(q.toLowerCase()) ||
      c.email?.toLowerCase().includes(q.toLowerCase())
    ).slice(0, 6) : [];
    document.getElementById('msg-search-res').innerHTML = filtered.map(c =>
      `<div class="search-result-item" onclick="selectMsgTarget(${c.id},'${besc(c.fullName || c.email)}')">
        <div class="avatar avatar-sm">${besc((c.fullName||'?').charAt(0))}</div>
        <div><div class="fw-700 text-sm">${besc(c.fullName)}</div><div class="text-muted text-sm">${besc(c.email)}</div></div>
      </div>`).join('') || '<div class="text-muted text-sm" style="padding:8px">Aucun résultat</div>';
  });

  window.selectMsgTarget = (id, name) => {
    targetUserId = id;
    document.getElementById('msg-search').value = '';
    document.getElementById('msg-search-res').innerHTML = '';
    document.getElementById('msg-target-badge').innerHTML = `<span class="badge badge-primary">✓ ${besc(name)}</span>`;
  };

  document.getElementById('msg-send-btn').addEventListener('click', async () => {
    const title = document.getElementById('msg-title').value.trim();
    const body  = document.getElementById('msg-body').value.trim();
    const res   = document.getElementById('msg-result');
    if (!targetUserId) { res.innerHTML = '<span class="text-danger">Sélectionnez un destinataire</span>'; return; }
    if (!title || !body) { res.innerHTML = '<span class="text-danger">Titre et message requis</span>'; return; }
    const r = await window.api.backend.message.send({ targetUserId, title, body, type: 'SYSTEM' });
    res.innerHTML = r.error
      ? `<span class="badge badge-danger">❌ ${besc(r.error)}</span>`
      : `<span class="badge badge-success">✅ Message envoyé</span>`;
  });

  document.getElementById('bc-send-btn').addEventListener('click', async () => {
    const title = document.getElementById('bc-title').value.trim();
    const body  = document.getElementById('bc-body').value.trim();
    const res   = document.getElementById('bc-result');
    if (!title || !body) { res.innerHTML = '<span class="text-danger">Titre et message requis</span>'; return; }
    if (!confirm(`Envoyer "${title}" à TOUS les utilisateurs ?`)) return;
    const r = await window.api.backend.message.broadcast({ title, body, type: 'SYSTEM' });
    res.innerHTML = r.error
      ? `<span class="badge badge-danger">❌ ${besc(r.error)}</span>`
      : `<span class="badge badge-success">✅ Broadcast envoyé</span>`;
  });

  document.getElementById('post-create-btn').addEventListener('click', async () => {
    const content   = document.getElementById('post-content').value.trim();
    const notifyAll = document.getElementById('post-notify').checked;
    const res       = document.getElementById('post-result');
    if (!content) { res.innerHTML = '<span class="text-danger">Contenu requis</span>'; return; }
    const r = await window.api.backend.post.create({ content, notifyAll });
    res.innerHTML = r.error
      ? `<span class="badge badge-danger">❌ ${besc(r.error)}</span>`
      : `<span class="badge badge-success">✅ Post publié${notifyAll ? ' + notifications envoyées' : ''}</span>`;
    if (!r.error) document.getElementById('post-content').value = '';
  });
}

// ══════════════════════════════════════════════════════════════════
// BACKEND CLIENTS — manage users from the mobile app
// ══════════════════════════════════════════════════════════════════
async function renderBackendClients(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">👥 Clients (API Backend)</div></div>
      <div class="page-actions"><input type="text" id="bc-search-input" class="search-input" placeholder="Filtrer…"/></div>
    </div>
    <div class="table-container">
      <table><thead><tr><th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Abonnement</th><th>Statut</th><th>Actions</th></tr></thead>
      <tbody id="bc-tbody"><tr><td colspan="6"><div class="empty-state">⏳ Chargement…</div></td></tr></tbody>
    </table></div>
  </div>`;

  let allClients = [];

  function renderRows(list) {
    document.getElementById('bc-tbody').innerHTML = list.length
      ? list.map(c => `<tr>
          <td><div class="member-cell">
            <div class="avatar">${besc((c.fullName||'?').charAt(0).toUpperCase())}</div>
            <div class="member-cell-info"><div class="name">${besc(c.fullName)}</div><div class="sub">#${c.id}</div></div>
          </div></td>
          <td>${besc(c.email)}</td>
          <td><span class="badge ${c.role === 'ADMIN' ? 'badge-danger' : 'badge-muted'}">${c.role}</span></td>
          <td>${c.activeSubscription
            ? `<span class="badge badge-success">${c.activeSubscription.packType} · ${c.activeSubscription.daysLeft}j</span>`
            : '<span class="badge badge-muted">Aucun</span>'}</td>
          <td><span class="badge ${c.active ? 'badge-success' : 'badge-danger'}">${c.active ? 'Actif' : 'Inactif'}</span></td>
          <td><div class="flex gap-2">
            <button class="btn btn-sm btn-secondary" onclick="viewBackendClient(${c.id})">Voir</button>
            <button class="btn btn-sm btn-primary" onclick="editBackendClient(${c.id})">✏️</button>
            <button class="btn btn-sm btn-warning" onclick="sendToClient(${c.id},'${besc(c.fullName)}')">💬</button>
          </div></td>
        </tr>`).join('')
      : '<tr><td colspan="6"><div class="empty-state">Aucun client</div></td></tr>';
  }

  async function load() {
    const data = await window.api.backend.clients.list();
    allClients = Array.isArray(data) ? data : [];
    renderRows(allClients);
  }

  document.getElementById('bc-search-input').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderRows(allClients.filter(c =>
      c.fullName?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q)
    ));
  });

  window.viewBackendClient = async (id) => {
    const c = await window.api.backend.clients.get(id);
    if (c.error) { alert(c.error); return; }
    openModal(c.fullName, `
      <div class="profile-header">
        <div class="avatar avatar-lg">${besc((c.fullName||'?').charAt(0))}</div>
        <div class="profile-info"><div class="name">${besc(c.fullName)}</div>
          <div class="sub">${besc(c.email)} · ${besc(c.phone||'—')}</div>
          <div style="margin-top:6px"><span class="badge ${c.active?'badge-success':'badge-danger'}">${c.active?'Actif':'Inactif'}</span></div>
        </div>
      </div>
      <div class="settings-row"><div class="settings-label">Rôle</div><div>${besc(c.role)}</div></div>
      <div class="settings-row"><div class="settings-label">Membre depuis</div><div>${besc(c.memberSince)}</div></div>
      <div class="settings-row"><div class="settings-label">FCM Token</div><div>${c.hasFcmToken?'✅ Configuré':'❌ Aucun'}</div></div>
      ${c.activeSubscription
        ? `<div class="card" style="margin-top:14px;padding:12px">
             <div class="card-title" style="margin-bottom:8px">Abonnement actif</div>
             <div class="settings-row"><div class="settings-label">Pack</div><div class="fw-700">${c.activeSubscription.packType}</div></div>
             <div class="settings-row"><div class="settings-label">Expire</div><div>${c.activeSubscription.endDate} (${c.activeSubscription.daysLeft}j)</div></div>
           </div>`
        : '<div class="text-muted text-sm" style="margin-top:10px">Aucun abonnement actif</div>'}
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
        <button class="btn btn-primary" onclick="closeModal();editBackendClient(${c.id})">Modifier</button>
      </div>`);
  };

  window.editBackendClient = async (id) => {
    const c = await window.api.backend.clients.get(id);
    if (c.error) { alert(c.error); return; }
    openModal('Modifier : ' + c.fullName, `
      <div class="form-group"><label class="form-label">Nom complet</label>
        <input id="bc-fullname" class="form-input" value="${besc(c.fullName)}"/></div>
      <div class="form-group"><label class="form-label">Téléphone</label>
        <input id="bc-phone" class="form-input" value="${besc(c.phone||'')}"/></div>
      <div class="form-group"><label class="form-label">Statut</label>
        <select id="bc-active" class="form-select">
          <option value="true"  ${c.active?'selected':''}>Actif</option>
          <option value="false" ${!c.active?'selected':''}>Inactif</option>
        </select></div>
      <hr style="margin:12px 0;border-color:var(--border)"/>
      <div class="form-group"><label class="form-label">Nouveau mot de passe (laisser vide = pas de changement)</label>
        <input id="bc-newpwd" type="password" class="form-input" placeholder="Min 6 caractères"/></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" id="bc-edit-save">Enregistrer</button>
      </div>`);
    document.getElementById('bc-edit-save').addEventListener('click', async () => {
      const data = {
        fullName: document.getElementById('bc-fullname').value.trim(),
        phone:    document.getElementById('bc-phone').value.trim() || null,
        active:   document.getElementById('bc-active').value === 'true',
      };
      const newPwd = document.getElementById('bc-newpwd').value;
      if (newPwd) data.newPassword = newPwd;
      const r = await window.api.backend.clients.update(id, data);
      if (r.error) { alert(r.error); return; }
      closeModal();
      load();
    });
  };

  window.sendToClient = (id, name) => {
    navigateTo('messaging');
    setTimeout(() => { window.selectMsgTarget && window.selectMsgTarget(id, name); }, 200);
  };

  load();
}

// ══════════════════════════════════════════════════════════════════
// PRESENCE LIVE — QR check-in à afficher pour les utilisateurs
// ══════════════════════════════════════════════════════════════════
async function renderPresenceLive(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">📍 Présence Live</div>
        <div class="page-subtitle">QR code de check-in et occupation temps réel</div></div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="pl-refresh">↻ Actualiser</button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <!-- QR Code à scanner par les utilisateurs -->
      <div class="card" style="text-align:center">
        <div class="card-title" style="margin-bottom:14px">📲 QR Check-in</div>
        <div class="text-sm text-muted" style="margin-bottom:14px">
          Les membres scannent ce code à l'entrée pour s'enregistrer dans l'espace.
        </div>
        <div id="pl-qr" style="display:flex;justify-content:center;align-items:center;min-height:280px;background:#fff;border-radius:12px;padding:20px">
          <div class="text-muted">Chargement…</div>
        </div>
        <div id="pl-qr-token" style="margin-top:12px;font-family:monospace;font-size:11px;color:var(--text-muted);word-break:break-all"></div>
      </div>
      <!-- Occupation temps réel -->
      <div class="card">
        <div class="card-title" style="margin-bottom:14px">👥 Occupation actuelle</div>
        <div id="pl-occupancy">
          <div class="text-muted">Chargement…</div>
        </div>
      </div>
    </div>
  </div>`;

  async function loadQr() {
    const r = await window.api.backend.access.qrToken();
    if (r.error) {
      document.getElementById('pl-qr').innerHTML = `<div class="text-danger">${besc(r.error)}</div>`;
      return;
    }
    const token = encodeURIComponent(r.token);
    // Génération QR via API publique (pas besoin de lib)
    document.getElementById('pl-qr').innerHTML =
      `<img src="https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${token}" width="260" height="260" alt="QR Check-in"/>`;
    document.getElementById('pl-qr-token').textContent = 'Token: ' + r.token;
  }

  async function loadOccupancy() {
    const r = await window.api.backend.access.occupancy();
    const box = document.getElementById('pl-occupancy');
    if (!box) return;
    if (r.error) { box.innerHTML = `<div class="text-danger">${besc(r.error)}</div>`; return; }
    const pct = r.percent || 0;
    const color = pct >= 80 ? 'var(--danger)' : pct >= 50 ? 'var(--warning)' : 'var(--success)';
    box.innerHTML = `
      <div style="text-align:center;margin-bottom:18px">
        <div style="font-size:48px;font-weight:900;color:${color}">${r.currentCount}/${r.maxCapacity}</div>
        <div class="text-sm text-muted">${besc(r.status)} · ${pct}%</div>
        <div style="height:8px;background:var(--border);border-radius:4px;margin-top:10px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${color};transition:width .3s"></div>
        </div>
      </div>
      <div class="card-title" style="margin-bottom:8px">Membres présents</div>
      ${(r.activeUsers || []).length === 0
        ? '<div class="empty-state">Aucun membre actuellement présent</div>'
        : '<div style="max-height:300px;overflow-y:auto">'
          + r.activeUsers.map(u => `
            <div style="display:flex;align-items:center;padding:10px;border-bottom:1px solid var(--border)">
              <div style="flex:1">
                <div class="fw-600">${besc(u.userName)}</div>
                <div class="text-sm text-muted">Depuis ${bdtm(u.since)}</div>
              </div>
              <span class="badge badge-success">À l'intérieur</span>
            </div>`).join('')
          + '</div>'}
    `;
  }

  await Promise.all([loadQr(), loadOccupancy()]);
  document.getElementById('pl-refresh').addEventListener('click', () => Promise.all([loadQr(), loadOccupancy()]));

  // Auto-refresh occupation toutes les 10s
  const interval = setInterval(loadOccupancy, 10000);
  // Cleanup quand on quitte la page (le re-render le remplace)
  if (window._presenceInterval) clearInterval(window._presenceInterval);
  window._presenceInterval = interval;
}

// ══════════════════════════════════════════════════════════════════
// SUBSCRIPTION CHANGE REQUESTS — admin approval
// ══════════════════════════════════════════════════════════════════
async function renderSubsRequests(el) {
  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">📋 Demandes d'abonnement</div>
        <div class="page-subtitle">Demandes en attente de validation</div></div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="sr-refresh">↻ Actualiser</button>
      </div>
    </div>
    <div id="sr-list"><div class="text-muted">Chargement…</div></div>
  </div>`;

  async function load() {
    const r = await window.api.backend.subs.changePending();
    const box = document.getElementById('sr-list');
    if (r.error) { box.innerHTML = `<div class="text-danger">${besc(r.error)}</div>`; return; }
    const requests = Array.isArray(r) ? r : [];
    if (requests.length === 0) {
      box.innerHTML = '<div class="empty-state">Aucune demande en attente</div>';
      return;
    }
    box.innerHTML = '<div class="table-container"><div class="table-scroll"><table><thead><tr>'
      + '<th>Date</th><th>Utilisateur</th><th>Pack actuel</th><th>Pack demandé</th><th>Durée</th><th>Motif</th><th>Actions</th>'
      + '</tr></thead><tbody>'
      + requests.map(req => `
        <tr>
          <td class="text-sm">${bdtm(req.createdAt)}</td>
          <td>#${req.userId}</td>
          <td>${besc(req.currentPack || '—')}</td>
          <td><span class="badge badge-info">${besc(req.requestedPack)}</span></td>
          <td>${besc(req.requestedDuration)}</td>
          <td class="text-sm">${besc(req.reason || '—')}</td>
          <td>
            <button class="btn btn-xs btn-success" data-act="approve" data-id="${req.id}">✓ Approuver</button>
            <button class="btn btn-xs btn-danger" data-act="reject" data-id="${req.id}">✕ Refuser</button>
          </td>
        </tr>
      `).join('')
      + '</tbody></table></div></div>';

    box.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = parseInt(btn.dataset.id, 10);
        const act = btn.dataset.act;
        const note = prompt(act === 'approve' ? 'Note (optionnel) :' : 'Motif du refus (optionnel) :');
        if (note === null) return; // Annulé
        const fn = act === 'approve' ? window.api.backend.subs.changeApprove : window.api.backend.subs.changeReject;
        const result = await fn(id, note || null);
        if (result.error) alert('Erreur: ' + result.error);
        else load();
      });
    });
  }

  document.getElementById('sr-refresh').addEventListener('click', load);
  load();
}

// ══════════════════════════════════════════════════════════════════
// SNACK ORDERS — vue admin des commandes mobiles
// ══════════════════════════════════════════════════════════════════
async function renderSnackOrders(el) {
  const STATUSES = ['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'];
  const STATUS_LABEL = {
    PENDING:    { txt: 'En attente',  cls: 'badge-warning' },
    PREPARING:  { txt: 'En préparation', cls: 'badge-info' },
    READY:      { txt: 'Prête',         cls: 'badge-success' },
    DELIVERED:  { txt: 'Livrée',        cls: 'badge-muted' },
    CANCELLED:  { txt: 'Annulée',       cls: 'badge-danger' },
  };

  el.innerHTML = `<div class="page">
    <div class="page-header">
      <div><div class="page-title">🍔 Commandes Snacks</div>
        <div class="page-subtitle">Commandes envoyées depuis l'app mobile</div></div>
      <div class="page-actions">
        <select id="so-filter" class="form-input" style="max-width:180px">
          <option value="">Tous les statuts</option>
          ${STATUSES.map(s => `<option value="${s}">${STATUS_LABEL[s].txt}</option>`).join('')}
        </select>
        <button class="btn btn-secondary" id="so-refresh">↻ Actualiser</button>
      </div>
    </div>
    <div id="so-list"><div class="text-muted">Chargement…</div></div>
  </div>`;

  async function load() {
    const status = document.getElementById('so-filter').value;
    const r = await window.api.backend.snackOrders.list(status || null);
    const box = document.getElementById('so-list');
    if (r && r.error) { box.innerHTML = `<div class="text-danger">${besc(r.error)}</div>`; return; }
    const orders = Array.isArray(r) ? r : [];
    if (orders.length === 0) {
      box.innerHTML = '<div class="empty-state">Aucune commande</div>';
      return;
    }
    box.innerHTML = '<div class="table-container"><div class="table-scroll"><table><thead><tr>'
      + '<th>#</th><th>Date</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th>Actions</th>'
      + '</tr></thead><tbody>'
      + orders.map(o => {
          const items = Array.isArray(o.items) ? o.items : [];
          const itemsTxt = items.map(it =>
            `${besc(it.quantity || 1)}× ${besc(it.name || it.title || 'Article')}`
          ).join(', ') || '—';
          const st = STATUS_LABEL[o.status] || { txt: o.status, cls: 'badge-muted' };
          return `<tr>
            <td>#${o.id}</td>
            <td class="text-sm">${bdtm(o.createdAt)}</td>
            <td>#${o.userId}</td>
            <td class="text-sm" style="max-width:280px">${itemsTxt}${o.note ? `<div class="text-muted text-xs">📝 ${besc(o.note)}</div>` : ''}</td>
            <td class="fw-700">${bfmt(o.totalPrice)}</td>
            <td><span class="badge ${st.cls}">${st.txt}</span></td>
            <td>
              <select class="form-input form-input-sm so-status" data-id="${o.id}" style="max-width:140px">
                ${STATUSES.map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${STATUS_LABEL[s].txt}</option>`).join('')}
              </select>
            </td>
          </tr>`;
        }).join('')
      + '</tbody></table></div></div>';

    box.querySelectorAll('.so-status').forEach(sel => {
      sel.addEventListener('change', async () => {
        const id = parseInt(sel.dataset.id, 10);
        const newStatus = sel.value;
        const result = await window.api.backend.snackOrders.updateStatus(id, newStatus);
        if (result && result.error) {
          alert('Erreur : ' + result.error);
        } else {
          load();
        }
      });
    });
  }

  document.getElementById('so-refresh').addEventListener('click', load);
  document.getElementById('so-filter').addEventListener('change', load);
  load();

  // Auto-refresh sur événement SSE
  window.api.backend.removeSseListeners && window.api.backend.removeSseListeners();
  // Re-register status indicator
  window.api.backend.onSseStatus(d => {
    const dot = document.getElementById('sse-indicator');
    if (dot) dot.className = 'sse-dot ' + (d.connected ? 'sse-dot-on' : 'sse-dot-off');
  });
}

// ══════════════════════════════════════════════════════════════════
// REGISTER NEW PAGES in the navigation
// ══════════════════════════════════════════════════════════════════
(function patchNavigation() {
  // Wait for app.js to load, then patch navigateTo
  const _orig = window.navigateTo;

  const backendPages = {
    'backend-settings':     renderBackendSettings,
    'backend-live':         renderBackendLive,
    'backend-reservations': renderBackendReservations,
    'catalog':              renderCatalog,
    'qr-monitor':           renderQrMonitor,
    'messaging':            renderMessaging,
    'backend-clients':      renderBackendClients,
    'presence-live':        renderPresenceLive,
    'subs-requests':        renderSubsRequests,
    'snack-orders':         renderSnackOrders,
  };

  window.navigateTo = function(page) {
    if (backendPages[page]) {
      // Clean up any SSE listeners from previous page
      window.api.backend.removeSseListeners();
      // Re-register SSE status indicator
      window.api.backend.onSseStatus(d => {
        _sseConnected = d.connected;
        const dot = document.getElementById('sse-indicator');
        if (dot) dot.className = 'sse-dot ' + (d.connected ? 'sse-dot-on' : 'sse-dot-off');
      });

      // Update nav active state
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      const navEl = document.querySelector(`[data-page="${page}"]`);
      if (navEl) navEl.classList.add('active');

      // Destroy charts
      if (window.state && window.state.charts) {
        Object.values(window.state.charts).forEach(c => { try { c.destroy(); } catch(e){} });
        window.state.charts = {};
      }

      const content = document.getElementById('content');
      backendPages[page](content);
    } else {
      window.api.backend.removeSseListeners();
      _orig(page);
    }
  };

  // Also handle nav clicks for backend pages
  document.addEventListener('click', e => {
    const item = e.target.closest('[data-page]');
    if (item && backendPages[item.dataset.page]) {
      e.preventDefault();
      window.navigateTo(item.dataset.page);
    }
  });

  console.log('[Backend UI] registered', Object.keys(backendPages).length, 'pages');
})();