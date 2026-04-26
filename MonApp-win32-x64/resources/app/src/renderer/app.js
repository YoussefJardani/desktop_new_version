// Chaghaf ERP v4.0 - Complete Application
'use strict';
var S={user:null,page:'dashboard',charts:{}};
var PL={ONE_PERSON:'Pack Chaghaf',TWO_PERSONS:'Pack Duo',THREE_PERSONS:'Pack Trio'};
var PP={ONE_PERSON:{MONTHLY:249,ANNUAL:2490},TWO_PERSONS:{MONTHLY:399,ANNUAL:3990},THREE_PERSONS:{MONTHLY:549,ANNUAL:5490}};
var DL={MONTHLY:'Mensuel',ANNUAL:'Annuel'};
var PN={ONE_PERSON:1,TWO_PERSONS:2,THREE_PERSONS:3};
function fmt(n){return Number(n||0).toLocaleString('fr-MA',{maximumFractionDigits:0})+' MAD';}
function fmtD(d){return d?new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}):'\u2014';}
function fmtDT(d){return d?new Date(d).toLocaleString('fr-FR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'\u2014';}
function dLeft(e){return e?Math.max(0,Math.ceil((new Date(e)-new Date())/86400000)):0;}
function E(s){return s?String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'):'';}
function B(t,c){return '<span class="badge '+c+'">'+(t||'\u2014')+'</span>';}
function SB(s){var m={actif:'badge-success','confirm\u00e9e':'badge-success','expir\u00e9':'badge-danger','annul\u00e9e':'badge-danger','annul\u00e9':'badge-danger',inactif:'badge-muted'};return B(s||'\u2014',m[s]||'badge-muted');}
function HP(sec,act){if(!S.user||!S.user.permissions)return false;if(S.user.role==='admin')return true;var p=S.user.permissions[sec];return p&&p[act];}
function toast(m,t){t=t||'success';var ic={success:'\u2713',error:'\u2717',info:'\u2139',warning:'\u26a0'};var el=document.createElement('div');el.className='toast toast-'+t;el.innerHTML='<span class="toast-icon">'+ic[t]+'</span><span>'+E(m)+'</span>';document.getElementById('toast-container').appendChild(el);setTimeout(function(){el.style.opacity='0';el.style.transform='translateX(40px)';el.style.transition='0.3s';},3500);setTimeout(function(){el.remove();},3800);}
function openModal(title,body,size){document.getElementById('modal-title').textContent=title;document.getElementById('modal-body').innerHTML=body;document.getElementById('modal').className='modal'+(size?' '+size:'');document.getElementById('modal-overlay').classList.remove('hidden');}
function closeModal(){document.getElementById('modal-overlay').classList.add('hidden');document.getElementById('modal-body').innerHTML='';}
function confirmDialog(msg,onOk){openModal('Confirmation','<p style="margin:8px 0 24px;font-size:15px;line-height:1.5">'+E(msg)+'</p><div class="modal-footer"><button class="btn btn-secondary" id="cd-no">Annuler</button><button class="btn btn-danger" id="cd-yes">Confirmer</button></div>');document.getElementById('cd-yes').onclick=function(){closeModal();setTimeout(onOk,50);};document.getElementById('cd-no').onclick=closeModal;}

var IC={
users:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
dollar:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
trending:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg>',
alert:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>',
sparkle:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21"/></svg>',
pkg:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>',
dl:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
ref:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
edit:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
trash:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/></svg>',
eye:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
img:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>'
};

// Theme
function applyTheme(t){document.body.classList.toggle('light-theme',t==='light');try{localStorage.setItem('chaghaf-theme',t);}catch(e){}}
document.getElementById('theme-toggle-btn').onclick=function(){applyTheme(document.body.classList.contains('light-theme')?'dark':'light');};
try{applyTheme(localStorage.getItem('chaghaf-theme')||'dark');}catch(e){applyTheme('dark');}

// Auth
document.getElementById('login-btn').onclick=async function(){var em=document.getElementById('login-email').value.trim(),pw=document.getElementById('login-password').value,btn=this,err=document.getElementById('login-error');btn.textContent='Connexion...';btn.disabled=true;err.classList.add('hidden');var r=await window.api.login({email:em,password:pw});btn.textContent='Se connecter';btn.disabled=false;if(r.success){S.user=r.user;document.getElementById('login-screen').classList.add('hidden');document.getElementById('main-app').classList.remove('hidden');initApp();}else{err.textContent=r.message;err.classList.remove('hidden');}};
document.getElementById('login-password').onkeydown=function(e){if(e.key==='Enter')document.getElementById('login-btn').click();};

function initApp(){document.getElementById('sidebar-avatar').textContent=S.user.avatar||'?';document.getElementById('sidebar-user-name').textContent=S.user.prenom+' '+S.user.nom;document.getElementById('sidebar-user-role').textContent=S.user.role;document.querySelectorAll('[data-page]').forEach(function(el){var pm={dashboard:'dashboard',membres:'membres',abonnements:'abonnements',reservations:'reservations',stocks:'stocks',caisse:'caisse',users:'users',settings:'settings',acces:'acces'};var sec=pm[el.dataset.page];if(sec&&!HP(sec,'view')&&S.user.role!=='admin')el.style.display='none';else el.style.display='';});nav('dashboard');}

document.getElementById('sidebar-nav').onclick=function(e){var it=e.target.closest('[data-page]');if(it)nav(it.dataset.page);};
function nav(p){S.page=p;document.querySelectorAll('.nav-item').forEach(function(el){el.classList.toggle('active',el.dataset.page===p);});var c=document.getElementById('content');Object.values(S.charts).forEach(function(ch){try{ch.destroy();}catch(e){}});S.charts={};c.scrollTop=0;var pages={dashboard:pgDash,membres:pgMembres,abonnements:pgAbo,acces:pgAcces,reservations:pgRes,caisse:pgCaisse,stocks:pgStocks,users:pgUsers,settings:pgSettings};if(pages[p])pages[p](c);}
document.getElementById('logout-btn').onclick=function(){S.user=null;document.getElementById('main-app').classList.add('hidden');document.getElementById('login-screen').classList.remove('hidden');};

// Event delegation
document.addEventListener('click',function(e){
  var btn=e.target.closest('[data-act]');
  if(!btn)return;
  var act=btn.dataset.act,id=parseInt(btn.dataset.id)||0;
  if(act==='viewMembre')viewMembre(id);
  else if(act==='editMembre')editMembre(id);
  else if(act==='delMembre')delMembre(id);
  else if(act==='aboMembre')showAboModal(id);
  else if(act==='cancelAbo')cancelAbo(id);
  else if(act==='editAbo')editAbo(id);
  else if(act==='viewAboGroup')viewAboGroup(id);
  else if(act==='cancelRes')cancelRes(id);
  else if(act==='cancelAcces')cancelAcces(id);
  else if(act==='delCaisse')confirmDialog('Supprimer cette opération?',function(){delCaisse(id);});
  else if(act==='editSalle')editSalle(id);
  else if(act==='delSalle')confirmDialog('Supprimer cette salle?',function(){delSalle(id);});
  else if(act==='stockIn')showStockMv(id,'entree');
  else if(act==='stockSell')showStockMv(id,'vente');
  else if(act==='editStock')editStock(id);
  else if(act==='delStock')confirmDialog('Supprimer ce produit?',function(){delStock(id);});
  else if(act==='editUser')showUserModal(id);
  else if(act==='toggleUser')toggleUser(id);
  else if(act==='editRole')editRolePerms(id);
  else if(act==='delRole')confirmDialog('Supprimer ce rôle?',function(){delRole(id);});
});

// \u2550\u2550 DASHBOARD with CHARTS \u2550\u2550
async function pgDash(el){var today=new Date().toISOString().split('T')[0],ms=today.substring(0,8)+'01';
el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Tableau de bord</div><div class="page-subtitle">Bienvenue, '+E(S.user.prenom)+' \u2014 '+new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</div></div><div class="page-actions"><input type="date" id="df" class="form-input" style="width:140px" value="'+ms+'"><input type="date" id="dt" class="form-input" style="width:140px" value="'+today+'"><button class="btn btn-secondary btn-sm" id="dr">'+IC.ref+' Actualiser</button>'+(HP('dashboard','export')?'<button class="btn btn-primary btn-sm" id="de">'+IC.dl+' Exporter</button>':'')+'</div></div><div class="stats-grid" id="ds"></div><div id="ai" style="margin-bottom:20px"></div><div class="dashboard-grid" style="margin-bottom:20px"><div class="card"><div class="card-header"><div class="card-title">'+IC.trending+' Revenus vs D\u00e9penses (journalier)</div></div><div style="position:relative;height:280px"><canvas id="cr"></canvas></div></div><div class="card"><div class="card-header"><div class="card-title">'+IC.dollar+' R\u00e9partition par Type</div></div><div style="position:relative;height:280px"><canvas id="ct"></canvas></div></div></div><div id="dash-payment-modes" style="margin-bottom:20px"></div><div class="dashboard-grid" id="db"></div></div>';

async function ld(){var f=document.getElementById('df').value,t=document.getElementById('dt').value;
var s=await window.api.dashboard.stats({dateFrom:f,dateTo:t});
var ai=await window.api.ai.insights();

// Stats cards
var netJour=s.revenuJour-s.depenseJour;
var netPeriode=s.revenuPeriode-s.depensePeriode;
document.getElementById('ds').innerHTML='<div class="stat-card primary"><div class="stat-icon-box">'+IC.users+'</div><div class="stat-content"><div class="stat-label">Membres</div><div class="stat-value">'+s.totalMembres+'</div><div class="stat-change">'+s.membresActifs+' actifs \u00b7 '+(s.newMembresMonth||0)+' nouveaux</div></div></div><div class="stat-card success"><div class="stat-icon-box">'+IC.dollar+'</div><div class="stat-content"><div class="stat-label">Revenu Jour</div><div class="stat-value">'+fmt(s.revenuJour)+'</div><div class="stat-change">D\u00e9p: '+fmt(s.depenseJour)+' \u00b7 Net: <span style="color:'+(netJour>=0?'var(--success)':'var(--danger)')+'">'+fmt(netJour)+'</span></div></div></div><div class="stat-card info"><div class="stat-icon-box">'+IC.trending+'</div><div class="stat-content"><div class="stat-label">Revenu P\u00e9riode</div><div class="stat-value">'+fmt(s.revenuPeriode)+'</div><div class="stat-change">D\u00e9p: '+fmt(s.depensePeriode)+' \u00b7 Net: <span style="color:'+(netPeriode>=0?'var(--success)':'var(--danger)')+'">'+fmt(netPeriode)+'</span></div></div></div><div class="stat-card '+(s.expirantBientot>0?'warning':'')+'"><div class="stat-icon-box">'+IC.alert+'</div><div class="stat-content"><div class="stat-label">Alertes</div><div class="stat-value">'+(s.expirantBientot+(s.lowStock?s.lowStock.length:0))+'</div><div class="stat-change">'+s.expirantBientot+' exp. \u00b7 '+s.accesAujourdhui+' acc\u00e8s \u00b7 '+s.reservationsAujourdhui+' r\u00e9sa</div></div></div>';

// AI
if(ai.success&&ai.insights&&ai.insights.length){document.getElementById('ai').innerHTML='<div class="card ai-card"><div class="card-header"><div class="card-title">'+IC.sparkle+' Recommandations</div></div><div class="ai-insights-list">'+ai.insights.map(function(i){return '<div class="ai-insight ai-insight-'+i.type+'"><div class="ai-insight-icon">'+(IC[i.icon]||IC.sparkle)+'</div><div class="ai-insight-body"><div class="ai-insight-title">'+E(i.title)+'</div><div class="ai-insight-detail">'+E(i.detail)+'</div><div class="ai-insight-action">\u2192 '+E(i.action)+'</div></div></div>';}).join('')+'</div></div>';}else{document.getElementById('ai').innerHTML='';}

// Destroy old charts
Object.values(S.charts).forEach(function(c){try{c.destroy();}catch(e){}});S.charts={};
var txtCol=getComputedStyle(document.body).getPropertyValue('--text-muted').trim()||'#6B6B7B';
var gridCol='rgba(255,255,255,0.04)';

// BAR CHART - Revenue vs Expenses
if(s.dailyChart&&s.dailyChart.length>0&&typeof Chart!=='undefined'){
  var cx=document.getElementById('cr');
  if(cx){S.charts.r=new Chart(cx.getContext('2d'),{type:'bar',data:{
    labels:s.dailyChart.map(function(d){return d.day.substring(5);}),
    datasets:[
      {label:'Recettes',data:s.dailyChart.map(function(d){return d.recettes||0;}),backgroundColor:'rgba(34,197,94,0.8)',borderRadius:5,borderSkipped:false},
      {label:'D\u00e9penses',data:s.dailyChart.map(function(d){return d.depenses||0;}),backgroundColor:'rgba(239,68,68,0.8)',borderRadius:5,borderSkipped:false}
    ]},options:{responsive:true,maintainAspectRatio:false,
    plugins:{legend:{position:'top',labels:{color:txtCol,font:{size:11,weight:'600'},usePointStyle:true,pointStyle:'circle',padding:15}},tooltip:{callbacks:{label:function(ctx){return ctx.dataset.label+': '+fmt(ctx.raw);}}}},
    scales:{x:{ticks:{color:txtCol,font:{size:10},maxRotation:45},grid:{display:false}},y:{ticks:{color:txtCol,callback:function(v){return v>=1000?(v/1000)+'k':v;}},grid:{color:gridCol}}}}});}
}else{document.getElementById('cr').parentElement.innerHTML='<div class="empty-state text-sm">Aucune donn\u00e9e pour cette p\u00e9riode</div>';}

// DOUGHNUT CHART - By operation type
if(s.byOperationType&&s.byOperationType.length>0&&typeof Chart!=='undefined'){
  var cx2=document.getElementById('ct');
  if(cx2){var cols=['#6366F1','#22C55E','#3B82F6','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316','#EF4444','#06B6D4'];
  S.charts.t=new Chart(cx2.getContext('2d'),{type:'doughnut',data:{
    labels:s.byOperationType.map(function(o){return (o.label||'Autre')+' ('+(o.type==='recette'?'+':'-')+fmt(o.total)+')';}),
    datasets:[{data:s.byOperationType.map(function(o){return o.total||0;}),backgroundColor:cols.slice(0,s.byOperationType.length),borderWidth:0,hoverOffset:10}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'65%',
    plugins:{legend:{position:'right',labels:{color:txtCol,font:{size:11,weight:'500'},padding:12,usePointStyle:true,pointStyle:'circle'}}}}});}
}else{document.getElementById('ct').parentElement.innerHTML='<div class="empty-state text-sm">Aucune donn\u00e9e</div>';}

// PAYMENT MODE mini chart
var pmH='';
if(s.byPaymentMode&&s.byPaymentMode.length>0){
  var pmTotal=s.byPaymentMode.reduce(function(s,p){return s+(p.total||0);},0);
  pmH='<div class="card" style="margin-bottom:20px"><div class="card-header"><div class="card-title">'+IC.dollar+' R\u00e9partition par Mode de Paiement</div></div><div class="dash-mini-chart">'+s.byPaymentMode.map(function(p){var pct=pmTotal>0?Math.round((p.total/pmTotal)*100):0;return '<div class="dash-mini-bar"><div class="dash-mini-label">'+E(p.mode_paiement||'Autre')+'</div><div class="dash-mini-value">'+fmt(p.total)+'</div><div class="dash-mini-count">'+p.count+' op. \u00b7 '+pct+'%</div></div>';}).join('')+'</div></div>';
}
document.getElementById('dash-payment-modes').innerHTML=pmH;

// Bottom grid
var opH=(s.byOperationType||[]).map(function(o){return '<div class="activity-item"><div class="activity-dot" style="background:'+(o.type==='recette'?'var(--success)':'var(--danger)')+'"></div><div class="activity-text"><div class="activity-name">'+E(o.label||'Autre')+'</div><div class="activity-detail">'+o.count+' op(s)</div></div><div style="font-weight:800;color:'+(o.type==='recette'?'var(--success)':'var(--danger)')+'">'+(o.type==='recette'?'+':'-')+fmt(o.total)+'</div></div>';}).join('')||'<div class="empty-state text-sm">Aucune donn\u00e9e</div>';
var actH=(s.recentActivity||[]).map(function(a){return '<div class="activity-item"><div class="activity-dot" style="background:'+(a.act_type==='abonnement'?'var(--primary)':a.act_type==='reservation'?'var(--warning)':'var(--info)')+'"></div><div class="activity-text"><div class="activity-name">'+E(a.nom||'Visiteur')+'</div><div class="activity-detail">'+E(a.detail||'')+' \u00b7 '+a.act_type+'</div></div><div class="activity-time">'+fmtDT(a.act_time)+'</div></div>';}).join('')||'<div class="empty-state text-sm">Aucune activit\u00e9</div>';
var lsH=(s.lowStock||[]).length?s.lowStock.map(function(l){return '<div class="activity-item"><div class="activity-dot" style="background:var(--danger)"></div><div class="activity-text"><div class="activity-name">'+E(l.name)+'</div><div class="activity-detail">'+l.quantity+' '+E(l.unit)+' (min: '+l.min_quantity+')</div></div>'+B('Bas','badge-danger')+'</div>';}).join(''):'<div class="text-sm text-muted" style="padding:16px">Tous les stocks OK</div>';
var tpH=(s.topProducts||[]).length?s.topProducts.map(function(p){return '<div class="activity-item"><div class="activity-dot" style="background:var(--success)"></div><div class="activity-text"><div class="activity-name">'+E(p.name)+'</div><div class="activity-detail">'+p.total_sold+' vendus</div></div><div class="fw-700" style="color:var(--success)">'+fmt(p.total_revenue)+'</div></div>';}).join(''):'<div class="text-sm text-muted" style="padding:16px">Aucune vente</div>';

document.getElementById('db').innerHTML='<div class="card"><div class="card-header"><div class="card-title">Revenus par cat\u00e9gorie</div></div><div class="activity-list">'+opH+'</div></div><div class="card"><div class="card-header"><div class="card-title">Activit\u00e9 r\u00e9cente</div></div><div class="activity-list">'+actH+'</div></div><div class="card"><div class="card-header"><div class="card-title">'+IC.alert+' Stocks bas</div></div><div class="activity-list">'+lsH+'</div></div><div class="card"><div class="card-header"><div class="card-title">'+IC.pkg+' Top Produits</div></div><div class="activity-list">'+tpH+'</div></div>';
}
ld();document.getElementById('dr').onclick=ld;
var deb=document.getElementById('de');if(deb)deb.onclick=async function(){var f=document.getElementById('df').value,t=document.getElementById('dt').value;var d=await window.api.dashboard.export({dateFrom:f,dateTo:t});var csv='\ufeffCHAGHAF COMMUNITY - RAPPORT\nP\u00e9riode: '+f+' au '+t+'\n\nRecettes,'+d.summary.recettes+'\nD\u00e9penses,'+d.summary.depenses+'\nNet,'+d.summary.net+'\n\nDate,Type,Description,Montant,Mode,Annul\u00e9\n';d.transactions.forEach(function(r){csv+='"'+(r.created_at||'')+'","'+r.type+'","'+(r.description||'').replace(/"/g,"'")+'",'+r.montant+',"'+(r.mode_paiement||'')+'","'+(r.annule?'OUI':'NON')+'"\n';});var bl=new Blob([csv],{type:'text/csv;charset=utf-8;'});var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='Chaghaf-'+f+'-'+t+'.csv';a.click();toast('Rapport export\u00e9');};}


// \u2550\u2550 MEMBRES \u2550\u2550
async function pgMembres(el){var ms=await window.api.membres.list();var sortKey='created_at',sortDir='desc';el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Membres</div><div class="page-subtitle">'+ms.length+' membres</div></div><div class="page-actions">'+(HP('membres','create')?'<button class="btn btn-primary" id="nm">+ Nouveau</button>':'')+'</div></div><div class="table-container"><div class="table-toolbar"><input type="text" class="search-input" id="sm" placeholder="Rechercher..."><select id="msort" class="form-select" style="width:180px"><option value="created_at-desc">Plus récents</option><option value="created_at-asc">Plus anciens</option><option value="nom-asc">Nom A→Z</option><option value="nom-desc">Nom Z→A</option><option value="pack_status-actif">Actifs d\'abord</option><option value="pack_end-asc">Expiration proche</option></select><span class="text-muted text-sm fw-600" id="mc">'+ms.length+'</span></div><div class="table-scroll"><table><thead><tr><th>Membre</th><th>Contact</th><th>Pack</th><th>Statut</th><th>Expiration</th><th>Actions</th></tr></thead><tbody id="mt"></tbody></table></div></div></div>';
function sortList(list){var k=sortKey,d=sortDir;return list.slice().sort(function(a,b){if(k==='nom')return d==='asc'?(a.nom||'').localeCompare(b.nom||''):(b.nom||'').localeCompare(a.nom||'');if(k==='pack_status')return a.pack_status==='actif'?-1:b.pack_status==='actif'?1:0;if(k==='pack_end'){if(!a.pack_end&&!b.pack_end)return 0;if(!a.pack_end)return 1;if(!b.pack_end)return -1;return a.pack_end.localeCompare(b.pack_end);}if(k==='created_at')return d==='asc'?(a.created_at||'').localeCompare(b.created_at||''):(b.created_at||'').localeCompare(a.created_at||'');return 0;});}
function rr(list){var sorted=sortList(list);document.getElementById('mc').textContent=sorted.length;document.getElementById('mt').innerHTML=sorted.length?sorted.map(function(m){return '<tr><td><div class="member-cell"><div class="avatar'+(m.photo_path?' avatar-photo':'')+'" data-act="viewMembre" data-id="'+m.id+'" style="cursor:pointer" id="av-'+m.id+'">'+E(m.avatar)+'</div><div class="member-cell-info"><div class="name">'+E(m.prenom)+' '+E(m.nom)+'</div><div class="sub">#'+m.id+(m.cin?' · '+E(m.cin):'')+'</div></div></div></td><td><div class="text-sm">'+E(m.email||'—')+'</div><div class="text-xs text-muted">'+E(m.telephone||'—')+'</div></td><td>'+(m.pack_type?B(PL[m.pack_type]||m.pack_type,'badge-primary'):B('Aucun','badge-muted'))+'</td><td>'+SB(m.pack_status||'inactif')+'</td><td>'+(m.pack_end?'<div class="text-sm">'+fmtD(m.pack_end)+'</div><div class="text-xs" style="color:'+(dLeft(m.pack_end)<=7?'var(--warning)':'var(--text-muted)')+'">'+dLeft(m.pack_end)+'j</div>':'—')+'</td><td><div class="flex gap-1"><button class="btn btn-xs btn-ghost" data-act="viewMembre" data-id="'+m.id+'">'+IC.eye+'</button>'+(HP('membres','edit')?'<button class="btn btn-xs btn-ghost" data-act="editMembre" data-id="'+m.id+'">'+IC.edit+'</button>':'')+'<button class="btn btn-xs btn-primary" data-act="aboMembre" data-id="'+m.id+'">Abo</button>'+(HP('membres','delete')?'<button class="btn btn-xs btn-danger" data-act="delMembre" data-id="'+m.id+'">'+IC.trash+'</button>':'')+'</div></td></tr>';}).join(''):'<tr><td colspan="6"><div class="empty-state">Aucun membre</div></td></tr>';
list.forEach(function(m){if(m.photo_path){window.api.membres.getPhoto(m.photo_path).then(function(p){if(p.success){var el=document.getElementById('av-'+m.id);if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.classList.add('avatar-photo');el.textContent='';}}});}});}
var curList=ms;rr(ms);
document.getElementById('msort').onchange=function(){var v=this.value.split('-');sortKey=v[0];sortDir=v[1]||'asc';rr(curList);};
document.getElementById('sm').oninput=async function(){var q=this.value.trim();curList=q.length>=2?await window.api.membres.search(q):ms;rr(curList);};
var nb=document.getElementById('nm');if(nb)nb.onclick=function(){showMembreModal();};}

function showMembreModal(ed){var isE=!!ed;
var photoHtml='<div class="form-group"><label class="form-label">Photo du membre</label><div id="mphoto-preview" style="margin-bottom:8px;display:flex;align-items:center;gap:12px">'+(isE&&ed.photo_path?'<div class="avatar" id="mphoto-av" style="width:60px;height:60px;border-radius:50%;background-size:cover;background-position:center">'+E(ed.avatar||'?')+'</div>':'')+'</div><input type="file" id="mphoto" accept="image/jpeg,image/png,image/webp" class="form-input" style="padding:6px"><div class="text-xs text-muted" style="margin-top:4px">JPG, PNG ou WEBP \u2014 optionnel</div></div>';
openModal(isE?'Modifier':'Nouveau Membre','<div class="form-row"><div class="form-group"><label class="form-label">Pr\u00e9nom *</label><input id="mp" class="form-input" value="'+(isE?E(ed.prenom):'')+'"></div><div class="form-group"><label class="form-label">Nom *</label><input id="mn" class="form-input" value="'+(isE?E(ed.nom):'')+'"></div></div><div class="form-row"><div class="form-group"><label class="form-label">Email</label><input id="me" type="email" class="form-input" value="'+(isE?E(ed.email||''):'')+'"></div><div class="form-group"><label class="form-label">T\u00e9l\u00e9phone</label><input id="mt2" class="form-input" value="'+(isE?E(ed.telephone||''):'')+'"></div></div><div class="form-row"><div class="form-group"><label class="form-label">CIN</label><input id="mc2" class="form-input" value="'+(isE?E(ed.cin||''):'')+'"></div><div class="form-group"><label class="form-label">Ville</label><input id="mv" class="form-input" value="'+(isE?E(ed.ville||''):'')+'"></div></div><div class="form-group"><label class="form-label">Notes</label><textarea id="mno" class="form-textarea">'+(isE?E(ed.notes||''):'')+'</textarea></div>'+photoHtml+'<div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="smb">'+(isE?'Enregistrer':'Cr\u00e9er')+'</button></div>');

// Load existing photo preview
if(isE&&ed.photo_path){window.api.membres.getPhoto(ed.photo_path).then(function(p){if(p.success){var av=document.getElementById('mphoto-av');if(av){av.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';av.style.backgroundSize='cover';av.style.backgroundPosition='center';av.textContent='';}}});}

// Preview selected photo
document.getElementById('mphoto').onchange=function(){var file=this.files[0];if(!file)return;var reader=new FileReader();reader.onload=function(ev){var prev=document.getElementById('mphoto-preview');prev.innerHTML='<img src="'+ev.target.result+'" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid var(--primary)">';};reader.readAsDataURL(file);};

document.getElementById('smb').onclick=async function(){
  var d={prenom:document.getElementById('mp').value.trim(),nom:document.getElementById('mn').value.trim(),email:document.getElementById('me').value.trim(),telephone:document.getElementById('mt2').value.trim(),cin:document.getElementById('mc2').value.trim(),ville:document.getElementById('mv').value.trim(),notes:document.getElementById('mno').value.trim()};
  if(!d.prenom||!d.nom){toast('Pr\u00e9nom et nom requis','error');return;}
  var r;
  if(isE)r=await window.api.membres.update(ed.id,d);
  else r=await window.api.membres.create(d);
  if(r.success){
    var mid=isE?ed.id:r.id;
    var photoFile=document.getElementById('mphoto').files[0];
    if(photoFile&&mid){
      var reader=new FileReader();
      reader.onload=async function(ev){
        var b64=ev.target.result.split(',')[1];
        var ext=photoFile.name.split('.').pop().toLowerCase();
        await window.api.membres.savePhoto({membreId:mid,photoBase64:b64,extension:ext});
      };
      reader.readAsDataURL(photoFile);
    }
    toast(isE?'Modifi\u00e9':'Cr\u00e9\u00e9');closeModal();nav('membres');
  }else toast(r.message,'error');
};}


async function viewMembre(id){var d=await window.api.membres.get(id);var m=d.membre;if(!m)return;var ah=d.abonnements.slice(0,5).map(function(a){return '<div class="activity-item"><div class="activity-dot" style="background:'+(a.status==='actif'?'var(--success)':'var(--text-muted)')+'"></div><div class="activity-text"><div class="activity-name">'+(PL[a.pack_type]||a.pack_type)+' \u00b7 '+(DL[a.duration]||a.duration)+'</div><div class="activity-detail">'+fmt(a.price)+' \u00b7 '+fmtD(a.start_date)+' \u2192 '+fmtD(a.end_date)+'</div></div>'+SB(a.status)+'</div>';}).join('')||'<div class="text-muted text-sm">Aucun</div>';
var gmH=(d.groupMembers||[]).length?'<div class="card" style="margin-bottom:14px"><div class="card-title" style="margin-bottom:8px">'+IC.users+' Membres du groupe</div>'+d.groupMembers.map(function(g){return '<span class="linked-member">'+E(g.prenom)+' '+E(g.nom)+' '+SB(g.pack_status)+'</span>';}).join('')+'</div>':'';
openModal(m.prenom+' '+m.nom,'<div class="profile-header"><div class="avatar avatar-xl" id="vav">'+E(m.avatar)+'</div><div class="profile-info"><div class="name">'+E(m.prenom)+' '+E(m.nom)+'</div><div class="sub">'+E(m.email||'\u2014')+' \u00b7 '+E(m.telephone||'\u2014')+(m.cin?' \u00b7 CIN: '+E(m.cin):'')+'</div><div style="margin-top:8px">'+SB(m.pack_status)+(m.ville?' '+B(m.ville,'badge-muted'):'')+'</div></div></div>'+gmH+(m.pack_type?'<div class="card" style="margin-bottom:14px"><div class="card-title" style="margin-bottom:10px">Abonnement Actuel</div><div class="grid-2"><div><div class="text-xs text-muted">Pack</div><div class="fw-700">'+(PL[m.pack_type]||m.pack_type)+'</div></div><div><div class="text-xs text-muted">Expire</div><div class="fw-700">'+fmtD(m.pack_end)+' ('+dLeft(m.pack_end)+'j)</div></div></div></div>':'')+'<div style="margin-bottom:14px"><div class="card-title" style="margin-bottom:10px">Historique ('+d.abonnements.length+')</div>'+ah+'</div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Fermer</button><button class="btn btn-secondary" data-act="editMembre" data-id="'+m.id+'" onclick="closeModal()">Modifier</button><button class="btn btn-primary" data-act="aboMembre" data-id="'+m.id+'" onclick="closeModal()">Nouvel Abo</button></div>','modal-lg');
// Load photo in modal
if(m.photo_path){window.api.membres.getPhoto(m.photo_path).then(function(p){if(p.success){var el=document.getElementById('vav');if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.classList.add('avatar-photo');el.textContent='';}}});}}

async function editMembre(id){var d=await window.api.membres.get(id);if(d.membre)showMembreModal(d.membre);}

async function delMembre(id){
  var d=await window.api.membres.get(id);
  var activeAbos=(d.abonnements||[]).filter(function(a){return a.status==='actif';});
  var msg;
  if(activeAbos.length>0){
    msg='Ce membre possède '+activeAbos.length+' abonnement(s) actif(s). La suppression annulera également ces abonnements. Continuer ?';
  }else{
    msg='Supprimer ce membre définitivement ? Cette action est irréversible.';
  }
  confirmDialog(msg,async function(){
    var r=await window.api.membres.delete(id);
    if(r.success){toast('Membre supprimé'+(r.cancelledAbos?' ('+r.cancelledAbos+' abo annulé)':''));nav('membres');}
    else toast(r.message,'error');
  });
}

// \u2550\u2550 ABONNEMENTS - with member images, pack persons display, search bar, editable amounts \u2550\u2550
async function pgAbo(el){
  var list=await window.api.abonnements.listExpanded();
  var today=new Date().toISOString().split('T')[0];
  var sortKey='date-desc';
  el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Abonnements</div><div class="page-subtitle" id="abcnt">'+list.length+' abonnements</div></div><div class="page-actions">'+(HP('abonnements','create')?'<button class="btn btn-primary" id="nab">+ Nouveau</button>':'')+'</div></div><div class="table-container"><div class="table-toolbar"><input type="text" class="search-input" id="sab-search" placeholder="Rechercher membre (titre ou groupe)..."><select id="abosort" class="form-select" style="width:190px"><option value="date-desc">Plus récents</option><option value="date-asc">Plus anciens</option><option value="prix-desc">Prix décroissant</option><option value="prix-asc">Prix croissant</option><option value="expiration-asc">Expiration proche</option><option value="statut-actif">Actifs d\'abord</option></select></div><div id="abo-list"></div></div></div>';

  function computeStatus(a){if(a.status==='actif'&&a.end_date&&a.end_date<today)return 'expiré';return a.status;}

  function sortAbos(data){return data.slice().sort(function(a,b){if(sortKey==='date-asc')return (a.created_at||'').localeCompare(b.created_at||'');if(sortKey==='prix-desc')return (b.price||0)-(a.price||0);if(sortKey==='prix-asc')return (a.price||0)-(b.price||0);if(sortKey==='expiration-asc'){if(!a.end_date&&!b.end_date)return 0;if(!a.end_date)return 1;if(!b.end_date)return -1;return a.end_date.localeCompare(b.end_date);}if(sortKey==='statut-actif'){var sa=computeStatus(a),sb=computeStatus(b);if(sa==='actif'&&sb!=='actif')return -1;if(sa!=='actif'&&sb==='actif')return 1;return 0;}return (b.created_at||'').localeCompare(a.created_at||'');});}

  function renderAbos(data){
    document.getElementById('abcnt').textContent=data.length+' abonnements';
    var sorted=sortAbos(data);
    var html='';
    sorted.forEach(function(a){
      var status=computeStatus(a);
      var allMembers=[{id:a.membre_id,prenom:a.prenom,nom:a.nom,email:a.email,photo_path:a.photo_path,avatar:a.avatar,is_leader:true}].concat((a.linked||[]).map(function(m){return Object.assign({},m,{is_leader:false});}));
      var packColor=a.pack_type==='TWO_PERSONS'?'#3B82F6':a.pack_type==='THREE_PERSONS'?'#A855F7':'var(--primary)';
      var totalPersons=allMembers.length;
      var isExpired=status==='expiré';

      html+='<div class="abo-group" style="margin-bottom:18px;border:1px solid '+(status==='actif'?packColor+'40':isExpired?'rgba(239,68,68,0.3)':'var(--border)')+'20;border-radius:var(--radius);overflow:hidden'+(isExpired?';opacity:0.75':'')+';">';
      html+='<div class="abo-group-header" style="background:'+(isExpired?'rgba(239,68,68,0.06)':packColor+'10')+';padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid '+(isExpired?'rgba(239,68,68,0.15)':packColor+'20')+';cursor:pointer" onclick="viewAboGroup('+a.id+')">';
      html+='<div style="display:flex;gap:16px;align-items:center">';
      html+='<div><div class="fw-700" style="color:'+(isExpired?'var(--danger)':packColor)+';font-size:14px">'+(PL[a.pack_type]||a.pack_type)+'</div>';
      html+='<div class="text-xs text-muted">'+B(DL[a.duration]||a.duration,'badge-muted')+' · '+fmtD(a.start_date)+' → '+fmtD(a.end_date)+'</div></div>';
      html+='<div class="fw-700" style="color:'+(isExpired?'var(--danger)':packColor)+'">'+fmt(a.price)+'</div>';
      html+=SB(status);
      html+='<div class="text-xs badge badge-muted">'+totalPersons+' personne(s)</div>';
      html+='</div>';
      html+='<div class="flex gap-1" onclick="event.stopPropagation()">';
      html+=(status==='actif'&&HP('abonnements','edit')?'<button class="btn btn-xs btn-ghost" onclick="editAbo('+a.id+')">'+IC.edit+'</button>':'');
      html+=(status==='actif'&&HP('abonnements','delete')?'<button class="btn btn-xs btn-danger" onclick="cancelAbo('+a.id+')">Annuler</button>':'');
      html+='</div></div>';

      html+='<div>';
      allMembers.forEach(function(m,idx){
        html+='<div class="abo-member-row" style="padding:10px 16px;display:flex;align-items:center;gap:12px;'+(idx<allMembers.length-1?'border-bottom:1px solid var(--border)':'')+'">';
        html+='<div class="avatar avatar-sm" id="abav-'+a.id+'-'+m.id+'">'+E((m.prenom||'?').charAt(0))+'</div>';
        html+='<div style="flex:1"><div class="fw-600" style="font-size:13px">'+E(m.prenom||'')+' '+E(m.nom||'')+(m.is_leader?' <span class="badge badge-primary" style="font-size:10px">Titulaire</span>':'<span class="badge badge-muted" style="font-size:10px">Membre</span>')+'</div>';
        html+='<div class="text-xs text-muted">'+E(m.email||'—')+'</div></div>';
        html+='<button class="btn btn-xs btn-ghost" data-act="viewMembre" data-id="'+m.id+'">'+IC.eye+'</button>';
        html+='</div>';
      });
      html+='</div></div>';
    });
    document.getElementById('abo-list').innerHTML=html||'<div class="empty-state">Aucun abonnement</div>';

    sorted.forEach(function(a){
      var allM=[{id:a.membre_id,photo_path:a.photo_path,avatar:a.avatar}].concat(a.linked||[]);
      allM.forEach(function(m){
        if(m.photo_path){
          window.api.membres.getPhoto(m.photo_path).then(function(p){
            if(p.success){
              var el=document.getElementById('abav-'+a.id+'-'+m.id);
              if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.style.backgroundSize='cover';el.style.backgroundPosition='center';el.textContent='';}
            }
          });
        }
      });
    });
  }

  renderAbos(list);

  document.getElementById('abosort').onchange=function(){sortKey=this.value;renderAbos(list);};

  document.getElementById('sab-search').oninput=function(){
    var q=this.value.trim().toLowerCase();
    if(q.length<2){renderAbos(list);return;}
    var filtered=list.filter(function(a){
      var leaderMatch=((a.nom||'')+(a.prenom||'')+(a.email||'')).toLowerCase().indexOf(q)>=0;
      var linkedMatch=(a.linked||[]).some(function(m){return ((m.nom||'')+(m.prenom||'')+(m.email||'')).toLowerCase().indexOf(q)>=0;});
      return leaderMatch||linkedMatch;
    });
    renderAbos(filtered);
  };

  var nab=document.getElementById('nab');if(nab)nab.onclick=function(){showAboModal();};
}

async function cancelAbo(id){confirmDialog('Annuler cet abonnement\u00a0? Le montant sera rembours\u00e9.',async function(){var r=await window.api.abonnements.delete(id,S.user.id);if(r.success){toast('Annul\u00e9 et rembours\u00e9');nav('abonnements');}else toast(r.message,'error');});}

// View group info for an abonnement
async function viewAboGroup(id){
  var d=await window.api.abonnements.getGroup(id);
  if(!d.success){toast(d.message||'Erreur','error');return;}
  var a=d.abo;var linked=d.linkedMembers||[];
  var packColor=a.pack_type==='TWO_PERSONS'?'#3B82F6':a.pack_type==='THREE_PERSONS'?'#A855F7':'var(--primary)';
  var persCount=(a.persons_count||1);

  // Build member cards
  var ownerCard='<div class="group-member-card" style="border-left:3px solid '+packColor+'"><div class="avatar" id="gm-av-owner">'+E(a.avatar||'?')+'</div><div class="gm-info"><div class="gm-name">'+E(a.prenom)+' '+E(a.nom)+' '+B('Titulaire','badge-primary')+'</div><div class="gm-detail">'+E(a.email||'\u2014')+' \u00b7 '+E(a.telephone||'\u2014')+'</div></div></div>';

  var linkedCards=linked.map(function(m){
    return '<div class="group-member-card" style="border-left:3px solid '+packColor+'"><div class="avatar" id="gm-av-'+m.id+'">'+E(m.avatar||'?')+'</div><div class="gm-info"><div class="gm-name">'+E(m.prenom)+' '+E(m.nom)+' '+SB(m.pack_status)+'</div><div class="gm-detail">'+E(m.email||'\u2014')+' \u00b7 '+E(m.telephone||'\u2014')+'</div></div><button class="btn btn-xs btn-ghost" data-act="viewMembre" data-id="'+m.id+'" onclick="closeModal()">'+IC.eye+'</button></div>';
  }).join('');

  // Group names from JSON
  var grpNames=d.groupNames||[];
  var extraNames='';
  if(grpNames.length>linked.length){
    var extra=grpNames.slice(linked.length);
    extraNames='<div class="text-xs text-muted" style="padding:8px">Autres: '+extra.map(function(g){return E(g.name||'');}).join(', ')+'</div>';
  }

  openModal('Abonnement #'+id+' \u2014 '+PL[a.pack_type]||a.pack_type,'<div class="card" style="margin-bottom:16px;border-color:'+packColor+'30;background:'+packColor+'08"><div class="flex justify-between items-center"><div><div class="fw-700" style="color:'+packColor+'">'+(PL[a.pack_type]||a.pack_type)+' \u00b7 '+(DL[a.duration]||a.duration)+'</div><div class="text-xs text-muted">'+fmtD(a.start_date)+' \u2192 '+fmtD(a.end_date)+' \u00b7 '+persCount+' personne(s)</div></div><div class="cart-total" style="color:'+packColor+'">'+fmt(a.price)+'</div></div></div><div style="margin-bottom:12px"><div class="text-xs fw-700 text-muted" style="margin-bottom:8px">MEMBRES DU GROUPE ('+persCount+')</div>'+ownerCard+linkedCards+extraNames+'</div>'+(a.notes?'<div class="text-xs" style="padding:10px;background:var(--bg-surface);border-radius:var(--radius-sm);margin-bottom:12px"><strong>Notes:</strong> '+E(a.notes)+'</div>':'')+'<div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Fermer</button>'+(a.status==='actif'&&HP('abonnements','edit')?'<button class="btn btn-ghost" data-act="editAbo" data-id="'+id+'" onclick="closeModal()">'+IC.edit+' Modifier</button>':'')+'<button class="btn btn-ghost" data-act="viewMembre" data-id="'+a.membre_id+'" onclick="closeModal()">Voir le titulaire</button></div>','modal-lg');

  // Load photos
  if(a.photo_path){window.api.membres.getPhoto(a.photo_path).then(function(p){if(p.success){var el=document.getElementById('gm-av-owner');if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.classList.add('avatar-photo');el.textContent='';}}});}
  linked.forEach(function(m){if(m.photo_path){window.api.membres.getPhoto(m.photo_path).then(function(p){if(p.success){var el=document.getElementById('gm-av-'+m.id);if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.classList.add('avatar-photo');el.textContent='';}}});}});
}

// Edit existing abonnement (end date, notes, price)
async function editAbo(id){
  var list=await window.api.abonnements.list();
  var abo=list.find(function(a){return a.id===id;});
  if(!abo)return;
  openModal('Modifier Abonnement #'+id,'<div class="card" style="margin-bottom:16px;padding:14px"><div class="fw-700">'+E(abo.prenom)+' '+E(abo.nom)+'</div><div class="text-sm text-muted">'+(PL[abo.pack_type]||abo.pack_type)+' \u00b7 '+(DL[abo.duration]||abo.duration)+' \u00b7 '+fmt(abo.price)+'</div></div><div class="form-group"><label class="form-label">Date de fin</label><input id="eaed" type="date" class="form-input" value="'+abo.end_date+'"></div><div class="form-group"><label class="form-label">Notes</label><textarea id="ean" class="form-textarea">'+(abo.notes?E(abo.notes):'')+'</textarea></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="sea">Enregistrer</button></div>');
  document.getElementById('sea').onclick=async function(){
    var r=await window.api.abonnements.update(id,{end_date:document.getElementById('eaed').value,notes:document.getElementById('ean').value.trim()},S.user.id);
    if(r.success){toast('Modifi\u00e9');closeModal();nav('abonnements');}else toast(r.message,'error');
  };
}

// Show Abonnement Modal - with selected member names on top, editable price, pack display
async function showAboModal(membreId){
  var selId=membreId||null,selPack=null,selDur='MONTHLY',grp=[];
  var selMembreName='';

  // If membreId given, load name
  if(membreId){
    var md=await window.api.membres.get(membreId);
    if(md.membre)selMembreName=md.membre.prenom+' '+md.membre.nom;
  }

  var todayDef=new Date().toISOString().split('T')[0];
  var endDef=new Date(Date.now()+30*86400000).toISOString().split('T')[0];
  var srch=membreId?'':'<div class="form-group"><label class="form-label">Membre principal *</label><input id="abs" class="form-input" placeholder="Rechercher un membre..."><div id="absr" style="margin-top:6px"></div></div>';

  openModal('Nouvel Abonnement','<div id="abo-selected-members" style="margin-bottom:16px"></div>'+srch+'<div class="form-group"><label class="form-label">Pack</label><div class="pack-options" id="po">'+Object.keys(PL).map(function(k){return '<div class="pack-option" data-pack="'+k+'"><div><div class="pack-option-name">'+PL[k]+'</div><div class="pack-option-sub">'+PN[k]+' personne(s)</div></div><div class="pack-option-price" id="pp-'+k+'">—</div></div>';}).join('')+'</div></div><div class="form-group"><label class="form-label">Durée</label><div class="type-tabs"><div class="type-tab active" data-dur="MONTHLY">Mensuel</div><div class="type-tab" data-dur="ANNUAL">Annuel</div></div></div><div id="grps" style="display:none"><div class="form-group"><label class="form-label">Membres du groupe</label><div id="grpl"></div><input id="grpsi" class="form-input" placeholder="Rechercher un membre..." style="margin-top:8px"><div id="grpsr" style="margin-top:6px"></div></div></div><div class="form-group"><label class="form-label">Prix personnalisé (MAD) - laisser vide pour le prix par défaut</label><input id="abcp" type="number" class="form-input" placeholder="Prix automatique"></div><div class="form-row"><div class="form-group"><label class="form-label">Date début</label><input id="abd" type="date" class="form-input" value="'+todayDef+'"></div><div class="form-group"><label class="form-label">Date fin</label><input id="abf" type="date" class="form-input" value="'+endDef+'"></div></div><div class="form-row"><div class="form-group"><label class="form-label">Mode</label><select id="abm" class="form-select"><option value="espèces">Espèces</option><option value="carte">Carte</option><option value="virement">Virement</option></select></div><div class="form-group"><label class="form-label">Notes</label><input id="abn" class="form-input"></div></div><div id="absum" style="display:none" class="summary-card"></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="creer-abo-btn">Créer l\'abonnement</button></div>');

  // Update selected members display on top
  function updateSelectedDisplay(){
    var html='';
    if(selId&&selMembreName){
      html+='<div class="linked-member" style="font-size:13px">\ud83d\udc64 '+E(selMembreName)+' <span class="badge badge-primary" style="margin-left:4px">Principal</span></div>';
    }
    grp.forEach(function(g,i){
      html+='<div class="linked-member" style="font-size:13px">\ud83d\udc64 '+E(g.name)+' <span class="remove" onclick="window._rmGrp('+i+')">\u2715</span></div>';
    });
    document.getElementById('abo-selected-members').innerHTML=html?'<div class="card" style="padding:12px;background:var(--primary-bg);border-color:rgba(99,102,241,0.15)"><div class="text-xs fw-700 text-muted" style="margin-bottom:6px">MEMBRES S\u00c9LECTIONN\u00c9S</div>'+html+'</div>':'';
  }

  function up(){Object.keys(PL).forEach(function(k){var e=document.getElementById('pp-'+k);if(e)e.textContent=fmt(PP[k][selDur]);});uSum();updateSelectedDisplay();}
  function uSum(){var s=document.getElementById('absum');if(selPack){var defaultP=PP[selPack][selDur];var customP=parseFloat(document.getElementById('abcp').value);var price=customP>0?customP:defaultP;s.style.display='';s.innerHTML='<div class="flex justify-between items-center"><div><div class="fw-700">'+PL[selPack]+' \u00b7 '+DL[selDur]+'</div><div class="text-xs text-muted">'+PN[selPack]+' personne(s)'+(grp.length?' \u00b7 Groupe: '+grp.map(function(g){return g.name;}).join(', '):'')+'</div></div><div class="cart-total">'+fmt(price)+'</div></div>';}else s.style.display='none';}
  function uGrp(){var sec=document.getElementById('grps');if(!selPack){sec.style.display='none';return;}var need=PN[selPack]-1;if(need>0){sec.style.display='';document.getElementById('grpl').innerHTML=grp.map(function(g,i){return '<span class="linked-member">'+E(g.name)+' <span class="remove" onclick="window._rmGrp('+i+')">\u2715</span></span>';}).join('')+(grp.length<need?'<div class="text-muted text-xs" style="margin-top:6px">Encore '+(need-grp.length)+' membre(s) \u00e0 ajouter</div>':'<div class="text-xs fw-600" style="margin-top:6px;color:var(--success)">\u2713 Groupe complet</div>');}else{sec.style.display='none';grp=[];}}
  window._rmGrp=function(i){grp.splice(i,1);uGrp();uSum();updateSelectedDisplay();};

  up();
  if(membreId)updateSelectedDisplay();

  // Custom price updates summary
  document.getElementById('abcp').oninput=function(){uSum();};

  document.querySelectorAll('[data-dur]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-dur]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');selDur=t.dataset.dur;var sd=document.getElementById('abd');if(sd&&sd.value){var ms=selDur==='MONTHLY'?30:365;document.getElementById('abf').value=new Date(new Date(sd.value).getTime()+ms*86400000).toISOString().split('T')[0];}up();};});
  // Auto-update end date when start date changes
  var abdEl=document.getElementById('abd');
  if(abdEl)abdEl.onchange=function(){var ms=selDur==='MONTHLY'?30:365;document.getElementById('abf').value=new Date(new Date(this.value).getTime()+ms*86400000).toISOString().split('T')[0];};

  document.querySelectorAll('.pack-option').forEach(function(o){o.onclick=function(){document.querySelectorAll('.pack-option').forEach(function(x){x.classList.remove('selected');});o.classList.add('selected');selPack=o.dataset.pack;grp=[];uSum();uGrp();updateSelectedDisplay();};});

  if(!membreId){
    var si=document.getElementById('abs');
    if(si)si.oninput=async function(){var q=this.value.trim();if(q.length<2){document.getElementById('absr').innerHTML='';return;}var res=await window.api.membres.search(q);document.getElementById('absr').innerHTML=res.map(function(m){return '<div class="search-result-item" data-mid="'+m.id+'" data-mname="'+E(m.prenom)+' '+E(m.nom)+'"><div class="avatar avatar-sm" id="absav-'+m.id+'">'+E(m.avatar)+'</div><div class="fw-600">'+E(m.prenom)+' '+E(m.nom)+'</div></div>';}).join('');
    // Load search result photos
    res.forEach(function(m){if(m.photo_path){window.api.membres.getPhoto(m.photo_path).then(function(p){if(p.success){var el=document.getElementById('absav-'+m.id);if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.classList.add('avatar-photo');el.textContent='';}}});}});
    document.getElementById('absr').onclick=function(e){var it=e.target.closest('[data-mid]');if(it){selId=parseInt(it.dataset.mid);selMembreName=it.dataset.mname;si.value=it.dataset.mname;document.getElementById('absr').innerHTML=B('\u2713 '+it.dataset.mname,'badge-success');updateSelectedDisplay();}};};
  }

  var gsi=document.getElementById('grpsi');
  if(gsi)gsi.oninput=async function(){var q=this.value.trim();if(q.length<2){document.getElementById('grpsr').innerHTML='';return;}var res=await window.api.membres.search(q);var fil=res.filter(function(m){return m.id!==selId&&!grp.find(function(g){return g.id===m.id;});});document.getElementById('grpsr').innerHTML=fil.map(function(m){return '<div class="search-result-item" data-mid="'+m.id+'" data-mname="'+E(m.prenom)+' '+E(m.nom)+'"><div class="avatar avatar-sm">'+E(m.avatar)+'</div><div class="fw-600">'+E(m.prenom)+' '+E(m.nom)+'</div></div>';}).join('');
  document.getElementById('grpsr').onclick=function(e){var it=e.target.closest('[data-mid]');if(it){var need=PN[selPack]-1;if(grp.length>=need){toast('Groupe complet','info');return;}grp.push({id:parseInt(it.dataset.mid),name:it.dataset.mname});gsi.value='';document.getElementById('grpsr').innerHTML='';uGrp();uSum();updateSelectedDisplay();}};};

  document.getElementById('creer-abo-btn').onclick=async function(){var mid=selId;if(!mid){toast('Sélectionnez un membre','error');return;}if(!selPack){toast('Sélectionnez un pack','error');return;}var need=PN[selPack]-1;if(need>0&&grp.length<need){toast('Groupe incomplet - encore '+(need-grp.length)+' membre(s)','error');return;}var customPrice=parseFloat(document.getElementById('abcp').value);var startDate=document.getElementById('abd').value;var endDate=document.getElementById('abf').value;if(!startDate||!endDate){toast('Dates requises','error');return;}if(endDate<=startDate){toast('La date de fin doit être après la date de début','error');return;}var r=await window.api.abonnements.create({membreId:mid,packType:selPack,duration:selDur,customPrice:customPrice>0?customPrice:null,groupMembers:grp.length?grp:null,notes:document.getElementById('abn').value.trim(),modePaiement:document.getElementById('abm').value,userId:S.user.id,startDate:startDate,endDate:endDate});if(r.success){toast('Abonnement créé!');closeModal();nav('abonnements');}else toast(r.message,'error');};
}

// \u2550\u2550 ACCES \u2550\u2550
async function pgAcces(el){var list=await window.api.acces.list();el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Acc\u00e8s Journ\u00e9e</div><div class="page-subtitle">'+list.length+'</div></div><div class="page-actions">'+(HP('acces','create')?'<button class="btn btn-primary" id="nac">+ Nouvel Acc\u00e8s</button>':'')+'</div></div><div class="table-container"><div class="table-scroll"><table><thead><tr><th>Personne</th><th>Type</th><th>Prix</th><th>Date</th><th>Statut</th><th>Actions</th></tr></thead><tbody>'+(list.length?list.map(function(a){return '<tr><td class="fw-600">'+(a.membre_nom?E(a.membre_prenom+' '+a.membre_nom):E(a.nom_visiteur||'Visiteur'))+'</td><td>'+B(a.access_type==='HALF_DAY'?'Demi-J':'Journ\u00e9e','badge-info')+'</td><td class="fw-700" style="color:var(--primary)">'+fmt(a.price)+'</td><td class="text-sm">'+fmtD(a.access_date)+'</td><td>'+SB(a.status)+'</td><td>'+(a.status==='actif'?'<button class="btn btn-xs btn-danger" data-act="cancelAcces" data-id="'+a.id+'">Annuler</button>':'')+'</td></tr>';}).join(''):'<tr><td colspan="6"><div class="empty-state">Aucun</div></td></tr>')+'</tbody></table></div></div></div>';var nb=document.getElementById('nac');if(nb)nb.onclick=showAccesModal;}

async function cancelAcces(id){confirmDialog('Annuler cet acc\u00e8s\u00a0?',async function(){var r=await window.api.acces.delete(id,S.user.id);if(r.success){toast('Annul\u00e9');nav('acces');}else toast(r.message,'error');});}

function showAccesModal(){var selMId=null,pt='membre',at='HALF_DAY';openModal('Nouvel Acc\u00e8s','<div class="form-group"><label class="form-label">Type</label><div class="type-tabs"><div class="type-tab active" data-pt="membre">Membre</div><div class="type-tab" data-pt="visiteur">Visiteur</div></div></div><div id="acms"><div class="form-group"><label class="form-label">Membre</label><input id="acs" class="form-input" placeholder="Rechercher..."><div id="acsr" style="margin-top:6px"></div></div></div><div id="acvs" style="display:none"><div class="form-row"><div class="form-group"><label class="form-label">Nom *</label><input id="acn" class="form-input"></div><div class="form-group"><label class="form-label">T\u00e9l</label><input id="act" class="form-input"></div></div></div><div class="form-group"><label class="form-label">Type</label><div class="type-tabs"><div class="type-tab active" data-at="HALF_DAY">Demi-J (20 MAD)</div><div class="type-tab" data-at="FULL_DAY">Journ\u00e9e (30 MAD)</div></div></div><div class="form-group"><label class="form-label">Mode</label><select id="acm" class="form-select"><option value="esp\u00e8ces">Esp\u00e8ces</option><option value="carte">Carte</option></select></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="sac">Enregistrer</button></div>');
document.querySelectorAll('[data-pt]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-pt]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');pt=t.dataset.pt;document.getElementById('acms').style.display=pt==='membre'?'':'none';document.getElementById('acvs').style.display=pt==='visiteur'?'':'none';};});
document.querySelectorAll('[data-at]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-at]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');at=t.dataset.at;};});
document.getElementById('acs').oninput=async function(){var q=this.value.trim();if(q.length<2){document.getElementById('acsr').innerHTML='';return;}var res=await window.api.membres.search(q);document.getElementById('acsr').innerHTML=res.map(function(m){return '<div class="search-result-item" data-mid="'+m.id+'" data-mn="'+E(m.prenom)+' '+E(m.nom)+'">'+E(m.prenom)+' '+E(m.nom)+'</div>';}).join('');document.getElementById('acsr').onclick=function(e){var it=e.target.closest('[data-mid]');if(it){selMId=parseInt(it.dataset.mid);document.getElementById('acs').value=it.dataset.mn;document.getElementById('acsr').innerHTML=B('\u2713','badge-success');}};};
document.getElementById('sac').onclick=async function(){var d={accessType:at,modePaiement:document.getElementById('acm').value,userId:S.user.id};if(pt==='membre'){if(!selMId){toast('Membre requis','error');return;}d.membreId=selMId;}else{d.nomVisiteur=document.getElementById('acn').value.trim();if(!d.nomVisiteur){toast('Nom requis','error');return;}d.telephoneVisiteur=document.getElementById('act').value.trim();}var r=await window.api.acces.create(d);if(r.success){toast('Acc\u00e8s enregistr\u00e9!');closeModal();nav('acces');}else toast(r.message,'error');};}

// \u2550\u2550 RESERVATIONS \u2550\u2550
async function pgRes(el){var list=await window.api.reservations.list();el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">R\u00e9servations</div><div class="page-subtitle">'+list.length+'</div></div><div class="page-actions">'+(HP('salles','edit')?'<button class="btn btn-secondary" id="msl">Salles</button>':'')+(HP('reservations','create')?'<button class="btn btn-primary" id="nres">+ R\u00e9server</button>':'')+'</div></div><div class="table-container"><div class="table-scroll"><table><thead><tr><th>Personne</th><th>Salle</th><th>Date</th><th>Dur\u00e9e</th><th>Prix</th><th>Statut</th><th>Actions</th></tr></thead><tbody>'+(list.length?list.map(function(r){var nm=r.nom?E(r.prenom||'')+' '+E(r.nom):E(r.nom_externe||'\u2014');return '<tr><td class="fw-600">'+nm+'</td><td>'+E(r.salle_name)+'</td><td class="text-sm">'+fmtD(r.date_reservation)+'</td><td>'+B(r.duration==='HALF_DAY'?'\u00bd J':'J','badge-info')+'</td><td class="fw-700" style="color:var(--primary)">'+fmt(r.price)+'</td><td>'+SB(r.status)+'</td><td>'+(r.status!=='annul\u00e9e'&&HP('reservations','delete')?'<button class="btn btn-xs btn-danger" data-act="cancelRes" data-id="'+r.id+'">Annuler</button>':'')+'</td></tr>';}).join(''):'<tr><td colspan="7"><div class="empty-state">Aucune</div></td></tr>')+'</tbody></table></div></div></div>';
var ms=document.getElementById('msl');if(ms)ms.onclick=manageSalles;var nr=document.getElementById('nres');if(nr)nr.onclick=showResModal;}

async function cancelRes(id){confirmDialog('Annuler cette r\u00e9servation\u00a0?',async function(){var r=await window.api.reservations.delete(id,S.user.id);if(r.success){toast('Annul\u00e9e');nav('reservations');}else toast(r.message,'error');});}
async function manageSalles(){var salles=await window.api.salles.list();openModal('Salles','<div>'+salles.map(function(s){return '<div class="room-card" style="margin-bottom:10px"><div class="room-emoji">'+s.emoji+'</div><div class="room-info"><div class="room-name">'+E(s.name)+'</div><div class="room-sub">'+E(s.capacity)+' \u00b7 '+s.half_day_price+'/'+s.full_day_price+' MAD</div></div><div class="flex gap-1"><button class="btn btn-xs btn-ghost" data-act="editSalle" data-id="'+s.id+'">'+IC.edit+'</button><button class="btn btn-xs btn-danger" data-act="delSalle" data-id="'+s.id+'">'+IC.trash+'</button></div></div>';}).join('')+'</div><div class="divider"></div><button class="btn btn-primary btn-full" id="nsl">+ Ajouter</button>','modal-lg');document.getElementById('nsl').onclick=function(){showSalleModal();};}
function showSalleModal(ed){var isE=!!ed;openModal(isE?'Modifier':'Nouvelle Salle','<div class="form-row"><div class="form-group"><label class="form-label">Nom *</label><input id="sln" class="form-input" value="'+(isE?E(ed.name):'')+'"></div><div class="form-group"><label class="form-label">Emoji</label><input id="sle" class="form-input" value="'+(isE?E(ed.emoji):'\ud83c\udfe2')+'" style="width:80px"></div></div><div class="form-row"><div class="form-group"><label class="form-label">Capacit\u00e9</label><input id="slc" class="form-input" value="'+(isE?E(ed.capacity):'')+'"></div><div class="form-group"><label class="form-label">Couleur</label><input id="slcol" type="color" value="'+(isE?ed.color||'#6366f1':'#6366f1')+'" style="width:60px;height:38px;border:none"></div></div><div class="form-row"><div class="form-group"><label class="form-label">\u00bd J (MAD)</label><input id="slhp" type="number" class="form-input" value="'+(isE?ed.half_day_price:20)+'"></div><div class="form-group"><label class="form-label">Journ\u00e9e (MAD)</label><input id="slfp" type="number" class="form-input" value="'+(isE?ed.full_day_price:30)+'"></div></div><div class="form-group"><label class="form-label">\u00c9quipements</label><input id="slam" class="form-input" value="'+(isE&&ed.amenities?ed.amenities.join(', '):'')+'"></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="ssl">'+(isE?'Enregistrer':'Cr\u00e9er')+'</button></div>');document.getElementById('ssl').onclick=async function(){var d={name:document.getElementById('sln').value.trim(),emoji:document.getElementById('sle').value.trim()||'\ud83c\udfe2',capacity:document.getElementById('slc').value.trim(),half_day_price:parseFloat(document.getElementById('slhp').value)||20,full_day_price:parseFloat(document.getElementById('slfp').value)||30,color:document.getElementById('slcol').value,amenities:document.getElementById('slam').value.split(',').map(function(s){return s.trim();}).filter(Boolean)};if(!d.name){toast('Nom requis','error');return;}var r;if(isE)r=await window.api.salles.update(ed.id,d);else r=await window.api.salles.create(d);if(r.success){toast(isE?'Modifi\u00e9e':'Cr\u00e9\u00e9e');closeModal();manageSalles();}else toast(r.message,'error');};}
async function editSalle(id){var s=await window.api.salles.get(id);if(s)showSalleModal(s);}
async function delSalle(id){var r=await window.api.salles.delete(id);if(r.success){toast('Supprim\u00e9e');manageSalles();}else toast(r.message,'error');}

async function showResModal(){var salles=await window.api.salles.list();var selS=null,selD='HALF_DAY',pt='membre',selMId=null;var today=new Date().toISOString().split('T')[0];openModal('R\u00e9servation','<div class="form-group"><label class="form-label">R\u00e9servant</label><div class="type-tabs"><div class="type-tab active" data-rt="membre">Membre</div><div class="type-tab" data-rt="externe">Externe</div></div></div><div id="rms"><div class="form-group"><label class="form-label">Membre *</label><input id="rss" class="form-input" placeholder="Rechercher..."><div id="rssr" style="margin-top:6px"></div></div></div><div id="res" style="display:none"><div class="form-row"><div class="form-group"><label class="form-label">Nom *</label><input id="ren" class="form-input"></div><div class="form-group"><label class="form-label">T\u00e9l</label><input id="ret" class="form-input"></div></div></div><div class="form-group"><label class="form-label">Salle *</label><div class="room-cards">'+salles.map(function(s){return '<div class="room-card" data-sc="'+s.code+'" style="border-left:4px solid '+(s.color||'var(--primary)')+'"><div class="room-emoji">'+s.emoji+'</div><div class="room-info"><div class="room-name">'+E(s.name)+'</div><div class="room-sub">'+E(s.capacity)+'</div></div><div class="room-price" id="rp-'+s.code+'">\u2014</div></div>';}).join('')+'</div></div><div class="form-row"><div class="form-group"><label class="form-label">Date *</label><input id="rsd" type="date" class="form-input" value="'+today+'" min="'+today+'"></div><div class="form-group"><label class="form-label">Dur\u00e9e</label><div class="type-tabs"><div class="type-tab active" data-rd="HALF_DAY">\u00bd J</div><div class="type-tab" data-rd="FULL_DAY">Journ\u00e9e</div></div></div></div><div class="form-group"><label class="form-label">Mode</label><select id="rsm" class="form-select"><option value="esp\u00e8ces">Esp\u00e8ces</option><option value="carte">Carte</option><option value="virement">Virement</option></select></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="srs">Confirmer</button></div>','modal-lg');
function up(){salles.forEach(function(s){var e=document.getElementById('rp-'+s.code);if(e)e.textContent=(selD==='HALF_DAY'?s.half_day_price:s.full_day_price)+' MAD';});}up();
document.querySelectorAll('[data-rt]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-rt]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');pt=t.dataset.rt;document.getElementById('rms').style.display=pt==='membre'?'':'none';document.getElementById('res').style.display=pt==='externe'?'':'none';};});
document.querySelectorAll('[data-rd]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-rd]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');selD=t.dataset.rd;up();};});
document.querySelectorAll('.room-card[data-sc]').forEach(function(c){c.onclick=function(){document.querySelectorAll('.room-card[data-sc]').forEach(function(x){x.classList.remove('selected');});c.classList.add('selected');selS=c.dataset.sc;};});
document.getElementById('rss').oninput=async function(){var q=this.value.trim();if(q.length<2){document.getElementById('rssr').innerHTML='';return;}var r=await window.api.membres.search(q);document.getElementById('rssr').innerHTML=r.map(function(m){return '<div class="search-result-item" data-mid="'+m.id+'" data-mn="'+E(m.prenom)+' '+E(m.nom)+'">'+E(m.prenom)+' '+E(m.nom)+'</div>';}).join('');document.getElementById('rssr').onclick=function(e){var it=e.target.closest('[data-mid]');if(it){selMId=parseInt(it.dataset.mid);document.getElementById('rss').value=it.dataset.mn;document.getElementById('rssr').innerHTML=B('\u2713','badge-success');}};};
document.getElementById('srs').onclick=async function(){if(pt==='membre'&&!selMId){toast('Membre requis','error');return;}if(pt==='externe'&&!document.getElementById('ren').value.trim()){toast('Nom requis','error');return;}if(!selS){toast('Salle requise','error');return;}var d={salleId:selS,date:document.getElementById('rsd').value,duration:selD,modePaiement:document.getElementById('rsm').value,userId:S.user.id};if(pt==='membre')d.membreId=selMId;else{d.nomExterne=document.getElementById('ren').value.trim();d.telephoneExterne=document.getElementById('ret').value.trim();}var r=await window.api.reservations.create(d);if(r.success){toast('Confirm\u00e9e!');closeModal();nav('reservations');}else toast(r.message,'error');};}

// \u2550\u2550 CAISSE \u2550\u2550
async function pgCaisse(el){
  var today=new Date().toISOString().split('T')[0];
  var monthStart=today.substring(0,8)+'01';
  var opTypes=await window.api.operationTypes.list();

  el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Caisse</div><div class="page-subtitle">Gestion financi\u00e8re</div></div><div class="page-actions">'+(HP('caisse','create')?'<button class="btn btn-primary" id="nop">+ Op\u00e9ration</button>':'')+'</div></div><div class="stats-grid stats-grid-3" style="margin-bottom:24px" id="cstats"></div><div class="table-container"><div class="caisse-filters"><label class="text-xs fw-600 text-muted">Du</label><input type="date" id="cf-from" class="form-input" value="'+monthStart+'"><label class="text-xs fw-600 text-muted">Au</label><input type="date" id="cf-to" class="form-input" value="'+today+'"><select id="cf-type" class="form-select"><option value="">Tous types</option><option value="recette">Recettes</option><option value="depense">D\u00e9penses</option></select><select id="cf-optype" class="form-select"><option value="">Toutes cat\u00e9gories</option>'+opTypes.map(function(o){return '<option value="'+o.id+'">'+E(o.label)+'</option>';}).join('')+'</select><select id="cf-mode" class="form-select"><option value="">Tous modes</option><option value="esp\u00e8ces">Esp\u00e8ces</option><option value="carte">Carte</option><option value="virement">Virement</option><option value="ch\u00e8que">Ch\u00e8que</option></select><input type="text" id="cf-search" class="form-input" placeholder="Rechercher..." style="min-width:150px"><button class="btn btn-primary" id="cf-apply">Filtrer</button><button class="btn btn-ghost" id="cf-reset">R\u00e9init.</button></div><div class="table-scroll"><table><thead><tr><th>Type</th><th>Cat\u00e9gorie</th><th>Description</th><th>Montant</th><th>Mode</th><th>Date</th><th>\u00c9tat</th>'+(HP('caisse','delete')?'<th></th>':'')+'</tr></thead><tbody id="ctb"></tbody></table></div></div></div>';

  async function loadCaisse(){
    var opts={};
    var f=document.getElementById('cf-from').value;
    var t=document.getElementById('cf-to').value;
    if(f&&t){opts.dateFrom=f;opts.dateTo=t;}
    var tp=document.getElementById('cf-type').value;if(tp)opts.type=tp;
    var oti=document.getElementById('cf-optype').value;if(oti)opts.operationTypeId=parseInt(oti);
    var md=document.getElementById('cf-mode').value;if(md)opts.modePaiement=md;
    var sr=document.getElementById('cf-search').value.trim();if(sr)opts.search=sr;

    var tx=await window.api.caisse.list(opts);
    var st=await window.api.caisse.stats({dateFrom:f||monthStart,dateTo:t||today});

    document.getElementById('cstats').innerHTML='<div class="stat-card success"><div class="stat-icon-box">'+IC.dollar+'</div><div class="stat-content"><div class="stat-label">Recettes Jour</div><div class="stat-value">'+fmt(st.today.recettes)+'</div></div></div><div class="stat-card primary"><div class="stat-icon-box">'+IC.trending+'</div><div class="stat-content"><div class="stat-label">Recettes P\u00e9riode</div><div class="stat-value">'+fmt(st.period.recettes)+'</div><div class="stat-change">D\u00e9p: '+fmt(st.period.depenses)+'</div></div></div><div class="stat-card info"><div class="stat-icon-box">'+IC.dollar+'</div><div class="stat-content"><div class="stat-label">B\u00e9n\u00e9fice Net</div><div class="stat-value">'+fmt(st.period.recettes-st.period.depenses)+'</div></div></div>';

    document.getElementById('ctb').innerHTML=tx.length?tx.map(function(t){return '<tr style="'+(t.annule?'opacity:0.5':'')+'"><td>'+B(t.type,t.type==='recette'?'badge-success':'badge-danger')+'</td><td class="text-xs">'+E(t.operation_type_label||'\u2014')+'</td><td class="text-sm">'+E(t.description)+'</td><td class="fw-700" style="color:'+(t.type==='recette'?'var(--success)':'var(--danger)')+'">'+(t.type==='recette'?'+':'-')+fmt(t.montant)+'</td><td>'+B(t.mode_paiement||'esp\u00e8ces','badge-muted')+'</td><td class="text-xs">'+fmtDT(t.created_at)+'</td><td>'+(t.annule?B('Annul\u00e9','badge-danger'):B('OK','badge-success'))+'</td>'+(HP('caisse','delete')?'<td>'+(t.annule?'':'<button class="btn btn-xs btn-danger" data-act="delCaisse" data-id="'+t.id+'">'+IC.trash+'</button>')+'</td>':'')+'</tr>';}).join(''):'<tr><td colspan="8"><div class="empty-state">Aucune op\u00e9ration trouv\u00e9e</div></td></tr>';
  }

  loadCaisse();
  document.getElementById('cf-apply').onclick=loadCaisse;
  document.getElementById('cf-reset').onclick=function(){document.getElementById('cf-from').value=monthStart;document.getElementById('cf-to').value=today;document.getElementById('cf-type').value='';document.getElementById('cf-optype').value='';document.getElementById('cf-mode').value='';document.getElementById('cf-search').value='';loadCaisse();};
  var no=document.getElementById('nop');if(no)no.onclick=showCaisseModal;
}
async function delCaisse(id){var r=await window.api.caisse.delete(id);if(r.success){toast('Supprim\u00e9');nav('caisse');}else toast(r.message,'error');}
async function showCaisseModal(){
  var ots=await window.api.operationTypes.list();
  var stocks=await window.api.stocks.list();
  var ot='recette';var selStockId=null;var stockQty=1;

  openModal('Opération Caisse',
    '<div class="form-group"><label class="form-label">Type</label>'+
    '<div class="type-tabs">'+
      '<div class="type-tab active" data-ot="recette">Recette</div>'+
      '<div class="type-tab" data-ot="depense">Dépense</div>'+
      '<div class="type-tab" data-ot="consommation">📦 Consommer Stock</div>'+
    '</div></div>'+
    '<div class="form-group"><label class="form-label">Catégorie</label>'+
    '<select id="ots" class="form-select"><option value="">—</option>'+ots.map(function(o){return '<option value="'+o.id+'">'+E(o.label)+' ('+o.category+')</option>';}).join('')+'</select></div>'+
    '<div class="form-group"><label class="form-label">Description *</label><input id="odc" class="form-input"></div>'+
    '<div class="form-row">'+
      '<div class="form-group"><label class="form-label">Montant *</label><input id="omt" type="number" class="form-input" min="0"></div>'+
      '<div class="form-group" id="omd-grp"><label class="form-label">Mode</label><select id="omd" class="form-select"><option value="espèces">Espèces</option><option value="carte">Carte</option><option value="virement">Virement</option></select></div>'+
    '</div>'+
    '<div id="stock-link-sec" style="display:none;border:1px solid var(--border);border-radius:var(--radius);padding:14px;margin-bottom:12px">'+
      '<div class="fw-600 text-sm" style="margin-bottom:10px">📦 Lier à un produit stock <span class="text-muted fw-400">(optionnel pour dépense, obligatoire pour consommation)</span></div>'+
      '<div class="form-group" style="margin-bottom:8px"><label class="form-label">Produit</label>'+
      '<select id="stk-sel" class="form-select"><option value="">— Aucun produit lié</option>'+
      stocks.map(function(s){return '<option value="'+s.id+'" data-qty="'+s.quantity+'" data-price="'+s.sell_price+'">'+E(s.name)+' (stock: '+s.quantity+' '+E(s.unit)+')</option>';}).join('')+
      '</select></div>'+
      '<div class="form-row">'+
        '<div class="form-group"><label class="form-label">Quantité</label><input id="stk-qty" type="number" class="form-input" value="1" min="1"></div>'+
        '<div class="form-group"><label class="form-label">Stock actuel</label><input id="stk-cur" class="form-input" disabled placeholder="—"></div>'+
      '</div>'+
      '<div id="stk-info" class="text-xs text-muted" style="margin-top:4px"></div>'+
    '</div>'+
    '<div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="sop">Enregistrer</button></div>'
  );

  function refreshStockSection(){
    var sec=document.getElementById('stock-link-sec');
    if(ot==='consommation'){
      sec.style.display='';
      document.getElementById('omt').value='0';
      document.getElementById('omt').disabled=true;
      document.getElementById('omd-grp').style.display='none';
    }else if(ot==='depense'){
      sec.style.display='';
      document.getElementById('omt').disabled=false;
      document.getElementById('omd-grp').style.display='';
    }else{
      sec.style.display='none';
      document.getElementById('omt').disabled=false;
      document.getElementById('omd-grp').style.display='';
    }
  }

  document.querySelectorAll('[data-ot]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[data-ot]').forEach(function(x){x.classList.remove('active');});t.classList.add('active');ot=t.dataset.ot;refreshStockSection();};});

  document.getElementById('stk-sel').onchange=function(){
    var opt=this.options[this.selectedIndex];
    selStockId=parseInt(this.value)||null;
    if(selStockId){
      document.getElementById('stk-cur').value=opt.dataset.qty+' unités';
      document.getElementById('stk-info').textContent=ot==='depense'?'↑ Entrée stock après validation':'↓ Sortie stock après validation';
    }else{
      document.getElementById('stk-cur').value='';
      document.getElementById('stk-info').textContent='';
    }
  };

  document.getElementById('stk-qty').oninput=function(){stockQty=parseFloat(this.value)||1;};

  document.getElementById('sop').onclick=async function(){
    var dc=document.getElementById('odc').value.trim();
    var mt=ot==='consommation'?0:parseFloat(document.getElementById('omt').value);
    if(!dc){toast('Description requise','error');return;}
    if(ot!=='consommation'&&(!mt||mt<=0)){toast('Montant invalide','error');return;}
    if(ot==='consommation'&&!selStockId){toast('Sélectionnez un produit à consommer','error');return;}
    stockQty=parseFloat(document.getElementById('stk-qty').value)||1;
    var r=await window.api.caisse.add({
      type:ot,
      description:dc,
      montant:mt,
      mode_paiement:ot==='consommation'?'espèces':(document.getElementById('omd').value),
      operation_type_id:parseInt(document.getElementById('ots').value)||null,
      stockId:selStockId,
      stockQuantity:selStockId?stockQty:0,
      userId:S.user.id
    });
    if(r.success){toast('Enregistré');closeModal();nav('caisse');}else toast(r.message,'error');
  };
}

// \u2550\u2550 STOCKS - with image placeholder \u2550\u2550
async function pgStocks(el){var stocks=await window.api.stocks.list();el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Stock &amp; Produits</div><div class="page-subtitle">'+stocks.length+' produits</div></div><div class="page-actions">'+(HP('stocks','create')?'<button class="btn btn-primary" id="nst">+ Nouveau</button>':'')+'</div></div><div class="stats-grid stats-grid-3" style="margin-bottom:24px"><div class="stat-card"><div class="stat-icon-box">'+IC.pkg+'</div><div class="stat-content"><div class="stat-label">Produits</div><div class="stat-value">'+stocks.length+'</div></div></div><div class="stat-card '+(stocks.filter(function(s){return s.quantity<=s.min_quantity;}).length>0?'warning':'success')+'"><div class="stat-icon-box">'+IC.alert+'</div><div class="stat-content"><div class="stat-label">Stock Bas</div><div class="stat-value">'+stocks.filter(function(s){return s.quantity<=s.min_quantity;}).length+'</div></div></div><div class="stat-card"><div class="stat-icon-box">'+IC.dollar+'</div><div class="stat-content"><div class="stat-label">Valeur</div><div class="stat-value">'+fmt(stocks.reduce(function(s,p){return s+p.quantity*p.sell_price;},0))+'</div></div></div></div><div class="table-container"><div class="table-toolbar"><input type="text" class="search-input" id="sst" placeholder="Rechercher produit..."><span class="text-muted text-sm fw-600" id="stcnt">'+stocks.length+'</span></div><div class="table-scroll"><table><thead><tr><th></th><th>Produit</th><th>Cat\u00e9gorie</th><th>Qt\u00e9</th><th>Prix Vente</th><th>Statut</th><th>Actions</th></tr></thead><tbody id="sttb"></tbody></table></div></div></div>';
function rSt(data){document.getElementById('stcnt').textContent=data.length;document.getElementById('sttb').innerHTML=data.length?data.map(function(s){return '<tr><td><div class="avatar avatar-sm" id="stav-'+s.id+'" style="background:'+(s.category_color||'var(--bg-elevated)')+'20;color:'+(s.category_color||'var(--text-muted)')+';background-size:cover;background-position:center">'+(s.photo_path?'':IC.img)+'</div></td><td><div class="fw-700">'+E(s.name)+'</div><div class="text-xs text-muted">'+E(s.description||'')+'</div></td><td><span class="badge" style="background:'+(s.category_color||'var(--bg-elevated)')+'20;color:'+(s.category_color||'var(--text-muted)')+'">'+E(s.category_label||s.category)+'</span></td><td><span class="fw-700" style="color:'+(s.quantity<=s.min_quantity?'var(--danger)':'var(--text-primary)')+'">'+s.quantity+' '+E(s.unit)+'</span></td><td class="fw-700">'+fmt(s.sell_price)+'</td><td>'+(s.quantity<=s.min_quantity?B('Bas','badge-danger'):B('OK','badge-success'))+'</td><td><div class="flex gap-1"><button class="btn btn-xs btn-success" data-act="stockIn" data-id="'+s.id+'">+</button><button class="btn btn-xs btn-primary" data-act="stockSell" data-id="'+s.id+'">Vente</button>'+(HP('stocks','edit')?'<button class="btn btn-xs btn-ghost" data-act="editStock" data-id="'+s.id+'">'+IC.edit+'</button><button class="btn btn-xs btn-danger" data-act="delStock" data-id="'+s.id+'">'+IC.trash+'</button>':'')+'</div></td></tr>';}).join(''):'<tr><td colspan="7"><div class="empty-state">Aucun</div></td></tr>';}
rSt(stocks);
// Load stock photos
stocks.forEach(function(s){if(s.photo_path){window.api.stocks.getPhoto(s.photo_path).then(function(p){if(p.success){var el=document.getElementById('stav-'+s.id);if(el){el.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';el.innerHTML='';}}}). catch(function(){});}});
document.getElementById('sst').oninput=function(){var q=this.value.trim().toLowerCase();rSt(q.length>=2?stocks.filter(function(s){return s.name.toLowerCase().indexOf(q)>=0||(s.category_label||'').toLowerCase().indexOf(q)>=0;}):stocks);};
var ns=document.getElementById('nst');if(ns)ns.onclick=function(){showStockModal();};}

async function showStockModal(ed){var isE=!!ed;var cats=await window.api.stockCategories.list();
var photoHtml='<div class="form-group"><label class="form-label">Photo du produit</label><div id="stphoto-preview" style="margin-bottom:8px;display:flex;align-items:center;gap:12px">'+(isE&&ed.photo_path?'<div class="avatar" id="stphoto-av" style="width:60px;height:60px;border-radius:8px;background-size:cover;background-position:center">'+IC.img+'</div>':'')+'</div><input type="file" id="stphoto" accept="image/jpeg,image/png,image/webp" class="form-input" style="padding:6px"><div class="text-xs text-muted" style="margin-top:4px">JPG, PNG ou WEBP \u2014 optionnel</div></div>';
openModal(isE?'Modifier':'Nouveau Produit','<div class="form-group"><label class="form-label">Nom *</label><input id="stn" class="form-input" value="'+(isE?E(ed.name):'')+'"></div><div class="form-row"><div class="form-group"><label class="form-label">Cat\u00e9gorie</label><select id="stc" class="form-select">'+cats.map(function(c){return '<option value="'+c.id+'" '+(isE&&ed.category_id==c.id?'selected':'')+'>'+E(c.label)+'</option>';}).join('')+'</select></div><div class="form-group"><label class="form-label">Unit\u00e9</label><input id="stu" class="form-input" value="'+(isE?E(ed.unit):'unit\u00e9')+'"></div></div><div class="form-row"><div class="form-group"><label class="form-label">Prix vente</label><input id="stsp" type="number" class="form-input" value="'+(isE?ed.sell_price:0)+'"></div>'+(isE?'':'<div class="form-group"><label class="form-label">Qt\u00e9 init</label><input id="stq" type="number" class="form-input" value="0"></div>')+'</div><div class="form-group"><label class="form-label">Description</label><textarea id="stdesc" class="form-textarea">'+(isE?E(ed.description||''):'')+'</textarea></div>'+photoHtml+'<div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="ssts">'+(isE?'Enregistrer':'Cr\u00e9er')+'</button></div>');

// Load existing photo preview
if(isE&&ed.photo_path){window.api.stocks.getPhoto(ed.photo_path).then(function(p){if(p.success){var av=document.getElementById('stphoto-av');if(av){av.style.backgroundImage='url(data:'+p.mimeType+';base64,'+p.data+')';av.style.backgroundSize='cover';av.style.backgroundPosition='center';av.innerHTML='';}}}). catch(function(){});}

// Preview selected photo
document.getElementById('stphoto').onchange=function(){var file=this.files[0];if(!file)return;var reader=new FileReader();reader.onload=function(ev){var prev=document.getElementById('stphoto-preview');prev.innerHTML='<img src="'+ev.target.result+'" style="width:60px;height:60px;border-radius:8px;object-fit:cover;border:2px solid var(--primary)">';};reader.readAsDataURL(file);};

document.getElementById('ssts').onclick=async function(){
  var d={name:document.getElementById('stn').value.trim(),category_id:parseInt(document.getElementById('stc').value)||null,unit:document.getElementById('stu').value.trim(),sell_price:parseFloat(document.getElementById('stsp').value)||0,description:document.getElementById('stdesc').value.trim()};
  if(!d.name){toast('Nom requis','error');return;}
  if(!isE)d.quantity=parseFloat(document.getElementById('stq').value)||0;
  var r;
  if(isE)r=await window.api.stocks.update(ed.id,d);
  else r=await window.api.stocks.create(d);
  if(r.success){
    var sid=isE?ed.id:r.id;
    var photoFile=document.getElementById('stphoto').files[0];
    if(photoFile&&sid){
      var reader=new FileReader();
      reader.onload=async function(ev){
        var b64=ev.target.result.split(',')[1];
        var ext=photoFile.name.split('.').pop().toLowerCase();
        await window.api.stocks.savePhoto({stockId:sid,photoBase64:b64,extension:ext});
      };
      reader.readAsDataURL(photoFile);
    }
    toast(isE?'Modifi\u00e9':'Cr\u00e9\u00e9');closeModal();nav('stocks');
  }else toast(r.message,'error');
};}


async function editStock(id){var stocks=await window.api.stocks.list();var s=stocks.find(function(x){return x.id===id;});if(s)showStockModal(s);}
async function delStock(id){var r=await window.api.stocks.delete(id);if(r.success){toast('Supprim\u00e9');nav('stocks');}else toast(r.message,'error');}
function showStockMv(sid,type){openModal(type==='entree'?'Entr\u00e9e Stock':'Vente','<div class="form-group"><label class="form-label">Quantit\u00e9 *</label><input id="mvq" type="number" class="form-input" min="1"></div><div class="form-group"><label class="form-label">Prix unitaire</label><input id="mvp" type="number" class="form-input"></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="smv">Confirmer</button></div>');
document.getElementById('smv').onclick=async function(){var q=parseFloat(document.getElementById('mvq').value);if(!q||q<=0){toast('Qt\u00e9 invalide','error');return;}var r=await window.api.stocks.movement({stockId:sid,type:type,quantity:q,unitPrice:parseFloat(document.getElementById('mvp').value)||0,userId:S.user.id});if(r.success){toast(type==='entree'?'Mis \u00e0 jour':'Vente enregistr\u00e9e');closeModal();nav('stocks');}else toast(r.message,'error');};}

// \u2550\u2550 USERS \u2550\u2550
async function pgUsers(el){if(!HP('users','view')){el.innerHTML='<div class="page"><div class="empty-state">Acc\u00e8s refus\u00e9</div></div>';return;}var us=await window.api.users.list();el.innerHTML='<div class="page"><div class="page-header"><div><div class="page-title">Utilisateurs</div></div><div class="page-actions"><button class="btn btn-secondary" id="mrl">R\u00f4les</button><button class="btn btn-primary" id="nu">+ Utilisateur</button></div></div><div class="table-container"><div class="table-scroll"><table><thead><tr><th>Utilisateur</th><th>Email</th><th>R\u00f4le</th><th>Statut</th><th>Actions</th></tr></thead><tbody>'+us.map(function(u){return '<tr><td><div class="member-cell"><div class="avatar">'+E(u.avatar||'?')+'</div><div class="member-cell-info"><div class="name">'+E(u.prenom)+' '+E(u.nom)+'</div></div></div></td><td class="text-sm">'+E(u.email)+'</td><td>'+B(u.role_label||u.role,'badge-primary')+'</td><td>'+B(u.actif?'Actif':'Inactif',u.actif?'badge-success':'badge-danger')+'</td><td><div class="flex gap-1"><button class="btn btn-xs btn-ghost" data-act="editUser" data-id="'+u.id+'">'+IC.edit+'</button>'+(u.id!==S.user.id?'<button class="btn btn-xs '+(u.actif?'btn-danger':'btn-success')+'" data-act="toggleUser" data-id="'+u.id+'">'+(u.actif?'D\u00e9sactiver':'Activer')+'</button>':'')+'</div></td></tr>';}).join('')+'</tbody></table></div></div></div>';
document.getElementById('mrl').onclick=manageRoles;document.getElementById('nu').onclick=function(){showUserModal();};}

async function showUserModal(editId){var roles=await window.api.roles.list();var ed=null;if(editId){var us=await window.api.users.list();ed=us.find(function(u){return u.id===editId;});}var isE=!!ed;openModal(isE?'Modifier':'Nouvel Utilisateur','<div class="form-row"><div class="form-group"><label class="form-label">Pr\u00e9nom *</label><input id="up" class="form-input" value="'+(isE?E(ed.prenom):'')+'"></div><div class="form-group"><label class="form-label">Nom *</label><input id="un" class="form-input" value="'+(isE?E(ed.nom):'')+'"></div></div><div class="form-group"><label class="form-label">Email *</label><input id="ue" type="email" class="form-input" value="'+(isE?E(ed.email):'')+'"></div><div class="form-group"><label class="form-label">R\u00f4le</label><select id="ur" class="form-select">'+roles.map(function(r){return '<option value="'+r.id+'" data-name="'+r.name+'" '+(isE&&ed.role_id===r.id?'selected':'')+'>'+E(r.label)+'</option>';}).join('')+'</select></div><div class="form-group"><label class="form-label">'+(isE?'Nouveau mdp':'Mot de passe *')+'</label><input id="upw" type="password" class="form-input"></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Annuler</button><button class="btn btn-primary" id="su">'+(isE?'Enregistrer':'Cr\u00e9er')+'</button></div>');
document.getElementById('su').onclick=async function(){var rs=document.getElementById('ur');var d={prenom:document.getElementById('up').value.trim(),nom:document.getElementById('un').value.trim(),email:document.getElementById('ue').value.trim(),role:rs.options[rs.selectedIndex].dataset.name,role_id:parseInt(rs.value),password:document.getElementById('upw').value};if(!d.prenom||!d.nom||!d.email){toast('Requis','error');return;}if(!isE&&!d.password){toast('Mdp requis','error');return;}if(!d.password)delete d.password;var r;if(isE)r=await window.api.users.update(ed.id,d);else r=await window.api.users.create(d);if(r.success){toast(isE?'Modifi\u00e9':'Cr\u00e9\u00e9');closeModal();nav('users');}else toast(r.message,'error');};}

async function toggleUser(id){var us=await window.api.users.list();var u=us.find(function(x){return x.id===id;});if(!u)return;var r=await window.api.users.update(id,{actif:!u.actif});if(r.success){toast(u.actif?'D\u00e9sactiv\u00e9':'Activ\u00e9');nav('users');}else toast(r.message,'error');}

async function manageRoles(){var roles=await window.api.roles.list();openModal('R\u00f4les','<div>'+roles.map(function(r){var pc=Object.keys(r.permissions).filter(function(k){return Object.values(r.permissions[k]||{}).some(function(v){return v;});}).length;return '<div class="card" style="margin-bottom:10px;padding:14px"><div class="flex justify-between items-center"><div><div class="fw-700">'+E(r.label)+(r.is_system?' '+B('syst\u00e8me','badge-muted'):'')+'</div><div class="text-xs text-muted">'+pc+' sections</div></div><div class="flex gap-1"><button class="btn btn-xs btn-secondary" data-act="editRole" data-id="'+r.id+'">Permissions</button>'+(r.is_system?'':'<button class="btn btn-xs btn-danger" data-act="delRole" data-id="'+r.id+'">'+IC.trash+'</button>')+'</div></div></div>';}).join('')+'</div><div class="divider"></div><div class="form-row"><div class="form-group"><label class="form-label">Nom</label><input id="nrn" class="form-input"></div><div class="form-group"><label class="form-label">Label</label><input id="nrl" class="form-input"></div></div><button class="btn btn-primary btn-full" id="arl">Cr\u00e9er</button>','modal-lg');
document.getElementById('arl').onclick=async function(){var n=document.getElementById('nrn').value.trim(),l=document.getElementById('nrl').value.trim();if(!n||!l){toast('Requis','error');return;}var r=await window.api.roles.create({name:n,label:l,permissions:{}});if(r.success){toast('Cr\u00e9\u00e9');manageRoles();}else toast(r.message,'error');};}

async function editRolePerms(id){var roles=await window.api.roles.list();var role=roles.find(function(r){return r.id===id;});if(!role)return;var ap=await window.api.roles.allPermissions();var h='<div class="perms-grid">';Object.keys(ap).forEach(function(sec){var sp=role.permissions[sec]||{};h+='<div class="perm-section"><div class="perm-section-title">'+sec+'</div>';Object.keys(ap[sec]).forEach(function(act){h+='<div class="perm-item"><input type="checkbox" class="pcb" data-s="'+sec+'" data-a="'+act+'" '+(sp[act]?'checked':'')+' id="p_'+sec+'_'+act+'"><label for="p_'+sec+'_'+act+'">'+act+'</label></div>';});h+='</div>';});h+='</div>';openModal('Permissions: '+role.label,h+'<div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal();manageRoles()">Annuler</button><button class="btn btn-primary" id="spr">Enregistrer</button></div>','modal-lg');
document.getElementById('spr').onclick=async function(){var perms={};document.querySelectorAll('.pcb').forEach(function(cb){if(!perms[cb.dataset.s])perms[cb.dataset.s]={};if(cb.checked)perms[cb.dataset.s][cb.dataset.a]=1;});var r=await window.api.roles.update(id,{permissions:perms});if(r.success){toast('Mis \u00e0 jour');closeModal();manageRoles();}else toast(r.message,'error');};}
async function delRole(id){var r=await window.api.roles.delete(id);if(r.success){toast('Supprim\u00e9');manageRoles();}else toast(r.message,'error');}

// \u2550\u2550 SETTINGS \u2550\u2550
async function pgSettings(el){if(!HP('settings','view')){el.innerHTML='<div class="page"><div class="empty-state">Acc\u00e8s refus\u00e9</div></div>';return;}var st=await window.api.settings.get();var info=await window.api.app.info();el.innerHTML='<div class="page"><div class="page-header"><div class="page-title">Param\u00e8tres</div></div><div class="grid-2"><div><div class="card settings-section"><div class="settings-section-title">Informations</div><div class="form-group"><label class="form-label">Nom</label><input id="sn" class="form-input" value="'+E(st.app_name||'Chaghaf')+'"></div><div class="form-group"><label class="form-label">Ville</label><input id="sv" class="form-input" value="'+E(st.app_ville||'Agadir')+'"></div><div class="form-row"><div class="form-group"><label class="form-label">Acc\u00e8s \u00bd J</label><input id="sah" type="number" class="form-input" value="'+(st.acces_half_day_price||20)+'"></div><div class="form-group"><label class="form-label">Acc\u00e8s J</label><input id="saf" type="number" class="form-input" value="'+(st.acces_full_day_price||30)+'"></div></div></div>'+(HP('settings','edit')?'<button class="btn btn-primary btn-full" id="sset">Sauvegarder</button>':'')+'</div><div><div class="card settings-section"><div class="settings-section-title">Syst\u00e8me</div><div class="settings-row"><div class="settings-label">Version</div><div class="fw-700">v'+E(info.version)+'</div></div><div class="settings-row"><div class="settings-label">DB</div><div class="text-xs" style="max-width:200px;word-break:break-all">'+E(info.dbPath)+'</div></div><button class="btn btn-secondary btn-sm" style="margin-top:12px" id="sodd">Ouvrir dossier</button></div></div></div></div>';
document.getElementById('sodd').onclick=function(){window.api.app.openDataDir();};
var ss=document.getElementById('sset');if(ss)ss.onclick=async function(){var r=await window.api.settings.set({app_name:document.getElementById('sn').value,app_ville:document.getElementById('sv').value,acces_half_day_price:document.getElementById('sah').value,acces_full_day_price:document.getElementById('saf').value});if(r.success)toast('Sauvegard\u00e9');else toast('Erreur','error');};}

// Modal events
document.getElementById('modal-close').onclick=closeModal;
document.getElementById('modal-overlay').onclick=function(e){if(e.target===document.getElementById('modal-overlay'))closeModal();};
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeModal();});