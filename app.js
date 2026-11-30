'use strict';
/*
  dinheirinhos — controle financeiro pessoal.
  Os dados ficam no navegador e, se você conectar, num repositório PRIVADO seu no GitHub.
  A chave de acesso (token) nunca fica no código: você cola no app e ela fica só no aparelho.
*/
(function () {
  const STORAGE_KEY = 'meu-dinheiro-v1';
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const COLORS = ['#F7A1C4', '#64748B', '#FF5C8A', '#E8254A', '#FB7185', '#FF9F68', '#F7C548', '#7BC8A4', '#34D399', '#5FB3E8', '#A78BFA', '#C084FC', '#94A3B8', '#B08968'];
  const EMOJIS = ['🏠', '🛒', '🍕', '☕', '🚗', '💊', '📚', '📺', '👗', '💄', '💅', '🎉', '📦', '✈️', '🐱', '🐶', '🎁', '🏋️', '💡', '📱', '🍷', '🚕', '💖', '✨'];

  const DEFAULT_CATS = [
    { id: 'casa', name: 'Casa e contas', emoji: '🏠', color: '#A78BFA', superfluo: false },
    { id: 'mercado', name: 'Mercado', emoji: '🛒', color: '#7BC8A4', superfluo: false },
    { id: 'alimentacao', name: 'Comer fora', emoji: '🍕', color: '#FF9F68', superfluo: false },
    { id: 'uber', name: 'Uber', emoji: '🚕', color: '#64748B', superfluo: false },
    { id: 'transporte', name: 'Transporte', emoji: '🚗', color: '#5FB3E8', superfluo: false },
    { id: 'gatinhos', name: 'Gatinhos', emoji: '🐱', color: '#F7A1C4', superfluo: false },
    { id: 'saude', name: 'Saúde', emoji: '💊', color: '#34D399', superfluo: false },
    { id: 'educacao', name: 'Cursos', emoji: '📚', color: '#F7C548', superfluo: false },
    { id: 'assinaturas', name: 'Assinaturas', emoji: '📺', color: '#C084FC', superfluo: false },
    { id: 'roupas', name: 'Roupas e beleza', emoji: '👗', color: '#FF5C8A', superfluo: true },
    { id: 'lazer', name: 'Lazer', emoji: '🎉', color: '#FB7185', superfluo: true },
    { id: 'online', name: 'Compras online', emoji: '📦', color: '#E8254A', superfluo: true },
    { id: 'outros', name: 'Outros', emoji: '✨', color: '#94A3B8', superfluo: false }
  ];
  const INCOME_CATS = [
    { id: 'salario', name: 'Salário', emoji: '💼', color: '#1FA27A' },
    { id: 'extras', name: 'Extras', emoji: '🎁', color: '#1FA27A' }
  ];
  const KEYWORDS = {
    ifood: 'alimentacao', ifd: 'alimentacao', rappi: 'alimentacao', restaurante: 'alimentacao', padaria: 'alimentacao',
    lanchonete: 'alimentacao', burger: 'alimentacao', pizza: 'alimentacao', mcdonalds: 'alimentacao', starbucks: 'alimentacao', cafe: 'alimentacao',
    supermercado: 'mercado', mercado: 'mercado', carrefour: 'mercado', assai: 'mercado', atacadao: 'mercado', hortifruti: 'mercado', zona: 'mercado', guanabara: 'mercado', mundial: 'mercado',
    '99app': 'transporte', posto: 'transporte', combustivel: 'transporte', shell: 'transporte', ipiranga: 'transporte', estacionamento: 'transporte', jae: 'transporte',
    farmacia: 'saude', drogaria: 'saude', raia: 'saude', pacheco: 'saude', drogasil: 'saude', venancio: 'saude',
    netflix: 'assinaturas', spotify: 'assinaturas', disney: 'assinaturas', 'amazon prime': 'assinaturas', youtube: 'assinaturas', icloud: 'assinaturas', 'apple com': 'assinaturas', max: 'assinaturas', globoplay: 'assinaturas', claude: 'assinaturas',
    shein: 'online', shopee: 'online', amazon: 'online', mercadolivre: 'online', 'mercado livre': 'online', aliexpress: 'online', magalu: 'online',
    renner: 'roupas', riachuelo: 'roupas', zara: 'roupas', 'c&a': 'roupas', cea: 'roupas', boticario: 'roupas', sephora: 'roupas', salao: 'roupas', natura: 'roupas',
    cinema: 'lazer', ingresso: 'lazer', sympla: 'lazer', eventim: 'lazer', steam: 'lazer'
  };

  // Regras que valem sempre, antes de qualquer outra sugestão.
  const FIXED_RULES = [
    { re: /(^|\s)petlove/, cat: 'gatinhos' },
    { re: /(^|\s)vet/, cat: 'gatinhos' },          // vet, veterinário, veterinária, Vet Cat...
    { re: /(^|\s)uber/, cat: 'uber' }
  ];
  const NEW_IN_V3 = ['uber', 'gatinhos'];

  // ---------- utilidades ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmt = n => brl.format(Math.round((n || 0) * 100) / 100);
  const round2 = n => Math.round(n * 100) / 100;
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const tint = (c, p = 18) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
  const moneyInput = n => (n || n === 0) && n !== '' ? String(round2(n)).replace('.', ',') : '';

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/parcela\s*\d+\s*\/\s*\d+/g, ' ').replace(/\b\d+\s*\/\s*\d+\b/g, ' ')
      .replace(/[^a-z0-9& ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function ruleKey(desc) {
    return norm(desc).split(' ').filter(w => w.length > 1 && !/^\d+$/.test(w)).slice(0, 2).join(' ');
  }
  function parseMoney(v) {
    if (typeof v === 'number') return v;
    let s = String(v || '').trim().replace(/R\$\s?/i, '').replace(/\s/g, '');
    if (!s) return NaN;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (/^[-−]/.test(s)) { neg = true; s = s.slice(1); }
    const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc > ld) s = s.replace(/\./g, '').replace(',', '.');
    else if (lc === -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else s = s.replace(/,/g, '');
    const n = parseFloat(s);
    return isNaN(n) ? NaN : (neg ? -n : n);
  }
  function parseDate(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    return '';
  }
  const shortDate = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '';
  function monthKey(y, m) { return y + '-' + String(m).padStart(2, '0'); }
  function shiftMonth(key, d) {
    let [y, m] = key.split('-').map(Number);
    m += d;
    while (m > 12) { m -= 12; y++; }
    while (m < 1) { m += 12; y--; }
    return monthKey(y, m);
  }
  function monthLabel(key) { const [y, m] = key.split('-').map(Number); return MESES[m - 1] + '/' + String(y).slice(2); }
  function defaultDateFor(key) {
    const t = new Date();
    if (monthKey(t.getFullYear(), t.getMonth() + 1) === key) return key + '-' + String(t.getDate()).padStart(2, '0');
    return key + '-01';
  }
  function sameDayIn(key, iso) {
    const [y, m] = key.split('-').map(Number);
    const day = Math.min(Number((iso || '').slice(8, 10)) || 1, new Date(y, m, 0).getDate());
    return key + '-' + String(day).padStart(2, '0');
  }

  // ---------- estado ----------
  function defaultState() {
    return { version: 3, categories: DEFAULT_CATS.map(c => ({ ...c })), transactions: [], limits: { card: null, byCategory: {} }, alertPct: 80, rules: {}, deletedIds: [], settingsAt: 0 };
  }
  function fixedCategory(desc) {
    const n = norm(desc);
    const r = FIXED_RULES.find(x => x.re.test(n));
    return r ? r.cat : null;
  }
  function migrate(s) {
    const d = defaultState();
    const cats = (Array.isArray(s.categories) && s.categories.length ? s.categories : d.categories).map(c => {
      const def = DEFAULT_CATS.find(x => x.id === c.id);
      return { ...c, emoji: c.emoji || (def ? def.emoji : '✨'), color: c.color || (def ? def.color : COLORS[0]) };
    });
    const txs = Array.isArray(s.transactions) ? s.transactions : [];
    if ((s.version || 1) < 3) {
      NEW_IN_V3.forEach(id => {
        if (!cats.some(c => c.id === id)) {
          const idx = cats.findIndex(c => c.id === 'outros');
          cats.splice(idx < 0 ? cats.length : idx, 0, { ...DEFAULT_CATS.find(c => c.id === id) });
        }
      });
      txs.forEach(t => { if (t.type === 'gasto') { const f = fixedCategory(t.desc); if (f) { t.category = f; t.updatedAt = Date.now(); } } });
    }
    if (!cats.some(c => c.id === 'outros')) cats.push({ ...DEFAULT_CATS.find(c => c.id === 'outros') });
    return {
      version: 3, categories: cats, transactions: txs,
      limits: { card: (s.limits && s.limits.card) || null, byCategory: { ...((s.limits && s.limits.byCategory) || {}) } },
      alertPct: s.alertPct || 80, rules: s.rules || {},
      deletedIds: Array.isArray(s.deletedIds) ? s.deletedIds : [], settingsAt: s.settingsAt || 0
    };
  }
  let storageOk = true;
  function load() {
    try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? migrate(JSON.parse(raw)) : defaultState(); }
    catch (e) { storageOk = false; return defaultState(); }
  }
  function saveLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); storageOk = true; } catch (e) { storageOk = false; }
    $('#storage-warning').hidden = storageOk;
  }
  function save() { saveLocal(); schedulePush(); }
  const touch = o => { o.updatedAt = Date.now(); return o; };
  const settingsChanged = () => { state.settingsAt = Date.now(); };
  function markDeleted(ids) { state.deletedIds = [...state.deletedIds, ...ids].slice(-3000); }

  let state = load();
  const SYNC_KEY = 'dinheirinhos-sync';
  let sync = (() => { try { const v = JSON.parse(localStorage.getItem(SYNC_KEY)); return v && v.token ? v : null; } catch (e) { return null; } })();
  let syncStatus = sync ? 'idle' : 'off';
  let syncError = '';
  const now = new Date();
  let month = monthKey(now.getFullYear(), now.getMonth() + 1);
  let view = 'inicio';
  let extratoFilter = 'tudo';
  let pendingImport = null;
  let sheetMode = null;   // 'tx' | 'cat'
  let draft = null;       // rascunho do lançamento
  let catDraft = null;    // rascunho da categoria
  let newCat = null;      // mini formulário de categoria dentro do lançamento
  let lastFocus = null;

  const catById = id => state.categories.find(c => c.id === id) || state.categories.find(c => c.id === 'outros');
  const incomeById = id => INCOME_CATS.find(c => c.id === id) || INCOME_CATS[0];
  const metaOf = t => t.type === 'entrada' ? incomeById(t.category) : catById(t.category);

  function suggestCategory(desc) {
    const fixed = fixedCategory(desc);
    if (fixed && state.categories.some(c => c.id === fixed)) return fixed;
    const n = norm(desc), padded = ' ' + n + ' ';
    for (const k of Object.keys(state.rules).sort((a, b) => b.length - a.length)) {
      if (k && (n.startsWith(k) || padded.includes(' ' + k + ' ')) && state.categories.some(c => c.id === state.rules[k])) return state.rules[k];
    }
    for (const k of Object.keys(KEYWORDS).sort((a, b) => b.length - a.length)) {
      if (new RegExp('(^|\\s)' + k.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&')).test(n)) return KEYWORDS[k];
    }
    return 'outros';
  }
  function learn(desc, catId) { if (fixedCategory(desc)) return; const k = ruleKey(desc); if (k) state.rules[k] = catId; }

  // ---------- cálculos ----------
  function monthData(key) {
    const tx = state.transactions.filter(t => t.month === key);
    const entradas = tx.filter(t => t.type === 'entrada');
    const gastos = tx.filter(t => t.type === 'gasto');
    const cartao = gastos.filter(t => t.origin === 'cartao');
    const fora = gastos.filter(t => t.origin !== 'cartao');
    const sum = a => round2(a.reduce((s, t) => s + t.amount, 0));
    const byCat = list => { const m = {}; list.forEach(t => { m[t.category] = round2((m[t.category] || 0) + t.amount); }); return m; };
    return { tx, entradas, gastos, cartao, fora, totalIn: sum(entradas), totalCard: sum(cartao), totalFora: sum(fora), totalOut: sum(gastos), catAll: byCat(gastos), catCard: byCat(cartao), catFora: byCat(fora) };
  }
  function alertsFor(key) {
    const d = monthData(key), pct = (state.alertPct || 80) / 100, out = [];
    const check = (id, label, emoji, spent, limit) => {
      if (!limit || limit <= 0) return;
      const r = spent / limit;
      if (r >= 1) out.push({ id, level: 'over', label, emoji, spent, limit, r });
      else if (r >= pct) out.push({ id, level: 'near', label, emoji, spent, limit, r });
    };
    check('card', 'Cartão no mês', '💳', d.totalCard, state.limits.card);
    Object.entries(state.limits.byCategory).forEach(([cid, lim]) => {
      if (state.categories.some(c => c.id === cid)) { const c = catById(cid); check('cat:' + cid, c.name, c.emoji, d.catAll[cid] || 0, lim); }
    });
    return out;
  }
  function alertText(a) {
    if (a.level === 'over') return `${a.label} passou do limite: ${fmt(a.spent)} de ${fmt(a.limit)}.`;
    return `${a.label} já está em ${Math.round(a.r * 100)}% do limite: ${fmt(a.spent)} de ${fmt(a.limit)}.`;
  }
  function withAlertWatch(key, fn) {
    const before = new Map(alertsFor(key).map(a => [a.id, a.level]));
    fn();
    const fresh = alertsFor(key).filter(a => before.get(a.id) !== a.level);
    if (!fresh.length) return false;
    const w = fresh.find(a => a.level === 'over') || fresh[0];
    toast(`${w.emoji} ${alertText(w)}`, w.level, 6000);
    return true;
  }

  let toastTimer = null;
  function toast(msg, level = '', ms = 3000) {
    const el = $('#toast');
    el.textContent = msg; el.className = 'toast' + (level ? ' ' + level : ''); el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  // ---------- pedaços ----------
  const bubble = c => `<span class="bubble" style="background:${tint(c.color)}" aria-hidden="true">${esc(c.emoji)}</span>`;
  const catOptions = (sel, list = state.categories) => list.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.emoji)} ${esc(c.name)}</option>`).join('');
  function monthOptions(sel) {
    let o = '';
    for (let i = -6; i <= 3; i++) { const k = shiftMonth(month, i); o += `<option value="${k}"${k === sel ? ' selected' : ''}>${monthLabel(k)}</option>`; }
    return o;
  }
  function recurringOffer() {
    const prev = shiftMonth(month, -1);
    if (state.transactions.some(t => t.month === month && t.recurring)) return '';
    const rec = state.transactions.filter(t => t.month === prev && t.recurring);
    if (!rec.length) return '';
    const names = rec.slice(0, 2).map(t => t.desc).join(' e ') + (rec.length > 2 ? ` e mais ${rec.length - 2}` : '');
    return `<div class="offer"><p>🔁 Trazer os fixos de ${monthLabel(prev)}? ${esc(names)}.</p>
      <button class="btn primary" style="min-height:42px" data-action="bring-recurring">Trazer para ${monthLabel(month)}</button></div>`;
  }
  const alertsHtml = key => alertsFor(key).map(a => `<div class="alert ${a.level}"><span>${a.level === 'over' ? '🚨' : '👀'}</span><span>${esc(alertText(a))}</span></div>`).join('');

  // ---------- telas ----------
  function renderInicio() {
    const el = $('#view-inicio');
    const d = monthData(month);
    if (!d.tx.length) {
      el.innerHTML = `${recurringOffer()}
        <div class="card empty">
          <svg class="cat-art" viewBox="0 0 200 200" role="img" aria-label="Gatinho segurando uma nota de dinheiro">
            <path class="s" d="M132 170 C158 174 172 152 160 132"/>
            <path class="s f" d="M72 116 C60 134 58 160 66 176 L134 176 C142 160 140 134 128 116"/>
            <path class="s f" d="M60 86 C58 64 64 48 68 34 L84 52 C94 48 106 48 116 52 L132 34 C136 48 142 64 140 86 C138 108 122 120 100 120 C78 120 62 108 60 86 Z"/>
            <path class="s" d="M80 82 q6 -7 12 0 M108 82 q6 -7 12 0"/>
            <path class="s" d="M96 92 l4 4 l4 -4 Z M100 96 q-3 6 -9 3 M100 96 q3 6 9 3"/>
            <path class="s" d="M66 92 l-16 -3 M66 99 l-16 3 M134 92 l16 -3 M134 99 l16 3" style="stroke-width:2"/>
            <ellipse class="blush" cx="76" cy="98" rx="6" ry="3.5"/><ellipse class="blush" cx="124" cy="98" rx="6" ry="3.5"/>
            <g transform="rotate(-7 100 148)">
              <rect class="s note-fill" x="62" y="128" width="76" height="40" rx="6"/>
              <rect class="s" x="68" y="134" width="64" height="28" rx="3" style="stroke-width:1.6"/>
              <text x="100" y="155" font-size="17" text-anchor="middle">R$</text>
            </g>
            <path class="s f" d="M70 130 c0 -9 13 -9 13 0 c0 4 -3 6 -6.5 6 s-6.5 -2 -6.5 -6 Z M116 126 c0 -9 13 -9 13 0 c0 4 -3 6 -6.5 6 s-6.5 -2 -6.5 -6 Z"/>
            <path class="s" d="M36 60 v10 M31 65 h10 M166 56 v8 M162 60 h8 M172 150 v6 M169 153 h6" style="stroke-width:2.4"/>
          </svg>
          <h2>${monthLabel(month)} ainda está vazio</h2>
          <p>Comece pelo que entrou no mês e pelos gastos fixos. Depois é só importar a fatura do cartão.</p>
          <button class="btn primary" data-action="new-tx">Adicionar lançamento</button>
          <div><button class="btn text" data-goto="mais">Importar fatura</button></div>
        </div>`;
      return;
    }
    const sobra = round2(d.totalIn - d.totalOut);
    const usedPct = d.totalIn ? Math.round(d.totalOut / d.totalIn * 100) : 0;
    let hero;
    if (!d.totalIn) {
      hero = `<div class="hero"><div class="hero-label">Gastos de ${monthLabel(month)}</div>
        <div class="hero-value num">${fmt(d.totalOut)}</div>
        <div class="hero-sub">Lance o que entrou para ver quanto sobra.</div></div>`;
    } else {
      hero = `<div class="hero">
        <div class="hero-label">${sobra >= 0 ? 'Sobrou neste mês' : 'Faltou neste mês'}</div>
        <div class="hero-value num">${fmt(Math.abs(sobra))}</div>
        <div class="hero-sub">${sobra >= 0 ? `de ${fmt(d.totalIn)} que entraram` : `os gastos passaram os ${fmt(d.totalIn)} que entraram`}</div>
        <div class="hero-bar" role="img" aria-label="Você usou ${usedPct}% do que entrou"><span style="width:${Math.min(100, usedPct)}%"></span></div>
        <div class="hero-foot"><span>Usou ${usedPct}%</span><span>Gastou ${fmt(d.totalOut)}</span></div>
      </div>`;
    }
    const pct = (state.alertPct || 80) / 100;
    let meta = '';
    if (state.limits.card) {
      const r = d.totalCard / state.limits.card, st = r >= 1 ? 'over' : r >= pct ? 'near' : '';
      const diff = round2(state.limits.card - d.totalCard);
      meta = `<div class="card">
        <div class="meta-top"><h3 style="margin:0">💳 Meta do cartão</h3><strong>${fmt(d.totalCard)} <span class="row-sub">de ${fmt(state.limits.card)}</span></strong></div>
        <div class="progress"><span class="${st}" style="width:${Math.min(100, r * 100).toFixed(1)}%;background:var(--pink)"></span></div>
        <p class="note">${diff >= 0 ? `Ainda cabem ${fmt(diff)} na meta.` : `Passou ${fmt(-diff)} da meta.`}${d.totalIn ? ` A fatura é ${Math.round(d.totalCard / d.totalIn * 100)}% do que entrou.` : ''}</p>
      </div>`;
    }
    const maxSpent = Math.max(1, ...Object.values(d.catAll));
    const cats = Object.entries(d.catAll).filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]).map(([cid, v]) => {
      const c = catById(cid), lim = state.limits.byCategory[cid];
      const r = lim ? v / lim : v / maxSpent;
      const st = lim ? (r >= 1 ? 'over' : r >= pct ? 'near' : '') : '';
      const sub = lim ? `${Math.round(v / lim * 100)}% do limite de ${fmt(lim)}` : (d.catCard[cid] && d.catFora[cid] ? `${fmt(d.catCard[cid])} no cartão` : (d.catCard[cid] ? 'no cartão' : 'fora do cartão'));
      return `<li><button class="row" data-action="filter-cat" data-id="${esc(cid)}">
        ${bubble(c)}
        <span class="row-main"><span class="row-title">${esc(c.name)}</span><span class="row-sub">${esc(sub)}</span>
          <span class="progress"><span class="${st}" style="width:${Math.min(100, Math.max(0, r * 100)).toFixed(1)}%;background:${esc(c.color)}"></span></span></span>
        <span class="row-amt">${fmt(v)}</span></button></li>`;
    }).join('');
    const superfluo = round2(d.gastos.filter(t => catById(t.category).superfluo).reduce((s, t) => s + t.amount, 0));

    el.innerHTML = `${recurringOffer()}${alertsHtml(month)}${hero}
      <div class="stats">
        <div class="stat"><div class="stat-emoji">💰</div><div class="stat-label">Entrou</div><div class="stat-value">${fmt(d.totalIn)}</div></div>
        <div class="stat"><div class="stat-emoji">💳</div><div class="stat-label">Cartão</div><div class="stat-value">${fmt(d.totalCard)}</div></div>
        <div class="stat"><div class="stat-emoji">💸</div><div class="stat-label">Fora do cartão</div><div class="stat-value">${fmt(d.totalFora)}</div></div>
      </div>
      ${meta}
      <div class="section-title"><h3>Para onde foi</h3></div>
      <div class="card" style="padding-top:8px;padding-bottom:8px">
        ${cats ? `<ul class="list">${cats}</ul>` : '<p class="note">Nenhum gasto lançado neste mês.</p>'}
      </div>
      ${superfluo > 0 ? `<div class="card"><div class="meta-top"><h3 style="margin:0">🛍️ Supérfluos</h3><strong>${fmt(superfluo)}</strong></div>
        <p class="note" style="margin-top:0">${d.totalIn ? `${Math.round(superfluo / d.totalIn * 100)}% do que entrou. ` : ''}Conta as categorias marcadas como supérfluo em Categorias.</p></div>` : ''}`;
  }

  function txRowHtml(t) {
    const c = metaOf(t), isIn = t.type === 'entrada';
    const where = isIn ? 'Entrada' : (t.origin === 'cartao' ? 'Cartão' : 'Fora do cartão');
    return `<li><button class="row" data-action="edit-tx" data-id="${esc(t.id)}">
      ${bubble(c)}
      <span class="row-main"><span class="row-title">${esc(t.desc)}</span>
        <span class="row-sub">${shortDate(t.date)}, ${esc(c.name)}, ${where}${t.recurring ? '<span class="tag">todo mês</span>' : ''}</span></span>
      <span class="row-amt ${isIn || t.amount < 0 ? 'in' : ''}">${isIn ? '+' : ''}${fmt(t.amount)}</span>
    </button></li>`;
  }
  function renderExtrato() {
    const el = $('#view-extrato');
    const d = monthData(month);
    let list = d.tx, total = null, totalLabel = '';
    const f = extratoFilter;
    if (f === 'entrada') { list = d.entradas; total = d.totalIn; totalLabel = 'Entradas'; }
    else if (f === 'fora') { list = d.fora; total = d.totalFora; totalLabel = 'Fora do cartão'; }
    else if (f === 'cartao') { list = d.cartao; total = d.totalCard; totalLabel = 'Fatura do cartão'; }
    else if (f.startsWith('cat:')) { const cid = f.slice(4); list = d.gastos.filter(t => t.category === cid); total = d.catAll[cid] || 0; totalLabel = catById(cid).name; }
    const sorted = [...list].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.desc || '').localeCompare(b.desc || ''));
    const chip = (k, label) => `<button class="chip" aria-pressed="${f === k}" data-filter="${k}">${label}</button>`;
    const catChip = f.startsWith('cat:') ? `<button class="chip" aria-pressed="true" data-filter="${esc(f)}">${esc(catById(f.slice(4)).emoji)} ${esc(catById(f.slice(4)).name)}</button>` : '';
    el.innerHTML = `${recurringOffer()}<h2>Extrato de ${monthLabel(month)}</h2>
      <div class="filters" role="group" aria-label="Filtrar">
        ${catChip}${chip('tudo', 'Tudo')}${chip('entrada', '💰 Entradas')}${chip('fora', '💸 Fora do cartão')}${chip('cartao', '💳 Cartão')}
      </div>
      ${total !== null ? `<p class="lead"><strong class="num" style="color:var(--ink)">${fmt(total)}</strong> em ${esc(totalLabel)}</p>` : ''}
      ${sorted.length ? `<div class="card" style="padding-top:6px;padding-bottom:6px"><ul class="list">${sorted.map(txRowHtml).join('')}</ul></div>`
        : `<div class="card empty"><div class="big">🧾</div><p>Nada por aqui ainda. Toque no + para adicionar.</p></div>`}
      ${f === 'cartao' && d.cartao.length ? '<button class="btn text danger block" data-action="del-card">Apagar a fatura deste mês</button>' : ''}
      <p class="note" style="text-align:center">Toque num lançamento para editar ou apagar.</p>`;
  }

  function importBlock() {
    return `<div class="section-title"><h3>📄 Importar fatura</h3></div>
      <div class="card">
        <label class="field" style="margin-top:0">Esta fatura entra em<select id="import-month">${monthOptions(month)}</select></label>
        <label class="drop" style="margin-top:14px">
          <span class="big">💳</span>
          Escolher o CSV da fatura
          <small>No Nubank, procure a opção de exportar a fatura em CSV</small>
          <input type="file" id="import-file" accept=".csv,text/csv">
        </label>
        <p class="note" style="text-align:center">${sync ? 'O arquivo também fica guardado no seu repositório privado, na pasta faturas.' : 'Conecte o GitHub logo abaixo para guardar os arquivos e ver tudo em outros aparelhos.'}</p>
      </div>`;
  }
  function importReview() {
    const p = pendingImport;
    const existing = state.transactions.filter(t => t.month === p.month && t.origin === 'cartao').length;
    const inc = p.rows.filter(r => r.include);
    const total = round2(inc.reduce((s, r) => s + r.amount, 0));
    return `<h2>Conferir fatura de ${monthLabel(p.month)}</h2>
      <p class="lead">Confira as categorias e corrija o que precisar. Pagamentos da fatura anterior já ficaram de fora.</p>
      ${existing ? `<div class="alert near"><span>👀</span><span>${monthLabel(p.month)} já tem ${existing} compra(s) de cartão.
        <label class="switch" style="margin-top:8px;color:var(--ink)"><input type="checkbox" id="replace-card" ${p.replace ? 'checked' : ''}><span class="track"></span>Substituir a fatura antiga</label></span></div>` : ''}
      <div class="card">
        <ul class="list">${p.rows.map((r, i) => `<li class="imp-row ${r.include ? '' : 'off'}">
          <input type="checkbox" data-imp="include" data-i="${i}" ${r.include ? 'checked' : ''} aria-label="Incluir ${esc(r.desc)}">
          <span><span class="imp-desc">${esc(r.desc)}</span><br><span class="imp-date">${shortDate(r.date)}</span></span>
          <span class="row-amt">${fmt(r.amount)}</span>
          <select data-imp="cat" data-i="${i}" aria-label="Categoria de ${esc(r.desc)}">${catOptions(r.category)}</select>
        </li>`).join('')}</ul>
      </div>
      <p class="total-line">${inc.length} compra(s), total de ${fmt(total)}</p>
      <div class="sticky-confirm"><button class="btn primary block" data-action="confirm-import">Importar para ${monthLabel(p.month)}</button></div>
      <button class="btn text block" data-action="cancel-import">Cancelar</button>`;
  }
  function syncStatusText() {
    if (!sync) return '';
    return ({ ok: 'Tudo salvo no GitHub', syncing: 'Salvando no GitHub...', pending: 'Alterações esperando para salvar', error: 'Não consegui salvar: ' + syncError, idle: 'Conectado' })[syncStatus] || 'Conectado';
  }
  function syncBlock() {
    if (sync) {
      return `<div class="section-title"><h3>☁️ Sincronização</h3></div>
        <div class="card">
          <p class="status-line"><span class="sync-dot ${syncStatus}" aria-hidden="true"></span><span id="sync-status">${esc(syncStatusText())}</span></p>
          <p class="note" style="margin-top:4px">Repositório privado <strong>${esc(sync.owner)}/${esc(sync.repo)}</strong>. Seus lançamentos ficam em dados.json e as faturas na pasta faturas.</p>
          <div class="btn-row">
            <button class="btn soft" data-action="sync-now">Sincronizar agora</button>
          </div>
          <button class="btn text danger block" style="margin-top:6px" data-action="disconnect">Desconectar e apagar deste aparelho</button>
          <p class="note" style="text-align:center;margin-top:0">Seus dados continuam no GitHub. Use isso num computador que não é só seu.</p>
        </div>`;
    }
    return `<div class="section-title"><h3>☁️ Ver em todos os aparelhos</h3></div>
      <div class="card">
        <p class="note" style="margin-top:0">Conecte um repositório <strong>privado</strong> do GitHub. Seus lançamentos e faturas ficam guardados lá, e você vê tudo no celular e em qualquer computador. Faça isso uma vez em cada aparelho.</p>
        <form id="sync-form" autocomplete="off">
          <label class="field">Seu usuário do GitHub<input type="text" name="owner" required autocapitalize="off" spellcheck="false" placeholder="Ex.: alessandra"></label>
          <label class="field">Repositório privado dos dados<input type="text" name="repo" required value="dinheirinhos-dados" autocapitalize="off" spellcheck="false"></label>
          <label class="field">Chave de acesso (token)<input type="password" name="token" required autocomplete="off" spellcheck="false" placeholder="github_pat_..."></label>
          <button class="btn primary block" type="submit" style="margin-top:16px">Conectar</button>
        </form>
        <details class="help">
          <summary>Como criar o repositório e a chave</summary>
          <ol>
            <li>No GitHub, crie um repositório novo chamado <strong>dinheirinhos-dados</strong> e marque <strong>Private</strong>.</li>
            <li>Vá em Settings (do seu perfil) &gt; Developer settings &gt; Personal access tokens &gt; Fine-grained tokens &gt; Generate new token.</li>
            <li>Em Repository access, escolha <strong>Only select repositories</strong> e selecione só o dinheirinhos-dados.</li>
            <li>Em Permissions, dê a <strong>Contents</strong> o acesso <strong>Read and write</strong>. Não precisa de mais nada.</li>
            <li>Gere a chave, copie e cole aqui. Ela fica guardada só neste aparelho, nunca no código do app.</li>
          </ol>
        </details>
      </div>`;
  }
  function renderMais() {
    const el = $('#view-mais');
    if (pendingImport) { el.innerHTML = importReview(); return; }
    el.innerHTML = `<h2>Mais</h2>${importBlock()}${syncBlock()}
      <div class="section-title"><h3>💾 Cópia de segurança</h3></div>
      <div class="card">
        <p class="note" style="margin-top:0">Um arquivo com todos os seus dados (${state.transactions.length} lançamento(s)), para guardar onde quiser.</p>
        <div class="btn-row">
          <button class="btn soft" data-action="export">Baixar cópia</button>
          <label class="btn soft">Abrir cópia<input type="file" id="backup-file" accept=".json,application/json" class="sr"></label>
        </div>
        ${sync ? '' : '<button class="btn text danger block" style="margin-top:8px" data-action="wipe">Apagar todos os dados deste aparelho</button>'}
      </div>`;
  }

  function renderCategorias() {
    const el = $('#view-categorias');
    el.innerHTML = `<h2>Categorias</h2>
      <div class="section-title"><h3>💳 Meta do cartão</h3></div>
      <div class="card">
        <label class="field" style="margin-top:0">Quanto quero gastar no cartão por mês
          <input type="text" inputmode="decimal" id="card-limit" value="${moneyInput(state.limits.card)}" placeholder="Ex.: 1.200,00">
        </label>
        <div class="field-label">Me avisar quando chegar em</div>
        <div class="seg-control" role="group" aria-label="Aviso">
          ${[70, 80, 90].map(v => `<button aria-pressed="${state.alertPct === v}" data-pct="${v}">${v}%</button>`).join('')}
        </div>
      </div>

      <div class="section-title"><h3>🏷️ Categorias</h3><button class="link-btn" data-action="new-cat">＋ Nova categoria</button></div>
      <div class="card" style="padding-top:6px;padding-bottom:6px">
        <ul class="list">${state.categories.map(c => {
          const lim = state.limits.byCategory[c.id];
          const sub = [lim ? `Limite de ${fmt(lim)}` : 'Sem limite', c.superfluo ? 'supérfluo' : ''].filter(Boolean).join(', ');
          return `<li><button class="row" data-action="edit-cat" data-id="${esc(c.id)}">${bubble(c)}
            <span class="row-main"><span class="row-title">${esc(c.name)}</span><span class="row-sub">${esc(sub)}</span></span>
            <span class="row-amt" style="color:var(--pink)" aria-hidden="true">›</span></button></li>`;
        }).join('')}</ul>
      </div>`;
  }

  function render() {
    $('#month-label').textContent = monthLabel(month);
    document.querySelectorAll('.tabbar button[data-view]').forEach(b => b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    ['inicio', 'extrato', 'categorias', 'mais'].forEach(v => { $('#view-' + v).hidden = v !== view; });
    ({ inicio: renderInicio, extrato: renderExtrato, categorias: renderCategorias, mais: renderMais })[view]();
    $('#storage-warning').hidden = storageOk;
    updateSyncDot();
  }
  function go(v) { view = v; if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); render(); window.scrollTo(0, 0); }

  // ---------- folha de baixo ----------
  function openSheet(mode) {
    sheetMode = mode; lastFocus = document.activeElement;
    $('#sheet-backdrop').hidden = false; $('#sheet').hidden = false;
    document.body.style.overflow = 'hidden';
    renderSheet();
    setTimeout(() => { const f = $('#sheet input[type="text"], #sheet input[inputmode]'); if (f && !draft?.id && !catDraft?.id) f.focus(); }, 60);
  }
  function closeSheet() {
    $('#sheet-backdrop').hidden = true; $('#sheet').hidden = true; $('#sheet').innerHTML = '';
    document.body.style.overflow = '';
    sheetMode = null; draft = null; catDraft = null; newCat = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function renderSheet() { $('#sheet').innerHTML = sheetMode === 'tx' ? txSheetHtml() : catSheetHtml(); }

  function openTx(tx) {
    if (tx) draft = { id: tx.id, kind: tx.type === 'entrada' ? 'entrada' : (tx.origin === 'cartao' ? 'cartao' : 'fora'), amount: moneyInput(tx.amount), desc: tx.desc, category: tx.category, date: tx.date, recurring: !!tx.recurring };
    else draft = { id: null, kind: 'fora', amount: '', desc: '', category: 'casa', date: defaultDateFor(month), recurring: false };
    newCat = null; openSheet('tx');
  }
  function readTxDraft() {
    if (!draft) return;
    const a = $('#f-amount'), d = $('#f-desc'), dt = $('#f-date'), r = $('#f-rec'), nn = $('#nc-name');
    if (a) draft.amount = a.value; if (d) draft.desc = d.value; if (dt) draft.date = dt.value; if (r) draft.recurring = r.checked;
    if (newCat && nn) newCat.name = nn.value;
  }
  function txSheetHtml() {
    const d = draft, isIn = d.kind === 'entrada';
    const cats = isIn ? INCOME_CATS : state.categories;
    const kinds = [['fora', '💸', 'Gasto'], ['cartao', '💳', 'No cartão'], ['entrada', '💰', 'Entrada']];
    return `<div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="sheet-title">${d.id ? 'Editar lançamento' : 'Novo lançamento'}</h2><button class="close" data-sheet="close" aria-label="Fechar">×</button></div>
      <div class="seg-control" role="radiogroup" aria-label="Tipo">${kinds.map(([k, e, l]) => `<button type="button" role="radio" aria-checked="${d.kind === k}" data-kind="${k}">${e} ${l}</button>`).join('')}</div>
      <label class="amount-field"><span class="cur">R$</span><span class="sr">Valor</span><input id="f-amount" inputmode="decimal" placeholder="0,00" value="${esc(d.amount)}" autocomplete="off"></label>
      <label class="field">Descrição<input id="f-desc" type="text" maxlength="80" value="${esc(d.desc)}" placeholder="${isIn ? 'Ex.: Salário de dezembro' : 'Ex.: Farmácia, Luz, Uber'}" autocomplete="off"></label>
      <div class="field-label">${isIn ? 'Tipo de entrada' : 'Categoria'}</div>
      <div class="chips">${cats.map(c => `<button type="button" class="chip" aria-pressed="${d.category === c.id}" data-cat="${esc(c.id)}"><span aria-hidden="true">${esc(c.emoji)}</span>${esc(c.name)}</button>`).join('')}
        ${isIn ? '' : `<button type="button" class="chip add" data-sheet="toggle-newcat" aria-expanded="${!!newCat}">＋ Nova</button>`}</div>
      ${newCat && !isIn ? `<div class="inline-new">
        <div class="emoji-grid">${EMOJIS.slice(0, 16).map(e => `<button type="button" aria-pressed="${newCat.emoji === e}" data-nc-emoji="${e}" aria-label="Emoji ${e}">${e}</button>`).join('')}</div>
        <div class="inline-row"><input id="nc-name" type="text" maxlength="30" placeholder="Nome da categoria" value="${esc(newCat.name)}" autocomplete="off"><button type="button" class="btn primary" data-sheet="create-inline-cat">Criar</button></div>
      </div>` : ''}
      <label class="field">Data<input id="f-date" type="date" value="${esc(d.date)}"></label>
      ${d.kind !== 'cartao' ? `<label class="switch"><input id="f-rec" type="checkbox" ${d.recurring ? 'checked' : ''}><span class="track"></span>Repete todo mês</label>` : ''}
      <button class="btn primary block" data-sheet="save-tx">${d.id ? 'Salvar' : 'Adicionar'}</button>
      ${d.id ? '<button class="btn text danger block" data-sheet="del-tx">Apagar lançamento</button>' : ''}`;
  }
  function saveTx() {
    readTxDraft();
    const d = draft;
    const amount = parseMoney(d.amount), desc = (d.desc || '').trim();
    if (isNaN(amount) || amount === 0 || (amount < 0 && d.kind !== 'cartao')) { toast('Digite um valor, por exemplo 150,00.'); $('#f-amount').focus(); return; }
    if (!desc) { toast('Escreva uma descrição.'); $('#f-desc').focus(); return; }
    const isIn = d.kind === 'entrada';
    const validCat = isIn ? INCOME_CATS.some(c => c.id === d.category) : state.categories.some(c => c.id === d.category);
    const category = validCat ? d.category : (isIn ? 'salario' : 'outros');
    const record = {
      month, date: d.date || defaultDateFor(month), desc, amount: round2(amount),
      type: isIn ? 'entrada' : 'gasto', origin: d.kind === 'cartao' ? 'cartao' : (isIn ? null : 'fora'),
      category, recurring: d.kind !== 'cartao' && !!d.recurring
    };
    const editing = !!d.id;
    const alerted = withAlertWatch(month, () => {
      if (editing) { const t = state.transactions.find(x => x.id === d.id); if (t) touch(Object.assign(t, record, { month: t.month })); }
      else state.transactions.push(touch({ id: uid(), ...record }));
      if (record.origin === 'cartao') learn(desc, category);
      save();
    });
    closeSheet(); render();
    if (!alerted) toast(editing ? 'Lançamento salvo 💖' : 'Lançamento adicionado 💖');
  }

  function openCat(c) {
    catDraft = c ? { id: c.id, name: c.name, emoji: c.emoji, color: c.color, superfluo: !!c.superfluo, limit: moneyInput(state.limits.byCategory[c.id]) }
      : { id: null, name: '', emoji: '🌷', color: COLORS[state.categories.length % COLORS.length], superfluo: false, limit: '' };
    openSheet('cat');
  }
  function readCatDraft() {
    if (!catDraft) return;
    const n = $('#c-name'), l = $('#c-limit'), s = $('#c-sup');
    if (n) catDraft.name = n.value; if (l) catDraft.limit = l.value; if (s) catDraft.superfluo = s.checked;
  }
  function catSheetHtml() {
    const c = catDraft;
    return `<div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="sheet-title">${c.id ? 'Editar categoria' : 'Nova categoria'}</h2><button class="close" data-sheet="close" aria-label="Fechar">×</button></div>
      <div style="display:flex;justify-content:center;margin:4px 0 6px"><span class="bubble" style="width:64px;height:64px;font-size:2rem;border-radius:20px;background:${tint(c.color, 22)}">${esc(c.emoji)}</span></div>
      <label class="field">Nome<input id="c-name" type="text" maxlength="30" value="${esc(c.name)}" placeholder="Ex.: Pet, Viagem, Presentes" autocomplete="off"></label>
      <div class="field-label">Emoji</div>
      <div class="emoji-grid">${EMOJIS.map(e => `<button type="button" aria-pressed="${c.emoji === e}" data-c-emoji="${e}" aria-label="Emoji ${e}">${e}</button>`).join('')}</div>
      <div class="field-label">Cor</div>
      <div class="swatches">${COLORS.map(col => `<button type="button" aria-pressed="${c.color === col}" data-c-color="${col}" style="background:${col}" aria-label="Cor ${col}"></button>`).join('')}</div>
      <label class="field">Limite por mês (opcional)<input id="c-limit" type="text" inputmode="decimal" value="${esc(c.limit)}" placeholder="Sem limite"></label>
      <label class="switch"><input id="c-sup" type="checkbox" ${c.superfluo ? 'checked' : ''}><span class="track"></span>Conta como supérfluo</label>
      <button class="btn primary block" data-sheet="save-cat">${c.id ? 'Salvar' : 'Criar categoria'}</button>
      ${c.id && c.id !== 'outros' ? '<button class="btn text danger block" data-sheet="del-cat">Apagar categoria</button>' : ''}`;
  }
  function createCategory(name, emoji, color, superfluo) {
    const id = (norm(name).replace(/\s+/g, '-') || 'cat') + '-' + uid().slice(0, 4);
    const idx = state.categories.findIndex(c => c.id === 'outros');
    state.categories.splice(idx < 0 ? state.categories.length : idx, 0, { id, name, emoji, color, superfluo: !!superfluo, updatedAt: Date.now() });
    return id;
  }
  const nameTaken = (name, exceptId) => state.categories.some(c => c.id !== exceptId && c.name.trim().toLowerCase() === name.trim().toLowerCase());
  function saveCat() {
    readCatDraft();
    const c = catDraft, name = (c.name || '').trim();
    if (!name) { toast('Dê um nome para a categoria.'); $('#c-name').focus(); return; }
    if (nameTaken(name, c.id)) { toast('Já existe uma categoria com esse nome.'); return; }
    const lim = parseMoney(c.limit);
    let id = c.id;
    if (id) touch(Object.assign(catById(id), { name, emoji: c.emoji, color: c.color, superfluo: c.superfluo }));
    else id = createCategory(name, c.emoji, c.color, c.superfluo);
    settingsChanged();
    if (lim > 0) state.limits.byCategory[id] = round2(lim); else delete state.limits.byCategory[id];
    const wasNew = !c.id;
    save(); closeSheet(); render();
    toast(wasNew ? `Categoria ${name} criada ${c.emoji}` : 'Categoria salva 💖');
  }
  function deleteCat(id) {
    const c = catById(id);
    const used = state.transactions.filter(t => t.category === id).length;
    if (!confirm(used ? `Apagar ${c.name}? ${used} lançamento(s) vão para Outros.` : `Apagar a categoria ${c.name}?`)) return false;
    state.transactions.forEach(t => { if (t.category === id) touch(t).category = 'outros'; });
    markDeleted([id]); settingsChanged();
    Object.keys(state.rules).forEach(k => { if (state.rules[k] === id) delete state.rules[k]; });
    delete state.limits.byCategory[id];
    state.categories = state.categories.filter(x => x.id !== id);
    if (extratoFilter === 'cat:' + id) extratoFilter = 'tudo';
    save(); return true;
  }

  // ---------- importação ----------
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const delim = first.split(';').length > first.split(',').length ? ';' : ',';
    const rows = []; let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(x => x.trim() !== '')) rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field); if (row.some(x => x.trim() !== '')) rows.push(row);
    return rows;
  }
  function mapColumns(header) {
    const h = header.map(norm);
    const find = (...names) => h.findIndex(x => names.some(n => x === n || x.startsWith(n)));
    return { date: find('date', 'data'), desc: find('title', 'descricao', 'description', 'estabelecimento', 'historico', 'lancamento'), amount: find('amount', 'valor', 'value') };
  }
  function handleImportFile(file, targetMonth) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCSV(String(reader.result));
        if (rows.length < 2) throw new Error('O arquivo está vazio ou não tem compras.');
        const cols = mapColumns(rows[0]);
        if (cols.desc < 0 || cols.amount < 0) throw new Error('Não achei as colunas de descrição e valor. O arquivo precisa ter um cabeçalho como date,title,amount ou Data;Descrição;Valor.');
        const out = [];
        rows.slice(1).forEach(r => {
          const desc = (r[cols.desc] || '').trim(), amount = parseMoney(r[cols.amount]);
          if (!desc || isNaN(amount) || amount === 0) return;
          if (/^pagamento (recebido|da fatura|efetuado)|^pagamento em/.test(norm(desc))) return;
          const cat = suggestCategory(desc);
          out.push({ date: cols.date >= 0 ? parseDate(r[cols.date]) : '', desc, amount: round2(amount), category: cat, suggested: cat, include: true });
        });
        if (!out.length) throw new Error('Não achei compras nesse arquivo.');
        pendingImport = { month: targetMonth, rows: out, replace: false, raw: String(reader.result) };
        renderMais(); window.scrollTo(0, 0);
      } catch (e) { toast(e.message || 'Não consegui ler esse arquivo.', 'over', 7000); }
    };
    reader.onerror = () => toast('Não consegui abrir o arquivo.', 'over');
    reader.readAsText(file, 'utf-8');
  }
  function confirmImport() {
    const p = pendingImport, chosen = p.rows.filter(r => r.include);
    if (!chosen.length) { toast('Marque pelo menos uma compra.'); return; }
    const alerted = withAlertWatch(p.month, () => {
      if (p.replace) {
        markDeleted(state.transactions.filter(t => t.month === p.month && t.origin === 'cartao').map(t => t.id));
        state.transactions = state.transactions.filter(t => !(t.month === p.month && t.origin === 'cartao'));
      }
      chosen.forEach(r => {
        if (r.category !== r.suggested || r.category !== 'outros') learn(r.desc, r.category);
        state.transactions.push(touch({ id: uid(), month: p.month, date: r.date || p.month + '-01', desc: r.desc, amount: r.amount, type: 'gasto', origin: 'cartao', category: r.category, recurring: false }));
      });
      save();
    });
    month = p.month; pendingImport = null;
    if (sync) saveFaturaFile(p.month, p.raw);
    go('inicio');
    if (!alerted) toast(`Fatura importada: ${chosen.length} compra(s) 💳`);
  }
  function bringRecurring() {
    const prev = shiftMonth(month, -1);
    const rec = state.transactions.filter(t => t.month === prev && t.recurring);
    const alerted = withAlertWatch(month, () => { rec.forEach(t => state.transactions.push(touch({ ...t, id: uid(), month, date: sameDayIn(month, t.date) }))); save(); });
    render();
    if (!alerted) toast(`${rec.length} fixo(s) trazidos para ${monthLabel(month)} 🔁`);
  }

  // ---------- backup ----------
  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = `dinheirinhos-copia-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Cópia baixada. Guarde num lugar só seu 🔒');
  }
  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.transactions)) throw new Error();
        if (!confirm(`Substituir os dados pelos da cópia (${data.transactions.length} lançamentos)?${sync ? ' Isso também atualiza o GitHub.' : ''}`)) return;
        const keepDeleted = state.transactions.map(t => t.id).filter(id => !data.transactions.some(x => x.id === id));
        state = migrate(data); markDeleted(keepDeleted); state.settingsAt = Date.now();
        state.transactions.forEach(t => touch(t)); state.categories.forEach(c => touch(c));
        save(); render(); toast('Cópia aberta 💖');
      } catch (e) { toast('Esse arquivo não é um backup do dinheirinhos.', 'over', 6000); }
    };
    reader.readAsText(file, 'utf-8');
  }


  // ---------- sincronização com repositório privado do GitHub ----------
  const b64e = str => btoa(unescape(encodeURIComponent(str)));
  const b64d = str => decodeURIComponent(escape(atob(String(str).replace(/\n/g, ''))));
  function saveSyncConfig() {
    try {
      if (sync) localStorage.setItem(SYNC_KEY, JSON.stringify({ owner: sync.owner, repo: sync.repo, token: sync.token, sha: sync.sha || null }));
      else localStorage.removeItem(SYNC_KEY);
    } catch (e) { /* sem armazenamento: a conexão vale só nesta sessão */ }
  }
  function ghHeaders(extra) {
    return { Accept: 'application/vnd.github+json', Authorization: `Bearer ${sync.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(extra || {}) };
  }
  function httpError(status) {
    const msg = { 401: 'a chave não é válida ou expirou', 403: 'a chave não tem permissão para esse repositório', 404: 'não achei o repositório (confira o usuário, o nome e se a chave inclui ele)' }[status] || `o GitHub respondeu com erro ${status}`;
    const e = new Error(msg); e.status = status; return e;
  }
  const contentsUrl = path => `https://api.github.com/repos/${encodeURIComponent(sync.owner)}/${encodeURIComponent(sync.repo)}/contents/${path}`;
  async function getFile(path) {
    const r = await fetch(contentsUrl(path) + '?t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw httpError(r.status);
    const j = await r.json();
    return { sha: j.sha, text: b64d(j.content) };
  }
  async function putFile(path, text, sha, message) {
    const r = await fetch(contentsUrl(path), {
      method: 'PUT', headers: ghHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ message, content: b64e(text), ...(sha ? { sha } : {}) })
    });
    if (!r.ok) throw httpError(r.status);
    return (await r.json()).content.sha;
  }

  function mergeStates(a, b) {
    const del = new Set([...(a.deletedIds || []), ...(b.deletedIds || [])]);
    const mergeList = (x, y) => {
      const m = new Map();
      [...x, ...y].forEach(it => { const cur = m.get(it.id); if (!cur || (it.updatedAt || 0) > (cur.updatedAt || 0)) m.set(it.id, it); });
      return [...m.values()].filter(it => !del.has(it.id));
    };
    const newer = (a.settingsAt || 0) >= (b.settingsAt || 0) ? a : b;
    let cats = mergeList(a.categories, b.categories);
    if (!cats.some(c => c.id === 'outros')) cats.push({ ...DEFAULT_CATS.find(c => c.id === 'outros') });
    cats = [...cats.filter(c => c.id !== 'outros'), cats.find(c => c.id === 'outros')];
    return {
      version: 3, categories: cats,
      transactions: mergeList(a.transactions, b.transactions),
      limits: JSON.parse(JSON.stringify(newer.limits)), alertPct: newer.alertPct,
      rules: { ...b.rules, ...a.rules },
      deletedIds: [...del].slice(-3000),
      settingsAt: Math.max(a.settingsAt || 0, b.settingsAt || 0)
    };
  }
  async function pull() {
    const f = await getFile('dados.json');
    if (!f) { sync.sha = null; return false; }
    state = mergeStates(state, migrate(JSON.parse(f.text)));
    sync.sha = f.sha; saveSyncConfig(); saveLocal();
    return true;
  }

  let pushTimer = null, pushing = false, dirty = false;
  function schedulePush() {
    if (!sync) return;
    dirty = true; setSyncStatus('pending');
    clearTimeout(pushTimer); pushTimer = setTimeout(pushNow, 1200);
  }
  async function pushNow() {
    if (!sync || pushing) return;
    if (!navigator.onLine) { setSyncStatus('pending'); return; }
    pushing = true; dirty = false; setSyncStatus('syncing');
    let merged = false;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          sync.sha = await putFile('dados.json', JSON.stringify(state, null, 1), sync.sha, `Atualiza dados (${new Date().toLocaleString('pt-BR')})`);
          saveSyncConfig(); break;
        } catch (e) {
          if ((e.status === 409 || e.status === 422) && attempt < 2) { await pull(); merged = true; continue; }
          throw e;
        }
      }
      setSyncStatus('ok');
      if (merged) render();
    } catch (e) {
      syncError = e.message; setSyncStatus('error');
    } finally {
      pushing = false;
      if (dirty) schedulePush();
    }
  }
  async function refreshFromRemote(showToast) {
    if (!sync || pushing || dirty) return;
    setSyncStatus('syncing');
    try { await pull(); setSyncStatus('ok'); render(); if (showToast) toast('Tudo atualizado ☁️'); }
    catch (e) { syncError = e.message; setSyncStatus('error'); }
  }
  async function saveFaturaFile(monthKey_, raw) {
    if (!sync || !raw) return;
    const path = `faturas/fatura-${monthKey_}.csv`;
    try {
      const existing = await getFile(path);
      await putFile(path, raw, existing ? existing.sha : null, `Fatura de ${monthLabel(monthKey_)}`);
    } catch (e) { toast('A fatura entrou no app, mas não consegui guardar o arquivo no GitHub: ' + e.message, 'over', 7000); }
  }
  async function connect(owner, repo, token) {
    sync = { owner: owner.trim(), repo: repo.trim(), token: token.trim(), sha: null };
    setSyncStatus('syncing');
    try {
      const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(sync.owner)}/${encodeURIComponent(sync.repo)}`, { headers: ghHeaders(), cache: 'no-store' });
      if (!r.ok) throw httpError(r.status);
      const info = await r.json();
      if (!info.private) throw new Error('esse repositório está público, então qualquer pessoa veria seus gastos. Deixe-o privado no GitHub (Settings > Change visibility) e tente de novo');
      const hadRemote = await pull();
      saveSyncConfig();
      await pushNow();
      if (syncStatus === 'error') throw new Error(syncError);
      toast(hadRemote ? 'Conectado! Seus dados do GitHub chegaram 💖' : 'Conectado! Agora seus dados ficam no GitHub 💖', '', 4000);
    } catch (e) {
      sync = null; saveSyncConfig(); syncStatus = 'off';
      toast('Não deu para conectar: ' + e.message + '.', 'over', 8000);
    }
    render();
  }
  function disconnect() {
    if (!confirm('Desconectar e apagar os dados deste aparelho? Eles continuam no seu repositório do GitHub.')) return;
    clearTimeout(pushTimer);
    sync = null; saveSyncConfig(); syncStatus = 'off';
    state = defaultState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* nada a fazer */ }
    render(); toast('Desconectado. Nada ficou salvo neste aparelho.');
  }
  function setSyncStatus(st) {
    syncStatus = st;
    updateSyncDot();
    const el = $('#sync-status');
    if (el) { el.textContent = syncStatusText(); const dot = el.previousElementSibling; if (dot) dot.className = 'sync-dot ' + st; }
  }
  function updateSyncDot() {
    const d = $('#sync-dot');
    if (!d) return;
    d.hidden = !sync;
    d.className = 'sync-dot ' + (sync ? syncStatus : '');
    d.title = syncStatusText();
    d.setAttribute('aria-label', syncStatusText() || 'Sincronização');
  }

  // ---------- eventos ----------
  $('#prev-month').addEventListener('click', () => { month = shiftMonth(month, -1); pendingImport = null; render(); });
  $('#next-month').addEventListener('click', () => { month = shiftMonth(month, 1); pendingImport = null; render(); });
  $('#fab').addEventListener('click', () => openTx(null));
  $('.tabbar').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (b) { if (b.dataset.view === 'extrato' && view !== 'extrato') extratoFilter = 'tudo'; go(b.dataset.view); } });
  $('#sheet-backdrop').addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetMode) closeSheet(); });

  // cliques dentro da folha
  $('#sheet').addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (sheetMode === 'tx') {
      if (t.dataset.kind) {
        readTxDraft();
        const wasIn = draft.kind === 'entrada';
        draft.kind = t.dataset.kind;
        if (draft.kind === 'entrada' && !wasIn) draft.category = 'salario';
        if (draft.kind !== 'entrada' && wasIn) draft.category = draft.kind === 'cartao' ? 'outros' : 'casa';
        renderSheet(); return;
      }
      if (t.dataset.cat) { readTxDraft(); draft.category = t.dataset.cat; renderSheet(); return; }
      if (t.dataset.ncEmoji) { readTxDraft(); newCat.emoji = t.dataset.ncEmoji; renderSheet(); $('#nc-name').focus(); return; }
    }
    if (sheetMode === 'cat') {
      if (t.dataset.cEmoji) { readCatDraft(); catDraft.emoji = t.dataset.cEmoji; renderSheet(); return; }
      if (t.dataset.cColor) { readCatDraft(); catDraft.color = t.dataset.cColor; renderSheet(); return; }
    }
    const a = t.dataset.sheet;
    if (a === 'close') closeSheet();
    else if (a === 'save-tx') saveTx();
    else if (a === 'del-tx') {
      const tx = state.transactions.find(x => x.id === draft.id);
      if (tx && confirm(`Apagar "${tx.desc}" (${fmt(tx.amount)})?`)) { state.transactions = state.transactions.filter(x => x.id !== tx.id); markDeleted([tx.id]); save(); closeSheet(); render(); toast('Lançamento apagado.'); }
    } else if (a === 'toggle-newcat') { readTxDraft(); newCat = newCat ? null : { name: '', emoji: '🌷' }; renderSheet(); if (newCat) $('#nc-name').focus(); }
    else if (a === 'create-inline-cat') {
      readTxDraft();
      const name = (newCat.name || '').trim();
      if (!name) { toast('Dê um nome para a categoria.'); $('#nc-name').focus(); return; }
      if (nameTaken(name)) { toast('Já existe uma categoria com esse nome.'); return; }
      draft.category = createCategory(name, newCat.emoji, COLORS[state.categories.length % COLORS.length], false);
      save(); newCat = null; renderSheet(); toast(`Categoria ${name} criada ✨`);
    } else if (a === 'save-cat') saveCat();
    else if (a === 'del-cat') { if (deleteCat(catDraft.id)) { closeSheet(); render(); toast('Categoria apagada.'); } }
  });
  $('#sheet').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
      e.preventDefault();
      if (e.target.id === 'nc-name') $('[data-sheet="create-inline-cat"]').click();
      else if (sheetMode === 'tx') saveTx(); else saveCat();
    }
  });

  // cliques nas telas
  document.querySelector('main').addEventListener('click', e => {
    const goto = e.target.closest('[data-goto]');
    if (goto) { go(goto.dataset.goto); return; }
    const f = e.target.closest('[data-filter]');
    if (f) { extratoFilter = f.dataset.filter; renderExtrato(); return; }
    const p = e.target.closest('[data-pct]');
    if (p) { state.alertPct = Number(p.dataset.pct); settingsChanged(); save(); renderCategorias(); return; }
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const a = b.dataset.action;
    if (a === 'new-tx') openTx(null);
    else if (a === 'edit-tx') { const t = state.transactions.find(x => x.id === b.dataset.id); if (t) openTx(t); }
    else if (a === 'filter-cat') { extratoFilter = 'cat:' + b.dataset.id; go('extrato'); }
    else if (a === 'bring-recurring') bringRecurring();
    else if (a === 'del-card') {
      if (confirm(`Apagar todas as compras de cartão de ${monthLabel(month)}?`)) {
        markDeleted(state.transactions.filter(t => t.month === month && t.origin === 'cartao').map(t => t.id));
        state.transactions = state.transactions.filter(t => !(t.month === month && t.origin === 'cartao')); save(); render();
      }
    } else if (a === 'confirm-import') confirmImport();
    else if (a === 'cancel-import') { pendingImport = null; renderMais(); }
    else if (a === 'new-cat') openCat(null);
    else if (a === 'edit-cat') openCat(catById(b.dataset.id));
    else if (a === 'export') exportBackup();
    else if (a === 'sync-now') { if (dirty) pushNow(); else refreshFromRemote(true); }
    else if (a === 'disconnect') disconnect();
    else if (a === 'wipe') {
      if (confirm('Apagar todos os dados deste aparelho? Isso não pode ser desfeito.') && confirm('Tem certeza? Só continue se já baixou um backup.')) { state = defaultState(); save(); render(); toast('Dados apagados deste aparelho.'); }
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'import-file' && t.files[0]) handleImportFile(t.files[0], $('#import-month').value);
    else if (t.matches('[data-imp="include"]')) { pendingImport.rows[+t.dataset.i].include = t.checked; renderMais(); }
    else if (t.matches('[data-imp="cat"]')) {
      const i = +t.dataset.i, k = ruleKey(pendingImport.rows[i].desc);
      pendingImport.rows.forEach((r, j) => { if (j === i || (ruleKey(r.desc) === k && r.category === r.suggested)) r.category = t.value; });
      renderMais();
    } else if (t.id === 'replace-card') pendingImport.replace = t.checked;
    else if (t.id === 'card-limit') {
      const v = parseMoney(t.value);
      state.limits.card = v > 0 ? round2(v) : null; settingsChanged(); save(); t.value = moneyInput(state.limits.card);
      toast(state.limits.card ? `Meta do cartão: ${fmt(state.limits.card)} 💳` : 'Meta do cartão removida.');
    } else if (t.id === 'backup-file' && t.files[0]) importBackup(t.files[0]);
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'sync-form') return;
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Conectando...';
    connect(f.owner.value, f.repo.value, f.token.value);
  });
  $('#sync-dot').addEventListener('click', () => go('mais'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshFromRemote(false); });
  window.addEventListener('online', () => { if (sync && syncStatus !== 'ok') pushNow(); });

  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== view && $('#view-' + v)) { view = v; render(); } });
  const initial = location.hash.slice(1);
  if (initial && document.getElementById('view-' + initial)) view = initial;
  render();
  if (sync) refreshFromRemote(false);
})();
