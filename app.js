/* 🌸 Mon suivi : sport, diet, poids & mensurations.
   Toutes les données restent sur l'appareil (localStorage), avec export/import JSON. */
'use strict';

const KEY = 'suivi-v1';
const SEANCES = [
  { id: 'pec', name: 'Pec - Épaules', emoji: '💪', serieLabel: 'Série',
    exos: [['Développé couché', 4], ['Développé incliné haltères', 4], ['Développé militaire', 4], ['Élévations latérales', 4]] },
  { id: 'dos', name: 'Dos - Bras', emoji: '🦾', serieLabel: 'Série',
    exos: [['Tractions', 4], ['Rowing barre', 4], ['Tirage poitrine', 4], ['Curl biceps', 4], ['Triceps poulie', 4]] },
  { id: 'quad', name: 'Quadriceps', emoji: '🦵', serieLabel: 'Série',
    exos: [['Squat', 4], ['Presse à cuisses', 4], ['Fentes', 4], ['Leg extension', 4], ['Mollets debout', 4]] },
  { id: 'ischios', name: 'Ischios - Fessiers', emoji: '🍑', serieLabel: 'Série',
    exos: [['Hip thrust', 4], ['Soulevé de terre roumain (RDL)', 4], ['Leg curl', 3]] },
  { id: 'cardio', name: 'Cardio', emoji: '❤️', serieLabel: 'Série / durée',
    exos: [['Tapis de course', 1], ['Vélo', 1], ['Rameur', 1], ['Gainage', 3], ['Abdos', 3]] },
];
const MEALS = [['pdj', 'Petit-déjeuner'], ['dej', 'Déjeuner'], ['col', 'Collation'], ['din', 'Dîner']];
const MESURES = [['taille', 'Taille'], ['poitrine', 'Poitrine'], ['epaules', 'Épaules'], ['fesses', 'Fesses'],
  ['cuisseG', 'Cuisse G'], ['cuisseD', 'Cuisse D'], ['brasG', 'Bras G'], ['brasD', 'Bras D']];
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

/* ---------- Données ---------- */
const uid = () => Math.random().toString(36).slice(2, 9);
function defaultData() {
  return {
    version: 1,
    seances: SEANCES.map(s => ({
      id: s.id, name: s.name, emoji: s.emoji, serieLabel: s.serieLabel,
      exercises: s.exos.map(([name, series]) => ({ id: uid(), name, series })),
      sessions: {}, // { 'AAAA-MM-JJ': { 'exId_n': '40 kg × 10' } }
    })),
    diet: { goal: null, days: {} }, // days: { date: { pdj, dej, col, din, total, notes } }
    poids: { start: null, goal: null, entries: [] }, // entries: { id, date, poids, taille, ... }
  };
}
let data;
try { data = JSON.parse(localStorage.getItem(KEY)) || defaultData(); } catch { data = defaultData(); }
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fr = (s, year = true) => { const [y, m, d] = s.split('-'); return year ? `${d}/${m}/${y.slice(2)}` : `${d}/${m}`; };
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, '')); return isNaN(n) ? null : n; };
const fmt = (n, dec = 0) => n == null ? '–' : n.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const saisie = v => v == null ? '' : String(v).replace('.', ','); // valeur à afficher dans un champ
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}
function parseUserDate(s) {
  s = (s || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${pad(m[2])}-${pad(m[1])}`; }
  return null;
}

/* ---------- Calendrier ---------- */
const calMonth = {}; // mois affiché par calendrier
function calendar(key, dayContent) {
  const ref = calMonth[key] || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  calMonth[key] = ref;
  const first = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const t = today();
  let cells = DAYS.map(d => `<div class="dn">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i >= 35 && d.getMonth() !== ref.getMonth()) break;
    if (d.getMonth() !== ref.getMonth()) { cells += '<div class="d"></div>'; continue; }
    const s = iso(d), c = dayContent(s);
    cells += `<div class="d${c ? ' on' : ''}${s === t ? ' today' : ''}"><span class="n">${d.getDate()}</span>${c ? `<span class="x${c.length > 6 ? ' kc' : ''}">${c}</span>` : ''}</div>`;
  }
  const label = ref.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `<div class="cal" data-cal="${key}">
    <div class="cal-head"><button data-calnav="-1" aria-label="Mois précédent">‹</button><b>🗓️ ${label}</b><button data-calnav="1" aria-label="Mois suivant">›</button></div>
    <div class="cal-grid">${cells}</div></div>`;
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-calnav]'); if (!b) return;
  const key = b.closest('[data-cal]').dataset.cal, r = calMonth[key];
  calMonth[key] = new Date(r.getFullYear(), r.getMonth() + Number(b.dataset.calnav), 1);
  render();
});

/* ---------- Calculs ---------- */
const sessionDates = s => Object.keys(s.sessions).sort();
function seancesOn(date) { return data.seances.filter(s => s.sessions[date]).map(s => s.emoji).join(' '); }
function seancesThisMonth() {
  const p = today().slice(0, 7);
  return data.seances.reduce((n, s) => n + Object.keys(s.sessions).filter(d => d.startsWith(p)).length, 0);
}
function dayTotal(d) {
  if (!d) return null;
  const meals = MEALS.map(([k]) => num(d[k])).filter(v => v != null);
  if (meals.length) return meals.reduce((a, b) => a + b, 0);
  return num(d.total);
}
function avg7() {
  const vals = [];
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); const v = dayTotal(data.diet.days[iso(d)]); if (v != null) vals.push(v); }
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}
const entriesSorted = () => [...data.poids.entries].sort((a, b) => a.date.localeCompare(b.date));
function poidsActuel() { const e = entriesSorted().filter(e => e.poids != null); return e.length ? e[e.length - 1].poids : null; }
function poidsDepart() {
  if (data.poids.start != null) return data.poids.start;
  const e = entriesSorted().filter(e => e.poids != null); return e.length ? e[0].poids : null;
}

/* ---------- Écrans ---------- */
const routes = {
  '': home, sport, diet, poids,
  seance: id => seance(data.seances.find(s => s.id === id)),
};
function render() {
  const [, page = '', arg] = location.hash.split('/');
  const view = (routes[page] || home)(arg);
  $('#title').textContent = view.title;
  $('#back').hidden = !view.back;
  $('#back').onclick = () => { location.hash = view.back; };
  app.innerHTML = view.html;
  view.after && view.after();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

function home() {
  const kc = dayTotal(data.diet.days[today()]);
  return {
    title: '🌸 Mon suivi',
    html: `<p class="hint">Touche une tuile pour ouvrir son espace.</p>
    <div class="tiles">
      <button class="tile" onclick="location.hash='#/sport'"><span class="emo">🏋️</span><span><span class="lbl">Sport</span><span class="sub">Séances, exercices, calendrier</span></span>
        <span class="stat">${seancesThisMonth()}<small>séances ce mois-ci</small></span></button>
      <button class="tile" onclick="location.hash='#/diet'"><span class="emo">🥗</span><span><span class="lbl">Diet</span><span class="sub">Calories de la journée</span></span>
        <span class="stat">${kc == null ? '–' : fmt(kc)}<small>kcal aujourd'hui</small></span></button>
      <button class="tile" onclick="location.hash='#/poids'"><span class="emo">⚖️</span><span><span class="lbl">Poids & mensurations</span><span class="sub">Poids, mensurations, objectif</span></span>
        <span class="stat">${fmt(poidsActuel(), 1)}<small>kg actuel</small></span></button>
    </div>
    <div class="footer">
      <p>Tes données restent sur ce téléphone. Pense à les sauvegarder de temps en temps 🌸</p>
      <div class="row"><button class="btn light small" id="exp">⬇️ Sauvegarder (export)</button><button class="btn light small" id="imp">⬆️ Restaurer (import)</button></div>
    </div>`,
    after() { $('#exp').onclick = exportData; $('#imp').onclick = importData; },
  };
}

function sport() {
  const tiles = data.seances.map(s => {
    const ds = sessionDates(s), last = ds[ds.length - 1];
    return `<button class="tile" onclick="location.hash='#/seance/${s.id}'"><span class="emo">${s.emoji}</span>
      <span><span class="lbl">${esc(s.name)}</span><span class="sub">${last ? 'Dernière : ' + fr(last, false) : 'Pas encore faite'}</span></span></button>`;
  }).join('');
  return {
    title: '🏋️ Sport', back: '#/',
    html: `<p class="hint">Choisis ta séance.</p><div class="tiles seances">${tiles}</div>
      <h2>Calendrier</h2>${calendar('sport', seancesOn)}
      <div class="legend">${data.seances.map(s => `<span>${s.emoji} ${esc(s.name)}</span>`).join('')}</div>`,
  };
}

function seance(s) {
  if (!s) return home();
  const dates = sessionDates(s).reverse(); // la plus récente à côté des exercices
  const head = `<tr><th class="sticky1">Exercice</th><th class="sticky2">${esc(s.serieLabel)}</th>${dates.map(d =>
    `<th class="date"><button data-date="${d}">${fr(d)}</button></th>`).join('')}</tr>`;
  let body = '';
  s.exercises.forEach(ex => {
    for (let n = 1; n <= ex.series; n++) {
      body += `<tr class="${n === 1 ? 'first-ser' : ''}">${n === 1 ? `<td class="ex sticky1" rowspan="${ex.series}">${esc(ex.name)}</td>` : ''}
        <td class="ser sticky2">S${n}</td>${dates.map(d => `<td><input data-d="${d}" data-k="${ex.id}_${n}" value="${esc(s.sessions[d][ex.id + '_' + n])}" placeholder="·" autocomplete="off"></td>`).join('')}</tr>`;
    }
  });
  return {
    title: `${s.emoji} ${s.name}`, back: '#/sport',
    html: `<p class="hint">Ajoute la date de ta séance, puis note ce que tu as fait sous chaque série (ex : 40 kg × 10).</p>
      <div class="row" style="margin-bottom:12px"><input type="date" id="newDate" value="${today()}" class="btn light" style="padding:8px 12px">
        <button class="btn" id="addSession">＋ Nouvelle séance</button></div>
      ${dates.length ? `<div class="scroll seance"><table id="seanceTable">${head}${body}</table></div>` : '<div class="empty">Aucune séance notée pour l\'instant.</div>'}
      <div class="row end" style="margin-top:8px"><button class="btn light small" id="editEx">✏️ Modifier les exercices</button></div>
      <h2>Calendrier</h2>${calendar('s-' + s.id, d => s.sessions[d] ? s.emoji : '')}
      <div class="legend">${data.seances.map(x => `<a href="#/seance/${x.id}" style="color:inherit">${x.emoji} ${esc(x.name)}</a>`).join('')}</div>`,
    after() {
      fitTable();
      $('#addSession').onclick = () => {
        const d = $('#newDate').value || today();
        if (s.sessions[d]) return toast('Cette date existe déjà');
        s.sessions[d] = {}; save(); render();
        setTimeout(() => { const i = $(`input[data-d="${d}"]`); i && i.focus(); }, 50);
      };
      app.querySelectorAll('td input').forEach(inp => inp.addEventListener('input', () => {
        const v = inp.value.trim(), sess = s.sessions[inp.dataset.d];
        if (v) sess[inp.dataset.k] = v; else delete sess[inp.dataset.k];
        save(); fitTable();
      }));
      app.querySelectorAll('th.date button').forEach(b => b.onclick = () => {
        const d = b.dataset.date;
        const r = prompt(`Séance du ${fr(d)}\nNouvelle date (JJ/MM/AAAA) ?\nLaisse vide pour supprimer cette séance.`, fr(d).replace(/\/(\d\d)$/, '/20$1'));
        if (r === null) return;
        if (r.trim() === '') {
          if (confirm(`Supprimer la séance du ${fr(d)} et tout ce qui y est noté ?`)) { delete s.sessions[d]; save(); render(); }
          return;
        }
        const nd = parseUserDate(r);
        if (!nd) return toast('Date non reconnue');
        if (nd === d) return;
        if (s.sessions[nd]) return toast('Cette date existe déjà');
        s.sessions[nd] = s.sessions[d]; delete s.sessions[d]; save(); render();
      });
      $('#editEx').onclick = () => editExercises(s);
    },
  };
}

/* Élargit chaque colonne de date à sa saisie la plus longue et recale les colonnes fixes. */
const ruler = document.createElement('canvas').getContext('2d');
function fitTable() {
  const tbl = $('#seanceTable'); if (!tbl) return;
  const cols = {};
  tbl.querySelectorAll('td input').forEach(i => (cols[i.dataset.d] ||= []).push(i));
  Object.values(cols).forEach(inputs => {
    const st = getComputedStyle(inputs[0]);
    ruler.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const w = Math.max(...inputs.map(i => ruler.measureText(i.value).width));
    inputs.forEach(i => { i.style.width = Math.min(190, Math.max(86, Math.ceil(w) + 14)) + 'px'; });
  });
  tbl.style.setProperty('--ex-w', $('th.sticky1', tbl).getBoundingClientRect().width + 'px');
}
// Nunito arrive parfois après le premier affichage : les largeurs changent, on remesure.
if (document.fonts) { document.fonts.ready.then(fitTable); document.fonts.addEventListener?.('loadingdone', fitTable); }
window.addEventListener('resize', fitTable);

function editExercises(s) {
  const cur = s.exercises.map(e => `${e.name} ; ${e.series}`).join('\n');
  app.innerHTML = `<p class="hint">Une ligne par exercice : nom ; nombre de séries.<br>Les données déjà notées sont conservées pour les exercices gardés.</p>
    <div class="form"><label class="full">Exercices de « ${esc(s.name)} »<textarea id="exList" rows="9">${esc(cur)}</textarea></label>
    <button class="btn" id="saveEx">Enregistrer</button><button class="btn light" id="cancelEx">Annuler</button></div>`;
  $('#cancelEx').onclick = render;
  $('#saveEx').onclick = () => {
    const lines = $('#exList').value.split('\n').map(l => l.trim()).filter(Boolean);
    const byName = Object.fromEntries(s.exercises.map(e => [e.name.toLowerCase(), e]));
    const next = lines.map(l => {
      const [name, ser] = l.split(';').map(x => x.trim());
      const old = byName[name.toLowerCase()];
      return { id: old ? old.id : uid(), name, series: Math.max(1, Math.min(10, parseInt(ser) || (old ? old.series : 4))) };
    });
    const removed = s.exercises.filter(e => !next.some(n => n.id === e.id));
    const hasData = removed.filter(e => Object.values(s.sessions).some(x => Object.keys(x).some(k => k.startsWith(e.id + '_'))));
    if (hasData.length && !confirm(`Ces exercices ont des données notées : ${hasData.map(e => e.name).join(', ')}.\nLes retirer du tableau ? (les données restent dans la sauvegarde)`)) return;
    s.exercises = next; save(); render();
  };
}

function diet() {
  const days = data.diet.days;
  const ecart = t => {
    const goal = data.diet.goal, ec = goal != null && t != null ? t - goal : null;
    return { cls: ec > 0 ? 'pos' : ec < 0 ? 'neg' : '', txt: ec == null ? '–' : (ec > 0 ? '+' : '') + fmt(ec) };
  };
  const dates = Object.keys(days).sort().reverse();
  const kcToday = dayTotal(days[today()]);
  const rows = dates.map(d => {
    const x = days[d], t = dayTotal(x), ec = ecart(t);
    return `<tr data-row="${d}"><td class="plain"><b>${fr(d)}</b></td>${MEALS.map(([k]) => `<td class="plain">${fmt(num(x[k]))}</td>`).join('')}
      <td class="plain"><b>${fmt(t)}</b></td><td class="plain ${ec.cls}" data-ec="${d}">${ec.txt}</td>
      <td class="plain" style="text-align:left;white-space:normal;min-width:120px">${esc(x.notes)}</td>
      <td class="plain"><button class="del" data-del="${d}" aria-label="Supprimer">🗑️</button></td></tr>`;
  }).join('');
  return {
    title: '🥗 Suivi diet', back: '#/',
    html: `<div class="stats">
      <div class="stat-card"><div class="k">Objectif (kcal/jour)</div><input id="goal" inputmode="numeric" value="${saisie(data.diet.goal)}" placeholder="à renseigner"></div>
      <div class="stat-card"><div class="k">Aujourd'hui (kcal)</div><div class="v">${fmt(kcToday)}</div></div>
      <div class="stat-card"><div class="k">Moyenne 7 jours</div><div class="v">${fmt(avg7())}</div></div>
      <div class="stat-card"><div class="k">Jours notés</div><div class="v">${dates.length}</div></div></div>
      <h2>Saisir une journée</h2>
      <div class="form" id="dayForm">
        <label class="full">Date<input type="date" id="dDate" value="${today()}"></label>
        ${MEALS.map(([k, l]) => `<label>${l}<input inputmode="numeric" data-meal="${k}" placeholder="kcal"></label>`).join('')}
        <label class="full">Notes<input id="dNotes" placeholder="facultatif"></label>
        <div class="total" id="dTotal"></div>
        <button class="btn" id="saveDay">Enregistrer la journée</button>
      </div>
      <div class="row end" style="margin-top:8px"><button class="btn light small" id="csv">📄 Importer un CSV (Yazio…)</button></div>
      <h2>Calendrier</h2>${calendar('diet', d => { const t = dayTotal(days[d]); return t == null ? '' : fmt(t) + ' kcal'; })}
      <h2>Historique</h2>
      ${dates.length ? `<div class="scroll"><table><tr><th>Date</th>${MEALS.map(([, l]) => `<th>${l}</th>`).join('')}<th>Total</th><th>Écart objectif</th><th>Notes</th><th></th></tr>${rows}</table></div>` : '<div class="empty">Aucune journée notée.</div>'}`,
    after() {
      // Mise à jour sur place : un render() effacerait la saisie en cours dans le formulaire.
      $('#goal').onchange = e => {
        data.diet.goal = num(e.target.value); save(); e.target.value = saisie(data.diet.goal); showTotal();
        app.querySelectorAll('[data-ec]').forEach(c => { const ec = ecart(dayTotal(days[c.dataset.ec])); c.className = 'plain ' + ec.cls; c.textContent = ec.txt; });
      };
      const load = () => {
        const x = days[$('#dDate').value] || {};
        app.querySelectorAll('[data-meal]').forEach(i => { i.value = saisie(x[i.dataset.meal]); });
        $('#dNotes').value = x.notes || ''; showTotal();
      };
      const showTotal = () => {
        const vals = [...app.querySelectorAll('[data-meal]')].map(i => num(i.value)).filter(v => v != null);
        const x = days[$('#dDate').value];
        const t = vals.length ? vals.reduce((a, b) => a + b, 0) : (x && num(x.total));
        $('#dTotal').textContent = t == null ? '' : `Total : ${fmt(t)} kcal` + (data.diet.goal != null ? ` (${ecart(t).txt})` : '');
      };
      $('#dDate').onchange = load;
      app.querySelectorAll('[data-meal]').forEach(i => i.oninput = showTotal);
      load();
      $('#saveDay').onclick = () => {
        const d = $('#dDate').value; if (!d) return toast('Choisis une date');
        const x = { ...(days[d] || {}) };
        app.querySelectorAll('[data-meal]').forEach(i => { const v = num(i.value); if (v == null) delete x[i.dataset.meal]; else x[i.dataset.meal] = v; });
        const n = $('#dNotes').value.trim(); if (n) x.notes = n; else delete x.notes;
        if (MEALS.some(([k]) => x[k] != null)) delete x.total;
        if (dayTotal(x) == null && !x.notes) return toast('Rien à enregistrer');
        days[d] = x; save(); toast('Journée enregistrée 🌸'); render();
      };
      app.querySelectorAll('tr[data-row]').forEach(tr => tr.onclick = e => {
        if (e.target.closest('[data-del]')) return;
        $('#dDate').value = tr.dataset.row; load(); $('#dayForm').scrollIntoView({ behavior: 'smooth' });
      });
      app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (confirm(`Supprimer la journée du ${fr(b.dataset.del)} ?`)) { delete days[b.dataset.del]; save(); render(); }
      });
      $('#csv').onclick = importCSV;
    },
  };
}

function poids() {
  const P = data.poids, E = entriesSorted();
  const act = poidsActuel();
  const resteTxt = () => { const r = act != null && P.goal != null ? act - P.goal : null; return r == null ? '–' : r <= 0 ? '🎉 0' : fmt(r, 1); };
  let prev = null;
  const rowsAsc = E.map(e => { const v = e.poids != null && prev != null ? e.poids - prev : null; if (e.poids != null) prev = e.poids; return { e, v }; });
  const rows = rowsAsc.reverse().map(({ e, v }) => `<tr data-id="${e.id}"><td class="plain"><b>${fr(e.date)}</b></td><td class="plain"><b>${fmt(e.poids, 1)}</b></td>
    <td class="plain ${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}">${v == null ? '–' : (v > 0 ? '+' : '') + fmt(v, 1)}</td>
    ${MESURES.map(([k]) => `<td class="plain">${fmt(e[k], 1)}</td>`).join('')}
    <td class="plain"><button class="del" data-del="${e.id}" aria-label="Supprimer">🗑️</button></td></tr>`).join('');
  return {
    title: '⚖️ Poids & mensurations', back: '#/',
    html: `<div class="stats">
      <div class="stat-card"><div class="k">Poids de départ (kg)</div><input id="pStart" inputmode="decimal" value="${saisie(poidsDepart())}" placeholder="à renseigner"></div>
      <div class="stat-card"><div class="k">Poids actuel (kg)</div><div class="v">${fmt(act, 1)}</div></div>
      <div class="stat-card"><div class="k">Objectif (kg)</div><input id="pGoal" inputmode="decimal" value="${saisie(P.goal)}" placeholder="à renseigner"></div>
      <div class="stat-card"><div class="k">Reste à perdre (kg)</div><div class="v" id="pReste">${resteTxt()}</div></div></div>
      <h2>Nouvelle mesure</h2>
      <div class="form">
        <label class="full">Date<input type="date" id="mDate" value="${today()}"></label>
        <label class="full">Poids (kg)<input inputmode="decimal" id="mPoids" placeholder="ex : 62,4"></label>
        ${MESURES.map(([k, l]) => `<label>${l} (cm)<input inputmode="decimal" data-m="${k}"></label>`).join('')}
        <button class="btn" id="saveM">Enregistrer</button>
      </div>
      <h2>Évolution</h2>
      <div class="chart"><div class="row" style="justify-content:space-between;padding:4px">
        <select id="chartSel"><option value="poids">Poids (kg)</option>${MESURES.map(([k, l]) => `<option value="${k}">${l} (cm)</option>`).join('')}</select></div>
        <div id="chartBox"></div></div>
      <h2>Historique</h2>
      ${E.length ? `<div class="scroll"><table><tr><th>Date</th><th>Poids</th><th>Variation</th>${MESURES.map(([, l]) => `<th>${l}</th>`).join('')}<th></th></tr>${rows}</table></div>` : '<div class="empty">Aucune mesure notée.</div>'}`,
    after() {
      // Mise à jour sur place : un render() effacerait la mesure en cours de saisie.
      $('#pStart').onchange = e => { P.start = num(e.target.value); save(); e.target.value = saisie(poidsDepart()); };
      $('#pGoal').onchange = e => { P.goal = num(e.target.value); save(); e.target.value = saisie(P.goal); $('#pReste').textContent = resteTxt(); draw(); };
      const sel = $('#chartSel'); sel.value = poids.chart || 'poids';
      const draw = () => { poids.chart = sel.value; $('#chartBox').innerHTML = lineChart(E, sel.value, sel.value === 'poids' ? P.goal : null); };
      sel.onchange = draw; draw();
      const loadM = () => {
        const e = P.entries.find(x => x.date === $('#mDate').value) || {};
        $('#mPoids').value = saisie(e.poids); app.querySelectorAll('[data-m]').forEach(i => { i.value = saisie(e[i.dataset.m]); });
      };
      $('#mDate').onchange = loadM; loadM();
      $('#saveM').onclick = () => {
        const d = $('#mDate').value; if (!d) return toast('Choisis une date');
        const vals = { poids: num($('#mPoids').value) };
        app.querySelectorAll('[data-m]').forEach(i => { vals[i.dataset.m] = num(i.value); });
        if (Object.values(vals).every(v => v == null)) return toast('Rien à enregistrer');
        let e = P.entries.find(x => x.date === d);
        if (!e) { e = { id: uid(), date: d }; P.entries.push(e); }
        Object.assign(e, vals); save(); toast('Mesure enregistrée 🌸'); render();
      };
      app.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = ev => {
        if (ev.target.closest('[data-del]')) return;
        $('#mDate').value = P.entries.find(x => x.id === tr.dataset.id).date; loadM();
        $('#mDate').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const e = P.entries.find(x => x.id === b.dataset.del);
        if (confirm(`Supprimer la mesure du ${fr(e.date)} ?`)) { P.entries = P.entries.filter(x => x !== e); save(); render(); }
      });
    },
  };
}

function lineChart(entries, key, goal) {
  const pts = entries.filter(e => e[key] != null).map(e => ({ t: parseISO(e.date).getTime(), v: e[key], d: e.date }));
  if (!pts.length) return '<div class="empty">Pas encore de données.</div>';
  const W = 340, H = 190, L = 38, R = 10, T = 12, B = 26;
  const vs = pts.map(p => p.v).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1) { lo -= 1; hi += 1; }
  const m = (hi - lo) * 0.1; lo -= m; hi += m;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
  const x = t => pts.length === 1 ? (L + W - R) / 2 : L + (t - t0) / (t1 - t0) * (W - L - R);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = [0, 1, 2, 3].map(i => lo + (hi - lo) * i / 3);
  let s = `<svg viewBox="0 0 ${W} ${H}" font-family="Nunito" font-size="10">`;
  ticks.forEach(v => { s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#FBE3EB"/><text x="${L - 4}" y="${y(v) + 3}" text-anchor="end" fill="#870E4F">${fmt(v, 1)}</text>`; });
  if (goal != null) s += `<line x1="${L}" x2="${W - R}" y1="${y(goal)}" y2="${y(goal)}" stroke="#F48FB0" stroke-dasharray="4 4" stroke-width="1.5"/><text x="${W - R}" y="${y(goal) - 4}" text-anchor="end" fill="#F48FB0" font-weight="700">objectif</text>`;
  s += `<polyline fill="none" stroke="#D71B5F" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => `${x(p.t)},${y(p.v)}`).join(' ')}"/>`;
  pts.forEach(p => { s += `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="3.5" fill="#fff" stroke="#D71B5F" stroke-width="2"/>`; });
  s += `<text x="${L}" y="${H - 8}" fill="#870E4F">${fr(pts[0].d)}</text>`;
  if (pts.length > 1) s += `<text x="${W - R}" y="${H - 8}" text-anchor="end" fill="#870E4F">${fr(pts[pts.length - 1].d)}</text>`;
  return s + '</svg>';
}

/* ---------- Import / export ---------- */
function pickFile(accept, cb) {
  const fp = $('#filePicker'); fp.value = ''; fp.accept = accept;
  fp.onchange = () => { const f = fp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => cb(String(r.result), f); r.readAsText(f); };
  fp.click();
}
async function exportData() {
  const name = `mon-suivi-${today()}.json`;
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importData() {
  pickFile('.json,application/json', txt => {
    let d; try { d = JSON.parse(txt); } catch { return toast('Fichier illisible'); }
    if (!d || !d.seances || !d.diet || !d.poids) return toast('Ce fichier n\'est pas une sauvegarde de l\'app');
    if (!confirm('Remplacer TOUTES les données actuelles par celles de ce fichier ?\n(Pense à faire un export avant si besoin.)')) return;
    data = d; save(); toast('Données restaurées 🌸'); render();
  });
}

function parseCSV(txt) {
  txt = txt.replace(/^\uFEFF/, '');
  const firstLine = txt.split(/\r?\n/)[0];
  const sep = [';', '\t', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
function mealOf(h) {
  h = norm(h);
  if (/petit|breakfast|fruhst/.test(h)) return 'pdj';
  if (/collation|snack|en-cas|encas|imbiss/.test(h)) return 'col';
  if (/diner|dinner|souper|abend/.test(h)) return 'din';
  if (/dejeuner|lunch|mittag/.test(h)) return 'dej';
  return null;
}
function importCSV() {
  pickFile('.csv,text/csv,text/plain', txt => {
    const rows = parseCSV(txt); if (rows.length < 2) return toast('CSV vide');
    const H = rows[0].map(norm);
    const di = H.findIndex(h => /date|jour|day|datum/.test(h));
    const ki = H.findIndex(h => /kcal|calor|energ|kalor/.test(h));
    const ti = H.findIndex(h => /repas|meal|mahlzeit|type/.test(h));
    const mealCols = H.map((h, i) => [mealOf(h), i]).filter(([m]) => m);
    if (di < 0 || (ki < 0 && !mealCols.length)) return toast('Colonnes date / calories introuvables');
    const imported = {};
    rows.slice(1).forEach(r => {
      const d = parseUserDate(r[di]); if (!d) return;
      const x = imported[d] || (imported[d] = {});
      if (mealCols.length && ti < 0) mealCols.forEach(([m, i]) => { const v = num(r[i]); if (v != null) x[m] = (x[m] || 0) + v; });
      else if (ti >= 0 && ki >= 0) { const m = mealOf(r[ti] || '') || 'col'; const v = num(r[ki]); if (v != null) x[m] = (x[m] || 0) + v; }
      else { const v = num(r[ki]); if (v != null) x.total = (x.total || 0) + v; }
    });
    const ds = Object.keys(imported).filter(d => dayTotal(imported[d]) != null);
    if (!ds.length) return toast('Aucune ligne reconnue');
    const clash = ds.filter(d => data.diet.days[d]);
    let replace = true;
    if (clash.length) replace = confirm(`${ds.length} jour(s) dans le fichier, dont ${clash.length} déjà noté(s).\nOK = remplacer ces ${clash.length} jour(s) par le CSV\nAnnuler = garder tes saisies pour ces jours-là`);
    let n = 0;
    ds.forEach(d => {
      if (data.diet.days[d] && !replace) return;
      const notes = data.diet.days[d] && data.diet.days[d].notes;
      data.diet.days[d] = { ...imported[d], ...(notes ? { notes } : {}) }; n++;
    });
    save(); toast(`${n} jour(s) importé(s) 🌸`); render();
  });
}

render();
