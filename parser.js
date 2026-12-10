// Analyse d'une dictée en français -> liste de tâches {task, hours, cat}
(function () {
  // Normalise caractère par caractère (même longueur que l'original => index alignés)
  function norm(s) {
    let out = '';
    for (const ch of s) {
      let c = ch.normalize('NFD')[0].toLowerCase();
      if (c.length !== 1) c = ch;
      if (c === '’' || c === '`') c = "'";
      out += c;
    }
    // for..of sur les paires de substitution : on garde la longueur en unités UTF-16
    return out.length === s.length ? out : s.toLowerCase();
  }
  function plain(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'"); }

  const WORDS = {
    'un': 1, 'une': 1, 'deux': 2, 'trois': 3, 'quatre': 4, 'cinq': 5, 'six': 6, 'sept': 7, 'huit': 8,
    'neuf': 9, 'dix': 10, 'onze': 11, 'douze': 12, 'treize': 13, 'quatorze': 14, 'quinze': 15,
    'seize': 16, 'vingt': 20, 'vingt-cinq': 25, 'trente': 30, 'quarante': 40, 'quarante-cinq': 45,
    'cinquante': 50
  };
  const NUM = '(\\d+(?:[.,]\\d+)?|quarante-cinq|vingt-cinq|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante)';
  const num = (s) => s == null ? 0 : (s in WORDS ? WORDS[s] : parseFloat(String(s).replace(',', '.')));
  const H = '(?:h|heures?|hrs?)';
  const B = '(?<![a-z0-9])';
  const E = '(?![a-z])';

  const PATTERNS = [
    // de 8h à 10h30
    { re: new RegExp(B + '(?:de|entre)\\s+(\\d{1,2})\\s*' + H + '\\s*(\\d{2})?\\s*(?:a|et|jusqu\'a)\\s+(\\d{1,2})\\s*' + H + '\\s*(\\d{2})?' + E, 'g'),
      val: m => { let v = (num(m[3]) + num(m[4]) / 60) - (num(m[1]) + num(m[2]) / 60); return v > 0 ? v : null; } },
    { re: new RegExp(B + '(?:trois|3)\\s*quarts?\\s*d\'?\\s*heures?' + E, 'g'), val: () => 0.75 },
    { re: new RegExp(B + '(?:un|1)\\s*quart\\s*d\'?\\s*heures?' + E, 'g'), val: () => 0.25 },
    { re: new RegExp(B + '(?:une|1)\\s*demi[- ]?heures?' + E, 'g'), val: () => 0.5 },
    { re: new RegExp(B + NUM + '\\s*' + H + '\\s*(?:et\\s+)?(demie?|quart|trois quarts)' + E, 'g'),
      val: m => num(m[1]) + ({ demi: .5, demie: .5, quart: .25, 'trois quarts': .75 })[m[2]] },
    { re: new RegExp(B + NUM + '\\s*' + H + '\\s*(\\d{1,2}|quinze|trente|quarante-cinq|vingt|dix|cinquante|cinq)?\\s*(?:min(?:utes?)?)?' + E, 'g'),
      val: m => num(m[1]) + (m[2] ? num(m[2]) / 60 : 0) },
    { re: new RegExp(B + NUM + '\\s*(?:minutes?|mins?|mn)' + E, 'g'), val: m => num(m[1]) / 60 },
  ];

  function findDurations(n) {
    const found = [];
    for (const p of PATTERNS) {
      p.re.lastIndex = 0;
      let m;
      while ((m = p.re.exec(n))) {
        const s = m.index, e = s + m[0].length;
        if (found.some(f => s < f.e && e > f.s)) continue;
        const v = p.val(m);
        if (v != null && v > 0 && v <= 24) found.push({ s, e, v });
      }
    }
    return found.sort((a, b) => a.s - b.s);
  }

  const SEP = /[,;:.!?\n]+|(?<![a-z])(?:et puis|et apres|et ensuite|puis|ensuite|apres ca|apres(?![- ]?midi)|egalement|aussi|plus)(?![a-z])/g;

  const FILLERS = [
    "aujourd'hui", "ce matin", "cet apres-midi", "cet apres midi", "l'apres-midi", "l'apres midi", "apres-midi", "le matin", "ce soir", "en fin de journee", "hier", "avant-hier",
    "et", "puis", "ensuite", "alors", "donc", "euh", "bon", "voila",
    "j'ai fait", "j'ai passe", "j'ai bosse", "j'ai travaille", "j'ai eu", "j'ai", "je fais", "je suis", "on a fait", "on a eu", "il y a eu", "y a eu", "il y a",
    "passe", "fait", "travaille", "bosse", "eu",
    "environ", "a peu pres", "presque", "pendant", "durant",
    "de la", "de l'", "de", "d'", "du", "des", "sur", "pour", "au", "aux", "a", "en", "le", "la", "les", "l'", "un", "une"
  ];
  const TRAIL = ["environ", "a peu pres", "en tout", "au total", "et", "de", "d'", "du", "des", "pour", "sur", "a", "pendant"];

  function clean(orig) {
    let t = orig.replace(/\s+/g, ' ').trim();
    let changed = true;
    while (changed && t) {
      changed = false;
      const n = plain(t);
      for (const f of FILLERS) {
        if (n.startsWith(f) && (n.length === f.length || /[\s']/.test(n[f.length]) || f.endsWith("'"))) {
          t = t.slice(f.length).replace(/^[\s,'-]+/, '');
          changed = true; break;
        }
      }
    }
    changed = true;
    while (changed && t) {
      changed = false;
      const n = plain(t);
      for (const f of TRAIL) {
        if (n.endsWith(' ' + f) || n === f) {
          t = t.slice(0, t.length - f.length).replace(/[\s,-]+$/, '');
          changed = true; break;
        }
      }
    }
    t = t.replace(/^[\s,.-]+|[\s,.-]+$/g, '');
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  }

  // Découpe le texte en morceaux [s,e)
  function splitPieces(n) {
    const pieces = [];
    let last = 0; SEP.lastIndex = 0; let m;
    while ((m = SEP.exec(n))) { pieces.push([last, m.index]); last = m.index + m[0].length; }
    pieces.push([last, n.length]);
    // Sous-découpe si plusieurs durées dans un morceau
    const out = [];
    for (const [s, e] of pieces) {
      const sub = n.slice(s, e);
      const ds = findDurations(sub);
      if (ds.length <= 1) { out.push([s, e]); continue; }
      // d'abord sur " et "
      const parts = []; let l = 0; const re = /(?<![a-z])et(?![a-z])/g; let mm;
      while ((mm = re.exec(sub))) {
        const before = findDurations(sub.slice(l, mm.index)).length;
        const after = findDurations(sub.slice(mm.index)).length;
        if (before && after) { parts.push([l, mm.index]); l = mm.index + 2; }
      }
      parts.push([l, sub.length]);
      for (const [ps, pe] of parts) {
        const p = sub.slice(ps, pe);
        const d = findDurations(p);
        if (d.length <= 1) { out.push([s + ps, s + pe]); continue; }
        const tail = p.slice(d[d.length - 1].e).trim();
        const suffix = tail.length < 3; // "PV Casier 2h mails 1h"
        let cur = 0;
        d.forEach((x, i) => {
          if (i === 0) return;
          const cut = suffix ? d[i - 1].e : x.s;
          out.push([s + ps + cur, s + ps + cut]); cur = cut;
        });
        out.push([s + ps + cur, s + pe]);
      }
    }
    return out.filter(([s, e]) => n.slice(s, e).trim().length);
  }

  const TOTAL_RE = /(?<![a-z])(en tout|au total|total|journee|j'ai travaille|j'ai bosse|j'ai preste|preste)(?![a-z])/;

  function parse(text) {
    const pt0 = plain(text);
    let ws = null;
    if (/batisteel|bati steel|bati-steel/.test(pt0)) ws = 'batisteel';
    else if (/(?<![a-z])a\.?p\.?a\.?d(?![a-z])/.test(pt0)) ws = 'apad';
    // retire "pour Batisteel" / "chez APAD" (remplacé par des espaces => index alignés)
    const n0 = norm(text);
    const wsRe = /(?<![a-z])(?:(?:pour|chez|a|au)\s+)?(?:batisteel|bati[- ]steel)(?![a-z])|(?<![a-z])(?:pour|chez)\s+(?:l'|la\s+)?a\.?p\.?a\.?d\.?(?![a-z])/g;
    let m0;
    while ((m0 = wsRe.exec(n0))) text = text.slice(0, m0.index) + ' '.repeat(m0[0].length) + text.slice(m0.index + m0[0].length);
    const n = norm(text);
    const items = [];
    let total = null;
    for (const [s, e] of splitPieces(n)) {
      const pn = n.slice(s, e);
      const ds = findDurations(pn);
      let hours = ds.reduce((a, d) => a + d.v, 0) || null;
      // retire les durées du texte original
      let po = text.slice(s, e), cut = '', last = 0;
      for (const d of ds) { cut += po.slice(last, d.s) + ' '; last = d.e; }
      cut += po.slice(last);
      const task = clean(cut);
      if (hours && TOTAL_RE.test(pn) && plain(task).replace(/en tout|au total|total|tout|(ma |la )?journee/g, '').trim().length < 3) { total = hours; continue; }
      if (!task && !hours) continue;
      if (!task && hours && items.length && items[items.length - 1].hours == null) { items[items.length - 1].hours = hours; continue; }
      if (task.length < 2 && !hours) continue;
      items.push({ task: task || '(à préciser)', hours: hours ? Math.round(hours * 12) / 12 : null });
    }
    // avec un total annoncé, les tâches sans durée sont aussi séparées sur "et"
    if (total) {
      for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].hours != null) continue;
        const parts = items[i].task.split(/\s+et\s+/i).map(clean).filter(Boolean);
        if (parts.length > 1) items.splice(i, 1, ...parts.map(t => ({ task: t, hours: null })));
      }
    }
    // répartit un total annoncé sur les tâches sans durée
    const missing = items.filter(i => i.hours == null);
    const known = items.reduce((a, i) => a + (i.hours || 0), 0);
    if (total && missing.length && total > known) {
      const each = Math.round(((total - known) / missing.length) * 12) / 12;
      missing.forEach(i => { i.hours = each; i.estimated = true; });
    }
    let dateShift = 0;
    const pt = plain(text);
    if (/avant-hier|avant hier/.test(pt)) dateShift = -2; else if (/(?<![a-z])hier(?![a-z])/.test(pt)) dateShift = -1;
    return { items, total, dateShift, ws };
  }

  // ---- Classement ----
  const STOP = new Set('les des une pour avec dans sur par aux est ete fait faire suis cette ces son ses mon mes leur plus tres tout tous toute toutes chez entre apres avant encore aussi puis ensuite heure heures minute minutes demi demie quart matin midi soir journee travail travaille'.split(' '));
  const tokens = s => plain(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w));

  function hasPhrase(np, kw) {
    const k = plain(kw).trim();
    if (!k) return false;
    const re = new RegExp('(?<![a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (k.length <= 3 ? '(?![a-z0-9])' : ''));
    return re.test(np);
  }

  function buildModel(entries) {
    const tok = {}; // token -> {cat: count}
    for (const e of entries) {
      for (const t of new Set(tokens(e.task || ''))) {
        (tok[t] = tok[t] || {})[e.cat] = (tok[t][e.cat] || 0) + 1;
      }
    }
    return tok;
  }

  function classify(task, categories, model, fallback) {
    const np = ' ' + plain(task) + ' ';
    const scores = {};
    for (const c of categories) {
      let s = 0;
      // nom du secteur (ou mots significatifs du nom)
      const nameWords = tokens(c.name).filter(w => !['projet', 'chantier', 'operationnelle', 'internes', 'diverses'].includes(w));
      if (hasPhrase(np, c.name)) s += 6;
      else for (const w of nameWords) if (hasPhrase(np, w)) s += 5;
      for (const k of (c.keywords || [])) if (hasPhrase(np, k)) s += 3 + Math.min(plain(k).length, 12) / 12;
      scores[c.name] = s;
    }
    if (model) {
      for (const t of new Set(tokens(task))) {
        const m = model[t]; if (!m) continue;
        const tot = Object.values(m).reduce((a, b) => a + b, 0);
        for (const [cat, cnt] of Object.entries(m)) if (cat in scores) scores[cat] += 2 * (cnt / tot) * Math.min(1, tot / 2);
      }
    }
    let best = null, bs = 0;
    for (const [k, v] of Object.entries(scores)) if (v > bs) { bs = v; best = k; }
    return best && bs >= 1 ? best : fallback;
  }

  function parseHoursInput(s) {
    if (s == null) return null;
    const t = plain(String(s)).trim();
    if (!t) return null;
    let m;
    if ((m = t.match(/^(\d+)\s*[h:]\s*(\d{1,2})?\s*(?:min)?$/))) return +m[1] + (m[2] ? +m[2] / 60 : 0);
    if ((m = t.match(/^(\d+)\s*(?:min|mn|m)$/))) return +m[1] / 60;
    const v = parseFloat(t.replace(',', '.'));
    return isNaN(v) ? null : v;
  }

  window.Parser = { parse, classify, buildModel, parseHoursInput, plain, findDurations: (s) => findDurations(norm(s)) };
})();
