'use strict';

/* =========================================================
 * 菜園ノート - 家庭菜園の野菜管理アプリ
 * データはブラウザの localStorage に保存されます。
 * ========================================================= */

const STORAGE_KEY = 'saien-note-v1';

const LOG_TYPES = {
  water:     { label: '水やり',     icon: '💧' },
  fertilize: { label: '追肥',       icon: '🧪' },
  harvest:   { label: '収穫',       icon: '🧺' },
  pest:      { label: '病害虫対策', icon: '🐛' },
  prune:     { label: '剪定・誘引', icon: '✂️' },
  note:      { label: '観察メモ',   icon: '📝' },
};

const UNITS = ['個', '本', '株', 'g', 'kg', '束', '房'];

const EMOJIS = ['🍅', '🥒', '🍆', '🫑', '🌶️', '🥕', '🥔', '🍠', '🧅', '🧄', '🥬', '🥦', '🌽', '🎃', '🫛', '🍓', '🍉', '🍈', '🌿', '🌱'];

/* ---------- 連作・後作の知識データ（一般的な目安） ---------- */

// years: 同じ科を続けて植えるときにあける年数の目安（0 = 連作障害が出にくい）
const FAMILIES = {
  solanaceae:     { name: 'ナス科',     years: 4 },
  cucurbit:       { name: 'ウリ科',     years: 2 },
  legume:         { name: 'マメ科',     years: 3 },
  brassica:       { name: 'アブラナ科', years: 2 },
  allium:         { name: 'ネギ類',     years: 0 },
  apiaceae:       { name: 'セリ科',     years: 2 },
  poaceae:        { name: 'イネ科',     years: 0 },
  asteraceae:     { name: 'キク科',     years: 2 },
  amaranth:       { name: 'ヒユ科',     years: 2 },
  malvaceae:      { name: 'アオイ科',   years: 2 },
  convolvulaceae: { name: 'ヒルガオ科', years: 0 },
  rosaceae:       { name: 'バラ科',     years: 2 },
  lamiaceae:      { name: 'シソ科',     years: 1 },
};

// 前作の科 → 後作に向いている科とひとことアドバイス
const AFTER = {
  solanaceae:     { good: ['allium', 'legume', 'brassica'],   tip: 'ナス科の後は、土壌病害を抑えるネギ類や、土を肥やすマメ科が向いています。' },
  cucurbit:       { good: ['allium', 'brassica', 'legume'],   tip: 'ウリ科の後は、つる割病などを抑えるネギ類がおすすめです。' },
  legume:         { good: ['solanaceae', 'cucurbit', 'brassica'], tip: 'マメ科の後は土に窒素が残るので、果菜類や葉物がよく育ちます。' },
  brassica:       { good: ['solanaceae', 'cucurbit', 'legume'], tip: 'アブラナ科の後は、ナス科・ウリ科・マメ科など別の科に切り替えましょう。' },
  allium:         { good: ['solanaceae', 'cucurbit', 'brassica'], tip: 'ネギ類の後は土壌病害が出にくく、ナス科やウリ科を植えるのに向いています。' },
  apiaceae:       { good: ['legume', 'allium', 'brassica'],   tip: 'セリ科の後は、マメ科やネギ類が向いています。' },
  poaceae:        { good: ['legume', 'solanaceae', 'cucurbit'], tip: 'トウモロコシは残った肥料を吸ってくれる（クリーニングクロップ）ので、後作が育てやすくなります。' },
  asteraceae:     { good: ['brassica', 'legume', 'allium'],   tip: 'キク科の後は、アブラナ科やマメ科が向いています。' },
  amaranth:       { good: ['solanaceae', 'cucurbit', 'legume'], tip: 'ヒユ科の後は、果菜類やマメ科が向いています。' },
  malvaceae:      { good: ['brassica', 'allium', 'legume'],   tip: 'オクラの後は、アブラナ科やネギ類が向いています。' },
  convolvulaceae: { good: ['brassica', 'allium', 'legume'],   tip: 'サツマイモの後は、葉物やネギ類が向いています。' },
  rosaceae:       { good: ['allium', 'legume', 'brassica'],   tip: 'イチゴの後は、ネギ類やマメ科が向いています。' },
  lamiaceae:      { good: ['brassica', 'legume', 'allium'],   tip: 'シソ科の後は、アブラナ科やマメ科が向いています。' },
};

// water/fert: 水やり・追肥の間隔(日)  years: 連作であける年数  months: 植え付け・種まきの時期(中間地の目安)
const VEGETABLES = [
  { name: 'トマト',       emoji: '🍅', family: 'solanaceae', years: 4, months: [4, 5],             water: 2, fert: 14 },
  { name: 'ミニトマト',   emoji: '🍅', family: 'solanaceae', years: 3, months: [4, 5],             water: 2, fert: 14 },
  { name: 'ナス',         emoji: '🍆', family: 'solanaceae', years: 5, months: [4, 5],             water: 1, fert: 14 },
  { name: 'ピーマン',     emoji: '🫑', family: 'solanaceae', years: 4, months: [4, 5],             water: 2, fert: 14 },
  { name: 'シシトウ',     emoji: '🌶️', family: 'solanaceae', years: 4, months: [4, 5],             water: 2, fert: 14 },
  { name: 'ジャガイモ',   emoji: '🥔', family: 'solanaceae', years: 3, months: [2, 3, 8, 9],       water: 5, fert: 30 },
  { name: 'キュウリ',     emoji: '🥒', family: 'cucurbit',   years: 3, months: [4, 5, 6, 7],       water: 1, fert: 14 },
  { name: 'ゴーヤ',       emoji: '🥒', family: 'cucurbit',   years: 3, months: [4, 5],             water: 2, fert: 14 },
  { name: 'カボチャ',     emoji: '🎃', family: 'cucurbit',   years: 2, months: [4, 5],             water: 3, fert: 20 },
  { name: 'スイカ',       emoji: '🍉', family: 'cucurbit',   years: 5, months: [4, 5],             water: 3, fert: 20 },
  { name: 'エダマメ',     emoji: '🫛', family: 'legume',     years: 3, months: [4, 5, 6],          water: 2, fert: 0 },
  { name: 'インゲン',     emoji: '🫛', family: 'legume',     years: 3, months: [4, 5, 6, 7],       water: 2, fert: 20 },
  { name: 'エンドウ',     emoji: '🫛', family: 'legume',     years: 5, months: [10, 11],           water: 3, fert: 0 },
  { name: 'トウモロコシ', emoji: '🌽', family: 'poaceae',    years: 0, months: [4, 5, 6],          water: 2, fert: 20 },
  { name: 'オクラ',       emoji: '🌱', family: 'malvaceae',  years: 2, months: [5, 6],             water: 2, fert: 14 },
  { name: 'サツマイモ',   emoji: '🍠', family: 'convolvulaceae', years: 0, months: [5, 6],         water: 7, fert: 0 },
  { name: 'ニンジン',     emoji: '🥕', family: 'apiaceae',   years: 2, months: [3, 4, 7, 8],       water: 3, fert: 30 },
  { name: 'ダイコン',     emoji: '🥬', family: 'brassica',   years: 2, months: [3, 4, 8, 9],       water: 3, fert: 20 },
  { name: 'キャベツ',     emoji: '🥬', family: 'brassica',   years: 2, months: [3, 4, 8, 9],       water: 3, fert: 20 },
  { name: 'ブロッコリー', emoji: '🥦', family: 'brassica',   years: 2, months: [3, 8, 9],          water: 3, fert: 20 },
  { name: 'コマツナ',     emoji: '🥬', family: 'brassica',   years: 1, months: [3, 4, 5, 6, 7, 8, 9, 10], water: 2, fert: 0 },
  { name: 'レタス',       emoji: '🥬', family: 'asteraceae', years: 2, months: [3, 4, 8, 9],       water: 2, fert: 20 },
  { name: 'ホウレンソウ', emoji: '🥬', family: 'amaranth',   years: 2, months: [3, 4, 9, 10],      water: 2, fert: 20 },
  { name: 'タマネギ',     emoji: '🧅', family: 'allium',     years: 0, months: [11],               water: 5, fert: 30 },
  { name: 'ニンニク',     emoji: '🧄', family: 'allium',     years: 1, months: [9, 10],            water: 5, fert: 30 },
  { name: 'ネギ',         emoji: '🌱', family: 'allium',     years: 1, months: [3, 4, 5, 6, 7],    water: 3, fert: 30 },
  { name: 'イチゴ',       emoji: '🍓', family: 'rosaceae',   years: 2, months: [10, 11],           water: 2, fert: 30 },
  { name: 'バジル',       emoji: '🌿', family: 'lamiaceae',  years: 2, months: [4, 5, 6],          water: 1, fert: 14 },
  { name: 'シソ',         emoji: '🌿', family: 'lamiaceae',  years: 1, months: [4, 5, 6],          water: 1, fert: 20 },
];

const PLOT_TYPES = { bed: '畝・花壇', planter: 'プランター', pot: '鉢', other: 'その他' };
const PLOT_COLORS = ['#d7b98e', '#a5d6a7', '#90caf9', '#ffcc80', '#ce93d8', '#f48fb1', '#b0bec5'];
const GRID_LIMIT = { cols: 16, rows: 30 };

/* ---------------- データ ---------------- */

let state = loadState();

function normalize(d) {
  return {
    plants: d.plants,
    logs: d.logs,
    plots: Array.isArray(d.plots) ? d.plots : [],
    garden: d.garden && d.garden.cols && d.garden.rows ? d.garden : { cols: 8, rows: 10 },
  };
}

function loadState() {
  try {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (isValidData(d)) return normalize(d);
  } catch (_) { /* 壊れたデータは無視 */ }
  return normalize({ plants: [], logs: [] });
}

function isValidData(d) {
  return d && Array.isArray(d.plants) && Array.isArray(d.logs);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    alert('保存に失敗しました。ストレージの空き容量を確認してください。');
  }
}

const findPlant = (id) => state.plants.find((p) => p.id === id);
const findLog = (id) => state.logs.find((l) => l.id === id);
const findPlot = (id) => state.plots.find((p) => p.id === id);
const plantsInPlot = (plotId) => state.plants.filter((p) => p.plotId === plotId);
const getVeg = (name) => VEGETABLES.find((v) => v.name === name);
const getFamily = (p) => p.family || getVeg(p.name)?.family || '';
const familyName = (f) => FAMILIES[f]?.name || '科不明';

/* ---------------- ユーティリティ ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toInt = (v) => Math.max(0, parseInt(v, 10) || 0);

function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const today = () => toISO(new Date());
function parseISO(s) {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const addDays = (s, n) => new Date(parseISO(s) + n * 86400000).toISOString().slice(0, 10);

function fmtDate(s, withYear = false) {
  const [y, m, d] = s.split('-').map(Number);
  const wd = '日月火水木金土'[new Date(y, m - 1, d).getDay()];
  return `${withYear ? y + '/' : ''}${m}/${d}(${wd})`;
}
const fmtYM = (s) => { const [y, m] = s.split('-').map(Number); return `${y}年${m}月`; };

function relDay(s) {
  const n = daysBetween(s, today());
  if (n === 0) return '今日';
  if (n === 1) return '昨日';
  if (n > 0) return `${n}日前`;
  return `${-n}日後`;
}

/** [3,4,5,8,9] → "3〜5・8〜9月" */
function fmtMonths(months) {
  const parts = [];
  let start = months[0];
  for (let i = 1; i <= months.length; i++) {
    if (months[i] !== months[i - 1] + 1) {
      parts.push(start === months[i - 1] ? `${start}` : `${start}〜${months[i - 1]}`);
      start = months[i];
    }
  }
  return parts.join('・') + '月';
}

const byDateDesc = (a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0);

function lastLogDate(plantId, type) {
  let max = null;
  for (const l of state.logs) {
    if (l.plantId === plantId && l.type === type && (!max || l.date > max)) max = l.date;
  }
  return max;
}

/** 水やり/追肥の次回予定。overdue >= 0 なら今日やるべき */
function dueInfo(p, type) {
  const interval = type === 'water' ? p.waterInterval : p.fertInterval;
  if (!interval) return null;
  const last = lastLogDate(p.id, type);
  const next = addDays(last || p.plantedAt, interval);
  return { last, next, interval, overdue: daysBetween(next, today()) };
}

function harvestTotals(logs) {
  const map = new Map(); // plantId -> { unit: sum }
  for (const l of logs) {
    if (l.type !== 'harvest') continue;
    const t = map.get(l.plantId) || {};
    const unit = l.unit || '個';
    t[unit] = (t[unit] || 0) + (Number(l.amount) || 0);
    map.set(l.plantId, t);
  }
  return map;
}
const fmtTotals = (t) => Object.entries(t || {}).filter(([, v]) => v > 0).map(([u, v]) => `${Math.round(v * 100) / 100}${u}`).join(' · ') || '-';

/* ---------------- 連作チェック ---------------- */

/** 栽培の終わり（栽培中なら今日） */
const cropEnd = (p) => (p.status === 'finished' ? (p.finishedAt || p.plantedAt) : today());

/** 連作であける年数（野菜ごとの値があればそれ、なければ科の値） */
function rotationYears(name, family) {
  const v = getVeg(name);
  if (v && (!family || v.family === family)) return v.years;
  return FAMILIES[family]?.years ?? 0;
}

/**
 * 区画で同じ科を育てた履歴のうち、まだ間隔があいていないものを返す。
 * start を指定すると「その日に植える場合」として判定（同時期に育てている株は連作ではないので除外）。
 */
function rotationConflicts(plotId, family, years, { excludeId, start } = {}) {
  if (!plotId || !family || !years) return [];
  const base = start || today();
  return plantsInPlot(plotId)
    .filter((p) => p.id !== excludeId && getFamily(p) === family)
    .filter((p) => !start || (p.status === 'finished' && cropEnd(p) <= start))
    .map((p) => {
      const until = addDays(cropEnd(p), Math.round(years * 365));
      return { p, until, remain: daysBetween(base, until) };
    })
    .filter((c) => c.remain > 0)
    .sort((a, b) => b.remain - a.remain);
}

/** 区画の次の作付けアドバイス */
function plotAdvice(plot) {
  const hist = plantsInPlot(plot.id)
    .sort((a, b) => cropEnd(b).localeCompare(cropEnd(a)) || b.plantedAt.localeCompare(a.plantedAt));
  const prev = hist[0] || null;
  const prevFam = prev ? getFamily(prev) : '';
  const month = new Date().getMonth() + 1;
  const ng = [];
  const ok = [];

  for (const v of VEGETABLES) {
    const c = rotationConflicts(plot.id, v.family, v.years)[0];
    if (c) { ng.push({ v, c }); continue; }
    const wait = Math.min(...v.months.map((m) => (m - month + 12) % 12));
    const goodAfter = !!(prevFam && AFTER[prevFam]?.good.includes(v.family));
    const score = (goodAfter ? 3 : 0) + (wait === 0 ? 2 : wait <= 2 ? 1 : 0);
    ok.push({ v, wait, goodAfter, score });
  }
  ok.sort((a, b) => b.score - a.score || a.wait - b.wait);
  return { hist, prev, prevFam, ng, ok };
}

/* ---------------- 画面描画 ---------------- */

const ui = { plantTab: 'growing', logFilter: 'all', mapEdit: false, mapSel: null, resizeId: null };

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function route() {
  const [view = 'home', id] = location.hash.replace(/^#\/?/, '').split('/');
  const main = $('#main');
  let title = '菜園ノート';
  let html;

  if (view !== 'map') Object.assign(ui, { mapEdit: false, mapSel: null, resizeId: null });

  switch (view) {
    case 'plants':   title = '野菜一覧'; html = viewPlants(); break;
    case 'plant': {
      const p = findPlant(id);
      if (!p) { location.hash = '#/plants'; return; }
      title = p.name; html = viewPlantDetail(p); break;
    }
    case 'map':      title = '畑マップ'; html = viewMap(); break;
    case 'plot': {
      const pl = findPlot(id);
      if (!pl) { location.hash = '#/map'; return; }
      title = pl.name; html = viewPlot(pl); break;
    }
    case 'logs':     title = '作業記録'; html = viewLogs(); break;
    case 'settings': title = '設定'; html = viewSettings(); break;
    default:         html = viewHome();
  }

  $('#title').textContent = title;
  $('#backBtn').hidden = !(view === 'plant' || view === 'plot');
  const tab = { plant: 'plants', plot: 'map' }[view] || (['plants', 'map', 'logs', 'settings'].includes(view) ? view : 'home');
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  main.innerHTML = html;
}

const render = route;

/* ---- ホーム ---- */
function viewHome() {
  const t = today();
  const growing = state.plants.filter((p) => p.status !== 'finished');

  if (state.plants.length === 0) {
    return `
      <div class="empty">
        <div class="big">🌱</div>
        <p>まだ野菜が登録されていません。<br>育てている野菜を登録してみましょう。</p>
        <button class="btn primary" data-action="add-plant">＋ 野菜を登録する</button>
        <p class="hint" style="margin-top:16px">畑やプランターの配置は「🗺️ マップ」タブで登録できます</p>
      </div>`;
  }

  const tasks = [];
  for (const p of growing) {
    for (const type of ['water', 'fertilize']) {
      const d = dueInfo(p, type);
      if (d && d.overdue >= 0) tasks.push({ p, type, d });
    }
  }
  tasks.sort((a, b) => b.d.overdue - a.d.overdue);

  const month = t.slice(0, 7);
  const harvestThisMonth = state.logs.filter((l) => l.type === 'harvest' && l.date.startsWith(month)).length;
  const todayLogs = state.logs.filter((l) => l.date === t).sort(byDateDesc);

  const taskHtml = tasks.length
    ? `<div class="list">${tasks.map(({ p, type, d }) => {
        const info = LOG_TYPES[type];
        const badge = d.overdue > 0
          ? `<span class="badge ${d.overdue >= 2 ? 'danger' : 'warn'}">${d.overdue}日超過</span>`
          : `<span class="badge ${type === 'water' ? 'water' : ''}">今日</span>`;
        const last = d.last ? `前回 ${relDay(d.last)}` : '記録なし';
        return `
          <div class="row">
            <a class="emoji" href="#/plant/${p.id}" style="text-decoration:none">${esc(p.emoji)}</a>
            <div class="body">
              <div class="name">${info.icon} ${esc(p.name)}の${info.label} ${badge}</div>
              <div class="sub">${last} ・ ${d.interval}日ごと</div>
            </div>
            <button class="btn small primary" data-action="quick-log" data-id="${p.id}" data-type="${type}">完了</button>
          </div>`;
      }).join('')}</div>`
    : `<div class="card" style="text-align:center">🎉 今日の作業はすべて完了です</div>`;

  const todayHtml = todayLogs.length
    ? `<div class="list">${todayLogs.map((l) => logRow(l)).join('')}</div>`
    : `<div class="card" style="color:var(--muted);font-size:14px">まだ記録はありません。下の＋ボタンから記録できます。</div>`;

  return `
    <div class="stats">
      <div class="stat"><b>${growing.length}</b><small>育成中</small></div>
      <div class="stat"><b>${tasks.length}</b><small>今日の作業</small></div>
      <div class="stat"><b>${harvestThisMonth}</b><small>今月の収穫</small></div>
    </div>
    <div class="section-title">📋 今日やること（${fmtDate(t)}）</div>
    ${taskHtml}
    <div class="section-title">✅ 今日の記録</div>
    ${todayHtml}
    <button class="fab" data-action="add-log" aria-label="記録を追加">＋</button>`;
}

/* ---- 野菜一覧 ---- */
function viewPlants() {
  const list = state.plants
    .filter((p) => (ui.plantTab === 'finished') === (p.status === 'finished'))
    .sort((a, b) => b.plantedAt.localeCompare(a.plantedAt));
  const countG = state.plants.filter((p) => p.status !== 'finished').length;
  const countF = state.plants.length - countG;

  const rows = list.map((p) => {
    const days = daysBetween(p.plantedAt, today()) + 1;
    let badge = '';
    if (p.status === 'finished') {
      badge = `<span class="badge gray">終了</span>`;
    } else {
      const w = dueInfo(p, 'water');
      if (w && w.overdue >= 0) badge = `<span class="badge water">💧水やり</span>`;
    }
    const where = findPlot(p.plotId)?.name || p.location;
    const sub = [p.variety, where, p.status === 'finished' ? fmtDate(p.plantedAt, true) + '〜' : `${days}日目`].filter(Boolean).map(esc).join(' ・ ');
    return `
      <a class="row" href="#/plant/${p.id}">
        <div class="emoji">${esc(p.emoji)}</div>
        <div class="body"><div class="name">${esc(p.name)} ${badge}</div><div class="sub">${sub}</div></div>
        <div class="chev">›</div>
      </a>`;
  }).join('');

  return `
    <div class="segment">
      <button class="${ui.plantTab === 'growing' ? 'active' : ''}" data-action="plant-tab" data-tab="growing">育成中 (${countG})</button>
      <button class="${ui.plantTab === 'finished' ? 'active' : ''}" data-action="plant-tab" data-tab="finished">栽培終了 (${countF})</button>
    </div>
    ${rows ? `<div class="list">${rows}</div>` : `<div class="empty"><div class="big">🪴</div><p>${ui.plantTab === 'growing' ? '育成中の野菜はありません' : '栽培終了した野菜はありません'}</p></div>`}
    <button class="fab" data-action="add-plant" aria-label="野菜を追加">＋</button>`;
}

/* ---- 野菜詳細 ---- */
function viewPlantDetail(p) {
  const logs = state.logs.filter((l) => l.plantId === p.id).sort(byDateDesc);
  const days = daysBetween(p.plantedAt, today()) + 1;
  const total = harvestTotals(logs).get(p.id);
  const w = dueInfo(p, 'water');
  const f = dueInfo(p, 'fertilize');
  const nextText = (d) => !d ? '管理しない' : d.overdue >= 0 ? (d.overdue === 0 ? '今日' : `${d.overdue}日超過`) : `${fmtDate(d.next)}`;
  const finished = p.status === 'finished';
  const plot = findPlot(p.plotId);
  const fam = getFamily(p);
  const years = rotationYears(p.name, fam);
  const famText = fam ? `${familyName(fam)}（${years ? `連作は${years}年あける` : '連作OK'}）` : '-';

  return `
    <div class="hero">
      <div class="emoji">${esc(p.emoji)}</div>
      <h2>${esc(p.name)} ${finished ? '<span class="badge gray">終了</span>' : ''}</h2>
      <p>${[p.variety, p.location].filter(Boolean).map(esc).join(' ・ ')}</p>
    </div>

    ${finished ? '' : `
    <div class="quick-actions">
      <button data-action="quick-log" data-id="${p.id}" data-type="water"><span>💧</span>水やり</button>
      <button data-action="quick-log" data-id="${p.id}" data-type="fertilize"><span>🧪</span>追肥</button>
      <button data-action="add-log" data-id="${p.id}" data-type="harvest"><span>🧺</span>収穫</button>
      <button data-action="add-log" data-id="${p.id}" data-type="note"><span>📝</span>記録</button>
    </div>`}

    <div class="section-title">基本情報</div>
    <div class="card">
      <div class="info-grid">
        <div><small>${p.method === 'seed' ? '種まき日' : '植え付け日'}</small><b>${fmtDate(p.plantedAt, true)}</b></div>
        <div><small>${finished ? '栽培終了日' : '経過日数'}</small><b>${finished ? (p.finishedAt ? fmtDate(p.finishedAt, true) : '-') : days > 0 ? days + '日目' : 'これから'}</b></div>
        <div><small>区画</small><b>${plot ? `<a href="#/plot/${plot.id}" class="link">${esc(plot.name)} ›</a>` : '未設定'}</b></div>
        <div><small>収穫合計</small><b>${fmtTotals(total)}</b></div>
        <div style="grid-column:1/-1"><small>分類</small><b>${famText}</b></div>
        ${finished ? '' : `
        <div><small>💧 次の水やり (${p.waterInterval ? p.waterInterval + '日毎' : '-'})</small><b>${nextText(w)}</b></div>
        <div><small>🧪 次の追肥 (${p.fertInterval ? p.fertInterval + '日毎' : '-'})</small><b>${nextText(f)}</b></div>`}
      </div>
      ${p.memo ? `<div class="memo">${esc(p.memo)}</div>` : ''}
      <div class="btn-row">
        <button class="btn small" data-action="edit-plant" data-id="${p.id}">✏️ 編集</button>
        <button class="btn small" data-action="toggle-finish" data-id="${p.id}">${finished ? '↩️ 栽培再開' : '🏁 栽培終了'}</button>
      </div>
    </div>

    <div class="section-title">作業履歴（${logs.length}件）</div>
    ${logs.length ? groupByDate(logs, false) : '<div class="card" style="color:var(--muted);font-size:14px">まだ記録はありません</div>'}

    <div class="btn-row" style="margin-top:32px">
      <button class="btn danger" data-action="delete-plant" data-id="${p.id}">🗑 この野菜を削除</button>
    </div>`;
}

/* ---- 畑マップ ---- */
function viewMap() {
  const g = state.garden;
  const edit = ui.mapEdit;
  const sel = ui.mapSel;

  if (!state.plots.length && !edit) {
    return `
      <div class="empty">
        <div class="big">🗺️</div>
        <p>畑やプランターの配置を登録すると、<br>どこに何を植えたかひと目でわかります。<br>連作チェックやおすすめ野菜も表示されます。</p>
        <button class="btn primary" data-action="map-edit">＋ 区画を作成する</button>
      </div>`;
  }

  let cells = '';
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      const on = sel && sel.x === x && sel.y === y;
      cells += `<div class="cell${on ? ' sel' : ''}" data-action="cell" data-x="${x}" data-y="${y}" style="grid-area:${y + 1}/${x + 1}"></div>`;
    }
  }

  const plots = state.plots.map((pl) => {
    const growing = plantsInPlot(pl.id).filter((p) => p.status !== 'finished');
    const thirsty = growing.some((p) => { const d = dueInfo(p, 'water'); return d && d.overdue >= 0; });
    const emojis = growing.map((p) => esc(p.emoji)).join('');
    return `
      <div class="plot${ui.resizeId === pl.id ? ' resizing' : ''}" data-action="plot" data-id="${pl.id}"
           style="grid-area:${pl.y + 1}/${pl.x + 1}/span ${pl.h}/span ${pl.w};background:${esc(pl.color)}">
        <div class="plot-name">${esc(pl.name)}</div>
        <div class="plot-emojis">${emojis || '<span class="plot-empty">空き</span>'}</div>
        ${thirsty ? '<span class="plot-water">💧</span>' : ''}
      </div>`;
  }).join('');

  let banner = '';
  if (edit) {
    const target = ui.resizeId ? findPlot(ui.resizeId) : null;
    const msg = sel
      ? 'もう1か所（反対側の角）をタップしてください。同じマスなら1マスの区画になります。'
      : target
        ? `「${esc(target.name)}」の新しい範囲の角を2か所タップしてください。`
        : '空いているマスを2か所（角と角）タップして区画を作ります。区画をタップすると編集できます。';
    banner = `<div class="banner"><span>${msg}</span>${sel || target ? '<button class="btn small" data-action="map-cancel">取消</button>' : ''}</div>`;
  }

  const tools = edit
    ? `<div class="map-tools">
         <div class="stepper">横<button data-action="grid" data-dim="cols" data-d="-1" aria-label="横を減らす">−</button><b>${g.cols}</b><button data-action="grid" data-dim="cols" data-d="1" aria-label="横を増やす">＋</button></div>
         <div class="stepper">縦<button data-action="grid" data-dim="rows" data-d="-1" aria-label="縦を減らす">−</button><b>${g.rows}</b><button data-action="grid" data-dim="rows" data-d="1" aria-label="縦を増やす">＋</button></div>
         <span class="spacer"></span>
         <button class="btn small primary" data-action="map-edit">完了</button>
       </div>`
    : `<div class="map-tools">
         <span class="hint">区画をタップすると詳細・おすすめを表示</span>
         <span class="spacer"></span>
         <button class="btn small" data-action="map-edit">✏️ 編集</button>
       </div>`;

  const list = state.plots.length
    ? `<div class="section-title">区画一覧</div><div class="list">${state.plots.map((pl) => {
        const growing = plantsInPlot(pl.id).filter((p) => p.status !== 'finished');
        return `<a class="row" href="#/plot/${pl.id}">
          <span class="swatch" style="background:${esc(pl.color)}"></span>
          <div class="body"><div class="name">${esc(pl.name)}</div>
          <div class="sub">${growing.length ? growing.map((p) => esc(p.emoji + p.name)).join('、') : '空き'}</div></div>
          <div class="chev">›</div></a>`;
      }).join('')}</div>`
    : '';

  return `
    ${tools}
    ${banner}
    <div class="garden${edit ? ' edit' : ''}" style="--cols:${g.cols};--rows:${g.rows}">${cells}${plots}</div>
    ${edit ? '' : list}`;
}

/* ---- 区画詳細 ---- */
function viewPlot(pl) {
  const all = plantsInPlot(pl.id);
  const growing = all.filter((p) => p.status !== 'finished');
  const hist = [...all].sort((a, b) => b.plantedAt.localeCompare(a.plantedAt));

  const plantRow = (p, period) => `
    <a class="row" href="#/plant/${p.id}">
      <div class="emoji">${esc(p.emoji)}</div>
      <div class="body"><div class="name">${esc(p.name)} <span class="badge gray">${familyName(getFamily(p))}</span></div>
      <div class="sub">${period}</div></div>
      <div class="chev">›</div>
    </a>`;

  return `
    <div class="plot-head card">
      <span class="swatch big" style="background:${esc(pl.color)}"></span>
      <div class="body">
        <div class="name">${esc(pl.name)}</div>
        <div class="sub">${PLOT_TYPES[pl.type] || ''} ・ ${pl.w}×${pl.h}マス</div>
      </div>
      <button class="btn small" data-action="edit-plot" data-id="${pl.id}">✏️ 編集</button>
    </div>
    ${pl.memo ? `<div class="card memo-card">${esc(pl.memo)}</div>` : ''}

    <div class="section-title">🌱 いま育てている野菜</div>
    ${growing.length
      ? `<div class="list">${growing.map((p) => plantRow(p, `${fmtDate(p.plantedAt, true)}〜 ・ ${daysBetween(p.plantedAt, today()) + 1}日目`)).join('')}</div>`
      : '<div class="card" style="color:var(--muted);font-size:14px">いまは空いています</div>'}
    <div class="btn-row"><button class="btn primary" data-action="add-plant" data-plot="${pl.id}">＋ この区画に植える</button></div>

    <div class="section-title">🔄 次に植える野菜（連作チェック）</div>
    ${adviceHtml(pl)}

    <div class="section-title">📜 栽培履歴（${hist.length}件）</div>
    ${hist.length
      ? `<div class="list">${hist.map((p) => plantRow(p, p.status === 'finished'
          ? `${fmtDate(p.plantedAt, true)} 〜 ${p.finishedAt ? fmtDate(p.finishedAt, true) : ''}`
          : `${fmtDate(p.plantedAt, true)} 〜 栽培中`)).join('')}</div>`
      : '<div class="card" style="color:var(--muted);font-size:14px">まだ履歴はありません</div>'}
    <div class="btn-row"><button class="btn" data-action="add-past" data-plot="${pl.id}">＋ 過去の栽培を登録</button></div>
    <p class="hint">アプリを使い始める前に植えていた野菜も登録すると、連作チェックが正確になります。</p>`;
}

function adviceHtml(pl, compact = false) {
  const a = plotAdvice(pl);

  const prevHtml = a.prev
    ? `<div class="card">
        <div><small class="muted">${a.prev.status === 'finished' ? '前作' : '現在'}</small> <b>${esc(a.prev.emoji + ' ' + a.prev.name)}</b>（${familyName(a.prevFam)}）
        <span class="badge gray">${a.prev.status === 'finished' ? `${fmtYM(cropEnd(a.prev))}に終了` : '栽培中'}</span></div>
        ${AFTER[a.prevFam] ? `<p class="hint" style="margin:6px 0 0">💡 ${AFTER[a.prevFam].tip}</p>` : ''}
      </div>`
    : `<div class="card hint" style="margin:0">この区画の栽培履歴はまだありません。連作の心配はないので、植え時の野菜から選びましょう。</div>`;

  const okRow = ({ v, wait, goodAfter }) => `
    <div class="row">
      <div class="emoji">${v.emoji}</div>
      <div class="body">
        <div class="name">${v.name}
          ${goodAfter ? '<span class="badge">◎ 後作向き</span>' : ''}
          ${wait === 0 ? '<span class="badge water">今が植え時</span>' : wait <= 2 ? `<span class="badge warn">${wait}か月後</span>` : ''}
        </div>
        <div class="sub">${familyName(v.family)} ・ 植え時 ${fmtMonths(v.months)}</div>
      </div>
    </div>`;
  const top = a.ok.slice(0, compact ? 5 : 6);
  const rest = compact ? [] : a.ok.slice(6);

  const byFam = new Map();
  for (const x of a.ng) {
    if (!byFam.has(x.v.family)) byFam.set(x.v.family, []);
    byFam.get(x.v.family).push(x);
  }
  const ngHtml = byFam.size
    ? `<div class="list">${[...byFam].map(([fam, items]) => {
        const src = items[0].c.p;
        return `
          <div class="row ng">
            <div class="emoji">🚫</div>
            <div class="body">
              <div class="name">${familyName(fam)} <span class="badge danger">連作注意</span></div>
              <div class="reason">${src.status === 'finished'
                ? `${esc(src.emoji + src.name)}を${fmtYM(cropEnd(src))}まで育てたため`
                : `${esc(src.emoji + src.name)}を栽培中のため（収穫後から数えます）`}</div>
              ${compact
                ? `<div class="sub">${items.map((x) => x.v.name).join('、')}</div>`
                : `<div class="ng-list">${items.map((x) => `<span>${x.v.emoji}${x.v.name} <small>${fmtYM(x.c.until)}以降OK</small></span>`).join('')}</div>`}
            </div>
          </div>`;
      }).join('')}</div>`
    : `<div class="card" style="color:var(--muted);font-size:14px">連作で避けるべき野菜はありません 👍</div>`;

  return `
    ${prevHtml}
    <div class="sub-title">✅ おすすめの野菜</div>
    <div class="list">${top.map(okRow).join('')}</div>
    ${rest.length ? `<details><summary>ほかに植えられる野菜（${rest.length}）</summary><div class="list">${rest.map(okRow).join('')}</div></details>` : ''}
    <div class="sub-title">⚠️ 避けたい野菜（連作障害）</div>
    ${ngHtml}
    <p class="hint">※ 連作の間隔・植え時は中間地の一般的な目安です。品種・地域・接ぎ木苗かどうかで変わります。</p>`;
}

/* ---- 作業記録 ---- */
function viewLogs() {
  const year = today().slice(0, 4);
  const yearLogs = state.logs.filter((l) => l.date.startsWith(year));
  const totals = harvestTotals(yearLogs);
  const logs = state.logs
    .filter((l) => ui.logFilter === 'all' || l.type === ui.logFilter)
    .sort(byDateDesc)
    .slice(0, 300);

  const harvestHtml = totals.size
    ? `<div class="list">${[...totals].map(([pid, t]) => {
        const p = findPlant(pid);
        return `<div class="row"><div class="emoji">${esc(p ? p.emoji : '❓')}</div><div class="body"><div class="name">${esc(p ? p.name : '削除済み')}</div></div><b>${fmtTotals(t)}</b></div>`;
      }).join('')}</div>`
    : `<div class="card" style="color:var(--muted);font-size:14px">今年の収穫記録はまだありません</div>`;

  const chips = [['all', 'すべて'], ...Object.entries(LOG_TYPES).map(([k, v]) => [k, `${v.icon} ${v.label}`])]
    .map(([k, label]) => `<button class="chip ${ui.logFilter === k ? 'active' : ''}" data-action="log-filter" data-filter="${k}">${label}</button>`)
    .join('');

  return `
    <div class="section-title">🧺 ${year}年の収穫量</div>
    ${harvestHtml}
    <div class="section-title">📒 履歴</div>
    <div class="chips">${chips}</div>
    ${logs.length ? groupByDate(logs, true) : '<div class="empty"><div class="big">📒</div><p>記録がありません</p></div>'}
    <button class="fab" data-action="add-log" aria-label="記録を追加">＋</button>`;
}

function groupByDate(logs, showPlant) {
  let html = '';
  let cur = null;
  for (const l of logs) {
    if (l.date !== cur) {
      if (cur !== null) html += '</div>';
      cur = l.date;
      html += `<div class="date-head">${fmtDate(l.date, true)} ・ ${relDay(l.date)}</div><div class="list">`;
    }
    html += logRow(l, showPlant);
  }
  return html + (cur !== null ? '</div>' : '');
}

function logRow(l, showPlant = true) {
  const t = LOG_TYPES[l.type] || LOG_TYPES.note;
  const p = findPlant(l.plantId);
  const amount = l.type === 'harvest' && l.amount ? ` <span class="badge">${esc(l.amount)}${esc(l.unit || '')}</span>` : '';
  const title = showPlant ? `${esc(p ? p.emoji + ' ' + p.name : '削除済み')} ・ ${t.label}` : t.label;
  return `
    <div class="row tap" data-action="edit-log" data-id="${l.id}" style="cursor:pointer">
      <div class="emoji" style="font-size:24px">${t.icon}</div>
      <div class="body">
        <div class="name">${title}${amount}</div>
        ${l.memo ? `<div class="log-memo">${esc(l.memo)}</div>` : ''}
      </div>
    </div>`;
}

/* ---- 設定 ---- */
function viewSettings() {
  const size = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
  return `
    <div class="section-title">データ</div>
    <div class="card">
      <p style="margin:0 0 8px">野菜 ${state.plants.length}件 ・ 区画 ${state.plots.length}件 ・ 記録 ${state.logs.length}件（${(size / 1024).toFixed(1)} KB）</p>
      <p class="hint">データはこの端末のブラウザ内に保存されています。機種変更やブラウザのデータ削除に備えて、定期的にバックアップしてください。</p>
      <div class="btn-row"><button class="btn" data-action="export">⬇️ バックアップ</button>
      <button class="btn" data-action="import">⬆️ 復元</button></div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </div>
    <div class="section-title">危険な操作</div>
    <div class="card">
      <button class="btn danger block" data-action="reset">🗑 すべてのデータを削除</button>
    </div>
    <div class="section-title">このアプリについて</div>
    <div class="card" style="font-size:14px">
      <p style="margin:0">🌱 菜園ノート</p>
      <p class="hint">ブラウザの「ホーム画面に追加」でアプリのように使えます。水やり・追肥の間隔、連作であける年数、植え時は一般的な目安なので、天候や地域・生育に合わせて調整してください。</p>
    </div>`;
}

/* ---------------- フォーム（ボトムシート） ---------------- */

const sheet = $('#sheet');

function openSheet(html) {
  sheet.innerHTML = html;
  if (!sheet.open) sheet.showModal();
}
function closeSheet() {
  sheet.close();
}
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); }); // 背景タップで閉じる

const radioGroup = (name, items, checked, cls = '') => `
  <div class="pick ${cls}">${items.map(([value, label, style], i) => `
    <input type="radio" name="${name}" id="${name}-${i}" value="${esc(value)}" ${value === checked ? 'checked' : ''}>
    <label for="${name}-${i}" ${style ? `style="${style}"` : ''}>${label}</label>`).join('')}
  </div>`;

function plantForm(p, opts = {}) {
  const isEdit = !!p;
  const past = !isEdit && !!opts.past;
  p = p || {
    name: '', emoji: '🌱', family: '', variety: '', location: '', plotId: opts.plotId || '',
    plantedAt: past ? '' : today(), finishedAt: '', status: past ? 'finished' : 'growing',
    method: 'seedling', waterInterval: 2, fertInterval: 14, memo: '',
  };
  const finished = p.status === 'finished';
  const family = getFamily(p);
  const presetOptions = VEGETABLES.map((x, i) => `<option value="${i}">${x.emoji} ${x.name}</option>`).join('');
  const plotOptions = ['<option value="">未設定</option>', ...state.plots.map((pl) => `<option value="${pl.id}" ${pl.id === p.plotId ? 'selected' : ''}>${esc(pl.name)}</option>`)].join('');
  const famOptions = ['<option value="">わからない</option>', ...Object.entries(FAMILIES).map(([k, f]) => `<option value="${k}" ${k === family ? 'selected' : ''}>${f.name}</option>`)].join('');
  const title = isEdit ? '野菜を編集' : past ? '過去の栽培を登録' : '野菜を登録';

  openSheet(`
    <form data-form="plant" data-id="${isEdit ? p.id : ''}" autocomplete="off">
      <h3>${title} <button type="button" class="close" data-action="close">✕</button></h3>
      ${isEdit ? '' : `
      <div class="field">
        <label for="preset">よく育てる野菜から選ぶ</label>
        <select id="preset" data-change="preset"><option value="">選択してください</option>${presetOptions}</select>
        <div class="hint">選ぶと名前・アイコン・分類・水やり/追肥の目安が入力されます</div>
      </div>`}
      <div class="field"><label for="f-name">名前 *</label><input id="f-name" name="name" required maxlength="30" value="${esc(p.name)}" placeholder="例：ミニトマト"></div>
      <div class="field"><span class="label">アイコン</span>${radioGroup('emoji', EMOJIS.map((e) => [e, e]), p.emoji, 'emoji')}</div>
      <div class="field-row">
        <div class="field"><label for="f-family">分類（科）</label><select id="f-family" name="family">${famOptions}</select></div>
        <div class="field"><label for="f-plot">区画</label><select id="f-plot" name="plotId">${plotOptions}</select></div>
      </div>
      ${state.plots.length ? '' : '<div class="hint" style="margin:-8px 0 14px">「🗺️ マップ」で区画を作るとここで選べます</div>'}
      <div id="rotWarn" class="note" hidden></div>
      <div class="field-row">
        <div class="field"><label for="f-variety">品種</label><input id="f-variety" name="variety" maxlength="30" value="${esc(p.variety)}" placeholder="例：アイコ"></div>
        <div class="field"><label for="f-location">位置メモ</label><input id="f-location" name="location" maxlength="30" value="${esc(p.location)}" placeholder="例：東側の2株"></div>
      </div>
      <div class="field"><span class="label">スタート方法</span>${radioGroup('method', [['seedling', '🪴 苗から'], ['seed', '🌰 種から']], p.method)}</div>
      <div class="field-row">
        <div class="field"><label for="f-date">植え付け日／種まき日</label><input id="f-date" type="date" name="plantedAt" required value="${esc(p.plantedAt)}"></div>
        ${finished ? `<div class="field"><label for="f-end">栽培終了日</label><input id="f-end" type="date" name="finishedAt" required value="${esc(p.finishedAt || '')}" max="${today()}"></div>` : ''}
      </div>
      ${finished ? '' : `
      <div class="field-row">
        <div class="field"><label for="f-water">💧 水やり間隔(日)</label><input id="f-water" type="number" inputmode="numeric" min="0" max="60" name="waterInterval" value="${p.waterInterval}"></div>
        <div class="field"><label for="f-fert">🧪 追肥間隔(日)</label><input id="f-fert" type="number" inputmode="numeric" min="0" max="120" name="fertInterval" value="${p.fertInterval}"></div>
      </div>
      <div class="hint" style="margin:-8px 0 14px">0 にするとリマインドしません</div>`}
      <div class="field"><label for="f-memo">メモ</label><textarea id="f-memo" name="memo" maxlength="1000" placeholder="購入店、肥料の種類など">${esc(p.memo)}</textarea></div>
      <button class="btn primary block" type="submit">${isEdit ? '保存する' : '登録する'}</button>
    </form>`);
  updateRotWarn($('form[data-form="plant"]', sheet));
}

/** 野菜フォームで、選んだ区画に植えると連作になるかを表示 */
function updateRotWarn(f) {
  const box = $('#rotWarn', f);
  if (!box) return;
  const plotId = f.elements['plotId'].value;
  const family = f.elements['family'].value;
  const name = f.elements['name'].value.trim();
  const start = f.elements['plantedAt'].value || today();
  if (!plotId || !family) { box.hidden = true; return; }

  const years = rotationYears(name, family);
  const c = rotationConflicts(plotId, family, years, { excludeId: f.dataset.id, start })[0];
  if (c) {
    box.className = 'note warn';
    box.innerHTML = `⚠️ <b>連作に注意</b><br>この区画では ${fmtYM(cropEnd(c.p))} まで${esc(c.p.emoji + c.p.name)}（${familyName(family)}）を育てていました。${esc(name || familyName(family))}は${years}年ほどあけるのが目安です（${fmtYM(c.until)}以降OK）。`;
  } else if (!years) {
    box.className = 'note ok';
    box.textContent = '✅ 連作障害が出にくい野菜です';
  } else {
    const prev = plantsInPlot(plotId)
      .filter((p) => p.id !== f.dataset.id && p.status === 'finished' && cropEnd(p) <= start)
      .sort((a, b) => cropEnd(b).localeCompare(cropEnd(a)))[0];
    const good = prev && AFTER[getFamily(prev)]?.good.includes(family);
    box.className = 'note ok';
    box.innerHTML = good
      ? `✅ 前作の${esc(prev.name)}（${familyName(getFamily(prev))}）の後作に向いています`
      : '✅ この区画で連作の心配はありません';
  }
  box.hidden = false;
}

function logForm(log, defaults = {}) {
  const isEdit = !!log;
  const growing = state.plants.filter((p) => p.status !== 'finished' || (log && p.id === log.plantId) || p.id === defaults.plantId);
  if (!growing.length) {
    alert('先に野菜を登録してください。');
    plantForm();
    return;
  }
  log = log || { plantId: defaults.plantId || growing[0].id, type: defaults.type || 'water', date: today(), amount: '', unit: '個', memo: '' };
  const plantOptions = growing.map((p) => `<option value="${p.id}" ${p.id === log.plantId ? 'selected' : ''}>${esc(p.emoji + ' ' + p.name + (p.variety ? `（${p.variety}）` : ''))}</option>`).join('');
  const unitOptions = UNITS.map((u) => `<option ${u === log.unit ? 'selected' : ''}>${u}</option>`).join('');

  openSheet(`
    <form data-form="log" data-id="${isEdit ? log.id : ''}" autocomplete="off">
      <h3>${isEdit ? '記録を編集' : '作業を記録'} <button type="button" class="close" data-action="close">✕</button></h3>
      <div class="field"><label for="l-plant">野菜</label><select id="l-plant" name="plantId">${plantOptions}</select></div>
      <div class="field"><span class="label">作業</span>${radioGroup('type', Object.entries(LOG_TYPES).map(([k, v]) => [k, `${v.icon} ${v.label}`]), log.type)}</div>
      <div class="field"><label for="l-date">日付</label><input id="l-date" type="date" name="date" required value="${esc(log.date)}" max="${today()}"></div>
      <div class="field-row" id="harvestFields" ${log.type === 'harvest' ? '' : 'hidden'}>
        <div class="field"><label for="l-amount">収穫量</label><input id="l-amount" type="number" inputmode="decimal" min="0" step="any" name="amount" value="${esc(log.amount)}"></div>
        <div class="field"><label for="l-unit">単位</label><select id="l-unit" name="unit">${unitOptions}</select></div>
      </div>
      <div class="field"><label for="l-memo">メモ</label><textarea id="l-memo" name="memo" maxlength="1000" placeholder="生育の様子、天気など">${esc(log.memo)}</textarea></div>
      <button class="btn primary block" type="submit">${isEdit ? '保存する' : '記録する'}</button>
      ${isEdit ? `<button class="btn danger block" type="button" style="margin-top:8px" data-action="delete-log" data-id="${log.id}">この記録を削除</button>` : ''}
    </form>`);
}

function plotForm(pl, rect) {
  const isEdit = !!pl;
  pl = pl || { name: '', type: 'bed', color: PLOT_COLORS[state.plots.length % PLOT_COLORS.length], memo: '', ...rect };
  const n = state.plots.length + 1;
  openSheet(`
    <form data-form="plot" data-id="${isEdit ? pl.id : ''}" data-rect="${pl.x},${pl.y},${pl.w},${pl.h}" autocomplete="off">
      <h3>${isEdit ? '区画を編集' : '区画を作成'} <button type="button" class="close" data-action="close">✕</button></h3>
      <div class="field"><label for="p-name">名前 *</label><input id="p-name" name="name" required maxlength="20" value="${esc(pl.name)}" placeholder="例：畝${n}、プランターA"></div>
      <div class="field"><span class="label">種類</span>${radioGroup('type', Object.entries(PLOT_TYPES), pl.type)}</div>
      <div class="field"><span class="label">色</span>${radioGroup('color', PLOT_COLORS.map((c) => [c, '', `background:${c}`]), pl.color, 'color')}</div>
      <div class="field"><label for="p-memo">メモ</label><textarea id="p-memo" name="memo" maxlength="500" placeholder="日当たり、土の状態など">${esc(pl.memo)}</textarea></div>
      <p class="hint">大きさ：${pl.w}×${pl.h}マス</p>
      <button class="btn primary block" type="submit">${isEdit ? '保存する' : '作成する'}</button>
      ${isEdit ? `
      <div class="btn-row">
        <button class="btn" type="button" data-action="plot-resize" data-id="${pl.id}">📐 位置・大きさを変更</button>
        <button class="btn danger" type="button" data-action="delete-plot" data-id="${pl.id}">🗑 削除</button>
      </div>` : ''}
    </form>`);
}

function showFinishAdvice(plot) {
  openSheet(`
    <div class="sheet-body">
      <h3>🏁 お疲れさまでした！ <button type="button" class="close" data-action="close">✕</button></h3>
      <p style="margin:0 0 12px">「${esc(plot.name)}」で次に育てるなら…</p>
      ${adviceHtml(plot, true)}
      <a class="btn primary block" href="#/plot/${plot.id}">区画の詳細を見る</a>
    </div>`);
}

const forms = {
  plant(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const data = {
      name,
      emoji: fd.get('emoji') || '🌱',
      family: fd.get('family') || '',
      plotId: fd.get('plotId') || '',
      variety: String(fd.get('variety') || '').trim(),
      location: String(fd.get('location') || '').trim(),
      method: fd.get('method') || 'seedling',
      plantedAt: fd.get('plantedAt') || today(),
      memo: String(fd.get('memo') || '').trim(),
    };
    if (f.elements['waterInterval']) {
      data.waterInterval = toInt(fd.get('waterInterval'));
      data.fertInterval = toInt(fd.get('fertInterval'));
    }
    if (f.elements['finishedAt']) {
      data.finishedAt = fd.get('finishedAt');
      data.status = 'finished';
      if (data.finishedAt < data.plantedAt) { alert('栽培終了日は植え付け日より後の日付にしてください。'); return; }
    }
    const id = f.dataset.id;
    if (id) {
      Object.assign(findPlant(id), data);
      toast('保存しました');
    } else {
      state.plants.push({ id: uid(), status: 'growing', createdAt: Date.now(), waterInterval: 0, fertInterval: 0, ...data });
      toast(`${data.emoji} ${data.name}を登録しました`);
    }
    save();
    closeSheet();
    render();
  },

  log(f) {
    const fd = new FormData(f);
    const type = fd.get('type') || 'note';
    const data = {
      plantId: fd.get('plantId'),
      type,
      date: fd.get('date') || today(),
      amount: type === 'harvest' ? String(fd.get('amount') || '') : '',
      unit: type === 'harvest' ? fd.get('unit') : '',
      memo: String(fd.get('memo') || '').trim(),
    };
    const id = f.dataset.id;
    if (id) {
      Object.assign(findLog(id), data);
      toast('保存しました');
    } else {
      state.logs.push({ id: uid(), createdAt: Date.now(), ...data });
      toast(`${LOG_TYPES[type].icon} ${LOG_TYPES[type].label}を記録しました`);
    }
    save();
    closeSheet();
    render();
  },

  plot(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const data = { name, type: fd.get('type') || 'bed', color: fd.get('color') || PLOT_COLORS[0], memo: String(fd.get('memo') || '').trim() };
    const id = f.dataset.id;
    if (id) {
      Object.assign(findPlot(id), data);
      toast('保存しました');
    } else {
      const [x, y, w, h] = f.dataset.rect.split(',').map(Number);
      state.plots.push({ id: uid(), createdAt: Date.now(), x, y, w, h, ...data });
      toast(`区画「${name}」を作成しました`);
    }
    save();
    closeSheet();
    render();
  },
};

/* ---------------- マップ操作 ---------------- */

const rectFrom = (a, b) => ({
  x: Math.min(a.x, b.x), y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1,
});
const intersects = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/* ---------------- アクション ---------------- */

const actions = {
  back() { history.length > 1 ? history.back() : (location.hash = '#/home'); },
  close: closeSheet,
  'add-plant': (el) => plantForm(null, { plotId: el.dataset.plot }),
  'add-past': (el) => plantForm(null, { plotId: el.dataset.plot, past: true }),
  'edit-plant': (el) => plantForm(findPlant(el.dataset.id)),
  'add-log': (el) => logForm(null, { plantId: el.dataset.id, type: el.dataset.type }),
  'edit-log': (el) => { const l = findLog(el.dataset.id); if (l) logForm(l); },
  'edit-plot': (el) => plotForm(findPlot(el.dataset.id)),

  'quick-log'(el) {
    const p = findPlant(el.dataset.id);
    const type = el.dataset.type;
    const log = { id: uid(), createdAt: Date.now(), plantId: p.id, type, date: today(), amount: '', unit: '', memo: '' };
    state.logs.push(log);
    save();
    render();
    toast(`${LOG_TYPES[type].icon} ${p.name}の${LOG_TYPES[type].label}を記録`, () => {
      state.logs = state.logs.filter((l) => l.id !== log.id);
      save();
      render();
    });
  },

  'delete-log'(el) {
    const id = el.dataset.id;
    if (!confirm('この記録を削除しますか？')) return;
    state.logs = state.logs.filter((l) => l.id !== id);
    save();
    closeSheet();
    render();
    toast('削除しました');
  },

  'toggle-finish'(el) {
    const p = findPlant(el.dataset.id);
    const finishing = p.status !== 'finished';
    if (finishing && !confirm(`${p.name}の栽培を終了しますか？\n（記録は残ります）`)) return;
    p.status = finishing ? 'finished' : 'growing';
    p.finishedAt = finishing ? today() : null;
    save();
    render();
    const plot = findPlot(p.plotId);
    if (finishing && plot) showFinishAdvice(plot); // 次に植える野菜を提案
    else toast(finishing ? 'お疲れさまでした！🏁' : '栽培を再開しました');
  },

  'delete-plant'(el) {
    const p = findPlant(el.dataset.id);
    const n = state.logs.filter((l) => l.plantId === p.id).length;
    if (!confirm(`${p.name}を削除しますか？\n作業記録 ${n}件 も削除されます。この操作は元に戻せません。\n\n※ 栽培が終わっただけなら「栽培終了」にすると、連作チェック用の履歴が残ります。`)) return;
    state.plants = state.plants.filter((x) => x.id !== p.id);
    state.logs = state.logs.filter((l) => l.plantId !== p.id);
    save();
    location.hash = '#/plants';
    toast('削除しました');
  },

  'plant-tab'(el) { ui.plantTab = el.dataset.tab; render(); },
  'log-filter'(el) { ui.logFilter = el.dataset.filter; render(); },

  // --- マップ ---
  'map-edit'() {
    ui.mapEdit = !ui.mapEdit;
    ui.mapSel = null;
    ui.resizeId = null;
    render();
  },
  'map-cancel'() { ui.mapSel = null; ui.resizeId = null; render(); },

  cell(el) {
    if (!ui.mapEdit) return;
    const pt = { x: Number(el.dataset.x), y: Number(el.dataset.y) };
    if (!ui.mapSel) { ui.mapSel = pt; render(); return; }
    const r = rectFrom(ui.mapSel, pt);
    ui.mapSel = null;
    const hit = state.plots.find((p) => p.id !== ui.resizeId && intersects(p, r));
    if (hit) { render(); toast(`「${hit.name}」と重なっています`); return; }
    if (ui.resizeId) {
      Object.assign(findPlot(ui.resizeId), r);
      ui.resizeId = null;
      save();
      render();
      toast('位置・大きさを変更しました');
    } else {
      render();
      plotForm(null, r);
    }
  },

  plot(el) {
    const id = el.dataset.id;
    if (!ui.mapEdit) { location.hash = `#/plot/${id}`; return; }
    if (ui.mapSel || ui.resizeId) { toast('ほかの区画と重ならないマスをタップしてください'); return; }
    plotForm(findPlot(id));
  },

  grid(el) {
    const dim = el.dataset.dim;
    const g = state.garden;
    const next = g[dim] + Number(el.dataset.d);
    const need = Math.max(2, ...state.plots.map((p) => (dim === 'cols' ? p.x + p.w : p.y + p.h)));
    if (next < need) { toast('区画がはみ出すため小さくできません'); return; }
    if (next > GRID_LIMIT[dim]) return;
    g[dim] = next;
    ui.mapSel = null;
    save();
    render();
  },

  'plot-resize'(el) {
    closeSheet();
    Object.assign(ui, { mapEdit: true, mapSel: null, resizeId: el.dataset.id });
    go('#/map');
  },

  'delete-plot'(el) {
    const pl = findPlot(el.dataset.id);
    const n = plantsInPlot(pl.id).length;
    if (!confirm(`区画「${pl.name}」を削除しますか？${n ? `\nこの区画の野菜 ${n}件 は「区画なし」になり、連作チェックの履歴から外れます。` : ''}`)) return;
    state.plants.forEach((p) => { if (p.plotId === pl.id) p.plotId = ''; });
    state.plots = state.plots.filter((p) => p.id !== pl.id);
    save();
    closeSheet();
    go('#/map');
    toast('区画を削除しました');
  },

  // --- 設定 ---
  export() {
    const blob = new Blob([JSON.stringify({ app: 'saien-note', version: 2, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `saien-note-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },

  import() { $('#importFile').click(); },

  reset() {
    if (!confirm('すべての野菜・区画・記録を削除します。よろしいですか？')) return;
    if (!confirm('本当に削除しますか？この操作は元に戻せません。')) return;
    state = normalize({ plants: [], logs: [] });
    save();
    render();
    toast('すべてのデータを削除しました');
  },
};

/* ---------------- イベント ---------------- */

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.form && forms[f.dataset.form]) {
    e.preventDefault();
    forms[f.dataset.form](f);
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const form = el.form;

  // プリセット選択 → 入力欄を自動入力
  if (el.dataset.change === 'preset' && el.value !== '') {
    const x = VEGETABLES[Number(el.value)];
    form.elements['name'].value = x.name;
    form.elements['family'].value = x.family;
    if (form.elements['waterInterval']) {
      form.elements['waterInterval'].value = x.water;
      form.elements['fertInterval'].value = x.fert;
    }
    const r = [...form.querySelectorAll('input[name=emoji]')].find((i) => i.value === x.emoji);
    if (r) r.checked = true;
  }

  if (form && form.dataset.form === 'plant') {
    // 名前が既知の野菜なら分類・アイコンを自動設定
    const v = el.name === 'name' ? getVeg(el.value.trim()) : null;
    if (v) {
      if (!form.elements['family'].value) form.elements['family'].value = v.family;
      const checked = form.querySelector('input[name=emoji]:checked');
      if (!checked || checked.value === '🌱') {
        const r = [...form.querySelectorAll('input[name=emoji]')].find((i) => i.value === v.emoji);
        if (r) r.checked = true;
      }
    }
    updateRotWarn(form);
  }

  // 作業の種類が「収穫」のときだけ収穫量欄を表示
  if (el.name === 'type' && form && form.dataset.form === 'log') {
    $('#harvestFields').hidden = el.value !== 'harvest';
  }

  // バックアップからの復元
  if (el.id === 'importFile' && el.files[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result);
        if (!isValidData(d)) throw new Error('invalid');
        const nPlots = Array.isArray(d.plots) ? d.plots.length : 0;
        if (!confirm(`野菜 ${d.plants.length}件・区画 ${nPlots}件・記録 ${d.logs.length}件 を復元します。\n現在のデータは上書きされます。よろしいですか？`)) return;
        state = normalize(d);
        save();
        render();
        toast('復元しました');
      } catch (_) {
        alert('ファイルを読み込めませんでした。菜園ノートのバックアップファイルを選択してください。');
      } finally {
        el.value = '';
      }
    };
    reader.readAsText(el.files[0]);
  }
});

/* ---------------- トースト ---------------- */

let toastTimer;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">取り消し</button>' : ''}`;
  t.hidden = false;
  if (undo) {
    t.querySelector('button').onclick = () => { undo(); t.hidden = true; };
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, undo ? 5000 : 2500);
}

/* ---------------- 起動 ---------------- */

window.addEventListener('hashchange', () => { if (sheet.open) closeSheet(); render(); });
render();

// 日付が変わったら(翌朝アプリを開いたときなど)再描画
let lastDay = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && today() !== lastDay) { lastDay = today(); render(); }
});

// オフライン対応 (http/https で配信されている場合のみ)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
