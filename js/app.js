/* =========================================================
   Ventes Asso — suivi des ventes en ligne (Vinted, Leboncoin…)
   pour le compte d'une association, avec calcul du reversement.
   Données stockées localement sur l'appareil (localStorage).
   ========================================================= */
'use strict';

const STORE_KEY = 'ventes-asso:v2';
const APP_VERSION = '2.2.0';

const CURRENCIES = {
  EUR: { label: 'Euro (€)', dec: 2 },
  XOF: { label: 'Franc CFA (FCFA)', dec: 0 },
  CHF: { label: 'Franc suisse (CHF)', dec: 2 },
  CAD: { label: 'Dollar canadien ($ CA)', dec: 2 },
  USD: { label: 'Dollar US ($)', dec: 2 },
  GBP: { label: 'Livre sterling (£)', dec: 2 },
  MAD: { label: 'Dirham marocain (MAD)', dec: 2 },
};

const DEFAULT_CATEGORIES = ['Vêtements', 'Chaussures', 'Sacs & accessoires', 'Maison & déco', 'Enfants & jouets', 'Livres & multimédia', 'Divers'];
const DEFAULT_PLATFORMS = [['Vinted', 2], ['Leboncoin', 1], ['Autre', 6]];
const MAX_SLOTS = 8;

const STATUS = {
  listed: { label: 'En cours', short: 'En cours' },
  sold: { label: 'Vendu', short: 'Vendu' },
  withdrawn: { label: 'Retiré de la vente', short: 'Retiré' },
};
const FILTERS = [['listed', 'En cours'], ['sold', 'Vendus'], ['withdrawn', 'Retirés']];

/* ---------- Icônes ---------- */
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 11l4 4 4-4"/><path d="M5 19h14"/></svg>',
  table: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 15h17M9.5 4.5v15"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/></svg>',
  box: '<svg viewBox="0 0 24 24"><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/></svg>',
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M15 9.2a3.2 3.2 0 1 0 0 5.6M8 11h5M8 13.4h5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M5 20V12M12 20V5M19 20v-9"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17M8 3v3M16 3v3"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/></svg>',
  homescreen: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 8v6M9 11h6"/></svg>',
};

/* =========================================================
   Données
   ========================================================= */
let state = load();
const ui = {
  filter: 'listed', search: '', session: 'all',
  statsRange: 'all', statsGroup: 'month', statsSplit: 'category', statsMetric: 'amount', statsTable: false,
};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function defaultState() {
  return {
    version: 2,
    settings: { assoName: '', sellerName: '', defaultPercent: 10, defaultBase: 'gross', currency: 'EUR' },
    categories: DEFAULT_CATEGORIES.map((name, i) => ({ id: 'c' + uid() + i, name, slot: i })),
    platforms: DEFAULT_PLATFORMS.map(([name, slot], i) => ({ id: 'p' + uid() + i, name, slot })),
    items: [],
    sessions: [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn('Lecture impossible', e); }
  return defaultState();
}

function normalize(data) {
  const base = defaultState();
  return migrate({
    version: 2,
    settings: Object.assign({}, base.settings, data.settings || {}),
    categories: Array.isArray(data.categories) ? data.categories : base.categories,
    platforms: Array.isArray(data.platforms) ? data.platforms : base.platforms,
    items: Array.isArray(data.items) ? data.items : [],
    sessions: Array.isArray(data.sessions) ? data.sessions : [],
  });
}

function migrate(st) {
  const legacyFeesBySession = new Map();
  for (const it of st.items) {
    if (it.status === 'shipped' || it.status === 'paid') it.status = 'sold';
    if (it.sessionId === undefined) {
      const d = it.status === 'sold' ? it.soldAt : it.listedAt;
      const s = d && st.sessions.find(x => d >= x.start && d <= (x.end || x.start));
      it.sessionId = s ? s.id : null;
    }
    if (Number(it.fees) > 0 && it.sessionId) {
      legacyFeesBySession.set(it.sessionId, (legacyFeesBySession.get(it.sessionId) || 0) + (Number(it.fees) || 0));
    }
  }
  for (const s of st.sessions) {
    if (s.sessionFee === undefined) {
      s.sessionFee = round(legacyFeesBySession.get(s.id) || 0);
    }
    if (s.sessionFeeLabel === undefined) {
      s.sessionFeeLabel = 'Frais de session';
    }
  }
  return st;
}

let saveWarned = false;
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { if (!saveWarned) { toast('Enregistrement impossible sur cet appareil'); saveWarned = true; } }
}

/* ---------- Accès ---------- */
const getItem = id => state.items.find(i => i.id === id);
const getSession = id => state.sessions.find(s => s.id === id);
const listOf = kind => kind === 'platform' ? state.platforms : state.categories;
const getEntity = (kind, id) => listOf(kind).find(e => e.id === id);

function colorOf(kind, id) {
  const e = getEntity(kind, id);
  if (!e || e.slot == null || e.slot < 0 || e.slot >= MAX_SLOTS) return 'var(--series-other)';
  return `var(--series-${e.slot + 1})`;
}
function nameOf(kind, id) {
  const e = getEntity(kind, id);
  return e ? e.name : (kind === 'platform' ? 'Plateforme non précisée' : 'Sans catégorie');
}
function freeSlot(kind) {
  const used = new Set(listOf(kind).map(c => c.slot));
  for (let i = 0; i < MAX_SLOTS; i++) if (!used.has(i)) return i;
  return -1;
}

const isSold = it => it.status === 'sold';
const effectivePrice = it => Number(isSold(it) ? (it.salePrice !== '' && it.salePrice != null ? it.salePrice : it.listPrice) : it.listPrice) || 0;
const sessionFeeAmount = s => round(Number(s?.sessionFee) || 0);
const sessionFeeLabel = s => (s?.sessionFeeLabel || '').trim() || 'Frais de session';

function itemsInSession(s) { return state.items.filter(it => it.sessionId === s.id && isSold(it)); }
function listedInSession(s) { return state.items.filter(it => it.sessionId === s.id && it.status === 'listed'); }
function sessionName(id) { const s = getSession(id); return s ? s.name : 'Aucune session'; }

function defaultSessionId() {
  if (ui.session !== 'all' && ui.session !== 'none' && getSession(ui.session)) return ui.session;
  const cur = sessionsForDate(todayISO())[0];
  if (cur) return cur.id;
  return sortedSessions()[0]?.id || null;
}

function orphansInPeriod(start, end) {
  return state.items.filter(i => {
    if (i.sessionId && getSession(i.sessionId)) return false;
    const d = isSold(i) ? i.soldAt : i.listedAt;
    return d && d >= start && d <= end;
  });
}

function sessionSelect(name, selected) {
  return `<select name="${name}">${sortedSessions().map(s => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
    <option value="" ${!selected ? 'selected' : ''}>Aucune session</option></select>`;
}

function summarize(items, sessionFees = 0) {
  let gross = 0;
  for (const it of items) gross += effectivePrice(it);
  gross = round(gross);
  const fees = round(Number(sessionFees) || 0);
  return { gross, fees, net: round(gross - fees), count: items.length };
}

function sessionStats(s) {
  const items = itemsInSession(s);
  const fees = sessionFeeAmount(s);
  const sum = summarize(items, fees);
  const pct = Number(s.percent) || 0;
  const baseAmount = s.base === 'net' ? sum.net : sum.gross;
  const asso = round(baseAmount * pct / 100);
  return Object.assign(sum, {
    items, pct, base: s.base === 'net' ? 'net' : 'gross', baseAmount, asso,
    feeLabel: sessionFeeLabel(s),
    rest: round(sum.net - asso), listedCount: s.id ? listedInSession(s).length : 0,
  });
}

function round(n) {
  const dec = (CURRENCIES[state.settings.currency] || CURRENCIES.EUR).dec;
  const f = Math.pow(10, dec);
  return Math.round((n + Number.EPSILON) * f) / f;
}

function sessionStatus(s) {
  const t = todayISO();
  if (s.start && s.start > t) return { key: 'soon', label: 'À venir' };
  if (!s.end || s.end >= t) return { key: 'live', label: 'En cours' };
  return { key: 'over', label: 'Terminée' };
}

function sortedSessions() {
  return [...state.sessions].sort((a, b) => (b.start || '').localeCompare(a.start || '') || (b.createdAt || 0) - (a.createdAt || 0));
}

function sessionsForDate(d) { return state.sessions.filter(s => d >= s.start && d <= (s.end || s.start)); }

function scopedItems() {
  if (ui.session === 'all') return state.items;
  if (ui.session === 'none') return state.items.filter(i => !i.sessionId || !getSession(i.sessionId));
  return state.items.filter(i => i.sessionId === ui.session);
}
function countBy(status) { return scopedItems().filter(i => i.status === status).length; }

/* =========================================================
   Formatage
   ========================================================= */
function currencyFmt(opts = {}) {
  const code = state.settings.currency || 'EUR';
  const dec = (CURRENCIES[code] || CURRENCIES.EUR).dec;
  return new Intl.NumberFormat('fr-FR', Object.assign({ style: 'currency', currency: code, minimumFractionDigits: dec, maximumFractionDigits: dec }, opts));
}
function money(n) { return currencyFmt().format(n || 0); }
function moneyShort(n) {
  if (Math.abs(n) >= 10000) return currencyFmt({ notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(n);
  return currencyFmt({ minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}
function num(n) { return new Intl.NumberFormat('fr-FR').format(n || 0); }
function pctFmt(p) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(p) + ' %'; }
function plural(n, one, many) { return `${num(n)} ${n > 1 ? (many || one + 's') : one}`; }
function currencySymbol() {
  const parts = currencyFmt().formatToParts(0);
  return (parts.find(p => p.type === 'currency') || {}).value || state.settings.currency;
}

function toISO(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function todayISO() { return toISO(new Date()); }
function parseISO(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
function fmtDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('fr-FR', opts).format(parseISO(iso));
}
function fmtShort(iso) {
  if (!iso) return '';
  const sameYear = iso.slice(0, 4) === todayISO().slice(0, 4);
  return fmtDate(iso, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtRange(start, end) {
  if (!start) return '';
  if (!end || end === start) return fmtDate(start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  if (start.slice(0, 4) === end.slice(0, 4)) return `${fmtDate(start, { day: 'numeric', month: 'short' })} → ${fmtDate(end)}`;
  return `${fmtDate(start)} → ${fmtDate(end)}`;
}
function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function parseNum(v) {
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}
const numInput = n => (n === '' || n == null) ? '' : String(n).replace('.', ',');
function slug(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'session';
}

/* =========================================================
   Routage
   ========================================================= */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('session-')) return { name: 'session', id: h.slice(8) };
  if (h === 'sessions') return { name: 'sessions' };
  if (h === 'stats') return { name: 'stats' };
  if (h === 'reglages' || h === 'settings') return { name: 'settings' };
  return { name: 'items' };
}

function render() {
  const r = route();
  const view = document.getElementById('view');
  hideTooltip();
  let html = '';
  if (r.name === 'items') html = viewItems();
  else if (r.name === 'sessions') html = viewSessions();
  else if (r.name === 'session') html = viewSession(r.id);
  else if (r.name === 'stats') html = viewStats();
  else if (r.name === 'settings') html = viewSettings();
  view.innerHTML = html;

  const tab = r.name === 'session' ? 'sessions' : r.name;
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
  document.getElementById('fab').hidden = r.name !== 'items';
  if (r.name === 'stats') drawStatsChart();
}

/* =========================================================
   Vue : articles
   ========================================================= */
function viewItems() {
  if (ui.session !== 'all' && ui.session !== 'none' && !getSession(ui.session)) ui.session = 'all';
  const scope = scopedItems();
  const listed = scope.filter(i => i.status === 'listed');
  const sold = scope.filter(isSold);
  const stockValue = listed.reduce((a, i) => a + effectivePrice(i), 0);
  const soldValue = sold.reduce((a, i) => a + effectivePrice(i), 0);
  const sel = getSession(ui.session);
  let third;
  if (sel) {
    const st = sessionStats(sel);
    third = `<span class="label">Pour l'asso</span><span class="v">${moneyShort(st.asso)}</span><span class="label">${pctFmt(st.pct)}${st.base === 'net' ? ' du net' : ''}</span>`;
  } else {
    const open = state.sessions.filter(x => !x.paid && sessionStats(x).asso > 0);
    const toPay = open.reduce((a, x) => a + sessionStats(x).asso, 0);
    third = `<span class="label">À reverser</span><span class="v">${moneyShort(toPay)}</span><span class="label">${plural(open.length, 'session')}</span>`;
  }

  let html = `
    <header class="large-title">
      <div class="lt-row">
        <h1>Articles</h1>
        <button class="icon-btn filled" data-action="new-item" aria-label="Ajouter un article">${ICON.plus}</button>
      </div>
      <p class="sub">${state.settings.assoName ? 'Ventes en ligne pour ' + esc(state.settings.assoName) : 'Stock en ligne et ventes'}</p>
    </header>`;

  if (!state.items.length) {
    return html + `
      <div class="empty">
        <div class="ill">${ICON.tag}</div>
        <h3>Ajoutez votre premier article</h3>
        <p>Enregistrez chaque article dès sa mise en ligne sur Vinted, Leboncoin… puis marquez-le vendu.${state.sessions.length ? '' : ' Créez aussi une session dans l\'onglet Sessions pour regrouper les ventes à reverser.'}</p>
        <button class="btn primary" data-action="new-item">${ICON.plus} Ajouter un article</button>
      </div>
      ${!state.settings.assoName ? '<p class="hint center">Astuce : indiquez le nom de l\'association dans <a href="#reglages">Réglages</a>, il apparaîtra sur les bilans.</p>' : ''}`;
  }

  const sessionsOpts = sortedSessions().map(x => `<option value="${x.id}" ${ui.session === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  html += `
    <label class="session-filter">${ICON.calendar}
      <span class="sf-label">Session</span>
      <select id="session-filter" aria-label="Filtrer par session">
        <option value="all" ${ui.session === 'all' ? 'selected' : ''}>Toutes les sessions</option>
        ${sessionsOpts}
        <option value="none" ${ui.session === 'none' ? 'selected' : ''}>Sans session</option>
      </select>
    </label>

    <section class="hero" aria-label="Synthèse">
      <div class="hero-grid">
        <button class="hero-cell" data-action="filter" data-val="listed">
          <span class="label">En cours</span><span class="v">${num(listed.length)}</span><span class="label">${money(stockValue)}</span>
        </button>
        <button class="hero-cell" data-action="filter" data-val="sold">
          <span class="label">Vendus</span><span class="v">${num(sold.length)}</span><span class="label">${money(soldValue)}</span>
        </button>
        <a class="hero-cell" href="${sel ? '#session-' + sel.id : '#sessions'}">${third}</a>
      </div>
    </section>

    <div class="chips" role="tablist">
      ${FILTERS.map(([k, l]) => {
    const n = countBy(k);
    if (k === 'withdrawn' && !n && ui.filter !== k) return '';
    return `<button role="tab" aria-selected="${ui.filter === k}" data-action="filter" data-val="${k}">${l}<span class="count">${n}</span></button>`;
  }).join('')}
    </div>
    <label class="search">${ICON.search}<input id="search" type="search" placeholder="Rechercher un article" value="${esc(ui.search)}" autocomplete="off"></label>`;

  html += `<div id="item-list">${itemListHtml()}</div>`;
  return html;
}

function itemListHtml() {
  const q = ui.search.trim().toLowerCase();
  let list = scopedItems().filter(i => i.status === ui.filter);
  if (q) list = list.filter(i => (i.title + ' ' + (i.details || '') + ' ' + (i.notes || '') + ' ' + nameOf('category', i.categoryId) + ' ' + nameOf('platform', i.platformId)).toLowerCase().includes(q));
  const sorters = {
    listed: (a, b) => (b.listedAt || '').localeCompare(a.listedAt || '') || b.createdAt - a.createdAt,
    sold: (a, b) => (b.soldAt || '').localeCompare(a.soldAt || '') || b.createdAt - a.createdAt,
    withdrawn: (a, b) => b.createdAt - a.createdAt,
  };
  list.sort(sorters[ui.filter]);

  if (!list.length) {
    const msg = q ? 'Aucun article ne correspond à la recherche.' : {
      listed: 'Aucun article en cours' + (ui.session !== 'all' ? ' dans cette sélection' : '') + '. Ajoutez vos annonces avec le bouton +.',
      sold: 'Aucune vente' + (ui.session !== 'all' ? ' dans cette sélection' : '') + ' pour l\'instant.',
      withdrawn: 'Aucun article retiré.',
    }[ui.filter];
    return `<p class="hint center" style="margin-top:28px">${msg}</p>`;
  }

  return '<div class="list">' + list.map(it => itemRow(it)).join('') + '</div>';
}

function itemRow(it, hideSession = false) {
  const pf = `<span class="pf" style="--pf:${colorOf('platform', it.platformId)}">${esc(nameOf('platform', it.platformId))}</span>`;
  const sess = ui.session === 'all' && !hideSession ? (getSession(it.sessionId) ? ' · ' + esc(sessionName(it.sessionId)) : ' · sans session') : '';
  let sub = '', right = '', quick = '';
  if (it.status === 'listed') {
    const d = it.listedAt ? daysBetween(it.listedAt, todayISO()) : 0;
    sub = `${pf}<span>${esc(nameOf('category', it.categoryId))}${it.listedAt ? (d <= 0 ? " · aujourd'hui" : ` · ${d} j`) : ''}${sess}</span>`;
    right = money(effectivePrice(it));
    quick = `<button class="quick-act" data-action="sell" data-id="${it.id}">Vendu</button>`;
  } else if (it.status === 'sold') {
    sub = `${pf}<span>${esc(nameOf('category', it.categoryId))}${it.soldAt ? ` · ${esc(fmtShort(it.soldAt))}` : ''}${sess}</span>`;
    right = money(effectivePrice(it));
  } else {
    sub = `${pf}<span>${esc(nameOf('category', it.categoryId))}${sess}</span>`;
    right = `<span class="muted">${money(effectivePrice(it))}</span>`;
  }
  return `<div class="row item-row">
    <button class="item-main" data-action="open-item" data-id="${it.id}">
      <span class="dot" style="background:${colorOf('category', it.categoryId)}" title="${esc(nameOf('category', it.categoryId))}"></span>
      <span class="grow">
        <span class="t">${esc(it.title)}</span>
        <span class="s">${sub}</span>
      </span>
    </button>
    <div class="item-side" data-action="open-item" data-id="${it.id}">
      <span class="r">${right}</span>
      ${quick}
    </div>
  </div>`;
}

/* =========================================================
   Vue : sessions
   ========================================================= */
function viewSessions() {
  const sessions = sortedSessions();
  let html = `
    <header class="large-title">
      <div class="lt-row">
        <h1>Sessions</h1>
        <button class="icon-btn filled" data-action="new-session" aria-label="Nouvelle session">${ICON.plus}</button>
      </div>
      <p class="sub">Reversements à l'association, période par période</p>
    </header>`;

  if (!sessions.length) {
    return html + `
      <div class="empty">
        <div class="ill">${ICON.calendar}</div>
        <h3>Aucune session</h3>
        <p>Une session regroupe les ventes d'une période, applique les frais communs éventuels et calcule la part de l'association.</p>
        <button class="btn primary" data-action="new-session">${ICON.plus} Nouvelle session</button>
      </div>`;
  }

  let assoAll = 0, toPay = 0;
  const stats = new Map();
  for (const s of sessions) { const st = sessionStats(s); stats.set(s.id, st); assoAll += st.asso; if (!s.paid) toPay += st.asso; }

  html += `
    <div class="tiles two">
      <div class="tile accent"><div class="l">Reste à reverser</div><div class="v">${money(toPay)}</div><div class="d">${plural(sessions.filter(s => !s.paid && stats.get(s.id).asso > 0).length, 'session')} en attente</div></div>
      <div class="tile"><div class="l">Total pour l'association</div><div class="v">${money(assoAll)}</div><div class="d">depuis le début</div></div>
    </div>`;

  for (const s of sessions) {
    const st = stats.get(s.id);
    const status = sessionStatus(s);
    const payBadge = st.asso > 0 ? (s.paid ? '<span class="badge done">Reversé</span>' : '<span class="badge todo">À reverser</span>') : '';
    const statusBadge = status.key === 'live' ? '<span class="badge live">En cours</span>' : status.key === 'soon' ? '<span class="badge">À venir</span>' : '';
    html += `
      <a class="session-card" href="#session-${s.id}">
        <div class="top">
          <div style="min-width:0">
            <p class="name">${esc(s.name)}</p>
            <div class="dates">${esc(fmtRange(s.start, s.end))}</div>
          </div>
          <div class="amount">${money(st.gross)}</div>
        </div>
        ${catBar(st.items)}
        <div class="bottom">
          <div class="meta">${plural(st.count, 'vente')}${st.fees ? ` · frais ${money(st.fees)}` : ''} · <b>${money(st.asso)}</b> pour l'asso (${pctFmt(st.pct)}${st.base === 'net' ? ' du net' : ''})</div>
          <div style="display:flex;gap:6px">${statusBadge}${payBadge}</div>
        </div>
      </a>`;
  }
  return html;
}

function groupBy(items, kind, metric = 'amount') {
  const map = new Map();
  for (const it of items) {
    const raw = kind === 'platform' ? it.platformId : it.categoryId;
    const key = getEntity(kind, raw) ? raw : null;
    const price = effectivePrice(it);
    const e = map.get(key) || { amount: 0, count: 0, net: 0 };
    e.amount += price; e.net += price; e.count += 1;
    map.set(key, e);
  }
  return [...map.entries()].sort((a, b) => b[1][metric] - a[1][metric]);
}

function catBar(items) {
  const total = items.reduce((a, i) => a + effectivePrice(i), 0);
  if (!total) return '';
  return `<div class="catbar" aria-hidden="true">${groupBy(items, 'category').map(([id, e]) =>
    `<span style="width:${(e.amount / total * 100).toFixed(2)}%;background:${colorOf('category', id)}"></span>`).join('')}</div>`;
}

function hbars(groups, kind, metric) {
  const total = groups.reduce((a, [, e]) => a + e[metric], 0);
  const max = Math.max(...groups.map(([, e]) => e[metric]), 1);
  return '<div class="hbars">' + groups.map(([id, e]) => {
    const share = total ? e[metric] / total * 100 : 0;
    const val = metric === 'count' ? plural(e.count, 'article') : money(e[metric]);
    return `<div class="hbar">
      <div class="head">
        <span class="name"><span class="dot" style="background:${colorOf(kind, id)}"></span><span>${esc(nameOf(kind, id))}</span></span>
        <span class="val">${val}<small>${Math.round(share)} %</small></span>
      </div>
      <div class="track"><div class="fill" style="width:${(e[metric] / max * 100).toFixed(2)}%;background:${colorOf(kind, id)}"></div></div>
    </div>`;
  }).join('') + '</div>';
}

/* ---------- Détail d'une session ---------- */
function viewSession(id) {
  const s = getSession(id);
  if (!s) return `<div class="navbar"><a class="back" href="#sessions">${ICON.back}Sessions</a></div>
      <div class="empty"><h3>Session introuvable</h3><p>Elle a peut-être été supprimée.</p></div>`;
  const st = sessionStats(s);
  const days = daysBetween(s.start, s.end || s.start) + 1;

  let html = `
    <div class="navbar">
      <a class="back" href="#sessions">${ICON.back}Sessions</a>
      <button class="icon-btn" data-action="session-menu" data-id="${id}" aria-label="Options de la session">${ICON.more}</button>
    </div>
    <header class="large-title" style="padding-top:4px">
      <h1>${esc(s.name)}</h1>
      <p class="sub">${esc(fmtRange(s.start, s.end))}${days > 1 ? ` · ${days} jours` : ''} · ${sessionStatus(s).label}</p>
    </header>

    <section class="card summary">
      <div class="main">
        <div class="l">Pour l'association · ${pctFmt(st.pct)} ${st.base === 'net' ? 'du net après frais' : 'des ventes'}</div>
        <div class="v accent-text">${money(st.asso)}</div>
        <div class="m">${plural(st.count, 'article vendu', 'articles vendus')}</div>
      </div>
      <div class="grid three">
        <div><div class="l">Ventes</div><div class="v">${money(st.gross)}</div></div>
        <div><div class="l">${esc(st.feeLabel)}</div><div class="v">${st.fees ? '−' + money(st.fees) : money(0)}</div></div>
        <div><div class="l">Net</div><div class="v">${money(st.net)}</div></div>
      </div>
      <div class="paid-row">
        <div>
          <div style="font-weight:600">${s.paid ? 'Montant reversé' : 'Pas encore reversé'}</div>
          <div class="small muted">${s.paid ? 'Le ' + esc(fmtDate(s.paid)) : 'Il vous restera ' + money(st.rest) + ' net'}</div>
        </div>
        <button class="btn ${s.paid ? '' : 'tinted'} btn-sm" data-action="toggle-paid" data-id="${id}">${s.paid ? 'Annuler' : 'Marquer reversé'}</button>
      </div>
    </section>`;

  html += `
    <div class="btn-row" style="margin-bottom:10px">
      <button class="btn primary" data-action="report" data-id="${id}">${ICON.doc} Bilan PDF</button>
      <button class="btn tinted" data-action="session-add-item" data-id="${id}">${ICON.plus} Article</button>
    </div>
    <button class="btn" data-action="session-items" data-id="${id}">${ICON.tag} Voir les articles de la session (${num(st.count + st.listedCount)})</button>`;

  if (st.count) {
    html += `<div class="section-title"><span>Par plateforme</span></div>
      <section class="card">${hbars(groupBy(st.items, 'platform'), 'platform', 'amount')}</section>
      <div class="section-title"><span>Par catégorie</span></div>
      <section class="card">${hbars(groupBy(st.items, 'category'), 'category', 'amount')}</section>`;
  }

  const list = [...st.items].sort((a, b) => (b.soldAt || '').localeCompare(a.soldAt || '') || b.createdAt - a.createdAt);
  html += `<div class="section-title"><span>Vendus (${list.length})</span></div>`;
  if (!list.length) {
    html += `<div class="card empty" style="padding:28px 20px">
      <div class="ill">${ICON.tag}</div><h3>Aucune vente dans cette session</h3>
      <p>${st.listedCount ? `${plural(st.listedCount, 'article')} en cours dans cette session : marquez-les « Vendu » pour qu'ils soient comptés.` : 'Ajoutez des articles à cette session avec le statut « Vendu » ou « En cours ».'}</p>
      <button class="btn primary" data-action="session-add-item" data-id="${id}">${ICON.plus} Ajouter un article</button></div>`;
  } else {
    html += '<div class="list">' + list.map(it => `
      <button class="row" data-action="open-item" data-id="${it.id}">
        <span class="dot" style="background:${colorOf('category', it.categoryId)}"></span>
        <span class="grow">
          <div class="t">${esc(it.title)}</div>
          <div class="s"><span class="pf" style="--pf:${colorOf('platform', it.platformId)}">${esc(nameOf('platform', it.platformId))}</span><span>${esc(nameOf('category', it.categoryId))}${it.soldAt ? ' · ' + esc(fmtShort(it.soldAt)) : ''}</span></div>
        </span>
        <span class="r">${money(effectivePrice(it))}</span>
      </button>`).join('') + '</div>';
  }

  const stock = listedInSession(s).sort((a, b) => (b.listedAt || '').localeCompare(a.listedAt || '') || b.createdAt - a.createdAt);
  if (stock.length) {
    html += `<div class="section-title"><span>En cours (${stock.length})</span></div>
      <p class="hint">Pas encore comptés dans les ventes de la session tant qu'ils ne sont pas marqués « Vendu ».</p>
      <div class="list">${stock.map(it => itemRow(it, true)).join('')}</div>`;
  }
  return html;
}

/* =========================================================
   Vue : statistiques
   ========================================================= */
function rangeStart() {
  const t = todayISO();
  if (ui.statsRange === 'year') return t.slice(0, 4) + '-01-01';
  if (ui.statsRange === '12m') { const d = parseISO(t); d.setMonth(d.getMonth() - 11, 1); return toISO(d); }
  return null;
}
function soldInRange() {
  const lim = rangeStart();
  return state.items.filter(i => isSold(i) && (!lim || !i.soldAt || i.soldAt >= lim));
}

function viewStats() {
  const seg = (key, val, label) => `<button aria-pressed="${ui[key] === val}" data-action="ui" data-key="${key}" data-val="${val}">${label}</button>`;
  let html = `
    <header class="large-title"><h1>Statistiques</h1>
      <p class="sub">Évolution des ventes par catégorie et par plateforme</p></header>
    <div class="segmented">
      ${seg('statsRange', 'all', 'Tout')}${seg('statsRange', '12m', '12 mois')}${seg('statsRange', 'year', 'Cette année')}
    </div>`;

  const sold = soldInRange();
  const listed = state.items.filter(i => i.status === 'listed');
  if (!sold.length) {
    return html + `<div class="empty"><div class="ill">${ICON.chart}</div><h3>Pas encore de ventes</h3>
      <p>Les graphiques apparaîtront dès qu'un article sera passé en « Vendu » sur la période choisie.</p></div>`;
  }

  const lim = rangeStart();
  let totalFees = 0, asso = 0;
  for (const s of state.sessions) {
    if (!lim || s.start >= lim) {
      const st = sessionStats(s);
      asso += st.asso;
      totalFees += st.fees;
    }
  }
  const sum = summarize(sold, totalFees);
  const delays = sold.filter(i => i.listedAt && i.soldAt).map(i => Math.max(0, daysBetween(i.listedAt, i.soldAt)));
  const avgDelay = delays.length ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : null;
  const stockValue = listed.reduce((a, i) => a + effectivePrice(i), 0);
  const splitLabel = ui.statsSplit === 'platform' ? 'plateforme' : 'catégorie';

  html += `
    <div class="tiles">
      <div class="tile"><div class="l">Ventes</div><div class="v">${moneyShort(sum.gross)}</div><div class="d">net ${moneyShort(sum.net)} après frais</div></div>
      <div class="tile accent"><div class="l">Pour l'association</div><div class="v">${moneyShort(asso)}</div><div class="d">calculé dans les sessions</div></div>
      <div class="tile"><div class="l">Articles vendus</div><div class="v">${num(sum.count)}</div><div class="d">${money(sum.gross / sum.count)} en moyenne</div></div>
      <div class="tile"><div class="l">Délai de vente</div><div class="v">${avgDelay == null ? '—' : plural(avgDelay, 'jour')}</div><div class="d">en moyenne</div></div>
      <div class="tile"><div class="l">En cours</div><div class="v">${num(listed.length)}</div><div class="d">${money(stockValue)} en cours</div></div>
      <div class="tile"><div class="l">Frais sessions</div><div class="v">${moneyShort(sum.fees)}</div><div class="d">${sum.gross ? Math.round(sum.fees / sum.gross * 100) + ' % des ventes' : '—'}</div></div>
    </div>

    <section class="card">
      <p class="card-title">Évolution des ventes</p>
      <p class="card-sub">${ui.statsMetric === 'amount' ? 'Montant des ventes' : 'Nombre d\'articles vendus'} par ${splitLabel}, ${ui.statsGroup === 'month' ? 'mois par mois' : 'session par session'}</p>
      <div class="seg-line">
        <div class="segmented small wide">${seg('statsSplit', 'category', 'Par catégorie')}${seg('statsSplit', 'platform', 'Par plateforme')}</div>
        <div class="segmented small">${seg('statsGroup', 'month', 'Mois')}${seg('statsGroup', 'session', 'Sessions')}</div>
        <div class="segmented small">${seg('statsMetric', 'amount', 'Montant')}${seg('statsMetric', 'count', 'Quantité')}</div>
      </div>
      <div id="chart-legend" class="legend"></div>
      <div id="chart-main" class="chart" role="img" aria-label="Évolution des ventes par ${splitLabel}"></div>
      <div id="chart-note" class="chart-note"></div>
      <button class="link-btn mt" data-action="ui" data-key="statsTable" data-val="${!ui.statsTable}">${ui.statsTable ? 'Masquer le tableau' : 'Voir les chiffres en tableau'}</button>
      ${ui.statsTable ? statsTable() : ''}
    </section>

    <div class="section-title"><span>Par plateforme</span></div>
    <section class="card">${hbars(groupBy(sold, 'platform', ui.statsMetric), 'platform', ui.statsMetric)}</section>

    <div class="section-title"><span>Par catégorie</span></div>
    <section class="card">${hbars(groupBy(sold, 'category', ui.statsMetric), 'category', ui.statsMetric)}</section>

    <div class="section-title"><span>Meilleures ventes</span></div>
    <div class="list">
      ${[...sold].sort((a, b) => effectivePrice(b) - effectivePrice(a)).slice(0, 5).map((it, i) => `
        <button class="row" data-action="open-item" data-id="${it.id}">
          <span class="muted" style="width:18px;font-weight:600">${i + 1}</span>
          <span class="dot" style="background:${colorOf('category', it.categoryId)}"></span>
          <span class="grow"><div class="t">${esc(it.title)}</div><div class="s">${esc(nameOf('platform', it.platformId))}${it.soldAt ? ' · ' + esc(fmtShort(it.soldAt)) : ''}</div></span>
          <span class="r">${money(effectivePrice(it))}</span>
        </button>`).join('')}
    </div>`;
  return html;
}

function chartData() {
  const kind = ui.statsSplit;
  const sold = soldInRange();
  const present = new Set(sold.map(i => { const raw = kind === 'platform' ? i.platformId : i.categoryId; return getEntity(kind, raw) ? raw : null; }));
  const series = listOf(kind)
    .filter(e => present.has(e.id) && e.slot >= 0 && e.slot < MAX_SLOTS)
    .sort((a, b) => a.slot - b.slot)
    .map(e => ({ key: e.id, name: e.name, color: `var(--series-${e.slot + 1})` }));
  if ([...present].some(id => !series.some(s => s.key === id))) series.push({ key: '__other', name: 'Autres', color: 'var(--series-other)' });
  const keys = new Set(series.map(s => s.key));

  let cols = [];
  if (ui.statsGroup === 'month') {
    const dated = sold.filter(i => i.soldAt);
    const months = dated.map(i => i.soldAt.slice(0, 7)).sort();
    const lim = rangeStart();
    let cur = (lim || months[0] + '-01').slice(0, 7);
    const end = todayISO().slice(0, 7);
    while (cur <= end) {
      const d = parseISO(cur + '-01');
      cols.push({ id: cur, label: fmtDate(cur + '-01', { month: 'short' }).replace('.', ''), title: fmtDate(cur + '-01', { month: 'long', year: 'numeric' }), items: dated.filter(i => i.soldAt.startsWith(cur)) });
      d.setMonth(d.getMonth() + 1); cur = toISO(d).slice(0, 7);
    }
  } else {
    const lim = rangeStart();
    cols = state.sessions.filter(s => !lim || s.start >= lim)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(s => ({ id: s.id, label: s.name, title: s.name, sub: fmtRange(s.start, s.end), items: itemsInSession(s) }));
  }
  const rows = cols.map(c => {
    const vals = Object.fromEntries(series.map(x => [x.key, 0]));
    for (const it of c.items) {
      const raw = kind === 'platform' ? it.platformId : it.categoryId;
      const k = keys.has(raw) ? raw : '__other';
      vals[k] += ui.statsMetric === 'amount' ? effectivePrice(it) : 1;
    }
    return Object.assign(c, { vals, total: Object.values(vals).reduce((a, b) => a + b, 0) });
  });
  return { series, rows };
}

function statsTable() {
  const { series, rows } = chartData();
  if (!rows.length) return '';
  const f = ui.statsMetric === 'amount' ? money : num;
  const totals = Object.fromEntries(series.map(x => [x.key, rows.reduce((a, r) => a + r.vals[x.key], 0)]));
  return `<div class="table-wrap mt"><table class="data">
    <thead><tr><th>${ui.statsGroup === 'month' ? 'Mois' : 'Session'}</th>${series.map(x => `<th>${esc(x.name)}</th>`).join('')}<th>Total</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${esc(r.title)}</td>${series.map(x => `<td>${f(r.vals[x.key])}</td>`).join('')}<td><b>${f(r.total)}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total</td>${series.map(x => `<td>${f(totals[x.key])}</td>`).join('')}<td>${f(rows.reduce((a, r) => a + r.total, 0))}</td></tr></tfoot>
  </table></div>`;
}

let chartModel = null;
const MAX_COLUMNS = 12;

function drawStatsChart() {
  const el = document.getElementById('chart-main');
  if (!el) return;
  const { series, rows: allRows } = chartData();
  const rows = allRows.slice(-MAX_COLUMNS);
  const metric = ui.statsMetric;
  const legend = document.getElementById('chart-legend');
  const note = document.getElementById('chart-note');
  legend.innerHTML = series.length > 1 ? series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('') : '';

  if (!rows.length) {
    el.innerHTML = '<p class="hint center" style="margin:30px 0">Créez une session pour voir les ventes session par session.</p>';
    note.textContent = '';
    chartModel = null; return;
  }
  note.textContent = (allRows.length > MAX_COLUMNS ? `Affichage des ${MAX_COLUMNS} dernières colonnes sur ${allRows.length}. ` : '') + 'Touchez une colonne pour voir le détail.';

  const W = Math.max(el.clientWidth, 260), H = 230;
  const m = { l: 46, r: 6, t: 18, b: 30 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const maxVal = Math.max(...rows.map(r => r.total), 0);
  const step = niceStep(maxVal || 1, 4, metric === 'count');
  const yMax = Math.max(step, Math.ceil(maxVal / step) * step);
  const y = v => m.t + ph - (v / yMax) * ph;
  const band = pw / rows.length;
  const bw = Math.min(24, Math.max(6, band * 0.55));
  const fmtTick = v => metric === 'amount' ? moneyShort(v) : num(v);

  let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  for (let v = 0; v <= yMax + 1e-9; v += step) {
    const yy = Math.round(y(v)) + .5;
    if (v > 0) svg += `<line class="gridline" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
    svg += `<text x="${m.l - 8}" y="${yy + 4}" text-anchor="end">${esc(fmtTick(v))}</text>`;
  }
  const labelEvery = Math.ceil(30 / band);
  const maxChars = Math.max(3, Math.floor((band * labelEvery) / 6.4));
  rows.forEach((r, i) => {
    const cx = m.l + band * i + band / 2;
    const x = cx - bw / 2;
    let acc = 0;
    const segs = series.filter(s => r.vals[s.key] > 0);
    segs.forEach((s, j) => {
      const v = r.vals[s.key];
      const y0 = y(acc), y1 = y(acc + v);
      acc += v;
      const top = y1, bottom = y0 - (j > 0 ? 2 : 0);
      const h = bottom - top;
      if (h <= 0.5) return;
      svg += j === segs.length - 1
        ? `<path d="${roundedTop(x, top, bw, h, Math.min(4, h, bw / 2))}" fill="${s.color}"/>`
        : `<rect x="${x}" y="${top}" width="${bw}" height="${h}" fill="${s.color}"/>`;
    });
    if ((rows.length - 1 - i) % labelEvery === 0) {
      let name = r.label;
      if (name.length > maxChars) name = name.slice(0, maxChars - 1) + '…';
      svg += `<text x="${cx}" y="${H - m.b + 18}" text-anchor="middle">${esc(name)}</text>`;
    }
    svg += `<rect class="hit" data-action="col-tip" data-idx="${i}" x="${m.l + band * i}" y="${m.t}" width="${band}" height="${ph}" rx="6"/>`;
  });
  const last = rows[rows.length - 1];
  if (last.total > 0) {
    const cx = m.l + band * (rows.length - 1) + band / 2;
    svg += `<text class="val" x="${Math.min(cx, W - m.r - 2)}" y="${y(last.total) - 6}" text-anchor="${cx > W - 30 ? 'end' : 'middle'}">${esc(metric === 'amount' ? moneyShort(last.total) : num(last.total))}</text>`;
  }
  const by = Math.round(y(0)) + .5;
  svg += `<line class="baseline" x1="${m.l}" x2="${W - m.r}" y1="${by}" y2="${by}"/></svg><div class="tooltip" id="tooltip"></div>`;
  el.innerHTML = svg;
  chartModel = { rows, series, metric, band, m, W };
}

function roundedTop(x, y, w, h, r) {
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
function niceStep(max, count, integer) {
  const raw = max / count;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return integer ? Math.max(1, Math.ceil(m * p)) : m * p;
}

function showColumnTip(idx, hitEl) {
  if (!chartModel) return;
  const tip = document.getElementById('tooltip');
  const r = chartModel.rows[idx];
  const f = chartModel.metric === 'amount' ? money : v => plural(v, 'article');
  document.querySelectorAll('.chart .hit.on').forEach(e => e.classList.remove('on'));
  hitEl.classList.add('on');
  const rowsHtml = chartModel.series.filter(s => r.vals[s.key] > 0).reverse()
    .map(s => `<div class="tt-row"><span><i class="dot" style="background:${s.color};width:8px;height:8px"></i>${esc(s.name)}</span><b>${f(r.vals[s.key])}</b></div>`).join('');
  tip.innerHTML = `<div class="tt-title">${esc(r.title)}</div>
    ${r.sub ? `<div class="tt-sub">${esc(r.sub)}</div>` : '<div class="tt-sub"></div>'}
    ${rowsHtml || '<div class="tt-sub">Aucune vente</div>'}
    <div class="tt-row tt-total"><span>Total</span><b>${f(r.total)}</b></div>`;
  const { band, m, W } = chartModel;
  const cx = m.l + band * idx + band / 2;
  tip.classList.add('show');
  const tw = tip.offsetWidth;
  let left = cx + 16;
  if (left + tw > W) left = cx - tw - 16;
  tip.style.left = Math.max(0, left) + 'px';
  tip.style.top = '10px';
  tip.dataset.idx = idx;
}
function hideTooltip() {
  const tip = document.getElementById('tooltip');
  if (tip) { tip.classList.remove('show'); delete tip.dataset.idx; }
  document.querySelectorAll('.chart .hit.on').forEach(e => e.classList.remove('on'));
}

/* =========================================================
   Vue : réglages
   ========================================================= */
function entityList(kind) {
  const label = kind === 'platform' ? 'plateforme' : 'catégorie';
  return `<div class="list">
    ${listOf(kind).map(c => `
      <div class="row">
        <span class="dot" style="background:${colorOf(kind, c.id)}"></span>
        <input class="cat-input" type="text" value="${esc(c.name)}" data-entity="${kind}" data-id="${c.id}" aria-label="Nom de la ${label}">
        <button class="del" data-action="delete-entity" data-kind="${kind}" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">${ICON.trash}</button>
      </div>`).join('')}
    <button class="row action" data-action="add-entity" data-kind="${kind}">${ICON.plus.replace('<svg', '<svg class="chev" style="stroke:currentColor"')} Ajouter une ${label}</button>
  </div>`;
}

function viewSettings() {
  const st = state.settings;
  let standalone = false;
  try { standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; } catch (e) { /* */ }
  return `
    <header class="large-title"><h1>Réglages</h1></header>

    <div class="section-title"><span>Association</span></div>
    <div class="list">
      <div class="row"><label for="s-asso">Nom</label><input id="s-asso" type="text" data-setting="assoName" value="${esc(st.assoName)}" placeholder="Nom de l'association" autocomplete="off"></div>
      <div class="row"><label for="s-seller">Vendeur</label><input id="s-seller" type="text" data-setting="sellerName" value="${esc(st.sellerName)}" placeholder="Votre nom" autocomplete="name"></div>
      <div class="row"><label for="s-pct">Pourcentage par défaut</label><input id="s-pct" type="text" inputmode="decimal" data-setting="defaultPercent" value="${esc(numInput(st.defaultPercent))}" style="width:30%"><span class="muted">%</span></div>
      <div class="row"><label for="s-base">Calculé sur</label>
        <select id="s-base" data-setting="defaultBase">
          <option value="gross" ${st.defaultBase !== 'net' ? 'selected' : ''}>Prix de vente</option>
          <option value="net" ${st.defaultBase === 'net' ? 'selected' : ''}>Net après frais</option>
        </select></div>
      <div class="row"><label for="s-cur">Devise</label>
        <select id="s-cur" data-setting="currency">${Object.entries(CURRENCIES).map(([k, c]) => `<option value="${k}" ${k === st.currency ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></div>
    </div>
    <p class="hint">Le pourcentage et sa base sont proposés à chaque nouvelle session, et restent modifiables session par session. Le nom de l'association et du vendeur figurent sur les bilans PDF.</p>

    <div class="section-title"><span>Plateformes</span></div>
    ${entityList('platform')}

    <div class="section-title"><span>Catégories</span></div>
    ${entityList('category')}
    <p class="hint">Chaque plateforme et catégorie garde sa couleur dans les graphiques. Au-delà de 8, les suivantes sont regroupées dans « Autres ».</p>

    <div class="section-title"><span>Sauvegarde</span></div>
    <div class="list">
      <button class="row action" data-action="export-backup">${ICON.download.replace('<svg', '<svg class="chev" style="stroke:currentColor"')} Exporter une sauvegarde</button>
      <button class="row action" data-action="import-backup">${ICON.share.replace('<svg', '<svg class="chev" style="stroke:currentColor"')} Restaurer une sauvegarde</button>
      <button class="row danger" data-action="reset-all">Effacer toutes les données</button>
    </div>
    <p class="hint">Les données restent uniquement sur ce téléphone. Exportez une sauvegarde de temps en temps (fichier .json) pour ne rien perdre.</p>
    <input type="file" id="import-file" accept="application/json,.json" hidden>

    ${standalone || IN_ARTIFACT ? '' : `
    <div class="section-title"><span>Installer l'application</span></div>
    <div class="card install-tip">${ICON.homescreen}
      <div class="small"><b>iPhone (Safari)</b> : bouton Partager puis « Sur l'écran d'accueil ».<br>
      <b>Android (Chrome)</b> : menu ⋮ puis « Installer l'application ».</div></div>`}

    <p class="center small muted mt">Ventes Asso · version ${APP_VERSION}</p>`;
}

/* =========================================================
   Feuilles modales
   ========================================================= */
let sheetCleanup = null;
let sheetCloseTimer = null;

function openSheet(html, onMount) {
  clearTimeout(sheetCloseTimer);
  closeSheet(true);
  const root = document.getElementById('sheet-root');
  root.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true"><div class="grabber"></div>${html}</div>`;
  const sheet = root.querySelector('.sheet');
  requestAnimationFrame(() => { root.querySelector('.sheet-backdrop').classList.add('show'); sheet.classList.add('show'); });
  if (onMount) sheetCleanup = onMount(sheet) || null;
  return sheet;
}

function closeSheet(immediate) {
  const root = document.getElementById('sheet-root');
  if (!root.firstChild) return;
  if (sheetCleanup) { try { sheetCleanup(); } catch (e) { /* */ } sheetCleanup = null; }
  if (immediate === true) { root.innerHTML = ''; return; }
  root.querySelector('.sheet-backdrop')?.classList.remove('show');
  root.querySelector('.sheet')?.classList.remove('show');
  clearTimeout(sheetCloseTimer);
  sheetCloseTimer = setTimeout(() => { root.innerHTML = ''; }, 260);
}

function confirmSheet({ title, text, ok = 'Confirmer', danger = false }) {
  return new Promise(resolve => {
    openSheet(`
      <div class="sheet-head"><h2>${esc(title)}</h2></div>
      <p class="confirm-text">${text}</p>
      <div class="btn-stack">
        <button class="btn ${danger ? 'danger' : 'primary'}" id="c-ok">${esc(ok)}</button>
        <button class="btn" id="c-cancel">Annuler</button>
      </div>`, sheet => {
      sheet.querySelector('#c-ok').onclick = () => { closeSheet(); resolve(true); };
      sheet.querySelector('#c-cancel').onclick = () => { closeSheet(); resolve(false); };
    });
  });
}

function pillGroup(name, kind, selected) {
  return `<div class="pills" role="radiogroup">${listOf(kind).map(e => `
    <label class="pill"><input type="radio" name="${name}" value="${e.id}" ${e.id === selected ? 'checked' : ''}>
      <span><i class="dot" style="background:${colorOf(kind, e.id)}"></i>${esc(e.name)}</span></label>`).join('')}
  </div>`;
}

/* ---------- Article : ajout / modification ---------- */
function itemSheet(id, opts = {}) {
  const it = id ? getItem(id) : null;
  const quickSession = !!opts.sessionQuick && !it;
  const t = todayISO();
  const last = [...state.items].sort((a, b) => b.createdAt - a.createdAt)[0];
  const v = it || Object.assign({
    title: '', details: '', listPrice: '', listedAt: t, status: 'listed',
    platformId: last?.platformId || state.platforms[0]?.id, categoryId: last?.categoryId || state.categories[0]?.id,
    sessionId: defaultSessionId(), salePrice: '', soldAt: t, notes: '',
  }, opts.prefill || {});
  const soldMode = isSold(v);
  const currentPrice = soldMode ? (v.salePrice !== '' && v.salePrice != null ? v.salePrice : v.listPrice) : v.listPrice;

  if (quickSession) {
    openSheet(`
      <form id="f-item" autocomplete="off">
        <div class="sheet-head">
          <button type="button" data-action="close-sheet">Annuler</button>
          <h2>Nouvel article</h2>
          <button type="submit" class="strong">Ajouter</button>
        </div>
        <div class="field-group">
          <label class="field"><span>Libellé de l'article</span>
            <input name="title" required maxlength="90" value="${esc(v.title)}" placeholder="Ex. Veste en jean Levi's"></label>
          <div class="field"><span>Statut</span>
            <div class="segmented" id="mode" style="margin:6px 0 2px">
              <button type="button" aria-pressed="${!soldMode}" data-mode="listed">En cours</button>
              <button type="button" aria-pressed="${soldMode}" data-mode="sold">Vendu</button>
            </div>
          </div>
          <label class="field"><span>Prix de vente</span>
            <div class="suffix"><input name="price" inputmode="decimal" required value="${esc(numInput(currentPrice))}" placeholder="0"><em>${esc(currencySymbol())}</em></div></label>
        </div>
        <div class="field-group">
          <label class="field"><span>Catégorie</span>
            <select name="category">${state.categories.map(c => `<option value="${c.id}" ${c.id === v.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            <option value="" ${!v.categoryId ? 'selected' : ''}>Sans catégorie</option></select></label>
        </div>
        <div class="field-group"><div class="field"><span>Plateforme</span>${pillGroup('platform', 'platform', v.platformId)}</div></div>
        <div class="field-group">
          <label class="field"><span>Session</span>${sessionSelect('session', v.sessionId)}</label>
        </div>
        <div class="field-group">
          <label class="field"><span>Note (facultatif)</span><textarea name="notes" maxlength="400" placeholder="Précision ou remarque…">${esc(v.notes || '')}</textarea></label>
        </div>
        <div class="btn-stack">
          <button type="submit" class="btn primary" data-next="0">Ajouter l'article</button>
          <button type="submit" class="btn tinted" data-next="1">${ICON.plus} Ajouter et saisir le suivant</button>
        </div>
      </form>`, sheet => {
      const f = sheet.querySelector('#f-item');
      let mode = soldMode ? 'sold' : 'listed';
      let next = false;
      if (!opts.prefill) setTimeout(() => f.title.focus(), 300);
      sheet.querySelectorAll('#mode [data-mode]').forEach(b => b.addEventListener('click', () => {
        mode = b.dataset.mode;
        sheet.querySelectorAll('#mode [data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
      }));
      sheet.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => { next = b.dataset.next === '1'; }));

      f.addEventListener('submit', e => {
        e.preventDefault();
        const title = f.title.value.trim();
        if (!title) return toast('Indiquez le libellé de l\'article');
        const rawPrice = f.price.value.trim();
        if (rawPrice === '') return toast('Indiquez le prix de vente');
        const price = round(parseNum(rawPrice));
        if (mode === 'sold' && price <= 0) return toast('Indiquez un prix de vente supérieur à 0');
        const platformId = (f.querySelector('input[name=platform]:checked') || {}).value || null;
        const sessionId = f.session.value || null;
        const ni = {
          id: uid(),
          createdAt: Date.now(),
          title,
          details: '',
          platformId,
          categoryId: f.category.value || null,
          sessionId,
          status: mode,
          listPrice: price,
          listedAt: mode === 'listed' ? t : '',
          salePrice: mode === 'sold' ? price : '',
          soldAt: mode === 'sold' ? t : null,
          notes: f.notes.value.trim(),
        };
        state.items.push(ni);
        save(); render();
        toast((mode === 'sold' ? 'Vente ajoutée' : 'Article en cours') + (sessionId ? ' · ' + sessionName(sessionId) : ''));
        if (next) {
          itemSheet(null, { sessionQuick: true, prefill: { platformId, categoryId: ni.categoryId, sessionId, status: mode } });
        } else {
          closeSheet();
        }
      });
    });
    return;
  }

  openSheet(`
    <form id="f-item" autocomplete="off">
      <div class="sheet-head">
        <button type="button" data-action="close-sheet">Annuler</button>
        <h2>${it ? 'Modifier l\'article' : 'Nouvel article'}</h2>
        <button type="submit" class="strong">${it ? 'Enregistrer' : 'Ajouter'}</button>
      </div>
      ${!it ? `<div class="segmented" id="mode">
        <button type="button" aria-pressed="${!soldMode}" data-mode="listed">En cours</button>
        <button type="button" aria-pressed="${soldMode}" data-mode="sold">Vendu</button>
      </div>` : ''}
      <div class="field-group">
        <label class="field"><span>Libellé</span>
          <input name="title" required maxlength="90" value="${esc(v.title)}" placeholder="Ex. Veste en jean Levi's"></label>
        <label class="field"><span>Détails (facultatif)</span>
          <input name="details" maxlength="90" value="${esc(v.details || '')}" placeholder="Taille, marque, état…"></label>
      </div>
      <div class="field-group">
        <label class="field"><span>Session</span>${sessionSelect('session', v.sessionId)}</label>
      </div>
      <div class="field-group"><div class="field"><span>Plateforme</span>${pillGroup('platform', 'platform', v.platformId)}</div></div>
      <div class="field-group">
        <label class="field"><span>Catégorie</span>
          <select name="category">${state.categories.map(c => `<option value="${c.id}" ${c.id === v.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          <option value="" ${!v.categoryId ? 'selected' : ''}>Sans catégorie</option></select></label>
      </div>
      <div class="field-group field-row">
        <label class="field"><span>Prix affiché</span>
          <div class="suffix"><input name="listPrice" inputmode="decimal" value="${esc(numInput(v.listPrice))}" placeholder="0"><em>${esc(currencySymbol())}</em></div></label>
        <label class="field"><span>Mis en ligne le</span><input type="date" name="listedAt" value="${esc(v.listedAt || '')}"></label>
      </div>
      <div id="sold-fields" ${soldMode ? '' : 'hidden'}>
        <div class="field-group field-row">
          <label class="field"><span>Vendu à</span>
            <div class="suffix"><input name="salePrice" inputmode="decimal" value="${esc(numInput(v.salePrice))}" placeholder="0"><em>${esc(currencySymbol())}</em></div></label>
          <label class="field"><span>Vendu le</span><input type="date" name="soldAt" value="${esc(v.soldAt || t)}"></label>
        </div>
      </div>
      <div class="field-group">
        <label class="field"><span>Note (facultatif)</span><textarea name="notes" maxlength="400" placeholder="Lien de l'annonce, acheteur…">${esc(v.notes || '')}</textarea></label>
      </div>
      <div class="btn-stack">
        <button type="submit" class="btn primary" data-next="0">${it ? 'Enregistrer' : 'Ajouter l\'article'}</button>
        ${!it ? `<button type="submit" class="btn tinted" data-next="1">${ICON.plus} Ajouter et saisir le suivant</button>` : ''}
      </div>
    </form>`, sheet => {
    const f = sheet.querySelector('#f-item');
    let mode = soldMode ? 'sold' : 'listed';
    let next = false;
    if (!it && !opts.prefill) setTimeout(() => f.title.focus(), 300);
    sheet.querySelectorAll('#mode [data-mode]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      sheet.querySelectorAll('#mode [data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
      sheet.querySelector('#sold-fields').hidden = mode !== 'sold';
      if (mode === 'sold' && !f.salePrice.value) f.salePrice.value = f.listPrice.value;
    }));
    sheet.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => { next = b.dataset.next === '1'; }));

    f.addEventListener('submit', e => {
      e.preventDefault();
      const title = f.title.value.trim();
      if (!title) return toast('Indiquez le libellé de l\'article');
      const platformId = (f.querySelector('input[name=platform]:checked') || {}).value || null;
      const data = {
        title, details: f.details.value.trim(), platformId, categoryId: f.category.value || null, sessionId: f.session.value || null,
        listPrice: f.listPrice.value.trim() === '' ? '' : round(parseNum(f.listPrice.value)),
        listedAt: f.listedAt.value || '', notes: f.notes.value.trim(),
      };
      const sold = it ? isSold(it) : mode === 'sold';
      if (sold) {
        const salePrice = round(parseNum(f.salePrice.value));
        if (salePrice <= 0) return toast('Indiquez le prix de vente');
        const soldAt = f.soldAt.value || t;
        if (data.listedAt && soldAt < data.listedAt) return toast('La date de vente est avant la mise en ligne');
        Object.assign(data, { salePrice, soldAt, status: 'sold' });
      } else if (!it) {
        data.status = 'listed';
        if (data.listPrice === '') return toast('Indiquez le prix affiché');
      }
      if (it) {
        Object.assign(it, data);
        save(); closeSheet(); render(); toast('Article modifié');
      } else {
        const ni = Object.assign({ id: uid(), createdAt: Date.now() }, data);
        state.items.push(ni);
        ui.filter = ni.status; ui.search = '';
        if (ui.session !== 'all' && ui.session !== (ni.sessionId || 'none')) ui.session = 'all';
        save(); render();
        toast((sold ? 'Vente ajoutée' : 'Article en cours') + (ni.sessionId ? ' · ' + sessionName(ni.sessionId) : ''));
        if (next) itemSheet(null, { prefill: { platformId, categoryId: data.categoryId, sessionId: data.sessionId, listedAt: data.listedAt, ...(sold ? { status: 'sold', soldAt: data.soldAt } : {}) } });
        else closeSheet();
      }
    });
  });
}

/* ---------- Article : fiche détaillée ---------- */
function itemDetail(id) {
  const it = getItem(id);
  if (!it) return;
  const s = getSession(it.sessionId);
  let primary = '';
  if (it.status === 'listed') primary = `<button class="btn primary" data-action="sell" data-id="${id}">${ICON.tag} Marquer comme vendu</button>`;
  else if (it.status === 'withdrawn') primary = `<button class="btn primary" data-action="relist" data-id="${id}">${ICON.undo} Remettre en cours</button>`;
  const statusBadge = it.status === 'sold' ? '<span class="badge done">Vendu</span>' : it.status === 'listed' ? '<span class="badge live">En cours</span>' : '<span class="badge">Retiré</span>';

  openSheet(`
    <div class="sheet-head"><button data-action="close-sheet">Fermer</button><h2>Article</h2><button data-action="edit-item" data-id="${id}" class="strong">Modifier</button></div>
    <section class="card">
      <div class="detail-head">
        <span class="pf" style="--pf:${colorOf('platform', it.platformId)}">${esc(nameOf('platform', it.platformId))}</span>
        ${statusBadge}
      </div>
      <h3 class="detail-title">${esc(it.title)}</h3>
      <p class="small muted" style="margin:3px 0 0;display:flex;align-items:center;gap:6px"><i class="dot" style="background:${colorOf('category', it.categoryId)};width:8px;height:8px"></i>${esc(nameOf('category', it.categoryId))}${it.details ? ' · ' + esc(it.details) : ''}</p>
      <div class="price-line">
        <div><span class="l">${isSold(it) ? 'Prix de vente' : 'Prix'}</span><b>${effectivePrice(it) || it.listPrice === 0 ? money(effectivePrice(it)) : '—'}</b></div>
        ${!isSold(it) && it.listedAt ? `<div><span class="l">En cours depuis</span><b>${plural(Math.max(0, daysBetween(it.listedAt, todayISO())), 'jour')}</b></div>` : ''}
      </div>
    </section>
    <div class="list">
      <div class="row"><span class="grow muted">Session</span><span>${s ? `<a href="#session-${s.id}">${esc(s.name)}</a>` : '<span class="muted">Aucune session</span>'}</span></div>
      ${it.listedAt ? `<div class="row"><span class="grow muted">Ajouté le</span><span>${esc(fmtDate(it.listedAt))}</span></div>` : ''}
      ${isSold(it) && it.soldAt ? `<div class="row"><span class="grow muted">Vendu le</span><span>${esc(fmtDate(it.soldAt))}</span></div>` : ''}
    </div>
    ${isSold(it) && !s ? '<p class="hint">Cette vente n\'est rattachée à aucune session : touchez « Modifier » pour choisir une session.</p>' : ''}
    ${it.notes ? `<p class="hint">${esc(it.notes)}</p>` : ''}
    <div class="btn-stack">${primary}</div>
    <div class="action-list mt">
      ${isSold(it) ? `<button data-action="unsell" data-id="${id}">${ICON.undo} Annuler la vente (remettre en cours)</button>` : ''}
      ${it.status === 'listed' ? `<button data-action="withdraw" data-id="${id}">${ICON.pause} Retirer de la vente</button>` : ''}
      <button data-action="duplicate-item" data-id="${id}">${ICON.copy} Dupliquer (article similaire)</button>
      <button class="danger" data-action="delete-item" data-id="${id}">${ICON.trash} Supprimer l'article</button>
    </div>`);
}

/* ---------- Article : passer en vendu ---------- */
function sellSheet(id) {
  const it = getItem(id);
  const t = todayISO();
  const sid = getSession(it.sessionId) ? it.sessionId : defaultSessionId();
  openSheet(`
    <form id="f-sell" autocomplete="off">
      <div class="sheet-head"><button type="button" data-action="close-sheet">Annuler</button><h2>Article vendu</h2><button type="submit" class="strong">Valider</button></div>
      <p class="confirm-text"><b style="color:var(--text)">${esc(it.title)}</b> · ${esc(nameOf('platform', it.platformId))}</p>
      <div class="field-group field-row">
        <label class="field"><span>Prix de vente</span><div class="suffix"><input name="salePrice" inputmode="decimal" value="${esc(numInput(effectivePrice(it)))}"><em>${esc(currencySymbol())}</em></div></label>
        <label class="field"><span>Date</span><input type="date" name="soldAt" value="${t}"></label>
      </div>
      <div class="field-group">
        <label class="field"><span>Session</span>${sessionSelect('session', sid)}</label>
      </div>
      <button type="submit" class="btn primary">${ICON.check} Valider la vente</button>
    </form>`, sheet => {
    const f = sheet.querySelector('#f-sell');
    f.addEventListener('submit', e => {
      e.preventDefault();
      const salePrice = round(parseNum(f.salePrice.value));
      if (salePrice <= 0) return toast('Indiquez le prix de vente');
      const soldAt = f.soldAt.value || t;
      Object.assign(it, { salePrice, soldAt, status: 'sold', sessionId: f.session.value || null });
      save(); closeSheet(); render();
      toast(`Vendu ${money(salePrice)}${it.sessionId ? ' · ' + sessionName(it.sessionId) : ' · sans session'}`);
    });
  });
}

/* ---------- Session : création / modification ---------- */
function sessionSheet(id) {
  const s = id ? getSession(id) : null;
  const t = todayISO();
  let v = s;
  if (!s) {
    const lastEnd = state.sessions.map(x => x.end || x.start).sort().pop();
    const start = lastEnd && lastEnd < t ? addDays(lastEnd, 1) : (state.items.filter(isSold).map(i => i.soldAt).filter(Boolean).sort()[0] || t.slice(0, 8) + '01');
    v = {
      name: '',
      start: start > t ? t : start,
      end: t,
      percent: state.settings.defaultPercent,
      base: state.settings.defaultBase,
      sessionFeeLabel: 'Frais de session',
      sessionFee: '',
      notes: '',
    };
  }
  openSheet(`
    <form id="f-session" autocomplete="off">
      <div class="sheet-head">
        <button type="button" data-action="close-sheet">Annuler</button>
        <h2>${s ? 'Modifier la session' : 'Nouvelle session'}</h2>
        <button type="submit" class="strong">${s ? 'Enregistrer' : 'Créer'}</button>
      </div>
      <div class="field-group">
        <label class="field"><span>Nom de la session</span>
          <input name="name" required maxlength="80" value="${esc(v.name)}" placeholder="Ex. Novembre 2026, Ventes d'automne…"></label>
      </div>
      <div class="field-group field-row">
        <label class="field"><span>Du</span><input type="date" name="start" required value="${esc(v.start)}"></label>
        <label class="field"><span>Au</span><input type="date" name="end" required value="${esc(v.end || v.start)}"></label>
      </div>
      <div class="field-group field-row">
        <label class="field"><span>Libellé des frais (facultatif)</span>
          <input name="feeLabel" maxlength="60" value="${esc(v.sessionFeeLabel || 'Frais de session')}" placeholder="Ex. Frais communs, Port…"></label>
        <label class="field"><span>Montant des frais</span>
          <div class="suffix"><input name="sessionFee" inputmode="decimal" value="${esc(numInput(v.sessionFee))}" placeholder="0"><em>${esc(currencySymbol())}</em></div></label>
      </div>
      <p class="hint" id="period-hint"></p>
      <div class="field-group">
        <label class="field"><span>Pourcentage reversé à l'association</span>
          <div class="suffix"><input name="percent" inputmode="decimal" required value="${esc(numInput(v.percent))}"><em>%</em></div></label>
        <div class="field"><span>Calculé sur</span>
          <div class="segmented" id="base" style="margin:6px 0 2px">
            <button type="button" aria-pressed="${v.base !== 'net'}" data-v="gross">Prix de vente</button>
            <button type="button" aria-pressed="${v.base === 'net'}" data-v="net">Net après frais</button>
          </div></div>
      </div>
      <div class="field-group">
        <label class="field"><span>Note (facultatif, apparaît sur le bilan)</span>
          <textarea name="notes" maxlength="500" placeholder="Remarques pour l'association…">${esc(v.notes || '')}</textarea></label>
      </div>
      <button type="submit" class="btn primary">${s ? 'Enregistrer' : 'Créer la session'}</button>
    </form>`, sheet => {
    const f = sheet.querySelector('#f-session');
    let base = v.base === 'net' ? 'net' : 'gross';
    sheet.querySelectorAll('#base button').forEach(b => b.addEventListener('click', () => {
      base = b.dataset.v; sheet.querySelectorAll('#base button').forEach(x => x.setAttribute('aria-pressed', x === b)); updateHint();
    }));
    const updateHint = () => {
      const start = f.start.value, end = f.end.value || start;
      const hint = sheet.querySelector('#period-hint');
      const feeVal = round(Math.max(0, parseNum(f.sessionFee.value)));
      if (s) {
        const st = sessionStats(Object.assign({}, s, { percent: parseNum(f.percent.value), base, sessionFee: feeVal }));
        hint.innerHTML = `${plural(st.count, 'vente')} · brut ${money(st.gross)} · net ${money(st.net)} · <b>${money(st.asso)}</b> pour l'asso`;
      } else {
        const n = start ? orphansInPeriod(start, end).length : 0;
        const baseMsg = n ? `${plural(n, 'article')} sans session sur cette période ${n > 1 ? 'seront rattachés' : 'sera rattaché'} automatiquement. ` : '';
        hint.textContent = baseMsg + (feeVal > 0 ? `Frais communs déduits du total : ${money(feeVal)}.` : 'Les frais de la session sont déduits pour obtenir le net.');
      }
    };
    ['input', 'change'].forEach(ev => f.addEventListener(ev, updateHint));
    updateHint();
    if (!s) setTimeout(() => f.name.focus(), 300);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = f.name.value.trim();
      const start = f.start.value, end = f.end.value || start;
      const percent = parseNum(f.percent.value);
      const sessionFee = round(Math.max(0, parseNum(f.sessionFee.value)));
      const sessionFeeLabel = f.feeLabel.value.trim() || 'Frais de session';
      if (!name) return toast('Donnez un nom à la session');
      if (end < start) return toast('La date de fin doit être après la date de début');
      if (percent < 0 || percent > 100) return toast('Le pourcentage doit être entre 0 et 100');
      const data = { name, start, end, percent, base, sessionFee, sessionFeeLabel, notes: f.notes.value.trim() };
      if (s) { Object.assign(s, data); save(); closeSheet(); render(); toast('Session modifiée'); }
      else {
        const ns = Object.assign({ id: uid(), paid: null, createdAt: Date.now() }, data);
        const orphans = orphansInPeriod(start, end);
        orphans.forEach(i => { i.sessionId = ns.id; });
        state.sessions.push(ns); save(); closeSheet();
        location.hash = '#session-' + ns.id;
        toast(orphans.length ? `Session créée · ${plural(orphans.length, 'article')} ${orphans.length > 1 ? 'rattachés' : 'rattaché'}` : 'Session créée');
      }
    });
  });
}

function sessionMenu(id) {
  const s = getSession(id);
  openSheet(`
    <div class="sheet-head"><h2 style="margin:0 auto">${esc(s.name)}</h2></div>
    <div class="action-list">
      <button data-action="report" data-id="${id}">${ICON.doc} Bilan pour l'association</button>
      <button data-action="export-csv" data-id="${id}">${ICON.table} Exporter en tableur (CSV)</button>
      <button data-action="edit-session" data-id="${id}">${ICON.edit} Modifier la session (dont frais)</button>
    </div>
    <div class="action-list"><button class="danger" data-action="delete-session" data-id="${id}">${ICON.trash} Supprimer la session</button></div>
    <button class="btn" data-action="close-sheet">Annuler</button>`);
}

/* ---------- Bilan ---------- */
function reportSheet(id) {
  const s = getSession(id);
  const st = sessionStats(s);
  const canShare = !IN_ARTIFACT && !!(navigator.canShare && window.File);
  openSheet(`
    <div class="sheet-head"><button data-action="close-sheet">Fermer</button><h2>Bilan de la session</h2><span style="width:52px"></span></div>
    <section class="card summary" style="margin-bottom:14px">
      <div class="main">
        <div class="l">${esc(s.name)} · ${esc(fmtRange(s.start, s.end))}</div>
        <div class="v accent-text">${money(st.asso)}</div>
        <div class="m">à reverser à ${state.settings.assoName ? esc(state.settings.assoName) : 'l\'association'} (${pctFmt(st.pct)} de ${money(st.baseAmount)}${st.base === 'net' ? ' net' : ''})</div>
      </div>
      <div class="grid three">
        <div><div class="l">Ventes</div><div class="v">${num(st.count)}</div></div>
        <div><div class="l">Brut</div><div class="v">${money(st.gross)}</div></div>
        <div><div class="l">Net</div><div class="v">${money(st.net)}</div></div>
      </div>
    </section>
    ${st.listedCount ? `<p class="hint">${plural(st.listedCount, 'article')} de cette session ${st.listedCount > 1 ? 'sont' : 'est'} encore en cours et ne ${st.listedCount > 1 ? 'figurent' : 'figure'} pas sur le bilan.</p>` : ''}
    <div class="btn-stack">
      ${canShare ? `<button class="btn primary" data-action="pdf-share" data-id="${id}">${ICON.share} Envoyer le PDF…</button>` : ''}
      <button class="btn ${canShare ? 'tinted' : 'primary'}" data-action="pdf-download" data-id="${id}">${ICON.download} Télécharger le PDF</button>
      <button class="btn" data-action="export-csv" data-id="${id}">${ICON.table} Exporter en CSV (Excel)</button>
    </div>`);
}

function pdfText(s) { return String(s ?? '').replace(/[\u202f\u00a0]/g, ' ').replace(/→/g, '-').replace(/[’]/g, "'").replace(/[−]/g, '-'); }

function buildPdf(id) {
  if (!window.jspdf) throw new Error('Module PDF non chargé');
  const { jsPDF } = window.jspdf;
  const s = getSession(id);
  const st = sessionStats(s);
  const set = state.settings;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 16;
  const ACC = [14, 124, 107], INK = [21, 23, 26], MUTED = [95, 102, 112], LINE = [227, 229, 234];
  const m = n => pdfText(money(n));
  const longDate = iso => fmtDate(iso, { day: 'numeric', month: 'long', year: 'numeric' });

  doc.setFillColor(...ACC); doc.rect(0, 0, W, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(21);
  doc.text('Bilan des ventes', M, 18);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  doc.text(pdfText(set.assoName ? 'Reversement à ' + set.assoName : 'Reversement à l\'association'), M, 26);
  doc.setFontSize(9.5);
  doc.text(pdfText('Édité le ' + longDate(todayISO())), W - M, 18, { align: 'right' });
  if (set.sellerName) doc.text(pdfText('Vendeur : ' + set.sellerName), W - M, 24, { align: 'right' });

  let y = 52;
  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text(pdfText(s.name), M, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...MUTED);
  const period = s.end && s.end !== s.start ? `Période du ${longDate(s.start)} au ${longDate(s.end)}` : `Le ${longDate(s.start)}`;
  doc.text(pdfText(period), M, y + 6);
  y += 14;

  const boxW = (W - 2 * M - 12) / 4, boxH = 22;
  const kpis = [
    ['Total des ventes', m(st.gross), plural(st.count, 'article vendu', 'articles vendus')],
    [st.feeLabel, m(st.fees), 'net : ' + m(st.net)],
    ['Pourcentage', pdfText(pctFmt(st.pct)), st.base === 'net' ? 'du net ' + m(st.net) : 'du prix de vente'],
    ['Montant à reverser', m(st.asso), set.assoName ? pdfText(set.assoName) : 'à l\'association'],
  ];
  kpis.forEach((k, i) => {
    const x = M + i * (boxW + 4);
    const hl = i === 3;
    if (hl) doc.setFillColor(...ACC); else doc.setFillColor(244, 245, 247);
    doc.roundedRect(x, y, boxW, boxH, 2.5, 2.5, 'F');
    doc.setTextColor(...(hl ? [255, 255, 255] : MUTED)); doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(pdfText(k[0]), boxW - 7)[0], x + 3.5, y + 6);
    doc.setTextColor(...(hl ? [255, 255, 255] : INK)); doc.setFontSize(13); doc.setFont('helvetica', 'bold');
    doc.text(k[1], x + 3.5, y + 13.5);
    doc.setTextColor(...(hl ? [225, 245, 240] : MUTED)); doc.setFontSize(7.5); doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(pdfText(k[2]), boxW - 7)[0], x + 3.5, y + 18.5);
  });
  y += boxH + 10;

  const tableStyles = {
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.2, textColor: INK, cellPadding: { top: 2.3, bottom: 2.3, left: 2, right: 2 }, lineColor: LINE, lineWidth: { bottom: 0.2 } },
    headStyles: { textColor: MUTED, fontStyle: 'bold', fontSize: 8.3, lineWidth: { bottom: 0.4 }, lineColor: [200, 204, 210] },
    footStyles: { fontStyle: 'bold', textColor: INK, lineWidth: 0 },
    margin: { left: M, right: M },
  };
  const rightCols = from => d => { if (d.column.index >= from) d.cell.styles.halign = 'right'; };

  const half = (W - 2 * M - 8) / 2;
  const recap = (title, kind, x) => {
    doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(title, x, y);
    const rows = groupBy(st.items, kind).map(([k, e]) => [pdfText(nameOf(kind, k)), String(e.count), m(e.amount)]);
    doc.autoTable(Object.assign({}, tableStyles, {
      startY: y + 3, margin: { left: x, right: W - x - half }, tableWidth: half,
      head: [[kind === 'platform' ? 'Plateforme' : 'Catégorie', 'Art.', 'Montant']],
      body: rows.length ? rows : [['Aucune vente', '', '']],
      didParseCell: rightCols(1),
    }));
    return doc.lastAutoTable.finalY;
  };
  const y1 = recap('Par plateforme', 'platform', M);
  const y2 = recap('Par catégorie', 'category', M + half + 8);
  y = Math.max(y1, y2) + 10;

  if (y > 255) { doc.addPage(); y = 20; }
  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text('Détail des ventes', M, y);
  const list = [...st.items].sort((a, b) => (a.soldAt || '').localeCompare(b.soldAt || '') || a.createdAt - b.createdAt);
  doc.autoTable(Object.assign({}, tableStyles, {
    startY: y + 3,
    head: [['Date', 'Article', 'Plateforme', 'Catégorie', 'Prix']],
    body: list.length ? list.map(it => [
      it.soldAt ? fmtDate(it.soldAt, { day: '2-digit', month: '2-digit', year: '2-digit' }) : '-',
      pdfText(it.title),
      pdfText(nameOf('platform', it.platformId)),
      pdfText(nameOf('category', it.categoryId)),
      m(effectivePrice(it)),
    ]) : [['', 'Aucune vente', '', '', '']],
    foot: [['', `Total (${st.count})`, '', '', m(st.gross)]],
    columnStyles: { 0: { cellWidth: 20 }, 2: { cellWidth: 28 }, 3: { cellWidth: 34 }, 4: { cellWidth: 26 } },
    didParseCell: rightCols(4),
  }));
  y = doc.lastAutoTable.finalY + 10;

  if (y > 248) { doc.addPage(); y = 20; }
  const bx = W - M - 96;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  const line = (label, val, yy) => { doc.setTextColor(...MUTED); doc.text(pdfText(label), bx, yy); doc.setTextColor(...INK); doc.text(val, W - M, yy, { align: 'right' }); };
  line('Total des ventes', m(st.gross), y + 5);
  line(st.feeLabel, '- ' + m(st.fees), y + 11);
  line('Net de la session', m(st.net), y + 17);
  const ly = y + 23;
  line(`Part association (${pctFmt(st.pct)} ${st.base === 'net' ? 'du net' : 'des ventes'})`, m(st.asso), ly);
  doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(bx, ly + 3, W - M, ly + 3);
  doc.setFillColor(...ACC); doc.roundedRect(bx - 3, ly + 5, 99, 11, 2, 2, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
  doc.text('Montant à reverser', bx, ly + 12.2); doc.text(m(st.asso), W - M - 2, ly + 12.2, { align: 'right' });
  if (s.paid) {
    doc.setTextColor(...MUTED); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text(pdfText('Reversé le ' + longDate(s.paid)), W - M, ly + 21, { align: 'right' });
  }
  if (s.notes) {
    doc.setTextColor(...MUTED); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
    doc.text('Note', M, y + 5);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(...INK);
    doc.text(doc.splitTextToSize(pdfText(s.notes), bx - M - 10), M, y + 11);
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text(pdfText(`${s.name} · ${fmtRange(s.start, s.end)}`), M, 289);
    doc.text(`Page ${i} / ${pages}`, W - M, 289, { align: 'right' });
  }
  const filename = `Bilan_${slug(s.name)}_${s.start}${s.end && s.end !== s.start ? '_' + s.end : ''}.pdf`;
  return { blob: doc.output('blob'), filename };
}

function buildCsv(id) {
  const s = getSession(id);
  const st = sessionStats(s);
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const n = v => String(v).replace('.', ',');
  const rows = [
    [q('Session'), q(s.name)],
    [q('Période'), q(fmtRange(s.start, s.end))],
    [q('Association'), q(state.settings.assoName)],
    [],
    ['Date', 'Article', 'Plateforme', 'Catégorie', 'Note', 'Prix de vente'].map(q),
    ...[...st.items].sort((a, b) => (a.soldAt || '').localeCompare(b.soldAt || '')).map(it => [
      q(it.soldAt || ''),
      q(it.title),
      q(nameOf('platform', it.platformId)),
      q(nameOf('category', it.categoryId)),
      q(it.notes || ''),
      n(effectivePrice(it)),
    ]),
    [],
    ['', q('Total des ventes'), '', '', '', n(st.gross)],
    ['', q(st.feeLabel), '', '', '', n(-st.fees)],
    ['', q('Net de la session'), '', '', '', n(st.net)],
    ['', q(`Part association (${n(st.pct)} % ${st.base === 'net' ? 'du net' : 'des ventes'})`), '', '', '', n(st.asso)],
  ];
  const csv = '\ufeff' + rows.map(r => r.join(';')).join('\r\n');
  return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename: `Ventes_${slug(s.name)}_${s.start}.csv` };
}

/* ---------- Fichiers : partage / téléchargement ---------- */
const IN_ARTIFACT = !!(window.claude && typeof window.claude.use === 'function');
let downloadsCap;
function getDownloads() {
  if (!IN_ARTIFACT) return Promise.resolve(null);
  if (!downloadsCap) downloadsCap = window.claude.use('downloads').catch(() => null);
  return downloadsCap;
}
if (IN_ARTIFACT) getDownloads();

async function downloadBlob(blob, filename) {
  const cap = await getDownloads();
  if (cap) {
    try { await cap.save({ filename, data: blob }); toast('Fichier enregistré'); }
    catch (e) { if (!e || e.code !== 'declined') toast('Téléchargement impossible ici'); }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function shareOrDownload(blob, filename, title) {
  if (!IN_ARTIFACT && navigator.canShare && window.File) {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  downloadBlob(blob, filename);
}

/* =========================================================
   Actions (délégation d'événements)
   ========================================================= */
const actions = {
  'new-item': () => itemSheet(),
  'open-item': el => itemDetail(el.dataset.id),
  'edit-item': el => itemSheet(el.dataset.id),
  'sell': el => sellSheet(el.dataset.id),
  'unsell': el => {
    const it = getItem(el.dataset.id);
    Object.assign(it, { status: 'listed', soldAt: null, salePrice: '' });
    save(); render(); itemDetail(it.id); toast('Vente annulée · remis en cours');
  },
  'session-items': el => { ui.session = el.dataset.id; ui.filter = 'sold'; ui.search = ''; location.hash = ''; },
  'session-add-item': el => {
    itemSheet(null, { sessionQuick: true, prefill: { sessionId: el.dataset.id } });
  },
  'withdraw': el => { const it = getItem(el.dataset.id); it.status = 'withdrawn'; save(); render(); toast('Article retiré de la vente'); },
  'relist': el => { const it = getItem(el.dataset.id); it.status = 'listed'; save(); render(); toast('Article remis en cours'); },
  'duplicate-item': el => {
    const it = getItem(el.dataset.id);
    itemSheet(null, { prefill: { title: it.title, details: it.details, platformId: it.platformId, categoryId: it.categoryId, sessionId: it.sessionId, listPrice: it.listPrice, listedAt: todayISO(), notes: it.notes } });
  },
  'delete-item': async el => {
    const it = getItem(el.dataset.id);
    const ok = await confirmSheet({ title: 'Supprimer l\'article ?', text: `« ${esc(it.title)} » sera définitivement supprimé${isSold(it) ? ' et retiré des bilans' : ''}.`, ok: 'Supprimer', danger: true });
    if (ok) { state.items = state.items.filter(x => x.id !== it.id); save(); render(); toast('Article supprimé'); }
  },
  'filter': el => { ui.filter = el.dataset.val; if (route().name !== 'items') location.hash = ''; render(); },
  'new-session': () => sessionSheet(),
  'edit-session': el => sessionSheet(el.dataset.id),
  'session-menu': el => sessionMenu(el.dataset.id),
  'close-sheet': () => closeSheet(),
  'report': el => reportSheet(el.dataset.id),
  'toggle-paid': el => {
    const s = getSession(el.dataset.id);
    s.paid = s.paid ? null : todayISO();
    save(); render(); toast(s.paid ? 'Session marquée comme reversée' : 'Reversement annulé');
  },
  'delete-session': async el => {
    const s = getSession(el.dataset.id);
    const ok = await confirmSheet({ title: 'Supprimer la session ?', text: `« ${esc(s.name)} » sera supprimée. Ses articles restent dans l'onglet Articles, en « Sans session ».`, ok: 'Supprimer', danger: true });
    if (!ok) return;
    state.sessions = state.sessions.filter(x => x.id !== s.id);
    state.items.forEach(i => { if (i.sessionId === s.id) i.sessionId = null; });
    if (ui.session === s.id) ui.session = 'all';
    save(); location.hash = '#sessions'; toast('Session supprimée');
  },
  'pdf-share': el => {
    try { const { blob, filename } = buildPdf(el.dataset.id); shareOrDownload(blob, filename, 'Bilan des ventes'); }
    catch (e) { console.error(e); toast('Impossible de générer le PDF'); }
  },
  'pdf-download': el => {
    try { const { blob, filename } = buildPdf(el.dataset.id); downloadBlob(blob, filename); }
    catch (e) { console.error(e); toast('Impossible de générer le PDF'); }
  },
  'export-csv': el => { const { blob, filename } = buildCsv(el.dataset.id); shareOrDownload(blob, filename, 'Ventes'); },
  'ui': el => { const v = el.dataset.val; ui[el.dataset.key] = v === 'true' ? true : v === 'false' ? false : v; render(); },
  'col-tip': el => {
    const tip = document.getElementById('tooltip');
    if (tip && tip.dataset.idx === el.dataset.idx) hideTooltip(); else showColumnTip(+el.dataset.idx, el);
  },
  'add-entity': el => {
    const kind = el.dataset.kind;
    const e = { id: (kind === 'platform' ? 'p' : 'c') + uid(), name: kind === 'platform' ? 'Nouvelle plateforme' : 'Nouvelle catégorie', slot: freeSlot(kind) };
    listOf(kind).push(e); save(); render();
    const input = document.querySelector(`[data-entity][data-id="${e.id}"]`);
    if (input) { input.focus(); input.select(); }
  },
  'delete-entity': async el => {
    const kind = el.dataset.kind;
    const e = getEntity(kind, el.dataset.id);
    const field = kind === 'platform' ? 'platformId' : 'categoryId';
    const n = state.items.filter(i => i[field] === e.id).length;
    const ok = await confirmSheet({ title: `Supprimer « ${esc(e.name)} » ?`, text: n ? `${plural(n, 'article')} ${n > 1 ? 'passeront' : 'passera'} en « ${kind === 'platform' ? 'Plateforme non précisée' : 'Sans catégorie'} ».` : 'Aucun article n\'est concerné.', ok: 'Supprimer', danger: true });
    if (!ok) return;
    if (kind === 'platform') state.platforms = state.platforms.filter(x => x.id !== e.id);
    else state.categories = state.categories.filter(x => x.id !== e.id);
    state.items.forEach(i => { if (i[field] === e.id) i[field] = null; });
    save(); render();
  },
  'export-backup': () => {
    const blob = new Blob([JSON.stringify(Object.assign({ app: 'ventes-asso', exportedAt: new Date().toISOString() }, state), null, 2)], { type: 'application/json' });
    shareOrDownload(blob, `ventes-asso-sauvegarde-${todayISO()}.json`, 'Sauvegarde Ventes Asso');
  },
  'import-backup': () => document.getElementById('import-file').click(),
  'reset-all': async () => {
    const ok = await confirmSheet({ title: 'Tout effacer ?', text: 'Tous les articles, sessions, catégories et plateformes seront supprimés de cet appareil. Pensez à exporter une sauvegarde avant.', ok: 'Tout effacer', danger: true });
    if (!ok) return;
    state = defaultState(); save(); render(); toast('Données effacées');
  },
};

const KEEP_SHEET = ['close-sheet', 'pdf-share', 'pdf-download', 'export-csv'];

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el) {
    const fn = actions[el.dataset.action];
    if (fn) {
      if (el.tagName !== 'A') e.preventDefault();
      if (el.closest('.sheet') && !KEEP_SHEET.includes(el.dataset.action)) closeSheet(true);
      fn(el);
      return;
    }
  }
  const link = e.target.closest('.sheet a[href^="#"]');
  if (link) closeSheet(true);
  if (!e.target.closest('.chart')) hideTooltip();
});

document.addEventListener('input', e => {
  if (e.target.id === 'search') { ui.search = e.target.value; const l = document.getElementById('item-list'); if (l) l.innerHTML = itemListHtml(); }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'session-filter') { ui.session = t.value; render(); return; }
  if (t.dataset.setting) {
    const k = t.dataset.setting;
    let v = t.value.trim();
    if (k === 'defaultPercent') { v = Math.min(100, Math.max(0, parseNum(v))); t.value = numInput(v); }
    state.settings[k] = v; save();
    if (k === 'currency') render();
    toast('Réglage enregistré');
  } else if (t.dataset.entity) {
    const ent = getEntity(t.dataset.entity, t.dataset.id);
    const name = t.value.trim();
    if (ent && name) { ent.name = name; save(); } else if (ent) t.value = ent.name;
  } else if (t.id === 'import-file' && t.files[0]) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.items) || !Array.isArray(data.sessions)) throw new Error('format');
        const ok = await confirmSheet({ title: 'Restaurer la sauvegarde ?', text: `${plural(data.items.length, 'article')} et ${plural(data.sessions.length, 'session')} remplaceront les données actuelles.`, ok: 'Restaurer' });
        if (ok) { state = normalize(data); save(); render(); toast('Sauvegarde restaurée'); }
      } catch (err) { toast('Fichier de sauvegarde invalide'); }
      t.value = '';
    };
    reader.readAsText(t.files[0]);
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---------- Démarrage ---------- */
window.addEventListener('hashchange', () => { closeSheet(true); render(); window.scrollTo(0, 0); });
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (route().name === 'stats') drawStatsChart(); }, 150); });

try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { /* */ }
try {
  if (!IN_ARTIFACT && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
  }
} catch (e) { /* service worker indisponible */ }

render();