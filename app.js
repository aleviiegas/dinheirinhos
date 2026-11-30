'use strict';
/*
  Meu dinheiro — controle financeiro pessoal.
  Os dados ficam SÓ no navegador (localStorage). Nada é enviado para o GitHub
  nem para qualquer servidor. Use a aba Backup para levar os dados a outro aparelho.
*/
(function () {
  const STORAGE_KEY = 'meu-dinheiro-v1';
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const PALETTE = ['#E07A2E', '#5B8C3A', '#3A7CA5', '#6B5CA5', '#2A9D8F', '#8A6D3B', '#B5527E', '#D1495B', '#EDAE49', '#9C6644', '#4F6D7A', '#A23E48'];

  const DEFAULT_CATS = [
    { id: 'casa', name: 'Casa e contas', color: '#6B5CA5', superfluo: false },
    { id: 'mercado', name: 'Mercado', color: '#5B8C3A', superfluo: false },
    { id: 'alimentacao', name: 'Alimentação fora', color: '#E07A2E', superfluo: false },
    { id: 'transporte', name: 'Transporte', color: '#3A7CA5', superfluo: false },
    { id: 'saude', name: 'Saúde', color: '#2A9D8F', superfluo: false },
    { id: 'educacao', name: 'Educação e cursos', color: '#8A6D3B', superfluo: false },
    { id: 'assinaturas', name: 'Assinaturas', color: '#4F6D7A', superfluo: false },
    { id: 'roupas', name: 'Roupas e beleza', color: '#D1495B', superfluo: true },
    { id: 'lazer', name: 'Lazer', color: '#EDAE49', superfluo: true },
    { id: 'online', name: 'Compras online', color: '#9C6644', superfluo: true },
    { id: 'outros', name: 'Outros', color: '#7D8597', superfluo: false }
  ];
  const INCOME_CATS = [
    { id: 'salario', name: 'Salário' },
    { id: 'extras', name: 'Extras (13º, reembolso, freela)' }
  ];
  // Palavras que ajudam a sugerir a categoria de uma compra da fatura.
  const KEYWORDS = {
    ifood: 'alimentacao', ifd: 'alimentacao', rappi: 'alimentacao', restaurante: 'alimentacao', padaria: 'alimentacao',
    lanchonete: 'alimentacao', burger: 'alimentacao', pizza: 'alimentacao', mcdonalds: 'alimentacao', starbucks: 'alimentacao', cafe: 'alimentacao',
    supermercado: 'mercado', mercado: 'mercado', carrefour: 'mercado', assai: 'mercado', atacadao: 'mercado', hortifruti: 'mercado', zona: 'mercado', guanabara: 'mercado', mundial: 'mercado',
    uber: 'transporte', '99app': 'transporte', posto: 'transporte', combustivel: 'transporte', shell: 'transporte', ipiranga: 'transporte', estacionamento: 'transporte', jae: 'transporte',
    farmacia: 'saude', drogaria: 'saude', raia: 'saude', pacheco: 'saude', drogasil: 'saude', venancio: 'saude',
    netflix: 'assinaturas', spotify: 'assinaturas', disney: 'assinaturas', 'amazon prime': 'assinaturas', youtube: 'assinaturas', icloud: 'assinaturas', 'apple com': 'assinaturas', max: 'assinaturas', globoplay: 'assinaturas', claude: 'assinaturas',
    shein: 'online', shopee: 'online', amazon: 'online', mercadolivre: 'online', 'mercado livre': 'online', aliexpress: 'online', magalu: 'online',
    renner: 'roupas', riachuelo: 'roupas', zara: 'roupas', 'c&a': 'roupas', cea: 'roupas', boticario: 'roupas', sephora: 'roupas', salao: 'roupas', natura: 'roupas',
    cinema: 'lazer', ingresso: 'lazer', sympla: 'lazer', eventim: 'lazer', steam: 'lazer'
  };

  // ---------- utilidades ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmt = n => brl.format(Math.round((n || 0) * 100) / 100);
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const round2 = n => Math.round(n * 100) / 100;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/parcela\s*\d+\s*\/\s*\d+/g, ' ').replace(/\b\d+\s*\/\s*\d+\b/g, ' ')
      .replace(/[^a-z0-9& ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function ruleKey(desc) {
    const words = norm(desc).split(' ').filter(w => w.length > 1 && !/^\d+$/.test(w));
    return words.slice(0, 2).join(' ');
  }
  function parseMoney(v) {
    if (typeof v === 'number') return v;
    let s = String(v || '').trim().replace(/R\$\s?/i, '').replace(/\s/g, '');
    if (!s) return NaN;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (/^[-−]/.test(s)) { neg = true; s = s.slice(1); }
    const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
    else if (lastComma === -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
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
    const today = new Date();
    const tk = monthKey(today.getFullYear(), today.getMonth() + 1);
    if (tk === key) return key + '-' + String(today.getDate()).padStart(2, '0');
    return key + '-01';
  }
  function sameDayIn(key, iso) {
    const [y, m] = key.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    const day = Math.min(Number((iso || '').slice(8, 10)) || 1, last);
    return key + '-' + String(day).padStart(2, '0');
  }

  // ---------- estado ----------
  function defaultState() {
    return { version: 1, categories: DEFAULT_CATS.map(c => ({ ...c })), transactions: [], limits: { card: null, byCategory: {} }, alertPct: 80, rules: {} };
  }
  function migrate(s) {
    const d = defaultState();
    const cats = Array.isArray(s.categories) && s.categories.length ? s.categories : d.categories;
    if (!cats.some(c => c.id === 'outros')) cats.push({ id: 'outros', name: 'Outros', color: '#7D8597', superfluo: false });
    return {
      version: 1,
      categories: cats,
      transactions: Array.isArray(s.transactions) ? s.transactions : [],
      limits: { card: (s.limits && s.limits.card) || null, byCategory: { ...((s.limits && s.limits.byCategory) || {}) } },
      alertPct: s.alertPct || 80,
      rules: s.rules || {}
    };
  }
  let storageOk = true;
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? migrate(JSON.parse(raw)) : defaultState();
    } catch (e) { storageOk = false; return defaultState(); }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); storageOk = true; }
    catch (e) { storageOk = false; }
    $('#storage-warning').hidden = storageOk;
  }

  let state = load();
  const today = new Date();
  let month = monthKey(today.getFullYear(), today.getMonth() + 1);
  let view = 'resumo';
  let pendingImport = null;

  const catById = id => state.categories.find(c => c.id === id) || state.categories.find(c => c.id === 'outros');
  const incomeName = id => (INCOME_CATS.find(c => c.id === id) || { name: 'Entrada' }).name;

  function suggestCategory(desc) {
    const n = norm(desc);
    const padded = ' ' + n + ' ';
    const ruleKeys = Object.keys(state.rules).sort((a, b) => b.length - a.length);
    for (const k of ruleKeys) {
      if (k && (n.startsWith(k) || padded.includes(' ' + k + ' '))) {
        if (state.categories.some(c => c.id === state.rules[k])) return state.rules[k];
      }
    }
    const kws = Object.keys(KEYWORDS).sort((a, b) => b.length - a.length);
    for (const k of kws) {
      const re = new RegExp('(^|\\s)' + k.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&'));
      if (re.test(n)) return KEYWORDS[k];
    }
    return 'outros';
  }
  function learn(desc, catId) {
    const k = ruleKey(desc);
    if (k) state.rules[k] = catId;
  }

  // ---------- cálculos ----------
  function monthData(key) {
    const tx = state.transactions.filter(t => t.month === key);
    const entradas = tx.filter(t => t.type === 'entrada');
    const gastos = tx.filter(t => t.type === 'gasto');
    const cartao = gastos.filter(t => t.origin === 'cartao');
    const fora = gastos.filter(t => t.origin !== 'cartao');
    const sum = a => round2(a.reduce((s, t) => s + t.amount, 0));
    const byCat = list => { const m = {}; list.forEach(t => { m[t.category] = round2((m[t.category] || 0) + t.amount); }); return m; };
    return {
      tx, entradas, gastos, cartao, fora,
      totalIn: sum(entradas), totalCard: sum(cartao), totalFora: sum(fora), totalOut: sum(gastos),
      catAll: byCat(gastos), catCard: byCat(cartao), catFora: byCat(fora)
    };
  }
  function alertsFor(key) {
    const d = monthData(key);
    const pct = (state.alertPct || 80) / 100;
    const out = [];
    const check = (id, label, spent, limit) => {
      if (!limit || limit <= 0) return;
      const r = spent / limit;
      if (r >= 1) out.push({ id, level: 'over', label, spent, limit, r });
      else if (r >= pct) out.push({ id, level: 'near', label, spent, limit, r });
    };
    check('card', 'Cartão no mês', d.totalCard, state.limits.card);
    Object.entries(state.limits.byCategory).forEach(([cid, lim]) => {
      if (state.categories.some(c => c.id === cid)) check('cat:' + cid, catById(cid).name, d.catAll[cid] || 0, lim);
    });
    return out;
  }
  function alertText(a) {
    if (a.level === 'over') return `${a.label}: passou do limite. ${fmt(a.spent)} de ${fmt(a.limit)}.`;
    return `${a.label}: já usou ${Math.round(a.r * 100)}% do limite (${fmt(a.spent)} de ${fmt(a.limit)}).`;
  }
  function withAlertWatch(key, fn) {
    const before = new Map(alertsFor(key).map(a => [a.id, a.level]));
    fn();
    const fresh = alertsFor(key).filter(a => before.get(a.id) !== a.level);
    if (fresh.length) {
      const worst = fresh.find(a => a.level === 'over') || fresh[0];
      toast(alertText(worst) + (fresh.length > 1 ? ` E mais ${fresh.length - 1} alerta(s) no Resumo.` : ''), worst.level, 6000);
      return true;
    }
    return false;
  }

  let toastTimer = null;
  function toast(msg, level = '', ms = 3200) {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast' + (level ? ' ' + level : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  // ---------- pedaços de HTML ----------
  function catOptions(selected, list = state.categories) {
    return list.map(c => `<option value="${esc(c.id)}"${c.id === selected ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  }
  function monthOptions(selected) {
    const opts = [];
    for (let i = -6; i <= 3; i++) {
      const k = shiftMonth(month, i);
      opts.push(`<option value="${k}"${k === selected ? ' selected' : ''}>${monthLabel(k)}</option>`);
    }
    return opts.join('');
  }
  function recurringOffer() {
    const prev = shiftMonth(month, -1);
    if (state.transactions.some(t => t.month === month && t.recurring)) return '';
    const prevRec = state.transactions.filter(t => t.month === prev && t.recurring);
    if (!prevRec.length) return '';
    const names = prevRec.slice(0, 2).map(t => t.desc).join(' e ') + (prevRec.length > 2 ? ` e mais ${prevRec.length - 2}` : '');
    return `<div class="offer"><p>Lançamentos que se repetem todo mês em ${monthLabel(prev)}: ${esc(names)}.</p>
      <button class="btn" data-action="bring-recurring">Trazer para ${monthLabel(month)}</button></div>`;
  }
  function alertsHtml(key) {
    const list = alertsFor(key);
    if (!list.length) return '';
    return `<div class="alerts">${list.map(a => `<div class="alert ${a.level}">${esc(alertText(a))}</div>`).join('')}</div>`;
  }

  // ---------- telas ----------
  function renderResumo() {
    const el = $('#view-resumo');
    const d = monthData(month);
    if (!d.tx.length) {
      el.innerHTML = `${recurringOffer()}
        <div class="block empty">
          <h2>Nada lançado em ${monthLabel(month)}</h2>
          <p>Comece pelo que entrou no mês e pelos gastos fixos fora do cartão. Depois importe a fatura do cartão para ver tudo separado por categoria.</p>
          <div class="btn-row">
            <button class="btn" data-goto="lancamentos">Lançar entrada ou gasto</button>
            <button class="btn ghost" data-goto="importar">Importar fatura</button>
          </div>
        </div>`;
      return;
    }

    const sobra = round2(d.totalIn - d.totalOut);
    const segs = Object.entries(d.catAll).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
      .map(([cid, v]) => ({ label: catById(cid).name, color: catById(cid).color, value: v }));
    if (sobra > 0) segs.push({ label: 'Sobrou', color: 'var(--mint)', value: sobra, cls: 'sobra' });
    const base = Math.max(d.totalIn, d.totalOut) || 1;
    const mark = d.totalOut > d.totalIn && d.totalIn > 0 ? `<span class="income-mark" style="left:${(d.totalIn / base * 100).toFixed(2)}%" title="Até aqui é o que entrou"></span>` : '';

    let resultLine;
    if (!d.totalIn) resultLine = `<span class="result">${fmt(d.totalOut)}</span><span class="caption">gastos no mês. Lance o que entrou para ver quanto sobra.</span>`;
    else if (sobra >= 0) resultLine = `<span class="result good">Sobrou ${fmt(sobra)}</span><span class="caption">de ${fmt(d.totalIn)} que entraram</span>`;
    else resultLine = `<span class="result bad">Faltou ${fmt(-sobra)}</span><span class="caption">os gastos passaram o que entrou (${fmt(d.totalIn)})</span>`;

    // categorias
    const maxSpent = Math.max(1, ...Object.values(d.catAll));
    const pct = (state.alertPct || 80) / 100;
    const catRows = Object.entries(d.catAll).filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]).map(([cid, v]) => {
      const c = catById(cid);
      const lim = state.limits.byCategory[cid];
      const ratio = lim ? v / lim : v / maxSpent;
      const status = lim ? (ratio >= 1 ? 'over' : ratio >= pct ? 'near' : '') : '';
      const parts = [];
      if (d.catCard[cid]) parts.push(`${fmt(d.catCard[cid])} no cartão`);
      if (d.catFora[cid]) parts.push(`${fmt(d.catFora[cid])} fora do cartão`);
      if (lim) parts.push(`limite de ${fmt(lim)}`);
      return `<li class="cat-row">
        <span class="cat-name"><span class="dot" style="background:${esc(c.color)}"></span>${esc(c.name)}</span>
        <span class="bar"><span class="bar-fill ${status}" style="width:${Math.min(100, Math.max(0, ratio * 100)).toFixed(1)}%;background:${esc(c.color)}"></span></span>
        <span class="cat-amt">${fmt(v)}</span>
        <span class="cat-detail">${esc(parts.join(', '))}</span>
      </li>`;
    }).join('');

    // meta do cartão
    let metaHtml = '';
    if (state.limits.card) {
      const r = d.totalCard / state.limits.card;
      const st = r >= 1 ? 'over' : r >= pct ? 'near' : '';
      const diff = round2(state.limits.card - d.totalCard);
      metaHtml = `<div class="block">
        <div class="meta-row"><h3>Meta do cartão</h3><strong class="num">${fmt(d.totalCard)} de ${fmt(state.limits.card)}</strong></div>
        <div class="bar big"><span class="bar-fill ${st}" style="width:${Math.min(100, r * 100).toFixed(1)}%;background:var(--mint)"></span></div>
        <p class="small muted">${diff >= 0 ? `Ainda cabem ${fmt(diff)} na meta.` : `Passou ${fmt(-diff)} da meta.`}${d.totalIn ? ` A fatura é ${Math.round(d.totalCard / d.totalIn * 100)}% do que entrou.` : ''}</p>
      </div>`;
    }

    const superfluo = round2(d.gastos.filter(t => catById(t.category).superfluo).reduce((s, t) => s + t.amount, 0));
    const superfluoHtml = superfluo > 0
      ? `<p class="small muted">Supérfluos (${esc(state.categories.filter(c => c.superfluo).map(c => c.name).join(', '))}): ${fmt(superfluo)}${d.totalIn ? `, ${Math.round(superfluo / d.totalIn * 100)}% do que entrou` : ''}.</p>` : '';

    el.innerHTML = `${recurringOffer()}${alertsHtml(month)}
      <div class="block ribbon-wrap">
        <div class="ribbon-head">${resultLine}</div>
        <div class="ribbon" role="img" aria-label="Divisão do que entrou entre gastos por categoria e o que sobrou">
          ${segs.map(s => `<span class="seg ${s.cls || ''}" style="flex-grow:${s.value};background-color:${esc(s.color)}" title="${esc(s.label)}: ${fmt(s.value)}"></span>`).join('')}
          ${mark}
        </div>
        <ul class="legend">${segs.map(s => `<li><span class="dot" style="background:${esc(s.color)}"></span>${esc(s.label)} ${fmt(s.value)}</li>`).join('')}</ul>
      </div>
      <div class="figures">
        <div class="fig"><div class="fig-label">Entrou</div><div class="fig-value">${fmt(d.totalIn)}</div><div class="fig-note">${d.entradas.length} lançamento(s)</div></div>
        <div class="fig"><div class="fig-label">Fatura do cartão</div><div class="fig-value">${fmt(d.totalCard)}</div><div class="fig-note">${d.cartao.length} compra(s)</div></div>
        <div class="fig"><div class="fig-label">Fora do cartão</div><div class="fig-value">${fmt(d.totalFora)}</div><div class="fig-note">Pix, débito, boletos</div></div>
      </div>
      ${metaHtml}
      <div class="block">
        <h3>Gastos por categoria</h3>
        ${catRows ? `<ul class="cat-list">${catRows}</ul>` : '<p class="muted">Nenhum gasto lançado neste mês.</p>'}
        ${superfluoHtml}
      </div>`;
  }

  function txRow(t) {
    const isIn = t.type === 'entrada';
    const select = isIn
      ? `<select data-action="cat" data-id="${esc(t.id)}" aria-label="Tipo de entrada">${catOptions(t.category, INCOME_CATS)}</select>`
      : `<select data-action="cat" data-id="${esc(t.id)}" aria-label="Categoria">${catOptions(t.category)}</select>`;
    const credit = isIn || t.amount < 0;
    return `<li class="tx">
      <span class="tx-date">${shortDate(t.date)}</span>
      <span class="tx-desc">${esc(t.desc)}${t.recurring ? '<span class="badge">todo mês</span>' : ''}</span>
      ${select}
      <span class="tx-amt ${credit ? 'credit' : ''}">${isIn ? '+' : ''}${fmt(t.amount)}</span>
      <button class="del" data-action="del" data-id="${esc(t.id)}" aria-label="Apagar ${esc(t.desc)}">×</button>
    </li>`;
  }
  function txGroup(title, list, total, extra = '') {
    if (!list.length) return '';
    const sorted = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    return `<div class="block tx-group">
      <div class="tx-group-head"><h3>${title}</h3><span class="num"><strong>${fmt(total)}</strong> ${extra}</span></div>
      <ul class="tx-list">${sorted.map(txRow).join('')}</ul>
    </div>`;
  }
  function renderLancamentos() {
    const el = $('#view-lancamentos');
    const d = monthData(month);
    el.innerHTML = `${recurringOffer()}
      <h2>Lançamentos de ${monthLabel(month)}</h2>
      <p class="lead">Lance aqui o que entrou e os gastos fora do cartão. A fatura do cartão você pode importar inteira na aba Importar fatura, ou lançar compra por compra.</p>
      <form class="block" id="tx-form" autocomplete="off">
        <div class="form-grid">
          <label class="field">O que é
            <select name="kind">
              <option value="fora">Gasto fora do cartão</option>
              <option value="entrada">Entrada de dinheiro</option>
              <option value="cartao">Compra no cartão</option>
            </select>
          </label>
          <label class="field">Descrição<input type="text" name="desc" required maxlength="80" placeholder="Ex.: Luz, Salário, Farmácia"></label>
          <label class="field">Valor (R$)<input class="money" type="text" name="amount" inputmode="decimal" required placeholder="0,00"></label>
          <label class="field" id="cat-field">Categoria<select name="category">${catOptions('casa')}</select></label>
          <label class="field">Data<input type="date" name="date" value="${defaultDateFor(month)}"></label>
        </div>
        <div class="btn-row" style="align-items:center">
          <label class="check" id="recurring-field"><input type="checkbox" name="recurring"> Repete todo mês</label>
          <button class="btn" type="submit">Adicionar</button>
        </div>
      </form>
      ${txGroup('Entradas', d.entradas, d.totalIn)}
      ${txGroup('Fora do cartão', d.fora, d.totalFora)}
      ${txGroup('Cartão', d.cartao, d.totalCard, d.cartao.length ? '<button class="btn danger" data-action="del-card" style="min-height:32px;padding:4px 10px;margin-left:8px">Apagar fatura</button>' : '')}
      ${!d.tx.length ? '<p class="muted">Nenhum lançamento neste mês ainda.</p>' : ''}`;
    updateFormKind();
  }
  function updateFormKind() {
    const form = $('#tx-form');
    if (!form) return;
    const kind = form.kind.value;
    const sel = form.category;
    const current = sel.value;
    if (kind === 'entrada') sel.innerHTML = catOptions('salario', INCOME_CATS);
    else sel.innerHTML = catOptions(state.categories.some(c => c.id === current) ? current : (kind === 'cartao' ? 'outros' : 'casa'));
    $('#recurring-field').hidden = kind === 'cartao';
  }

  function renderImportar() {
    const el = $('#view-importar');
    if (!pendingImport) {
      el.innerHTML = `<h2>Importar fatura do cartão</h2>
        <p class="lead">Use o arquivo CSV da fatura fechada. No Nubank, abra a fatura no app ou no site e procure a opção de exportar ou enviar a fatura em CSV. O app separa as compras por categoria e aprende com as correções que você fizer.</p>
        <div class="block">
          <div class="form-grid">
            <label class="field">Esta fatura entra no mês<select id="import-month">${monthOptions(month)}</select></label>
            <label class="field">Arquivo CSV<input type="file" id="import-file" accept=".csv,text/csv"></label>
          </div>
          <p class="small muted">O arquivo é lido só neste navegador. Ele não é enviado para lugar nenhum.</p>
        </div>`;
      return;
    }
    const p = pendingImport;
    const existing = state.transactions.filter(t => t.month === p.month && t.origin === 'cartao').length;
    const included = p.rows.filter(r => r.include);
    const total = round2(included.reduce((s, r) => s + r.amount, 0));
    el.innerHTML = `<h2>Conferir fatura de ${monthLabel(p.month)}</h2>
      <p class="lead">Confira as categorias sugeridas e corrija o que precisar. Pagamentos da fatura anterior já ficaram de fora.</p>
      ${existing ? `<div class="alert near" style="margin-bottom:16px">${monthLabel(p.month)} já tem ${existing} compra(s) de cartão.
        <label class="check" style="margin-top:6px;color:inherit"><input type="checkbox" id="replace-card" ${p.replace ? 'checked' : ''}> Substituir a fatura que já está lá (senão as compras se somam)</label></div>` : ''}
      <div class="block">
        <div class="preview-wrap">
          <table class="preview">
            <thead><tr><th><span class="sr">Incluir</span></th><th>Data</th><th>Descrição</th><th>Categoria</th><th style="text-align:right">Valor</th></tr></thead>
            <tbody>
              ${p.rows.map((r, i) => `<tr class="${r.include ? '' : 'off'}">
                <td><input type="checkbox" data-imp="include" data-i="${i}" ${r.include ? 'checked' : ''} aria-label="Incluir ${esc(r.desc)}"></td>
                <td>${shortDate(r.date)}</td>
                <td>${esc(r.desc)}</td>
                <td><select data-imp="cat" data-i="${i}" aria-label="Categoria de ${esc(r.desc)}">${catOptions(r.category)}</select></td>
                <td class="num">${fmt(r.amount)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <p class="summary-line">${included.length} lançamento(s), total de ${fmt(total)}</p>
        <div class="btn-row">
          <button class="btn" data-action="confirm-import">Importar para ${monthLabel(p.month)}</button>
          <button class="btn ghost" data-action="cancel-import">Cancelar</button>
        </div>
      </div>`;
  }

  function renderLimites() {
    const el = $('#view-limites');
    el.innerHTML = `<h2>Categorias e limites</h2>
      <p class="lead">Defina quanto quer gastar por mês. Quando chegar perto do limite, o app avisa na hora do lançamento e no Resumo.</p>
      <div class="block">
        <div class="form-grid">
          <label class="field">Meta do cartão por mês (R$)<input class="money" type="text" inputmode="decimal" id="card-limit" value="${state.limits.card ? String(state.limits.card).replace('.', ',') : ''}" placeholder="Ex.: 1.200,00"></label>
          <label class="field">Avisar quando chegar em
            <select id="alert-pct">${[70, 80, 90].map(v => `<option value="${v}"${state.alertPct === v ? ' selected' : ''}>${v}% do limite</option>`).join('')}</select>
          </label>
        </div>
      </div>
      <div class="block">
        <h3>Categorias</h3>
        <p class="small muted" style="margin-top:-6px">O limite vale para o total da categoria no mês, somando cartão e fora do cartão. Deixe em branco para não ter limite.</p>
        <div>
          ${state.categories.map(c => `<div class="limit-row">
            <span class="cat-name"><span class="dot" style="background:${esc(c.color)}"></span>${esc(c.name)}</span>
            <input class="money" type="text" inputmode="decimal" data-limit="${esc(c.id)}" value="${state.limits.byCategory[c.id] ? String(state.limits.byCategory[c.id]).replace('.', ',') : ''}" placeholder="Sem limite" aria-label="Limite de ${esc(c.name)}">
            <label class="check small"><input type="checkbox" data-superfluo="${esc(c.id)}" ${c.superfluo ? 'checked' : ''}> Supérfluo</label>
            ${c.id === 'outros' ? '<span></span>' : `<button class="del" data-action="del-cat" data-id="${esc(c.id)}" aria-label="Apagar categoria ${esc(c.name)}">×</button>`}
          </div>`).join('')}
        </div>
        <form id="cat-form" class="form-grid" style="margin-top:16px" autocomplete="off">
          <label class="field">Nova categoria<input type="text" name="name" maxlength="40" required placeholder="Ex.: Pet"></label>
          <label class="check"><input type="checkbox" name="superfluo"> Supérfluo</label>
          <button class="btn ghost" type="submit">Criar categoria</button>
        </form>
      </div>`;
  }

  function renderBackup() {
    const el = $('#view-backup');
    const n = state.transactions.length;
    el.innerHTML = `<h2>Backup</h2>
      <p class="lead">Seus dados ficam guardados só neste navegador, neste aparelho. Para usar em outro computador ou no celular, baixe o backup aqui e abra o arquivo no outro aparelho. Faça um backup depois de cada fechamento de mês.</p>
      <div class="block">
        <h3>Baixar backup</h3>
        <p class="small muted">${n} lançamento(s) guardados neste navegador.</p>
        <button class="btn" data-action="export">Baixar backup</button>
      </div>
      <div class="block">
        <h3>Abrir um backup</h3>
        <p class="small muted">Isso substitui os dados deste navegador pelos do arquivo.</p>
        <input type="file" id="backup-file" accept=".json,application/json" aria-label="Arquivo de backup">
      </div>
      <div class="block">
        <h3>Apagar tudo deste navegador</h3>
        <p class="small muted">Útil antes de usar um computador que não é seu. Baixe um backup antes.</p>
        <button class="btn danger" data-action="wipe">Apagar todos os dados</button>
      </div>`;
  }

  function render() {
    $('#month-label').textContent = monthLabel(month);
    document.querySelectorAll('.tabs button').forEach(b => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    ['resumo', 'lancamentos', 'importar', 'limites', 'backup'].forEach(v => { $('#view-' + v).hidden = v !== view; });
    ({ resumo: renderResumo, lancamentos: renderLancamentos, importar: renderImportar, limites: renderLimites, backup: renderBackup })[view]();
    $('#storage-warning').hidden = storageOk;
  }
  function go(v) { view = v; if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); render(); window.scrollTo(0, 0); }

  // ---------- ações ----------
  function bringRecurring() {
    const prev = shiftMonth(month, -1);
    const rec = state.transactions.filter(t => t.month === prev && t.recurring);
    const alerted = withAlertWatch(month, () => {
      rec.forEach(t => state.transactions.push({ ...t, id: uid(), month, date: sameDayIn(month, t.date) }));
      save();
    });
    if (!alerted) toast(`${rec.length} lançamento(s) fixo(s) trazidos para ${monthLabel(month)}.`);
    render();
  }

  function handleImportFile(file, targetMonth) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCSV(String(reader.result));
        if (rows.length < 2) throw new Error('O arquivo está vazio ou não tem lançamentos.');
        const cols = mapColumns(rows[0]);
        if (cols.desc < 0 || cols.amount < 0) throw new Error('Não encontrei as colunas de descrição e valor. O arquivo precisa ter um cabeçalho como date,title,amount ou Data;Descrição;Valor.');
        const out = [];
        rows.slice(1).forEach(r => {
          const desc = (r[cols.desc] || '').trim();
          const amount = parseMoney(r[cols.amount]);
          if (!desc || isNaN(amount) || amount === 0) return;
          const n = norm(desc);
          if (/^pagamento (recebido|da fatura|efetuado)|^pagamento em/.test(n)) return;
          const cat = suggestCategory(desc);
          out.push({ date: cols.date >= 0 ? parseDate(r[cols.date]) : '', desc, amount: round2(amount), category: cat, suggested: cat, include: true });
        });
        if (!out.length) throw new Error('Não encontrei compras nesse arquivo.');
        pendingImport = { month: targetMonth, rows: out, replace: false };
        renderImportar();
      } catch (e) {
        toast(e.message || 'Não consegui ler esse arquivo.', 'over', 7000);
      }
    };
    reader.onerror = () => toast('Não consegui abrir o arquivo.', 'over');
    reader.readAsText(file, 'utf-8');
  }
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const delim = first.split(';').length > first.split(',').length ? ';' : ',';
    const rows = []; let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(x => x.trim() !== '')) rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field);
    if (row.some(x => x.trim() !== '')) rows.push(row);
    return rows;
  }
  function mapColumns(header) {
    const h = header.map(norm);
    const find = (...names) => h.findIndex(x => names.some(n => x === n || x.startsWith(n)));
    return {
      date: find('date', 'data'),
      desc: find('title', 'descricao', 'description', 'estabelecimento', 'historico', 'lancamento'),
      amount: find('amount', 'valor', 'value')
    };
  }
  function confirmImport() {
    const p = pendingImport;
    const chosen = p.rows.filter(r => r.include);
    if (!chosen.length) { toast('Marque pelo menos um lançamento para importar.'); return; }
    const alerted = withAlertWatch(p.month, () => {
      if (p.replace) state.transactions = state.transactions.filter(t => !(t.month === p.month && t.origin === 'cartao'));
      chosen.forEach(r => {
        if (r.category !== r.suggested || r.category !== 'outros') learn(r.desc, r.category);
        state.transactions.push({ id: uid(), month: p.month, date: r.date || p.month + '-01', desc: r.desc, amount: r.amount, type: 'gasto', origin: 'cartao', category: r.category, recurring: false });
      });
      save();
    });
    const m = p.month;
    pendingImport = null;
    if (!alerted) toast(`Fatura importada em ${monthLabel(m)}: ${chosen.length} compra(s).`);
    month = m;
    go('resumo');
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = `meu-dinheiro-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup baixado. Guarde o arquivo num lugar só seu.');
  }
  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.transactions)) throw new Error();
        if (!confirm(`Substituir os dados deste navegador pelos do backup (${data.transactions.length} lançamentos)?`)) return;
        state = migrate(data); save(); toast('Backup aberto.'); render();
      } catch (e) { toast('Esse arquivo não é um backup do Meu dinheiro.', 'over', 6000); }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ---------- eventos ----------
  $('#prev-month').addEventListener('click', () => { month = shiftMonth(month, -1); pendingImport = null; render(); });
  $('#next-month').addEventListener('click', () => { month = shiftMonth(month, 1); pendingImport = null; render(); });
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (b) go(b.dataset.view); });

  document.addEventListener('click', e => {
    const goto = e.target.closest('[data-goto]');
    if (goto) { go(goto.dataset.goto); return; }
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.tagName === 'SELECT') return;
    const a = btn.dataset.action;
    if (a === 'bring-recurring') bringRecurring();
    else if (a === 'del') {
      const t = state.transactions.find(x => x.id === btn.dataset.id);
      if (t && confirm(`Apagar "${t.desc}" (${fmt(t.amount)})?`)) { state.transactions = state.transactions.filter(x => x.id !== t.id); save(); render(); }
    } else if (a === 'del-card') {
      if (confirm(`Apagar todas as compras de cartão de ${monthLabel(month)}?`)) {
        state.transactions = state.transactions.filter(t => !(t.month === month && t.origin === 'cartao')); save(); render();
      }
    } else if (a === 'confirm-import') confirmImport();
    else if (a === 'cancel-import') { pendingImport = null; renderImportar(); }
    else if (a === 'del-cat') {
      const c = catById(btn.dataset.id);
      const used = state.transactions.filter(t => t.category === c.id).length;
      if (!confirm(used ? `Apagar a categoria ${c.name}? ${used} lançamento(s) vão para Outros.` : `Apagar a categoria ${c.name}?`)) return;
      state.transactions.forEach(t => { if (t.category === c.id) t.category = 'outros'; });
      Object.keys(state.rules).forEach(k => { if (state.rules[k] === c.id) delete state.rules[k]; });
      delete state.limits.byCategory[c.id];
      state.categories = state.categories.filter(x => x.id !== c.id);
      save(); render();
    } else if (a === 'export') exportBackup();
    else if (a === 'wipe') {
      if (confirm('Apagar todos os dados deste navegador? Isso não pode ser desfeito.') && confirm('Tem certeza? Só continue se já baixou um backup.')) {
        state = defaultState(); save(); toast('Dados apagados deste navegador.'); render();
      }
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('select[data-action="cat"]')) {
      const tx = state.transactions.find(x => x.id === t.dataset.id);
      if (!tx) return;
      withAlertWatch(month, () => {
        tx.category = t.value;
        if (tx.origin === 'cartao') {
          learn(tx.desc, t.value);
          // aplica a correção às outras compras parecidas do mesmo mês
          const k = ruleKey(tx.desc);
          state.transactions.forEach(o => { if (o.month === month && o.origin === 'cartao' && ruleKey(o.desc) === k) o.category = t.value; });
        }
        save();
      });
      render();
    } else if (t.matches('#tx-form select[name="kind"]')) updateFormKind();
    else if (t.id === 'import-file' && t.files[0]) handleImportFile(t.files[0], $('#import-month').value);
    else if (t.matches('[data-imp="include"]')) { pendingImport.rows[+t.dataset.i].include = t.checked; renderImportar(); }
    else if (t.matches('[data-imp="cat"]')) {
      const i = +t.dataset.i;
      const k = ruleKey(pendingImport.rows[i].desc);
      pendingImport.rows.forEach((r, j) => { if (j === i || (ruleKey(r.desc) === k && r.category === r.suggested)) r.category = t.value; });
      renderImportar();
    } else if (t.id === 'replace-card') pendingImport.replace = t.checked;
    else if (t.id === 'card-limit') {
      const v = parseMoney(t.value);
      state.limits.card = v > 0 ? round2(v) : null; save(); toast(state.limits.card ? `Meta do cartão: ${fmt(state.limits.card)}.` : 'Meta do cartão removida.');
    } else if (t.id === 'alert-pct') { state.alertPct = Number(t.value); save(); }
    else if (t.matches('[data-limit]')) {
      const v = parseMoney(t.value);
      if (v > 0) state.limits.byCategory[t.dataset.limit] = round2(v); else delete state.limits.byCategory[t.dataset.limit];
      save(); t.value = v > 0 ? String(round2(v)).replace('.', ',') : '';
    } else if (t.matches('[data-superfluo]')) {
      const c = state.categories.find(x => x.id === t.dataset.superfluo); if (c) { c.superfluo = t.checked; save(); }
    } else if (t.id === 'backup-file' && t.files[0]) importBackup(t.files[0]);
  });

  document.addEventListener('submit', e => {
    if (e.target.id === 'tx-form') {
      e.preventDefault();
      const f = e.target;
      const amount = parseMoney(f.amount.value);
      const desc = f.desc.value.trim();
      if (!desc) { toast('Escreva uma descrição.'); return; }
      if (isNaN(amount) || amount <= 0) { toast('Digite um valor maior que zero, por exemplo 150,00.'); f.amount.focus(); return; }
      const kind = f.kind.value;
      const date = f.date.value || defaultDateFor(month);
      withAlertWatch(month, () => {
        state.transactions.push({
          id: uid(), month, date, desc, amount: round2(amount),
          type: kind === 'entrada' ? 'entrada' : 'gasto',
          origin: kind === 'cartao' ? 'cartao' : (kind === 'entrada' ? null : 'fora'),
          category: f.category.value,
          recurring: kind !== 'cartao' && f.recurring.checked
        });
        if (kind === 'cartao') learn(desc, f.category.value);
        save();
      });
      const keepKind = kind;
      renderLancamentos();
      $('#tx-form').kind.value = keepKind; updateFormKind();
      $('#tx-form').desc.focus();
    } else if (e.target.id === 'cat-form') {
      e.preventDefault();
      const f = e.target;
      const name = f.name.value.trim();
      if (!name) return;
      if (state.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) { toast('Já existe uma categoria com esse nome.'); return; }
      const id = (norm(name).replace(/\s+/g, '-') || 'cat') + '-' + uid().slice(0, 4);
      const color = PALETTE[state.categories.length % PALETTE.length];
      const outrosIdx = state.categories.findIndex(c => c.id === 'outros');
      state.categories.splice(outrosIdx < 0 ? state.categories.length : outrosIdx, 0, { id, name, color, superfluo: f.superfluo.checked });
      save(); toast(`Categoria ${name} criada.`); renderLimites();
    }
  });

  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== view && $('#view-' + v)) { view = v; render(); } });

  const initial = location.hash.slice(1);
  if (initial && document.getElementById('view-' + initial)) view = initial;
  render();
})();
