/* Mes Heures — suivi des heures APAD / Batisteel (100 % local, aucune donnée envoyée) */
(function () {
  'use strict';
  const KEY = 'mesHeures.v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.Parser;
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Dates ----------
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const todayIso = () => iso(new Date());
  const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const fmtD = s => { const d = parseIso(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
  const fmtDY = s => `${fmtD(s)}/${s.slice(0, 4)}`;
  const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
  const weekdaysBetween = (a, b) => { // inclus
    let n = 0; for (let d = parseIso(a); iso(d) <= b; d.setDate(d.getDate() + 1)) { const w = d.getDay(); if (w && w < 6) n++; } return n;
  };

  // ---------- Formats ----------
  const fmtH = h => { const m = Math.round((h || 0) * 60); return `${Math.floor(m / 60)}h${pad(m % 60)}`; };
  const fmtDec = h => (Math.round((h || 0) * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const eur = v => (v || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

  // ---------- Données par défaut ----------
  const K = (...a) => a;
  const APAD_KW = {
    'Diverses': K('comparatif', 'comparatifs', 'mobilier', 'meuble', 'tv', 'urbanisme', '3d', 'vue 3d', 'hebergement', 'marketplace', 'avis', 'liste materiaux'),
    'Joseph Sajin': K('sajin'),
    'Dufour Casu': K('casu', 'dufour'),
    'Casier': K('casier'),
    'Élisabeth II': K('elisabeth', 'quick-step', 'quick step', 'quickstep', 'bigmat', 'hubo', 'gemappe'),
    'Dupont': K('dupont'),
    'KBI': K('kbi'),
    'ACP Résidence Verte': K('residence verte', 'acp'),
    'Villa Cèdre': K('villa cedre', 'cedre', 'copropriete', 'archisnapper'),
    'Marchés publics': K('marches publics', 'marche public', 'marches public', 'appel d\'offres'),
    'Secrétariat': K('mail', 'mails', 'e-mail', 'e-mails', 'email', 'boite mail', 'archivage', 'archiver', 'signature', 'tri', 'classement', 'dropbox', 'mise en forme', 'documents', 'administratif', 'wise', 'chaise', 'photos', 'courrier'),
    'Communication': K('reseaux', 'reseau', 'reseaux sociaux', 'publication', 'publications', 'post', 'affiche', 'reel', 'video', 'montage', 'wix', 'site', 'instagram', 'facebook', 'linkedin', 'tiktok', 'visuel', 'visuels', 'design', 'mots-cles'),
    'Coordination opérationnelle': K('to-do', 'todo', 'to do', 'liste de taches', 'listes de taches', 'planning', 'plannings', 'pv', 'odoo', 'coordination', 'metres', 'stabilite', 'ingenieur', 'organisation', 'tableau de bord'),
    'Réunions internes': K('reunion', 'reunions', 'meeting', 'rendez-vous', 'rdv', 'appel adrien', 'point', 'call'),
    'Projet Thaïlande': K('thailande', 'thai', 'bangkok', 'phuket', 'chiang mai', 'voyage', 'moto', 'motos', 'booking'),
    'Projet Suisse': K('suisse', 'geneve', 'lausanne'),
    'Boduin – Waterloo': K('boduin', 'waterloo'),
    'À réaffecter': K(),
  };
  const BATI_CATS = [
    ['Coordination chantiers', K('chantier', 'chantiers', 'suivi chantier', 'planning', 'pv', 'ouvriers', 'equipe', 'livraison')],
    ['Plans & métrés', K('plan', 'plans', 'metre', 'metres', 'mesures', 'releve', 'dessin', 'autocad', '3d')],
    ['Devis & chiffrage', K('devis', 'chiffrage', 'offre', 'prix', 'comparatif', 'estimation')],
    ['Commandes & fournisseurs', K('commande', 'commandes', 'fournisseur', 'fournisseurs', 'acier', 'materiel', 'materiaux', 'stock')],
    ['Réunions', K('reunion', 'meeting', 'rendez-vous', 'rdv', 'appel', 'call')],
    ['Secrétariat', K('mail', 'mails', 'e-mail', 'email', 'archivage', 'facture', 'factures', 'administratif', 'classement', 'documents')],
    ['Communication', K('reseaux', 'reseaux sociaux', 'publication', 'post', 'site', 'photos', 'video', 'affiche')],
    ['Diverses', K()],
  ];

  function defaultState() {
    const seed = window.SEED_APAD || { categories: Object.keys(APAD_KW), entries: [] };
    const st = {
      version: 1,
      current: 'apad',
      workspaces: {
        apad: {
          name: 'APAD', color: '#0f766e',
          categories: seed.categories.map(n => ({ name: n, keywords: APAD_KW[n] || [] })),
          rates: [{ from: '2000-01-01', rate: 20 }, { from: '2026-11-01', rate: 25 }],
          billingDay: 19, billingMode: 'calendar', fallback: 'Diverses'
        },
        batisteel: {
          name: 'Batisteel', color: '#c2410c',
          categories: BATI_CATS.map(([n, k]) => ({ name: n, keywords: k })),
          rates: [{ from: '2000-01-01', rate: 25 }],
          billingDay: 19, billingMode: 'block', blockHours: 10, invoices: [], fallback: 'Diverses'
        }
      },
      entries: []
    };
    st.entries = seedEntries();
    return st;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function seedEntries() {
    return ((window.SEED_APAD || {}).entries || []).map(e => ({ id: uid(), ws: 'apad', date: e.date, cat: e.cat, task: e.task, hours: e.hours, src: 'excel' }));
  }

  // ---------- Stockage ----------
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.workspaces) S = defaultState();
  let memoryOnly = false;
  let model = null;
  function save() {
    model = null;
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (!memoryOnly) { memoryOnly = true; toast('⚠️ Stockage indisponible : fais une sauvegarde !'); } }
  }
  save();

  const W = () => S.workspaces[S.current];
  const wsEntries = (ws = S.current) => S.entries.filter(e => e.ws === ws);
  function rateFor(ws, date) {
    const r = [...S.workspaces[ws].rates].sort((a, b) => a.from.localeCompare(b.from));
    let v = r.length ? r[0].rate : 0;
    for (const x of r) if (x.from <= date) v = x.rate;
    return v;
  }
  const amount = list => list.reduce((a, e) => a + e.hours * rateFor(e.ws, e.date), 0);
  const sumH = list => list.reduce((a, e) => a + (e.hours || 0), 0);
  const getModel = () => model || (model = P.buildModel(wsEntries()));

  // Période de facturation (m : 0-11)
  function period(ws, y, m) {
    const w = S.workspaces[ws];
    if (w.billingMode === 'cycle') {
      const bd = Math.min(w.billingDay, 28);
      const py = m === 0 ? y - 1 : y, pm = m === 0 ? 11 : m - 1;
      return { ym: `${y}-${pad(m + 1)}`, start: `${py}-${pad(pm + 1)}-${pad(bd + 1)}`, end: `${y}-${pad(m + 1)}-${pad(bd)}` };
    }
    return { ym: `${y}-${pad(m + 1)}`, start: `${y}-${pad(m + 1)}-01`, end: `${y}-${pad(m + 1)}-${pad(lastDay(y, m))}` };
  }
  // e.billMonth (AAAA-MM) : tâche facturée avec un autre mois que celui de sa date
  const inP = (list, p) => list.filter(e => e.billMonth && p.ym ? e.billMonth === p.ym : (e.date >= p.start && e.date <= p.end));
  function currentPeriodYM(ws) {
    const t = new Date(), w = S.workspaces[ws];
    let y = t.getFullYear(), m = t.getMonth();
    if (w.billingMode === 'cycle' && t.getDate() > Math.min(w.billingDay, 28)) { m++; if (m > 11) { m = 0; y++; } }
    return { y, m };
  }

  // ---------- UI générale ----------
  let view = 'saisie';
  const nav = { journal: currentPeriodYM(S.current), mois: currentPeriodYM(S.current), annee: { y: new Date().getFullYear() } };

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function renderWsSwitch() {
    $('#wsSwitch').innerHTML = Object.entries(S.workspaces).map(([k, w]) =>
      `<button data-ws="${k}" class="${k === S.current ? 'on' : ''}" style="--c:${w.color}">${esc(w.name)}</button>`).join('');
    document.documentElement.style.setProperty('--ws', W().color);
    $$('.wsName').forEach(e => e.textContent = W().name);
    $('meta[name=theme-color]').content = W().color;
  }
  $('#wsSwitch').addEventListener('click', e => {
    const b = e.target.closest('[data-ws]'); if (!b) return;
    switchWs(b.dataset.ws);
  });
  function switchWs(k) {
    if (!S.workspaces[k] || k === S.current) return;
    S.current = k; save();
    // les catégories des lignes en attente doivent correspondre au nouvel espace
    pending = pending.map(p => ({ ...p, cat: P.classify(p.task, W().categories, getModel(), W().fallback) }));
    renderAll();
  }

  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    view = b.dataset.view;
    $$('#tabs button').forEach(x => x.classList.toggle('active', x === b));
    $$('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + view));
    window.scrollTo(0, 0);
    renderAll();
  });

  function renderAll() {
    renderWsSwitch();
    if (view === 'saisie') { W().billingMode === 'block' ? renderBlockBilling() : renderBilling(); renderWeek(); renderPreview(); renderDay(); }
    if (view === 'journal') renderJournal();
    if (view === 'mois') renderMonth();
    if (view === 'annee') renderYear();
    if (view === 'reglages') renderSettings();
  }

  // ---------- Facturation par paquets d'heures (ex. Batisteel : facture dès 10 h) ----------
  const invoices = ws => (S.workspaces[ws].invoices || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  function blockInfo(ws) {
    const w = S.workspaces[ws], inv = invoices(ws), all = S.entries.filter(e => e.ws === ws);
    const block = w.blockHours || 10;
    const invH = inv.reduce((a, i) => a + i.hours, 0);
    const left = Math.max(0, sumH(all) - invH); // heures pas encore facturées
    const rate = rateFor(ws, todayIso());
    return { w, inv, block, left, rate, last: inv[inv.length - 1], ready: Math.floor(left / block + 1e-9) };
  }
  function renderBlockBilling() {
    const b = blockInfo(S.current);
    const cur = b.left - b.ready * b.block; // progression du paquet en cours
    const pct = Math.min(100, (b.ready ? 100 : cur / b.block * 100));
    const others = Object.keys(S.workspaces).filter(k => k !== S.current).map(k => {
      const o = billingInfo(k); return `${esc(o.w.name)} : ${fmtH(o.h)} · ${eur(o.a)}`;
    }).join(' — ');
    $('#billingCard').innerHTML = `
      <div class="bill-top">
        <div>
          <div class="muted small">${esc(b.w.name)} · pas encore facturé${b.last ? ` (dernière facture le ${fmtDY(b.last.date)})` : ''}</div>
          <div class="big">${fmtH(b.left)} <span class="eur">${eur(b.left * b.rate)}</span></div>
        </div>
        <div class="rate">${b.rate} €/h</div>
      </div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="bill-line">${b.ready
        ? `🔔 <b>${b.ready * b.block} h atteintes : tu peux facturer ${eur(b.ready * b.block * b.rate)}</b>
           <button class="btn primary small-btn" id="markInvoiced">Marquer comme facturé (${b.ready * b.block} h)</button>`
        : `Encore <b>${fmtH(b.block - cur)}</b> avant la prochaine facture de ${eur(b.block * b.rate)} (${b.block} h)`}</div>
      ${b.inv.length ? `<div class="muted small">Factures : ${b.inv.slice(-6).reverse().map(i => `${fmtDY(i.date)} (${eur(i.amount)})`).join(' · ')}</div>` : ''}
      <div class="muted small other">${others}</div>`;
  }
  $('#billingCard').addEventListener('click', e => {
    if (e.target.id !== 'markInvoiced') return;
    const b = blockInfo(S.current), h = b.ready * b.block;
    if (!confirm(`Enregistrer une facture de ${h} h (${eur(h * b.rate)}) datée d'aujourd'hui ?`)) return;
    (W().invoices = W().invoices || []).push({ id: uid(), date: todayIso(), hours: h, amount: h * b.rate });
    save(); renderAll(); toast('Facture enregistrée ✔');
  });

  // ---------- Carte facturation ----------
  function billingInfo(ws) {
    const w = S.workspaces[ws], t = todayIso();
    const { y, m } = currentPeriodYM(ws);
    const p = period(ws, y, m);
    const list = inP(S.entries.filter(e => e.ws === ws), p);
    const sofar = list.filter(e => e.date <= t);
    const h = sumH(sofar), a = amount(sofar);
    const bd = Math.min(w.billingDay, lastDay(y, m));
    const billDate = `${y}-${pad(m + 1)}-${pad(bd)}`;
    const toBill = list.filter(e => e.date <= billDate && e.date <= t);
    const elapsed = Math.max(1, weekdaysBetween(p.start, t < p.end ? t : p.end));
    const remaining = t < p.end ? weekdaysBetween(addDays(t, 1), p.end) : 0;
    const proj = h + (h / elapsed) * remaining;
    const projA = a + (a / elapsed) * remaining;
    return { w, y, m, p, h, a, billDate, toBillH: sumH(toBill), toBillA: amount(toBill), proj, projA, remaining };
  }
  function renderBilling() {
    const b = billingInfo(S.current), t = todayIso();
    const rate = rateFor(S.current, t);
    const daysTo = Math.round((parseIso(b.billDate) - parseIso(t)) / 864e5);
    let billLine;
    if (b.w.billingMode === 'cycle') {
      billLine = `Facture du ${fmtD(b.billDate)} (${daysTo > 0 ? 'dans ' + daysTo + ' j' : daysTo === 0 ? "aujourd'hui" : 'passée'}) · période du ${fmtD(b.p.start)} au ${fmtD(b.p.end)}`;
    } else if (daysTo > 0) {
      billLine = `Le ${fmtD(b.billDate)} (dans ${daysTo} j) tu factureras déjà au minimum <b>${fmtH(b.toBillH)} → ${eur(b.toBillA)}</b>`;
    } else {
      billLine = `Au ${fmtD(b.billDate)} : <b>${fmtH(b.toBillH)} → ${eur(b.toBillA)}</b>`;
    }
    const others = Object.keys(S.workspaces).filter(k => k !== S.current).map(k => {
      const o = billingInfo(k); return `${esc(o.w.name)} : ${fmtH(o.h)} · ${eur(o.a)}`;
    }).join(' — ');
    $('#billingCard').innerHTML = `
      <div class="bill-top">
        <div>
          <div class="muted small">${esc(W().name)} · ${cap(MONTHS[b.m])} ${b.y}${b.w.billingMode === 'cycle' ? ' (cycle)' : ''}</div>
          <div class="big">${fmtH(b.h)} <span class="eur">${eur(b.a)}</span></div>
        </div>
        <div class="rate">${rate} €/h</div>
      </div>
      <div class="bill-line">${billLine}</div>
      ${b.remaining ? `<div class="muted small">Projection fin de période (${b.remaining} jours ouvrés restants) : ~${fmtH(b.proj)} · ~${eur(b.projA)}</div>` : ''}
      <div class="muted small other">${others}</div>`;
  }

  // ---------- Semaine (quota) ----------
  function weekStart(d) { const x = parseIso(d); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return iso(x); }
  function renderWeek() {
    const ref = dateInput.value || todayIso(), mon = weekStart(ref), sun = addDays(mon, 6);
    const isNow = mon === weekStart(todayIso());
    const list = wsEntries().filter(e => e.date >= mon && e.date <= sun && e.src !== 'invoice');
    const h = sumH(list), q = +W().weekQuota || 0;
    const pct = q ? Math.min(100, h / q * 100) : 0;
    const days = [...Array(7).keys()].map(i => {
      const d = addDays(mon, i), dh = sumH(list.filter(e => e.date === d));
      return `<div class="wd ${d === todayIso() ? 'today' : ''} ${d === ref ? 'sel' : ''}" data-day="${d}"><span>${'LMMJVSD'[i]}</span><b>${dh ? fmtH(dh) : '·'}</b></div>`;
    }).join('');
    let status = '';
    if (q) {
      const left = q - h;
      if (left <= 0) status = `✅ Quota atteint${left < 0 ? ` (+${fmtH(-left)})` : ''}`;
      else {
        const daysLeft = isNow ? weekdaysBetween(todayIso(), addDays(mon, 4)) : 0;
        status = `Encore <b>${fmtH(left)}</b>${daysLeft ? ` · ~${fmtH(left / daysLeft)}/jour sur ${daysLeft} jour(s) ouvré(s)` : ''}`;
      }
    }
    const others = Object.keys(S.workspaces).filter(k => k !== S.current).map(k => {
      const oh = sumH(S.entries.filter(e => e.ws === k && e.date >= mon && e.date <= sun && e.src !== 'invoice'));
      const oq = +S.workspaces[k].weekQuota || 0;
      return `${esc(S.workspaces[k].name)} : ${fmtH(oh)}${oq ? ` / ${fmtH(oq)}` : ''}`;
    }).join(' — ');
    $('#weekCard').innerHTML = `
      <div class="row between">
        <div><div class="muted small">${isNow ? 'Cette semaine' : 'Semaine'} · ${fmtD(mon)} → ${fmtD(sun)}</div>
          <div class="big">${fmtH(h)}${q ? ` <span class="muted q">/ ${fmtH(q)}</span>` : ''}</div></div>
        <label class="quota">Quota/sem.<input id="weekQuota" class="num" inputmode="decimal" value="${q ? fmtH(q) : ''}" placeholder="ex : 20h"></label>
      </div>
      ${q ? `<div class="progress ${h >= q ? 'done' : ''}"><div style="width:${pct}%"></div></div><div class="bill-line">${status}</div>` : '<div class="muted small">Indique ton quota pour suivre où tu en es.</div>'}
      <div class="weekdays">${days}</div>
      <div class="muted small other">${others}</div>`;
  }
  $('#weekCard').addEventListener('change', e => {
    if (e.target.id !== 'weekQuota') return;
    const v = P.parseHoursInput(e.target.value);
    if (v) W().weekQuota = v; else delete W().weekQuota;
    save(); renderWeek(); toast(v ? `Quota ${W().name} : ${fmtH(v)}/semaine` : 'Quota retiré');
  });
  $('#weekCard').addEventListener('click', e => {
    const d = e.target.closest('[data-day]'); if (!d) return;
    dateInput.value = d.dataset.day; renderDay(); renderWeek();
  });

  // ---------- Saisie / dictée ----------
  const dateInput = $('#entryDate');
  dateInput.value = todayIso();
  dateInput.addEventListener('change', () => { renderDay(); renderWeek(); });
  let pending = [];

  function analyse() {
    const txt = $('#dictation').value.trim();
    if (!txt) { toast('Dicte ou tape d\'abord tes tâches'); return; }
    const r = P.parse(txt);
    if (r.ws && r.ws !== S.current) { switchWs(r.ws); toast('→ classé dans ' + W().name); }
    if (r.dateShift && dateInput.value === todayIso()) { dateInput.value = addDays(todayIso(), r.dateShift); toast('Date : ' + fmtDY(dateInput.value)); }
    const w = W();
    const items = r.items.map(i => ({ task: i.task, hours: i.hours, estimated: !!i.estimated, cat: P.classify(i.task, w.categories, getModel(), w.fallback) }));
    if (!items.length) { toast('Je n\'ai rien reconnu, ajoute une ligne à la main'); items.push({ task: txt, hours: null, cat: w.fallback }); }
    pending.push(...items);
    renderPreview(r.total);
    renderDay();
  }

  function renderPreview(total) {
    const box = $('#preview');
    box.classList.toggle('hidden', !pending.length);
    if (!pending.length) return;
    const opts = sel => W().categories.map(c => `<option ${c.name === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('') +
      (W().categories.some(c => c.name === sel) ? '' : `<option selected>${esc(sel)}</option>`);
    $('#previewRows').innerHTML = pending.map((p, i) => `
      <div class="prow" data-i="${i}">
        <select data-f="cat">${opts(p.cat)}</select>
        <input data-f="task" value="${esc(p.task)}" placeholder="Tâche">
        <input data-f="hours" class="hrs ${p.hours == null ? 'missing' : ''} ${p.estimated ? 'est' : ''}" value="${p.hours == null ? '' : fmtH(p.hours)}" placeholder="durée" inputmode="text">
        <button class="x" data-del="${i}" aria-label="Retirer">✕</button>
      </div>`).join('');
    const tot = sumH(pending);
    const miss = pending.filter(p => p.hours == null).length;
    const est = pending.some(p => p.estimated);
    const warn = [];
    if (miss) warn.push(`${miss} tâche(s) sans durée : complète la case en rouge.`);
    if (est) warn.push('Durées en italique = total réparti à parts égales, ajuste si besoin.');
    if (total && Math.abs(total - tot) > 0.01 && !miss) warn.push(`Tu as annoncé ${fmtH(total)} au total, les lignes font ${fmtH(tot)}.`);
    $('#previewWarn').innerHTML = warn.join('<br>');
    $('#previewWarn').classList.toggle('hidden', !warn.length);
    $('#saveBtn').textContent = `Enregistrer ${fmtH(tot)} · ${eur(tot * rateFor(S.current, dateInput.value))}`;
  }
  $('#previewRows').addEventListener('input', e => {
    const row = e.target.closest('.prow'); if (!row) return;
    const p = pending[+row.dataset.i], f = e.target.dataset.f;
    if (f === 'hours') { p.hours = P.parseHoursInput(e.target.value); p.estimated = false; e.target.classList.toggle('missing', p.hours == null); e.target.classList.remove('est'); }
    else if (f === 'task') p.task = e.target.value;
    else if (f === 'cat') p.cat = e.target.value;
    const tot = sumH(pending);
    $('#saveBtn').textContent = `Enregistrer ${fmtH(tot)} · ${eur(tot * rateFor(S.current, dateInput.value))}`;
  });
  $('#previewRows').addEventListener('change', e => { if (e.target.dataset.f === 'cat') { /* déjà géré */ } });
  $('#previewRows').addEventListener('click', e => {
    const d = e.target.closest('[data-del]'); if (!d) return;
    pending.splice(+d.dataset.del, 1); renderPreview();
  });
  $('#addRowBtn').addEventListener('click', () => { pending.push({ task: '', hours: null, cat: W().fallback }); renderPreview(); $$('#previewRows input[data-f=task]').pop().focus(); });
  $('#analyseBtn').addEventListener('click', () => { stopRec(); analyse(); });
  $('#clearBtn').addEventListener('click', () => { $('#dictation').value = ''; pending = []; renderPreview(); });
  $('#saveBtn').addEventListener('click', () => {
    if (pending.some(p => p.hours == null || p.hours <= 0)) { toast('Il manque des durées'); return; }
    const d = dateInput.value || todayIso();
    for (const p of pending) {
      const cat = p.cat;
      if (!W().categories.some(c => c.name === cat)) W().categories.push({ name: cat, keywords: [] });
      S.entries.push({ id: uid(), ws: S.current, date: d, cat, task: (p.task || '').trim(), hours: Math.round(p.hours * 10000) / 10000, src: 'app' });
    }
    const n = pending.length;
    pending = []; $('#dictation').value = '';
    save(); renderAll();
    toast(`✔ ${n} tâche(s) enregistrée(s) — ${fmtDY(d)}`);
  });

  function entryRow(e, showDate) {
    return `<div class="entry" data-id="${e.id}">
      <div class="e-main"><span class="chip">${esc(e.cat)}</span>${e.billMonth && e.billMonth !== e.date.slice(0, 7) ? `<span class="chip bill">facturé ${MONTHS[+e.billMonth.slice(5) - 1]}</span>` : ''}${showDate ? `<span class="muted small">${fmtD(e.date)}</span>` : ''}
        <div class="e-task">${esc(e.task) || '<span class="muted">—</span>'}</div></div>
      <div class="e-h">${fmtH(e.hours)}</div></div>`;
  }
  function renderDay() {
    const d = dateInput.value || todayIso();
    const list = wsEntries().filter(e => e.date === d);
    const dd = parseIso(d);
    $('#dayTitle').textContent = d === todayIso() ? "Saisi aujourd'hui" : `Saisi le ${DAYS[dd.getDay()]} ${fmtD(d)}`;
    $('#dayTotal').textContent = `${fmtH(sumH(list))} · ${eur(amount(list))}`;
    $('#dayList').innerHTML = list.length ? list.map(e => entryRow(e)).join('') : '<p class="muted">Rien pour ce jour.</p>';
  }

  // ---------- Reconnaissance vocale ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recording = false, baseText = '', finalText = '';
  const micBtn = $('#micBtn'), micStatus = $('#micStatus'), ta = $('#dictation');
  if (!SR) {
    micBtn.classList.add('off');
    micStatus.innerHTML = 'Dictée intégrée non disponible ici (utilise Chrome ou Safari).<br>Astuce : le micro du clavier du téléphone marche aussi dans la case ci-dessous.';
  }
  function startRec() {
    if (!SR) { ta.focus(); return; }
    rec = new SR();
    rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
    baseText = ta.value ? ta.value.replace(/\s*$/, '') + (/[.,;]$/.test(ta.value.trim()) ? ' ' : ', ') : '';
    finalText = '';
    rec.onresult = ev => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) finalText += (finalText && !/\s$/.test(finalText) ? ' ' : '') + r[0].transcript.trim();
        else interim += r[0].transcript;
      }
      ta.value = baseText + finalText + (interim ? ' ' + interim : '');
    };
    rec.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { micStatus.textContent = 'Micro refusé : autorise-le dans le navigateur.'; recording = false; }
      else if (ev.error === 'network') { micStatus.textContent = 'La dictée a besoin d\'internet.'; recording = false; }
    };
    rec.onend = () => {
      if (recording) { // Chrome mobile coupe tout seul : on relance
        baseText = ta.value ? ta.value.replace(/\s*$/, '') + ' ' : ''; finalText = '';
        try { rec.start(); return; } catch (e) { /* ignore */ }
      }
      setRecUI(false);
    };
    try { rec.start(); recording = true; setRecUI(true); } catch (e) { toast('Impossible de démarrer le micro'); }
  }
  function stopRec() {
    if (!recording) return;
    recording = false;
    try { rec && rec.stop(); } catch (e) { /* ignore */ }
    setRecUI(false);
  }
  function setRecUI(on) {
    micBtn.classList.toggle('rec', on);
    micStatus.textContent = on ? 'J\'écoute… appuie pour terminer' : (SR ? 'Appuie pour dicter' : micStatus.textContent);
  }
  micBtn.addEventListener('click', () => {
    if (recording) { stopRec(); setTimeout(() => { if (ta.value.trim()) analyse(); }, 400); }
    else startRec();
  });

  // ---------- Édition ----------
  const dlg = $('#editDlg');
  let editing = null;
  document.addEventListener('click', e => {
    const row = e.target.closest('.entry[data-id]'); if (!row) return;
    const en = S.entries.find(x => x.id === row.dataset.id); if (!en) return;
    editing = en;
    const cats = S.workspaces[en.ws].categories.map(c => c.name);
    if (!cats.includes(en.cat)) cats.push(en.cat);
    $('#edCat').innerHTML = cats.map(c => `<option ${c === en.cat ? 'selected' : ''}>${esc(c)}</option>`).join('');
    $('#edDate').value = en.date; $('#edBill').value = en.billMonth || ''; $('#edTask').value = en.task; $('#edHours').value = fmtH(en.hours);
    dlg.showModal();
  });
  dlg.addEventListener('close', () => {
    if (!editing) return;
    const v = dlg.returnValue;
    if (v === 'delete') {
      if (confirm('Supprimer cette tâche ?')) { S.entries = S.entries.filter(x => x !== editing); save(); toast('Supprimé'); }
    } else if (v === 'save') {
      const h = P.parseHoursInput($('#edHours').value);
      if (h == null || h <= 0) toast('Durée invalide');
      else { Object.assign(editing, { date: $('#edDate').value, cat: $('#edCat').value, task: $('#edTask').value.trim(), hours: h });
        const bm = $('#edBill').value; if (bm && bm !== editing.date.slice(0, 7)) editing.billMonth = bm; else delete editing.billMonth; save(); toast('Modifié'); }
    }
    editing = null; renderAll();
  });

  // ---------- Navigation de période ----------
  function periodLabel(ws, y, m) {
    const p = period(ws, y, m);
    return `${cap(MONTHS[m])} ${y}` + (S.workspaces[ws].billingMode === 'cycle' ? ` <span class="muted small">(${fmtD(p.start)} → ${fmtD(p.end)})</span>` : '');
  }
  function renderNav(name) {
    const el = $(`.period-nav[data-nav=${name}]`), n = nav[name];
    const label = name === 'annee' ? `Année ${n.y}` : periodLabel(S.current, n.y, n.m);
    el.innerHTML = `<button data-d="-1" aria-label="Précédent">‹</button><div class="pl">${label}</div><button data-d="1" aria-label="Suivant">›</button>`;
  }
  $$('.period-nav').forEach(el => el.addEventListener('click', e => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    const n = nav[el.dataset.nav], d = +b.dataset.d;
    if (el.dataset.nav === 'annee') n.y += d;
    else { n.m += d; if (n.m < 0) { n.m = 11; n.y--; } if (n.m > 11) { n.m = 0; n.y++; } }
    renderAll();
  }));

  // ---------- Journal ----------
  $('#journalFilter').addEventListener('change', () => renderJournal());
  function renderJournal() {
    renderNav('journal');
    const { y, m } = nav.journal;
    const all = inP(wsEntries(), period(S.current, y, m));
    const f = $('#journalFilter'), cur = f.value;
    const cats = [...new Set(all.map(e => e.cat))].sort((a, b) => a.localeCompare(b, 'fr'));
    f.innerHTML = `<option value="">Tous les secteurs (${fmtH(sumH(all))})</option>` + cats.map(c => `<option ${c === cur ? 'selected' : ''} value="${esc(c)}">${esc(c)} (${fmtH(sumH(all.filter(e => e.cat === c)))})</option>`).join('');
    const list = cur && cats.includes(cur) ? all.filter(e => e.cat === cur) : all;
    const byDay = groupBy(list, e => e.date);
    const days = Object.keys(byDay).sort().reverse();
    $('#journalList').innerHTML = days.length ? days.map(d => {
      const dd = parseIso(d), l = byDay[d];
      return `<div class="day"><div class="day-h"><span>${cap(DAYS[dd.getDay()])} ${fmtD(d)}</span><span>${fmtH(sumH(l))}</span></div>${l.map(e => entryRow(e)).join('')}</div>`;
    }).join('') : '<p class="muted">Aucune heure sur cette période.</p>';
  }
  function groupBy(list, fn) { const o = {}; for (const x of list) (o[fn(x)] = o[fn(x)] || []).push(x); return o; }

  // ---------- Mois ----------
  $$('input[name=expFmt]').forEach(r => r.addEventListener('change', () => renderExport()));
  function monthData() {
    const { y, m } = nav.mois;
    const p = period(S.current, y, m);
    const list = inP(wsEntries(), p).sort((a, b) => a.date.localeCompare(b.date));
    return { y, m, p, list };
  }
  function renderMonth() {
    renderNav('mois');
    const { p, list } = monthData();
    const h = sumH(list), a = amount(list);
    const byCat = Object.entries(groupBy(list, e => e.cat)).map(([c, l]) => [c, sumH(l)]).sort((x, y) => y[1] - x[1]);
    const maxv = byCat.length ? byCat[0][1] : 1;
    const days = new Set(list.map(e => e.date)).size;
    const rates = [...new Set(list.map(e => rateFor(e.ws, e.date)))];
    $('#monthStats').innerHTML = `
      <div class="kpis">
        <div><div class="k">${fmtH(h)}</div><div class="muted small">${fmtDec(h)} h</div></div>
        <div><div class="k">${eur(a)}</div><div class="muted small">${rates.join(' / ') || rateFor(S.current, p.end)} €/h</div></div>
        <div><div class="k">${days}</div><div class="muted small">jours · ${days ? fmtH(h / days) : '0h00'}/jour</div></div>
      </div>
      <div class="bars">${byCat.map(([c, v]) => `
        <div class="bar-row"><div class="bl">${esc(c)}</div>
          <div class="bt"><div class="bf" style="width:${Math.max(2, v / maxv * 100)}%"></div></div>
          <div class="bv">${fmtH(v)} <span class="muted small">${Math.round(v / h * 100)}%</span></div></div>`).join('') || '<p class="muted">Aucune heure sur cette période.</p>'}
      </div>`;
    renderExport();
  }
  function exportText(fmt) {
    const { y, m, p, list } = monthData();
    const w = W(), h = sumH(list), a = amount(list);
    const L = [];
    L.push(`${w.name} — Prestations ${MONTHS[m]} ${y}`);
    L.push(`Période : du ${fmtDY(p.start)} au ${fmtDY(p.end)}`);
    const extra = list.filter(e => e.date < p.start || e.date > p.end);
    if (extra.length) L.push(`+ reporté sur cette facture : ${[...new Set(extra.map(e => fmtDY(e.date)))].join(', ')} (${fmtH(sumH(extra))})`);
    L.push('');
    if (fmt === 'jour') {
      const byDay = groupBy(list, e => e.date);
      for (const d of Object.keys(byDay).sort()) {
        const l = byDay[d];
        L.push(`${cap(DAYS[parseIso(d).getDay()])} ${fmtD(d)} — ${fmtH(sumH(l))}`);
        for (const e of l) L.push(`   • ${e.cat}${e.task ? ' : ' + e.task : ''} (${fmtH(e.hours)})`);
      }
    } else {
      const byCat = Object.entries(groupBy(list, e => e.cat)).sort((x, y) => sumH(y[1]) - sumH(x[1]));
      for (const [c, l] of byCat) {
        L.push(`${c} : ${fmtH(sumH(l))}`);
        if (fmt === 'detail') {
          for (const e of l) L.push(`   - ${fmtD(e.date)}${e.task ? ' ' + e.task : ''} (${fmtH(e.hours)})`);
          L.push('');
        }
      }
    }
    if (L[L.length - 1] !== '') L.push('');
    const rates = groupBy(list, e => rateFor(e.ws, e.date));
    const rk = Object.keys(rates);
    if (rk.length > 1) for (const r of rk) L.push(`${fmtH(sumH(rates[r]))} × ${r} €/h = ${eur(sumH(rates[r]) * r)}`);
    L.push(`TOTAL : ${fmtH(h)} (${fmtDec(h)} h)${rk.length === 1 ? ` × ${rk[0]} €/h` : ''} = ${eur(a)}`);
    return L.join('\n');
  }
  function renderExport() {
    const fmt = ($('input[name=expFmt]:checked') || {}).value || 'secteur';
    $('#exportText').value = exportText(fmt);
  }
  $('#copyBtn').addEventListener('click', async () => {
    const t = $('#exportText');
    try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); }
    toast('Texte copié ✔');
  });

  function csv(list) {
    const q = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['Espace', 'Date', 'Secteur', 'Tâche', 'Heures (décimal)', 'Durée', 'Tarif €/h', 'Montant €']];
    for (const e of [...list].sort((a, b) => a.date.localeCompare(b.date))) {
      const r = rateFor(e.ws, e.date);
      rows.push([S.workspaces[e.ws].name, fmtDY(e.date), e.cat, e.task, fmtDec(e.hours), fmtH(e.hours), r, (e.hours * r).toFixed(2).replace('.', ',')]);
    }
    return '﻿' + rows.map(r => r.map(q).join(';')).join('\r\n');
  }
  function download(name, content, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('#csvMonthBtn').addEventListener('click', () => {
    const { y, m, list } = monthData();
    download(`${W().name}_${y}-${pad(m + 1)}.csv`, csv(list), 'text/csv;charset=utf-8');
  });

  // ---------- Année ----------
  function renderYear() {
    renderNav('annee');
    const y = nav.annee.y;
    const months = [...Array(12).keys()].map(m => {
      const l = inP(wsEntries(), period(S.current, y, m));
      return { m, l, h: sumH(l), a: amount(l) };
    });
    const all = months.flatMap(x => x.l);
    const H = sumH(all), A = amount(all);
    const active = months.filter(x => x.h > 0).length;
    const maxh = Math.max(1, ...months.map(x => x.h));
    $('#yearStats').innerHTML = `
      <div class="kpis">
        <div><div class="k">${fmtH(H)}</div><div class="muted small">${fmtDec(H)} h sur l'année</div></div>
        <div><div class="k">${eur(A)}</div><div class="muted small">facturable</div></div>
        <div><div class="k">${active ? eur(A / active) : '—'}</div><div class="muted small">moyenne / mois actif</div></div>
      </div>
      <div class="ychart">${months.map(x => `
        <div class="ycol" title="${cap(MONTHS[x.m])} : ${fmtH(x.h)} · ${eur(x.a)}">
          <div class="yv">${x.h ? Math.round(x.h) + 'h' : ''}</div>
          <div class="ybar"><div style="height:${x.h / maxh * 100}%"></div></div>
          <div class="yl">${MONTHS[x.m].slice(0, 3)}</div>
          <div class="ye">${x.a ? Math.round(x.a) + '€' : ''}</div>
        </div>`).join('')}</div>`;
    const cats = Object.entries(groupBy(all, e => e.cat)).sort((a, b) => sumH(b[1]) - sumH(a[1])).map(x => x[0]);
    const cell = v => v ? fmtH(v) : '<span class="muted">·</span>';
    const tm = months.filter(x => x.h > 0);
    $('#yearTable').innerHTML = cats.length ? `<table><thead><tr><th>Secteur</th>${tm.map(x => `<th>${MONTHS[x.m].slice(0, 3)}</th>`).join('')}<th>Total</th></tr></thead><tbody>
      ${cats.map(c => `<tr><td>${esc(c)}</td>${tm.map(x => `<td>${cell(sumH(x.l.filter(e => e.cat === c)))}</td>`).join('')}<td><b>${fmtH(sumH(all.filter(e => e.cat === c)))}</b></td></tr>`).join('')}
      <tr class="tot"><td>Total</td>${tm.map(x => `<td>${cell(x.h)}</td>`).join('')}<td>${fmtH(H)}</td></tr>
      <tr class="tot"><td>Montant</td>${tm.map(x => `<td>${x.a ? Math.round(x.a) + ' €' : ''}</td>`).join('')}<td>${eur(A)}</td></tr>
      </tbody></table>` : '<p class="muted">Aucune heure cette année.</p>';
    // les deux espaces (mois civils)
    const keys = Object.keys(S.workspaces);
    let gt = 0;
    const rows = [...Array(12).keys()].map(m => {
      const p = { ym: `${y}-${pad(m + 1)}`, start: `${y}-${pad(m + 1)}-01`, end: `${y}-${pad(m + 1)}-${pad(lastDay(y, m))}` };
      const per = keys.map(k => inP(wsEntries(k), p));
      const tot = per.reduce((s, l) => s + amount(l), 0); gt += tot;
      return `<tr><td>${cap(MONTHS[m])}</td>${per.map(l => `<td>${sumH(l) ? fmtH(sumH(l)) : '<span class="muted">·</span>'}</td>`).join('')}<td>${tot ? eur(tot) : ''}</td></tr>`;
    });
    const totals = keys.map(k => wsEntries(k).filter(e => e.date.startsWith(y + '-')));
    $('#yearBoth').innerHTML = `<div class="table-scroll"><table><thead><tr><th>Mois civil</th>${keys.map(k => `<th style="color:${S.workspaces[k].color}">${esc(S.workspaces[k].name)}</th>`).join('')}<th>Total €</th></tr></thead>
      <tbody>${rows.join('')}<tr class="tot"><td>Total</td>${totals.map(l => `<td>${fmtH(sumH(l))}</td>`).join('')}<td>${eur(gt)}</td></tr></tbody></table></div>`;
  }

  // ---------- Réglages ----------
  function renderSettings() {
    const w = W();
    $('#rateSettings').innerHTML = `
      <div class="rates">${w.rates.map((r, i) => `
        <div class="row gap rate-row">${i === 0 ? '<span class="rl">Tarif de base</span>' : `<input type="date" data-rf="${i}" value="${r.from}" class="rd" aria-label="À partir du">`}
        <input type="number" step="0.5" min="0" data-rr="${i}" value="${r.rate}" class="num" aria-label="Tarif"><span>€/h</span>
        ${i ? `<button class="x" data-rdel="${i}" aria-label="Supprimer">✕</button>` : ''}</div>`).join('')}
      </div>
      <button class="btn ghost small-btn" id="addRate">+ Changement de tarif</button>
      <div class="row gap wrap mt">
        ${w.billingMode === 'block'
          ? `<label>Facturer tous les <input type="number" min="1" step="0.5" id="blockH" value="${w.blockHours || 10}" class="num"> h</label>`
          : `<label>Jour de facturation <input type="number" min="1" max="31" id="billDay" value="${w.billingDay}" class="num"></label>`}
        <label>Facturation
          <select id="billMode">
            <option value="calendar" ${w.billingMode === 'calendar' ? 'selected' : ''}>Mois civil (1er → fin du mois)</option>
            <option value="cycle" ${w.billingMode === 'cycle' ? 'selected' : ''}>Du ${Math.min(w.billingDay, 28) + 1} au ${Math.min(w.billingDay, 28)} du mois</option>
            <option value="block" ${w.billingMode === 'block' ? 'selected' : ''}>Par paquets d'heures (ex. tous les 10 h)</option>
          </select></label>
      </div>
      <h3>Factures envoyées</h3>
      <div class="invoices">${invoices(S.current).reverse().map(i => `
        <div class="row gap inv-row"><span>${fmtDY(i.date)}</span><span>${fmtH(i.hours)}</span><b>${eur(i.amount)}</b><button class="x" data-idel="${i.id}" aria-label="Supprimer">✕</button></div>`).join('') || '<p class="muted small">Aucune facture enregistrée.</p>'}</div>
      <div class="row gap wrap inv-add">
        <input type="date" id="invDate" value="${todayIso()}" aria-label="Date de la facture">
        <input id="invH" class="num" placeholder="heures" value="${w.billingMode === 'block' ? (w.blockHours || 10) : ''}" aria-label="Heures facturées">
        <button class="btn ghost small-btn" id="addInv">+ Ajouter une facture</button>
      </div>
      <label class="mt block">Secteur par défaut si rien n'est reconnu
        <select id="fallback">${w.categories.map(c => `<option ${c.name === w.fallback ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`;
    $('#catSettings').innerHTML = w.categories.map((c, i) => {
      const n = wsEntries().filter(e => e.cat === c.name).length;
      return `<div class="cat-row">
        <div class="row gap"><input data-cn="${i}" value="${esc(c.name)}" class="cat-name"><span class="muted small nowrap">${n} saisie(s)</span><button class="x" data-cdel="${i}" aria-label="Supprimer">✕</button></div>
        <input data-ck="${i}" value="${esc((c.keywords || []).join(', '))}" placeholder="mots-clés séparés par des virgules" class="kw">
      </div>`;
    }).join('');
  }
  $('#rateSettings').addEventListener('change', e => {
    const w = W(), t = e.target;
    if (t.dataset.rf) { if (t.value) w.rates[+t.dataset.rf].from = t.value; }
    else if (t.dataset.rr) { w.rates[+t.dataset.rr].rate = parseFloat(t.value) || 0; }
    else if (t.id === 'billDay') w.billingDay = Math.max(1, Math.min(31, parseInt(t.value) || 19));
    else if (t.id === 'billMode') w.billingMode = t.value;
    else if (t.id === 'blockH') w.blockHours = Math.max(0.5, parseFloat(t.value) || 10);
    else if (t.id === 'invDate' || t.id === 'invH') return;
    else if (t.id === 'fallback') w.fallback = t.value;
    save(); renderWsSwitch(); renderSettings(); toast('Enregistré');
  });
  $('#rateSettings').addEventListener('click', e => {
    const w = W();
    if (e.target.id === 'addInv') {
      const h = P.parseHoursInput($('#invH').value), d = $('#invDate').value;
      if (!h || !d) { toast('Indique la date et les heures'); return; }
      (w.invoices = w.invoices || []).push({ id: uid(), date: d, hours: h, amount: h * rateFor(S.current, d) });
      save(); renderAll(); toast('Facture ajoutée'); return;
    }
    const di = e.target.closest('[data-idel]');
    if (di && confirm('Supprimer cette facture ?')) { w.invoices = w.invoices.filter(i => i.id !== di.dataset.idel); save(); renderAll(); return; }
    if (e.target.id === 'addRate') { w.rates.push({ from: todayIso(), rate: w.rates[w.rates.length - 1].rate }); save(); renderSettings(); }
    const d = e.target.closest('[data-rdel]');
    if (d) { w.rates.splice(+d.dataset.rdel, 1); save(); renderSettings(); }
  });
  $('#catSettings').addEventListener('change', e => {
    const w = W(), t = e.target;
    if (t.dataset.cn) {
      const c = w.categories[+t.dataset.cn], old = c.name, nw = t.value.trim();
      if (!nw || nw === old) { t.value = old; return; }
      if (w.categories.some(x => x.name === nw)) {
        if (!confirm(`« ${nw} » existe déjà. Fusionner « ${old} » dedans ?`)) { t.value = old; return; }
        w.categories.splice(+t.dataset.cn, 1);
      } else c.name = nw;
      S.entries.forEach(x => { if (x.ws === S.current && x.cat === old) x.cat = nw; });
      if (w.fallback === old) w.fallback = nw;
      toast('Renommé (et les saisies aussi)');
    } else if (t.dataset.ck) {
      w.categories[+t.dataset.ck].keywords = t.value.split(',').map(s => s.trim()).filter(Boolean);
      toast('Mots-clés enregistrés');
    }
    save(); renderSettings();
  });
  $('#catSettings').addEventListener('click', e => {
    const d = e.target.closest('[data-cdel]'); if (!d) return;
    const w = W(), c = w.categories[+d.dataset.cdel];
    const n = wsEntries().filter(x => x.cat === c.name).length;
    if (w.categories.length < 2) return;
    const target = c.name === w.fallback ? w.categories.find(x => x !== c).name : w.fallback;
    if (!confirm(n ? `Supprimer « ${c.name} » ? Ses ${n} saisie(s) passeront dans « ${target} ».` : `Supprimer « ${c.name} » ?`)) return;
    S.entries.forEach(x => { if (x.ws === S.current && x.cat === c.name) x.cat = target; });
    w.categories.splice(+d.dataset.cdel, 1);
    if (w.fallback === c.name) w.fallback = target;
    save(); renderSettings();
  });
  $('#addCatBtn').addEventListener('click', () => {
    const v = $('#newCat').value.trim(); if (!v) return;
    if (W().categories.some(c => c.name.toLowerCase() === v.toLowerCase())) { toast('Existe déjà'); return; }
    W().categories.push({ name: v, keywords: [] }); $('#newCat').value = ''; save(); renderSettings(); toast('Secteur ajouté');
  });
  $('#backupBtn').addEventListener('click', () => download(`mes-heures-sauvegarde-${todayIso()}.json`, JSON.stringify(S, null, 1), 'application/json'));
  $('#csvAllBtn').addEventListener('click', () => download(`mes-heures-tout-${todayIso()}.csv`, csv(S.entries), 'text/csv;charset=utf-8'));
  $('#restoreInput').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d.workspaces || !Array.isArray(d.entries)) throw new Error('format');
      if (!confirm(`Remplacer les données actuelles par cette sauvegarde (${d.entries.length} saisies) ?`)) return;
      S = d; save(); renderAll(); toast('Sauvegarde restaurée ✔');
    } catch (err) { toast('Fichier de sauvegarde invalide'); }
    e.target.value = '';
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Tout effacer (APAD + Batisteel) ? Pense à télécharger une sauvegarde avant.')) return;
    if (!confirm('Vraiment ? Cette action est définitive.')) return;
    S = defaultState(); S.entries = []; save(); renderAll(); toast('Tout est effacé');
  });

  // ---------- Démarrage ----------
  renderAll();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__app = { S: () => S, exportText, parse: P.parse };
})();
