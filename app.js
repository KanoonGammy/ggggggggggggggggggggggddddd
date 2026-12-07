(function () {
  'use strict';

  const W = window.WIKI || {};
  const DICT = (window.NCWLang && window.NCWLang.dict) || { data: {}, ui: {} };
  const DATA_TR = DICT.data || {};
  const UI_TR = DICT.ui || {};
  const NUM_RE = /\d+(?:[.,]\d+)*/g;

  const state = {
    lang: 'th',
    view: 'overview',
    market: {
      tab: 'filter',
      cat: 'all',
      q: '',
      minPrice: '',
      maxPrice: '',
      minLv: '',
      maxLv: '',
      el: '',
      map: '',
      minRate: '',
      monType: 'all',
      when: 'all',
      maxRod: '',
      sort: 'ev',
      dir: -1,
      page: 0,
      craftSkill: '',
      craftMinLv: '',
      craftMaxLv: '',
      craftQ: '',
      craftSort: 'profit',
      craftDir: -1
    },
    monsters: { q: '', kind: 'all', el: '', race: '', arm: '', minLv: '', maxLv: '', sort: 'lv', dir: 1, page: 0 },
    items: { tab: 'all', q: '', r: '', k: '', wtCat: '', wt: '', job: '', el: '', minLv: '', maxLv: '', sort: 'lv', dir: 1, page: 0 },
    craft: { q: '', wtCat: '', wt: '', job: '', g: '', minLv: '', maxLv: '', sort: 'lv', dir: 1, viewMode: 'cards' },
    sets: { tab: 'regular', q: '', g: '', minLv: '', maxLv: '' },
    jobs: { tab: 'jobs', tier: 'all', q: '', skJob: '', skType: '', skEl: '', skQ: '', skSort: 'n', skDir: 1, skPage: 0 },
    maps: { region: '', kind: '', secret: 'all', q: '' },
    drops: { tab: 'drops', q: '', dtype: 'all', monType: 'all', el: '', map: '', minLv: '', maxLv: '', minRate: '', minPrice: '', maxPrice: '', sort: 'rate', dir: -1, page: 0, matFilter: 'all', matQ: '', matMinPrice: '', matMaxPrice: '', matSort: 'p', matDir: -1, matPage: 0 },
    cards: { q: '', kind: 'all', el: '', map: '', minLv: '', maxLv: '', sort: 'price', dir: -1, page: 0 },
    highdrops: {
      preset: 'best_normal',
      q: '',
      monType: 'normal',
      includeRunes: false,
      minRate: '5',
      minPrice: '5',
      minLv: '',
      maxLv: '',
      el: '',
      map: '',
      sort: 'ev',
      dir: -1,
      page: 0
    },
    runes: { tab: 'runes', kind: '', on: '', q: '' },
    cooking: { q: '', pot: 'all', kind: 'all', minLv: '', maxLv: '', sort: 'price', dir: -1, viewMode: 'cards' },
    guides: { sel: 'archmage', style: 'all' },
    quests: { tab: 'quests', ch: '', q: '', lifeTab: 'crops', lifeQ: '', lifeMinLv: '', lifeMaxLv: '', lifeMinPrice: '', lifeMaxPrice: '', lifeWhen: 'all', lifeSort: 'price', lifeDir: -1 },
    s2: { tab: 'patch' }
  };

  // ------------------------------------------------------------------ Helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const fmt = (n) => (n == null || n === '' ? '–' : Number(n).toLocaleString('en-US'));
  const fmtCoin = (v) => {
    if (v == null || v === '' || Number.isNaN(Number(v))) return '–';
    const n = Number(v);
    if (n === 0) return '0c';
    if (Math.abs(n) >= 100) return Math.round(n).toLocaleString('en-US') + 'c';
    if (Math.abs(n) >= 10) return n.toFixed(1).replace(/\.0$/, '') + 'c';
    return n.toFixed(2).replace(/\.?0+$/, '') + 'c';
  };
  const fmtPct = (v) => {
    const n = Number(v || 0);
    if (n >= 10) return n.toFixed(1).replace(/\.0$/, '') + '%';
    if (n >= 1) return n.toFixed(2).replace(/\.?0+$/, '') + '%';
    if (n >= 0.01) return n.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
    return n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '%';
  };
  const norm = (s) => String(s || '').toLowerCase().trim();
  const WHEN_LABELS = {
    0: { th: 'ตลอดวัน', en: 'Any time', color: '#6e6a86' },
    1: { th: 'กลางคืน', en: 'Night', color: '#8a4fe0' },
    2: { th: 'กลางวัน', en: 'Day', color: '#f5b942' }
  };
  function numOrNull(v) {
    const s = String(v ?? '').trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  function keepFocus(selector, renderFn) {
    const el = $(selector);
    let start = null;
    let end = null;
    if (el) {
      try {
        if (typeof el.selectionStart === 'number') start = el.selectionStart;
        if (typeof el.selectionEnd === 'number') end = el.selectionEnd;
      } catch (_) {}
    }
    renderFn();
    const el2 = $(selector);
    if (el2) {
      el2.focus();
      const len = String(el2.value ?? '').length;
      const s = start != null ? Math.min(start, len) : len;
      const e = end != null ? Math.min(end, len) : s;
      try {
        if (typeof el2.setSelectionRange === 'function') el2.setSelectionRange(s, e);
      } catch (_) {}
    }
  }

  function trAlways(text) {
    if (text == null) return '';
    const s = String(text);
    if (!s) return '';
    if (Object.prototype.hasOwnProperty.call(DATA_TR, s)) return DATA_TR[s];
    if (Object.prototype.hasOwnProperty.call(UI_TR, s)) return UI_TR[s];
    if (/\d/.test(s)) {
      const nums = [];
      const tpl = s.replace(NUM_RE, (m) => '{' + (nums.push(m) - 1) + '}');
      const hit = DATA_TR[tpl] || UI_TR[tpl];
      if (hit) return hit.replace(/\{(\d+)\}/g, (m, i) => (nums[i] != null ? nums[i] : m));
    }
    return s;
  }

  function tr(text) {
    if (text == null) return '';
    const s = String(text);
    if (!s || state.lang === 'en') return s;
    return trAlways(s);
  }

  function collectBi(val, out) {
    if (val == null || val === false) return;
    if (Array.isArray(val)) {
      for (const x of val) collectBi(x, out);
      return;
    }
    if (typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        out.push(k);
        collectBi(v, out);
      }
      return;
    }
    const s = String(val);
    if (!s) return;
    out.push(s);
    const th = trAlways(s);
    if (th && th !== s) out.push(th);
  }

  function biText(...vals) {
    const out = [];
    for (const v of vals) collectBi(v, out);
    return norm(out.join(' '));
  }

  function matchesQuery(haystack, rawQuery) {
    const q = norm(rawQuery);
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
      if (!haystack.includes(tok)) return false;
    }
    return true;
  }

  function L(thText, enText) {
    return state.lang === 'th' ? thText : enText;
  }

  function nameHtml(enName, subExtra = '') {
    const tName = tr(enName);
    const sub = state.lang === 'th' && tName !== enName ? enName : subExtra;
    return `<div class="name-main">${esc(tName)}</div>${sub ? `<div class="name-sub">${esc(sub)}</div>` : ''}`;
  }

  // ------------------------------------------------------------------ NEW / UPDATED badges (data/new_ids.js)
  const NEW_RAW = window.NEW_IDS || {};
  const NEW_SET = {};
  for (const k of ['items', 'materials', 'monsters', 'maps', 'jobs', 'quests', 'sets', 'bossSets', 'skills', 'runes', 'cards', 'updatedMonsters']) {
    NEW_SET[k] = new Set(NEW_RAW[k] || []);
  }
  const isNew = (kind, id) => !!(NEW_SET[kind] && NEW_SET[kind].has(id));
  const newTag = (kind, id) => (isNew(kind, id) ? '<span class="new-badge" title="New in the latest update">NEW</span>' : '');
  const updTag = (id) => (isNew('updatedMonsters', id) ? '<span class="new-badge new-badge--upd" title="Drop table changed in the latest update">UPDATED</span>' : '');

  // ------------------------------------------------------------------ Color Palettes
  const EL_COLOR = {
    neutral: '#8d8578', water: '#2f86e8', earth: '#a8692c', fire: '#ea5a24',
    wind: '#3f9e4c', poison: '#9a4fd0', holy: '#c99a0a', shadow: '#6a4fd0',
    ghost: '#3aa6c4', undead: '#6f7f5c'
  };
  const RAR_COLOR = {
    common: '#8a8499', rare: '#3f95ff', epic: '#9a5cf0', legend: '#f5b942', fashion: '#e667ad'
  };
  const ARM_COLOR = {
    heavy: '#8a94a6', spirit: '#9a5cf0', hide: '#c78342', flesh: '#e05b6d'
  };
  const GRADE_COLOR = { 1: '#8a8499', 2: '#38c97a', 3: '#3f95ff', 4: '#ff8f3f' };
  const pill = (text, color, cls = '') =>
    `<span class="pill ${cls}" style="--c:${color || '#8a8499'}">${esc(text)}</span>`;
  const elIcon = (el, s = 18) =>
    `<img class="el-icon" src="assets/el/${esc(el || 'neutral')}.webp" alt="" width="${s}" height="${s}" loading="lazy">`;
  const elPill = (el) => {
    const key = el || 'neutral';
    const label = tr((W.elements && W.elements[key]) || key);
    return `<span class="pill" style="--c:${EL_COLOR[key] || EL_COLOR.neutral}">${elIcon(key, 15)}${esc(label)}</span>`;
  };

  // ------------------------------------------------------------------ Atlas & Sprites
  const ATLAS = W.atlas || { items: [], skills: [], mats: [], mons: [], jobs: [], meta: {} };
  const AI = {};
  for (const k of ['items', 'skills', 'mats', 'mons', 'jobs']) {
    AI[k] = Object.fromEntries((ATLAS[k] || []).map((id, idx) => [id, idx]));
  }
  const HI = Object.fromEntries(((W.hats128 && W.hats128.ids) || []).map((id, idx) => [id, idx]));
  const ATLAS_V = '?v=' + String(W.at || '').replace(/\D/g, '');
  const ATLAS_FILE = {
    items: 'assets/atlas/wiki_items.webp' + ATLAS_V,
    skills: 'assets/atlas/wiki_skills.webp' + ATLAS_V,
    mats: 'assets/atlas/wiki_mats.webp' + ATLAS_V,
    mons: 'assets/atlas/wiki_mons.webp' + ATLAS_V,
    jobs: 'assets/atlas/wiki_jobs.webp' + ATLAS_V
  };

  function atlasImg(kind, id, size = 40, extraStyle = '') {
    const idx = AI[kind] ? AI[kind][id] : null;
    const meta = ATLAS.meta ? ATLAS.meta[kind] : null;
    if (idx == null || !meta) {
      return `<i class="ai" style="width:${size}px;height:${size}px;border-radius:8px;background:rgba(255,255,255,.05)"></i>`;
    }
    const k = size / meta.cell;
    const x = (idx % meta.cols) * meta.cell * k;
    const y = Math.floor(idx / meta.cols) * meta.cell * k;
    const rows = Math.ceil(meta.n / meta.cols);
    const bgW = meta.cols * meta.cell * k;
    const bgH = rows * meta.cell * k;
    return `<i class="ai" style="width:${size}px;height:${size}px;background:url('${ATLAS_FILE[kind]}') -${x}px -${y}px/${bgW}px ${bgH}px no-repeat;${extraStyle}"></i>`;
  }

  function hatImg(id, size = 48) {
    const idx = HI[id];
    const M = W.hats128;
    if (idx == null || !M) return atlasImg('items', id, size);
    const k = size / M.cell;
    const x = (idx % M.cols) * M.cell * k;
    const y = Math.floor(idx / M.cols) * M.cell * k;
    const rows = Math.ceil(M.ids.length / M.cols);
    return `<i class="ai" style="width:${size}px;height:${size}px;background:url('assets/atlas/wiki_hats128.webp${ATLAS_V}') -${x}px -${y}px/${M.cols * M.cell * k}px ${rows * M.cell * k}px no-repeat"></i>`;
  }

  function monSprite(m, size = 44) {
    if (!m) return atlasImg('mons', '', size);
    const useId = AI.mons[m.id] != null ? m.id : (m.eliteOf || m.id);
    const filter = m.eliteOf && m.hue ? `filter:hue-rotate(${m.hue}deg) saturate(1.2);` : '';
    return atlasImg('mons', useId, size, filter);
  }

  function itemSprite(it, size = 40) {
    if (!it) return atlasImg('items', '', size);
    if ((it.s === 'hat' || it.s === 'glasses') && HI[it.id] != null && size >= 44) {
      return hatImg(it.id, size);
    }
    return atlasImg('items', it.id, size);
  }

  // ------------------------------------------------------------------ Indexes
  const byId = (arr) => Object.fromEntries((arr || []).map((x) => [x.id, x]));
  const IT = byId(W.items);
  const MON = byId(W.monsters);
  const MAP = byId(W.maps);
  const REG = byId(W.regions);
  const JOB = byId(W.jobs);
  for (const j of (W.jobs || [])) {
    let wt = Array.isArray(j.wt) ? j.wt.slice() : [];
    const anc = [j.id];
    let cur = j;
    while (cur && cur.from && JOB[cur.from]) {
      cur = JOB[cur.from];
      anc.push(cur.id);
      if (!wt.length && Array.isArray(cur.wt) && cur.wt.length) wt = cur.wt.slice();
    }
    j._wt = wt;
    j._wtSet = new Set(wt);
    j._anc = new Set(anc);
  }

  const WTYPE_GROUPS = [
    { id: 'melee', icon: '⚔️', th: 'สายประชิด / หนัก (ดาบ·หอก·ขวาน·ค้อน·กระบอง)', en: 'Melee / Heavy', wts: ['sword', 'gsword', 'spear', 'lance', 'axe', 'gaxe', 'hammer', 'mace', 'dsword'] },
    { id: 'magic', icon: '🪄', th: 'สายเวท (คทา·ออร์บ·ตะเกียง·คัมภีร์)', en: 'Magic / Books', wts: ['staff', 'orb', 'lantern', 'book'] },
    { id: 'ranged', icon: '🏹', th: 'สายยิงไกล (ธนู·หน้าไม้·ปืน)', en: 'Ranged / Guns', wts: ['bow', 'xbow', 'pistol', 'shotgun'] },
    { id: 'rogue', icon: '🗡️', th: 'สายโจร / นินจา / เคียว / หุ่น', en: 'Rogue / Reaper / Puppet', wts: ['dagger', 'katar', 'huuma', 'scythe', 'sickle', 'puppet', 'wire'] },
    { id: 'support', icon: '🙏', th: 'นักพรต / กวี / กระดิ่ง / คบเพลิง', en: 'Monk / Bard / Shepherd', wts: ['knuckle', 'qstaff', 'bell', 'instrument', 'whip', 'torch'] }
  ];
  const WTYPE_GROUP_BY_ID = Object.fromEntries(WTYPE_GROUPS.map((g) => [g.id, new Set(g.wts)]));

  function jobMatchesWeapon(jobId, weaponObj) {
    if (!jobId) return true;
    const j = JOB[jobId];
    if (!j || !weaponObj) return true;
    if (weaponObj.wt && j._wtSet && j._wtSet.has(weaponObj.wt)) return true;
    if (Array.isArray(weaponObj.wsk) && weaponObj.wsk.some((b) => b[1] === j.id || (j._anc && j._anc.has(b[1])))) return true;
    return false;
  }

  function jobOptionsHtml(selectedJobId) {
    return (W.jobs || [])
      .filter((j) => (j._wt && j._wt.length > 0))
      .slice()
      .sort((a, b) => (a.tier - b.tier) || tr(a.n).localeCompare(tr(b.n)))
      .map((j) => {
        const wNames = j._wt.map((w) => tr((W.wtypes && W.wtypes[w]) || w)).join('/');
        return `<option value="${esc(j.id)}" ${selectedJobId === j.id ? 'selected' : ''}>T${j.tier} · ${esc(tr(j.n))} (${esc(wNames)})</option>`;
      })
      .join('');
  }
  const MAT = byId(W.materials);
  const SET = byId(W.sets);
  const S2 = W.s2 || {};
  const RUNE_CFG = S2.runes || {};
  const RUNES = RUNE_CFG.list || {};
  const GUN_DROP = RUNE_CFG.gunDrop || {};
  const FIRE_DROP = RUNE_CFG.fireDrop || {};
  const LOW_DROP = RUNE_CFG.lowDrop || {};
  const PROJ_DROP = RUNE_CFG.projDrop || {};
  const AA_DROP = RUNE_CFG.aaDrop || {};
  const SPELL_CFG = RUNE_CFG.spell || null;
  const BREW_ELS = ['water', 'earth', 'fire', 'wind', 'poison', 'holy', 'shadow', 'ghost', 'undead'];

  // Real sell price lookup for life-skill items (fish in W.materials carry placeholder p=1; lifeTables.fish has real prices)
  const LIFE_TABLES_INIT = W.lifeTables || {};
  const FISH_BY_ID = Object.fromEntries((LIFE_TABLES_INIT.fish || []).map((f) => [f.id, f]));
  const ORE_BY_MAT = Object.fromEntries((LIFE_TABLES_INIT.ore || []).filter((o) => o.mat).map((o) => [o.mat, o]));
  const WOOD_BY_MAT = Object.fromEntries((LIFE_TABLES_INIT.wood || []).filter((w) => w.mat).map((w) => [w.mat, w]));
  const CROP_BY_MAT = {};
  for (const c of [...(LIFE_TABLES_INIT.crops || []), ...Object.entries(S2.farm || {}).map(([id, v]) => ({ id, ...v }))]) {
    if (c.mat && !CROP_BY_MAT[c.mat]) CROP_BY_MAT[c.mat] = c;
  }
  const DARK_MAPS = new Set((S2.night && S2.night.darkMaps) || []);

  function matSellPrice(matOrId) {
    const id = typeof matOrId === 'string' ? matOrId : (matOrId && matOrId.id);
    const mat = typeof matOrId === 'string' ? MAT[matOrId] : matOrId;
    if (id && FISH_BY_ID[id] && FISH_BY_ID[id].price != null) return Number(FISH_BY_ID[id].price);
    if (mat && mat.p != null) return Number(mat.p);
    return null;
  }

  // Dedicated per-rune drop tables (gun/fire replace the matching roll; low/proj/aa add extra rolls)
  const EXTRA_DROP_TABLES = [
    { src: 'gun', table: GUN_DROP },
    { src: 'fire', table: FIRE_DROP },
    { src: 'low', table: LOW_DROP },
    { src: 'proj', table: PROJ_DROP },
    { src: 'aa', table: AA_DROP }
  ];
  const GUN_DROP_MON_KEYS = new Set();
  const GUN_DROP_BY_MON = {};
  for (const { src, table } of EXTRA_DROP_TABLES) {
    for (const [rid, rows] of Object.entries(table)) {
      for (const [mid, frac] of (rows || [])) {
        const f = Number(frac || 0);
        if (!(f > 0)) continue;
        GUN_DROP_MON_KEYS.add(`${rid}|${mid}`);
        (GUN_DROP_BY_MON[mid] = GUN_DROP_BY_MON[mid] || []).push({ rid, ratePct: f * 100, src });
      }
    }
  }
  for (const rows of Object.values(GUN_DROP_BY_MON)) {
    rows.sort((a, b) => b.ratePct - a.ratePct);
  }

  const SPELL_ELS_BY_RUNE = {};
  if (SPELL_CFG && SPELL_CFG.of) {
    for (const [el, rids] of Object.entries(SPELL_CFG.of)) {
      for (const rid of (rids || [])) {
        (SPELL_ELS_BY_RUNE[rid] = SPELL_ELS_BY_RUNE[rid] || []).push(el);
      }
    }
  }

  function getMonLvOnMap(mp, mon) {
    const mlv = mp && mp.mlv && mon ? mp.mlv[mon.id] : null;
    if (Array.isArray(mlv) && mlv.length >= 2) {
      const lo = Number(mlv[0]);
      const hi = Number(mlv[1]);
      return { min: lo, max: hi, label: lo === hi ? `Lv ${lo}` : `Lv ${lo}–${hi}` };
    }
    if (mlv != null && !Number.isNaN(Number(mlv))) {
      const n = Number(mlv);
      return { min: n, max: n, label: `Lv ${n}` };
    }
    const baseLv = mon && mon.lv != null ? Number(mon.lv) : null;
    return {
      min: baseLv ?? 0,
      max: baseLv ?? 0,
      label: baseLv != null ? `Lv ${baseLv}` : 'Lv ?'
    };
  }

  function parseMapMinLv(mp) {
    const m = String((mp && mp.lv) || '').match(/\d+/);
    return m ? Number(m[0]) : 999;
  }

  for (const m of (W.monsters || [])) {
    const mapLvs = (m.maps || []).filter(Boolean).map((mpId) => {
      const mp = MAP[mpId] || null;
      const lvInfo = getMonLvOnMap(mp, m);
      return { mapId: mpId, mp, min: lvInfo.min, max: lvInfo.max, label: lvInfo.label };
    });
    mapLvs.sort((a, b) => a.min - b.min || a.max - b.max);
    m._mapLvs = mapLvs;
    if (mapLvs.length) {
      m._lvMin = Math.min(...mapLvs.map((x) => x.min));
      m._lvMax = Math.max(...mapLvs.map((x) => x.max));
    } else {
      const base = Number(m.lv || 0);
      m._lvMin = m.lo != null ? Number(m.lo) : base;
      m._lvMax = base;
    }
    m._lvLabel = m._lvMin === m._lvMax ? String(m._lvMin) : `${m._lvMin}–${m._lvMax}`;
  }

  function rangeMatchesLv(lo, hi, minLv, maxLv) {
    if (minLv != null && hi < minLv) return false;
    if (maxLv != null && lo > maxLv) return false;
    return true;
  }

  function getEligibleMapLvs(mon, maps, selectedMap, minLv, maxLv) {
    const baseIds = (maps && maps.length) ? maps : ((mon && mon.maps) || []).filter(Boolean);
    const targetIds = selectedMap ? (baseIds.includes(selectedMap) ? [selectedMap] : []) : baseIds;
    let entries = targetIds.map((mpId) => {
      const mp = MAP[mpId] || null;
      const lvInfo = getMonLvOnMap(mp, mon);
      return { mapId: mpId, mp, min: lvInfo.min, max: lvInfo.max, label: lvInfo.label };
    });
    if (minLv != null || maxLv != null) {
      entries = entries.filter((e) => rangeMatchesLv(e.min, e.max, minLv, maxLv));
    }
    entries.sort((a, b) => a.min - b.min || a.max - b.max);
    return entries;
  }

  function hasSpawnInLvRange(mon, maps, selectedMap, minLv, maxLv) {
    if (minLv == null && maxLv == null) return true;
    if (!mon) return true;
    const allMaps = (maps && maps.length) ? maps : (mon.maps || []).filter(Boolean);
    if (!allMaps.length) return rangeMatchesLv(mon._lvMin, mon._lvMax, minLv, maxLv);
    return getEligibleMapLvs(mon, allMaps, selectedMap, minLv, maxLv).length > 0;
  }

  function getDropLvRange(mon, maps, selectedMap, minLv, maxLv) {
    if (!mon) return { min: 0, max: 0, label: '–', entries: [] };
    let entries = getEligibleMapLvs(mon, maps, selectedMap, minLv, maxLv);
    if (!entries.length) {
      entries = getEligibleMapLvs(mon, maps, selectedMap, null, null);
    }
    if (entries.length) {
      const lo = Math.min(...entries.map((e) => e.min));
      const hi = Math.max(...entries.map((e) => e.max));
      return { min: lo, max: hi, label: lo === hi ? String(lo) : `${lo}–${hi}`, entries };
    }
    return { min: mon._lvMin, max: mon._lvMax, label: mon._lvLabel, entries: [] };
  }

  function renderMapLvChips(entries, limit = 2) {
    if (!entries || !entries.length) return '<span class="muted">–</span>';
    const shown = entries.slice(0, limit).map((e) => {
      const n = e.mp ? tr(e.mp.n) : e.mapId;
      return `<button type="button" class="chip-link" style="padding:2px 7px;font-size:11.5px" data-open="map" data-id="${esc(e.mapId)}">${esc(n)} · ${esc(e.label)}</button>`;
    }).join(' ');
    const more = entries.length > limit ? `<span class="muted" style="font-size:11px">+${entries.length - limit}</span>` : '';
    return shown + (more ? ' ' + more : '');
  }

  const ITEM_TO_SET = {};
  for (const st of (W.sets || [])) {
    for (const pid of (st.pcs || [])) ITEM_TO_SET[pid] = st;
  }
  const BOSS_SET_BY_BOSS = {};
  const ITEM_TO_BOSS_SET = {};
  for (const bs of (W.bossSets || [])) {
    BOSS_SET_BY_BOSS[bs.boss] = bs;
    if (bs.hat) ITEM_TO_BOSS_SET[bs.hat] = bs;
    if (bs.acc) ITEM_TO_BOSS_SET[bs.acc] = bs;
    for (const wid of (bs.w || [])) ITEM_TO_BOSS_SET[wid] = bs;
    const lvNums = [bs.hat, bs.acc, ...(bs.w || [])]
      .map((id) => IT[id] && Number(IT[id].lv))
      .filter((v) => Number.isFinite(v) && v > 0);
    const monLv = MON[bs.boss] && Number(MON[bs.boss].lv);
    if (lvNums.length) {
      bs._minLv = Math.min(...lvNums);
      bs._maxLv = Math.max(...lvNums);
    } else if (Number.isFinite(monLv) && monLv > 0) {
      bs._minLv = monLv;
      bs._maxLv = monLv;
    } else {
      bs._minLv = null;
      bs._maxLv = null;
    }
    bs._lvLabel = bs._minLv != null
      ? (bs._minLv === bs._maxLv ? `Lv ${bs._minLv}` : `Lv ${bs._minLv}–${bs._maxLv}`)
      : '';
  }
  const CRAFT_BY_ITEM = {};
  const CRAFT_WEAPONS_LIST = [];
  for (const grp of ((W.sys && W.sys.craft) || [])) {
    for (const c of (grp.list || [])) {
      const it = IT[c.id] || null;
      const grade = c.g != null ? c.g : (it && it.g != null ? it.g : 0);
      const wt = grp.t || (it && it.wt) || '';
      const wtName = grp.n || (W.wtypes && W.wtypes[wt]) || wt;
      const mats = Object.entries(c.mats || {}).map(([mid, qty]) => {
        const m = MAT[mid];
        const unitPrice = Number(matSellPrice(m) ?? 0);
        return { id: mid, qty, unitPrice, mat: m, name: (m && m.n) || mid };
      });
      const coins = Number(c.coins || 0);
      const entry = {
        ...c,
        wt,
        wtName,
        grade,
        item: it,
        n: c.n || (it && it.n) || c.id,
        lv: it && it.lv != null ? Number(it.lv) : (grade ? grade * 25 - 15 : 1),
        atk: it && it.atk != null ? Number(it.atk) : 0,
        el: (it && it.el) || 'neutral',
        r: (it && it.r) || 'common',
        ab: (it && it.ab) || '',
        wsk: (it && it.wsk) || [],
        coins,
        mats,
        isCraftable: mats.length > 0 || coins > 0,
        group: wtName
      };
      if (c.id && !CRAFT_BY_ITEM[c.id]) CRAFT_BY_ITEM[c.id] = entry;
      CRAFT_WEAPONS_LIST.push(entry);
    }
  }

  const ALL_SKILLS = [];
  const SKILL_MAP = {};
  for (const j of (W.jobs || [])) {
    for (const sk of (j.sk || [])) {
      if (!SKILL_MAP[sk.id]) {
        const entry = { ...sk, jobId: j.id, jobName: j.n };
        SKILL_MAP[sk.id] = entry;
        ALL_SKILLS.push(entry);
      }
    }
  }

  const SKILL_BOOSTERS = {};
  for (const it of (W.items || [])) {
    for (const b of (it.wsk || [])) {
      (SKILL_BOOSTERS[b[0]] = SKILL_BOOSTERS[b[0]] || []).push({ item: it, boost: b });
    }
  }

  // Reverse Drop Indexes & Flat Drop Table
  const ITEM_DROPPERS = {};
  const MAT_DROPPERS = {};
  const RUNE_DROPPERS = {};
  const FLAT_DROPS = [];

  for (const m of (W.monsters || [])) {
    const maps = (m.maps || []).filter(Boolean);
    let evSum = 0;
    for (const d of (m.drops || [])) {
      const [tid, ratePct] = [d[0], Number(d[1])];
      const gateLv = d.length > 2 && d[2] != null ? Number(d[2]) : null;
      (ITEM_DROPPERS[tid] = ITEM_DROPPERS[tid] || []).push({ mon: m, ratePct, gateLv });
      const it = IT[tid];
      FLAT_DROPS.push({
        mon: m,
        dtype: 'item',
        targetId: tid,
        targetName: it ? it.n : tid,
        ratePct,
        gateLv,
        price: null,
        ev: null,
        evPer1kHp: null,
        maps
      });
    }
    for (const mt of (m.mats || [])) {
      const [tid, frac] = [mt[0], Number(mt[1])];
      const ratePct = frac * 100;
      (MAT_DROPPERS[tid] = MAT_DROPPERS[tid] || []).push({ mon: m, ratePct });
      const mat = MAT[tid];
      const price = matSellPrice(mat);
      const ev = price != null ? price * frac : null;
      if (ev != null) evSum += ev;
      FLAT_DROPS.push({
        mon: m,
        dtype: 'material',
        targetId: tid,
        targetName: mat ? mat.n : tid,
        ratePct,
        price,
        ev,
        evPer1kHp: ev != null && m.hp > 0 ? (ev / m.hp) * 1000 : null,
        maps
      });
    }
    if (m.rune) {
      const [rid, frac] = [m.rune[0], Number(m.rune[1])];
      if (!GUN_DROP_MON_KEYS.has(`${rid}|${m.id}`)) {
        const ratePct = frac * 100;
        (RUNE_DROPPERS[rid] = RUNE_DROPPERS[rid] || []).push({ mon: m, ratePct, source: 'direct', minLv: 0 });
        const rObj = RUNES[rid];
        const price = rObj && Array.isArray(rObj.price) ? Number(rObj.price[0] ?? 0) : null;
        const ev = price != null ? price * frac : null;
        FLAT_DROPS.push({
          mon: m,
          dtype: 'rune',
          targetId: rid,
          targetName: rObj ? rObj.n : rid,
          ratePct,
          price,
          ev,
          evPer1kHp: ev != null && m.hp > 0 ? (ev / m.hp) * 1000 : null,
          maps
        });
      }
    }
    m._evCoin = evSum;
    m._evPer1kHp = m.hp > 0 ? (evSum / m.hp) * 1000 : 0;
  }

  // Index dedicated rune drop tables: gun (scorpions), fire (salamander), low-HP blood runes (bats/imps/bosses)
  for (const { src, table } of EXTRA_DROP_TABLES) {
    for (const [rid, rows] of Object.entries(table)) {
      const rObj = RUNES[rid];
      const price = rObj && Array.isArray(rObj.price) ? Number(rObj.price[0] ?? 0) : null;
      for (const [mid, fracRaw] of (rows || [])) {
        const frac = Number(fracRaw || 0);
        const m = MON[mid];
        if (!m || !(frac > 0)) continue;
        const ratePct = frac * 100;
        (RUNE_DROPPERS[rid] = RUNE_DROPPERS[rid] || []).push({ mon: m, ratePct, source: src, minLv: 0 });
        const ev = price != null ? price * frac : null;
        FLAT_DROPS.push({
          mon: m,
          dtype: 'rune',
          targetId: rid,
          targetName: rObj ? rObj.n : rid,
          ratePct,
          price,
          ev,
          evPer1kHp: ev != null && m.hp > 0 ? (ev / m.hp) * 1000 : null,
          maps: (m.maps || []).filter(Boolean)
        });
      }
    }
  }

  // Index Lv 70+ Element Spell Runes (W.s2.runes.spell)
  if (SPELL_CFG && SPELL_CFG.of) {
    const spellMinLv = Number(SPELL_CFG.lv || 70);
    const spellFrac = Number(SPELL_CFG.rate || 0.00002);
    const spellRatePct = spellFrac * 100;
    for (const [rid, els] of Object.entries(SPELL_ELS_BY_RUNE)) {
      const elSet = new Set(els);
      const rObj = RUNES[rid];
      const price = rObj && Array.isArray(rObj.price) ? Number(rObj.price[0] ?? 0) : null;
      const ev = price != null ? price * spellFrac : null;
      for (const m of (W.monsters || [])) {
        if (!elSet.has(m.el)) continue;
        const allMaps = (m.maps || []).filter(Boolean);
        const eligibleMaps = allMaps.filter((mpId) => getMonLvOnMap(MAP[mpId], m).max >= spellMinLv);
        const noMapEligible = allMaps.length === 0 && Number(m.lv || 0) >= spellMinLv;
        if (!eligibleMaps.length && !noMapEligible) continue;
        (RUNE_DROPPERS[rid] = RUNE_DROPPERS[rid] || []).push({ mon: m, ratePct: spellRatePct, source: 'spell', minLv: spellMinLv });
        FLAT_DROPS.push({
          mon: m,
          dtype: 'rune',
          targetId: rid,
          targetName: rObj ? rObj.n : rid,
          ratePct: spellRatePct,
          price,
          ev,
          evPer1kHp: ev != null && m.hp > 0 ? (ev / m.hp) * 1000 : null,
          maps: eligibleMaps
        });
      }
    }
  }

  for (const dict of [ITEM_DROPPERS, MAT_DROPPERS, RUNE_DROPPERS]) {
    for (const k of Object.keys(dict)) {
      dict[k].sort((a, b) => b.ratePct - a.ratePct || (a.mon.lv || 0) - (b.mon.lv || 0));
    }
  }

  function groupRuneDroppersByMap(droppers, sortMode = 'density') {
    const mapBuckets = new Map();
    for (const d of (droppers || [])) {
      const reqLv = d.minLv || 0;
      const mapIds = (d.mon.maps || []).filter(Boolean);
      if (!mapIds.length) {
        if (reqLv && Number(d.mon.lv || 0) < reqLv) continue;
        let bucket = mapBuckets.get('__none__');
        if (!bucket) {
          bucket = {
            mapId: '__none__',
            mp: null,
            mapMinLv: 9999,
            maxRatePct: 0,
            sortName: 'zzzzzz',
            seenMons: new Set(),
            monsters: []
          };
          mapBuckets.set('__none__', bucket);
        }
        if (!bucket.seenMons.has(d.mon.id)) {
          bucket.seenMons.add(d.mon.id);
          bucket.monsters.push({ ...d, lvInfo: getMonLvOnMap(null, d.mon) });
          if (d.ratePct > bucket.maxRatePct) bucket.maxRatePct = d.ratePct;
        }
        continue;
      }
      for (const mpId of mapIds) {
        const mp = MAP[mpId] || null;
        const lvInfo = getMonLvOnMap(mp, d.mon);
        if (reqLv && lvInfo.max < reqLv) continue;
        let bucket = mapBuckets.get(mpId);
        if (!bucket) {
          bucket = {
            mapId: mpId,
            mp,
            mapMinLv: mp ? parseMapMinLv(mp) : 9999,
            maxRatePct: 0,
            sortName: mp ? mp.n : mpId,
            seenMons: new Set(),
            monsters: []
          };
          mapBuckets.set(mpId, bucket);
        }
        if (!bucket.seenMons.has(d.mon.id)) {
          bucket.seenMons.add(d.mon.id);
          bucket.monsters.push({ ...d, lvInfo });
          if (d.ratePct > bucket.maxRatePct) bucket.maxRatePct = d.ratePct;
        }
      }
    }
    const groups = Array.from(mapBuckets.values());
    for (const g of groups) {
      g.monsters.sort((a, b) =>
        b.ratePct - a.ratePct ||
        a.lvInfo.min - b.lvInfo.min ||
        String(a.mon.n || '').localeCompare(String(b.mon.n || ''))
      );
    }
    groups.sort((a, b) => {
      if (a.mapId === '__none__' && b.mapId !== '__none__') return 1;
      if (b.mapId === '__none__' && a.mapId !== '__none__') return -1;
      if (sortMode === 'level') {
        return a.mapMinLv - b.mapMinLv ||
          b.monsters.length - a.monsters.length ||
          b.maxRatePct - a.maxRatePct ||
          a.sortName.localeCompare(b.sortName);
      }
      return b.maxRatePct - a.maxRatePct ||
        b.monsters.length - a.monsters.length ||
        a.mapMinLv - b.mapMinLv ||
        a.sortName.localeCompare(b.sortName);
    });
    return groups;
  }

  const RUNE_MAP_COUNTS = {};
  for (const rid of Object.keys(RUNES)) {
    const groups = groupRuneDroppersByMap(RUNE_DROPPERS[rid] || []);
    RUNE_MAP_COUNTS[rid] = groups.filter((g) => g.mapId !== '__none__').length;
  }

  // Monster Art Cards (s2.lore.arts + bl_card_*)
  const LORE_CFG = S2.lore || {};
  const CARD_CFG = LORE_CFG.card || { rate: 0.0001, price: 500, priceBoss: 5000 };
  const CARD_RATE_PCT = Number(CARD_CFG.rate || 0.0001) * 100;
  const CARD_BY_MON = {};
  const CARDS_LIST = (LORE_CFG.arts || []).map((a) => {
    const cardId = 'bl_card_' + a.t;
    const matObj = MAT[cardId];
    const monObj = MON[a.t] || null;
    const isBoss = !!a.boss;
    const cardName = (matObj && matObj.n) || (a.mon + ' Card');
    const stallPrice = Number(isBoss ? (CARD_CFG.priceBoss || 5000) : (CARD_CFG.price || 500));
    const basePrice = Number((matObj && matObj.p) ?? (isBoss ? 225 : 23));
    const maps = monObj ? (monObj.maps || []).filter(Boolean) : [];
    const el = a.el || (monObj && monObj.el) || 'neutral';
    const passives = (a.apw || []).map((row) => row.join(' · '));
    const apModes = (a.ap || []).map((row) => (Array.isArray(row) ? row[0] : 'A'));
    const elites = (W.monsters || []).filter((m) => m.eliteOf === a.t);
    const cardObj = {
      id: a.t,
      cardId,
      cardName,
      monName: a.mon || (monObj ? monObj.n : a.t),
      artName: a.n || '',
      artDesc: a.d || '',
      boss: isBoss,
      lv: Number(a.lv || (monObj && monObj.lv) || 0),
      el,
      fam: a.fam || '',
      cd: a.cd || 0,
      ratePct: CARD_RATE_PCT,
      stallPrice,
      basePrice,
      passives,
      apModes,
      elites,
      mon: monObj,
      maps
    };
    CARD_BY_MON[a.t] = cardObj;
    if (monObj) {
      FLAT_DROPS.push({
        mon: monObj,
        dtype: 'card',
        targetId: a.t,
        cardMatId: cardId,
        targetName: cardName,
        ratePct: CARD_RATE_PCT,
        price: stallPrice,
        ev: stallPrice * (CARD_RATE_PCT / 100),
        evPer1kHp: monObj.hp > 0 ? ((stallPrice * (CARD_RATE_PCT / 100)) / monObj.hp) * 1000 : null,
        maps
      });
    }
    return cardObj;
  });

  const MAPS_WITH_MONS = (W.maps || []).filter((mp) => (mp.mons || []).length > 0);
  function mapOptionsHtml(selectedId) {
    return MAPS_WITH_MONS
      .slice()
      .sort((a, b) => tr(a.n).localeCompare(tr(b.n)))
      .map((mp) => `<option value="${esc(mp.id)}" ${selectedId === mp.id ? 'selected' : ''}>${esc(tr(mp.n))}${mp.lv ? ' (' + esc(mp.lv) + ')' : ''}</option>`)
      .join('');
  }

  // Smelter & Crafting Value-Add Analysis
  const SMELT_GOODS = (S2.smelt && S2.smelt.goods) || {};
  const SMELT_ANALYSIS = Object.entries((S2.smelt && S2.smelt.recipes) || {}).map(([rid, rc]) => {
    const outId = rc.out;
    const good = SMELT_GOODS[outId] || {};
    const outMat = MAT[outId];
    const outName = good.n || (outMat ? outMat.n : outId);
    const outPrice = Number(good.price != null ? good.price : (outMat && outMat.p != null ? outMat.p : 0));
    const outQty = Number(rc.n || 1);
    const fee = Number(rc.coins || 0);
    let rawCost = 0;
    let hasWildcard = false;
    const inputs = Object.entries(rc.in || {}).map(([mid, qty]) => {
      const isWild = String(mid).startsWith('*');
      if (isWild) hasWildcard = true;
      const mp = isWild ? 0 : Number(matSellPrice(mid) ?? (SMELT_GOODS[mid] && SMELT_GOODS[mid].price) ?? 0);
      rawCost += mp * qty;
      return { id: mid, qty, price: mp, isWild, name: (MAT[mid] && MAT[mid].n) || (SMELT_GOODS[mid] && SMELT_GOODS[mid].n) || mid };
    });
    const totalCost = rawCost + fee;
    const revenue = outPrice * outQty;
    const netProfit = revenue - totalCost;
    const mult = rawCost > 0 ? revenue / rawCost : 0;
    return {
      id: rid,
      outId,
      outName,
      outPrice,
      outQty,
      revenue,
      fee,
      rawCost,
      totalCost,
      netProfit,
      mult,
      lv: rc.lv || 1,
      skill: rc.skill || '',
      xp: rc.xp || 0,
      hasWildcard,
      inputs
    };
  });

  // Unified Market Index (Gear Drops + Material Drops + Cards + Fish + Ore + Wood + Crops + Smelter + Dishes + Runes)
  const UNIFIED_MARKET = [];
  for (const d of FLAT_DROPS) {
    if (d.dtype === 'item') {
      UNIFIED_MARKET.push({
        cat: 'gear',
        dtype: 'item',
        id: d.targetId,
        openKind: 'item',
        spriteKind: 'items',
        name: d.targetName,
        lv: d.mon.lv || 0,
        price: null,
        ev: 0,
        ratePct: d.ratePct,
        el: d.mon.el || 'neutral',
        boss: !!d.mon.boss,
        hp: d.mon.hp || 0,
        evPer1kHp: 0,
        mon: d.mon,
        maps: d.maps || []
      });
      continue;
    }
    if (d.dtype === 'card') {
      UNIFIED_MARKET.push({
        cat: 'card',
        dtype: 'card',
        id: d.targetId,
        cardMatId: d.cardMatId,
        openKind: 'card',
        spriteKind: 'mats',
        name: d.targetName,
        lv: d.mon.lv || 0,
        price: d.price ?? 500,
        ev: d.ev ?? 0,
        ratePct: d.ratePct,
        el: d.mon.el || 'neutral',
        boss: !!d.mon.boss,
        hp: d.mon.hp || 0,
        evPer1kHp: d.evPer1kHp || 0,
        mon: d.mon,
        maps: d.maps || []
      });
      continue;
    }
    if (d.dtype !== 'material' && d.dtype !== 'rune') continue;
    UNIFIED_MARKET.push({
      cat: 'drop',
      dtype: d.dtype,
      id: d.targetId,
      openKind: d.dtype === 'material' ? 'mat' : 'rune',
      spriteKind: d.dtype === 'material' ? 'mats' : null,
      name: d.targetName,
      lv: d.mon.lv || 0,
      price: d.price ?? 0,
      ev: d.ev ?? 0,
      ratePct: d.ratePct,
      el: d.mon.el || 'neutral',
      boss: !!d.mon.boss,
      hp: d.mon.hp || 0,
      evPer1kHp: d.evPer1kHp || 0,
      mon: d.mon,
      maps: d.maps || []
    });
  }
  const LIFE_T = W.lifeTables || {};
  for (const f of (LIFE_T.fish || [])) {
    UNIFIED_MARKET.push({
      cat: 'fish',
      id: f.id,
      openKind: 'mat',
      spriteKind: 'mats',
      name: f.n,
      lv: f.lv || 1,
      price: Number(f.price || 0),
      ev: Number(f.price || 0),
      rod: f.rod || 1,
      when: f.when || 0,
      waters: f.waters || [],
      xp: f.xp || 0
    });
  }
  for (const o of (LIFE_T.ore || [])) {
    const mat = MAT[o.mat];
    const p = Number((mat && mat.p) || 0);
    UNIFIED_MARKET.push({
      cat: 'ore',
      id: o.mat || o.id,
      openKind: 'mat',
      spriteKind: 'mats',
      name: (mat && mat.n) || o.n,
      nodeName: o.n,
      lv: o.lv || 1,
      tier: o.tier || 1,
      hits: o.hits || 0,
      price: p,
      ev: p,
      xp: o.xp || 0
    });
  }
  for (const w of (LIFE_T.wood || [])) {
    const mat = MAT[w.mat];
    const p = Number((mat && mat.p) || 0);
    UNIFIED_MARKET.push({
      cat: 'wood',
      id: w.mat || w.id,
      openKind: 'mat',
      spriteKind: 'mats',
      name: (mat && mat.n) || w.n,
      nodeName: w.n,
      lv: w.lv || 1,
      tier: w.tier || 1,
      hits: w.hits || 0,
      price: p,
      ev: p,
      xp: w.xp || 0
    });
  }
  const seenCrops = new Set();
  for (const c of [...(LIFE_T.crops || []), ...Object.entries(S2.farm || {}).map(([id, v]) => ({ id, ...v }))]) {
    if (seenCrops.has(c.id)) continue;
    seenCrops.add(c.id);
    const mat = MAT[c.mat];
    const p = Number(c.price != null ? c.price : ((mat && mat.p) || 0));
    UNIFIED_MARKET.push({
      cat: 'crop',
      id: c.mat || c.id,
      openKind: 'mat',
      spriteKind: 'mats',
      name: c.n || (mat && mat.n) || c.id,
      lv: c.lv || 1,
      mins: c.mins || 0,
      price: p,
      ev: p,
      xp: c.xp || 0
    });
  }
  for (const sm of SMELT_ANALYSIS) {
    UNIFIED_MARKET.push({
      cat: 'smelt',
      id: sm.outId,
      openKind: 'mat',
      spriteKind: 'mats',
      name: sm.outName,
      lv: sm.lv,
      skill: sm.skill,
      price: sm.outPrice,
      ev: sm.netProfit,
      rawCost: sm.rawCost,
      fee: sm.fee,
      mult: sm.mult,
      outQty: sm.outQty,
      hasWildcard: sm.hasWildcard,
      xp: sm.xp
    });
  }
  function formatBuff(buff) {
    if (!buff) return '–';
    const parts = [];
    if (buff.atk != null) parts.push(`<span class="badge" style="background:rgba(242,92,105,0.18);color:#f25c69;border:1px solid rgba(242,92,105,0.4)">⚔️ ATK +${buff.atk}</span>`);
    if (buff.matk != null) parts.push(`<span class="badge" style="background:rgba(154,92,240,0.18);color:#9a5cf0;border:1px solid rgba(154,92,240,0.4)">🔮 MATK +${buff.matk}</span>`);
    if (buff.taken != null) parts.push(`<span class="badge" style="background:rgba(63,149,255,0.18);color:#3f95ff;border:1px solid rgba(63,149,255,0.4)">🛡️ ${L(`ลดดาเมจ -${buff.taken}%`, `Damage Taken -${buff.taken}%`)}</span>`);
    if (buff.hpReg != null) parts.push(`<span class="badge" style="background:rgba(56,201,122,0.18);color:#38c97a;border:1px solid rgba(56,201,122,0.4)">❤️ ${L(`ฟื้นฟู HP +${buff.hpReg}/5s`, `HP Regen +${buff.hpReg}/5s`)}</span>`);
    if (buff.spReg != null) parts.push(`<span class="badge" style="background:rgba(186,104,200,0.18);color:#ba68c8;border:1px solid rgba(186,104,200,0.4)">💧 ${L(`ฟื้นฟู SP +${buff.spReg}/5s`, `SP Regen +${buff.spReg}/5s`)}</span>`);
    if (buff.spd != null) parts.push(`<span class="badge" style="background:rgba(245,185,66,0.18);color:#f5b942;border:1px solid rgba(245,185,66,0.4)">👟 ${L(`ความเร็ว +${buff.spd}`, `Move Speed +${buff.spd}`)}</span>`);
    return parts.join(' ');
  }

  const DISH_BY_ID = {};
  const DISHES_LIST = ((LIFE_T.dishes || [])).map((d) => {
    const mat = MAT[d.id];
    const sellPrice = Number((mat && mat.p != null) ? mat.p : Math.round(Number(d.coins || 0) * 1.5));
    const cookCost = Number(d.coins || 0);
    const netProfit = sellPrice - cookCost;
    const profitPct = cookCost > 0 ? Math.round((netProfit / cookCost) * 100) : 0;
    let rawCost = 0;
    const ingredients = Object.entries(d.mats || {}).map(([mid, qty]) => {
      const m = MAT[mid];
      const unitPrice = Number(matSellPrice(m) ?? 0);
      const totalMatPrice = unitPrice * qty;
      rawCost += totalMatPrice;
      return { id: mid, qty, unitPrice, totalMatPrice, name: (m && m.n) || mid };
    });
    const totalInvested = rawCost + cookCost;
    const trueProfit = sellPrice - totalInvested;
    const dishObj = {
      ...d,
      mat,
      sellPrice,
      cookCost,
      netProfit,
      profitPct,
      rawCost,
      totalInvested,
      trueProfit,
      ingredients,
      _q: biText(
        d.id, d.n, mat && [mat.n, mat.d], `pot ${d.pot}`, `lv ${d.lv}`,
        d.kind, d.buff,
        ingredients.map((i) => [i.id, i.name, MAT[i.id] && MAT[i.id].n]),
        `${sellPrice}c`, `${cookCost}c`, `${netProfit}c`
      )
    };
    DISH_BY_ID[d.id] = dishObj;
    return dishObj;
  });

  for (const d of DISHES_LIST) {
    UNIFIED_MARKET.push({
      cat: 'dish',
      id: d.id,
      openKind: 'mat',
      spriteKind: 'mats',
      name: (d.mat && d.mat.n) || d.n,
      lv: d.lv || 1,
      price: d.sellPrice,
      cost: d.cookCost,
      ev: d.netProfit,
      profit: d.netProfit,
      profitPct: d.profitPct,
      trueProfit: d.trueProfit,
      pot: d.pot || 1,
      buff: d.buff,
      mats: d.mats,
      kind: d.kind,
      xp: d.xp || 0
    });
  }
  for (const [rid, r] of Object.entries(RUNES)) {
    const prices = r.price || [0, 0, 0];
    UNIFIED_MARKET.push({
      cat: 'rune',
      id: rid,
      openKind: 'rune',
      spriteKind: null,
      name: r.n,
      lv: 1,
      price: Number(prices[2] || prices[0] || 0),
      ev: Number(prices[0] || 0),
      prices,
      kind: r.kind || '',
      on: r.on || ''
    });
  }

  // Stat formatting
  const STAT_N = {
    def: 'DEF', mdef: 'MDEF', hp: 'Max HP', sp: 'Max SP',
    str: 'STR', agi: 'AGI', vit: 'VIT', int: 'INT', dex: 'DEX', luk: 'LUK',
    hit: 'HIT', flee: 'FLEE', watk: 'Weapon ATK'
  };
  const STAT_F = {
    crit: 'Critical', atk: 'ATK', skill: 'Skill Power', cdr: 'Cooldown', spd: 'Move Speed'
  };

  function itemStatsList(it) {
    const out = [];
    if (it.atk) out.push(`ATK +${fmt(it.atk)}`);
    const st = it.st || {};
    for (const [k, label] of Object.entries(STAT_N)) {
      if (st[k] != null && st[k] !== 0) {
        const sign = st[k] > 0 ? '+' : '';
        out.push(`${label} ${sign}${fmt(st[k])}`);
      }
    }
    for (const [k, label] of Object.entries(STAT_F)) {
      if (st[k] != null && st[k] !== 0) {
        const pct = Math.round(st[k] * 1000) / 10;
        const sign = pct > 0 ? '+' : '';
        out.push(`${label} ${sign}${pct}%`);
      }
    }
    return out;
  }

  // Pre-build bilingual full-text search indexes (_q) across all entities
  for (const it of (W.items || [])) {
    const setObj = ITEM_TO_SET[it.id];
    const droppers = ITEM_DROPPERS[it.id] || [];
    const wskNames = (it.wsk || []).map((b) => [b[0], SKILL_MAP[b[0]] && SKILL_MAP[b[0]].n]);
    it._q = biText(
      it.id, it.n, it.d, it.ab, it.s, it.r, `lv ${it.lv || 1}`,
      it.wt, W.wtypes && W.wtypes[it.wt],
      it.el, W.elements && W.elements[it.el],
      it.atk ? `atk ${it.atk}` : '',
      itemStatsList(it), it.st,
      setObj ? [setObj.n, setObj.b2, setObj.b3, setObj.pas] : '',
      wskNames,
      droppers.map((d) => [d.mon.id, d.mon.n])
    );
  }

  for (const cw of CRAFT_WEAPONS_LIST) {
    cw._q = biText(
      cw.id, cw.n, cw.wt, cw.wtName, `grade ${cw.grade}`, `g${cw.grade}`, `lv ${cw.lv}`,
      cw.el, W.elements && W.elements[cw.el], cw.ab,
      cw.item && itemStatsList(cw.item),
      cw.wsk.map((b) => [b[0], SKILL_MAP[b[0]] && SKILL_MAP[b[0]].n]),
      cw.mats.map((m) => [m.id, m.name])
    );
  }

  for (const s of (W.sets || [])) {
    const pcsInfo = (s.pcs || []).map((pid) => {
      const it = IT[pid];
      return it ? [pid, it.n, it.d, it.ab, itemStatsList(it), it.st] : pid;
    });
    s._q = biText(
      s.id, s.n, s.line, `g${s.g}`, `grade ${s.g}`, `lv ${s.lv}`,
      s.b2, s.b3, s.pas, s.bonuses, pcsInfo
    );
  }

  for (const bs of (W.bossSets || [])) {
    const m = MON[bs.boss];
    const hatIt = IT[bs.hat];
    const accIt = IT[bs.acc];
    const wInfo = (bs.w || []).map((wid) => IT[wid] ? [wid, IT[wid].n, IT[wid].ab] : wid);
    bs._q = biText(
      bs.boss, m && m.n, bs.n, bs.text,
      hatIt && [hatIt.n, hatIt.ab, itemStatsList(hatIt)],
      accIt && [accIt.n, accIt.ab, itemStatsList(accIt)],
      wInfo
    );
  }

  for (const m of (W.monsters || [])) {
    const armTypes = (S2.armour && S2.armour.types) || {};
    const bm = S2.bossMoves && S2.bossMoves[m.id];
    const cObj = CARD_BY_MON[m.id];
    m._q = biText(
      m.id, m.n, `lv ${m.lv ?? ''}`,
      m.boss ? 'boss' : 'normal', m.story ? 'story' : '',
      m.el, W.elements && W.elements[m.el],
      m.race, W.races && W.races[m.race],
      m.arm, armTypes[m.arm] && armTypes[m.arm].n, m.st,
      (m.maps || []).map((mpid) => [mpid, MAP[mpid] && MAP[mpid].n]),
      (m.drops || []).map(([tid]) => [tid, IT[tid] && IT[tid].n]),
      (m.mats || []).map(([tid]) => [tid, MAT[tid] && MAT[tid].n]),
      m.rune ? [m.rune[0], RUNES[m.rune[0]] && RUNES[m.rune[0]].n] : '',
      (GUN_DROP_BY_MON[m.id] || []).map((g) => [g.rid, RUNES[g.rid] && RUNES[g.rid].n]),
      cObj ? [cObj.cardName, cObj.artName, cObj.passives] : '',
      bm ? [bm.moves, bm.minion] : ''
    );
  }

  for (const j of (W.jobs || [])) {
    j._q = biText(
      j.id, j.n, j.d, `tier ${j.tier}`,
      j.from && [j.from, JOB[j.from] && JOB[j.from].n],
      (j.wt || []).map((w) => [w, W.wtypes && W.wtypes[w]]),
      (j.lines || []).map((ln) => [ln.id, ln.n, ln.el]),
      (j.sk || []).map((sk) => [sk.id, sk.n, sk.d])
    );
  }

  for (const s of ALL_SKILLS) {
    const boosters = SKILL_BOOSTERS[s.id] || [];
    s._q = biText(
      s.id, s.n, s.d, s.jobId, s.jobName, s.line,
      s.active ? (s.type === 'magic' ? 'magic' : 'attack') : 'passive',
      s.type, s.el, W.elements && W.elements[s.el], s.rg ? `range ${s.rg}` : '',
      boosters.map((b) => [b.item.id, b.item.n])
    );
  }

  for (const mp of (W.maps || [])) {
    const reg = mp.pin && REG[mp.pin[0]];
    const parent = mp.parent && MAP[mp.parent];
    mp._q = biText(
      mp.id, mp.n, mp.lv, mp.kind, mp.secret ? 'secret' : '',
      reg && [reg.id, reg.n],
      parent && [parent.id, parent.n],
      mp.zones,
      (mp.mons || []).map((mid) => MON[mid] ? [mid, MON[mid].n, MON[mid].el, W.elements && W.elements[MON[mid].el]] : mid)
    );
  }

  for (const mat of (W.materials || [])) {
    const droppers = MAT_DROPPERS[mat.id] || [];
    mat._q = biText(
      mat.id, mat.n, mat.d, mat.from, mat.p != null ? `${mat.p}c` : '',
      mat.rare ? 'rare' : '', mat.life ? 'life' : '',
      droppers.map((d) => [d.mon.id, d.mon.n, (d.mon.maps || []).map((mp) => MAP[mp] && MAP[mp].n)])
    );
  }

  for (const c of CARDS_LIST) {
    const fam = c.fam && LORE_CFG.fam && LORE_CFG.fam[c.fam];
    c._q = biText(
      c.id, c.cardId, c.cardName, c.monName, c.artName, c.artDesc,
      c.el, W.elements && W.elements[c.el],
      c.boss ? 'boss 5000' : 'normal 500', `lv ${c.lv}`,
      c.fam, fam && [fam.n, fam.perks],
      c.passives,
      (c.maps || []).map((mp) => [mp, MAP[mp] && MAP[mp].n])
    );
  }

  for (const d of FLAT_DROPS) {
    const extra = d.dtype === 'item' ? (IT[d.targetId] && IT[d.targetId]._q)
      : d.dtype === 'material' ? (MAT[d.targetId] && MAT[d.targetId]._q)
      : d.dtype === 'card' ? (CARD_BY_MON[d.targetId] && CARD_BY_MON[d.targetId]._q)
      : (RUNES[d.targetId] ? biText(RUNES[d.targetId].n, RUNES[d.targetId].t, RUNES[d.targetId].kind, RUNES[d.targetId].on) : '');
    d._q = `${extra || ''} ` + biText(
      d.dtype, d.targetId, d.targetName,
      d.mon.id, d.mon.n, d.mon.el, W.elements && W.elements[d.mon.el],
      d.mon.boss ? 'boss' : 'normal', `lv ${d.mon.lv ?? ''}`,
      (d.maps || []).map((mp) => [mp, MAP[mp] && MAP[mp].n])
    );
  }

  const SMELT_WORK_ORDER_NPCS = {};
  for (const [gid, gv] of Object.entries((S2.orders && S2.orders.givers) || {})) {
    for (const tierList of (gv.goods || [])) {
      for (const id of tierList) {
        (SMELT_WORK_ORDER_NPCS[id] = SMELT_WORK_ORDER_NPCS[id] || []).push(gv.n);
      }
    }
  }
  for (const r of SMELT_ANALYSIS) {
    const good = SMELT_GOODS[r.outId];
    r._q = biText(
      r.id, r.outId, r.outName, r.skill, `lv ${r.lv}`,
      good && good.d,
      r.inputs.map((i) => [i.id, i.name]),
      SMELT_WORK_ORDER_NPCS[r.outId]
    );
  }

  for (const x of UNIFIED_MARKET) {
    const extra = x.cat === 'gear' ? (IT[x.id] && IT[x.id]._q)
      : x.cat === 'card' ? (CARD_BY_MON[x.id] && CARD_BY_MON[x.id]._q)
      : x.cat === 'smelt' ? (SMELT_ANALYSIS.find((r) => r.outId === x.id)?._q || '')
      : (MAT[x.id] && MAT[x.id]._q) || '';
    const wObj = x.when != null ? WHEN_LABELS[x.when] : null;
    x._q = `${extra} ` + biText(
      x.cat, x.id, x.name, x.nodeName, x.skill, x.kind, x.on,
      x.waters, wObj && [wObj.th, wObj.en],
      x.el, W.elements && W.elements[x.el],
      x.mon && [x.mon.id, x.mon.n],
      (x.maps || []).map((mp) => [mp, MAP[mp] && MAP[mp].n]),
      `lv ${x.lv ?? ''}`, x.price != null ? `${x.price}c` : ''
    );
  }

  for (const qObj of (W.quests || [])) {
    qObj._q = biText(qObj.id, qObj.t, qObj.ch, qObj.map, `lv ${qObj.lv ?? 1}`, qObj.obj);
  }

  const RUNES_LIST = Object.entries(RUNES).map(([id, r]) => {
    const droppers = RUNE_DROPPERS[id] || [];
    const spellEls = SPELL_ELS_BY_RUNE[id] || [];
    const groups = groupRuneDroppersByMap(droppers);
    return {
      id,
      ...r,
      _q: biText(
        id, r.n, r.kind, r.on, r.t, r.price,
        r.el, W.elements && W.elements[r.el],
        spellEls, spellEls.map((el) => W.elements && W.elements[el]),
        droppers.map((d) => [d.mon.id, d.mon.n]),
        groups.filter((g) => g.mapId !== '__none__').map((g) => [g.mapId, g.mp && g.mp.n])
      )
    };
  });
  const RELICS_LIST = Object.entries((S2.relics && S2.relics.list) || {}).map(([id, rel]) => ({
    id,
    ...rel,
    _q: biText(id, rel.n, rel.el, W.elements && W.elements[rel.el], rel.gain, rel.price)
  }));
  const KEYSTONES_LIST = Object.entries((S2.keystone && S2.keystone.branches) || {}).map(([id, ks]) => ({
    id,
    ...ks,
    _q: biText(id, ks.n, ks.small, ks.gain, ks.price)
  }));

  const HIGH_DROPS_BADGE = FLAT_DROPS.filter((d) => d.dtype === 'material' && d.ratePct >= 5 && (d.price || 0) >= 5).length;

  // ------------------------------------------------------------------ Navigation Config (Grouped for easy scanning)
  const NAV_ITEMS = [
    { id: 'overview', group: 'farm', icon: '📊', th: 'ภาพรวม & เริ่มด่วน', en: 'Overview & Quick Start', count: null },
    { id: 'highdrops', group: 'farm', icon: '🏆', th: 'ของดรอปแพง + เรทสูง', en: 'High-Value Drops', count: HIGH_DROPS_BADGE },
    { id: 'market', group: 'farm', icon: '💰', th: 'ฟาร์มเงิน & กรองราคา', en: 'Price & Farm Filter', count: UNIFIED_MARKET.length },
    { id: 'cooking', group: 'farm', icon: '🍲', th: 'ทำอาหาร & เมนูอาหาร', en: 'Cooking & Dishes', count: DISHES_LIST.length },

    { id: 'guides', group: 'build', icon: '🧭', th: 'คู่มือบิลด์ (Guides)', en: 'Build Guides', count: 2 },
    { id: 'runes', group: 'build', icon: '🔮', th: 'รูน, เรลิก & คีย์สโตน', en: 'Runes & Relics', count: Object.keys(RUNES).length },
    { id: 'cards', group: 'build', icon: '🃏', th: 'การ์ดมอนสเตอร์', en: 'Monster Cards', count: CARDS_LIST.length },
    { id: 'items', group: 'build', icon: '⚔️', th: 'อาวุธ & อุปกรณ์', en: 'Items & Gear', count: (W.items || []).length },
    { id: 'craft', group: 'build', icon: '🔨', th: 'อาวุธคราฟต์ (Forge)', en: 'Craft Weapons (Forge)', count: CRAFT_WEAPONS_LIST.length },
    { id: 'sets', group: 'build', icon: '🛡️', th: 'เซ็ตอุปกรณ์', en: 'Equipment Sets', count: (W.sets || []).length + (W.bossSets || []).length },
    { id: 'jobs', group: 'build', icon: '🧙', th: 'อาชีพ & สกิล', en: 'Jobs & Skills', count: (W.jobs || []).length },

    { id: 'drops', group: 'world', icon: '💎', th: 'ค้นหาดรอป & วัตถุดิบ', en: 'Drops & Materials', count: FLAT_DROPS.length },
    { id: 'monsters', group: 'world', icon: '👾', th: 'มอนสเตอร์ & บอส', en: 'Monsters & Bosses', count: (W.monsters || []).length },
    { id: 'maps', group: 'world', icon: '🗺️', th: 'แผนที่ & โลก', en: 'Maps & World', count: (W.maps || []).length },

    { id: 'quests', group: 'sys', icon: '📜', th: 'เควสต์ & สกิลชีวิต', en: 'Quests & Life Skills', count: (W.quests || []).length },
    { id: 'season2', group: 'sys', icon: '🌙', th: 'Season 2 & Export', en: 'Season 2 & Export', count: null }
  ];

  const NAV_GROUPS = [
    { id: 'farm', th: 'หน้าหลัก & ฟาร์มเงิน', en: 'Home & Farming' },
    { id: 'build', th: 'บิลด์ & ตัวละคร', en: 'Builds & Gear' },
    { id: 'world', th: 'โลก, มอนสเตอร์ & ดรอป', en: 'World & Drops' },
    { id: 'sys', th: 'เควสต์ & ระบบเกม', en: 'Quests & Systems' }
  ];

  function renderNav() {
    $('#navMenu').innerHTML = NAV_GROUPS.map((grp) => {
      const itemsHtml = NAV_ITEMS.filter((it) => it.group === grp.id).map((item) => {
        const label = L(item.th, item.en);
        const badge = item.count != null ? `<span class="nav__badge">${fmt(item.count)}</span>` : '';
        return `<button type="button" class="nav__item ${state.view === item.id ? 'is-active' : ''}" data-view="${item.id}">
          <span class="nav__left"><span class="nav__icon">${item.icon}</span><span class="nav__label">${esc(label)}</span></span>
          ${badge}
        </button>`;
      }).join('');
      return `<div class="nav__group">${esc(L(grp.th, grp.en))}</div>${itemsHtml}`;
    }).join('');
    $('#seasonBadge').textContent = W.season || 'SS2 · v0.2';
    $('#buildInfo').textContent = `Built: ${String(W.at || '').slice(0, 10)} · ${fmt(Object.keys(DATA_TR).length)} TH strings`;
    $('#langPillTH').classList.toggle('is-on', state.lang === 'th');
    $('#langPillEN').classList.toggle('is-on', state.lang === 'en');
    $('#globalSearchInput').placeholder = L('ค้นหา มอนสเตอร์ ไอเทม อาชีพ สกิล แผนที่... (Ctrl+K)', 'Search monsters, items, jobs, skills, maps... (Ctrl+K)');
  }

  function setView(viewId) {
    if (!NAV_ITEMS.some((x) => x.id === viewId)) viewId = 'overview';
    state.view = viewId;
    if (location.hash !== '#' + viewId) {
      history.replaceState(null, '', '#' + viewId);
    }
    renderNav();
    renderCurrentView();
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ------------------------------------------------------------------ Pagination Helper
  function renderPager(total, perPage, page, extraAttrs = '') {
    const pages = Math.max(1, Math.ceil(total / perPage));
    const cur = Math.min(page, pages - 1);
    const nums = [];
    for (let i = 0; i < pages; i++) {
      if (i < 2 || i >= pages - 2 || Math.abs(i - cur) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== -1) nums.push(-1);
    }
    return `<div class="pager">
      <div class="muted">${L('ทั้งหมด', 'Total')} <strong class="num">${fmt(total)}</strong> ${L('รายการ', 'entries')} · ${L('หน้า', 'Page')} ${cur + 1}/${pages}</div>
      <div class="pager__btns">
        <button type="button" class="pager__btn" ${extraAttrs} data-page="${cur - 1}" ${cur <= 0 ? 'disabled' : ''}>◀</button>
        ${nums.map((n) => n < 0
          ? '<span class="muted" style="padding:0 4px">…</span>'
          : `<button type="button" class="pager__btn ${n === cur ? 'is-on' : ''}" ${extraAttrs} data-page="${n}">${n + 1}</button>`
        ).join('')}
        <button type="button" class="pager__btn" ${extraAttrs} data-page="${cur + 1}" ${cur >= pages - 1 ? 'disabled' : ''}>▶</button>
      </div>
    </div>`;
  }

  // ------------------------------------------------------------------ What's New panel (from data/new_ids.js)
  const SMELT_BY_OUT = Object.fromEntries(SMELT_ANALYSIS.map((r) => [r.outId, r]));

  function buildWhatsNew() {
    const n = NEW_RAW;
    const runes = (n.runes || []).filter((id) => RUNES[id]);
    const items = (n.items || []).filter((id) => IT[id]);
    const setsNew = (n.sets || []).filter((id) => SET[id]);
    const bossSetsNew = (n.bossSets || []).filter((id) => BOSS_SET_BY_BOSS[id]);
    const mats = (n.materials || []);
    const tierMats = mats.filter((id) => /^bl_rune_/.test(id));
    const otherMats = mats.filter((id) => !/^bl_rune_/.test(id) && MAT[id]);
    const ticketMats = otherMats.filter((id) => /^tk_/.test(id));
    const fashionMats = otherMats.filter((id) => /^fc_/.test(id));
    const restMats = otherMats.filter((id) => !/^tk_|^fc_/.test(id));
    const upd = (n.updatedMonsters || []).filter((id) => MON[id]);
    const total = runes.length + items.length + setsNew.length + bossSetsNew.length + otherMats.length + upd.length + (n.monsters || []).length + (n.maps || []).length + (n.skills || []).length + (n.quests || []).length + (n.cards || []).length;
    if (!total) return '';

    const chip = (kind, id, icon, label) => `<button type="button" class="chip-link" data-open="${kind}" data-id="${esc(id)}">${icon}<span>${esc(label)}</span><span class="new-badge">NEW</span></button>`;
    const sect = (title, body) => body ? `<div style="margin-top:12px"><div style="font-size:12.5px;font-weight:700;color:var(--text-1);margin-bottom:6px">${title}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${body}</div></div>` : '';
    const noteLine = (txt) => `<span class="muted" style="font-size:12.5px">${txt}</span>`;

    const runeChips = runes.map((id) => chip('rune', id, atlasImg('mats', `bl_rune_${id}_1`, 24), tr(RUNES[id].n))).join('');
    const setChips = setsNew.map((id) => chip('set', id, '🛡️', tr(SET[id].n))).join('') + bossSetsNew.map((id) => chip('bossset', id, '👑', tr(BOSS_SET_BY_BOSS[id].n))).join('');
    const itemChips = items.slice(0, 24).map((id) => chip('item', id, itemSprite(IT[id], 24), tr(IT[id].n))).join('');
    const moreItems = items.length > 24 ? noteLine(`+${items.length - 24} ${L('ชิ้นอื่น (ดูป้าย NEW ในหน้าอาวุธ & อุปกรณ์)', 'more (see NEW tags on Items page)')}`) : '';
    const matChips = restMats.slice(0, 24).map((id) => chip('mat', id, atlasImg('mats', id, 22), tr(MAT[id].n))).join('');
    const updChips = upd.slice(0, 16).map((id) => `<button type="button" class="chip-link" data-open="monster" data-id="${esc(id)}">${monSprite(MON[id], 22)}<span>${esc(tr(MON[id].n))}</span><span class="new-badge new-badge--upd">UPDATED</span></button>`).join('');
    const moreUpd = upd.length > 16 ? noteLine(`+${upd.length - 16} ${L('ตัวอื่น (ดูป้าย UPDATED ในหน้ามอนสเตอร์)', 'more (see UPDATED tags on the Monsters page)')}`) : '';

    const extras = [];
    if (ticketMats.length) extras.push(`🎫 ${ticketMats.length} ${L('ตั๋ว AUTO / การ์ดแคมป์ / สัตว์เลี้ยง', 'AUTO / Campfire-Card / Pet tickets')}`);
    if (fashionMats.length) extras.push(`👗 ${fashionMats.length} ${L('วัตถุดิบแฟชั่น (หมวก / ชุด)', 'fashion materials (hats / robes)')}`);
    if (tierMats.length) extras.push(`🔮 ${tierMats.length} ${L('ชิ้นรูนขั้น I–III', 'rune tier items I–III')}`);

    return `
      <section class="panel" style="margin-bottom:16px;border-color:rgba(245,185,66,0.45)">
        <h2 class="panel__title">
          <span>🆕 ${L('ของใหม่ในอัปเดตล่าสุด', "What's New in the Latest Update")}</span>
          <span class="muted" style="font-size:12px">${esc(String(n.at || ''))} · ${L('เทียบกับ', 'vs')} <code>${esc(String(n.since || ''))}</code></span>
        </h2>
        <div style="font-size:12.5px;color:var(--text-1);display:flex;gap:14px;flex-wrap:wrap">
          <span>🔮 <strong>${runes.length}</strong> ${L('รูนใหม่', 'new runes')}</span>
          <span>⚔️ <strong>${items.length}</strong> ${L('ไอเทมใหม่', 'new items')}</span>
          ${setsNew.length + bossSetsNew.length ? `<span>🛡️ <strong>${setsNew.length + bossSetsNew.length}</strong> ${L('เซ็ตใหม่', 'new sets')}</span>` : ''}
          <span>📦 <strong>${mats.length}</strong> ${L('วัตถุดิบใหม่', 'new materials')}</span>
          <span>🔄 <strong>${upd.length}</strong> ${L('มอนสเตอร์ที่ตารางดรอปเปลี่ยน', 'monsters with changed drops')}</span>
        </div>
        ${sect(`🔮 ${L('รูนใหม่', 'New Runes')} (${runes.length})`, runeChips)}
        ${sect(`🛡️ ${L('เซ็ตอุปกรณ์ใหม่', 'New Equipment Sets')} (${setsNew.length + bossSetsNew.length})`, setChips)}
        ${sect(`⚔️ ${L('ไอเทมใหม่', 'New Items')} (${items.length})`, itemChips + moreItems)}
        ${sect(`📦 ${L('วัตถุดิบ / ไอเทมอื่นๆ ใหม่', 'Other New Materials')}`, matChips + (extras.length ? noteLine(extras.join(' · ')) : ''))}
        ${sect(`🔄 ${L('มอนสเตอร์ที่ดรอปเปลี่ยน', 'Monsters with Changed Drops')} (${upd.length})`, updChips + moreUpd)}
      </section>`;
  }

  // ------------------------------------------------------------------ VIEW 1: OVERVIEW
  function renderOverview() {
    const mons = W.monsters || [];
    const items = W.items || [];
    const bosses = mons.filter((m) => m.boss);
    const kpis = [
      { view: 'highdrops', icon: '🏆', label: L('ของดรอปแพง + เรทสูง', 'High-Value Drops'), val: HIGH_DROPS_BADGE, sub: L('เรท ≥ 5% · ขายลุงโกโก้ได้ทันที', 'Rate ≥ 5% · Vendor Ready') },
      { view: 'items', icon: '⚔️', label: L('ไอเทม & อาวุธ', 'Items & Weapons'), val: items.length, sub: `${items.filter((x) => x.s === 'weapon').length} ${L('อาวุธ', 'weapons')}` },
      { view: 'monsters', icon: '👾', label: L('มอนสเตอร์', 'Monsters'), val: mons.length, sub: `${bosses.length} ${L('บอส', 'bosses')}` },
      { view: 'cooking', icon: '🍲', label: L('ทำอาหาร & เมนู', 'Cooking & Dishes'), val: DISHES_LIST.length, sub: L('บัฟ 30 นาที · กำไร +50%', '30m Buff · +50% Profit') },
      { view: 'maps', icon: '🗺️', label: L('แผนที่', 'Maps'), val: (W.maps || []).length, sub: `${(W.regions || []).length} ${L('ภูมิภาค', 'regions')}` },
      { view: 'jobs', icon: '🧙', label: L('อาชีพ & สกิล', 'Jobs & Skills'), val: (W.jobs || []).length, sub: `${ALL_SKILLS.length} ${L('สกิล', 'skills')}` },
      { view: 'drops', icon: '💎', label: L('วัตถุดิบ & ดรอป', 'Materials & Drops'), val: (W.materials || []).length, sub: `${fmt(FLAT_DROPS.length)} ${L('รายการดรอป', 'drop links')}` },
      { view: 'sets', icon: '🛡️', label: L('เซ็ตอุปกรณ์', 'Equipment Sets'), val: (W.sets || []).length, sub: `+ ${(W.bossSets || []).length} ${L('เซ็ตบอส', 'boss sets')}` },
      { view: 'runes', icon: '🔮', label: L('รูน & เรลิก', 'Runes & Relics'), val: Object.keys(RUNES).length, sub: `${Object.keys((S2.relics && S2.relics.list) || {}).length} ${L('เรลิก', 'relics')}` },
      { view: 'quests', icon: '📜', label: L('เควสต์', 'Quests'), val: (W.quests || []).length, sub: `${(W.life || []).length} ${L('สกิลชีวิต', 'life skills')}` }
    ];

    const countBy = (arr, keyFn) => {
      const map = {};
      for (const x of arr) {
        const k = keyFn(x) || 'unknown';
        map[k] = (map[k] || 0) + 1;
      }
      return Object.entries(map).sort((a, b) => b[1] - a[1]);
    };

    const slots = countBy(items, (x) => x.s);
    const rarities = countBy(items, (x) => x.r);
    const monEls = countBy(mons, (x) => x.el || 'neutral');
    const monArms = countBy(mons, (x) => x.arm || 'flesh');

    const renderBars = (entries, maxVal, colorFn, labelFn) =>
      `<div class="bar-list">${entries.map(([k, v]) => `
        <div class="bar-row">
          <div class="bar-row__label">${labelFn(k)}</div>
          <div class="bar-row__track"><div class="bar-row__fill" style="width:${Math.max(4, (v / maxVal) * 100)}%;background:${colorFn(k)}"></div></div>
          <div class="bar-row__val">${fmt(v)}</div>
        </div>`).join('')}</div>`;

    const topBosses = bosses.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0)).slice(0, 8);
    const topExp = mons.filter((m) => !m.boss && (m.exp || 0) > 0).sort((a, b) => (b.exp || 0) - (a.exp || 0)).slice(0, 8);

    // XP Curve SVG
    const xpArr = S2.xp || [];
    let xpSvg = '<div class="muted">No XP table</div>';
    if (xpArr.length) {
      const w = 640, h = 190, padL = 50, padR = 12, padT = 14, padB = 26;
      const maxXp = Math.max(...xpArr);
      const pts = xpArr.map((v, i) => {
        const x = padL + (i / Math.max(1, xpArr.length - 1)) * (w - padL - padR);
        const y = h - padB - (v / maxXp) * (h - padT - padB);
        return [x, y];
      });
      const poly = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
      const area = `${padL},${h - padB} ${poly} ${w - padR},${h - padB}`;
      xpSvg = `<svg class="svg-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f5b942" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#f5b942" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="rgba(255,255,255,0.12)"/>
        <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="rgba(255,255,255,0.12)"/>
        <polygon points="${area}" fill="url(#xpGrad)"/>
        <polyline points="${poly}" fill="none" stroke="#f5b942" stroke-width="2.5"/>
        <text x="${padL}" y="${h - 6}" fill="#8f86b3" font-size="11">Lv 1</text>
        <text x="${w / 2}" y="${h - 6}" fill="#8f86b3" font-size="11" text-anchor="middle">Lv ${Math.round(xpArr.length / 2)}</text>
        <text x="${w - padR}" y="${h - 6}" fill="#8f86b3" font-size="11" text-anchor="end">Lv ${xpArr.length}</text>
        <text x="${padL - 6}" y="${padT + 8}" fill="#8f86b3" font-size="10" text-anchor="end">${fmt(maxXp)}</text>
      </svg>`;
    }

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>${L('Night Camp Wiki · ฐานข้อมูลเกมฉบับสมบูรณ์', 'Night Camp Wiki · Complete Game Database')}</h1>
          <p>${L('รวบรวมข้อมูลจาก play.nightcamp.app/wiki พร้อมภาษาไทยและอังกฤษ · คลิกชื่ออะไรก็ได้เพื่อดูรายละเอียด', 'Scraped from play.nightcamp.app/wiki with full Thai & English support · Click any name for full details')} · <code>${esc(W.season || 'SS2')}</code> (${esc((S2 && S2.version) || '')})</p>
        </div>
        <button type="button" class="btn btn--gold" data-jump="season2">📦 ${L('ดาวน์โหลด JSON / CSV', 'Export JSON / CSV')}</button>
      </div>

      <div class="quick-actions">
        <button type="button" class="quick-card" data-jump="drops">
          <span class="quick-card__icon">💎</span>
          <div>
            <div class="quick-card__title">${L('หาที่ดรอปของ & วัตถุดิบ', 'Find Any Drop / Material')}</div>
            <div class="quick-card__desc">${L(`ค้นหาจุดดรอป ${fmt(FLAT_DROPS.length)} รายการ แยกตามแมพและเลเวล`, `Search ${fmt(FLAT_DROPS.length)} drops by map & level`)}</div>
          </div>
        </button>
        <button type="button" class="quick-card" data-jump="runes">
          <span class="quick-card__icon">🔮</span>
          <div>
            <div class="quick-card__title">${L(`เช็คที่ดรอปรูน (${Object.keys(RUNES).length} รูน)`, `Rune Drop Finder (${Object.keys(RUNES).length})`)}</div>
            <div class="quick-card__desc">${L('จัดกลุ่มตามแมพให้เลย ครบทั้งรูนทั่วไป ปืน ไฟ โปรเจกไทล์ อีลิต และเวท', 'Grouped by best map across all 7 rune rules')}</div>
          </div>
        </button>
        <button type="button" class="quick-card" data-jump="highdrops">
          <span class="quick-card__icon">🏆</span>
          <div>
            <div class="quick-card__title">${L('ฟาร์มเงินคุ้มสุด (เรทสูง+แพง)', 'Best Coin Farming Drops')}</div>
            <div class="quick-card__desc">${L('คัดของขายลุงโกโก้ได้ทันที เรียงตามเงินเฉลี่ยต่อตัว & ความคุ้มเลือด', 'Vendor-ready drops ranked by EV/Kill & Coin/1k HP')}</div>
          </div>
        </button>
        <button type="button" class="quick-card" data-jump="monsters">
          <span class="quick-card__icon">👾</span>
          <div>
            <div class="quick-card__title">${L('มอนสเตอร์, อีลิต & บอส', 'Monsters, Elites & Bosses')}</div>
            <div class="quick-card__desc">${L('ดูสเตตัส สกิลมอน แมพเกิด การ์ด และของดรอปครบทุกตัว', 'Inspect stats, skills, spawn maps, cards & drops')}</div>
          </div>
        </button>
      </div>

      ${buildWhatsNew()}

      <div class="kpi-grid">
        ${kpis.map((k) => `
          <div class="kpi-card" data-jump="${k.view}">
            <div class="kpi-card__top"><span>${esc(k.label)}</span><span>${k.icon}</span></div>
            <div class="kpi-card__val">${fmt(k.val)}</div>
            <div class="kpi-card__sub">${esc(k.sub)}</div>
          </div>`).join('')}
      </div>

      <div class="grid-2">
        <section class="panel">
          <h2 class="panel__title"><span>⚔️ ${L('สัดส่วนไอเทมตามช่องสวมใส่', 'Items by Slot')}</span><span class="muted num">${fmt(items.length)}</span></h2>
          ${renderBars(slots, slots[0][1], () => 'linear-gradient(90deg, #8a4fe0, #f5b942)', (k) => esc(tr(k.toUpperCase())))}
        </section>
        <section class="panel">
          <h2 class="panel__title"><span>✨ ${L('ไอเทมตามระดับความหายาก', 'Items by Rarity')}</span><span class="muted num">${fmt(items.length)}</span></h2>
          ${renderBars(rarities, rarities[0][1], (k) => RAR_COLOR[k] || '#8a8499', (k) => esc(tr(k)))}
        </section>
      </div>

      <div class="grid-2">
        <section class="panel">
          <h2 class="panel__title"><span>🔥 ${L('มอนสเตอร์แยกตามธาตุ', 'Monsters by Element')}</span><span class="muted num">${fmt(mons.length)}</span></h2>
          ${renderBars(monEls, monEls[0][1], (k) => EL_COLOR[k] || '#8d8578', (k) => `${elIcon(k, 14)}<span>${esc(tr((W.elements && W.elements[k]) || k))}</span>`)}
        </section>
        <section class="panel">
          <h2 class="panel__title"><span>🛡️ ${L('มอนสเตอร์แยกตามประเภทเกราะ (Season 2)', 'Monsters by Armor Type (Season 2)')}</span><span class="muted num">${fmt(mons.length)}</span></h2>
          ${renderBars(monArms, monArms[0][1], (k) => ARM_COLOR[k] || '#8a94a6', (k) => {
            const info = S2.armour && S2.armour.types && S2.armour.types[k];
            return esc(tr(info ? info.n : k));
          })}
        </section>
      </div>

      <div class="grid-2">
        <section class="panel">
          <h2 class="panel__title"><span>💀 ${L('บอส HP สูงสุด', 'Top Bosses by HP')}</span></h2>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('มอนสเตอร์', 'Monster')}</th><th>Lv</th><th>${L('ธาตุ', 'El')}</th><th style="text-align:right">HP</th></tr></thead>
            <tbody>
              ${topBosses.map((m) => `<tr data-open="monster" data-id="${esc(m.id)}">
                <td><div class="name-cell">${monSprite(m, 34)}<div>${nameHtml(m.n)}</div></div></td>
                <td class="num">${m.lv ?? '–'}</td>
                <td>${elIcon(m.el, 18)}</td>
                <td class="num" style="text-align:right;color:var(--red);font-weight:700">${fmt(m.hp)}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </section>
        <section class="panel">
          <h2 class="panel__title"><span>⭐ ${L('มอนสเตอร์ทั่วไปที่ให้ EXP สูงสุด', 'Top Normal Monsters by EXP')}</span></h2>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('มอนสเตอร์', 'Monster')}</th><th>Lv</th><th style="text-align:right">EXP</th><th style="text-align:right">JEXP</th></tr></thead>
            <tbody>
              ${topExp.map((m) => `<tr data-open="monster" data-id="${esc(m.id)}">
                <td><div class="name-cell">${monSprite(m, 34)}<div>${nameHtml(m.n)}</div></div></td>
                <td class="num">${m.lv ?? '–'}</td>
                <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmt(m.exp)}</td>
                <td class="num" style="text-align:right">${fmt(m.jexp)}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </section>
      </div>

      <section class="panel">
        <h2 class="panel__title"><span>📈 ${L('กราฟ EXP ต่อเลเวล (Lv 1–98)', 'Level 1–98 XP Requirement Curve')}</span></h2>
        ${xpSvg}
      </section>
    `;

    $('#mainView').querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => setView(el.dataset.jump));
    });
  }

  // ------------------------------------------------------------------ VIEW: MARKET & PRICE FILTER
  function renderMarket() {
    const st = state.market;
    if (st.tab === 'craft') {
      renderCraftAnalyzer();
      return;
    }

    const q = norm(st.q);
    const minP = numOrNull(st.minPrice);
    const maxP = numOrNull(st.maxPrice);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);
    const minR = numOrNull(st.minRate);
    const maxRod = numOrNull(st.maxRod);

    const cats = [
      ['all', L('ทั้งหมด', 'All')],
      ['drop', L('วัตถุดิบดรอป', 'Material Drops')],
      ['gear', L('ไอเทม/อาวุธดรอป', 'Gear Drops')],
      ['card', L('การ์ดมอนสเตอร์', 'Monster Cards')],
      ['fish', L('ปลา', 'Fish')],
      ['ore', L('แร่', 'Ore')],
      ['wood', L('ไม้', 'Wood')],
      ['crop', L('พืชผัก', 'Crops')],
      ['smelt', L('ของหลอม (Smelt)', 'Smelted')],
      ['dish', L('อาหาร', 'Dishes')],
      ['rune', L('รูน', 'Runes')]
    ];
    const catCounts = { all: UNIFIED_MARKET.length };
    for (const row of UNIFIED_MARKET) catCounts[row.cat] = (catCounts[row.cat] || 0) + 1;
    const isDropCat = (c) => c === 'drop' || c === 'gear' || c === 'card';

    let list = UNIFIED_MARKET.filter((x) => {
      if (st.cat !== 'all' && x.cat !== st.cat) return false;
      if (minP != null && (x.price == null || x.price < minP)) return false;
      if (maxP != null && (x.price == null || x.price > maxP)) return false;
      if (minLv != null || maxLv != null) {
        if (isDropCat(x.cat) && x.mon) {
          if (!hasSpawnInLvRange(x.mon, x.maps, st.map, minLv, maxLv)) return false;
        } else {
          if (minLv != null && (x.lv ?? 0) < minLv) return false;
          if (maxLv != null && (x.lv ?? 0) > maxLv) return false;
        }
      }
      if (st.el) {
        if (!isDropCat(x.cat) || x.el !== st.el) return false;
      }
      if (st.map) {
        if (!isDropCat(x.cat) || !(x.maps || []).includes(st.map)) return false;
      }
      if (minR != null) {
        if (!isDropCat(x.cat) || (x.ratePct || 0) <= minR) return false;
      }
      if (st.monType !== 'all') {
        if (!isDropCat(x.cat)) return false;
        if (st.monType === 'boss' && !x.boss) return false;
        if (st.monType === 'normal' && x.boss) return false;
      }
      if (st.when !== 'all') {
        if (x.cat !== 'fish' || String(x.when) !== st.when) return false;
      }
      if (maxRod != null) {
        if (x.cat !== 'fish' || (x.rod || 1) > maxRod) return false;
      }
      if (q && !matchesQuery(x._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = 0, vb = 0;
      if (st.sort === 'ev') { va = a.ev ?? -1; vb = b.ev ?? -1; }
      else if (st.sort === 'price') { va = a.price ?? -1; vb = b.price ?? -1; }
      else if (st.sort === 'rate') { va = a.ratePct ?? -1; vb = b.ratePct ?? -1; }
      else if (st.sort === 'lv') {
        const ra = isDropCat(a.cat) && a.mon ? getDropLvRange(a.mon, a.maps, st.map, minLv, maxLv) : null;
        const rb = isDropCat(b.cat) && b.mon ? getDropLvRange(b.mon, b.maps, st.map, minLv, maxLv) : null;
        va = ra ? (st.dir > 0 ? ra.min : ra.max) : (a.lv ?? 0);
        vb = rb ? (st.dir > 0 ? rb.min : rb.max) : (b.lv ?? 0);
      }
      else if (st.sort === 'hp') { va = a.hp ?? 0; vb = b.hp ?? 0; }
      else if (st.sort === 'evPerHp') { va = a.evPer1kHp ?? 0; vb = b.evPer1kHp ?? 0; }
      else { va = tr(a.name); vb = tr(b.name); }
      if (typeof va === 'number') return (va - vb) * st.dir;
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const slice = list.slice(st.page * PER, st.page * PER + PER);

    const catColor = { drop: '#3f95ff', gear: '#e667ad', card: '#f5b942', fish: '#3aa6c4', ore: '#ff8f3f', wood: '#38c97a', crop: '#c99a0a', smelt: '#f5b942', dish: '#e667ad', rune: '#9a5cf0' };
    const catLabel = Object.fromEntries(cats);
    const elOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>💰 ${L('ฟาร์มเงิน & ตัวกรองราคาทุกหมวด', 'Price, Level & Life Resource Filter')}</h1>
          <p>${L('กรองราคา เลเวล มอนสเตอร์ แมพ ธาตุ % ดรอป การ์ด ปลา (เวลา/เบ็ด) แร่ ไม้ พืชผัก ของหลอม และรูน ในหน้าเดียว', 'Unified filter across gear/material/card drops, maps, elements, fish, ore, wood, crops, smelted goods, and runes')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn is-on" data-mktab="filter">🔍 ${L('กรองราคา & แหล่งฟาร์ม', 'Unified Filter')} (${fmt(UNIFIED_MARKET.length)})</button>
        <button type="button" class="tab-btn" data-mktab="craft">🔥 ${L('วิเคราะห์กำไรคราฟต์ / หลอมแร่', 'Crafting & Smelter Value-Add')} (${SMELT_ANALYSIS.length})</button>
        <button type="button" class="tab-btn" data-view="highdrops">🏆 ${L('ของดรอปแพง + เรทสูง', 'High-Value High-Rate Drops')} (${HIGH_DROPS_BADGE})</button>
      </div>

      <div class="tabs">
        ${cats.map(([k, lbl]) => `<button type="button" class="tab-btn ${st.cat === k ? 'is-on' : ''}" data-mkcat="${k}">${esc(lbl)} (${fmt(catCounts[k] || 0)})</button>`).join('')}
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="chip-link" data-preset="water30">💧 ${L('ธาตุน้ำ Lv≤30 ดรอป>30%', 'Water Lv≤30 Drop>30%')}</button>
        <button type="button" class="chip-link" data-preset="early">🌱 ${L('ต้นเกม Lv≤30 เฉลี่ยแพงสุด', 'Early Lv≤30 Best EV')}</button>
        <button type="button" class="chip-link" data-preset="cards">🃏 ${L('การ์ดบอส (5,000c)', 'Boss Cards (5,000c)')}</button>
        <button type="button" class="chip-link" data-preset="fishnight">🌙 ${L('ปลากลางคืน เบ็ด≤2', 'Night Fish Rod≤2')}</button>
        <button type="button" class="chip-link" data-preset="orewood">⛏️ ${L('แร่ทั้งหมด', 'All Ores')}</button>
        <button type="button" class="chip-link" data-preset="smelt">🔥 ${L('ของหลอมกำไรสูง', 'Best Smelt Profit')}</button>
        <button type="button" class="chip-link" data-preset="reset">↺ ${L('ล้างตัวกรอง', 'Reset')}</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="mkQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อของ / การ์ด / มอนสเตอร์ / แผนที่...', 'Search item, card, monster, map...')}">
        <div class="field-group">
          <span class="field-group__lbl">💰 ${L('ราคา', 'Price')}</span>
          <input class="input" id="mkMinP" type="text" inputmode="decimal" placeholder="Min" value="${esc(st.minPrice)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="mkMaxP" type="text" inputmode="decimal" placeholder="Max" value="${esc(st.maxPrice)}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="mkMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="mkMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">${L('เรท >', 'Rate >')}</span>
          <input class="input" id="mkMinR" type="text" inputmode="decimal" placeholder="%" value="${esc(st.minRate)}" title="${L('โอกาสดรอปมากกว่า (%)', 'Drop rate greater than (%)')}">
        </div>
        <select class="select" id="mkEl"><option value="">${L('ทุกธาตุ (มอน)', 'All Elements')}</option>${elOpts}</select>
        <select class="select" id="mkMap"><option value="">${L('ทุกแมพ', 'All Maps')}</option>${mapOptionsHtml(st.map)}</select>
        <select class="select" id="mkMonT">
          <option value="all" ${st.monType === 'all' ? 'selected' : ''}>${L('มอน: ทั้งหมด', 'Mon: All')}</option>
          <option value="normal" ${st.monType === 'normal' ? 'selected' : ''}>${L('เฉพาะมอนทั่วไป', 'Normal Only')}</option>
          <option value="boss" ${st.monType === 'boss' ? 'selected' : ''}>${L('เฉพาะบอส', 'Boss Only')}</option>
        </select>
        <select class="select" id="mkWhen">
          <option value="all" ${st.when === 'all' ? 'selected' : ''}>${L('เวลาตกปลา: ทั้งหมด', 'Fish Time: All')}</option>
          <option value="0" ${st.when === '0' ? 'selected' : ''}>${L('ตลอดวัน', 'Any time')}</option>
          <option value="1" ${st.when === '1' ? 'selected' : ''}>${L('กลางคืน', 'Night')}</option>
          <option value="2" ${st.when === '2' ? 'selected' : ''}>${L('กลางวัน', 'Day')}</option>
        </select>
        <select class="select" id="mkRod">
          <option value="">${L('เบ็ด: ทุกขั้น', 'Rod: Any')}</option>
          ${[1, 2, 3, 4].map((r) => `<option value="${r}" ${st.maxRod === String(r) ? 'selected' : ''}>Rod ≤ ${r}</option>`).join('')}
        </select>
        <select class="select" id="mkSort">
          <option value="ev" ${st.sort === 'ev' ? 'selected' : ''}>Sort: ${L('เฉลี่ย/กำไร (EV)', 'EV / Profit')}</option>
          <option value="price" ${st.sort === 'price' ? 'selected' : ''}>Sort: ${L('ราคาต่อชิ้น', 'Unit Price')}</option>
          <option value="rate" ${st.sort === 'rate' ? 'selected' : ''}>Sort: ${L('โอกาสดรอป %', 'Drop Rate %')}</option>
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
          <option value="hp" ${st.sort === 'hp' ? 'selected' : ''}>Sort: HP</option>
          <option value="evPerHp" ${st.sort === 'evPerHp' ? 'selected' : ''}>Sort: Coin/1k HP</option>
          <option value="name" ${st.sort === 'name' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="mkDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('ไอเทม / ทรัพยากร', 'Item / Resource')}</th>
          <th>${L('หมวด', 'Category')}</th>
          <th>Lv</th>
          <th>${L('แหล่งที่มา / แมพ', 'Source / Map')}</th>
          <th style="text-align:right">${L('เรต / ขั้น', 'Rate / Info')}</th>
          <th style="text-align:right">${L('ราคา', 'Price')}</th>
          <th style="text-align:right">${L('EV / กำไร', 'EV / Profit')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((x) => {
            const spriteId = x.cardMatId || x.id;
            const icon = x.spriteKind ? atlasImg(x.spriteKind, spriteId, 30) : (x.cat === 'rune' ? '🔮' : '🍲');
            const openAttr = x.openKind ? `style="cursor:pointer" data-open="${x.openKind}" data-id="${esc(x.id)}"` : '';
            const lvRange = isDropCat(x.cat) && x.mon ? getDropLvRange(x.mon, x.maps, st.map, minLv, maxLv) : null;
            let srcHtml = '<span class="muted">–</span>';
            let metaHtml = '–';
            if (isDropCat(x.cat)) {
              const mapChips = renderMapLvChips(lvRange ? lvRange.entries : [], 2);
              srcHtml = `<div class="name-cell">${monSprite(x.mon, 28)}<div><div style="cursor:pointer" data-open="monster" data-id="${esc(x.mon.id)}">${esc(tr(x.mon.n))} ${x.boss ? pill('BOSS', '#f25c69') : ''}</div><div class="name-sub" style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">${elIcon(x.el, 12)} <span>HP ${fmt(x.hp)}</span> ${mapChips}</div></div></div>`;
              metaHtml = fmtPct(x.ratePct);
            } else if (x.cat === 'fish') {
              const w = WHEN_LABELS[x.when] || WHEN_LABELS[0];
              srcHtml = `<div style="display:flex;gap:5px;flex-wrap:wrap">${pill(L(w.th, w.en), w.color)} <span class="muted">${esc((x.waters || []).join(', '))}</span></div>`;
              metaHtml = `Rod ${x.rod}`;
            } else if (x.cat === 'ore' || x.cat === 'wood') {
              srcHtml = `<span class="muted">${esc(tr(x.nodeName || ''))} · ${x.hits} hits</span>`;
              metaHtml = `Tier ${x.tier}`;
            } else if (x.cat === 'crop') {
              srcHtml = `<span class="muted">${x.mins} min · EXP ${x.xp}</span>`;
              metaHtml = `EXP ${x.xp}`;
            } else if (x.cat === 'smelt') {
              srcHtml = `<span class="muted">${esc(x.skill)} · Raw ${fmtCoin(x.rawCost)} + Fee ${fmtCoin(x.fee)}${x.hasWildcard ? ' (+wildcard)' : ''}</span>`;
              metaHtml = `×${x.mult ? x.mult.toFixed(1) : '–'}`;
            } else if (x.cat === 'dish') {
              srcHtml = `<span class="muted">Pot Lv ${x.pot} · ${L('ค่าปรุง', 'Fee')} ${fmtCoin(x.cost)}</span>`;
              metaHtml = `+${fmtCoin(x.ev)} (+${x.profitPct || 50}%)`;
            } else if (x.cat === 'rune') {
              srcHtml = `<span class="muted">${esc(x.kind)} / ${esc(x.on)}</span>`;
              metaHtml = `${(x.prices || []).join('/')}`;
            }
            return `<tr>
              <td><div class="name-cell" ${openAttr}>${icon}<div>${nameHtml(x.name)}${newTag(x.openKind === 'item' ? 'items' : x.openKind === 'rune' ? 'runes' : 'materials', x.id)}</div></div></td>
              <td>${pill(catLabel[x.cat] || x.cat, catColor[x.cat] || '#8a8499')}</td>
              <td class="num">${lvRange ? esc(lvRange.label) : (x.lv ?? '–')}</td>
              <td>${srcHtml}</td>
              <td class="num" style="text-align:right">${esc(metaHtml)}</td>
              <td class="num" style="text-align:right;font-weight:700">${fmtCoin(x.price)}</td>
              <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmtCoin(x.ev)}</td>
            </tr>`;
          }).join('') || `<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">${L('ไม่พบรายการที่ตรงกับตัวกรอง', 'No matching entries')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-mkpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-mktab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.mktab; renderMarket(); }));
    $('#mainView').querySelectorAll('[data-mkcat]').forEach((b) => b.addEventListener('click', () => { st.cat = b.dataset.mkcat; st.page = 0; renderMarket(); }));
    $('#mainView').querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.preset;
      Object.assign(st, { cat: 'all', q: '', minPrice: '', maxPrice: '', minLv: '', maxLv: '', el: '', map: '', minRate: '', monType: 'all', when: 'all', maxRod: '', sort: 'ev', dir: -1, page: 0 });
      if (p === 'water30') Object.assign(st, { cat: 'drop', el: 'water', maxLv: '30', minRate: '30', monType: 'normal', sort: 'ev' });
      else if (p === 'early') Object.assign(st, { cat: 'drop', maxLv: '30', minRate: '1', monType: 'normal', sort: 'ev' });
      else if (p === 'cards') Object.assign(st, { cat: 'card', monType: 'boss', sort: 'price' });
      else if (p === 'fishnight') Object.assign(st, { cat: 'fish', when: '1', maxRod: '2', sort: 'price' });
      else if (p === 'orewood') Object.assign(st, { cat: 'ore', sort: 'price' });
      else if (p === 'smelt') Object.assign(st, { cat: 'smelt', sort: 'ev' });
      renderMarket();
    }));

    $('#mkQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; keepFocus('#mkQ', renderMarket); });
    $('#mkMinP').addEventListener('input', (e) => { st.minPrice = e.target.value; st.page = 0; keepFocus('#mkMinP', renderMarket); });
    $('#mkMaxP').addEventListener('input', (e) => { st.maxPrice = e.target.value; st.page = 0; keepFocus('#mkMaxP', renderMarket); });
    $('#mkMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.page = 0; keepFocus('#mkMinLv', renderMarket); });
    $('#mkMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.page = 0; keepFocus('#mkMaxLv', renderMarket); });
    $('#mkMinR').addEventListener('input', (e) => { st.minRate = e.target.value; st.page = 0; keepFocus('#mkMinR', renderMarket); });
    $('#mkEl').addEventListener('change', (e) => { st.el = e.target.value; st.page = 0; renderMarket(); });
    $('#mkMap').addEventListener('change', (e) => { st.map = e.target.value; st.page = 0; renderMarket(); });
    $('#mkMonT').addEventListener('change', (e) => { st.monType = e.target.value; st.page = 0; renderMarket(); });
    $('#mkWhen').addEventListener('change', (e) => { st.when = e.target.value; st.page = 0; renderMarket(); });
    $('#mkRod').addEventListener('change', (e) => { st.maxRod = e.target.value; st.page = 0; renderMarket(); });
    $('#mkSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderMarket(); });
    $('#mkDir').addEventListener('click', () => { st.dir = -st.dir; renderMarket(); });
    $('#mainView').querySelectorAll('[data-mkpage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderMarket(); }));
  }

  function renderCraftAnalyzer() {
    const st = state.market;
    const q = norm(st.craftQ);
    const minLv = numOrNull(st.craftMinLv);
    const maxLv = numOrNull(st.craftMaxLv);

    const list = SMELT_ANALYSIS.filter((r) => {
      if (st.craftSkill && r.skill !== st.craftSkill) return false;
      if (minLv != null && r.lv < minLv) return false;
      if (maxLv != null && r.lv > maxLv) return false;
      if (q && !matchesQuery(r._q, q)) return false;
      return true;
    }).sort((a, b) => {
      let va = 0, vb = 0;
      if (st.craftSort === 'profit') { va = a.netProfit; vb = b.netProfit; }
      else if (st.craftSort === 'mult') { va = a.mult; vb = b.mult; }
      else if (st.craftSort === 'revenue') { va = a.revenue; vb = b.revenue; }
      else { va = a.lv; vb = b.lv; }
      return (va - vb) * st.craftDir;
    });

    const givers = Object.entries((S2.orders && S2.orders.givers) || {});
    const caps = (S2.orders && S2.orders.cap) || {};

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🔥 ${L('วิเคราะห์กำไรคราฟต์ / หลอมแร่ & Work Orders', 'Crafting & Smelter Value-Add Analyzer')}</h1>
          <p>${L('เปรียบเทียบต้นทุน + ค่าหลอม vs มูลค่าอ้างอิง · ⚠️ ของหลอม (lc_*) ลุงโกโก้ไม่รับซื้อตรง ใช้ส่งใบสั่งงาน Work Orders (จ่าย 60%) / ตีบวก / ขายแผงผู้เล่น (V)', 'Compare raw cost + fee vs ref value · Smelted goods fill Work Orders (60% pay), refine gear, or sell on player stalls (V)')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn" data-mktab="filter">🔍 ${L('กรองราคา & แหล่งฟาร์ม', 'Unified Filter')} (${fmt(UNIFIED_MARKET.length)})</button>
        <button type="button" class="tab-btn is-on" data-mktab="craft">🔥 ${L('วิเคราะห์กำไรคราฟต์ / หลอมแร่', 'Crafting & Smelter Value-Add')} (${SMELT_ANALYSIS.length})</button>
        <button type="button" class="tab-btn" data-view="highdrops">🏆 ${L('ของดรอปแพง + เรทสูง', 'High-Value High-Rate Drops')} (${HIGH_DROPS_BADGE})</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="crQ" type="search" value="${esc(st.craftQ)}" placeholder="${L('ค้นหาชื่อไอเทม / วัตถุดิบ...', 'Search recipe or material...')}">
        <select class="select" id="crSkill">
          <option value="">${L('ทุกสายสกิล', 'All Skills')}</option>
          ${['mine', 'wood', 'farm', 'fish'].map((sk) => `<option value="${sk}" ${st.craftSkill === sk ? 'selected' : ''}>${esc(sk.toUpperCase())}</option>`).join('')}
        </select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="crMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.craftMinLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="crMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.craftMaxLv)}">
        </div>
        <select class="select" id="crSort">
          <option value="profit" ${st.craftSort === 'profit' ? 'selected' : ''}>Sort: ${L('กำไรสุทธิ', 'Net Profit')}</option>
          <option value="mult" ${st.craftSort === 'mult' ? 'selected' : ''}>Sort: ${L('ตัวคูณมูลค่า (×)', 'Value Multiplier')}</option>
          <option value="revenue" ${st.craftSort === 'revenue' ? 'selected' : ''}>Sort: ${L('ราคาขาย', 'Sell Value')}</option>
          <option value="lv" ${st.craftSort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
        </select>
        <button type="button" class="btn" id="crDir">${st.craftDir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="table-wrap" style="margin-bottom:18px"><table class="data-table">
        <thead><tr>
          <th>${L('ของที่หลอมได้', 'Output')}</th>
          <th>${L('สาย / Lv', 'Skill / Lv')}</th>
          <th>${L('วัตถุดิบที่ใช้', 'Ingredients')}</th>
          <th style="text-align:right">${L('ทุนดิบ + ค่าหลอม', 'Raw + Fee')}</th>
          <th style="text-align:right">${L('ราคาขาย', 'Sell')}</th>
          <th style="text-align:right">${L('กำไรสุทธิ', 'Net Profit')}</th>
          <th style="text-align:right">${L('เพิ่มมูลค่า', 'Mult')}</th>
        </tr></thead>
        <tbody>
          ${list.map((r) => `<tr>
            <td><div class="name-cell" style="cursor:pointer" data-open="mat" data-id="${esc(r.outId)}">${atlasImg('mats', r.outId, 30)}<div>${nameHtml(r.outName)}${r.outQty > 1 ? `<span class="name-sub">×${r.outQty}</span>` : ''}</div></div></td>
            <td>${pill(r.skill.toUpperCase(), '#ff8f3f')} <span class="num">Lv ${r.lv}</span></td>
            <td><div style="display:flex;gap:5px;flex-wrap:wrap">
              ${r.inputs.map((inp) => inp.isWild
                ? `<span class="stat-chip">${esc(inp.id)} ×${inp.qty}</span>`
                : `<button type="button" class="chip-link" data-open="mat" data-id="${esc(inp.id)}">${atlasImg('mats', inp.id, 18)}<span>${esc(tr(inp.name))} ×${inp.qty} (${fmtCoin(inp.price)})</span></button>`
              ).join('')}
            </div></td>
            <td class="num" style="text-align:right">${fmtCoin(r.rawCost)} + ${fmtCoin(r.fee)}</td>
            <td class="num" style="text-align:right;font-weight:700">${fmtCoin(r.revenue)}</td>
            <td class="num" style="text-align:right;font-weight:700;color:${r.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${r.netProfit >= 0 ? '+' : ''}${fmtCoin(r.netProfit)}</td>
            <td class="num" style="text-align:right;color:var(--gold)">${r.mult > 0 ? '×' + r.mult.toFixed(1) : (r.hasWildcard ? 'Wildcard' : '–')}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>

      <section class="panel">
        <h2 class="panel__title"><span>📦 ${L('ส่งเควสต์ Work Orders กับ NPC (เพิ่มโบนัสเงินจากของหลอม)', 'Work Order NPCs (Sell Smelted Goods at Bonus Value)')}</span></h2>
        <div class="kv-grid" style="margin-bottom:12px">
          ${Object.entries(caps).map(([tier, cap]) => `<div class="kv-box"><div class="kv-box__k">Tier ${tier} Cap</div><div class="kv-box__v" style="color:var(--gold)">${fmt(cap)}c</div></div>`).join('')}
        </div>
        <div class="card-grid">
          ${givers.map(([gid, gv]) => `
            <article class="entity-card" style="cursor:default">
              <div class="entity-card__head"><div style="flex:1">${nameHtml(gv.n)}</div>${pill(gid.toUpperCase(), '#3f95ff')}</div>
              <div style="display:flex;flex-direction:column;gap:6px;font-size:12px">
                ${(gv.goods || []).map((tierList, idx) => `<div><strong style="color:var(--gold)">T${idx + 1}:</strong> ${tierList.map((id) => esc(tr((SMELT_GOODS[id] && SMELT_GOODS[id].n) || id))).join(', ')}</div>`).join('')}
              </div>
            </article>`).join('')}
        </div>
      </section>
    `;

    $('#mainView').querySelectorAll('[data-mktab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.mktab; renderMarket(); }));
    $('#crQ').addEventListener('input', (e) => { st.craftQ = e.target.value; keepFocus('#crQ', renderCraftAnalyzer); });
    $('#crMinLv').addEventListener('input', (e) => { st.craftMinLv = e.target.value; keepFocus('#crMinLv', renderCraftAnalyzer); });
    $('#crMaxLv').addEventListener('input', (e) => { st.craftMaxLv = e.target.value; keepFocus('#crMaxLv', renderCraftAnalyzer); });
    $('#crSkill').addEventListener('change', (e) => { st.craftSkill = e.target.value; renderCraftAnalyzer(); });
    $('#crSort').addEventListener('change', (e) => { st.craftSort = e.target.value; renderCraftAnalyzer(); });
    $('#crDir').addEventListener('click', () => { st.craftDir = -st.craftDir; renderCraftAnalyzer(); });
  }

  // ------------------------------------------------------------------ VIEW: HIGH-VALUE HIGH-RATE DROPS
  function renderHighDrops() {
    const st = state.highdrops;
    const q = norm(st.q);
    const minR = numOrNull(st.minRate);
    const minP = numOrNull(st.minPrice);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);

    const list = FLAT_DROPS.filter((d) => {
      const isMat = d.dtype === 'material';
      const isRune = st.includeRunes && d.dtype === 'rune';
      if (!isMat && !isRune) return false;
      if (st.monType === 'normal' && d.mon.boss) return false;
      if (st.monType === 'boss' && !d.mon.boss) return false;
      if (st.el && (d.mon.el || 'neutral') !== st.el) return false;
      if (st.map && !(d.maps || []).includes(st.map)) return false;
      if (minLv != null || maxLv != null) {
        if (!hasSpawnInLvRange(d.mon, d.maps, st.map, minLv, maxLv)) return false;
      }
      if (minR != null && d.ratePct < minR) return false;
      if (minP != null && (d.price == null || d.price < minP)) return false;
      if (q && !matchesQuery(d._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = 0, vb = 0;
      if (st.sort === 'ev') { va = a.ev ?? -1; vb = b.ev ?? -1; }
      else if (st.sort === 'evPerHp') { va = a.evPer1kHp ?? 0; vb = b.evPer1kHp ?? 0; }
      else if (st.sort === 'price') { va = a.price ?? -1; vb = b.price ?? -1; }
      else if (st.sort === 'rate') { va = a.ratePct ?? 0; vb = b.ratePct ?? 0; }
      else if (st.sort === 'score') {
        va = (a.price || 0) * Math.sqrt(a.ratePct || 0);
        vb = (b.price || 0) * Math.sqrt(b.ratePct || 0);
      } else if (st.sort === 'lv') {
        const ra = getDropLvRange(a.mon, a.maps, st.map, minLv, maxLv);
        const rb = getDropLvRange(b.mon, b.maps, st.map, minLv, maxLv);
        va = st.dir > 0 ? ra.min : ra.max;
        vb = st.dir > 0 ? rb.min : rb.max;
      } else if (st.sort === 'hp') {
        va = a.mon.hp || 0;
        vb = b.mon.hp || 0;
      } else {
        va = tr(a.targetName);
        vb = tr(b.targetName);
      }
      if (typeof va === 'number') {
        if (va !== vb) return (va - vb) * st.dir;
        return ((b.ev ?? 0) - (a.ev ?? 0)) || ((b.price ?? 0) - (a.price ?? 0));
      }
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const startIdx = st.page * PER;
    const slice = list.slice(startIdx, startIdx + PER);

    const bestEv = list.length ? Math.max(...list.map((d) => d.ev || 0)) : 0;
    const bestPrice = list.length ? Math.max(...list.map((d) => d.price || 0)) : 0;
    const bestEff = list.length ? Math.max(...list.map((d) => d.evPer1kHp || 0)) : 0;
    const elOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');

    const presets = [
      ['best_normal', `🌟 ${L('มอนทั่วไปคุ้มสุด (EV สูง · เรท ≥ 5%)', 'Best Normal EV (Rate ≥ 5%)')}`],
      ['high_both', `💎 ${L('แพง + ตกง่าย (≥ 20c · เรท ≥ 20%)', 'High Price & High Rate (≥20c · ≥20%)')}`],
      ['vp95', `🔥 ${L('โบนัส 95c (เรท 5% · เลือดน้อยก่อน)', '95c Bonus Drops (5% · Lowest HP)')}`],
      ['eff_hp', `⚡ ${L('วันช็อตเลือดน้อย (EV / 1k HP)', 'Fastest Kill (EV / 1k HP)')}`],
      ['boss_best', `👑 ${L('บอสเรทสูง + แพง (≥ 4%)', 'Boss High-Rate Drops (≥4%)')}`],
      ['early', `🌱 ${L('ต้นเกม (Lv ≤ 30 · เรท ≥ 5%)', 'Early (Lv ≤ 30 · ≥5%)')}`],
      ['mid', `⚔️ ${L('กลางเกม (Lv 31–65 · เรท ≥ 5%)', 'Mid (Lv 31–65 · ≥5%)')}`],
      ['late', `🔮 ${L('ท้ายเกม (Lv 66–99 · เรท ≥ 5%)', 'Late (Lv 66–99 · ≥5%)')}`]
    ];

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🏆 ${L('ตารางจัดอันดับของดรอปแพง + อัตราดรอปสูง', 'High-Value & High-Drop-Rate Ranking')}</h1>
          <p>${L('คัดเฉพาะของดรอปที่ขายได้ราคาจริง (ขายลุงโกโก้ได้ทันที) จัดอันดับตามเงินเฉลี่ยต่อตัว (EV), ความคุ้มต่อเลือด (Coin/1k HP), ราคา และ % ดรอป', 'Ranked table of real sellable monster drops sorted by expected value per kill (EV), HP efficiency, unit price, and drop rate')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn is-on" data-view="highdrops">🏆 ${L('ของดรอปแพง + เรทสูง', 'High-Value Drops')} (${fmt(HIGH_DROPS_BADGE)})</button>
        <button type="button" class="tab-btn" data-view="market">💰 ${L('ฟาร์มเงิน & กรองราคาทุกหมวด', 'Unified Price Filter')}</button>
        <button type="button" class="tab-btn" data-view="drops">💎 ${L('ตารางดรอปทั้งหมด', 'All Drop Finder')} (${fmt(FLAT_DROPS.length)})</button>
      </div>

      <div class="kpi-grid" style="margin-bottom:14px">
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>📋 ${L('รายการที่เข้าเกณฑ์', 'Matching Entries')}</span><span class="muted">${st.includeRunes ? 'Mats + Runes' : 'Mats Only'}</span></div>
          <div class="kpi-card__val">${fmt(list.length)}</div>
          <div class="kpi-card__sub">${L(`เรท ≥ ${st.minRate || 0}% · ราคา ≥ ${st.minPrice || 0}c`, `Rate ≥ ${st.minRate || 0}% · Price ≥ ${st.minPrice || 0}c`)}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>📈 ${L('เฉลี่ยต่อตัวสูงสุด (EV)', 'Top EV / Kill')}</span><span style="color:var(--gold)">Price × %</span></div>
          <div class="kpi-card__val" style="color:var(--gold)">${fmtCoin(bestEv)}</div>
          <div class="kpi-card__sub">${L('คาดหวังรายได้เฉลี่ยต่อการฆ่า 1 ตัว', 'Expected coin value per kill')}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>💰 ${L('ราคาต่อชิ้นสูงสุดในหน้า', 'Highest Unit Price')}</span><span style="color:var(--green)">Uncle Coco</span></div>
          <div class="kpi-card__val" style="color:var(--green)">${fmtCoin(bestPrice)}</div>
          <div class="kpi-card__sub">${L('โควต้าขายลุงราคาเต็มรีเซ็ตทุกเช้า', 'Daily full-price quota resets mornings')}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>⚡ ${L('คุ้มเลือดสูงสุด', 'Best Coin / 1k HP')}</span><span class="muted">One-Shot</span></div>
          <div class="kpi-card__val" style="color:var(--blue, #3f95ff)">${fmtCoin(bestEff)}</div>
          <div class="kpi-card__sub">${L('ยิ่งสูงยิ่งฟาร์มไวต่อดาเมจที่ใช้', 'Higher = faster coins per damage dealt')}</div>
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        ${presets.map(([k, lbl]) => `<button type="button" class="chip-link ${st.preset === k ? 'is-active' : ''}" data-hdpreset="${k}">${lbl}</button>`).join('')}
      </div>

      <div class="help-strip">
        <span>💡 <strong>EV/Kill</strong> = ${L('เงินเฉลี่ยต่อการฆ่า 1 ตัว (ราคา × % ดรอป)', 'Expected coins per kill (Price × Drop %)')}</span>
        <span>⚡ <strong>Coin/1k HP</strong> = ${L('ความคุ้มต่อเลือดมอน (ยิ่งสูงยิ่งฟาร์มไว)', 'Coins earned per 1,000 HP dealt (higher = faster)')}</span>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="hdQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อของดรอป, มอนสเตอร์, หรือแมพ...', 'Search item, monster, map...')}">
        <select class="select" id="hdMonT">
          <option value="normal" ${st.monType === 'normal' ? 'selected' : ''}>${L('เฉพาะมอนทั่วไป', 'Normal Only')}</option>
          <option value="boss" ${st.monType === 'boss' ? 'selected' : ''}>${L('เฉพาะบอส', 'Boss Only')}</option>
          <option value="all" ${st.monType === 'all' ? 'selected' : ''}>${L('มอน + บอสทั้งหมด', 'All Monsters')}</option>
        </select>
        <div class="field-group">
          <span class="field-group__lbl">💰 ≥</span>
          <input class="input" id="hdMinP" type="text" inputmode="decimal" placeholder="c" value="${esc(st.minPrice)}" title="${L('ราคาขั้นต่ำ (Coins)', 'Minimum price')}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">🎯 ≥</span>
          <input class="input" id="hdMinR" type="text" inputmode="decimal" placeholder="%" value="${esc(st.minRate)}" title="${L('โอกาสดรอปขั้นต่ำ (%)', 'Minimum drop rate (%)')}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="hdMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="hdMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <select class="select" id="hdEl"><option value="">${L('ทุกธาตุ', 'All Elements')}</option>${elOpts}</select>
        <select class="select" id="hdMap"><option value="">${L('ทุกแมพ', 'All Maps')}</option>${mapOptionsHtml(st.map)}</select>
        <label class="chip-link" style="padding:5px 10px;user-select:none">
          <input type="checkbox" id="hdRunes" ${st.includeRunes ? 'checked' : ''} style="margin:0">
          <span>🔮 ${L('รวมหินรูน', 'Include Runes')}</span>
        </label>
        <select class="select" id="hdSort">
          <option value="ev" ${st.sort === 'ev' ? 'selected' : ''}>Sort: ${L('เฉลี่ย/ตัว (EV)', 'EV / Kill')}</option>
          <option value="evPerHp" ${st.sort === 'evPerHp' ? 'selected' : ''}>Sort: ${L('คุ้มเลือด (Coin/1k HP)', 'Coin / 1k HP')}</option>
          <option value="price" ${st.sort === 'price' ? 'selected' : ''}>Sort: ${L('ราคาต่อชิ้น (Price)', 'Unit Price')}</option>
          <option value="rate" ${st.sort === 'rate' ? 'selected' : ''}>Sort: ${L('% ดรอป (Drop Rate)', 'Drop Rate %')}</option>
          <option value="score" ${st.sort === 'score' ? 'selected' : ''}>Sort: ${L('คะแนนสมดุล (Price × √Rate)', 'Balanced Score')}</option>
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: ${L('เลเวลมอน (Lv)', 'Monster Lv')}</option>
          <option value="hp" ${st.sort === 'hp' ? 'selected' : ''}>Sort: ${L('เลือดมอน (HP)', 'Monster HP')}</option>
        </select>
        <button type="button" class="btn" id="hdDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th style="text-align:center">#</th>
          <th>${L('ไอเทมดรอป (ขายลุงโกโก้ได้)', 'Drop Item')}</th>
          <th style="text-align:right">${L('💰 ราคา/ชิ้น', 'Price')}</th>
          <th style="text-align:right">${L('🎯 % ดรอป', 'Drop Rate')}</th>
          <th style="text-align:right">${L('📈 เฉลี่ย/ตัว', 'EV / Kill')}</th>
          <th style="text-align:right">${L('⚡ Coin/1k HP', 'Coin/1k HP')}</th>
          <th>${L('มอนสเตอร์ & เลือด', 'Monster & HP')}</th>
          <th>Lv</th>
          <th>${L('แผนที่เกิด', 'Spawn Maps')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((d, idx) => {
            const rank = startIdx + idx + 1;
            const rankCls = rank === 1 ? 'is-top1' : rank === 2 ? 'is-top2' : rank === 3 ? 'is-top3' : '';
            const rankTxt = rank === 1 ? '🥇 1' : rank === 2 ? '🥈 2' : rank === 3 ? '🥉 3' : String(rank);
            const isRune = d.dtype === 'rune';
            const icon = isRune ? atlasImg('mats', `bl_rune_${d.targetId}_1`, 32) : atlasImg('mats', d.targetId, 32);
            const openKind = isRune ? 'rune' : 'mat';
            const lvRange = getDropLvRange(d.mon, d.maps, st.map, minLv, maxLv);
            const mapChips = renderMapLvChips(lvRange.entries, 2);
            const sellNote = isRune
              ? pill(L('รูน · ลุง/แผง V', 'Rune · Vendor/Stall'), '#9a5cf0')
              : (String(d.targetId).startsWith('sd_') ? pill(L('เมล็ดปลูก', 'Seed'), '#38c97a') : pill(L('ขายลุงได้ 100%', 'Vendor OK'), '#38c97a'));
            const barPct = Math.min(100, Math.max(4, d.ratePct));
            return `<tr>
              <td style="text-align:center"><span class="rank-num ${rankCls}">${rankTxt}</span></td>
              <td>
                <div class="name-cell" style="cursor:pointer" data-open="${openKind}" data-id="${esc(d.targetId)}">
                  ${icon}
                  <div>
                    ${nameHtml(d.targetName)}
                    <div style="margin-top:2px">${newTag(isRune ? 'runes' : 'materials', d.targetId)}${sellNote}</div>
                  </div>
                </div>
              </td>
              <td class="num" style="text-align:right;color:var(--gold);font-weight:800;font-size:14px">${fmtCoin(d.price)}</td>
              <td class="num" style="text-align:right">
                <div class="rate-cell">
                  <strong style="color:${d.ratePct >= 40 ? 'var(--green)' : d.ratePct >= 15 ? 'var(--gold)' : 'var(--text-0)'}">${fmtPct(d.ratePct)}</strong>
                  <div class="rate-mini"><div class="rate-mini__fill" style="width:${barPct}%"></div></div>
                </div>
              </td>
              <td class="num" style="text-align:right;color:var(--green);font-weight:800">${fmtCoin(d.ev)}</td>
              <td class="num" style="text-align:right;color:var(--text-1)">${d.evPer1kHp != null ? fmtCoin(d.evPer1kHp) : '–'}</td>
              <td>
                <div class="name-cell" style="cursor:pointer" data-open="monster" data-id="${esc(d.mon.id)}">
                  ${monSprite(d.mon, 30)}
                  <div>
                    <div>${esc(tr(d.mon.n))} ${d.mon.boss ? pill('BOSS', '#f25c69') : ''}</div>
                    <div class="name-sub">${elIcon(d.mon.el, 12)} <span>HP ${fmt(d.mon.hp)}</span></div>
                  </div>
                </div>
              </td>
              <td class="num">${esc(lvRange.label)}</td>
              <td><div style="display:flex;gap:4px;flex-wrap:wrap">${mapChips}</div></td>
            </tr>`;
          }).join('') || `<tr><td colspan="9" class="muted" style="text-align:center;padding:24px">${L('ไม่พบรายการที่ตรงเงื่อนไข ลองลด Min ราคา หรือ Min % ดรอปลงครับ', 'No matching drops — try lowering Min Price or Min Drop Rate')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-hdpage="1"')}
    `;

    $('#hdQ').addEventListener('input', (e) => { st.q = e.target.value; st.preset = 'custom'; st.page = 0; keepFocus('#hdQ', renderHighDrops); });
    $('#hdMinP').addEventListener('input', (e) => { st.minPrice = e.target.value; st.preset = 'custom'; st.page = 0; keepFocus('#hdMinP', renderHighDrops); });
    $('#hdMinR').addEventListener('input', (e) => { st.minRate = e.target.value; st.preset = 'custom'; st.page = 0; keepFocus('#hdMinR', renderHighDrops); });
    $('#hdMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.preset = 'custom'; st.page = 0; keepFocus('#hdMinLv', renderHighDrops); });
    $('#hdMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.preset = 'custom'; st.page = 0; keepFocus('#hdMaxLv', renderHighDrops); });
    $('#hdMonT').addEventListener('change', (e) => { st.monType = e.target.value; st.preset = 'custom'; st.page = 0; renderHighDrops(); });
    $('#hdEl').addEventListener('change', (e) => { st.el = e.target.value; st.preset = 'custom'; st.page = 0; renderHighDrops(); });
    $('#hdMap').addEventListener('change', (e) => { st.map = e.target.value; st.preset = 'custom'; st.page = 0; renderHighDrops(); });
    $('#hdRunes').addEventListener('change', (e) => { st.includeRunes = e.target.checked; st.page = 0; renderHighDrops(); });
    $('#hdSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderHighDrops(); });
    $('#hdDir').addEventListener('click', () => { st.dir = -st.dir; renderHighDrops(); });
    $('#mainView').querySelectorAll('[data-hdpage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderHighDrops(); }));
    $('#mainView').querySelectorAll('[data-hdpreset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.hdpreset;
      Object.assign(st, { preset: p, q: '', el: '', map: '', minLv: '', maxLv: '', includeRunes: false, dir: -1, page: 0 });
      if (p === 'best_normal') Object.assign(st, { monType: 'normal', minRate: '5', minPrice: '5', sort: 'ev' });
      else if (p === 'high_both') Object.assign(st, { monType: 'all', minRate: '20', minPrice: '20', sort: 'ev' });
      else if (p === 'vp95') Object.assign(st, { monType: 'normal', minRate: '4.9', minPrice: '90', sort: 'evPerHp' });
      else if (p === 'eff_hp') Object.assign(st, { monType: 'normal', minRate: '5', minPrice: '3', sort: 'evPerHp' });
      else if (p === 'boss_best') Object.assign(st, { monType: 'boss', minRate: '4', minPrice: '15', includeRunes: true, sort: 'ev' });
      else if (p === 'early') Object.assign(st, { monType: 'normal', minRate: '5', minPrice: '3', maxLv: '30', sort: 'evPerHp' });
      else if (p === 'mid') Object.assign(st, { monType: 'normal', minRate: '5', minPrice: '10', minLv: '31', maxLv: '65', sort: 'ev' });
      else if (p === 'late') Object.assign(st, { monType: 'normal', minRate: '5', minPrice: '15', minLv: '66', maxLv: '99', sort: 'ev' });
      renderHighDrops();
    }));
  }

  // ------------------------------------------------------------------ HOVER CARDS (point at any name -> quick summary, clickable)
  let hoverTimer = null;
  let hoverHideTimer = null;
  let hoverFor = null;

  function hideHover() {
    clearTimeout(hoverTimer);
    clearTimeout(hoverHideTimer);
    hoverFor = null;
    const hc = $('#hoverCard');
    if (hc) hc.hidden = true;
  }

  function hoverHtml(kind, id) {
    const open = `<button type="button" class="chip-link hovercard__open" data-open="${esc(kind)}" data-id="${esc(id)}">🔎 ${L('ดูรายละเอียดทั้งหมด', 'Open full details')}</button>`;
    const wrap = (icon, title, sub, pills, body) => `
      <div class="hovercard__head">${icon || ''}<div><div class="hovercard__title">${esc(title)}</div>${sub ? `<div class="hovercard__sub">${esc(sub)}</div>` : ''}</div></div>
      ${pills ? `<div class="hovercard__pills">${pills}</div>` : ''}
      ${body ? `<div class="hovercard__body">${body}</div>` : ''}
      <div class="hovercard__foot">${open}</div>`;
    if (kind === 'rune') {
      const r = RUNES[id];
      if (!r) return '';
      const drops = RUNE_DROPPERS[id] || [];
      const top = drops.slice().sort((a, b) => b.ratePct - a.ratePct).slice(0, 3).map((d) => `${esc(tr(d.mon.n))} ${fmtPct(d.ratePct)}`).join(' · ');
      return wrap(atlasImg('mats', `bl_rune_${id}_3`, 40), tr(r.n), r.n,
        `${pill(r.kind || 'rune', '#9a5cf0')}${r.on ? pill(r.on, '#3f95ff') : ''}${r.el ? elPill(r.el) : ''}`,
        `<div><strong style="color:var(--gold)">${L('ขั้น III', 'Tier III')}:</strong> ${esc(tr((r.t || [])[2] || (r.t || [])[0] || ''))}</div>
         <div class="muted" style="margin-top:4px">👾 ${drops.length} ${L('มอนดรอป', 'droppers')}${top ? ' · ' + top : ''}</div>`);
    }
    if (kind === 'card') {
      const c = CARDS_LIST.find((x) => x.id === id);
      if (!c) return '';
      return wrap(atlasImg('mats', c.cardId, 40), tr(c.cardName), `${tr(c.monName)} · ${tr(c.artName)}`,
        `${elPill(c.el)}${c.boss ? pill('BOSS', '#f25c69') : ''}${pill(`Lv ${c.lv}`, '#f5b942')}${pill(`${L('ราคาแผง', 'Stall')} ${fmtCoin(c.stallPrice)}`, '#38c97a')}`,
        `<div>${esc(tr(c.artDesc || ''))}</div>
         ${(c.passives || []).length ? `<div style="margin-top:4px"><strong>${L('Passive', 'Passive')}:</strong> ${c.passives.map((p) => esc(tr(p))).join(' &nbsp;//&nbsp; ')}</div>` : ''}
         <div class="muted" style="margin-top:4px">${L('คูลดาวน์', 'Cooldown')} ${c.cd || '–'} s · ${L('เรตการ์ดดรอป', 'card drop')} ${fmtPct(c.ratePct)}</div>`);
    }
    if (kind === 'skill') {
      const s = SKILL_MAP[id];
      if (!s) return '';
      return wrap(atlasImg('skills', s.icon, 40), tr(s.n), `${tr(s.jobName)} · max Lv ${s.max}`,
        `${s.el ? elPill(s.el) : ''}${pill(s.active ? (s.type === 'magic' ? 'Magic' : 'Active') : 'Passive', s.active ? '#3f95ff' : '#8a8499')}`,
        `<div>${esc(tr(s.d || ''))}</div>`);
    }
    if (kind === 'monster') {
      const m = MON[id];
      if (!m) return '';
      const maps = (m.maps || []).filter(Boolean).slice(0, 3).map((mp) => tr((MAP[mp] || {}).n || mp)).join(' · ');
      return wrap(monSprite(m, 44), tr(m.n), m.n, `${pill(`Lv ${m._lvLabel}`, '#f5b942')}${m.boss ? pill('BOSS', '#f25c69') : ''}${elPill(m.el)}`,
        `<div>HP <strong>${fmt(m.hp)}</strong> · EXP ${fmt(m.exp)}</div>${maps ? `<div class="muted" style="margin-top:4px">🗺️ ${esc(maps)}</div>` : ''}${m.rune ? `<div class="muted">🔮 ${esc(tr((RUNES[m.rune[0]] || {}).n || m.rune[0]))} ${fmtPct(m.rune[1] * 100)}</div>` : ''}`);
    }
    if (kind === 'mat') {
      const m = MAT[id];
      if (!m) return '';
      return wrap(atlasImg('mats', m.id, 40), tr(m.n), m.n, pill(`${L('ราคา', 'Price')} ${fmtCoin(matSellPrice(m))}`, '#f5b942'),
        `<div>${esc(tr(m.d || ''))}</div><div class="muted" style="margin-top:4px">${esc(matFromText(m))}</div>`);
    }
    if (kind === 'item') {
      const it = IT[id];
      if (!it) return '';
      return wrap(itemSprite(it, 40), tr(it.n), it.n, `${pill(it.s || 'item', '#3f95ff')}${pill(`Lv ${it.lv ?? 1}`, '#f5b942')}${it.r ? pill(tr(it.r), RAR_COLOR[it.r] || '#8a8499') : ''}`, `<div>${esc(tr(it.d || ''))}</div>`);
    }
    if (kind === 'set') {
      const s = SET[id];
      if (!s) return '';
      return wrap('🛡️', tr(s.n), `${s.n} · G${s.g} Lv ${s.lv}`, `${pill(`Grade ${s.g}`, GRADE_COLOR[s.g] || '#8a8499')}${pill(`Lv ${s.lv}`, '#f5b942')}`,
        `<div><strong>2pc:</strong> ${esc(tr(s.b2 || ''))}</div><div><strong>3pc:</strong> ${esc(tr(s.b3 || ''))}</div>${s.pas ? `<div class="muted" style="margin-top:4px">✨ ${esc(tr(s.pas))}</div>` : ''}`);
    }
    if (kind === 'bossset') {
      const bs = BOSS_SET_BY_BOSS[id];
      if (!bs) return '';
      return wrap('👑', tr(bs.n), `${bs.n} · ${(bs.w || []).length} ${L('อาวุธ', 'weapons')}`, pill('BOSS SET', '#f25c69'),
        `<div>✨ ${esc(tr(bs.text || ''))}</div>`);
    }
    if (kind === 'relic') {
      const rel = (S2.relics && S2.relics.list && S2.relics.list[id]);
      if (!rel) return '';
      return wrap(elIcon(rel.el, 36), tr(rel.n), rel.n, elPill(rel.el),
        `<div style="color:var(--green)">▲ ${esc(tr(rel.gain))}</div><div style="color:var(--red);margin-top:4px">▼ ${esc(tr(rel.price))}</div>`);
    }
    if (kind === 'keystone') {
      const ks = (S2.keystone && S2.keystone.branches && S2.keystone.branches[id]);
      if (!ks) return '';
      return wrap('🗝️', tr(ks.n), ks.n, pill(id.toUpperCase(), '#f5b942'),
        `<div style="color:var(--green)">▲ ${esc(tr(ks.gain))}</div><div style="color:var(--red);margin-top:4px">▼ ${esc(tr(ks.price))}</div>`);
    }
    if (kind === 'map') {
      const mp = MAP[id];
      if (!mp) return '';
      return wrap('🗺️', tr(mp.n), mp.n, `${pill(mp.lv || '–', '#f5b942')}${pill(mp.kind || 'field', '#38c97a')}`, `<div class="muted">👾 ${(mp.mons || []).length} ${L('ชนิดมอน', 'monster types')}</div>`);
    }
    return '';
  }

  function showHover(target) {
    const hc = $('#hoverCard');
    if (!hc || !target || !target.dataset) return;
    const html = hoverHtml(target.dataset.open, target.dataset.id);
    if (!html) return;
    hoverFor = target;
    hc.innerHTML = html;
    hc.hidden = false;
    if (typeof target.getBoundingClientRect === 'function') {
      const rect = target.getBoundingClientRect();
      const vw = window.innerWidth || 1200;
      const vh = window.innerHeight || 800;
      const w = hc.offsetWidth || 340;
      const h = hc.offsetHeight || 200;
      let left = Math.max(8, Math.min(rect.left, vw - w - 8));
      let top = rect.bottom + 6;
      if (top + h > vh - 8) top = Math.max(8, rect.top - h - 6);
      hc.style.left = `${left}px`;
      hc.style.top = `${top}px`;
    }
  }

  document.addEventListener('mouseover', (e) => {
    if (!e.target || typeof e.target.closest !== 'function') return;
    if (e.target.closest('#hoverCard')) { clearTimeout(hoverHideTimer); return; }
    const t = e.target.closest('.hv[data-open], .chip-link[data-open]');
    if (!t) {
      clearTimeout(hoverTimer);
      clearTimeout(hoverHideTimer);
      hoverHideTimer = setTimeout(hideHover, 260);
      return;
    }
    clearTimeout(hoverHideTimer);
    if (hoverFor === t) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => showHover(t), 160);
  });

  // ------------------------------------------------------------------ VIEW: BUILD GUIDES
  function refChip(kind, id, label, note) {
    let icon = '';
    let name = label;
    if (kind === 'rune') { icon = atlasImg('mats', `bl_rune_${id}_1`, 22); name = name || tr((RUNES[id] || {}).n || id); }
    else if (kind === 'card') { const c = CARDS_LIST.find((x) => x.id === id); icon = c ? atlasImg('mats', c.cardId, 22) : ''; name = name || tr(c ? c.monName : id); }
    else if (kind === 'skill') { const s = SKILL_MAP[id]; icon = s ? atlasImg('skills', s.icon, 22) : ''; name = name || tr(s ? s.n : id); }
    else if (kind === 'item') { const it = IT[id]; icon = it ? itemSprite(it, 22) : '⚔️'; name = name || tr(it ? it.n : id); }
    else if (kind === 'set') { const s = SET[id]; icon = '🛡️'; name = name || tr(s ? s.n : id); }
    else if (kind === 'bossset') { const bs = BOSS_SET_BY_BOSS[id]; icon = '👑'; name = name || tr(bs ? bs.n : id); }
    else if (kind === 'relic') { const rel = (S2.relics && S2.relics.list && S2.relics.list[id]); icon = rel ? elIcon(rel.el, 18) : '🏺'; name = name || tr(rel ? rel.n : id); }
    else if (kind === 'keystone') { const ks = (S2.keystone && S2.keystone.branches && S2.keystone.branches[id]); icon = '🗝️'; name = name || tr(ks ? ks.n : id); }
    else if (kind === 'monster') { const m = MON[id]; icon = m ? monSprite(m, 22) : ''; name = name || tr(m ? m.n : id); }
    else if (kind === 'map') { icon = '🗺️'; name = name || tr((MAP[id] || {}).n || id); }
    return `<button type="button" class="chip-link hv" data-open="${kind}" data-id="${esc(id)}">${icon}<span>${esc(name)}</span>${note ? `<span class="muted">${esc(note)}</span>` : ''}</button>`;
  }

  function runeDropNote(id) {
    const d = RUNE_DROPPERS[id] || [];
    if (!d.length) return '';
    const best = d.reduce((m, x) => Math.max(m, x.ratePct), 0);
    return `${d.length} ${L('มอน', 'mons')} · ${fmtPct(best)}`;
  }

  const GUIDES = [
    { id: 'archmage', icon: '⚡', th: 'Archmage · Auto-Spell', en: 'Archmage · Auto-Spell' },
    { id: 'paladin_mace', icon: '🔨', th: 'Paladin / Dawn Warden · กระบอง (Mace)', en: 'Paladin / Dawn Warden · Mace' }
  ];

  function guideStyleBar(options) {
    const cur = state.guides.style || 'all';
    return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${options.map(([id, icon, th, en]) => `<button type="button" class="chip-link ${cur === id ? 'is-active' : ''}" data-gstyle="${id}">${icon} ${esc(L(th, en))}</button>`).join('')}
    </div>`;
  }

  function guideArchmage() {
    const chips = (arr) => `<div class="guide-chips">${arr.join('')}</div>`;
    const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    const gStyle = state.guides.style || 'all';
    const showAuto = gStyle === 'all' || gStyle === 'auto';
    const showCast = gStyle === 'all' || gStyle === 'cast';
    return `
      <section class="panel guide-intro">
        <h2 class="panel__title"><span>📌 ${L('กฎที่ควรรู้ก่อน', 'Key rules first')}</span></h2>
        <ul class="guide-list">
          <li>${refChip('skill', 'mg_autospell')} ${L('ตีปกติมีโอกาส 15% ร่าย Fireball / Ice Lance / Thunderstrike เอง ไม่มีเวลาร่าย ใช้ SP ครึ่งเดียว', 'Normal attacks have a 15% chance to cast Fireball / Ice Lance / Thunderstrike by themselves, no cast time, half SP')}</li>
          <li>${L('เปิดลูกแก้วน้ำ/ลม/ไฟ แล้ว Auto Cast จะวนธาตุ สองธาตุต่างกันติดกัน = ปฏิกิริยา (จุดแข็งสุดของ Archmage)', 'Open the Water / Wind / Fire orbs so Auto Cast cycles elements; two different elements in a row = a reaction (Archmage’s strength)')} ${refChip('skill', 'am_chainreact')} ${refChip('skill', 'am_convergence')} ${refChip('skill', 'am_doublecast')}</li>
          <li>${L('เพดานดาเมจ: โบนัสจากรูน รอยแปดเปื้อน และเรลิก รวมกันได้สูงสุด +50% ต่อการโจมตี ใส่เกินไม่คุ้ม', 'Damage cap: runes + taints + relics add at most +50% per hit together, more is wasted')}</li>
          <li>${L(`ช่องรูนสกิล: ช่องแรกที่ครึ่งเลเวลสูงสุด ช่องสองที่เลเวลสูงสุด · ตีปกติมีช่องรูน ${(RUNE_CFG.basicLv || [40, 70, 90]).length} ช่องที่ Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}`, `Skill rune slots: first at half max level, second at max · the basic attack has ${(RUNE_CFG.basicLv || [40, 70, 90]).length} rune slots at Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}`)}</li>
          <li class="muted">💡 ${L('เอาเมาส์ชี้ชื่อที่มีเส้นประใต้ตัวอักษร จะขึ้นสรุปสั้นๆ ให้กดปุ่ม "ดูรายละเอียดทั้งหมด" ได้ (มือถือแตะที่ชื่อได้เลย)', 'Point at any dotted-underline name for a quick summary with an “Open full details” button (on phones just tap the name)')}</li>
        </ul>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🔮 ${L('รูนที่แนะนำ — แยกตามสาย (Runes by Playstyle)', 'Recommended Runes by Playstyle')}</span></h2>
        ${guideStyleBar([
          ['all', '🌟', 'แสดงทุกสาย', 'All Playstyles'],
          ['auto', '⚡', 'สายตี (Auto-Spell)', 'Auto-Spell Basic'],
          ['cast', '🔮', 'สายร่ายสกิล (Spell Burst)', 'Skill Caster']
        ])}

        ${showAuto ? `
          <h3 style="margin:10px 0 6px;font-size:14px;color:var(--gold)">⚡ ${L('สายตี Auto-Spell (ตีปกติวนธาตุ + ปฏิกิริยา)', 'Auto-Spell Playstyle (Basic Attack + Reactions)')}</h3>
          <div class="table-wrap" style="margin-bottom:14px"><table class="data-table">
            <thead><tr><th>${L('ใส่ที่ไหน', 'Where')}</th><th>${L('รูน (ขั้น III)', 'Runes (Tier III)')}</th><th>${L('เหตุผล', 'Why')}</th></tr></thead>
            <tbody>
              ${row([
                `<strong>${L('ช่องรูนตีปกติ', 'Basic-attack rune slots')}</strong><div class="muted">Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}</div>`,
                chips([
                  ...(RUNES.tempo ? [refChip('rune', 'tempo', null, runeDropNote('tempo'))] : []),
                  refChip('rune', 'arc', null, runeDropNote('arc')),
                  refChip('rune', 'spthunder', null, runeDropNote('spthunder')),
                  refChip('rune', 'splord', null, runeDropNote('splord'))
                ]),
                L('เร่งจังหวะ (Tempo) เพิ่ม ASPD 5 ขั้นทำให้ Auto Cast ออกถี่ขึ้นมาก · สายฟ้าแตก (Arc): 35% ฟ้ากระโดด หาง่ายสุดและเข้ากับ Storm Heart · เจ้าแห่งอสนี/สายฟ้าฟาด 10% (ทางเลือกปลายเกม)', 'Tempo stacks +ASPD so Auto Cast fires more often · Arc (35% chain lightning) is easiest to farm and pairs with Storm Heart · Thunderstrike / Lord of Thunder (rare proc).')
              ])}
              ${row([
                `<strong>${refChip('skill', 'mg_autospell')}</strong><div class="muted">${L('ช่อง Lv 5 และ Lv 10 · ใส่ได้เฉพาะรูน "ทุกสกิล"', 'Lv 5 + Lv 10 slots · all-skill runes only')}</div>`,
                chips([refChip('rune', 'moonrite', null, runeDropNote('moonrite')), refChip('rune', 'blood', null, runeDropNote('blood'))]),
                L('จันทร์ = +40% ตอนกลางคืน · เลือด = +25% จ่ายด้วย HP (1 SP = 1.5 HP) ถ้าเลือดน้อยให้ใช้รูนจันทร์ก่อน · ไม่ต้องใส่รูนเร็ว (Auto Cast ไม่มี CD)', 'Moonrite = +40% at night · Blood = +25% using HP instead of SP · skip Haste (no cooldown).')
              ])}
              ${row([
                `<strong>${refChip('skill', 'am_orbwater')} ${refChip('skill', 'am_orbwind')} ${refChip('skill', 'am_orbfire')}</strong><div class="muted">${L('สกิลบัฟลูกแก้ว 3 ธาตุ', 'Elemental Orb buffs')}</div>`,
                chips([refChip('rune', 'shell', null, runeDropNote('shell')), refChip('rune', 'haste', null, runeDropNote('haste')), refChip('rune', 'share', null, runeDropNote('share'))]),
                L('เปลือก = กดเปิดลูกแก้วได้โล่ 16% Max HP ช่วยกันตายได้ดีมากสำหรับเมจตัวบาง · เร็ว = ลดคูลดาวน์บัฟ · แบ่งปัน = แชร์บัฟให้เพื่อน 80%', 'Shell grants a 16% Max HP shield when toggling orbs (huge survivability for squishy mages) · Swift reduces CD · Share passes 80% to allies.')
              ])}
            </tbody>
          </table></div>` : ''}

        ${showCast ? `
          <h3 style="margin:10px 0 6px;font-size:14px;color:var(--accent)">🔮 ${L('สายร่ายสกิล / Burst เวท (กดสกิล AoE & ธาตุ)', 'Spell Caster Playstyle (Active AoE & Burst)')}</h3>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('ใส่ที่ไหน', 'Where')}</th><th>${L('รูน (ขั้น III)', 'Runes (Tier III)')}</th><th>${L('เหตุผล', 'Why')}</th></tr></thead>
            <tbody>
              ${row([
                `<strong>${refChip('skill', 'am_chain')} ${refChip('skill', 'am_lordthunder')} ${refChip('skill', 'meteor')}</strong><div class="muted">${L('สกิลพื้นที่สายฟ้า / มหาเวท', 'AoE lightning & grand spells')}</div>`,
                chips([refChip('rune', 'focus', null, runeDropNote('focus')), refChip('rune', 'echo', null, runeDropNote('echo')), refChip('rune', 'wpierce', null, runeDropNote('wpierce')), refChip('rune', 'wide', null, runeDropNote('wide')), refChip('rune', 'heavy', null, runeDropNote('heavy'))]),
                L('หดแน่น = +50% ดาเมจเดี่ยว/บอส · ก้อง = ร่ายซ้ำ 55% · เจาะเวท = เจาะ MDEF 35% (มอนเกราะเวทหนา) · ขยาย = พื้นที่ +60% · หนัก = +40% ดาเมจ', 'Focus = +50% burst · Echo = 55% recast · Ward Pierce = 35% MDEF pierce · Wide = +60% area · Heavy = +40% dmg.')
              ])}
              ${row([
                `<strong>${refChip('skill', 'fireball')} ${refChip('skill', 'am_trinity')}</strong><div class="muted">${L('สกิลลูกไฟ / มหาเวทสามธาตุ (Proj)', 'Projectile / Multi-hit spells')}</div>`,
                chips([refChip('rune', 'split', null, runeDropNote('split')), refChip('rune', 'bounce', null, runeDropNote('bounce')), refChip('rune', 'pierce', null, runeDropNote('pierce')), refChip('rune', 'echo', null, runeDropNote('echo'))]),
                L('สกิลสายยิงใส่รูน Projectile ได้: แยก (+2 นัด) / สะท้อน (ชิ่ง 3 ตัว) · ส่วน Trinity Force ใส่ทะลุ (100% power) ได้ด้วย ช่วยโปรยสถานะธาตุทำปฏิกิริยาหลายตัวพร้อมกัน', 'Projectile spells accept Split (+2 shots) and Bounce (3 hops); Trinity Force also accepts Pierce (full damage) to spread reactions across packs.')
              ])}
              ${row([
                `<strong>${L('ช่องรูนตีปกติ (เสริมสายร่าย)', 'Basic-attack slots (for casters)')}</strong><div class="muted">Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}</div>`,
                chips([...(RUNES.charge ? [refChip('rune', 'charge', null, runeDropNote('charge'))] : []), ...(RUNES.skillrhythm ? [refChip('rune', 'skillrhythm', null, runeDropNote('skillrhythm'))] : [])]),
                L('สะสมพลัง (Charge): ตีปกติเก็บชาร์จให้สกิลถัดไปแรงขึ้นสูงสุด +54% · จังหวะสกิล (Skill Rhythm): ตีลดคูลดาวน์สกิล 0.2 วิ/ฮิต', 'Charge boosts your next cast up to +54% · Skill Rhythm shaves 0.2s off skill cooldowns per basic hit.')
              ])}
            </tbody>
          </table></div>` : ''}

        <div class="muted" style="margin-top:8px">⚠️ ${L('รูนไฟของ Fire Mage (lavapool, firefan ฯลฯ) ใช้ได้เฉพาะ Fire Mage ไม่ต้องหา', 'Fire Mage runes (lavapool, firefan…) only work for Fire Mage, skip them')}</div>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🃏 ${L('การ์ด (Lore Book) — สกิลกดใช้ (เน้นมอนปกติที่ฟาร์มได้)', 'Cards (Lore Book) — Cast Arts (Farmable Normal Picks First)')}</span></h2>
        <div class="panel" style="margin:0 0 12px;padding:10px 12px;background:rgba(245,185,66,0.08);border-color:rgba(245,185,66,0.35)">
          <div style="font-size:12.5px;color:var(--text-1)">⚠️ <strong>${L('หมายเหตุความเป็นจริงเรื่องอัตราดรอป:', 'Drop-rate reality check:')}</strong> ${L('การ์ดทุกใบดรอป 0.01% (1 ใน 10,000) การ์ดมอนปกติพอฟาร์มเป็นฝูงได้จริง ส่วน <strong>การ์ดบอส</strong> บอสเกิดน้อยมาก แทบไม่สามารถฟาร์มดรอปได้จริง — แนะนำให้ทำชุดมอนปกติเป็นหลักก่อนครับ', 'Every card drops at 0.01% (1 in 10,000). Normal mobs spawn in packs and can actually be farmed; Boss Cards practically never drop in normal play, so treat normal cards as your core setup.')}</div>
        </div>
        <p style="margin-top:0">${L('มี 2 ช่องกดใช้ ถ้าใส่การ์ด 2 ธาตุที่ทำปฏิกิริยากัน (น้ำ+ลม · ลม+ไฟ · น้ำ+ไฟ) ปฏิกิริยา แรงขึ้น 30% (นับเฉพาะช่องกดใช้ ช่อง passive ไม่นับ) · อัปการ์ดถึง Lv 10 ได้พลัง ×1.5', 'Two cast slots; two arts whose elements react (water+wind · wind+fire · water+fire) make reactions 30% stronger (cast slots only, passive slots do not count) · Lv 10 art = ×1.5 power')}</p>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${L('ระดับความคุ้ม / โอกาสหาได้จริง', 'Practicality Tier')}</th><th>${L('การ์ด', 'Cards')}</th><th>${L('ทำอะไร', 'What it does')}</th></tr></thead>
          <tbody>
            ${row([`<strong>${L('✅ สายฟาร์มจริง (มอนปกติ — แนะนำหลัก)', '✅ Realistic / Farmable (Normal Mobs)')}</strong>`,
              chips([refChip('card', 'bell_puppet', null, L('ลม · Lv 99', 'wind · Lv 99')), refChip('card', 'ammonite', null, L('น้ำ · Lv 98', 'water · Lv 98')), refChip('card', 'sluice_spirit', null, L('น้ำ · Lv 86', 'water · Lv 86')), refChip('card', 'mirage_wisp', null, L('ไฟ · Lv 80', 'fire · Lv 80'))]),
              L('หุ่นระฆัง: ดึง 3 ตัว 258% (ลม) · แอมโมไนต์: คลื่นน้ำ 256% · ภูตน้ำล้นประตู: มอนรับดาเมจเพิ่ม 25% นาน 6 วิ (น้ำ) · ภูตภาพลวงตา: วิ่งทิ้งทางไฟ (ไฟ) — จับคู่ทำปฏิกิริยา +30% ได้จริงโดยไม่ต้องพึ่งการ์ดบอส!', 'Bell Puppet (wind pull 258%), Ammonite (water wave 256%), Sluice Spirit (water +25% vuln), Mirage Wisp (fire trail) — complete +30% reaction pairs from farmable normal mobs.')])}
            ${row([`<strong>${L('👑 การ์ดบอส (ทางเลือกเผื่อโชคดี / ตลาด ~5,000c)', '👑 Boss Cards (Luxury / Drop 0.01% Boss)')}</strong><div class="muted">${L('แทบไม่ดรอปในการเล่นจริง', 'Unrealistic to self-farm')}</div>`,
              chips([refChip('card', 'sb_vosse', null, L('ลม (Boss)', 'wind (Boss)')), refChip('card', 'lava_dragon', null, L('ไฟ (Boss)', 'fire (Boss)')), refChip('card', 'sb_ivy', null, L('ไฟ (Boss)', 'fire (Boss)'))]),
              L('Voss: ใบมีดลมหมุน 120% ทุก 0.5 วิ 6 วิ (~1,440%) · มังกรลาวา: ลมหายใจไฟ 900% · Ivy: ระเบิดไฟ 300% (ติดไฟโดน ×2) — แรงมากแต่ดรอป 0.01% จากบอส อย่าคาดหวังฟาร์มเอง', 'Voss (~1,440% wind orbit), Lava Dragon (900% breath), Ivy (300% blast) — top numbers, but 0.01% boss-only drops.')])}
          </tbody>
        </table></div>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🎴 ${L('การ์ด — Passive (มอนปกติที่ฟาร์มได้ · P1, P2 คลาส 2 · P3 คลาส 3)', 'Cards — Passive (Farmable Normal Cards · P1/P2 T2 · P3 T3)')}</span></h2>
        <p style="margin-top:0">${L('เลือกการ์ดมอนปกติที่ทั้งสองส่วนทำงานตลอด ไม่ต้องรอพุ่งหรือโดนตี เหมาะกับทั้งสาย Auto-Spell และสายร่าย (การ์ดหนึ่งใบอยู่ได้ช่องเดียว ใช้ทั้งช่องกดและ passive ไม่ได้)', 'Pick normal-mob arts whose passives stay active; works for both Auto-Spell and Spell Casters (one card per slot).')}</p>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${L('ลำดับ', 'Rank')}</th><th>${L('การ์ด (มอนปกติ)', 'Card (Normal Mob)')}</th><th>Passive</th></tr></thead>
          <tbody>
            ${row(['1', chips([refChip('card', 'ash_weaver', null, L('ไฟ Lv 45', 'fire Lv 45'))]), L('ดาเมจไฟ +8% / โอกาสติดไฟ +8%', 'Fire damage +8% / burn chance +8%')])}
            ${row(['2', chips([refChip('card', 'moon_hare', null, L('ลม Lv 22', 'wind Lv 22'))]), L('ดาเมจลม +6% / โอกาสช็อต +6%', 'Wind damage +6% / shock chance +6%')])}
            ${row(['3', chips([refChip('card', 'leap_trout', null, L('น้ำ Lv 25', 'water Lv 25'))]), L('ดาเมจน้ำ +6% / ดาเมจคริ +7%', 'Water damage +6% / crit damage +7%')])}
            ${row([L('ปลายเกม (มอนปกติ)', 'Late game (Normal)'), chips([refChip('card', 'pterosaur', null, L('ลม Lv 95', 'wind Lv 95')), refChip('card', 'kraken_arm', null, L('น้ำ Lv 92', 'water Lv 92')), refChip('card', 'hollow_bellringer', null, L('มืด Lv 99', 'shadow Lv 99'))]), L('ปฏิกิริยา +11% (อีกส่วนเป็น proc)', 'Reactions +11% (the other part is a proc)')])}
          </tbody>
        </table></div>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>⚠️ ${L('ที่วิกิไม่ได้ระบุ (ควรลองในเกม)', 'Not stated by the wiki (test in game)')}</span></h2>
        <ul class="guide-list">
          <li>${L('รูน proc ที่ใส่ช่องตีปกติ ทำงานกับสเปลที่ Auto Cast ร่ายเองหรือไม่', 'Whether proc runes in the basic-attack slots also fire on Auto Cast spells')}</li>
          <li>${L('รูนในช่อง Auto Cast กระทบดาเมจสเปลที่ร่ายออกมาตรงๆ หรือไม่', 'Whether runes on the Auto Cast skill boost the cast spell directly')}</li>
          <li>${L('โบนัส passive ของการ์ดอยู่ภายใต้เพดาน +50% ด้วยหรือไม่', 'Whether card passives count toward the +50% cap')}</li>
        </ul>
      </section>`;
  }

  function guidePaladinMace() {
    const chips = (arr) => `<div class="guide-chips">${arr.join('')}</div>`;
    const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    const gStyle = state.guides.style || 'auto';
    const showAuto = gStyle === 'all' || gStyle === 'auto';
    const showCast = gStyle === 'all' || gStyle === 'cast';
    const showTank = gStyle === 'all' || gStyle === 'tank';
    return `
      <section class="panel guide-intro">
        <h2 class="panel__title"><span>⚔️ ${L('โครงสร้างหลัก: พาราดินสายตีธรรมดา (Normal Attack Paladin · กระบอง → Dawn Warden)', 'Core Build: Auto-Attack Paladin · Mace → Dawn Warden')}</span></h2>
        <ul class="guide-list">
          <li><strong>${L('คอมโบตีธรรมดา + กางเขนอัตโนมัติ (5 / 10 ฮิต):', 'Auto-Attack Loop (5th / 10th Hit Procs):')}</strong> ${refChip('skill', 'pal_holyblade')} ${L('ตีประชิดแรงขึ้น +40% ธาตุแสง & ทุกครั้งที่ 5 ฟันกางเขน 160%', 'Melee hits +40% Holy & every 5th hit triggers a 160% Light Cross')} · ${refChip('skill', 'pal_faithblade')} ${L('ตีปกติฮีลเพื่อนในทีม + ทุกครั้งที่ 10 ฟันกางเขน 150% และ <strong>ทำให้บ้าคลั่งไม่ลด HP</strong>', 'Basic attacks heal lowest ally + 10th hit 150% Cross + <strong>removes Berserk HP drain</strong>')}</li>
          <li><strong>${L('บัฟเร่งตี & ดาเมจทะลุเกราะ:', 'Speed Buffs & Basic-Attack Steroids:')}</strong> ${refChip('skill', 'pal_zeal')} (${L('ASPD +20% · อาวุธธาตุแสง · ตีคริฟื้น HP 1% · ออร่าเผา 10% Max HP/วิ', '+20% ASPD · Holy element · crit heal 1% · 10% Max HP/s burn aura')}) + ${refChip('skill', 'kn_berserk')} (${L('ASPD +20% · ATK +20% · ดูดเลือด 1% · ตีครั้งที่ 3 ปล่อยคลื่นดาบ', '+20% ASPD · +20% ATK · 1% leech · wave every 3rd hit')}) + ${refChip('skill', 'kn_aurablade')} (${L('ตีปกติบวกดาเมจไม่สน DEF', 'Flat DEF-ignoring basic dmg')}) + ${refChip('skill', 'kn_cleave')} (${L('ตีรอบตัว 20% + คลื่นดาบทุกฮิตที่ 5', '20% cleave + wave every 5th hit')})</li>
          <li><strong>${L('ข้อควรรู้เรื่องสกิล & คลาส:', 'Important Notes:')}</strong> ${L('คลาส 1 (Knight) ยังถือกระบองไม่ได้ ให้ถือดาบเก็บเวลก่อน · สกิล', 'Knight (T1) uses swords first;')} ${refChip('skill', 'kn_quicken')} ${L('ใช้กับกระบองไม่ได้ (ได้เฉพาะดาบ/ขวานยักษ์) จึงเร่ง ASPD หลักจาก ศรัทธาร้อนแรง + บ้าคลั่ง + รูน Tempo + เซ็ตเกราะเบาแทน · คลาส 3 ได้', 'does not work with Maces, so get ASPD from Zeal + Berserk + Tempo + Light Sets. T3 adds')} ${refChip('skill', 'dw_dawn')} ${refChip('skill', 'dw_awaken')}</li>
          <li><strong>${L('เพดานรูน & ช่องตีปกติ:', 'Rune Rules:')}</strong> ${L(`เพดานโบนัส +50% ต่อฮิต · ช่องรูนตีปกติเปิดที่ Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}`, `+50% bonus cap per hit · Basic-attack rune slots unlock at Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}`)}</li>
        </ul>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🔨 ${L('กระบอง โล่ และเซ็ตเกราะแนะนำ (เน้นสายตีธรรมดา)', 'Maces, Shields & Sets (Auto-Attack Focus)')}</span></h2>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${L('ช่วงเลเวล', 'Stage')}</th><th>${L('กระบอง & โล่ (เน้นตีปกติ / Proc)', 'Mace & Shield (On-Hit / Basic)')}</th><th>${L('ชุดเกราะ / เซ็ตบอส (เลือกแนว ASPD หรือ ถึก)', 'Armor Set (ASPD/Crit vs Tank)')}</th><th>${L('จุดเด่นสำหรับสายตีธรรมดา', 'Why for Normal Attacks')}</th></tr></thead>
          <tbody>
            ${row([
              `<strong>${L('ต้นเกม Lv 18–49', 'Early Lv 18–49')}</strong>`,
              chips([refChip('item', 'mc_batscepter', null, 'Lv 23 Boss'), refChip('item', 'mc_mushcap', null, 'Lv 38 Boss'), refChip('item', 'mc_ashwisp', null, 'Lv 47'), refChip('item', 'mc_antqueen', null, 'Lv 49 Boss'), refChip('item', 'sh_glowwing', null, 'Shield Lv 30')]),
              chips([refChip('set', 'lt_shadow', null, 'ASPD Lv 38'), refChip('set', 'hv_iron', null, 'Tank Lv 26'), refChip('bossset', 'bat_king'), refChip('bossset', 'ant_queen')]),
              L('คทาราชาค้างคาวดูดเลือด 4% กลางคืน · หัวนางพญามด (ตี 15% มอนเกราะแตก ลด DEF + เรียกมดช่วยตี) หรือ ภูตเถ้าถ่าน (เลือดน้อยตีแรง +28%) · เน้นตีไวเลือก ชุดนักย่องเงา (ASPD +8% คริ +4%) หรือ เกราะเหล็ก เพื่อยืนชน', 'Bat Scepter drains 4% HP at night; Ant Queen cracks DEF (15%); Ash Wisp gains up to +28% at low HP. Pick Shadow Set (ASPD/Crit) or Iron Set (tank).')
            ])}
            ${row([
              `<strong>${L('กลางเกม Lv 55–75', 'Mid Lv 55–75')}</strong>`,
              chips([refChip('item', 'mc_nightflower', null, 'Lv 65 Holy'), refChip('item', 'mc_hurricane', null, 'Lv 69 Wind'), refChip('item', 'mc_cryptskull', null, 'Lv 74 Boss'), refChip('item', 'sh_geode', null, 'Shield Lv 65'), refChip('item', 'sh_hollowcrest', null, 'Shield Lv 75')]),
              chips([refChip('set', 'lt_panther', null, 'Crit Lv 56'), refChip('set', 'lt_mantis', null, 'Crit Lv 70'), refChip('set', 'hv_turtle', null, 'Tank Lv 66')]),
              L('กระบองดอกราตรีเป็นธาตุแสง + ตีติดแสงฟื้นฟู+เผารอบตัว 160% (เข้ากับสายตีที่สุดในช่วง G3) หรือ กระบองพายุหมุน (11% ใบมีดลม 160%) · สายตีแนะนำเกราะเบา เสือดำ / ตั๊กแตนตำข้าว (ASPD +12% คริ +6% คริแรง +40%~50%) หรือสลับ เต่าโบราณ ตอนลงบอส', 'Night Bloom Mace (Holy + 8% heal & burn proc) is best for G3 basic attacks. Pair with Panther/Mantis Light sets (+12% ASPD, +40–50% crit dmg) or Turtle for tough bosses.')
            ])}
            ${row([
              `<strong>${L('ท้ายเกม Lv 80–99', 'Endgame Lv 80–99')}</strong>`,
              chips([refChip('item', 'mace_rook', null, 'Lv 84'), refChip('item', 'mc_dragonclaw', null, 'Lv 95 Boss'), refChip('item', 'mc_saintlamp', null, 'Lv 95 Boss'), refChip('item', 'mc_morningstar', null, 'Lv 99 Legend'), refChip('item', 'sh_midnight', null, 'Shield Lv 95')]),
              chips([refChip('set', 'lt_storm', null, 'ASPD Lv 80'), refChip('set', 'lt_ghostcat', null, 'Lv 90'), refChip('set', 'hv_wyrm', null, 'Tank Lv 80'), refChip('set', 'hv_wyrmmother', null, 'Lv 97')]),
              L('Endgame สายตี: ดาวรุ่งอรุณ Morning Star (Lv 99 ธาตุแสง ATK 203 · ทุกการตีครั้งที่ 5 ปล่อย Crescent Wave 250% ตรงจังหวะกางเขนฮิตที่ 5!) หรือ โคมวิญญาณ/กรงเล็บมังกร · เซ็ตสายตีแนะนำ พายุสายฟ้า (ASPD +16% · คริ +8% · ตีครั้งที่ 5 ฟ้าผ่า 150%) หรือใช้ เกราะมังกรไพร/มารดาไพร ถ้าเน้นไม่ตาย', 'Endgame BIS: Morning Star (Lv 99 Holy ATK 203, every 5th hit 250% Crescent Wave matching Holy Blade!). Pair with Storm Set (+16% ASPD, 5th-hit 150% thunder) or Wyrmmother for death save.')
            ])}
          </tbody>
        </table></div>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🔮 ${L('รูนที่แนะนำ — โฟกัสสายตีธรรมดา (สลับดูสายอื่นได้)', 'Recommended Runes — Auto-Attack Focus (Switchable)')}</span></h2>
        ${guideStyleBar([
          ['auto', '⚔️', 'สายตีธรรมดา (แนะนำหลัก)', 'Auto-Attack (Primary)'],
          ['all', '🌟', 'เทียบทุกสาย', 'All Playstyles'],
          ['cast', '💥', 'สายร่ายสกิล / Burst แสง', 'Skill Caster / Burst'],
          ['tank', '🛡️', 'สายแทงก์ / ซัพพอร์ต', 'Tank & Party']
        ])}

        ${showAuto ? `
          <h3 style="margin:10px 0 6px;font-size:14px;color:var(--gold)">⚔️ ${L('สายตีธรรมดา / ASPD (ฟันรัวเปิดกางเขน 5/10 ฮิต + บ้าคลั่งไม่ลด HP)', 'Auto-Attack / Zeal Playstyle (Fast Melee + 5th/10th Cross + Free Berserk)')}</h3>
          <div class="table-wrap" style="margin-bottom:14px"><table class="data-table">
            <thead><tr><th>${L('ใส่ที่ไหน', 'Where')}</th><th>${L('รูน (ขั้น III)', 'Runes (Tier III)')}</th><th>${L('เหตุผล', 'Why')}</th></tr></thead>
            <tbody>
              ${row([
                `<strong>${L('ช่องรูนตีปกติ (หัวใจของสาย)', 'Basic Attack Slots (Core)')}</strong><div class="muted">Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')} · ${L('ใส่ได้ 3 เม็ด', '3 slots total')}</div>`,
                chips([
                  ...(RUNES.tempo ? [refChip('rune', 'tempo', null, runeDropNote('tempo'))] : []),
                  ...(RUNES.rend ? [refChip('rune', 'rend', null, runeDropNote('rend'))] : []),
                  ...(RUNES.leech ? [refChip('rune', 'leech', null, runeDropNote('leech'))] : []),
                  refChip('rune', 'arc', null, runeDropNote('arc')),
                  refChip('rune', 'spmagnus', null, runeDropNote('spmagnus')),
                  refChip('rune', 'spwhirl', null, runeDropNote('spwhirl'))
                ]),
                L('เซ็ตหลัก 3 ช่อง: 1) เร่งจังหวะ (Tempo +ASPD สูงสุด 40% เพื่อตีครบ 5/10 ฮิตไวสุด) + 2) บาดลึก (Rend ซ้อนดาเมจตีปกติ +32.5% ใน 5 ฮิต) + 3) ดูดชีพ (Leech ฮีล 2.6% Max HP/วิ) หรือสลับช่องใดช่องหนึ่งเป็น สายฟ้าแตก (Arc — แนะนำถ้าใส่เรลิก Storm Heart) / วงเวทแสง (Magnus) / ดาบพายุหมุน เพื่อเคลียร์ฝูง', 'Best 3-slot combo: Tempo (+40% ASPD stacks) + Rend (+32.5% stacking basic dmg) + Leech (2.6%/s sustain), or swap one slot for Arc (especially with Storm Heart), Magnus, or Blade Whirlwind for AoE.')
              ])}
              ${row([
                `<strong>${refChip('skill', 'pal_holyblade')} ${refChip('skill', 'pal_faithblade')} ${refChip('skill', 'kn_cleave')}</strong><div class="muted">${L('พาสซีฟตีปกติ (ช่อง Lv 5 / Lv 10)', 'Auto-attack passives')}</div>`,
                chips([refChip('rune', 'moonrite', null, runeDropNote('moonrite'))]),
                L('พาสซีฟใส่ได้เฉพาะกลุ่มรูน "ทุกสกิล" 6 ตัว — จันทร์ (+40% ตอนกลางคืน, กลางวัน -10%) เป็นตัวเดียวที่เพิ่มดาเมจให้สกิลตีปกติพวกนี้ได้แบบไม่มีข้อเสียด้านเลือด (ไม่ต้องใส่ Blood/Haste เพราะเป็นพาสซีฟไม่ใช้ SP และไม่มี CD)', 'Passives only take the 6 all-skill runes — Moonrite (+40% night) is the clean damage pick here (no need for Blood/Haste on zero-cost passives).')
              ])}
              ${row([
                `<strong>${refChip('skill', 'pal_zeal')} ${refChip('skill', 'kn_berserk')} ${refChip('skill', 'kn_aurablade')} ${refChip('skill', 'pal_aegis')}</strong><div class="muted">${L('บัฟเร่งตี & ยืนชน', 'Attack speed & defense buffs')}</div>`,
                chips([refChip('rune', 'shell', null, runeDropNote('shell')), refChip('rune', 'haste', null, runeDropNote('haste')), refChip('rune', 'share', null, runeDropNote('share')), refChip('rune', 'moonrite', null, runeDropNote('moonrite'))]),
                L('เปลือก = กดบัฟแล้วได้โล่ดูดซับดาเมจ 16% Max HP ช่วยให้เปิดบ้าคลั่งยืนตีบอสได้ชิลขึ้น · เร็ว = ลดคูลดาวน์บ้าคลั่ง (32s) และโล่อีจิส (25s) ลง 30% · จันทร์ = เสริมดาเมจออร่าเผาของ Zeal ตอนกลางคืน +40%', 'Shell adds a 16% Max HP shield on buffs so you stay safe in Berserk · Swift cuts Berserk (32s) & Aegis (25s) cooldowns by 30% · Moonrite boosts Zeal night aura.')
              ])}
              ${row([
                `<strong>${refChip('skill', 'pal_strike')} ${refChip('skill', 'pal_cross')}</strong><div class="muted">${L('สกิลช่วยระหว่างตีปกติ (กดแทรก)', 'Support skills while auto-attacking')}</div>`,
                chips([refChip('rune', 'rush', null, runeDropNote('rush')), refChip('rune', 'curse', null, runeDropNote('curse')), refChip('rune', 'apierce', null, runeDropNote('apierce'))]),
                L('พุ่ง (ใส่ ฟันศักดิ์สิทธิ์) = กดพุ่งเข้าหามอนระยะ 5 ช่องพร้อมฟัน + ฮีล 5%/ตัว · สาป = ศัตรูรับดาเมจเพิ่ม +16% นาน 5 วิ ทำให้การตีปกติทุกฮิตแรงขึ้นตามด้วย! · เจาะเกราะ = 35% ชนบอส', 'Dash on Holy Slash gap-closes 5 tiles + heals · Curse (+16% damage taken for 5s) directly boosts all your subsequent basic attacks!')
              ])}
            </tbody>
          </table></div>` : ''}

        ${showCast ? `
          <h3 style="margin:10px 0 6px;font-size:14px;color:var(--accent)">💥 ${L('สายร่ายสกิล / Burst ธาตุแสง (Cross · Heaven · Shield Chain)', 'Skill Caster Playstyle (Holy Burst & Shield Chain)')}</h3>
          <div class="table-wrap" style="margin-bottom:14px"><table class="data-table">
            <thead><tr><th>${L('ใส่ที่ไหน', 'Where')}</th><th>${L('รูน (ขั้น III)', 'Runes (Tier III)')}</th><th>${L('เหตุผล', 'Why')}</th></tr></thead>
            <tbody>
              ${row([
                `<strong>${refChip('skill', 'pal_cross')} ${refChip('skill', 'pal_heaven')}</strong><div class="muted">${L('สกิลเบิร์ส AoE หลัก (ATK/MATK)', 'Main AoE burst (ATK/MATK)')}</div>`,
                chips([refChip('rune', 'echo', null, runeDropNote('echo')), refChip('rune', 'focus', null, runeDropNote('focus')), refChip('rune', 'wide', null, runeDropNote('wide')), refChip('rune', 'apierce', null, runeDropNote('apierce')), refChip('rune', 'wpierce', null, runeDropNote('wpierce')), refChip('rune', 'moonrite', null, runeDropNote('moonrite'))]),
                L('ก้อง = ร่ายซ้ำ 55% (Cross 1,875% และ Heaven แรงขึ้นมหาศาล) · หดแน่น = +50% ชนบอส · ขยาย = +60% เคลียร์ฝูง · เจาะเกราะ/เจาะเวท = 35% (เลือกตามสาย ATK หรือ MATK ที่สูงกว่า)', 'Echo (55% recast) scales hugely with 1,875% Cross & Heaven Blade · Focus (+50%) for bosses · Wide (+60%) for packs · Armor/Ward Pierce based on ATK vs MATK.')
              ])}
              ${row([
                `<strong>${refChip('skill', 'pal_shieldchain')}</strong><div class="muted">${L('ขว้างโล่ระยะ 750 · CD 0s', 'Ranged shield bounce · CD 0s')}</div>`,
                chips([refChip('rune', 'echo', null, runeDropNote('echo')), refChip('rune', 'heavy', null, runeDropNote('heavy')), refChip('rune', 'execute', null, runeDropNote('execute')), refChip('rune', 'apierce', null, runeDropNote('apierce'))]),
                L('โล่พิฆาตเด้งได้ 6 ตัว (คลาส 3 ปลุกพลังสายฟ้าทองกระโดดอีก): ก้อง (ร่ายซ้ำ 55%) + หนัก (+40%) หรือ ประหาร (+60% มอนเลือด <35%) เคลียร์แมพไวโดยไม่ต้องเดินชิด', 'Smiting Shield bounces 6 targets (awakens lightning at T3): Echo + Heavy (+40%) or Execute (+60% <35% HP) for fast ranged farming.')
              ])}
              ${row([
                `<strong>${L('ช่องรูนตีปกติ (สำหรับสายร่าย)', 'Basic Attack Slots (For Casters)')}</strong><div class="muted">Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}</div>`,
                chips([
                  ...(RUNES.charge ? [refChip('rune', 'charge', null, runeDropNote('charge'))] : []),
                  ...(RUNES.skillrhythm ? [refChip('rune', 'skillrhythm', null, runeDropNote('skillrhythm'))] : []),
                  refChip('rune', 'spmagnus', null, runeDropNote('spmagnus'))
                ]),
                L('สะสมพลัง (Charge): ตีปกติ 4 ฮิตเก็บชาร์จให้สกิลถัดไปแรงขึ้นสูงสุด +54% · จังหวะสกิล (Skill Rhythm): ตีลดคูลดาวน์ Heaven Blade 0.2 วิ/ฮิต · วงเวทแสงเสริมดาเมจกลุ่ม', 'Charge buffs your next burst skill up to +54% · Skill Rhythm lowers Heaven Blade 6s CD by 0.2s per hit · Magnus circle for AoE.')
              ])}
            </tbody>
          </table></div>` : ''}

        ${showTank ? `
          <h3 style="margin:10px 0 6px;font-size:14px;color:var(--green)">🛡️ ${L('สายแทงก์ / ยืนชนโซโล่ / ปาร์ตี้ (Tank & Party Sustain)', 'Tank & Party Sustain Playstyle')}</h3>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('ใส่ที่ไหน', 'Where')}</th><th>${L('รูน (ขั้น III)', 'Runes (Tier III)')}</th><th>${L('เหตุผล', 'Why')}</th></tr></thead>
            <tbody>
              ${row([
                `<strong>${refChip('skill', 'pal_aegis')} ${refChip('skill', 'pal_devotion')} ${refChip('skill', 'pal_reflect')} ${refChip('skill', 'guard')}</strong><div class="muted">${L('สกิลโล่ & สายใยพิทักษ์', 'Shield & Devotion buffs')}</div>`,
                chips([refChip('rune', 'shell', null, runeDropNote('shell')), refChip('rune', 'haste', null, runeDropNote('haste')), refChip('rune', 'share', null, runeDropNote('share')), refChip('rune', 'bloodward', null, runeDropNote('bloodward'))]),
                L('เปลือก = แถมโล่ 16% Max HP (เข้ากับ Paladin ที่เลือดหนาที่สุดในเกม) · เร็ว = ลดคูลดาวน์ Aegis (25s) และ Guard (16s) ลง 30% · แบ่งปัน = แชร์บัฟ 80% ให้ตี้ · เกราะเลือด = เลือด <40% ร่ายได้โล่ 12%', 'Shell gives a massive 16% Max HP shield · Swift cuts Aegis/Guard cooldowns by 30% · Share buffs allies 80% · Bloodward emergency shield <40% HP.')
              ])}
              ${row([
                `<strong>${L('ช่องรูนตีปกติ (เน้นยืนนาน)', 'Basic Attack Slots (Sustain)')}</strong><div class="muted">Lv ${(RUNE_CFG.basicLv || [40, 70, 90]).join(' / ')}</div>`,
                chips([
                  ...(RUNES.leech ? [refChip('rune', 'leech', null, runeDropNote('leech'))] : []),
                  ...(RUNES.tempo ? [refChip('rune', 'tempo', null, runeDropNote('tempo'))] : []),
                  ...(RUNES.skillrhythm ? [refChip('rune', 'skillrhythm', null, runeDropNote('skillrhythm'))] : [])
                ]),
                L('ดูดชีพ (Leech 2.6% Max HP/วิ) + เร่งจังหวะ (เปิด Faithblade ฮีลทีมถี่ขึ้น) + จังหวะสกิล (ลดคูลดาวน์โล่ Aegis)', 'Leech heals 2.6% Max HP/s · Tempo triggers Faithblade party heals faster · Skill Rhythm resets defensive cooldowns.')
              ])}
              ${row([
                `<strong>${refChip('skill', 'pal_strike')} ${refChip('skill', 'pal_layhands')}</strong><div class="muted">${L('ฮีลฉุกเฉินตอนเลือดวิกฤต', 'Crisis sustain & heal')}</div>`,
                chips([refChip('rune', 'bloodsip', null, runeDropNote('bloodsip')), refChip('rune', 'lastgasp', null, runeDropNote('lastgasp'))]),
                L('ดื่มเลือดยามเจ็บ (เลือด <50% ดูดเลือด 2%) + เฮือกสุดท้าย (เลือด <35% ลด CD/ดีเลย์ 40% ช่วยกดฮีลและโล่ทันเวลา)', 'Bloodsip (+2% leech <50% HP) + Last Gasp (−40% CD/delay <35% HP) save you during boss spikes.')
              ])}
            </tbody>
          </table></div>` : ''}
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🃏 ${L('การ์ด (Lore Book) — แนะนำสำหรับสายตีธรรมดา (เน้นมอนปกติที่ฟาร์มได้จริง)', 'Cards (Lore Book) — Practical Auto-Attack Picks vs Boss Drops')}</span></h2>
        <div class="panel" style="margin:0 0 12px;padding:10px 12px;background:rgba(245,185,66,0.08);border-color:rgba(245,185,66,0.35)">
          <div style="font-size:12.5px;color:var(--text-1)">⚠️ <strong>${L('หมายเหตุความเป็นจริงเรื่องอัตราดรอป:', 'Drop-rate reality check:')}</strong> ${L('การ์ดในเกมมีอัตราดรอป 0.01% (1 ใน 10,000 ตัว) — มอนปกติเกิดเป็นฝูงและวนฟาร์มได้จริง แต่ <strong>การ์ดบอส (Boss Cards)</strong> บอสเกิดน้อยมาก ในทางปฏิบัติแทบไม่สามารถดรอปเองได้ ตารางนี้จึงเรียง <strong>การ์ดมอนปกติที่สายตีธรรมดาหาใช้ได้จริง</strong> ไว้บนสุด และแยกการ์ดบอสไว้เป็นแค่โบนัสเผื่อโชคดีครับ', 'Every card has a 0.01% drop rate. Normal mobs can actually be farmed in packs, whereas Boss Cards practically never drop in normal play — auto-attack normal cards are prioritized at the top below.')}</div>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${L('ตำแหน่ง / ช่องใส่', 'Role / Slot')}</th><th>${L('การ์ดแนะนำ (มอนปกติเป็นหลัก)', 'Recommended Cards (Farmable First)')}</th><th>${L('เหตุผลสำหรับสายตีธรรมดา', 'Why for Normal Attacks')}</th></tr></thead>
          <tbody>
            ${row([
              `<strong>⚔️ ${L('ช่อง Passive (P1 · P2 · P3) — สายตีธรรมดา', 'Passive Slots (P1 · P2 · P3) — Auto-Attack')}</strong><div class="muted">${L('ตีเบิ้ล · คริ · ดูดเลือด (มอนปกติ)', 'Double Hit · Crit · Leech (Normal Mobs)')}</div>`,
              chips([
                refChip('card', 'caravan_bandit', null, L('Lv 42 ตีเบิ้ล 6%', 'Lv 42 Double 6%')),
                refChip('card', 'tent_crawler', null, L('Lv 42 คริ+9% / HP+4%', 'Lv 42 Crit+9% / HP+4%')),
                refChip('card', 'snowball_yeti', null, L('Lv 58 ดูดเลือด 1.7%', 'Lv 58 Leech 1.7%')),
                refChip('card', 'geode_hopper', null, L('Lv 72 ตีเบิ้ล 6%', 'Lv 72 Double 6%')),
                refChip('card', 'raft_turtle', null, L('Lv 88 ตีเบิ้ล 7% / ฟื้น 5.5%', 'Lv 88 Double 7%')),
                refChip('card', 'fog_hound', null, L('Lv 92 ดูดเลือด 2.1%', 'Lv 92 Leech 2.1%')),
                refChip('card', 'veiled_statue', null, L('Lv 99 ตีเบิ้ล 7%', 'Lv 99 Double 7%')),
                refChip('card', 'marble_hound', null, L('Lv 99 คริ+11%', 'Lv 99 Crit+11%'))
              ]),
              L('<strong>ตีเบิ้ล = ดาเมจสายตีขึ้นไวสุด!</strong> ช่วง Lv 42 เริ่มที่ โจรปล้นคาราวาน (ตีเบิ้ล 6%) + เต็นท์คืบคลาน (คริแรง +9%, HP +4%) · กลางเกมเสริม เยติลูกหิมะ (ดูดเลือด 1.7%) / หินจีโอด (ตีเบิ้ล 6%) · ท้ายเกมใช้ เต่าแพบ้าน (ตีเบิ้ล 7% + โดนตีฟื้น HP) + หมาหมอก (ดูดเลือด 2.1%) + รูปปั้นผ้าคลุมหน้า (ตีเบิ้ล 7%) หรือ หมาหินอ่อน (คริแรง 11%)', '<strong>Double Hit = top auto-attack scaling.</strong> Start with Caravan Bandit (6% Double) + Tent Crawler (+9% Crit), add Snowball Yeti (1.7% Leech) / Geode Hopper midgame, and finish with Raft Turtle (7% Double) + Fog Hound (2.1% Leech) + Veiled Statue / Marble Hound.')
            ])}
            ${row([
              `<strong>⚔️ ${L('ช่องกดใช้ (Cast 7 / 8) — เสริมจังหวะตี (มอนปกติ)', 'Cast Slots (7 / 8) — Auto-Attack Support (Normal Mobs)')}</strong><div class="muted">${L('รวบมอน · บัฟตีไว · โล่กันตาย', 'Pull · Debuff · Emergency Shield')}</div>`,
              chips([
                refChip('card', 'bell_puppet', null, L('Lv 99 กดดึง 3 ตัว / +16% ASPD', 'Lv 99 Pull / +16% ASPD')),
                refChip('card', 'sluice_spirit', null, L('Lv 86 กดสาป +25% ดาเมจ', 'Lv 86 +25% Taken')),
                refChip('card', 'glass_warden', null, L('Lv 99 กดโล่ -50% / ฟื้น 6%', 'Lv 99 Shield -50%')),
                refChip('card', 'raft_turtle', null, L('Lv 88 กดโล่ -50%', 'Lv 88 Shield -50%'))
              ]),
              L('หุ่นระฆัง (รวบ 3 ตัวเข้ามาในระยะฟัน + Passive ตีโดนเร่งความเร็ว 16%!) · ภูตน้ำล้นประตู (สาปมอนให้รับดาเมจเพิ่ม +25% นาน 6 วิ ทำให้ตีปกติแรงขึ้นเยอะ) · ผู้เฝ้าพื้นแก้ว / เต่าแพบ้าน (ตั้งโล่ -50% ดาเมจ 3 วิ กันบอสเบิร์ส) — ทั้งหมดดรอปจากมอนปกติ', 'Bell Puppet pulls 3 targets into melee range (+16% speed passive), Sluice Spirit amplifies all damage taken by +25%, and Glass Warden / Raft Turtle provide 3s -50% emergency shields — all farmable.')
            ])}
            ${row([
              `<strong>💥🛡️ ${L('สายร่าย / สายแทงก์ (ทางเลือกมอนปกติ)', 'Caster / Tank Alternatives (Normal Mobs)')}</strong><div class="muted">${L('ถ้าสลับเล่นสกิลหรือชนบอส', 'If swapping to burst or pure tank')}</div>`,
              chips([
                refChip('card', 'tiny_meteor', null, L('Lv 99 แสง +9%', 'Lv 99 Holy +9%')),
                refChip('card', 'temple_soldier', null, L('Lv 99 ฟื้น 6% / ต้านแสง 12%', 'Lv 99 Heal 6%')),
                refChip('card', 'rock_armadillo', null, L('Lv 78 โดนตี -17% ดาเมจ', 'Lv 78 -17% Dmg')),
                refChip('card', 'kappa', null, L('Lv 84 ลด CD 5%', 'Lv 84 CDR 5%'))
              ]),
              L('ดาวตกจิ๋ว (+9% ธาตุศักดิ์สิทธิ์ ช่วยทั้งตีปกติที่ Zeal แปลงเป็นธาตุแสงและสกิล!) · ทหารวิหาร / ตัวนิ่มหินแดง สำหรับยืนชนบอส · กัปปะ ถ้าอยากลดคูลดาวน์บัฟ/สกิล', 'Tiny Meteor (+9% Holy boosts Zeal-infused basic hits AND Holy crosses!); Temple Soldier / Rock Armadillo for boss tanking.')
            ])}
            ${row([
              `<strong>👑 ${L('การ์ดบอส — โบนัสเผื่อโชคดี (Drop 0.01% Boss)', 'Boss Cards — Rare Bonus Only (0.01% Boss Drop)')}</strong><div class="muted">${L('ไม่แนะนำให้คาดหวังดรอปจริง', 'Not practical to farm')}</div>`,
              chips([
                refChip('card', 'sb_puppet6', null, L('ตีเบิ้ล 6% / ดูด 1.5% (Boss)', 'Double 6% (Boss)')),
                refChip('card', 'hundred_string', null, L('ตีเบิ้ล 6% / ดึง +40% (Boss)', 'Double 6% / Pull (Boss)')),
                refChip('card', 'aurelion', null, L('แสง 1,500% / แสง +8% (Boss)', 'Holy 1,500% (Boss)')),
                refChip('card', 'sb_severin', null, L('แสง +8% / HP+4% (Boss)', 'Holy+8% (Boss)')),
                refChip('card', 'sb_halvard', null, L('ลดดาเมจ 70% (Boss)', '-70% Dmg (Boss)'))
              ]),
              L('หุ่น #6 (ตีเบิ้ล 6% + ดูดเลือด 1.5%) และ หุ่นร้อยเชือก (ตีเบิ้ล 6% + ดึง +40%) ดีมากกับสายตีแต่ดรอปจากบอส 0.01% — ใช้ชุดการ์ดมอนปกติ (เต่าแพบ้าน + หมาหมอก + รูปปั้นผ้าคลุมหน้า) แทนได้สบายเลยครับ', 'Puppet #6 and Hundred-String fit auto-attackers nicely, but at 0.01% boss drop rate you are much better off farming Raft Turtle + Fog Hound + Veiled Statue.')
            ])}
          </tbody>
        </table></div>
      </section>

      <section class="panel">
        <h2 class="panel__title"><span>🏺 ${L('เรลิก & คีย์สโตน — สำหรับสายตีธรรมดา (Relics & Keystones)', 'Relics & Keystones for Auto-Attack Paladin')}</span></h2>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>${L('ระบบ', 'System')}</th><th>${L('ตัวเลือกแนะนำ', 'Recommended Pick')}</th><th>${L('เหตุผล & ข้อควรระวัง', 'Why & What to Avoid')}</th></tr></thead>
          <tbody>
            ${row([
              `<strong>${L('Keystone (แนะนำที่สุด)', 'Keystone Branch')}</strong>`,
              chips([refChip('keystone', 'rhythm'), refChip('keystone', 'pierce')]),
              L('⚔️ <strong>จังหวะดาบ (Blade Rhythm)</strong> คือหัวใจของสายตีธรรมดา: ทุกการตีปกติครั้งที่ 5 โจมตีซ้ำอีกครั้ง — ตรงกับกางเขนแสงฮิตที่ 5 ของ Abiding Light Blade และคลื่นแสงของ Morning Star แบบ 1:1! (หรือใช้ Breach +30% เจาะเกราะตอนตีบอสเกราะหนา)', '⚔️ <strong>Blade Rhythm</strong> is BIS for normal attacks: every 5th basic hit strikes twice, syncing 1:1 with Abiding Light Blade and Morning Star! (Or Breach for high-DEF bosses).')
            ])}
            ${row([
              `<strong>${L('Relic (เลือก 1 ชิ้น)', 'Relic')}</strong>`,
              chips([refChip('relic', 'storm'), refChip('relic', 'shell'), refChip('relic', 'fang')]),
              L('⚡ <strong>Storm Heart</strong> ข้อแลกเปลี่ยนคือ "Direct skill damage −10%" (ไม่ลดดาเมจตีปกติ!) และช่วยเร่งรูน สายฟ้าแตก (Arc) ในช่องตีปกติให้แรงขึ้น 30% + กระโดดเพิ่ม 2 ตัว · 🛡️ <strong>Old Shell</strong> (-20% ดาเมจที่รับ, แลกดาเมจ -10%) เอาไว้สลับใส่ตอนชนบอสแรงจัด · ⚠️ <strong>ไม่แนะนำ Hawk’s Eye</strong> เพราะลดดาเมจฮิตหลัง 5% เวลาตีต่อเนื่อง!', '⚡ <strong>Storm Heart</strong> only penalizes direct skill damage (−10%), leaving basic attacks untouched while buffing Arc basic-attack procs +30% & +2 jumps! 🛡️ Use <strong>Old Shell</strong> when you need −20% dmg taken. ⚠️ Avoid Hawk’s Eye (−5% on follow-up hits).')
            ])}
          </tbody>
        </table></div>
      </section>`;
  }

  function renderGuides() {
    const st = state.guides;
    const guide = GUIDES.find((g) => g.id === st.sel) || GUIDES[0];
    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🧭 ${L('คู่มือบิลด์', 'Build Guides')} · ${esc(L(guide.th, guide.en))}</h1>
          <p>${L('สรุปรูนแยกตามสาย การ์ดมอนปกติที่หาใช้ได้จริง อาวุธ และเซ็ตที่เหมาะกับอาชีพ ชี้ชื่อเพื่อดูสรุปหรือคลิกดูรายละเอียดเต็ม', 'Runes split by playstyle, realistic normal-mob cards, weapons, relics & sets per job')}</p>
        </div>
      </div>
      <div class="tabs">
        ${GUIDES.map((g) => `<button type="button" class="tab-btn ${g.id === guide.id ? 'is-on' : ''}" data-guide="${g.id}">${g.icon} ${esc(L(g.th, g.en))}</button>`).join('')}
      </div>
      ${guide.id === 'archmage' ? guideArchmage() : guide.id === 'paladin_mace' ? guidePaladinMace() : ''}
    `;
    $('#mainView').querySelectorAll('[data-guide]').forEach((b) => b.addEventListener('click', () => {
      st.sel = b.dataset.guide;
      st.style = b.dataset.guide === 'paladin_mace' ? 'auto' : 'all';
      renderGuides();
    }));
    $('#mainView').querySelectorAll('[data-gstyle]').forEach((b) => b.addEventListener('click', () => { st.style = b.dataset.gstyle; renderGuides(); }));
  }

  // ------------------------------------------------------------------ VIEW: COOKING & DISHES
  function renderCooking() {
    const st = state.cooking;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);

    let list = DISHES_LIST.filter((d) => {
      if (st.pot !== 'all' && String(d.pot) !== st.pot) return false;
      if (st.kind !== 'all') {
        if (st.kind === 'atk' && d.buff.atk == null && d.buff.matk == null) return false;
        if (st.kind === 'def' && d.buff.taken == null) return false;
        if (st.kind === 'regen' && d.buff.hpReg == null && d.buff.spReg == null) return false;
        if (st.kind === 'spd' && d.buff.spd == null) return false;
      }
      if (minLv != null && d.lv < minLv) return false;
      if (maxLv != null && d.lv > maxLv) return false;
      if (q && !matchesQuery(d._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = 0, vb = 0;
      if (st.sort === 'price') { va = a.sellPrice; vb = b.sellPrice; }
      else if (st.sort === 'profit') { va = a.netProfit; vb = b.netProfit; }
      else if (st.sort === 'trueProfit') { va = a.trueProfit; vb = b.trueProfit; }
      else if (st.sort === 'cost') { va = a.cookCost; vb = b.cookCost; }
      else if (st.sort === 'lv') { va = a.lv; vb = b.lv; }
      else if (st.sort === 'xp') { va = a.xp; vb = b.xp; }
      else { va = tr(a.n); vb = tr(b.n); }
      if (typeof va === 'number') return (va - vb) * st.dir;
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const kindLabels = {
      all: L(`ทั้งหมด (${DISHES_LIST.length} เมนู)`, `All Dishes (${DISHES_LIST.length})`),
      atk: L('⚔️ พลังโจมตี (ATK/MATK)', '⚔️ Attack (ATK/MATK)'),
      def: L('🛡️ ป้องกัน / ลดความเสียหาย', '🛡️ Defense (Damage Reduction)'),
      regen: L('❤️ ฟื้นฟู HP/SP', '❤️ Regeneration (HP/SP)'),
      spd: L('👟 ความเร็วเคลื่อนที่', '👟 Movement Speed')
    };

    const potCounts = { all: DISHES_LIST.length, 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const d of DISHES_LIST) {
      if (potCounts[d.pot] != null) potCounts[d.pot]++;
    }

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🍲 ${L('ทำอาหาร & เมนูอาหาร (Cooking & Dishes)', 'Cooking & Dish Recipes')}</h1>
          <p>${L('คู่มือเมนูอาหารครบสูตร แหล่งวัตถุดิบ บัฟสเตตัส 30 นาที ค่าปรุง และมูลค่าอ้างอิง (⚠️ ลุงโกโก้ไม่รับซื้ออาหารโดยตรง — ทำไว้กินเอาบัฟ หรือตั้งขายแผงผู้เล่น V)', 'Complete cooking recipes, ingredient sources, 30-min buffs, fees & ref values (Uncle Coco does not buy dishes: eat for buff or sell at Player Stall V)')}</p>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:16px">
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>🍲 ${L('เมนูอาหารทั้งหมด', 'Total Recipes')}</span><span class="muted">Pot 1–4</span></div>
          <div class="kpi-card__val">${DISHES_LIST.length} ${L('เมนู', 'dishes')}</div>
          <div class="kpi-card__sub">${L('เลเวล 1 ถึง 25', 'Level 1 to 25')}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>⏱️ ${L('ระยะเวลาบัฟ', 'Buff Duration')}</span><span style="color:var(--green)">100% Active</span></div>
          <div class="kpi-card__val" style="color:var(--green)">30 ${L('นาที', 'mins')}</div>
          <div class="kpi-card__sub">${L('คงอยู่ยาวนานตลอดการลงดัน/ฟาร์ม', 'Active throughout dungeons & farming')}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>💰 ${L('อัตรากำไรขายต่อจาน', 'Profit Margin')}</span><span style="color:var(--gold)">+50%</span></div>
          <div class="kpi-card__val" style="color:var(--gold)">1.5×</div>
          <div class="kpi-card__sub">${L('ราคาขาย = 150% ของค่าปรุงอาหาร', 'Selling price = 150% of cooking fee')}</div>
        </div>
        <div class="kpi-card" style="cursor:default">
          <div class="kpi-card__top"><span>🐻 ${L('สถานที่ทำอาหาร', 'Cooking Location')}</span><span>Camp</span></div>
          <div class="kpi-card__val" style="font-size:16px;margin-top:10px;color:var(--text-0)">${L('ป้าหมีหม้อดำ', 'Auntie Blackpot Bear')}</div>
          <div class="kpi-card__sub">${L('ข้างกองไฟกลางค่าย (Forest Camp)', 'Beside central campfire')}</div>
        </div>
      </div>

      <!-- Quick Preset Filter Buttons -->
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
        <button type="button" class="chip-link ${st.kind === 'all' && st.pot === 'all' ? 'is-active' : ''}" data-ckpreset="all">🌟 ${L('ทั้งหมด (8 เมนู)', 'All Dishes')}</button>
        <button type="button" class="chip-link ${st.kind === 'atk' ? 'is-active' : ''}" data-ckpreset="atk">⚔️ ${L('เน้นบัฟโจมตี (ATK/MATK)', 'Attack Boost')}</button>
        <button type="button" class="chip-link ${st.kind === 'def' ? 'is-active' : ''}" data-ckpreset="def">🛡️ ${L('เน้นลดดาเมจ (Damage -%)', 'Damage Reduction')}</button>
        <button type="button" class="chip-link ${st.kind === 'regen' ? 'is-active' : ''}" data-ckpreset="regen">❤️ ${L('เน้นฟื้นฟู (HP/SP Regen)', 'HP/SP Regen')}</button>
        <button type="button" class="chip-link ${st.kind === 'spd' ? 'is-active' : ''}" data-ckpreset="spd">👟 ${L('เน้นความเร็ว (Speed)', 'Movement Speed')}</button>
        <button type="button" class="chip-link" data-ckpreset="profit">💎 ${L('เมนูขายกำไรสูงสุด', 'Top Profit Margin')}</button>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <input class="input input--search" id="ckQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่ออาหาร, วัตถุดิบ, หรือบัฟ (เช่น สตูว์, แครอท, ATK, taken)...', 'Search dish name, ingredient, buff (e.g. carrot, stew, ATK)...')}">
        <select class="select" id="ckPot">
          <option value="all" ${st.pot === 'all' ? 'selected' : ''}>${L('ทุกหม้อต้ม (All Pots)', 'All Pots')} (${potCounts.all})</option>
          <option value="1" ${st.pot === '1' ? 'selected' : ''}>${L('หม้อต้ม 1 (Pot 1)', 'Pot 1')} (${potCounts[1]})</option>
          <option value="2" ${st.pot === '2' ? 'selected' : ''}>${L('หม้อต้ม 2 (Pot 2)', 'Pot 2')} (${potCounts[2]})</option>
          <option value="3" ${st.pot === '3' ? 'selected' : ''}>${L('หม้อต้ม 3 (Pot 3)', 'Pot 3')} (${potCounts[3]})</option>
          <option value="4" ${st.pot === '4' ? 'selected' : ''}>${L('หม้อต้ม 4 (Pot 4)', 'Pot 4')} (${potCounts[4]})</option>
        </select>
        <select class="select" id="ckKind">
          ${Object.entries(kindLabels).map(([k, lbl]) => `<option value="${k}" ${st.kind === k ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="ckMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}" title="${L('เลเวลขั้นต่ำ', 'Minimum level')}">
          <span class="field-group__sep">–</span>
          <input class="input" id="ckMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}" title="${L('เลเวลสูงสุด', 'Maximum level')}">
        </div>
        <select class="select" id="ckSort">
          <option value="price" ${st.sort === 'price' ? 'selected' : ''}>Sort: ${L('💰 ราคาขาย (Sell Price)', 'Sell Price')}</option>
          <option value="profit" ${st.sort === 'profit' ? 'selected' : ''}>Sort: ${L('📈 กำไรต่อจาน (Net Profit)', 'Net Profit')}</option>
          <option value="trueProfit" ${st.sort === 'trueProfit' ? 'selected' : ''}>Sort: ${L('💎 กำไรหักวัตถุดิบ (True Profit)', 'True Profit')}</option>
          <option value="cost" ${st.sort === 'cost' ? 'selected' : ''}>Sort: ${L('ค่าปรุง (Cook Fee)', 'Cook Fee')}</option>
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: ${L('เลเวลที่ต้องการ (Lv)', 'Level')}</option>
          <option value="xp" ${st.sort === 'xp' ? 'selected' : ''}>Sort: ${L('EXP ทำอาหาร', 'Cooking EXP')}</option>
          <option value="name" ${st.sort === 'name' ? 'selected' : ''}>Sort: ${L('ชื่ออาหาร (Name)', 'Name')}</option>
        </select>
        <button type="button" class="btn" id="ckDir" title="${L('สลับลำดับ มากไปน้อย / น้อยไปมาก', 'Toggle Sort Direction')}">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
        <div style="display:flex;border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">
          <button type="button" class="btn ${st.viewMode === 'cards' ? 'is-active' : ''}" id="ckViewCards" style="padding:6px 10px;font-size:12px;border:none">🗂️ ${L('การ์ด', 'Cards')}</button>
          <button type="button" class="btn ${st.viewMode === 'table' ? 'is-active' : ''}" id="ckViewTable" style="padding:6px 10px;font-size:12px;border:none">📑 ${L('ตาราง', 'Table')}</button>
        </div>
      </div>

      ${st.viewMode === 'cards' ? renderCookingCards(list) : renderCookingTable(list)}
    `;

    // Attach listeners
    $('#ckQ').addEventListener('input', (e) => { st.q = e.target.value; keepFocus('#ckQ', renderCooking); });
    $('#ckPot').addEventListener('change', (e) => { st.pot = e.target.value; renderCooking(); });
    $('#ckKind').addEventListener('change', (e) => { st.kind = e.target.value; renderCooking(); });
    $('#ckMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; keepFocus('#ckMinLv', renderCooking); });
    $('#ckMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; keepFocus('#ckMaxLv', renderCooking); });
    $('#ckSort').addEventListener('change', (e) => { st.sort = e.target.value; renderCooking(); });
    $('#ckDir').addEventListener('click', () => { st.dir = -st.dir; renderCooking(); });
    $('#ckViewCards').addEventListener('click', () => { st.viewMode = 'cards'; renderCooking(); });
    $('#ckViewTable').addEventListener('click', () => { st.viewMode = 'table'; renderCooking(); });

    $('#mainView').querySelectorAll('[data-ckpreset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.ckpreset;
      Object.assign(st, { q: '', pot: 'all', minLv: '', maxLv: '', dir: -1 });
      if (p === 'all') { st.kind = 'all'; st.sort = 'price'; }
      else if (p === 'atk') { st.kind = 'atk'; st.sort = 'price'; }
      else if (p === 'def') { st.kind = 'def'; st.sort = 'price'; }
      else if (p === 'regen') { st.kind = 'regen'; st.sort = 'price'; }
      else if (p === 'spd') { st.kind = 'spd'; st.sort = 'price'; }
      else if (p === 'profit') { st.kind = 'all'; st.sort = 'profit'; }
      renderCooking();
    }));
  }

  function renderCookingCards(list) {
    if (!list.length) {
      return `<div class="muted" style="text-align:center;padding:48px">${L('ไม่พบเมนูอาหารที่ตรงกับตัวกรอง', 'No matching dishes found')}</div>`;
    }
    return `
      <div class="card-grid">
        ${list.map((d) => `
          <article class="panel" style="display:flex;flex-direction:column;gap:12px;transition:border-color 0.15s;border:1px solid var(--border)">
            <div style="display:flex;align-items:flex-start;gap:12px">
              <span style="cursor:pointer" data-open="mat" data-id="${esc(d.id)}">${atlasImg('mats', d.id, 50)}</span>
              <div style="flex:1">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <h3 style="margin:0;font-size:16px;cursor:pointer" data-open="mat" data-id="${esc(d.id)}">${esc(tr(d.n))}</h3>
                  ${pill(`Lv ${d.lv}`, '#f5b942')}
                </div>
                <div class="muted" style="font-size:12px;margin-top:2px">${esc(d.n)} · ${pill(`Pot ${d.pot}`, '#9a5cf0')}</div>
              </div>
            </div>

            ${d.mat && d.mat.d ? `<div style="font-size:12px;color:var(--text-1);font-style:italic;line-height:1.4">"${esc(tr(d.mat.d))}"</div>` : ''}

            <!-- Pricing Box -->
            <div style="background:var(--bg-2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;align-items:baseline;justify-content:space-between">
                <span style="font-size:12px;color:var(--text-2)">${L('💰 ราคาขาย (Sell Price):', '💰 Sell Price:')}</span>
                <span style="font-size:18px;font-weight:800;color:var(--gold);font-family:var(--font-mono)">${fmtCoin(d.sellPrice)}</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px">
                <span class="muted">${L('ค่าปรุงอาหาร (Cook Fee):', 'Cooking Fee:')}</span>
                <span class="num">${fmtCoin(d.cookCost)}</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px">
                <span style="color:var(--green);font-weight:600">${L('กำไรขายสุทธิ (Profit):', 'Net Profit:')}</span>
                <span class="num" style="color:var(--green);font-weight:700">+${fmtCoin(d.netProfit)} (+${d.profitPct}%)</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-2);border-top:1px dashed var(--border);padding-top:4px">
                <span>${L('กำไรหักต้นทุนวัตถุดิบ:', 'Profit after raw mats:')}</span>
                <span class="num" style="color:${d.trueProfit >= 0 ? 'var(--gold)' : 'var(--red)'}">+${fmtCoin(d.trueProfit)}</span>
              </div>
            </div>

            <!-- Buffs Box -->
            <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:var(--radius-sm);padding:8px 10px">
              <div style="font-size:11.5px;color:var(--text-2);display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
                <span>⏱️ ${L('ผลบัฟอาหาร (Buff Duration)', 'Buff Effects')}</span>
                <span style="color:var(--green);font-weight:600">30 ${L('นาที', 'mins')}</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${formatBuff(d.buff)}
              </div>
            </div>

            <!-- Recipe Ingredients -->
            <div style="margin-top:auto">
              <div style="font-size:11.5px;color:var(--text-2);margin-bottom:6px">📋 ${L('วัตถุดิบที่ต้องใช้ (คลิกดูแหล่งดรอป):', 'Required Ingredients (click to inspect):')}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${d.ingredients.map((ing) => `
                  <button type="button" class="chip-link" style="padding:4px 8px;font-size:11.5px" data-open="mat" data-id="${esc(ing.id)}">
                    ${atlasImg('mats', ing.id, 18)}
                    <span>${esc(tr(ing.name))} <strong style="color:var(--gold)">×${ing.qty}</strong></span>
                  </button>`).join('')}
              </div>
            </div>

            <div style="font-size:11px;color:var(--text-2);display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border);padding-top:8px">
              <span>Auntie Blackpot Bear</span>
              <span class="muted">+${d.xp} Cooking EXP</span>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderCookingTable(list) {
    if (!list.length) {
      return `<div class="muted" style="text-align:center;padding:48px">${L('ไม่พบเมนูอาหารที่ตรงกับตัวกรอง', 'No matching dishes found')}</div>`;
    }
    return `
      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('เมนูอาหาร', 'Dish')}</th>
          <th>Lv</th>
          <th>Pot</th>
          <th style="text-align:right">${L('ราคาขาย', 'Sell Price')}</th>
          <th style="text-align:right">${L('ค่าปรุง', 'Cook Fee')}</th>
          <th style="text-align:right">${L('กำไร', 'Profit')}</th>
          <th>${L('ผลบัฟ (นาน 30 นาที)', 'Buff (30 mins)')}</th>
          <th>${L('วัตถุดิบที่ต้องใช้', 'Ingredients')}</th>
          <th style="text-align:right">EXP</th>
        </tr></thead>
        <tbody>
          ${list.map((d) => `
            <tr>
              <td>
                <div class="name-cell" style="cursor:pointer" data-open="mat" data-id="${esc(d.id)}">
                  ${atlasImg('mats', d.id, 32)}
                  <div>
                    <strong>${esc(tr(d.n))}</strong>
                    <div class="name-sub">${esc(d.n)}</div>
                  </div>
                </div>
              </td>
              <td class="num">${d.lv}</td>
              <td>${pill(`Pot ${d.pot}`, '#9a5cf0')}</td>
              <td class="num" style="text-align:right;color:var(--gold);font-weight:800;font-size:14px">${fmtCoin(d.sellPrice)}</td>
              <td class="num" style="text-align:right;color:var(--text-1)">${fmtCoin(d.cookCost)}</td>
              <td class="num" style="text-align:right;color:var(--green);font-weight:700">+${fmtCoin(d.netProfit)}</td>
              <td><div style="display:flex;gap:4px;flex-wrap:wrap">${formatBuff(d.buff)}</div></td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  ${d.ingredients.map((ing) => `
                    <button type="button" class="chip-link" style="padding:2px 6px;font-size:11px" data-open="mat" data-id="${esc(ing.id)}">
                      ${atlasImg('mats', ing.id, 16)}<span>${esc(tr(ing.name))} ×${ing.qty}</span>
                    </button>`).join('')}
                </div>
              </td>
              <td class="num" style="text-align:right">+${d.xp}</td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    `;
  }

  // ------------------------------------------------------------------ VIEW 2: MONSTERS
  function renderMonsters() {
    const st = state.monsters;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);

    let list = (W.monsters || []).filter((m) => {
      if (st.kind === 'boss' && !m.boss) return false;
      if (st.kind === 'normal' && (m.boss || m.story || m.eliteOf)) return false;
      if (st.kind === 'elite' && !m.eliteOf) return false;
      if (st.kind === 'story' && !m.story) return false;
      if (st.el && (m.el || 'neutral') !== st.el) return false;
      if (st.race && m.race !== st.race) return false;
      if (st.arm && (m.arm || 'flesh') !== st.arm) return false;
      if (!hasSpawnInLvRange(m, m.maps, '', minLv, maxLv)) return false;
      if (q && !matchesQuery(m._q, q)) return false;
      return true;
    });

    const getVal = (m) => {
      if (st.sort === 'lv') return st.dir > 0 ? m._lvMin : m._lvMax;
      if (st.sort === 'hp') return m.hp || 0;
      if (st.sort === 'exp') return m.exp || 0;
      if (st.sort === 'jexp') return m.jexp || 0;
      if (st.sort === 'atk') return Array.isArray(m.atk) ? m.atk[1] || m.atk[0] || 0 : 0;
      if (st.sort === 'ratio') return m.hp ? (m.exp || 0) / m.hp : 0;
      if (st.sort === 'ev') return m._evCoin || 0;
      if (st.sort === 'evhp') return m._evPer1kHp || 0;
      return tr(m.n);
    };
    list.sort((a, b) => {
      const va = getVal(a), vb = getVal(b);
      if (typeof va === 'number') return (va - vb) * st.dir;
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const slice = list.slice(st.page * PER, st.page * PER + PER);

    const elsOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');
    const raceOpts = Object.entries(W.races || {}).map(([k, v]) => `<option value="${k}" ${st.race === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');
    const armTypes = (S2.armour && S2.armour.types) || {};
    const armOpts = Object.entries(armTypes).map(([k, v]) => `<option value="${k}" ${st.arm === k ? 'selected' : ''}>${esc(tr(v.n))}</option>`).join('');

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>👾 ${L('มอนสเตอร์ & บอส', 'Monsters & Bosses')}</h1>
          <p>${L('คลิกที่แถวเพื่อดูแผนที่เกิด ไอเทมดรอป วัตถุดิบ รูน และท่าบอส', 'Click any monster to inspect spawn maps, item drops, materials, runes, and boss moves')}</p>
        </div>
      </div>

      <div class="tabs">
        ${[['all', L('ทั้งหมด', 'All')], ['boss', L('บอส (Boss)', 'Bosses')], ['elite', L('มอนอีลิต (Elite)', 'Elites')], ['normal', L('มอนสเตอร์ทั่วไป', 'Normal')], ['story', L('เนื้อเรื่อง', 'Story')]].map(([k, lbl]) =>
          `<button type="button" class="tab-btn ${st.kind === k ? 'is-on' : ''}" data-mkind="${k}">${esc(lbl)}</button>`
        ).join('')}
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="monQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อมอนสเตอร์ / ID...', 'Search monster name or ID...')}">
        <select class="select" id="monEl"><option value="">${L('ทุกธาตุ', 'All Elements')}</option>${elsOpts}</select>
        <select class="select" id="monRace"><option value="">${L('ทุกเผ่าพันธุ์', 'All Races')}</option>${raceOpts}</select>
        <select class="select" id="monArm"><option value="">${L('ทุกประเภทเกราะ', 'All Armor')}</option>${armOpts}</select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="monMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="monMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <select class="select" id="monSort">
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
          <option value="hp" ${st.sort === 'hp' ? 'selected' : ''}>Sort: HP</option>
          <option value="exp" ${st.sort === 'exp' ? 'selected' : ''}>Sort: EXP</option>
          <option value="jexp" ${st.sort === 'jexp' ? 'selected' : ''}>Sort: JEXP</option>
          <option value="atk" ${st.sort === 'atk' ? 'selected' : ''}>Sort: ATK</option>
          <option value="ratio" ${st.sort === 'ratio' ? 'selected' : ''}>Sort: EXP/HP</option>
          <option value="ev" ${st.sort === 'ev' ? 'selected' : ''}>Sort: Coin/Kill (EV)</option>
          <option value="evhp" ${st.sort === 'evhp' ? 'selected' : ''}>Sort: Coin/1k HP</option>
        </select>
        <button type="button" class="btn" id="monDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(list.length)}</strong> / ${fmt((W.monsters || []).length)} ${L('ตัว', 'monsters')}</span>
          ${(st.q || st.kind !== 'all' || st.el || st.race || st.arm || st.minLv || st.maxLv) ? `<button type="button" class="btn btn--ghost" id="monReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${L('คลิกแถวมอนสเตอร์เพื่อดูดรอป รูน การ์ด และแมพเกิด', 'Click any row to inspect drops, runes, cards & maps')}</span>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('มอนสเตอร์', 'Monster')}</th>
          <th>Lv</th>
          <th>${L('ธาตุ', 'Element')}</th>
          <th>${L('เผ่า / เกราะ', 'Race / Armor')}</th>
          <th style="text-align:right">HP</th>
          <th style="text-align:right">ATK</th>
          <th style="text-align:right">EXP / JEXP</th>
          <th style="text-align:right">${L('เฉลี่ย/ตัว', 'EV/Kill')}</th>
          <th style="text-align:right">${L('ดรอป', 'Drops')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((m) => `
            <tr data-open="monster" data-id="${esc(m.id)}">
              <td><div class="name-cell">${monSprite(m, 40)}<div>${nameHtml(m.n)}${m.boss ? pill('BOSS', '#f25c69') : ''}${m.eliteOf ? pill('ELITE', '#f5b942') : ''}${m.story ? pill('STORY', '#3f95ff') : ''}${m.root ? pill('ROOT', '#8a4fe0') : ''}${newTag('monsters', m.id)}${updTag(m.id)}</div></div></td>
              <td class="num">${esc(getDropLvRange(m, m.maps, '', minLv, maxLv).label)}</td>
              <td>${elPill(m.el)}</td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  ${pill(tr((W.races && W.races[m.race]) || m.race || '–'), '#6e6a86')}
                  ${m.arm ? pill(tr((armTypes[m.arm] && armTypes[m.arm].n) || m.arm), ARM_COLOR[m.arm] || '#8a94a6') : ''}
                </div>
              </td>
              <td class="num" style="text-align:right">${fmt(m.hp)}</td>
              <td class="num" style="text-align:right">${Array.isArray(m.atk) ? `${fmt(m.atk[0])}–${fmt(m.atk[1])}` : '–'}</td>
              <td class="num" style="text-align:right"><span style="color:var(--gold)">${fmt(m.exp)}</span> / ${fmt(m.jexp)}</td>
              <td class="num" style="text-align:right;color:var(--green);font-weight:700">${m._evCoin > 0 ? fmtCoin(m._evCoin) : '–'}</td>
              <td class="num" style="text-align:right">${(m.drops || []).length} ${L('ชิ้น', 'it')} · ${(m.mats || []).length} ${L('แร่', 'mt')}</td>
            </tr>`).join('') || `<tr><td colspan="9" class="muted" style="text-align:center;padding:24px">${L('ไม่พบมอนสเตอร์ที่ตรงเงื่อนไข', 'No matching monsters')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-mpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-mkind]').forEach((b) => b.addEventListener('click', () => { st.kind = b.dataset.mkind; st.page = 0; renderMonsters(); }));
    $('#monQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; keepFocus('#monQ', renderMonsters); });
    $('#monEl').addEventListener('change', (e) => { st.el = e.target.value; st.page = 0; renderMonsters(); });
    $('#monRace').addEventListener('change', (e) => { st.race = e.target.value; st.page = 0; renderMonsters(); });
    $('#monArm').addEventListener('change', (e) => { st.arm = e.target.value; st.page = 0; renderMonsters(); });
    $('#monMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.page = 0; keepFocus('#monMinLv', renderMonsters); });
    $('#monMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.page = 0; keepFocus('#monMaxLv', renderMonsters); });
    $('#monSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderMonsters(); });
    $('#monDir').addEventListener('click', () => { st.dir = -st.dir; renderMonsters(); });
    if ($('#monReset')) $('#monReset').addEventListener('click', () => { Object.assign(st, { q: '', kind: 'all', el: '', race: '', arm: '', minLv: '', maxLv: '', page: 0 }); renderMonsters(); });
    $('#mainView').querySelectorAll('[data-mpage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderMonsters(); }));
  }

  // ------------------------------------------------------------------ VIEW 3: ITEMS
  function renderItems() {
    const st = state.items;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);
    const rarRank = { common: 1, rare: 2, epic: 3, legend: 4, fashion: 5 };
    const catSet = st.wtCat ? WTYPE_GROUP_BY_ID[st.wtCat] : null;
    const selJob = st.job ? JOB[st.job] : null;

    let list = (W.items || []).filter((it) => {
      if (st.tab === 'weapons' && it.s !== 'weapon') return false;
      if (st.tab === 'outfits' && !['top', 'pants', 'robe', 'cape'].includes(it.s)) return false;
      if (st.tab === 'hats' && !['hat', 'glasses'].includes(it.s)) return false;
      if (st.tab === 'acc' && !['shield', 'acc'].includes(it.s)) return false;
      if (st.r && it.r !== st.r) return false;
      if (st.k && it.k !== st.k) return false;
      if (catSet && !catSet.has(it.wt)) return false;
      if (st.wt && it.wt !== st.wt) return false;
      if (selJob && !jobMatchesWeapon(st.job, it)) return false;
      if (st.el && (it.el || 'neutral') !== st.el) return false;
      if (minLv != null && (it.lv || 0) < minLv) return false;
      if (maxLv != null && (it.lv || 0) > maxLv) return false;
      if (q && !matchesQuery(it._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let va, vb;
      if (st.sort === 'lv') { va = a.lv || 0; vb = b.lv || 0; }
      else if (st.sort === 'atk') { va = a.atk || 0; vb = b.atk || 0; }
      else if (st.sort === 'r') { va = rarRank[a.r] || 0; vb = rarRank[b.r] || 0; }
      else { va = tr(a.n); vb = tr(b.n); }
      if (typeof va === 'number') return (va - vb) * st.dir;
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const slice = list.slice(st.page * PER, st.page * PER + PER);

    const wtEntries = Object.entries(W.wtypes || {}).filter(([k]) => (!catSet || catSet.has(k)) && (!selJob || (selJob._wtSet && selJob._wtSet.has(k))));
    const wtOpts = wtEntries.map(([k, v]) => `<option value="${k}" ${st.wt === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');
    const elOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');
    const kindLabels = [
      ['A', L('A · ปกติ (Plain)', 'A · Plain')],
      ['B', L('B · ติดคุณสมบัติ (Trait)', 'B · Trait')],
      ['C', L('C · ติด Proc', 'C · Proc')],
      ['D', L('D · อาวุธบอส (Boss)', 'D · Boss')],
      ['L', L('L · ตำนาน (Legend)', 'L · Legend')]
    ];

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>⚔️ ${L('อาวุธ & อุปกรณ์ทั้งหมด', 'Items, Weapons & Gear')}</h1>
          <p>${L('กรองตามอาชีพ หมวดอาวุธ ชนิดอาวุธ ระดับ และเลเวล · คลิกไอเทมเพื่อดูสเตตัส เซ็ต สูตรคราฟต์ และมอนสเตอร์ที่ดรอป', 'Filter by job, weapon category, type, rarity & level · click any item to inspect stats, sets, craft recipe & drops')}</p>
        </div>
      </div>

      <div class="tabs">
        ${[
          ['all', L('ทั้งหมด', 'All')],
          ['weapons', L('อาวุธ', 'Weapons')],
          ['outfits', L('เสื้อผ้า & ผ้าคลุม', 'Outfits & Capes')],
          ['hats', L('หมวก & แว่นตา', 'Hats & Glasses')],
          ['acc', L('โล่ & เครื่องประดับ', 'Shields & Acc')]
        ].map(([k, lbl]) => `<button type="button" class="tab-btn ${st.tab === k ? 'is-on' : ''}" data-itab="${k}">${esc(lbl)}</button>`).join('')}
        <button type="button" class="tab-btn" data-view="craft">🔨 ${L('อาวุธคราฟต์ (Forge)', 'Craft Weapons')} (${CRAFT_WEAPONS_LIST.length})</button>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        <button type="button" class="chip-link ${!st.wtCat ? 'is-active' : ''}" data-itcat="">🌟 ${L('ทุกหมวดอาวุธ', 'All Weapon Categories')}</button>
        ${WTYPE_GROUPS.map((g) => `<button type="button" class="chip-link ${st.wtCat === g.id ? 'is-active' : ''}" data-itcat="${g.id}">${g.icon} ${esc(L(g.th, g.en))}</button>`).join('')}
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="itQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อไอเทม / คำอธิบาย / ID...', 'Search item name, description, ID...')}">
        <select class="select" id="itJob">
          <option value="">${L('ทุกอาชีพ (45 อาชีพ)', 'All Jobs')}</option>
          ${jobOptionsHtml(st.job)}
        </select>
        <select class="select" id="itWtCat">
          <option value="">${L('ทุกหมวดอาวุธ (5 หมวด)', 'All Categories')}</option>
          ${WTYPE_GROUPS.map((g) => `<option value="${g.id}" ${st.wtCat === g.id ? 'selected' : ''}>${g.icon} ${esc(L(g.th, g.en))}</option>`).join('')}
        </select>
        <select class="select" id="itWt"><option value="">${L('ทุกชนิดอาวุธ', 'All Weapon Types')}</option>${wtOpts}</select>
        <select class="select" id="itR">
          <option value="">${L('ทุกระดับ', 'All Rarities')}</option>
          ${['common', 'rare', 'epic', 'legend', 'fashion'].map((r) => `<option value="${r}" ${st.r === r ? 'selected' : ''}>${esc(tr(r))}</option>`).join('')}
        </select>
        <select class="select" id="itK">
          <option value="">${L('ทุกประเภทพลัง (A–L)', 'All Kinds (A–L)')}</option>
          ${kindLabels.map(([k, lbl]) => `<option value="${k}" ${st.k === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
        </select>
        <select class="select" id="itEl"><option value="">${L('ทุกธาตุ', 'All Elements')}</option>${elOpts}</select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="itMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="itMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <select class="select" id="itSort">
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
          <option value="atk" ${st.sort === 'atk' ? 'selected' : ''}>Sort: ATK</option>
          <option value="r" ${st.sort === 'r' ? 'selected' : ''}>Sort: Rarity</option>
          <option value="n" ${st.sort === 'n' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="itDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(list.length)}</strong> / ${fmt((W.items || []).length)} ${L('ชิ้น', 'items')}</span>
          ${(st.q || st.tab !== 'all' || st.r || st.k || st.wtCat || st.wt || st.job || st.el || st.minLv || st.maxLv) ? `<button type="button" class="btn btn--ghost" id="itReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${L('เลือกอาชีพ (เช่น Paladin / Dawn Warden) หรือหมวดอาวุธเพื่อคัดอาวุธที่ใส่ได้ทันที', 'Pick a Job (e.g. Paladin / Dawn Warden) or Weapon Category to filter equippable weapons')}</span>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('ไอเทม', 'Item')}</th>
          <th>${L('ช่อง / ประเภท', 'Slot / Type')}</th>
          <th>${L('ระดับ', 'Rarity')}</th>
          <th>Lv</th>
          <th>${L('ค่าสเตตัส', 'Stats')}</th>
          <th style="text-align:right">${L('แหล่งดรอป', 'Drops')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((it) => {
            const droppers = ITEM_DROPPERS[it.id] || [];
            const stats = itemStatsList(it);
            return `<tr data-open="item" data-id="${esc(it.id)}">
              <td><div class="name-cell"><span class="sprite-box">${itemSprite(it, 36)}</span><div>${nameHtml(it.n)}${newTag('items', it.id)}</div></div></td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  ${pill(tr(it.s), '#6e6a86')}
                  ${it.wt ? pill(tr((W.wtypes && W.wtypes[it.wt]) || it.wt), '#3f95ff') : ''}
                  ${it.el && it.el !== 'neutral' ? elPill(it.el) : ''}
                </div>
              </td>
              <td>${pill(tr(it.r), RAR_COLOR[it.r] || '#8a8499')}</td>
              <td class="num">${it.lv ?? 1}</td>
              <td><div class="stat-chips">${stats.slice(0, 4).map((s) => `<span class="stat-chip">${esc(s)}</span>`).join('') || (it.ab ? '' : '<span class="muted">–</span>')}</div>${it.ab ? `<div class="name-sub" style="margin-top:3px">✨ ${esc(tr(it.ab))}</div>` : ''}</td>
              <td class="num" style="text-align:right">${droppers.length ? `<span style="color:var(--gold)">${droppers.length} ${L('ตัว', 'mons')}</span>` : '<span class="muted">–</span>'}</td>
            </tr>`;
          }).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">${L('ไม่พบไอเทมที่ตรงเงื่อนไข', 'No matching items')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-ipage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-itab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.itab; st.page = 0; renderItems(); }));
    $('#mainView').querySelectorAll('[data-itcat]').forEach((b) => b.addEventListener('click', () => {
      st.wtCat = b.dataset.itcat;
      if (st.wtCat && !['all', 'weapons'].includes(st.tab)) st.tab = 'weapons';
      if (st.wt && st.wtCat && !WTYPE_GROUP_BY_ID[st.wtCat].has(st.wt)) st.wt = '';
      st.page = 0;
      renderItems();
    }));
    $('#itQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; keepFocus('#itQ', renderItems); });
    $('#itJob').addEventListener('change', (e) => {
      st.job = e.target.value;
      if (st.job && !['all', 'weapons'].includes(st.tab)) st.tab = 'weapons';
      if (st.job && st.wt && JOB[st.job] && JOB[st.job]._wtSet && !JOB[st.job]._wtSet.has(st.wt)) st.wt = '';
      st.page = 0;
      renderItems();
    });
    $('#itWtCat').addEventListener('change', (e) => {
      st.wtCat = e.target.value;
      if (st.wtCat && !['all', 'weapons'].includes(st.tab)) st.tab = 'weapons';
      if (st.wt && st.wtCat && !WTYPE_GROUP_BY_ID[st.wtCat].has(st.wt)) st.wt = '';
      st.page = 0;
      renderItems();
    });
    $('#itR').addEventListener('change', (e) => { st.r = e.target.value; st.page = 0; renderItems(); });
    $('#itK').addEventListener('change', (e) => { st.k = e.target.value; st.page = 0; renderItems(); });
    $('#itWt').addEventListener('change', (e) => { st.wt = e.target.value; st.page = 0; renderItems(); });
    $('#itEl').addEventListener('change', (e) => { st.el = e.target.value; st.page = 0; renderItems(); });
    $('#itMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.page = 0; keepFocus('#itMinLv', renderItems); });
    $('#itMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.page = 0; keepFocus('#itMaxLv', renderItems); });
    $('#itSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderItems(); });
    $('#itDir').addEventListener('click', () => { st.dir = -st.dir; renderItems(); });
    if ($('#itReset')) $('#itReset').addEventListener('click', () => { Object.assign(st, { tab: 'all', q: '', r: '', k: '', wtCat: '', wt: '', job: '', el: '', minLv: '', maxLv: '', page: 0 }); renderItems(); });
    $('#mainView').querySelectorAll('[data-ipage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderItems(); }));
  }

  // ------------------------------------------------------------------ VIEW: CRAFTABLE WEAPONS (FORGE)
  function renderCraftWeapons() {
    const st = state.craft;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);
    const catSet = st.wtCat ? WTYPE_GROUP_BY_ID[st.wtCat] : null;
    const selJob = st.job ? JOB[st.job] : null;

    let list = CRAFT_WEAPONS_LIST.filter((c) => {
      if (catSet && !catSet.has(c.wt)) return false;
      if (st.wt && c.wt !== st.wt) return false;
      if (selJob && !jobMatchesWeapon(st.job, c)) return false;
      if (st.g && String(c.grade) !== st.g) return false;
      if (minLv != null && c.lv < minLv) return false;
      if (maxLv != null && c.lv > maxLv) return false;
      if (q && !matchesQuery(c._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = 0, vb = 0;
      if (st.sort === 'atk') { va = a.atk || 0; vb = b.atk || 0; }
      else if (st.sort === 'coins') { va = a.coins || 0; vb = b.coins || 0; }
      else if (st.sort === 'grade') { va = a.grade || 0; vb = b.grade || 0; }
      else if (st.sort === 'n') { va = tr(a.n); vb = tr(b.n); }
      else { va = a.lv || 0; vb = b.lv || 0; }
      if (typeof va === 'number') {
        if (va !== vb) return (va - vb) * st.dir;
        return (a.grade - b.grade) || tr(a.n).localeCompare(tr(b.n));
      }
      return String(va).localeCompare(String(vb)) * st.dir;
    });

    const wtGroups = Array.from(new Map(CRAFT_WEAPONS_LIST.map((c) => [c.wt, c.wtName])).entries())
      .filter(([wtId]) => (!catSet || catSet.has(wtId)) && (!selJob || (selJob._wtSet && selJob._wtSet.has(wtId))));
    const craftPresets = [
      ['all', `🌟 ${L(`ทั้งหมด (${CRAFT_WEAPONS_LIST.length})`, `All (${CRAFT_WEAPONS_LIST.length})`)}`],
      ['mace', `🔨 ${L('กระบอง (Paladin/Priest)', 'Maces')}`],
      ...WTYPE_GROUPS.map((g) => [`cat:${g.id}`, `${g.icon} ${L(g.th.split(' (')[0], g.en)}`]),
      ['g4', `💎 Grade 4 (Lv 75+)`]
    ];

    const bodyHtml = !list.length
      ? `<div class="muted" style="text-align:center;padding:40px">${L('ไม่พบอาวุธคราฟต์ที่ตรงเงื่อนไข', 'No matching craftable weapons')}</div>`
      : st.viewMode === 'table'
        ? `<div class="table-wrap"><table class="data-table">
            <thead><tr>
              <th>${L('อาวุธที่คราฟต์ได้', 'Craftable Weapon')}</th>
              <th>${L('ประเภท', 'Type')}</th>
              <th>Grade / Lv</th>
              <th style="text-align:right">ATK</th>
              <th>${L('วัตถุดิบที่ต้องใช้ (คลิกดูแหล่งหา)', 'Required Materials (click to inspect)')}</th>
              <th style="text-align:right">${L('ค่าตี (Coins)', 'Forge Fee')}</th>
            </tr></thead>
            <tbody>
              ${list.map((c) => `<tr>
                <td><div class="name-cell" style="cursor:pointer" data-open="item" data-id="${esc(c.id)}">${c.item ? itemSprite(c.item, 34) : '⚔️'}<div>${nameHtml(c.n)}${c.el && c.el !== 'neutral' ? ` ${elIcon(c.el, 13)}` : ''}</div></div></td>
                <td>${pill(tr(c.wtName), '#3f95ff')}</td>
                <td class="num">${c.grade ? pill(`G${c.grade}`, GRADE_COLOR[c.grade] || '#8a8499') : pill('Starter', '#6e6a86')} <span class="muted">Lv ${c.lv}</span></td>
                <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${c.atk ? fmt(c.atk) : '–'}</td>
                <td><div style="display:flex;gap:5px;flex-wrap:wrap">${c.mats.map((m) => `<button type="button" class="chip-link" style="padding:3px 7px;font-size:11.5px" data-open="mat" data-id="${esc(m.id)}">${atlasImg('mats', m.id, 18)}<span>${esc(tr(m.name))}</span><strong style="color:var(--gold)">×${m.qty}</strong></button>`).join('') || `<span class="muted">${L('อาวุธเริ่มต้นฟรี', 'Starter weapon')}</span>`}</div></td>
                <td class="num" style="text-align:right;font-weight:700">${c.coins ? fmtCoin(c.coins) : L('ฟรี', 'Free')}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>`
        : `<div class="card-grid">
            ${list.map((c) => `
              <article class="panel" style="display:flex;flex-direction:column;gap:10px;border:1px solid var(--border)">
                <div style="display:flex;align-items:flex-start;gap:12px">
                  <span class="sprite-box" style="cursor:pointer" data-open="item" data-id="${esc(c.id)}">${c.item ? itemSprite(c.item, 44) : '⚔️'}</span>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                      <h3 style="margin:0;font-size:15px;cursor:pointer" data-open="item" data-id="${esc(c.id)}">${esc(tr(c.n))}</h3>
                      ${c.grade ? pill(`G${c.grade}`, GRADE_COLOR[c.grade] || '#8a8499') : pill('Starter', '#6e6a86')}
                    </div>
                    <div class="muted" style="font-size:11.5px;margin-top:2px">${esc(c.n)} · ${esc(tr(c.wtName))}</div>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
                      ${pill(`Lv ${c.lv}`, '#f5b942')}
                      ${c.atk ? pill(`ATK ${fmt(c.atk)}`, '#ff8f3f') : ''}
                      ${c.el && c.el !== 'neutral' ? elPill(c.el) : ''}
                    </div>
                  </div>
                </div>
                ${(c.wsk || []).length ? `<div style="font-size:12px;color:var(--gold)">✨ ${(c.wsk || []).map((b) => `${esc(tr((SKILL_MAP[b[0]] || {}).n || b[0]))} +${b[2]}%`).join(', ')}</div>` : ''}
                ${c.ab ? `<div style="font-size:12px;color:var(--text-1)">✨ ${esc(tr(c.ab))}</div>` : ''}
                <div style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border)">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:6px">
                    <span class="muted">🔨 ${L('ค่าตี & วัตถุดิบ:', 'Forge Cost & Mats:')}</span>
                    <strong style="color:var(--gold);font-family:var(--font-mono)">${c.coins ? fmtCoin(c.coins) : L('ฟรี', 'Free')}</strong>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    ${c.mats.map((m) => `<button type="button" class="chip-link" style="padding:3px 8px;font-size:11.5px" data-open="mat" data-id="${esc(m.id)}">${atlasImg('mats', m.id, 18)}<span>${esc(tr(m.name))} <strong style="color:var(--gold)">×${m.qty}</strong></span></button>`).join('') || `<span class="muted" style="font-size:12px">${L('อาวุธเริ่มต้น (ไม่ต้องใช้วัตถุดิบ)', 'Starter weapon (no materials needed)')}</span>`}
                  </div>
                </div>
              </article>`).join('')}
          </div>`;

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🔨 ${L('อาวุธคราฟต์ทั้งหมด (Forge Weapons)', 'Craftable Weapons (Papa Moo Forge)')}</h1>
          <p>${L(`รวมสูตรตีอาวุธที่ป๋าหมูหริ่ง ${CRAFT_WEAPONS_LIST.length} ชิ้น ครบทั้ง 30 ประเภท (Grade 1–4) — คลิกชื่ออาวุธเพื่อดูสเตตัสเต็ม หรือคลิกวัตถุดิบเพื่อดูมอนสเตอร์ที่ดรอป`, `${CRAFT_WEAPONS_LIST.length} forge recipes across all 30 weapon types (Grades 1–4) at Papa Moo — click any weapon or material to inspect sources`)}</p>
        </div>
        <button type="button" class="btn" data-view="items">⚔️ ${L('กลับไปหน้าอาวุธทั้งหมด', 'All Items & Gear')}</button>
      </div>

      <div class="help-strip">
        <span>🔨 <strong>${L('สถานที่คราฟต์:', 'Where to forge:')}</strong> ${L('คุยกับ ป๋าหมูหริ่ง (Papa Moo) ที่แคมป์ · ใช้เศษมอน 2 ชนิด + แร่หลอม/แร่ดิบ + เหรียญ', 'Talk to Papa Moo at camp · requires 2 monster drops + smelted ingots/ores + coins')}</span>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        ${craftPresets.map(([k, lbl]) => `<button type="button" class="chip-link ${(k === 'all' && !st.wtCat && !st.wt && !st.job && !st.g) || st.wt === k || (k.startsWith('cat:') && st.wtCat === k.slice(4)) || (k === 'g4' && st.g === '4') ? 'is-active' : ''}" data-cwpreset="${k}">${lbl}</button>`).join('')}
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="cwQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่ออาวุธ, วัตถุดิบที่ใช้, หรือสกิลที่เสริม...', 'Search weapon, material, skill boost...')}">
        <select class="select" id="cwJob">
          <option value="">${L('ทุกอาชีพ (45 อาชีพ)', 'All Jobs')}</option>
          ${jobOptionsHtml(st.job)}
        </select>
        <select class="select" id="cwCat">
          <option value="">${L('ทุกหมวดอาวุธ (5 หมวด)', 'All Categories')}</option>
          ${WTYPE_GROUPS.map((g) => `<option value="${g.id}" ${st.wtCat === g.id ? 'selected' : ''}>${g.icon} ${esc(L(g.th, g.en))}</option>`).join('')}
        </select>
        <select class="select" id="cwType">
          <option value="">${L('ทุกชนิดอาวุธ', 'All Weapon Types')}</option>
          ${wtGroups.map(([wtId, wtN]) => `<option value="${esc(wtId)}" ${st.wt === wtId ? 'selected' : ''}>${esc(tr(wtN))}</option>`).join('')}
        </select>
        <select class="select" id="cwGrade">
          <option value="">${L('ทุก Grade (1–4)', 'All Grades')}</option>
          ${[1, 2, 3, 4].map((g) => `<option value="${g}" ${st.g === String(g) ? 'selected' : ''}>Grade ${g}</option>`).join('')}
        </select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="cwMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="cwMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <select class="select" id="cwSort">
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
          <option value="grade" ${st.sort === 'grade' ? 'selected' : ''}>Sort: Grade</option>
          <option value="atk" ${st.sort === 'atk' ? 'selected' : ''}>Sort: ATK</option>
          <option value="coins" ${st.sort === 'coins' ? 'selected' : ''}>Sort: Coins</option>
          <option value="n" ${st.sort === 'n' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="cwDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
        <div style="display:flex;border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">
          <button type="button" class="btn ${st.viewMode === 'cards' ? 'is-active' : ''}" id="cwViewCards" style="padding:6px 10px;font-size:12px;border:none">🗂️ ${L('การ์ด', 'Cards')}</button>
          <button type="button" class="btn ${st.viewMode === 'table' ? 'is-active' : ''}" id="cwViewTable" style="padding:6px 10px;font-size:12px;border:none">📑 ${L('ตาราง', 'Table')}</button>
        </div>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(list.length)}</strong> / ${fmt(CRAFT_WEAPONS_LIST.length)} ${L('ชิ้น', 'weapons')}</span>
          ${(st.q || st.wtCat || st.wt || st.job || st.g || st.minLv || st.maxLv) ? `<button type="button" class="btn btn--ghost" id="cwReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${L('เลือกอาชีพหรือหมวดอาวุธเพื่อดูเฉพาะที่สายเราคราฟต์ใช้ได้ · คลิกวัตถุดิบเพื่อดูมอนสเตอร์ที่ดรอป', 'Filter by job or category · click any ingredient chip to see drop monsters')}</span>
      </div>

      ${bodyHtml}
    `;

    $('#cwQ').addEventListener('input', (e) => { st.q = e.target.value; keepFocus('#cwQ', renderCraftWeapons); });
    $('#cwMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; keepFocus('#cwMinLv', renderCraftWeapons); });
    $('#cwMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; keepFocus('#cwMaxLv', renderCraftWeapons); });
    $('#cwJob').addEventListener('change', (e) => {
      st.job = e.target.value;
      if (st.job && st.wt && JOB[st.job] && JOB[st.job]._wtSet && !JOB[st.job]._wtSet.has(st.wt)) st.wt = '';
      renderCraftWeapons();
    });
    $('#cwCat').addEventListener('change', (e) => {
      st.wtCat = e.target.value;
      if (st.wt && st.wtCat && !WTYPE_GROUP_BY_ID[st.wtCat].has(st.wt)) st.wt = '';
      renderCraftWeapons();
    });
    $('#cwType').addEventListener('change', (e) => { st.wt = e.target.value; renderCraftWeapons(); });
    $('#cwGrade').addEventListener('change', (e) => { st.g = e.target.value; renderCraftWeapons(); });
    $('#cwSort').addEventListener('change', (e) => { st.sort = e.target.value; renderCraftWeapons(); });
    $('#cwDir').addEventListener('click', () => { st.dir = -st.dir; renderCraftWeapons(); });
    $('#cwViewCards').addEventListener('click', () => { st.viewMode = 'cards'; renderCraftWeapons(); });
    $('#cwViewTable').addEventListener('click', () => { st.viewMode = 'table'; renderCraftWeapons(); });
    if ($('#cwReset')) $('#cwReset').addEventListener('click', () => { Object.assign(st, { q: '', wtCat: '', wt: '', job: '', g: '', minLv: '', maxLv: '' }); renderCraftWeapons(); });
    $('#mainView').querySelectorAll('[data-cwpreset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.cwpreset;
      Object.assign(st, { q: '', wtCat: '', wt: '', job: '', g: '', minLv: '', maxLv: '' });
      if (p === 'mace') st.wt = 'mace';
      else if (p.startsWith('cat:')) st.wtCat = p.slice(4);
      else if (p === 'g4') st.g = '4';
      renderCraftWeapons();
    }));
  }

  // ------------------------------------------------------------------ VIEW 4: SETS
  const SET_LV_PRESETS = [
    ['', '', 'ทุกช่วงเลเวล', 'All Levels'],
    ['1', '25', 'Lv 1–25 (G1)', 'Lv 1–25 (G1)'],
    ['26', '50', 'Lv 26–50 (G2)', 'Lv 26–50 (G2)'],
    ['51', '75', 'Lv 51–75 (G3)', 'Lv 51–75 (G3)'],
    ['76', '99', 'Lv 76–99 (G4)', 'Lv 76–99 (G4)']
  ];

  function matchesSetLvRange(minBound, maxBound, filterMin, filterMax) {
    if (filterMin == null && filterMax == null) return true;
    if (minBound == null || maxBound == null) return false;
    if (filterMin != null && maxBound < filterMin) return false;
    if (filterMax != null && minBound > filterMax) return false;
    return true;
  }

  function renderSets() {
    const st = state.sets;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);
    const sets = (W.sets || []).filter((s) => {
      if (st.g && String(s.g) !== st.g) return false;
      if (!matchesSetLvRange(s.lv, s.lv, minLv, maxLv)) return false;
      if (q && !matchesQuery(s._q, q)) return false;
      return true;
    }).sort((a, b) => (a.lv ?? 0) - (b.lv ?? 0) || (a.g ?? 0) - (b.g ?? 0));
    const bossSets = (W.bossSets || []).filter((bs) => {
      if (!matchesSetLvRange(bs._minLv, bs._maxLv, minLv, maxLv)) return false;
      if (q && !matchesQuery(bs._q, q)) return false;
      return true;
    }).sort((a, b) => (a._minLv ?? 999) - (b._minLv ?? 999));

    const curTotal = st.tab === 'regular' ? (W.sets || []).length : (W.bossSets || []).length;
    const curShown = st.tab === 'regular' ? sets.length : bossSets.length;
    const hasFilters = Boolean(st.q || st.g || st.minLv || st.maxLv);

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🛡️ ${L('เซ็ตอุปกรณ์ & เซ็ตบอส', 'Equipment Sets & Boss Sets')}</h1>
          <p>${L('แสดงโบนัส 2 ชิ้น / 3 ชิ้น และพาสซีฟประจำเซ็ต พร้อมตัวกรองช่วงเลเวลและชิ้นส่วนที่กดดูดรอปได้', '2-piece / 3-piece bonuses, set passives, level-range filter & clickable pieces')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn ${st.tab === 'regular' ? 'is-on' : ''}" data-stab="regular">${L('เซ็ตทั่วไป', 'Regular Sets')} (${(W.sets || []).length})</button>
        <button type="button" class="tab-btn ${st.tab === 'boss' ? 'is-on' : ''}" data-stab="boss">${L('เซ็ตบอส', 'Boss Sets')} (${(W.bossSets || []).length})</button>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        ${SET_LV_PRESETS.map(([pMin, pMax, th, en]) => {
          const isOn = String(st.minLv || '') === pMin && String(st.maxLv || '') === pMax;
          return `<button type="button" class="chip-link ${isOn ? 'is-active' : ''}" data-setlv-min="${pMin}" data-setlv-max="${pMax}">${pMin ? '📊 ' : '🌟 '}${esc(L(th, en))}</button>`;
        }).join('')}
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="setQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อเซ็ต / ค่าพลัง (เช่น MATK, SP, HP, CRIT) / เอฟเฟกต์ / ชิ้นส่วน...', 'Search set name, stats (MATK, SP, CRIT), passive, or piece...')}">
        ${st.tab === 'regular' ? `
          <select class="select" id="setG">
            <option value="">${L('ทุกเกรด (Grade)', 'All Grades')}</option>
            ${[1, 2, 3, 4].map((g) => `<option value="${g}" ${st.g === String(g) ? 'selected' : ''}>Grade ${g}</option>`).join('')}
          </select>` : ''}
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="setMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="setMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(curShown)}</strong> / ${fmt(curTotal)} ${st.tab === 'regular' ? L('เซ็ต', 'sets') : L('เซ็ตบอส', 'boss sets')}</span>
          ${hasFilters ? `<button type="button" class="btn btn--ghost" id="setReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${st.tab === 'regular' ? L('เลือกช่วงเลเวลหรือพิมพ์ Min–Max เพื่อกรองเซ็ตที่ใส่ได้ตามระดับตัวละคร', 'Pick a level range preset or enter Min–Max to filter sets') : L('ช่วงเลเวลเซ็ตบอสคำนวณจากเลเวลชิ้นส่วนและอาวุธในเซ็ตนั้น', 'Boss set levels are derived from the set items and weapons')}</span>
      </div>

      ${st.tab === 'regular' ? (
        sets.length ? `
        <div class="card-grid">
          ${sets.map((s) => `
            <article class="entity-card" style="cursor:default">
              <div class="entity-card__head">
                <div style="flex:1">${nameHtml(s.n)}${newTag('sets', s.id)}</div>
                ${pill(`G${s.g} · Lv ${s.lv}`, GRADE_COLOR[s.g] || '#8a8499')}
              </div>
              <div style="font-size:12.5px">
                <div><strong style="color:var(--gold)">2pc:</strong> ${esc(tr(s.b2))}</div>
                <div><strong style="color:var(--gold)">3pc:</strong> ${esc(tr(s.b3))}</div>
                ${s.pas ? `<div style="margin-top:4px;color:var(--text-1)">✨ ${esc(tr(s.pas))}</div>` : ''}
              </div>
              <div class="entity-card__meta">
                ${(s.pcs || []).map((pid) => {
                  const it = IT[pid];
                  return `<button type="button" class="chip-link" data-open="item" data-id="${esc(pid)}">${itemSprite(it, 24)}<span>${esc(tr(it ? it.n : pid))}</span></button>`;
                }).join('')}
              </div>
            </article>`).join('')}
        </div>` : `<div class="panel" style="text-align:center;padding:32px;color:var(--text-2)">${L('ไม่พบเซ็ตอุปกรณ์ในช่วงเลเวลหรือเงื่อนไขที่เลือก', 'No equipment sets match the selected level range or filters')}</div>`
      ) : (
        bossSets.length ? `
        <div class="card-grid">
          ${bossSets.map((bs) => {
            const m = MON[bs.boss];
            const hatIt = IT[bs.hat];
            const accIt = IT[bs.acc];
            return `<article class="entity-card" style="cursor:default">
              <div class="entity-card__head">
                ${m ? monSprite(m, 48) : ''}
                <div style="flex:1">${nameHtml(bs.n)}${newTag('bossSets', bs.boss)}<div class="name-sub">${m ? `${esc(tr(m.n))} · Lv ${m._lvLabel}` : esc(bs.boss)}</div></div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
                  ${pill('BOSS SET', '#f25c69')}
                  ${bs._lvLabel ? pill(bs._lvLabel, '#f5b942') : ''}
                </div>
              </div>
              <div style="font-size:12.5px;color:var(--text-1)">✨ ${esc(tr(bs.text))}</div>
              <div class="entity-card__meta">
                ${hatIt ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(hatIt.id)}">${itemSprite(hatIt, 24)}<span>${esc(tr(hatIt.n))}</span></button>` : ''}
                ${accIt ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(accIt.id)}">${itemSprite(accIt, 24)}<span>${esc(tr(accIt.n))}</span></button>` : ''}
                <button type="button" class="chip-link" data-open="bossset" data-id="${esc(bs.boss)}" style="border-color:rgba(138,79,224,0.5)">⚔️ ${L(`ดูอาวุธทั้งหมด (${(bs.w || []).length})`, `View all ${(bs.w || []).length} weapons`)}</button>
              </div>
            </article>`;
          }).join('')}
        </div>` : `<div class="panel" style="text-align:center;padding:32px;color:var(--text-2)">${L('ไม่พบเซ็ตบอสในช่วงเลเวลหรือเงื่อนไขที่เลือก', 'No boss sets match the selected level range or filters')}</div>`
      )}
    `;

    $('#mainView').querySelectorAll('[data-stab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.stab; renderSets(); }));
    $('#mainView').querySelectorAll('[data-setlv-min]').forEach((b) => b.addEventListener('click', () => {
      st.minLv = b.dataset.setlvMin;
      st.maxLv = b.dataset.setlvMax;
      renderSets();
    }));
    $('#setQ').addEventListener('input', (e) => { st.q = e.target.value; keepFocus('#setQ', renderSets); });
    $('#setMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; keepFocus('#setMinLv', renderSets); });
    $('#setMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; keepFocus('#setMaxLv', renderSets); });
    if ($('#setG')) $('#setG').addEventListener('change', (e) => { st.g = e.target.value; renderSets(); });
    if ($('#setReset')) $('#setReset').addEventListener('click', () => { Object.assign(st, { q: '', g: '', minLv: '', maxLv: '' }); renderSets(); });
  }

  // ------------------------------------------------------------------ VIEW 5: JOBS & SKILLS
  function renderJobs() {
    const st = state.jobs;
    if (st.tab === 'skills') {
      renderSkillsSubtab();
      return;
    }

    const q = norm(st.q);
    const jobs = (W.jobs || []).filter((j) => {
      if (st.tier !== 'all' && String(j.tier) !== st.tier) return false;
      if (q && !matchesQuery(j._q, q)) return false;
      return true;
    });

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🧙 ${L('อาชีพ & สกิลทั้งหมด', 'Jobs & Skills')}</h1>
          <p>${L(`${(W.jobs || []).length} อาชีพและ ${ALL_SKILLS.length} สกิล คลิกที่อาชีพหรือสกิลเพื่อดูตารางความแรงแต่ละเลเวล รูนที่ใส่ได้ และอาวุธที่เสริมสกิล`, `${(W.jobs || []).length} jobs and ${ALL_SKILLS.length} skills — click to view level scaling tables, compatible runes, and skill-boosting weapons`)}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn is-on" data-jtab="jobs">${L('อาชีพ', 'Jobs')} (${(W.jobs || []).length})</button>
        <button type="button" class="tab-btn" data-jtab="skills">${L('สารบัญสกิลทั้งหมด', 'All Skills')} (${ALL_SKILLS.length})</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="jobQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาอาชีพ / คำอธิบาย...', 'Search job name or description...')}">
        <select class="select" id="jobTier">
          <option value="all" ${st.tier === 'all' ? 'selected' : ''}>${L('ทุก Tier', 'All Tiers')}</option>
          ${[0, 1, 2, 3].map((t) => `<option value="${t}" ${st.tier === String(t) ? 'selected' : ''}>Tier ${t}</option>`).join('')}
        </select>
      </div>

      <div class="card-grid">
        ${jobs.map((j) => `
          <article class="entity-card" data-open="job" data-id="${esc(j.id)}">
            <div class="entity-card__head">
              <span class="sprite-box">${atlasImg('jobs', j.id, 56)}</span>
              <div style="flex:1">
                ${nameHtml(j.n)}
                <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap">
                  ${pill(`Tier ${j.tier}`, GRADE_COLOR[(j.tier || 0) + 1] || '#8a8499')}
                  ${j.from && JOB[j.from] ? pill(`← ${tr(JOB[j.from].n)}`, '#3f95ff') : ''}
                </div>
              </div>
            </div>
            <div style="font-size:12.5px;color:var(--text-1)">${esc(tr(j.d))}</div>
            <div class="stat-chips">
              <span class="stat-chip">HP/Lv +${j.hp}</span>
              <span class="stat-chip">SP/Lv +${j.sp}</span>
              <span class="stat-chip">${(j.sk || []).length} ${L('สกิล', 'skills')}</span>
              ${(j._wt || []).slice(0, 3).map((w) => `<span class="stat-chip">${esc(tr((W.wtypes && W.wtypes[w]) || w))}</span>`).join('')}
            </div>
          </article>`).join('')}
      </div>
    `;

    $('#mainView').querySelectorAll('[data-jtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.jtab; renderJobs(); }));
    $('#jobQ').addEventListener('input', (e) => {
      st.q = e.target.value;
      const pos = e.target.selectionStart;
      renderJobs();
      const inp = $('#jobQ'); if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
    });
    $('#jobTier').addEventListener('change', (e) => { st.tier = e.target.value; renderJobs(); });
  }

  function renderSkillsSubtab() {
    const st = state.jobs;
    const q = norm(st.skQ);
    const typeOf = (s) => (s.active ? (s.type === 'magic' ? 'Magic' : 'Attack') : 'Passive');

    let list = ALL_SKILLS.filter((s) => {
      if (st.skJob && s.jobId !== st.skJob) return false;
      if (st.skType && typeOf(s) !== st.skType) return false;
      if (st.skEl && (s.el || 'neutral') !== st.skEl) return false;
      if (q && !matchesQuery(s._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      const va = st.skSort === 'rg' ? (a.rg || 0) : st.skSort === 'cd' ? (Number(a.cd) || 0) : st.skSort === 'sp' ? (Number(a.sp) || 0) : tr(a.n);
      const vb = st.skSort === 'rg' ? (b.rg || 0) : st.skSort === 'cd' ? (Number(b.cd) || 0) : st.skSort === 'sp' ? (Number(b.sp) || 0) : tr(b.n);
      if (typeof va === 'number') return (va - vb) * st.skDir;
      return String(va).localeCompare(String(vb)) * st.skDir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.skPage = Math.min(st.skPage, pages - 1);
    const slice = list.slice(st.skPage * PER, st.skPage * PER + PER);

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>✨ ${L('สารบัญสกิลทั้งหมด', 'Skill Explorer')}</h1>
          <p>${L('ค้นหาสกิลจากทุกอาชีพ ดูดาเมจ ระยะสกิล คูลดาวน์ และอาวุธที่เสริมพลัง', 'Browse all skills, reach, cooldown, SP cost, and boosting weapons')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn" data-jtab="jobs">${L('อาชีพ', 'Jobs')} (${(W.jobs || []).length})</button>
        <button type="button" class="tab-btn is-on" data-jtab="skills">${L('สารบัญสกิลทั้งหมด', 'All Skills')} (${ALL_SKILLS.length})</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="skQ" type="search" value="${esc(st.skQ)}" placeholder="${L('ค้นหาชื่อสกิล / เอฟเฟกต์...', 'Search skill name or effect...')}">
        <select class="select" id="skJob">
          <option value="">${L('ทุกอาชีพ', 'All Jobs')}</option>
          ${(W.jobs || []).map((j) => `<option value="${esc(j.id)}" ${st.skJob === j.id ? 'selected' : ''}>${esc(tr(j.n))}</option>`).join('')}
        </select>
        <select class="select" id="skType">
          <option value="">${L('ทุกประเภท', 'All Types')}</option>
          <option value="Attack" ${st.skType === 'Attack' ? 'selected' : ''}>Attack</option>
          <option value="Magic" ${st.skType === 'Magic' ? 'selected' : ''}>Magic</option>
          <option value="Passive" ${st.skType === 'Passive' ? 'selected' : ''}>Passive</option>
        </select>
        <select class="select" id="skEl">
          <option value="">${L('ทุกธาตุ', 'All Elements')}</option>
          ${Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.skEl === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('')}
        </select>
        <select class="select" id="skSort">
          <option value="n" ${st.skSort === 'n' ? 'selected' : ''}>Sort: Name</option>
          <option value="rg" ${st.skSort === 'rg' ? 'selected' : ''}>Sort: Range</option>
          <option value="sp" ${st.skSort === 'sp' ? 'selected' : ''}>Sort: SP</option>
          <option value="cd" ${st.skSort === 'cd' ? 'selected' : ''}>Sort: CD</option>
        </select>
        <button type="button" class="btn" id="skDir">${st.skDir > 0 ? '▲' : '▼'}</button>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('สกิล', 'Skill')}</th>
          <th>${L('อาชีพ', 'Job')}</th>
          <th>${L('ประเภท / ธาตุ', 'Type / El')}</th>
          <th style="text-align:right">Max Lv</th>
          <th style="text-align:right">SP</th>
          <th style="text-align:right">CD</th>
          <th style="text-align:right">${L('ระยะ', 'Range')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((s) => `<tr data-open="skill" data-id="${esc(s.id)}">
            <td><div class="name-cell">${atlasImg('skills', s.icon, 36)}<div>${nameHtml(s.n)}</div></div></td>
            <td>${esc(tr(s.jobName))}</td>
            <td><div style="display:flex;gap:4px">${pill(typeOf(s), typeOf(s) === 'Magic' ? '#8a4fe0' : typeOf(s) === 'Attack' ? '#e667ad' : '#38c97a')}${s.el ? elPill(s.el) : ''}</div></td>
            <td class="num" style="text-align:right">${s.max}</td>
            <td class="num" style="text-align:right">${s.active ? esc(s.sp || '0') : '–'}</td>
            <td class="num" style="text-align:right">${s.active && s.cd ? s.cd + 's' : '–'}</td>
            <td class="num" style="text-align:right">${s.rg ? fmt(s.rg) : '–'}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.skPage, 'data-skpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-jtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.jtab; renderJobs(); }));
    $('#skQ').addEventListener('input', (e) => {
      st.skQ = e.target.value; st.skPage = 0;
      const pos = e.target.selectionStart;
      renderSkillsSubtab();
      const inp = $('#skQ'); if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
    });
    $('#skJob').addEventListener('change', (e) => { st.skJob = e.target.value; st.skPage = 0; renderSkillsSubtab(); });
    $('#skType').addEventListener('change', (e) => { st.skType = e.target.value; st.skPage = 0; renderSkillsSubtab(); });
    $('#skEl').addEventListener('change', (e) => { st.skEl = e.target.value; st.skPage = 0; renderSkillsSubtab(); });
    $('#skSort').addEventListener('change', (e) => { st.skSort = e.target.value; st.skPage = 0; renderSkillsSubtab(); });
    $('#skDir').addEventListener('click', () => { st.skDir = -st.skDir; renderSkillsSubtab(); });
    $('#mainView').querySelectorAll('[data-skpage]').forEach((b) => b.addEventListener('click', () => { st.skPage = Number(b.dataset.page); renderSkillsSubtab(); }));
  }

  // ------------------------------------------------------------------ VIEW 6: MAPS
  function renderMaps() {
    const st = state.maps;
    const q = norm(st.q);
    const regions = W.regions || [];

    const maps = (W.maps || []).filter((mp) => {
      if (st.region) {
        const reg = mp.pin ? mp.pin[0] : (mp.parent && MAP[mp.parent] && MAP[mp.parent].pin ? MAP[mp.parent].pin[0] : '');
        if (reg !== st.region) return false;
      }
      if (st.kind && mp.kind !== st.kind) return false;
      if (st.secret === 'secret' && !mp.secret) return false;
      if (q && !matchesQuery(mp._q, q)) return false;
      return true;
    });

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🗺️ ${L('แผนที่โลก & ดันเจี้ยน', 'World Map & Locations')}</h1>
          <p>${L('คลิกหมุดภูมิภาคบนแผนที่เพื่อกรอง หรือคลิกที่การ์ดแผนที่เพื่อดูมอนสเตอร์ที่เกิด', 'Click region pins on the map to filter, or click any map card to inspect spawning monsters')}</p>
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns: 1.25fr 1fr; align-items:start">
        <div class="panel">
          <h2 class="panel__title">
            <span>🌍 ${L('แผนที่โลก Night Camp (5 ภูมิภาค)', 'Night Camp World Map (5 Regions)')}</span>
            ${st.region ? `<button type="button" class="btn" id="clearReg">${L('แสดงทั้งหมด', 'Show All Regions')}</button>` : ''}
          </h2>
          <div class="world-map-wrap">
            <img src="assets/map.webp" alt="World Map">
            ${regions.map((r) => `
              <button type="button" class="map-pin ${st.region === r.id ? 'is-on' : ''}" data-reg="${esc(r.id)}" style="left:${r.over[0]}%;top:${r.over[1]}%">
                📍 ${esc(tr(r.n))}
              </button>`).join('')}
          </div>
        </div>

        <div class="panel">
          <h2 class="panel__title"><span>🧭 ${L('สรุปภูมิภาค', 'Regions Directory')}</span></h2>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${regions.map((r) => {
              const cnt = (W.maps || []).filter((m) => m.pin && m.pin[0] === r.id).length;
              return `<button type="button" class="chip-link" style="justify-content:space-between;width:100%;padding:10px 12px;${st.region === r.id ? 'border-color:var(--gold);' : ''}" data-reg="${esc(r.id)}">
                <span><strong>${esc(tr(r.n))}</strong> <span class="muted">(${esc(r.n)})</span></span>
                <span class="pill" style="--c:#f5b942">${cnt} ${L('แผนที่หลัก', 'maps')}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="mapQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อแผนที่ / โซน...', 'Search map or zone name...')}">
        <select class="select" id="mapKind">
          <option value="">${L('ทุกประเภทแผนที่', 'All Kinds')}</option>
          ${['field', 'dungeon', 'camp', 'safe'].map((k) => `<option value="${k}" ${st.kind === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
        </select>
        <select class="select" id="mapSecret">
          <option value="all" ${st.secret === 'all' ? 'selected' : ''}>${L('ทั้งหมด', 'All Maps')}</option>
          <option value="secret" ${st.secret === 'secret' ? 'selected' : ''}>${L('แผนที่ลับ (Secret)', 'Secret Only')}</option>
        </select>
      </div>

      <div class="card-grid">
        ${maps.map((mp) => {
          const regName = mp.pin && REG[mp.pin[0]] ? tr(REG[mp.pin[0]].n) : '';
          return `<article class="entity-card" data-open="map" data-id="${esc(mp.id)}">
            <div class="entity-card__head">
              <div style="flex:1">${nameHtml(mp.n)}</div>
              ${pill(mp.lv || '–', '#f5b942')}
            </div>
            <div class="entity-card__meta">
              ${pill(mp.kind || 'field', mp.kind === 'dungeon' ? '#8a4fe0' : mp.kind === 'camp' ? '#ff8f3f' : '#38c97a')}
              ${regName ? pill(regName, '#3f95ff') : ''}
              ${mp.secret ? pill('SECRET', '#f25c69') : ''}
              ${mp.parent && MAP[mp.parent] ? pill(`↳ ${tr(MAP[mp.parent].n)}`, '#6e6a86') : ''}
            </div>
            <div class="muted" style="font-size:12px">
              👾 ${(mp.mons || []).length} ${L('ชนิดมอนสเตอร์', 'monster types')}
              ${(mp.zones || []).length ? ` · 📌 ${mp.zones.slice(0, 2).map((z) => esc(tr(z))).join(', ')}` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>
    `;

    $('#mainView').querySelectorAll('[data-reg]').forEach((b) => b.addEventListener('click', () => {
      st.region = st.region === b.dataset.reg ? '' : b.dataset.reg;
      renderMaps();
    }));
    if ($('#clearReg')) $('#clearReg').addEventListener('click', () => { st.region = ''; renderMaps(); });
    $('#mapQ').addEventListener('input', (e) => {
      st.q = e.target.value;
      const pos = e.target.selectionStart;
      renderMaps();
      const inp = $('#mapQ'); if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
    });
    $('#mapKind').addEventListener('change', (e) => { st.kind = e.target.value; renderMaps(); });
    $('#mapSecret').addEventListener('change', (e) => { st.secret = e.target.value; renderMaps(); });
  }

  // ------------------------------------------------------------------ VIEW 7: DROPS & MATERIALS
  function renderDrops() {
    const st = state.drops;
    if (st.tab === 'materials') {
      renderMaterialsSubtab();
      return;
    }

    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);
    const minR = numOrNull(st.minRate);
    const minP = numOrNull(st.minPrice);
    const maxP = numOrNull(st.maxPrice);

    let list = FLAT_DROPS.filter((d) => {
      if (st.dtype !== 'all' && d.dtype !== st.dtype) return false;
      if (st.monType === 'boss' && !d.mon.boss) return false;
      if (st.monType === 'normal' && d.mon.boss) return false;
      if (st.el && (d.mon.el || 'neutral') !== st.el) return false;
      if (st.map && !(d.maps || []).includes(st.map)) return false;
      if (minLv != null || maxLv != null) {
        if (!hasSpawnInLvRange(d.mon, d.maps, st.map, minLv, maxLv)) return false;
      }
      if (minR != null && d.ratePct <= minR) return false;
      if (minP != null && (d.price == null || d.price < minP)) return false;
      if (maxP != null && (d.price == null || d.price > maxP)) return false;
      if (q && !matchesQuery(d._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (st.sort === 'ev') return ((a.ev ?? -1) - (b.ev ?? -1)) * st.dir;
      if (st.sort === 'price') return ((a.price ?? -1) - (b.price ?? -1)) * st.dir;
      if (st.sort === 'rate') return (a.ratePct - b.ratePct) * st.dir;
      if (st.sort === 'lv') {
        const ra = getDropLvRange(a.mon, a.maps, st.map, minLv, maxLv);
        const rb = getDropLvRange(b.mon, b.maps, st.map, minLv, maxLv);
        return ((st.dir > 0 ? ra.min : ra.max) - (st.dir > 0 ? rb.min : rb.max)) * st.dir;
      }
      if (st.sort === 'hp') return ((a.mon.hp || 0) - (b.mon.hp || 0)) * st.dir;
      return tr(a.targetName).localeCompare(tr(b.targetName)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const slice = list.slice(st.page * PER, st.page * PER + PER);
    const elOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>💎 ${L('ค้นหาดรอป & สารบัญวัตถุดิบ', 'Drop Finder & Materials')}</h1>
          <p>${L('ค้นหาไอเทม วัตถุดิบ การ์ด หรือรูนที่ดรอปจากมอนสเตอร์ พร้อมตัวกรองแมพ ธาตุ เลเวล % ดรอป และราคา', 'Search across ' + fmt(FLAT_DROPS.length) + ' drops — filter by map, element, monster level, drop rate %, and price')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn is-on" data-dtab="drops">${L('ตารางดรอปทั้งหมด', 'Drop Finder')} (${fmt(FLAT_DROPS.length)})</button>
        <button type="button" class="tab-btn" data-dtab="materials">${L('สารบัญวัตถุดิบ', 'Materials')} (${fmt((W.materials || []).length)})</button>
        <button type="button" class="tab-btn" data-view="highdrops">🏆 ${L('ของดรอปแพง + เรทสูง', 'High-Value High-Rate Drops')} (${fmt(HIGH_DROPS_BADGE)})</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="dropQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาไอเทม / การ์ด / วัตถุดิบ / มอนสเตอร์ / แมพ...', 'Search item, card, mat, monster, map...')}">
        <select class="select" id="dropType">
          <option value="all" ${st.dtype === 'all' ? 'selected' : ''}>${L('ทุกประเภทดรอป', 'All Drop Types')}</option>
          <option value="item" ${st.dtype === 'item' ? 'selected' : ''}>${L('ไอเทมสวมใส่/อาวุธ', 'Items / Gear')}</option>
          <option value="material" ${st.dtype === 'material' ? 'selected' : ''}>${L('วัตถุดิบ', 'Materials')}</option>
          <option value="card" ${st.dtype === 'card' ? 'selected' : ''}>${L('การ์ดมอนสเตอร์', 'Monster Cards')}</option>
          <option value="rune" ${st.dtype === 'rune' ? 'selected' : ''}>${L('รูน', 'Runes')}</option>
        </select>
        <select class="select" id="dropEl"><option value="">${L('ทุกธาตุ', 'All Elements')}</option>${elOpts}</select>
        <select class="select" id="dropMap"><option value="">${L('ทุกแมพ', 'All Maps')}</option>${mapOptionsHtml(st.map)}</select>
        <select class="select" id="dropMonT">
          <option value="all" ${st.monType === 'all' ? 'selected' : ''}>${L('มอน: ทั้งหมด', 'Mon: All')}</option>
          <option value="normal" ${st.monType === 'normal' ? 'selected' : ''}>${L('เฉพาะมอนทั่วไป', 'Normal Only')}</option>
          <option value="boss" ${st.monType === 'boss' ? 'selected' : ''}>${L('เฉพาะบอส', 'Boss Only')}</option>
        </select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="dropMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="dropMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">${L('เรท >', 'Rate >')}</span>
          <input class="input" id="dropMinR" type="text" inputmode="decimal" placeholder="%" value="${esc(st.minRate)}">
        </div>
        <div class="field-group">
          <span class="field-group__lbl">💰</span>
          <input class="input" id="dropMinP" type="text" inputmode="decimal" placeholder="Min" value="${esc(st.minPrice)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="dropMaxP" type="text" inputmode="decimal" placeholder="Max" value="${esc(st.maxPrice)}">
        </div>
        <select class="select" id="dropSort">
          <option value="rate" ${st.sort === 'rate' ? 'selected' : ''}>Sort: Rate %</option>
          <option value="ev" ${st.sort === 'ev' ? 'selected' : ''}>Sort: EV (เฉลี่ย/ตัว)</option>
          <option value="price" ${st.sort === 'price' ? 'selected' : ''}>Sort: Price (ราคา)</option>
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Monster Lv</option>
          <option value="hp" ${st.sort === 'hp' ? 'selected' : ''}>Sort: HP</option>
          <option value="name" ${st.sort === 'name' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="dropDir">${st.dir > 0 ? '▲' : '▼'}</button>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(list.length)}</strong> / ${fmt(FLAT_DROPS.length)} ${L('รายการดรอป', 'drops')}</span>
          ${(st.q || st.dtype !== 'all' || st.monType !== 'all' || st.el || st.map || st.minLv || st.maxLv || st.minRate || st.minPrice || st.maxPrice) ? `<button type="button" class="btn btn--ghost" id="dropReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${L('ป้ายสีส้ม Lv X+ = มอนตัวนั้นต้องมีเลเวลถึงเกณฑ์ถึงจะดรอปชิ้นนี้', 'Orange Lv X+ tag = monster spawn must reach that level to drop this gear')}</span>
      </div>

      ${noDropHintHtml(st.q)}
      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('ของที่ดรอป', 'Drop Target')}</th>
          <th>${L('ประเภท', 'Type')}</th>
          <th>${L('มอนสเตอร์', 'Monster')}</th>
          <th>Lv</th>
          <th>${L('แมพ', 'Map')}</th>
          <th style="text-align:right">${L('ราคา', 'Price')}</th>
          <th style="text-align:right">${L('โอกาสดรอป', 'Drop Rate')}</th>
          <th style="text-align:right">${L('เฉลี่ย/ตัว', 'EV/Kill')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((d) => {
            const icon = d.dtype === 'item' ? itemSprite(IT[d.targetId], 32)
              : d.dtype === 'material' ? atlasImg('mats', d.targetId, 32)
              : d.dtype === 'card' ? atlasImg('mats', d.cardMatId, 32)
              : atlasImg('mats', `bl_rune_${d.targetId}_1`, 32);
            const openKind = d.dtype === 'item' ? 'item' : d.dtype === 'material' ? 'mat' : d.dtype === 'card' ? 'card' : 'rune';
            const typeColor = d.dtype === 'item' ? '#3f95ff' : d.dtype === 'material' ? '#38c97a' : d.dtype === 'card' ? '#f5b942' : '#9a5cf0';
            const lvRange = getDropLvRange(d.mon, d.maps, st.map, minLv, maxLv);
            const mapChips = renderMapLvChips(lvRange.entries, 2);
            return `<tr>
              <td><div class="name-cell" style="cursor:pointer" data-open="${openKind}" data-id="${esc(d.targetId)}">${icon}<div>${nameHtml(d.targetName)}${d.gateLv ? pill(`Lv ${d.gateLv}+`, '#ff8f3f') : ''}${newTag(d.dtype === 'item' ? 'items' : d.dtype === 'rune' ? 'runes' : d.dtype === 'card' ? 'cards' : 'materials', d.targetId)}</div></div></td>
              <td>${pill(d.dtype.toUpperCase(), typeColor)}</td>
              <td><div class="name-cell" style="cursor:pointer" data-open="monster" data-id="${esc(d.mon.id)}">${monSprite(d.mon, 32)}<div>${nameHtml(d.mon.n)}${d.mon.boss ? pill('BOSS', '#f25c69') : ''}${updTag(d.mon.id)} ${elIcon(d.mon.el, 13)}</div></div></td>
              <td class="num">${esc(lvRange.label)}</td>
              <td><div style="display:flex;gap:4px;flex-wrap:wrap">${mapChips}</div></td>
              <td class="num" style="text-align:right">${fmtCoin(d.price)}</td>
              <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmtPct(d.ratePct)}</td>
              <td class="num" style="text-align:right;color:var(--green);font-weight:700">${fmtCoin(d.ev)}</td>
            </tr>`;
          }).join('') || `<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">${L('ไม่พบรายการที่ตรงเงื่อนไข', 'No matching drops')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-dpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-dtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.dtab; renderDrops(); }));
    $('#dropQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; keepFocus('#dropQ', renderDrops); });
    $('#dropMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.page = 0; keepFocus('#dropMinLv', renderDrops); });
    $('#dropMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.page = 0; keepFocus('#dropMaxLv', renderDrops); });
    $('#dropMinR').addEventListener('input', (e) => { st.minRate = e.target.value; st.page = 0; keepFocus('#dropMinR', renderDrops); });
    $('#dropMinP').addEventListener('input', (e) => { st.minPrice = e.target.value; st.page = 0; keepFocus('#dropMinP', renderDrops); });
    $('#dropMaxP').addEventListener('input', (e) => { st.maxPrice = e.target.value; st.page = 0; keepFocus('#dropMaxP', renderDrops); });
    $('#dropType').addEventListener('change', (e) => { st.dtype = e.target.value; st.page = 0; renderDrops(); });
    $('#dropEl').addEventListener('change', (e) => { st.el = e.target.value; st.page = 0; renderDrops(); });
    $('#dropMap').addEventListener('change', (e) => { st.map = e.target.value; st.page = 0; renderDrops(); });
    $('#dropMonT').addEventListener('change', (e) => { st.monType = e.target.value; st.page = 0; renderDrops(); });
    $('#dropSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderDrops(); });
    $('#dropDir').addEventListener('click', () => { st.dir = -st.dir; renderDrops(); });
    if ($('#dropReset')) $('#dropReset').addEventListener('click', () => { Object.assign(st, { q: '', dtype: 'all', monType: 'all', el: '', map: '', minLv: '', maxLv: '', minRate: '', minPrice: '', maxPrice: '', page: 0 }); renderDrops(); });
    $('#mainView').querySelectorAll('[data-dpage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderDrops(); }));
  }

  function renderMaterialsSubtab() {
    const st = state.drops;
    const q = norm(st.matQ);
    const minP = numOrNull(st.matMinPrice);
    const maxP = numOrNull(st.matMaxPrice);

    let list = (W.materials || []).filter((mat) => {
      const mp = matSellPrice(mat) ?? 0;
      if (st.matFilter === 'rare' && !mat.rare) return false;
      if (st.matFilter === 'life' && !mat.life) return false;
      if (minP != null && mp < minP) return false;
      if (maxP != null && mp > maxP) return false;
      if (q && !matchesQuery(mat._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (st.matSort === 'p') return ((matSellPrice(a) || 0) - (matSellPrice(b) || 0)) * st.matDir;
      if (st.matSort === 'droppers') return ((MAT_DROPPERS[a.id] || []).length - (MAT_DROPPERS[b.id] || []).length) * st.matDir;
      return tr(a.n).localeCompare(tr(b.n)) * st.matDir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.matPage = Math.min(st.matPage, pages - 1);
    const slice = list.slice(st.matPage * PER, st.matPage * PER + PER);

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🧱 ${L('สารบัญวัตถุดิบทั้งหมด', 'Materials Directory')}</h1>
          <p>${L(fmt((W.materials || []).length) + ' วัตถุดิบและของคราฟต์ กรองตามราคาหรือประเภทแล้วคลิกเพื่อดูมอนสเตอร์ที่ดรอป', fmt((W.materials || []).length) + ' materials — filter by price/type and click to see drop sources')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn" data-dtab="drops">${L('ตารางดรอปทั้งหมด', 'Drop Finder')} (${fmt(FLAT_DROPS.length)})</button>
        <button type="button" class="tab-btn is-on" data-dtab="materials">${L('สารบัญวัตถุดิบ', 'Materials')} (${fmt((W.materials || []).length)})</button>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="matQ" type="search" value="${esc(st.matQ)}" placeholder="${L('ค้นหาชื่อวัตถุดิบ / คำอธิบาย...', 'Search material name or description...')}">
        <select class="select" id="matFilter">
          <option value="all" ${st.matFilter === 'all' ? 'selected' : ''}>${L('ทั้งหมด', 'All Materials')}</option>
          <option value="rare" ${st.matFilter === 'rare' ? 'selected' : ''}>${L('หายาก (Rare)', 'Rare Only')}</option>
          <option value="life" ${st.matFilter === 'life' ? 'selected' : ''}>${L('จากสกิลชีวิต (Life)', 'Life Skills Only')}</option>
        </select>
        <div class="field-group">
          <span class="field-group__lbl">💰</span>
          <input class="input" id="matMinP" type="text" inputmode="decimal" placeholder="Min" value="${esc(st.matMinPrice)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="matMaxP" type="text" inputmode="decimal" placeholder="Max" value="${esc(st.matMaxPrice)}">
        </div>
        <select class="select" id="matSort">
          <option value="p" ${st.matSort === 'p' ? 'selected' : ''}>Sort: Price (ราคา)</option>
          <option value="droppers" ${st.matSort === 'droppers' ? 'selected' : ''}>Sort: Droppers</option>
          <option value="n" ${st.matSort === 'n' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="matDir">${st.matDir > 0 ? '▲' : '▼'}</button>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('วัตถุดิบ', 'Material')}</th>
          <th>${L('ประเภท', 'Tags')}</th>
          <th style="text-align:right">${L('ราคาขาย', 'Price')}</th>
          <th>${L('แหล่งที่มา', 'From')}</th>
          <th style="text-align:right">${L('ดรอปจาก', 'Droppers')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((m) => `<tr data-open="mat" data-id="${esc(m.id)}">
            <td><div class="name-cell"><span class="sprite-box">${atlasImg('mats', m.id, 32)}</span><div>${nameHtml(m.n)}${newTag('materials', m.id)}</div></div></td>
            <td><div style="display:flex;gap:4px">${m.rare ? pill('RARE', '#f5b942') : ''}${m.life ? pill('LIFE', '#38c97a') : ''}${!m.rare && !m.life ? '<span class="muted">Common</span>' : ''}</div></td>
            <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmtCoin(matSellPrice(m))}</td>
            <td class="muted">${esc(matFromText(m))}</td>
            <td class="num" style="text-align:right">${(MAT_DROPPERS[m.id] || []).length || '–'}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.matPage, 'data-mtpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-dtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.dtab; renderDrops(); }));
    $('#matQ').addEventListener('input', (e) => { st.matQ = e.target.value; st.matPage = 0; keepFocus('#matQ', renderMaterialsSubtab); });
    $('#matMinP').addEventListener('input', (e) => { st.matMinPrice = e.target.value; st.matPage = 0; keepFocus('#matMinP', renderMaterialsSubtab); });
    $('#matMaxP').addEventListener('input', (e) => { st.matMaxPrice = e.target.value; st.matPage = 0; keepFocus('#matMaxP', renderMaterialsSubtab); });
    $('#matFilter').addEventListener('change', (e) => { st.matFilter = e.target.value; st.matPage = 0; renderMaterialsSubtab(); });
    $('#matSort').addEventListener('change', (e) => { st.matSort = e.target.value; st.matPage = 0; renderMaterialsSubtab(); });
    $('#matDir').addEventListener('click', () => { st.matDir = -st.matDir; renderMaterialsSubtab(); });
    $('#mainView').querySelectorAll('[data-mtpage]').forEach((b) => b.addEventListener('click', () => { st.matPage = Number(b.dataset.page); renderMaterialsSubtab(); }));
  }

  // ------------------------------------------------------------------ VIEW: CARDS
  function renderCards() {
    const st = state.cards;
    const q = norm(st.q);
    const minLv = numOrNull(st.minLv);
    const maxLv = numOrNull(st.maxLv);

    let list = CARDS_LIST.filter((c) => {
      if (st.kind === 'boss' && !c.boss) return false;
      if (st.kind === 'normal' && c.boss) return false;
      if (st.el && c.el !== st.el) return false;
      if (st.map && !(c.maps || []).includes(st.map)) return false;
      if (minLv != null || maxLv != null) {
        if (c.mon) {
          if (!hasSpawnInLvRange(c.mon, c.maps, st.map, minLv, maxLv)) return false;
        } else if (!rangeMatchesLv(c.lv, c.lv, minLv, maxLv)) {
          return false;
        }
      }
      if (q && !matchesQuery(c._q, q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (st.sort === 'price') return (a.stallPrice - b.stallPrice) * st.dir;
      if (st.sort === 'lv') {
        const ra = a.mon ? getDropLvRange(a.mon, a.maps, st.map, minLv, maxLv) : { min: a.lv, max: a.lv };
        const rb = b.mon ? getDropLvRange(b.mon, b.maps, st.map, minLv, maxLv) : { min: b.lv, max: b.lv };
        return ((st.dir > 0 ? ra.min : ra.max) - (st.dir > 0 ? rb.min : rb.max)) * st.dir;
      }
      return tr(a.cardName).localeCompare(tr(b.cardName)) * st.dir;
    });

    const PER = 60;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const slice = list.slice(st.page * PER, st.page * PER + PER);
    const elOpts = Object.entries(W.elements || {}).map(([k, v]) => `<option value="${k}" ${st.el === k ? 'selected' : ''}>${esc(tr(v))}</option>`).join('');

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🃏 ${L('การ์ดมอนสเตอร์ (Lore Art Cards)', 'Monster Cards (Lore Art Cards)')}</h1>
          <p>${L(`การ์ดทั้งหมด ${CARDS_LIST.length} ใบ ดรอป ${fmtPct(CARD_RATE_PCT)} จากมอนสเตอร์ — ตั้งร้านขายแนะนำ ${fmt(CARD_CFG.price || 500)}c (ทั่วไป) / ${fmt(CARD_CFG.priceBoss || 5000)}c (บอส)`, `${CARDS_LIST.length} Monster Art Cards · ${fmtPct(CARD_RATE_PCT)} drop rate · Suggested stall price: ${fmt(CARD_CFG.price || 500)}c (normal) / ${fmt(CARD_CFG.priceBoss || 5000)}c (boss)`)}</p>
        </div>
      </div>

      <div class="tabs">
        ${[['all', L('ทั้งหมด', 'All Cards') + ` (${CARDS_LIST.length})`], ['boss', L('การ์ดบอส 5,000c', 'Boss Cards (5,000c)') + ` (${CARDS_LIST.filter((c) => c.boss).length})`], ['normal', L('การ์ดทั่วไป 500c', 'Normal Cards (500c)') + ` (${CARDS_LIST.filter((c) => !c.boss).length})`]].map(([k, lbl]) =>
          `<button type="button" class="tab-btn ${st.kind === k ? 'is-on' : ''}" data-ckind="${k}">${esc(lbl)}</button>`
        ).join('')}
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="cardQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อการ์ด / มอนสเตอร์ / สกิล / พาสซีฟ / แมพ...', 'Search card, monster, art, passive, map...')}">
        <select class="select" id="cardEl"><option value="">${L('ทุกธาตุ', 'All Elements')}</option>${elOpts}</select>
        <select class="select" id="cardMap"><option value="">${L('ทุกแมพ', 'All Maps')}</option>${mapOptionsHtml(st.map)}</select>
        <div class="field-group">
          <span class="field-group__lbl">Lv</span>
          <input class="input" id="cardMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.minLv)}">
          <span class="field-group__sep">–</span>
          <input class="input" id="cardMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.maxLv)}">
        </div>
        <select class="select" id="cardSort">
          <option value="price" ${st.sort === 'price' ? 'selected' : ''}>Sort: ${L('ราคาตั้งร้าน', 'Stall Price')}</option>
          <option value="lv" ${st.sort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
          <option value="name" ${st.sort === 'name' ? 'selected' : ''}>Sort: Name</option>
        </select>
        <button type="button" class="btn" id="cardDir">${st.dir > 0 ? '▲ ASC' : '▼ DESC'}</button>
      </div>

      <div class="filter-summary">
        <div class="filter-summary__left">
          <span>${L('พบ', 'Showing')} <strong class="num" style="color:var(--gold)">${fmt(list.length)}</strong> / ${fmt(CARDS_LIST.length)} ${L('ใบ', 'cards')}</span>
          ${(st.q || st.kind !== 'all' || st.el || st.map || st.minLv || st.maxLv) ? `<button type="button" class="btn btn--ghost" id="cardReset">↺ ${L('ล้างตัวกรอง', 'Reset Filters')}</button>` : ''}
        </div>
        <span>💡 ${L('คลิกชื่อการ์ดเพื่อดูท่า Lore Art, พาสซีฟ (ติดตัวตลอด/โอกาสติด) และร่างอีลิตที่ดรอป', 'Click any card for Lore Art, Always/Chance passives & elite droppers')}</span>
      </div>

      <div class="table-wrap"><table class="data-table">
        <thead><tr>
          <th>${L('การ์ด & ท่า Lore Art', 'Card & Lore Art')}</th>
          <th>${L('มอนสเตอร์', 'Monster')}</th>
          <th>Lv</th>
          <th>${L('ธาตุ', 'Element')}</th>
          <th>${L('แมพที่ดรอป', 'Maps')}</th>
          <th>${L('พาสซีฟ', 'Passives')}</th>
          <th style="text-align:right">${L('โอกาส', 'Rate')}</th>
          <th style="text-align:right">${L('ราคาตั้งร้าน', 'Stall Price')}</th>
        </tr></thead>
        <tbody>
          ${slice.map((c) => {
            const lvRange = c.mon ? getDropLvRange(c.mon, c.maps, st.map, minLv, maxLv) : null;
            const mapChips = lvRange ? renderMapLvChips(lvRange.entries, 2) : ((c.maps || []).slice(0, 2).map((mp) => `<button type="button" class="chip-link" style="padding:2px 7px;font-size:11.5px" data-open="map" data-id="${esc(mp)}">${esc(MAP[mp] ? tr(MAP[mp].n) : mp)}</button>`).join(' ') || '<span class="muted">–</span>');
            return `<tr>
              <td><div class="name-cell" style="cursor:pointer" data-open="card" data-id="${esc(c.id)}"><span class="sprite-box">${atlasImg('mats', c.cardId, 34)}</span><div>${nameHtml(c.cardName, tr(c.artName))}</div></div></td>
              <td>${c.mon ? `<div class="name-cell" style="cursor:pointer" data-open="monster" data-id="${esc(c.mon.id)}">${monSprite(c.mon, 30)}<div>${esc(tr(c.monName))} ${c.boss ? pill('BOSS', '#f25c69') : ''}</div></div>` : esc(tr(c.monName))}</td>
              <td class="num">${lvRange ? esc(lvRange.label) : c.lv}</td>
              <td>${elPill(c.el)}</td>
              <td><div style="display:flex;gap:4px;flex-wrap:wrap">${mapChips}</div></td>
              <td><div class="stat-chips">${c.passives.map((p) => `<span class="stat-chip">${esc(tr(p))}</span>`).join('') || '<span class="muted">–</span>'}</div></td>
              <td class="num" style="text-align:right">${fmtPct(c.ratePct)}</td>
              <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmtCoin(c.stallPrice)}</td>
            </tr>`;
          }).join('') || `<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">${L('ไม่พบการ์ดที่ตรงเงื่อนไข', 'No matching cards')}</td></tr>`}
        </tbody>
      </table></div>
      ${renderPager(list.length, PER, st.page, 'data-cpage="1"')}
    `;

    $('#mainView').querySelectorAll('[data-ckind]').forEach((b) => b.addEventListener('click', () => { st.kind = b.dataset.ckind; st.page = 0; renderCards(); }));
    $('#cardQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; keepFocus('#cardQ', renderCards); });
    $('#cardMinLv').addEventListener('input', (e) => { st.minLv = e.target.value; st.page = 0; keepFocus('#cardMinLv', renderCards); });
    $('#cardMaxLv').addEventListener('input', (e) => { st.maxLv = e.target.value; st.page = 0; keepFocus('#cardMaxLv', renderCards); });
    $('#cardEl').addEventListener('change', (e) => { st.el = e.target.value; st.page = 0; renderCards(); });
    $('#cardMap').addEventListener('change', (e) => { st.map = e.target.value; st.page = 0; renderCards(); });
    $('#cardSort').addEventListener('change', (e) => { st.sort = e.target.value; st.page = 0; renderCards(); });
    $('#cardDir').addEventListener('click', () => { st.dir = -st.dir; renderCards(); });
    if ($('#cardReset')) $('#cardReset').addEventListener('click', () => { Object.assign(st, { q: '', kind: 'all', el: '', map: '', minLv: '', maxLv: '', page: 0 }); renderCards(); });
    $('#mainView').querySelectorAll('[data-cpage]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); renderCards(); }));
  }

  // ------------------------------------------------------------------ VIEW 8: RUNES, RELICS, KEYSTONES
  function renderRunes() {
    const st = state.runes;
    const q = norm(st.q);
    const runeEntries = RUNES_LIST.filter((r) => {
      if (st.kind && r.kind !== st.kind) return false;
      if (st.on && r.on !== st.on) return false;
      if (q && !matchesQuery(r._q, q)) return false;
      return true;
    });
    const relics = RELICS_LIST.filter((rel) => !q || matchesQuery(rel._q, q));
    const keystones = KEYSTONES_LIST.filter((ks) => !q || matchesQuery(ks._q, q));
    const onSet = Array.from(new Set(Object.values(RUNES).map((r) => r.on).filter(Boolean)));
    const kindSet = Array.from(new Set(Object.values(RUNES).map((r) => r.kind).filter(Boolean)));

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🔮 ${L('รูน, เรลิก & คีย์สโตน', 'Runes, Relics & Keystones')}</h1>
          <p>${L('รายละเอียดรูนทั้ง 3 ระดับ ราคาผสม มอนสเตอร์ที่ดรอป รวมถึงเรลิกและคีย์สโตน Season 2', 'All ' + Object.keys(RUNES).length + ' runes across Tiers 1–3, merge prices, monster droppers, 10 relics, and 4 keystone branches')}</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn ${st.tab === 'runes' ? 'is-on' : ''}" data-rtab="runes">${L('รูน', 'Runes')} (${RUNES_LIST.length})</button>
        <button type="button" class="tab-btn ${st.tab === 'relics' ? 'is-on' : ''}" data-rtab="relics">${L('เรลิก', 'Relics')} (${RELICS_LIST.length})</button>
        <button type="button" class="tab-btn ${st.tab === 'keystones' ? 'is-on' : ''}" data-rtab="keystones">${L('คีย์สโตน', 'Keystones')} (${KEYSTONES_LIST.length})</button>
      </div>

      <div class="help-strip">
        <span>🔮 ${L('คลิกการ์ดรูนเพื่อดูแมพฟาร์มที่คุ้มสุด (จัดกลุ่มตามแมพ + เรียงตามเรตดรอป) · ช่องตีปกติเปิดที่ Lv 40 / 70 / 90', 'Click any rune card to see best farming maps grouped by drop rate · Basic-attack slots unlock at Lv 40 / 70 / 90')}</span>
      </div>

      <div class="filter-bar">
        <input class="input input--search" id="runeQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหารูน / เรลิก / คีย์สโตน / เอฟเฟกต์ / มอนที่ดรอป...', 'Search rune, relic, keystone, effect, dropper...')}">
        ${st.tab === 'runes' ? `
          <select class="select" id="runeKind"><option value="">${L('ทุกหมวด', 'All Kinds')}</option>${kindSet.map((k) => `<option value="${esc(k)}" ${st.kind === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
          <select class="select" id="runeOn"><option value="">${L('ทุกเงื่อนไข (On)', 'All Triggers')}</option>${onSet.map((k) => `<option value="${esc(k)}" ${st.on === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        ` : ''}
      </div>

      ${st.tab === 'runes' ? `
        <div class="card-grid">
          ${runeEntries.map((r) => {
            const droppers = RUNE_DROPPERS[r.id] || [];
            const mapCount = RUNE_MAP_COUNTS[r.id] || 0;
            const isSpell = !!SPELL_ELS_BY_RUNE[r.id];
            return `<article class="entity-card" data-open="rune" data-id="${esc(r.id)}">
              <div class="entity-card__head">
                ${atlasImg('mats', `bl_rune_${r.id}_1`, 38)}
                <div style="flex:1">${nameHtml(r.n)}${newTag('runes', r.id)}</div>
                <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
                  ${pill(r.kind || 'rune', '#9a5cf0')}
                  ${r.on ? pill(r.on, '#3f95ff') : ''}
                  ${r.el ? elPill(r.el) : ''}
                  ${isSpell ? pill(`Lv ${SPELL_CFG.lv || 70}+`, '#ff8f3f') : ''}
                </div>
              </div>
              <div style="font-size:12.5px;display:flex;flex-direction:column;gap:4px">
                ${(r.t || []).map((txt, idx) => `<div><strong style="color:var(--gold)">Lv ${idx + 1}:</strong> ${esc(tr(txt))}</div>`).join('')}
              </div>
              <div class="muted" style="font-size:12px">
                💰 ${(r.price || []).join(' / ')} · 👾 ${droppers.length} ${L('มอน', 'mons')} · 🗺️ ${mapCount} ${L('แมพ', 'maps')}
              </div>
            </article>`;
          }).join('') || `<div class="muted">${L('ไม่พบรูนที่ตรงเงื่อนไข', 'No matching runes')}</div>`}
        </div>` : st.tab === 'relics' ? `
        <div class="card-grid">
          ${relics.map((rel) => `
            <article class="entity-card" style="cursor:default">
              <div class="entity-card__head">
                ${elIcon(rel.el, 28)}
                <div style="flex:1">${nameHtml(rel.n)}</div>
                ${elPill(rel.el)}
              </div>
              <div style="font-size:12.5px">
                <div style="color:var(--green)">▲ <strong>${L('จุดเด่น:', 'Gain:')}</strong> ${esc(tr(rel.gain))}</div>
                <div style="color:var(--red);margin-top:6px">▼ <strong>${L('ข้อเสีย:', 'Price:')}</strong> ${esc(tr(rel.price))}</div>
              </div>
            </article>`).join('') || `<div class="muted">${L('ไม่พบเรลิกที่ตรงเงื่อนไข', 'No matching relics')}</div>`}
        </div>` : `
        <div class="card-grid">
          ${keystones.map((ks) => `
            <article class="entity-card" style="cursor:default">
              <div class="entity-card__head">
                <div style="flex:1">${nameHtml(ks.n)}</div>
                ${pill(ks.id.toUpperCase(), '#f5b942')}
              </div>
              <div style="font-size:12.5px;display:flex;flex-direction:column;gap:6px">
                <div><strong style="color:var(--text-2)">${L('โหนดย่อย:', 'Small Node:')}</strong> ${esc(tr(ks.small))}</div>
                <div style="color:var(--green)">▲ <strong>${L('คีย์สโตน:', 'Gain:')}</strong> ${esc(tr(ks.gain))}</div>
                <div style="color:var(--red)">▼ <strong>${L('ข้อแลกเปลี่ยน:', 'Price:')}</strong> ${esc(tr(ks.price))}</div>
              </div>
            </article>`).join('') || `<div class="muted">${L('ไม่พบคีย์สโตนที่ตรงเงื่อนไข', 'No matching keystones')}</div>`}
        </div>`}
    `;

    $('#mainView').querySelectorAll('[data-rtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.rtab; renderRunes(); }));
    if ($('#runeQ')) $('#runeQ').addEventListener('input', (e) => { st.q = e.target.value; keepFocus('#runeQ', renderRunes); });
    if ($('#runeKind')) $('#runeKind').addEventListener('change', (e) => { st.kind = e.target.value; renderRunes(); });
    if ($('#runeOn')) $('#runeOn').addEventListener('change', (e) => { st.on = e.target.value; renderRunes(); });
  }

  // ------------------------------------------------------------------ VIEW 9: QUESTS & LIFE SKILLS
  function renderQuests() {
    const st = state.quests;
    const chapters = Array.from(new Set((W.quests || []).map((q) => q.ch)));

    let contentHtml = '';
    if (st.tab === 'quests') {
      const q = norm(st.q);
      const list = (W.quests || []).filter((x) => {
        if (st.ch && x.ch !== st.ch) return false;
        if (q && !matchesQuery(x._q, q)) return false;
        return true;
      });
      contentHtml = `
        <div class="filter-bar">
          <input class="input input--search" id="qQ" type="search" value="${esc(st.q)}" placeholder="${L('ค้นหาชื่อเควสต์ / เป้าหมาย / บท...', 'Search quest title, chapter, objective...')}">
          <select class="select" id="qCh">
            <option value="">${L('ทุกบท (All Chapters)', 'All Chapters')}</option>
            ${chapters.map((c) => `<option value="${esc(c)}" ${st.ch === c ? 'selected' : ''}>${esc(tr(c))}</option>`).join('')}
          </select>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr>
            <th>ID</th>
            <th>${L('ชื่อเควสต์ & บท', 'Quest & Chapter')}</th>
            <th>Lv</th>
            <th>${L('สถานที่', 'Map')}</th>
            <th style="text-align:right">${L('เหรียญ', 'Coins')}</th>
            <th>${L('เป้าหมาย', 'Objectives')}</th>
          </tr></thead>
          <tbody>
            ${list.map((item) => `<tr>
              <td class="num"><strong>${esc(item.id)}</strong></td>
              <td>${nameHtml(item.t, tr(item.ch))}</td>
              <td class="num">${item.lv ?? 1}</td>
              <td>${esc(tr(item.map || '–'))}</td>
              <td class="num" style="text-align:right;color:var(--gold)">${fmt(item.coins)}</td>
              <td style="font-size:12.5px;color:var(--text-1)">${(item.obj || []).map((o) => `• ${esc(tr(o))}`).join('<br>')}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>`;
    } else if (st.tab === 'life') {
      const tables = W.lifeTables || {};
      const tKeys = Object.keys(tables);
      const rawRows = st.lifeTab === 'crops'
        ? [...(tables.crops || []), ...Object.entries(S2.farm || {}).map(([id, v]) => ({ id, ...v }))]
        : (tables[st.lifeTab] || []);
      const lq = norm(st.lifeQ);
      const minLv = numOrNull(st.lifeMinLv);
      const maxLv = numOrNull(st.lifeMaxLv);
      const minP = numOrNull(st.lifeMinPrice);
      const maxP = numOrNull(st.lifeMaxPrice);

      const resolvePrice = (r) => {
        if (r.price != null) return Number(r.price);
        if (r.mat && MAT[r.mat] && MAT[r.mat].p != null) return Number(MAT[r.mat].p);
        if (MAT[r.id] && MAT[r.id].p != null) return Number(MAT[r.id].p);
        if (r.coins != null) return Number(r.coins);
        return 0;
      };

      const curRows = rawRows.map((r) => {
        const wObj = r.when != null ? WHEN_LABELS[r.when] : null;
        const matInfo = r.mat && MAT[r.mat];
        const ingNames = r.mats ? Object.keys(r.mats).map((mid) => [mid, MAT[mid] && MAT[mid].n]) : '';
        const rowQ = biText(r.id, r.n, r.waters, r.where, wObj && [wObj.th, wObj.en], r.rod ? `rod ${r.rod}` : '', r.tier ? `tier ${r.tier}` : '', r.buff, ingNames, matInfo && [matInfo.n, matInfo.d]);
        return { ...r, _price: resolvePrice(r), _q: rowQ };
      }).filter((r) => {
        if (minLv != null && (r.lv ?? 0) < minLv) return false;
        if (maxLv != null && (r.lv ?? 0) > maxLv) return false;
        if (minP != null && r._price < minP) return false;
        if (maxP != null && r._price > maxP) return false;
        if (st.lifeTab === 'fish' && st.lifeWhen !== 'all' && String(r.when || 0) !== st.lifeWhen) return false;
        if (lq && !matchesQuery(r._q, lq)) return false;
        return true;
      }).sort((a, b) => {
        let va = 0, vb = 0;
        if (st.lifeSort === 'price') { va = a._price; vb = b._price; }
        else if (st.lifeSort === 'lv') { va = a.lv || 0; vb = b.lv || 0; }
        else if (st.lifeSort === 'xp') { va = a.xp || 0; vb = b.xp || 0; }
        else { va = tr(a.n || a.id); vb = tr(b.n || b.id); }
        if (typeof va === 'number') return (va - vb) * st.lifeDir;
        return String(va).localeCompare(String(vb)) * st.lifeDir;
      });

      contentHtml = `
        <div class="card-grid" style="margin-bottom:18px">
          ${(W.life || []).map((lf) => `
            <article class="panel">
              <h2 class="panel__title"><span>🛠️ ${esc(tr(lf.n))}</span><span class="muted">${(lf.perks || []).length} perks</span></h2>
              <div style="font-size:12.5px;display:flex;flex-direction:column;gap:4px;margin-bottom:10px">
                ${(lf.perks || []).map(([lv, desc]) => `<div><strong style="color:var(--gold)">Lv ${lv}:</strong> ${esc(tr(desc))}</div>`).join('')}
              </div>
              <div style="font-size:12px;color:var(--text-2)">
                ${(lf.guide || []).slice(0, 5).map((g) => `• <strong>${esc(tr(g.n))}</strong> (Lv ${g.lv}) — ${esc(tr(g.where))}`).join('<br>')}
              </div>
            </article>`).join('')}
        </div>

        <div class="panel">
          <div class="panel__title">
            <span>📋 ${L('ตารางสกิลชีวิต', 'Life Skill Tables')} (${curRows.length})</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${tKeys.map((k) => `<button type="button" class="tab-btn ${st.lifeTab === k ? 'is-on' : ''}" data-ltab="${esc(k)}">${esc(k.toUpperCase())} (${k === 'crops' ? (tables[k].length + Object.keys(S2.farm || {}).length) : tables[k].length})</button>`).join('')}
            </div>
          </div>

          <div class="filter-bar">
            <input class="input input--search" id="lfQ" type="search" value="${esc(st.lifeQ)}" placeholder="${L('ค้นหาชื่อปลา / แร่ / ไม้ / พืช...', 'Search fish, ore, wood, crop...')}">
            <div class="field-group">
              <span class="field-group__lbl">Lv</span>
              <input class="input" id="lfMinLv" type="text" inputmode="numeric" placeholder="Min" value="${esc(st.lifeMinLv)}">
              <span class="field-group__sep">–</span>
              <input class="input" id="lfMaxLv" type="text" inputmode="numeric" placeholder="Max" value="${esc(st.lifeMaxLv)}">
            </div>
            <div class="field-group">
              <span class="field-group__lbl">💰</span>
              <input class="input" id="lfMinP" type="text" inputmode="decimal" placeholder="Min" value="${esc(st.lifeMinPrice)}">
              <span class="field-group__sep">–</span>
              <input class="input" id="lfMaxP" type="text" inputmode="decimal" placeholder="Max" value="${esc(st.lifeMaxPrice)}">
            </div>
            ${st.lifeTab === 'fish' ? `
              <select class="select" id="lfWhen">
                <option value="all" ${st.lifeWhen === 'all' ? 'selected' : ''}>${L('ทุกช่วงเวลา', 'Any When')}</option>
                <option value="0" ${st.lifeWhen === '0' ? 'selected' : ''}>${L('ตลอดวัน', 'Any time')}</option>
                <option value="1" ${st.lifeWhen === '1' ? 'selected' : ''}>${L('กลางคืน', 'Night')}</option>
                <option value="2" ${st.lifeWhen === '2' ? 'selected' : ''}>${L('กลางวัน', 'Day')}</option>
              </select>` : ''}
            <select class="select" id="lfSort">
              <option value="price" ${st.lifeSort === 'price' ? 'selected' : ''}>Sort: Price (ราคา)</option>
              <option value="lv" ${st.lifeSort === 'lv' ? 'selected' : ''}>Sort: Lv</option>
              <option value="xp" ${st.lifeSort === 'xp' ? 'selected' : ''}>Sort: EXP</option>
              <option value="name" ${st.lifeSort === 'name' ? 'selected' : ''}>Sort: Name</option>
            </select>
            <button type="button" class="btn" id="lfDir">${st.lifeDir > 0 ? '▲' : '▼'}</button>
          </div>

          <div class="table-wrap"><table class="data-table">
            <thead><tr>
              <th>${L('ชื่อ', 'Name')}</th>
              <th>Lv</th>
              <th>EXP</th>
              <th style="text-align:right">${L('ราคา', 'Price')}</th>
              <th>${L('รายละเอียด', 'Details')}</th>
            </tr></thead>
            <tbody>
              ${curRows.map((r) => {
                const iconId = r.mat || (st.lifeTab === 'fish' || st.lifeTab === 'dishes' ? r.id : '');
                const wLabel = st.lifeTab === 'fish' ? (WHEN_LABELS[r.when || 0] || WHEN_LABELS[0]) : null;
                const detailParts = [];
                if (r.pot) detailParts.push(`Pot ${r.pot}`);
                if (st.lifeTab === 'dishes' && r.coins) detailParts.push(`${L('ค่าปรุง', 'Fee')} ${fmtCoin(r.coins)}`);
                if (r.mins) detailParts.push(`${r.mins} min`);
                if (r.rod) detailParts.push(`Rod ${r.rod}`);
                if (wLabel) detailParts.push(L(wLabel.th, wLabel.en));
                if (r.waters) detailParts.push(r.waters.join(', '));
                if (r.tier) detailParts.push(`Tier ${r.tier}`);
                if (r.hits) detailParts.push(`${r.hits} hits`);
                if (r.where) detailParts.push(tr(r.where));
                return `<tr>
                  <td><div class="name-cell" ${iconId ? `style="cursor:pointer" data-open="mat" data-id="${esc(iconId)}"` : ''}>${iconId ? atlasImg('mats', iconId, 28) : ''}<div>${nameHtml(r.n || r.id)}</div></div></td>
                  <td class="num">${r.lv ?? '–'}</td>
                  <td class="num">${r.xp ?? '–'}</td>
                  <td class="num" style="text-align:right;color:var(--gold);font-weight:700">${fmtCoin(r._price)}</td>
                  <td class="muted" style="font-size:12px">${st.lifeTab === 'dishes' && r.buff ? `${formatBuff(r.buff)} · ` : ''}${esc(detailParts.join(' · ') || '–')}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>`;
    } else {
      const recipes = Object.values((S2.smelt && S2.smelt.recipes) || {});
      const floors = Object.entries((S2.mines && S2.mines.floors) || {});
      contentHtml = `
        <div class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>🔥 ${L('สูตรหลอมแร่ & คราฟต์ (Smelter)', 'Smelter Recipes')} (${recipes.length})</span></h2>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('ผลลัพธ์', 'Output')}</th><th>Lv</th><th>${L('วัตถุดิบที่ใช้', 'Ingredients')}</th><th style="text-align:right">${L('ค่าหลอม', 'Fee')}</th><th style="text-align:right">EXP</th></tr></thead>
            <tbody>
              ${recipes.map((rc) => {
                const outMat = MAT[rc.out];
                return `<tr>
                  <td><div class="name-cell">${atlasImg('mats', rc.out, 30)}<div>${nameHtml(outMat ? outMat.n : rc.out)}</div></div></td>
                  <td class="num">${rc.lv ?? 1}</td>
                  <td><div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${Object.entries(rc.in || {}).map(([mid, qty]) => {
                      const mm = MAT[mid];
                      return `<span class="chip-link" data-open="mat" data-id="${esc(mid)}">${atlasImg('mats', mid, 20)}<span>${esc(tr(mm ? mm.n : mid))} ×${qty}</span></span>`;
                    }).join('')}
                  </div></td>
                  <td class="num" style="text-align:right;color:var(--gold)">${fmt(rc.coins)}</td>
                  <td class="num" style="text-align:right">${fmt(rc.xp)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>

        <div class="panel">
          <h2 class="panel__title"><span>⛏️ ${L('ชั้นเหมืองแร่ (Mines)', 'Mine Floors')} (${floors.length})</span></h2>
          <div class="card-grid">
            ${floors.map(([fid, fl]) => `
              <article class="entity-card" style="cursor:default">
                <div class="entity-card__head">
                  <div style="flex:1">${nameHtml(fl.n)}</div>
                  ${pill(fl.mine || 'mine', '#ff8f3f')}
                </div>
                <div class="muted" style="font-size:12px">${esc(tr(fl.lv))}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${(fl.ores || []).map(([ore, qty, mid]) => `<span class="chip-link" data-open="mat" data-id="${esc(mid)}">${atlasImg('mats', mid, 20)}<span>${esc(ore)} (${qty})</span></span>`).join('')}
                </div>
              </article>`).join('')}
          </div>
        </div>`;
    }

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>📜 ${L('เควสต์, สกิลชีวิต & การหลอมแร่', 'Quests, Life Skills & Smelting')}</h1>
          <p>${L(`ภารกิจเนื้อเรื่อง ${(W.quests || []).length} เควสต์ อาชีพเสริม ${(W.life || []).length} สาย ตารางปลูกผัก/ตกปลา/ขุดแร่ และสูตรเตาหลอม ${SMELT_ANALYSIS.length} สูตร`, `${(W.quests || []).length} quests, ${(W.life || []).length} life professions, crops/fish/ore tables, and ${SMELT_ANALYSIS.length} smelter recipes`)}</p>
        </div>
      </div>
      <div class="tabs">
        <button type="button" class="tab-btn ${st.tab === 'quests' ? 'is-on' : ''}" data-qtab="quests">${L('เควสต์ทั้งหมด', 'Quests')} (${(W.quests || []).length})</button>
        <button type="button" class="tab-btn ${st.tab === 'life' ? 'is-on' : ''}" data-qtab="life">${L('สกิลชีวิต & ตาราง', 'Life Skills & Tables')}</button>
        <button type="button" class="tab-btn ${st.tab === 'smelt' ? 'is-on' : ''}" data-qtab="smelt">${L('เตาหลอม & เหมืองแร่', 'Smelter & Mines')}</button>
      </div>
      ${contentHtml}
    `;

    $('#mainView').querySelectorAll('[data-qtab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.qtab; renderQuests(); }));
    $('#mainView').querySelectorAll('[data-ltab]').forEach((b) => b.addEventListener('click', () => { st.lifeTab = b.dataset.ltab; renderQuests(); }));
    if ($('#qQ')) $('#qQ').addEventListener('input', (e) => {
      st.q = e.target.value;
      const pos = e.target.selectionStart;
      renderQuests();
      const inp = $('#qQ'); if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
    });
    if ($('#qCh')) $('#qCh').addEventListener('change', (e) => { st.ch = e.target.value; renderQuests(); });
    if ($('#lfQ')) $('#lfQ').addEventListener('input', (e) => { st.lifeQ = e.target.value; keepFocus('#lfQ', renderQuests); });
    if ($('#lfMinLv')) $('#lfMinLv').addEventListener('input', (e) => { st.lifeMinLv = e.target.value; keepFocus('#lfMinLv', renderQuests); });
    if ($('#lfMaxLv')) $('#lfMaxLv').addEventListener('input', (e) => { st.lifeMaxLv = e.target.value; keepFocus('#lfMaxLv', renderQuests); });
    if ($('#lfMinP')) $('#lfMinP').addEventListener('input', (e) => { st.lifeMinPrice = e.target.value; keepFocus('#lfMinP', renderQuests); });
    if ($('#lfMaxP')) $('#lfMaxP').addEventListener('input', (e) => { st.lifeMaxPrice = e.target.value; keepFocus('#lfMaxP', renderQuests); });
    if ($('#lfWhen')) $('#lfWhen').addEventListener('change', (e) => { st.lifeWhen = e.target.value; renderQuests(); });
    if ($('#lfSort')) $('#lfSort').addEventListener('change', (e) => { st.lifeSort = e.target.value; renderQuests(); });
    if ($('#lfDir')) $('#lfDir').addEventListener('click', () => { st.lifeDir = -st.lifeDir; renderQuests(); });
  }

  // ------------------------------------------------------------------ VIEW 10: SEASON 2, LORE & EXPORT
  function renderSeason2() {
    const st = state.s2;
    const patch = S2.patch || {};
    const posts = S2.posts || [];
    const mounts = (S2.mounts && S2.mounts.list) || [];
    const wings = (S2.wings && S2.wings.list) || [];
    const loreFam = Object.entries((S2.lore && S2.lore.fam) || {});
    const loreBoss = Object.entries((S2.lore && S2.lore.boss) || {});
    const monSk = Object.entries((S2.monSkills && S2.monSkills.sk) || {});
    const checkin = S2.checkin || [];
    const gacha = S2.gacha || {};
    const releases = S2.releases || [];
    const pets = (S2.pets && S2.pets.list) || [];
    const petPerks = (S2.pets && S2.pets.perks) || {};
    const polish = S2.polish || {};
    const elTable = S2.elTable || {};
    const reacts = S2.react || [];

    const dbFiles = [
      'metadata.json', 'items.json', 'sets.json', 'boss_sets.json', 'monsters.json',
      'maps.json', 'regions.json', 'jobs.json', 'skills.json', 'materials.json',
      'cards.json', 'drops.json', 'quests.json', 'runes_relics_keystones.json',
      'monster_skills_lore.json', 'life_smelt.json', 'mounts_wings_gacha.json', 'systems_season2.json'
    ];
    const csvFiles = [
      'items.csv', 'monsters.csv', 'maps.csv', 'jobs.csv', 'skills.csv',
      'materials.csv', 'cards.csv', 'drops.csv', 'quests.csv', 'runes.csv'
    ];

    let body = '';
    if (st.tab === 'patch') {
      const bm = S2.bloodMoon || {};
      body = `
        <div class="grid-2">
          <section class="panel">
            <h2 class="panel__title"><span>🌕 ${L('Blood Moon Night & กิจกรรมแผนที่', 'Blood Moon Night & Map Events')}</span></h2>
            <p style="color:var(--gold);font-weight:700">${esc(tr(bm.when || ''))}</p>
            <div class="kv-grid">
              ${Object.entries(bm.r || {}).map(([k, v]) => `<div class="kv-box"><div class="kv-box__k">${esc(k)}</div><div class="kv-box__v">${esc(String(v))}</div></div>`).join('')}
            </div>
          </section>
          <section class="panel">
            <h2 class="panel__title"><span>🎰 ${L('Gacha & เช็คอิน 28 วัน', 'Gacha & 28-Day Check-In')}</span></h2>
            <div class="kv-grid" style="margin-bottom:12px">
              <div class="kv-box"><div class="kv-box__k">Pity</div><div class="kv-box__v">${gacha.pity || '–'}</div></div>
              <div class="kv-box"><div class="kv-box__k">1 Pull / 10 Pull</div><div class="kv-box__v">${gacha.one || '–'} / ${gacha.ten || '–'}</div></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${checkin.slice(0, 14).map((c) => `<span class="stat-chip">D${c.day}: ${esc(tr(c.n))} ×${c.q}</span>`).join('')}
            </div>
          </section>
        </div>

        ${releases.length ? `
        <div class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>🚀 ${L('อัปเดตล่าสุด (Releases)', 'Recent Game Releases')} (${releases.length})</span></h2>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${releases.map((rel) => `
              <div class="kv-box" style="padding:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <strong style="color:var(--gold)">v${esc(rel.v)}</strong>
                  <span class="muted">${esc(rel.date || '')}</span>
                </div>
                <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--text-1)">
                  ${(rel.notes || []).map((ln) => `<li style="margin-bottom:4px">${esc(tr(ln))}</li>`).join('')}
                </ul>
              </div>`).join('')}
          </div>
        </div>` : ''}

        <div class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>📝 ${L('Patch Notes', 'Patch Notes')} · ${esc(patch.version || '')} (${esc(patch.date || '')})</span></h2>
          <div class="grid-2">
            ${Object.entries(patch.sections || {}).map(([sec, lines]) => `
              <div class="kv-box" style="padding:12px">
                <strong style="color:var(--gold)">${esc(tr(sec))}</strong>
                <ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px;color:var(--text-1)">
                  ${lines.slice(0, 10).map((ln) => `<li style="margin-bottom:4px">${esc(tr(ln).replace(/\*\*/g, ''))}</li>`).join('')}
                </ul>
              </div>`).join('')}
          </div>
        </div>

        <div class="card-grid">
          ${posts.map((p) => `
            <article class="panel">
              <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">
                ${pill(tr(p.tag || 'POST'), '#f5b942')}
                <span class="muted">${esc(p.date || '')}</span>
              </div>
              <h3 style="margin:0 0 8px">${esc(tr(p.title))}</h3>
              <div style="font-size:12.5px;color:var(--text-1)">
                ${(p.body || []).slice(0, 3).map((b) => b.p ? `<p style="margin:4px 0">${esc(tr(b.p).replace(/\*\*/g, ''))}</p>` : '').join('')}
              </div>
            </article>`).join('')}
        </div>`;
    } else if (st.tab === 'lore') {
      body = `
        <div class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>📖 ${L(`สกิลมอนสเตอร์ (${monSk.length} แบบ) & ท่าพิเศษ`, `Monster Skills (${monSk.length}) & Lore Arts (${loreFam.length})`)}</span></h2>
          <div class="card-grid">
            ${monSk.map(([id, ms]) => `
              <div class="kv-box" style="padding:10px">
                <strong>${esc(tr(ms.n))}</strong> <span class="muted">(${esc(id)})</span>
                <div class="muted" style="font-size:12px;margin-top:4px">CD ${ms.cd}s · Range ${ms.range} · Wind ${ms.wind}s</div>
              </div>`).join('')}
          </div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <h2 class="panel__title"><span>✨ ${L(`Lore Arts (${loreFam.length} สาย)`, `Lore Arts (${loreFam.length} Families)`)}</span></h2>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${loreFam.map(([id, fm]) => `
                <div class="kv-box" style="padding:10px">
                  <div style="display:flex;justify-content:space-between"><strong>${esc(tr(fm.n))}</strong><span class="num muted">CD ${fm.cd}s</span></div>
                  ${fm.ex ? `<div style="font-size:12px;color:var(--text-1);margin-top:4px">${esc(tr(fm.ex.d))}</div>` : ''}
                </div>`).join('')}
            </div>
          </div>
          <div class="panel">
            <h2 class="panel__title"><span>👑 ${L('Lore Boss Perks, สัตว์เลี้ยง, สัตว์ขี่ & ปีก', 'Boss Lore, Pets, Mounts & Wings')}</span></h2>
            <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
              ${loreBoss.map(([id, lb]) => `
                <div class="kv-box" style="padding:10px">
                  <div style="display:flex;justify-content:space-between"><strong>${esc(tr(lb.n))}</strong>${elPill(lb.el)}</div>
                  <div style="font-size:12px;color:var(--text-1);margin-top:4px">${esc(tr(lb.d))}</div>
                </div>`).join('')}
            </div>
            <h3 style="margin:10px 0 6px;color:var(--gold)">🐾 ${L('สัตว์เลี้ยง (Pets)', 'Pets')} (${pets.length})</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
              ${pets.map((pt) => pill(`${tr(pt.n)} (${pt.tier})`, RAR_COLOR[pt.tier === 'legendary' ? 'legend' : pt.tier] || '#8a8499')).join('')}
            </div>
            <h3 style="margin:10px 0 6px;color:var(--gold)">🐎 Mounts (${mounts.length}) & 🪽 Wings (${wings.length})</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${mounts.map((mt) => pill(tr(mt.n), RAR_COLOR[mt.t === 'legendary' ? 'legend' : mt.t] || '#8a8499')).join('')}
              ${wings.slice(0, 18).map((wg) => pill(tr(wg.n), RAR_COLOR[wg.tier === 'legendary' ? 'legend' : wg.tier] || '#8a8499')).join('')}
            </div>
          </div>
        </div>`;
    } else if (st.tab === 'systems') {
      const els = elTable.els || [];
      const tbl = elTable.t || [];
      body = `
        ${els.length && tbl.length ? `
        <section class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>⚡ ${L('ตารางแพ้-ชนะธาตุ (Attack Element → Target Element %)', 'Element Advantage Chart (Attacker → Defender %)')}</span></h2>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>${L('โจมตี \\ เป้าหมาย', 'Atk \\ Def')}</th>${els.map((e) => `<th style="text-align:center">${elIcon(e, 16)}<br><small>${esc(tr((W.elements && W.elements[e]) || e))}</small></th>`).join('')}</tr></thead>
            <tbody>
              ${els.map((atkEl, rIdx) => `<tr>
                <td>${elPill(atkEl)}</td>
                ${(tbl[rIdx] || []).map((val) => {
                  const col = val >= 150 ? 'var(--green)' : val > 100 ? 'var(--gold)' : val <= 50 ? 'var(--red)' : val < 100 ? '#ff8f3f' : 'var(--text-2)';
                  return `<td class="num" style="text-align:center;color:${col};font-weight:${val !== 100 ? 700 : 400}">${val}%</td>`;
                }).join('')}
              </tr>`).join('')}
            </tbody>
          </table></div>
        </section>` : ''}

        ${reacts.length ? `
        <section class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>💥 ${L('ปฏิกิริยาธาตุ (Element Reactions)', 'Element Reactions')} (${reacts.length})</span></h2>
          <div class="card-grid">
            ${reacts.map((rx) => `
              <div class="kv-box" style="padding:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                  <strong>${esc(tr(rx.n))}</strong>
                  ${elPill(rx.el)}
                </div>
                <div style="font-size:12px;color:var(--text-1)">
                  ${L('เงื่อนไขเป้าหมาย:', 'Triggers on:')} <strong>${esc((rx.on || []).join(' / '))}</strong>
                  ${rx.hitK ? ` · Hit ×${rx.hitK}` : ''}${rx.splash ? ` · Splash ${Math.round(rx.splash * 100)}%` : ''}${rx.jumps ? ` · ${rx.jumps} jumps` : ''}${rx.stun ? ` · Stun ${rx.stun}s` : ''}
                </div>
              </div>`).join('')}
          </div>
        </section>` : ''}

        ${(polish.grades || []).length ? `
        <section class="panel" style="margin-bottom:16px">
          <h2 class="panel__title"><span>✨ ${L('ระบบขัดเงาอุปกรณ์ (Gear Polishing)', 'Gear Polishing Grades')}</span></h2>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            ${(polish.grades || []).map((g, i) => `<span class="pill" style="--c:${esc(g.color || '#8a8499')}">${esc(tr(g.n))}${polish.rate && polish.rate[i] != null ? ` → ${polish.rate[i]}%` : ''}</span>`).join('')}
          </div>
          ${polish.note ? `<div class="muted" style="font-size:12.5px">${esc(tr(polish.note))}</div>` : ''}
        </section>` : ''}

        ${Object.keys(petPerks).length ? `
        <section class="panel">
          <h2 class="panel__title"><span>🐾 ${L('ระดับสัตว์เลี้ยง & ความสามารถเก็บของ (Pet Perks)', 'Pet Tiers & Auto-Loot Perks')}</span></h2>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Tier</th><th>${L('ความเร็วเดิน+', 'Walk+')}</th><th>${L('ระยะเก็บ', 'Reach')}</th><th>${L('จำนวนเก็บ', 'Pickup')}</th><th>${L('ช่องเพิ่ม', 'Extra Slots')}</th></tr></thead>
            <tbody>
              ${Object.entries(petPerks).map(([tier, pk]) => `<tr>
                <td>${pill(tier.toUpperCase(), RAR_COLOR[tier === 'legendary' ? 'legend' : tier] || '#8a8499')}</td>
                <td class="num">${pk.walk ? `+${Math.round(pk.walk * 1000) / 10}%` : '–'}</td>
                <td class="num">${pk.reach || '–'}</td>
                <td class="num">${pk.take || '–'}</td>
                <td class="num">${pk.slots || '–'}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </section>` : ''}`;
    } else {
      body = `
        <div class="grid-2">
          <section class="panel">
            <h2 class="panel__title"><span>📦 ${L('ไฟล์ JSON (data/db/)', 'Normalized JSON Datasets (data/db/)')}</span></h2>
            <div style="display:flex;flex-direction:column;gap:7px">
              ${dbFiles.map((f) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:var(--bg-2);border-radius:8px;border:1px solid var(--border)">
                  <code style="font-size:12.5px">data/db/${esc(f)}</code>
                  <a class="btn" href="data/db/${esc(f)}" download="${esc(f)}">⬇ Download</a>
                </div>`).join('')}
            </div>
          </section>

          <section class="panel">
            <h2 class="panel__title"><span>📊 ${L('ไฟล์ CSV สำหรับ Excel (data/csv/)', 'Excel-Ready CSV Exports (data/csv/)')}</span></h2>
            <div style="display:flex;flex-direction:column;gap:7px">
              ${csvFiles.map((f) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:var(--bg-2);border-radius:8px;border:1px solid var(--border)">
                  <code style="font-size:12.5px">data/csv/${esc(f)}</code>
                  <a class="btn btn--gold" href="data/csv/${esc(f)}" download="${esc(f)}">⬇ CSV</a>
                </div>`).join('')}
            </div>

            <div class="kv-box" style="margin-top:16px;padding:12px">
              <strong style="color:var(--gold)">🔄 ${L('อัปเดตข้อมูลล่าสุดจากเว็บต้นทาง', 'Refresh Database from Live Wiki')}</strong>
              <p class="muted" style="font-size:12.5px;margin:6px 0">Run the Python scraper in repo root (no pip packages required):</p>
              <code>python scraper/scrape_nightcamp.py</code>
            </div>
          </section>
        </div>`;
    }

    $('#mainView').innerHTML = `
      <div class="page-head">
        <div>
          <h1>🌙 ${L('Season 2, Lore Book & ดาวน์โหลดข้อมูล', 'Season 2, Lore & Data Export')}</h1>
          <p>${L('ข้อมูลอัปเดตเวอร์ชัน 0.2 กิจกรรม Blood Moon หนังสือ Lore และจุดดาวน์โหลดไฟล์ JSON/CSV ทั้งหมด', 'Season 2 patch notes, Blood Moon, Lore Book, mounts/wings, and downloadable JSON/CSV exports')}</p>
        </div>
      </div>
      <div class="tabs">
        <button type="button" class="tab-btn ${st.tab === 'patch' ? 'is-on' : ''}" data-s2tab="patch">${L('Patch Notes & อัปเดต', 'Patch Notes & Releases')}</button>
        <button type="button" class="tab-btn ${st.tab === 'lore' ? 'is-on' : ''}" data-s2tab="lore">${L('Lore Book, สัตว์เลี้ยง, สัตว์ขี่ & ปีก', 'Lore, Pets, Mounts & Wings')}</button>
        <button type="button" class="tab-btn ${st.tab === 'systems' ? 'is-on' : ''}" data-s2tab="systems">⚡ ${L('ตารางธาตุ, ปฏิกิริยา & ขัดเงา', 'Elements, Reactions & Polish')}</button>
        <button type="button" class="tab-btn ${st.tab === 'export' ? 'is-on' : ''}" data-s2tab="export">📦 ${L('ดาวน์โหลด JSON / CSV', 'Data Export Hub')}</button>
      </div>
      ${body}
    `;

    $('#mainView').querySelectorAll('[data-s2tab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.s2tab; renderSeason2(); }));
  }

  // ------------------------------------------------------------------ DETAIL MODAL
  function renderRuneMapGroups(runeId, sortMode = 'density', filterText = '') {
    const container = $('#runeMapGroups');
    if (!container) return;
    const droppers = RUNE_DROPPERS[runeId] || [];
    const groups = groupRuneDroppersByMap(droppers, sortMode);
    const q = norm(filterText);

    const visibleGroups = groups
      .map((g) => {
        if (!q) return { ...g, filteredMons: g.monsters };
        const mapHay = biText(g.mapId, g.mp ? g.mp.n : L('บอสพิเศษ', 'Special Boss'), g.mp ? g.mp.lv : '');
        if (matchesQuery(mapHay, q)) return { ...g, filteredMons: g.monsters };
        const filteredMons = g.monsters.filter((d) => {
          const monHay = d.mon._q || biText(d.mon.id, d.mon.n, d.mon.el, W.elements && W.elements[d.mon.el], d.lvInfo.label);
          return matchesQuery(monHay, q);
        });
        return { ...g, filteredMons };
      })
      .filter((g) => g.filteredMons.length > 0);

    if (!visibleGroups.length) {
      container.innerHTML = `<div class="muted" style="padding:14px;text-align:center">${L('ไม่พบแผนที่หรือมอนสเตอร์ที่ตรงคำค้น', 'No maps or monsters match your filter')}</div>`;
      return;
    }

    container.innerHTML = `<div class="map-group-list">${visibleGroups.map((g) => {
      const mons = g.filteredMons;
      const maxRate = mons.reduce((mx, d) => Math.max(mx, d.ratePct), 0);
      const countColor = mons.length >= 2 ? '#3aa6c4' : '#3f95ff';
      const titleHtml = g.mp
        ? `<button type="button" class="map-group__title" data-open="map" data-id="${esc(g.mapId)}">
            <span>🗺️ ${esc(tr(g.mp.n))}</span>
            ${state.lang === 'th' && tr(g.mp.n) !== g.mp.n ? `<span class="map-group__sub">(${esc(g.mp.n)})</span>` : ''}
          </button>`
        : `<span class="map-group__title" style="cursor:default">🌐 ${esc(L('บอสพิเศษ / ไม่มีแผนที่เกิดประจำ', 'Special Boss / No Fixed Spawn Map'))}</span>`;
      return `
        <div class="map-group">
          <div class="map-group__head">
            ${titleHtml}
            <div class="map-group__meta">
              ${g.mp && g.mp.lv ? pill(g.mp.lv, '#f5b942') : ''}
              ${g.mp && g.mp.secret ? pill('SECRET', '#f25c69') : ''}
              ${pill(`${mons.length} ${L('ตัวในแมพนี้', 'in map')}`, countColor)}
              ${pill(`${L('สูงสุด', 'Max')} ${fmtPct(maxRate)}`, '#9a5cf0')}
            </div>
          </div>
          <div class="map-group__mons">
            ${mons.map(({ mon, ratePct, lvInfo }) => `
              <button type="button" class="chip-link" data-open="monster" data-id="${esc(mon.id)}">
                ${monSprite(mon, 24)}
                <span>${esc(tr(mon.n))}</span>
                ${mon.boss ? '<span title="Boss">👑</span>' : (mon.eliteOf ? '<span title="Elite">⚡</span>' : '')}
                ${elIcon(mon.el, 14)}
                <small class="muted">${esc(lvInfo.label)}</small>
                <strong style="color:var(--purple)">${fmtPct(ratePct)}</strong>
              </button>`).join('')}
          </div>
        </div>`;
    }).join('')}</div>`;
  }

  // ------------------------------------------------------------------ Non-drop materials (brewed / crafted, not dropped)
  // Source: wiki "craft" guide. Dark Sap / Moon Dew are pressed from monster leftovers at Papa Moo (Brew tab).
  function brewInfo(id) {
    if (id === 'bl_dark_sap') {
      return { kind: 'press', need: 10, els: ['shadow', 'ghost', 'undead'], night: true, same: false,
        th: 'ปั๊มที่ป๋าหมูหริ่ง (แท็บต้มยา/สกัด) จากเศษมอนธาตุ ความมืด · วิญญาณ · อมตะ รวม 10 ชิ้น — ทำได้เฉพาะตอนกลางคืน',
        en: "Pressed at Papa Moo's (Brew tab) from 10 leftovers of Shadow / Ghost / Undead monsters, at night only",
        useTh: 'ราดบนชิ้นที่แปดเปื้อนเพื่อสุ่มคุณสมบัติใหม่ (รีโรลของแปดเปื้อน)', useEn: 'Rerolls the trait of a tainted piece' };
    }
    if (id === 'bl_moon_dew') {
      return { kind: 'press', need: 10, els: ['holy'], night: false, same: false,
        th: 'ปั๊มที่ป๋าหมูหริ่ง (แท็บต้มยา/สกัด) จากเศษมอนธาตุศักดิ์สิทธิ์ 10 ชิ้น',
        en: "Pressed at Papa Moo's (Brew tab) from 10 leftovers of Holy monsters",
        useTh: 'ล้างรอยแปดเปื้อนออกจากของสวมใส่ ให้เป็นชิ้นสะอาด', useEn: 'Washes the taint off a worn piece' };
    }
    let m = /^bl_ess_(\w+)$/.exec(id);
    if (m && BREW_ELS.includes(m[1])) {
      return { kind: 'essence', need: 3, els: [m[1]], night: false, same: true,
        th: `สกัดที่ป๋าหมูหริ่ง จากเศษของมอนตัวเดียวกัน 3 ชิ้น (มอนธาตุ${tr((W.elements && W.elements[m[1]]) || m[1])})`,
        en: `Extracted at Papa Moo's from 3 leftovers of the SAME ${m[1]}-element monster`,
        useTh: 'ใช้ทำน้ำมันเคลือบอาวุธ (5 แก่น) และกระสุนธาตุ (2 แก่น)', useEn: 'Used for Coating Oil (5) and element ammo (2)' };
    }
    m = /^bl_oil_(\w+)$/.exec(id);
    if (m && BREW_ELS.includes(m[1])) {
      return { kind: 'oil', essId: `bl_ess_${m[1]}`, essQty: 5, els: [m[1]],
        th: 'ทำที่ป๋าหมูหริ่ง จากแก่นธาตุ 5 ชิ้น + เหรียญ', en: "Made at Papa Moo's from 5 essences + coins",
        useTh: 'อาวุธของคุณโจมตีด้วยธาตุนี้ 10 นาที', useEn: 'Your weapon hits with this element for 10 minutes' };
    }
    m = /^bl_ammo_(\w+)$/.exec(id);
    if (m && BREW_ELS.includes(m[1])) {
      return { kind: 'ammo', essId: `bl_ess_${m[1]}`, essQty: 2, els: [m[1]],
        th: 'ทำที่ป๋าหมูหริ่ง จากแก่นธาตุ 2 ชิ้น + เหรียญ', en: "Made at Papa Moo's from 2 essences + coins",
        useTh: 'กระสุนธาตุนี้ 100 นัด สำหรับธนู ปืน และคุไน', useEn: '100 shots of this element for bows, guns and kunai' };
    }
    return null;
  }

  // Monsters ranked by the least total HP you must burn to collect `need` leftovers
  function leftoverFarmRows(els, need) {
    const set = new Set(els);
    const rows = [];
    for (const mon of (W.monsters || [])) {
      if (mon.boss || mon.story || !set.has(mon.el) || !(mon.hp > 0)) continue;
      const per = (mon.mats || [])
        .filter(([mid]) => MAT[mid] && !/_vp_|^sd_/.test(mid))
        .reduce((s, [, r]) => s + Number(r || 0), 0);
      if (!(per > 0)) continue;
      const kills = need / per;
      rows.push({ mon, per, kills, hpCost: kills * mon.hp });
    }
    rows.sort((a, b) => a.hpCost - b.hpCost);
    return rows;
  }

  function matBrewHtml(mat) {
    const info = brewInfo(mat.id);
    if (!info) return '';
    const title = info.kind === 'press' ? L('🧪 ไม่ได้ดรอปจากมอน — ปั๊มเอง', '🧪 Not a monster drop — you press it')
      : info.kind === 'essence' ? L('🧪 ไม่ได้ดรอปจากมอน — สกัดเอง', '🧪 Not a monster drop — you extract it')
      : L('⚗️ ไม่ได้ดรอปจากมอน — ทำเอง', '⚗️ Not a monster drop — you make it');
    let farm = '';
    if (info.kind === 'press' || info.kind === 'essence') {
      const rows = leftoverFarmRows(info.els, info.need).slice(0, 12);
      farm = `
        <div style="margin-top:12px">
          <strong>${L(`🎯 ฟาร์มเศษที่ไหนดี (เรียงจากต้องตีเลือดรวมน้อยสุดต่อ ${info.need} เศษ)`, `🎯 Best places to farm the leftovers (least total HP per ${info.need} leftovers)`)}</strong>
          <div class="table-wrap" style="margin-top:6px"><table class="data-table">
            <thead><tr>
              <th>${L('มอนสเตอร์', 'Monster')}</th><th>Lv</th>
              <th style="text-align:right">HP</th>
              <th style="text-align:right">${L('เศษ/ตัว', 'Leftovers / kill')}</th>
              <th style="text-align:right">${L(`ฆ่าราว (ตัว/${info.need} เศษ)`, `Kills per ${info.need}`)}</th>
              <th>${L('แมพ', 'Maps')}</th>
            </tr></thead>
            <tbody>
              ${rows.map(({ mon, per, kills }) => {
                const lv = getDropLvRange(mon, mon.maps, '', null, null);
                return `<tr>
                  <td><div class="name-cell" style="cursor:pointer" data-open="monster" data-id="${esc(mon.id)}">${monSprite(mon, 28)}<div>${esc(tr(mon.n))} ${elIcon(mon.el, 13)}</div></div></td>
                  <td class="num">${esc(lv.label)}</td>
                  <td class="num" style="text-align:right">${fmt(mon.hp)}</td>
                  <td class="num" style="text-align:right">${per.toFixed(2)}</td>
                  <td class="num" style="text-align:right;color:var(--gold);font-weight:700">~${Math.ceil(kills)}</td>
                  <td><div style="display:flex;gap:4px;flex-wrap:wrap">${renderMapLvChips(lv.entries, 2)}</div></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
          <div class="muted" style="font-size:11.5px;margin-top:4px">${L('* นับเฉพาะ "เศษมอน" ที่ดรอปบ่อย (ไม่รวมของหายาก) · ของเหลือดรอปครั้งละหลายชิ้นได้ จึงอาจใช้ตัวน้อยกว่าที่แสดง', '* Counts only common monster leftovers (not rare drops) · leftovers can drop several at a time, so you may need fewer kills')}</div>
        </div>`;
    } else {
      farm = `
        <div style="margin-top:10px">
          <strong>${L('📋 วัตถุดิบที่ต้องใช้:', '📋 Required:')}</strong>
          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="chip-link" data-open="mat" data-id="${esc(info.essId)}">${atlasImg('mats', info.essId, 20)}<span>${esc(tr((MAT[info.essId] || {}).n || info.essId))} ×${info.essQty}</span></button>
            <span class="chip-link" style="cursor:default">💰 ${L('+ เหรียญ (ตามตารางที่ป๋าหมูหริ่ง)', '+ coins (see Papa Moo)')}</span>
          </div>
        </div>`;
    }
    return `
      <div class="modal-section">
        <h3>${title}</h3>
        <div style="font-size:13.5px;line-height:1.6">${esc(L(info.th, info.en))}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          ${info.night ? pill(L('🌙 เฉพาะกลางคืน', '🌙 Night only'), '#6a4fd0') : ''}
          ${(info.els || []).map((el) => elPill(el)).join('')}
          ${pill(L('ที่: ป๋าหมูหริ่ง (Papa Moo)', 'At: Papa Moo'), '#9a5cf0')}
        </div>
        <div class="muted" style="margin-top:8px">💡 ${esc(L(info.useTh, info.useEn))}</div>
        ${farm}
      </div>`;
  }

  // "Used in": smelter recipes, cooking dishes, and weapon forging recipes that consume this material
  function matUsedInHtml(mat) {
    const smelt = Object.values((S2.smelt && S2.smelt.recipes) || {}).filter((rc) => rc.in && Object.prototype.hasOwnProperty.call(rc.in, mat.id));
    const dishes = DISHES_LIST.filter((d) => d.mats && Object.prototype.hasOwnProperty.call(d.mats, mat.id));
    const crafts = [];
    for (const g of ((W.sys && W.sys.craft) || [])) {
      for (const it of (g.list || [])) {
        if (it.mats && Object.prototype.hasOwnProperty.call(it.mats, mat.id)) crafts.push({ it, qty: it.mats[mat.id] });
      }
    }
    if (!smelt.length && !dishes.length && !crafts.length) return '';
    const sChips = smelt.slice(0, 20).map((rc) => `<button type="button" class="chip-link" data-open="mat" data-id="${esc(rc.out)}">${atlasImg('mats', rc.out, 20)}<span>${esc(tr((MAT[rc.out] || {}).n || rc.out))}</span><span class="muted">×${rc.in[mat.id]} ${esc(String(rc.skill || '').toUpperCase())} Lv ${rc.lv ?? 1}</span></button>`).join('');
    const dChips = dishes.map((d) => `<button type="button" class="chip-link" data-open="mat" data-id="${esc(d.id)}">${atlasImg('mats', d.id, 20)}<span>${esc(tr(d.n))}</span><span class="muted">×${d.mats[mat.id]} · Pot ${d.pot}</span></button>`).join('');
    const cChips = crafts.slice(0, 20).map(({ it, qty }) => IT[it.id]
      ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(it.id)}">${itemSprite(IT[it.id], 20)}<span>${esc(tr(it.n))}</span><span class="muted">×${qty}</span></button>`
      : `<span class="chip-link" style="cursor:default"><span>${esc(tr(it.n))}</span><span class="muted">×${qty}</span></span>`).join('');
    return `
      <div class="modal-section">
        <h3>🔧 ${L('ใช้ทำอะไรต่อได้', 'Used In')}</h3>
        ${sChips ? `<div class="muted" style="margin-bottom:4px">${L('เตาหลอม / ทอผ้า / เลื่อยไม้', 'Smelter recipes')} (${smelt.length})</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">${sChips}</div>` : ''}
        ${dChips ? `<div class="muted" style="margin-bottom:4px">🍲 ${L('สูตรทำอาหาร', 'Cooking dishes')} (${dishes.length})</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">${dChips}</div>` : ''}
        ${cChips ? `<div class="muted" style="margin-bottom:4px">${L('ตีอาวุธใหม่ที่ป๋าหมูหริ่ง', 'Weapon forging at Papa Moo')} (${crafts.length})</div><div style="display:flex;flex-wrap:wrap;gap:6px">${cChips}</div>` : ''}
      </div>`;
  }

  // Short "where from" text for tables (covers materials that are not monster drops)
  function matFromText(m) {
    if (m.from) return tr(m.from);
    const info = brewInfo(m.id);
    if (info) return L(info.th, info.en);
    if ((MAT_DROPPERS[m.id] || []).length) return L('ดรอปจากมอนสเตอร์ (คลิกดูรายชื่อ)', 'Monster drop (click for list)');
    return '–';
  }

  // Hint chips for Drop Finder searches that match materials which are NOT monster drops
  function noDropHintHtml(rawQ) {
    const q = norm(rawQ);
    if (!q) return '';
    const hits = (W.materials || []).filter((m) =>
      !(MAT_DROPPERS[m.id] || []).length && !/^bl_rune_|^bl_card_|^fc_|^lk_|^tk_/.test(m.id) && matchesQuery(m._q, q)).slice(0, 10);
    if (!hits.length) return '';
    return `<div class="panel" style="margin-bottom:12px;border-color:rgba(154,92,240,0.5)">
      <div style="font-size:13px;margin-bottom:6px">🧪 ${L('ที่ค้นหาเจอ แต่ "ไม่ได้ดรอปจากมอนสเตอร์" — คลิกดูวิธีได้มา', 'Found, but NOT a monster drop — click to see how to get it')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${hits.map((m) => `<button type="button" class="chip-link" data-open="mat" data-id="${esc(m.id)}">${atlasImg('mats', m.id, 22)}<span>${esc(tr(m.n))}</span><span class="muted">${esc(matFromText(m).slice(0, 48))}</span></button>`).join('')}</div>
    </div>`;
  }

  // Modal navigation history: every modal opened from inside another one is stacked, so "Back" returns to the previous one
  const modalStack = [];

  function modalLabel(entry) {
    if (!entry) return '';
    const { kind, id } = entry;
    const obj = kind === 'monster' ? MON[id]
      : kind === 'item' ? IT[id]
      : kind === 'mat' ? MAT[id]
      : kind === 'map' ? MAP[id]
      : kind === 'rune' ? RUNES[id]
      : kind === 'job' ? JOB[id]
      : kind === 'skill' ? SKILL_MAP[id]
      : kind === 'set' ? SET[id]
      : kind === 'bossset' ? BOSS_SET_BY_BOSS[id]
      : kind === 'relic' ? (S2.relics && S2.relics.list && S2.relics.list[id])
      : kind === 'keystone' ? (S2.keystone && S2.keystone.branches && S2.keystone.branches[id])
      : kind === 'card' ? CARDS_LIST.find((c) => c.id === id)
      : null;
    const name = obj ? (obj.n || obj.cardName || id) : id;
    return tr(name);
  }

  function updateModalBack() {
    const btn = $('#modalBack');
    if (!btn) return;
    const prev = modalStack.length > 1 ? modalStack[modalStack.length - 2] : null;
    btn.hidden = !prev;
    if (prev) {
      const label = modalLabel(prev);
      btn.innerHTML = `<span class="modal__back-arrow">◀</span><span class="modal__back-text">${esc(L('ย้อนกลับ', 'Back'))}</span>${label ? `<span class="modal__back-prev">${esc(label)}</span>` : ''}`;
      btn.title = `${L('ย้อนกลับไปที่', 'Back to')} ${label}`;
    }
  }

  function modalBack() {
    if (modalStack.length < 2) return;
    // go through the browser history so the browser/phone Back button and this button stay in sync
    if (modalHistDepth > 0 && typeof history.back === 'function') {
      history.back();
      return;
    }
    modalStepBack();
  }

  function modalStepBack() {
    if (modalStack.length < 2) return;
    modalStack.pop();
    const prev = modalStack[modalStack.length - 1];
    openModal(prev.kind, prev.id, { fromBack: true });
  }

  let modalHistDepth = 0;
  let suppressPop = false;

  function openModal(kind, id, opts = {}) {
    let html = '';
    if (kind === 'monster') {
      const m = MON[id];
      if (!m) return;
      const bm = S2.bossMoves && S2.bossMoves[m.id];
      const baseMon = m.eliteOf ? MON[m.eliteOf] : null;
      const monCard = CARD_BY_MON[m.eliteOf || m.id] || null;
      const mskDict = (S2.monSkills && S2.monSkills.sk) || {};
      const ownMsk = Array.isArray(m.msk) ? m.msk : [];
      const mapMskEntries = Object.entries(m.mskOn || {})
        .map(([mpid, lst]) => [mpid, (lst || []).filter((sk) => !ownMsk.includes(sk))])
        .filter(([mpid, lst]) => lst.length && MAP[mpid]);
      const stHit = m.st2 ? m.st2.hit : m.st;
      const stMoves = m.st2 && Array.isArray(m.st2.moves)
        ? Array.from(new Set(m.st2.moves.map((x) => (Array.isArray(x) ? x[0] : (x && x.st ? x.st : x))).filter(Boolean)))
        : [];
      const respawnTxt = m.respawn ? (m.respawn >= 60 ? `${Math.round(m.respawn / 60)} ${L('นาที', 'min')}` : `${m.respawn}s`) : '';
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${monSprite(m, 72)}</span>
          <div style="flex:1">
            <h2>${esc(tr(m.n))}</h2>
            <div class="muted">${esc(m.n)} · <code>${esc(m.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(`Lv ${m._lvLabel}`, '#f5b942')}
              ${m.story ? pill('STORY BOSS', '#8a4fe0') : m.root ? pill(`ROOT BOSS${m.rootLv ? ' Lv ' + m.rootLv : ''}`, '#6a4fd0') : m.boss ? pill('BOSS', '#f25c69') : m.eliteOf ? pill('ELITE', '#f5b942') : ''}
              ${elPill(m.el)}
              ${m.atkEl && m.atkEl !== m.el ? pill(`${L('โจมตีธาตุ', 'Atk El')}: ${tr((W.elements && W.elements[m.atkEl]) || m.atkEl)}`, EL_COLOR[m.atkEl] || '#8d8578') : ''}
              ${pill(tr((W.races && W.races[m.race]) || m.race), '#6e6a86')}
              ${m.arm ? pill(`${m.arm.toUpperCase()}${m.armBar ? ' · ' + m.armBar : ''}`, ARM_COLOR[m.arm] || '#8a94a6') : ''}
              ${respawnTxt ? pill(`⏱ ${respawnTxt}`, '#3aa6c4') : ''}
            </div>
            ${baseMon ? `<div style="margin-top:6px"><button type="button" class="chip-link" data-open="monster" data-id="${esc(baseMon.id)}">${monSprite(baseMon, 20)}<span>${L('ร่างอีลิตของ', 'Elite of')}: ${esc(tr(baseMon.n))}</span></button></div>` : ''}
          </div>
        </div>

        <div class="kv-grid">
          <div class="kv-box"><div class="kv-box__k">HP</div><div class="kv-box__v" style="color:var(--red)">${fmt(m.hp)}</div></div>
          <div class="kv-box"><div class="kv-box__k">ATK</div><div class="kv-box__v">${Array.isArray(m.atk) ? `${fmt(m.atk[0])}–${fmt(m.atk[1])}` : '–'}</div></div>
          <div class="kv-box"><div class="kv-box__k">DEF / MDEF</div><div class="kv-box__v">${m.def ?? '–'} / ${m.mdef ?? '–'}</div></div>
          <div class="kv-box"><div class="kv-box__k">HIT / FLEE</div><div class="kv-box__v">${fmt(m.hit)} / ${fmt(m.flee)}</div></div>
          <div class="kv-box"><div class="kv-box__k">EXP / JEXP</div><div class="kv-box__v"><span style="color:var(--gold)">${fmt(m.exp)}</span> / ${fmt(m.jexp)}</div></div>
          <div class="kv-box"><div class="kv-box__k">${L('ความเร็ว / เกราะ', 'SPD / Armor')}</div><div class="kv-box__v">${m.spd ? fmt(m.spd) : '–'}${m.armBar ? ` · Bar ${fmt(m.armBar)}` : ''}</div></div>
        </div>

        ${(stHit || stMoves.length || ownMsk.length || mapMskEntries.length) ? `<div class="modal-section">
          <h3>⚡ ${L('สถานะ & สกิลมอนสเตอร์', 'Status & Monster Skills')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">
            ${stHit ? pill(`${L('ติดสถานะเมื่อตี', 'On hit')}: ${tr(stHit)}`, '#e05b6d') : ''}
            ${stMoves.map((s) => pill(`${L('สถานะจากสกิล', 'Skill status')}: ${tr(s)}`, '#9a5cf0')).join('')}
            ${ownMsk.map((sk) => pill(tr((mskDict[sk] && mskDict[sk].n) || sk), '#3f95ff')).join('')}
          </div>
          ${mapMskEntries.length ? `<div class="muted" style="font-size:12px">${mapMskEntries.map(([mpid, lst]) => `📍 <strong>${esc(tr(MAP[mpid].n))}</strong>: ${lst.map((sk) => esc(tr((mskDict[sk] && mskDict[sk].n) || sk))).join(', ')}`).join(' · ')}</div>` : ''}
        </div>` : ''}

        <div class="modal-section">
          <h3>🗺️ ${L('แผนที่ที่พบ', 'Spawn Maps')} (${m._mapLvs.length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${m._mapLvs.map((entry) => `<button type="button" class="chip-link" data-open="map" data-id="${esc(entry.mapId)}">📍 ${esc(tr(entry.mp ? entry.mp.n : entry.mapId))} <strong style="color:var(--gold)">${esc(entry.label)}</strong></button>`).join('') || '<span class="muted">–</span>'}
          </div>
        </div>

        ${bm ? `<div class="modal-section">
          <h3>👑 ${L('ท่าโจมตีของบอส', 'Boss Moves')}</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${(bm.moves || []).map((mv) => pill(mv, '#f25c69')).join('')}
            ${bm.minion ? pill(`Minion: ${bm.minion[0]} ×${bm.minion[1]}`, '#ff8f3f') : ''}
          </div>
        </div>` : ''}

        <div class="modal-section">
          <h3>⚔️ ${L('ไอเทมดรอป', 'Item Drops')} (${(m.drops || []).length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(m.drops || []).map(([tid, pct, gateLv]) => {
              const it = IT[tid];
              return `<button type="button" class="chip-link" data-open="item" data-id="${esc(tid)}">${itemSprite(it, 24)}<span>${esc(tr(it ? it.n : tid))}</span><strong style="color:var(--gold)">${fmtPct(pct)}</strong>${gateLv ? `<small class="muted">Lv ${gateLv}+</small>` : ''}</button>`;
            }).join('') || '<span class="muted">–</span>'}
          </div>
        </div>

        <div class="modal-section">
          <h3>🧱 ${L('วัตถุดิบ & รูน', 'Materials & Rune Drops')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(m.mats || []).map(([tid, frac]) => {
              const mat = MAT[tid];
              return `<button type="button" class="chip-link" data-open="mat" data-id="${esc(tid)}">${atlasImg('mats', tid, 24)}<span>${esc(tr(mat ? mat.n : tid))}</span><strong style="color:var(--green)">${fmtPct(frac * 100)}</strong></button>`;
            }).join('')}
            ${(() => {
              const chips = [];
              const gunDrops = GUN_DROP_BY_MON[m.id] || [];
              const srcLabel = {
                gun: L('รูนปืน (แทนรูนเจาะ)', 'Gun rune (replaces its pierce rune)'),
                fire: L('รูนไฟ (แทนรูนเผา)', 'Fire-mage rune (replaces its burn rune)'),
                low: L('รูนเลือดต่ำ (สุ่ม 1 ใน 5 ควบคู่รูนประจำตัว)', 'Low-life rune (one of five, beside its own rune)'),
                proj: L('รูนโปรเจกไทล์ (สุ่ม 1 ใน 5 ควบคู่รูนประจำตัว)', 'Projectile rune (one of five, beside its own rune)'),
                aa: L('รูนตีปกติสาย Elite (สุ่ม 1 ใน 6 จากมอนอีลิตทุกตัว)', 'Basic-attack rune (one of six, elites only)')
              };
              // the monster's own rune roll first (unless a dedicated table already replaces it), then the dedicated tables
              if (m.rune && !GUN_DROP_MON_KEYS.has(`${m.rune[0]}|${m.id}`)) {
                const [rid, frac] = m.rune;
                const rObj = RUNES[rid];
                chips.push(`<button type="button" class="chip-link" title="${esc(L('รูนประจำตัวของมอน', "The monster's own rune"))}" data-open="rune" data-id="${esc(rid)}">${atlasImg('mats', `bl_rune_${rid}_1`, 24)}<span>${esc(tr(rObj ? rObj.n : rid))}</span><strong style="color:var(--purple)">${fmtPct(frac * 100)}</strong></button>`);
              }
              for (const gd of gunDrops) {
                const rObj = RUNES[gd.rid];
                chips.push(`<button type="button" class="chip-link" title="${esc(srcLabel[gd.src] || '')}" data-open="rune" data-id="${esc(gd.rid)}">${atlasImg('mats', `bl_rune_${gd.rid}_1`, 24)}<span>${esc(tr(rObj ? rObj.n : gd.rid))}</span><strong style="color:var(--purple)">${fmtPct(gd.ratePct)}</strong></button>`);
              }
              if (SPELL_CFG && SPELL_CFG.of) {
                const spellMinLv = Number(SPELL_CFG.lv || 70);
                const spellRatePct = Number(SPELL_CFG.rate || 0.00002) * 100;
                const spellRids = SPELL_CFG.of[m.el] || [];
                const mMaps = (m.maps || []).filter(Boolean);
                const hasLv70Map = mMaps.length === 0 ? Number(m.lv || 0) >= spellMinLv : mMaps.some((mpId) => getMonLvOnMap(MAP[mpId], m).max >= spellMinLv);
                if (spellRids.length && hasLv70Map) {
                  for (const srid of spellRids) {
                    const srObj = RUNES[srid];
                    chips.push(`<button type="button" class="chip-link" data-open="rune" data-id="${esc(srid)}">${atlasImg('mats', `bl_rune_${srid}_1`, 24)}<span>${esc(tr(srObj ? srObj.n : srid))}</span><strong style="color:var(--purple)">Lv ${spellMinLv}+ · ${fmtPct(spellRatePct)}</strong></button>`);
                  }
                }
              }
              return chips.join('');
            })()}
          </div>
        </div>
        ${monCard ? (() => {
          const c = monCard;
          return `<div class="modal-section">
            <h3>🃏 ${L('การ์ดมอนสเตอร์ (Art Card)', 'Monster Art Card')}${m.eliteOf ? ` <span class="muted" style="font-size:12px">(${L('ใช้การ์ดเดียวกับร่างหลัก', 'shares base species card')})</span>` : ''}</h3>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <button type="button" class="chip-link" data-open="card" data-id="${esc(c.id)}">${atlasImg('mats', c.cardId, 28)}<span>${esc(tr(c.cardName))}</span><strong style="color:var(--gold)">${fmtPct(c.ratePct)} · ${fmtCoin(c.stallPrice)}</strong></button>
              ${c.passives.map((p, idx) => `<span class="stat-chip">${c.apModes && c.apModes[idx] === 'A' ? '🟢 ' : '🎲 '}${esc(tr(p))}</span>`).join('')}
            </div>
          </div>`;
        })() : ''}`;
    } else if (kind === 'card') {
      const c = CARD_BY_MON[id];
      if (!c) return;
      const fam = c.fam && LORE_CFG.fam && LORE_CFG.fam[c.fam];
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${atlasImg('mats', c.cardId, 68)}</span>
          <div style="flex:1">
            <h2>🃏 ${esc(tr(c.cardName))}</h2>
            <div class="muted">${esc(c.cardName)} · <code>${esc(c.cardId)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(`Lv ${c.lv}`, '#f5b942')}
              ${c.boss ? pill('BOSS CARD', '#f25c69') : pill('NORMAL CARD', '#3f95ff')}
              ${elPill(c.el)}
              ${fam ? pill(tr(fam.n), '#9a5cf0') : ''}
            </div>
          </div>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><div class="kv-box__k">${L('ราคาตั้งร้านแนะนำ', 'Suggested Stall Price')}</div><div class="kv-box__v" style="color:var(--gold)">${fmtCoin(c.stallPrice)}</div></div>
          <div class="kv-box"><div class="kv-box__k">${L('ราคาพื้นฐาน', 'Base Price')}</div><div class="kv-box__v">${fmtCoin(c.basePrice)}</div></div>
          <div class="kv-box"><div class="kv-box__k">${L('โอกาสดรอป', 'Drop Rate')}</div><div class="kv-box__v">${fmtPct(c.ratePct)}</div></div>
          <div class="kv-box"><div class="kv-box__k">CD</div><div class="kv-box__v">${c.cd}s</div></div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('ท่า Lore Art:', 'Lore Art:')} ${esc(tr(c.artName))}</h3>
          <p style="margin:0 0 8px">${esc(tr(c.artDesc))}</p>
          <div class="stat-chips">${c.passives.map((p, idx) => {
            const mode = c.apModes && c.apModes[idx] === 'A' ? L('ติดตัวตลอด', 'Always') : L('โอกาสติด', 'Chance');
            return `<span class="stat-chip"><strong>[${mode}]</strong> ${esc(tr(p))}</span>`;
          }).join('')}</div>
          ${fam && fam.perks ? `<div style="margin-top:10px;font-size:12.5px;color:var(--text-1)"><strong>${esc(tr(fam.n))} Perks:</strong> ${fam.perks.map((pk) => esc(tr(pk))).join(' · ')}</div>` : ''}
        </div>
        <div class="modal-section">
          <h3>👾 ${L('ดรอปจากมอนสเตอร์ & แมพ', 'Monster & Spawn Maps')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${c.mon ? `<button type="button" class="chip-link" data-open="monster" data-id="${esc(c.mon.id)}">${monSprite(c.mon, 24)}<span>${esc(tr(c.monName))} (Lv ${c.mon._lvLabel})</span></button>` : `<span class="muted">${esc(tr(c.monName))}</span>`}
            ${(c.elites || []).map((em) => `<button type="button" class="chip-link" data-open="monster" data-id="${esc(em.id)}">${monSprite(em, 24)}<span>${esc(tr(em.n))} ⚡ (Lv ${em._lvLabel})</span></button>`).join('')}
            ${(c.maps || []).map((mpid) => `<button type="button" class="chip-link" data-open="map" data-id="${esc(mpid)}">📍 ${esc(tr(MAP[mpid] ? MAP[mpid].n : mpid))}</button>`).join('')}
          </div>
        </div>`;
    } else if (kind === 'item') {
      const it = IT[id];
      if (!it) return;
      const stats = itemStatsList(it);
      const setObj = ITEM_TO_SET[it.id];
      const bossSetObj = ITEM_TO_BOSS_SET[it.id];
      const craftObj = CRAFT_BY_ITEM[it.id];
      const droppers = ITEM_DROPPERS[it.id] || [];
      const KIND_META = { A: [L('ปกติ', 'Plain'), '#6e6a86'], B: [L('ติดคุณสมบัติ', 'Trait'), '#2f86e8'], C: [L('ติด Proc', 'Proc'), '#8a4fe0'], D: [L('อาวุธบอส', 'Boss'), '#e04858'], L: [L('ตำนาน', 'Legend'), '#e0901a'] };
      const kInfo = it.k && KIND_META[it.k];
      let srcHint = '';
      if (Array.isArray(it.src)) {
        if (it.src[0] === 'w') srcHint = `🌍 ${L(`World Drop — ดรอปสุ่มจากมอนสเตอร์ทั่วโลก โอกาส ${fmtPct(it.src[2])}`, `World Drop — drops from monsters across the world at ${fmtPct(it.src[2])}`)}`;
        else if (it.src[0] === 'g') srcHint = `🎰 ${L('กล่องแฟชั่น / กาชา (Fashion Box / Gacha)', 'Fashion Box / Gacha')}`;
      }
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${itemSprite(it, 68)}</span>
          <div style="flex:1">
            <h2>${esc(tr(it.n))}${newTag('items', it.id)}</h2>
            <div class="muted">${esc(it.n)} · <code>${esc(it.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(tr(it.r), RAR_COLOR[it.r] || '#8a8499')}
              ${pill(`Lv ${it.lv ?? 1}`, '#f5b942')}
              ${it.g ? pill(`Grade ${it.g}`, GRADE_COLOR[it.g] || '#8a8499') : ''}
              ${pill(tr(it.s), '#6e6a86')}
              ${it.wt ? pill(tr((W.wtypes && W.wtypes[it.wt]) || it.wt), '#3f95ff') : ''}
              ${kInfo ? pill(kInfo[0], kInfo[1]) : ''}
              ${it.el && it.el !== 'neutral' ? elPill(it.el) : ''}
            </div>
          </div>
        </div>
        ${it.d ? `<p style="color:var(--text-1)">${esc(tr(it.d))}</p>` : ''}
        ${it.ab ? `<p style="color:var(--gold);margin-top:4px">✨ ${esc(tr(it.ab))}</p>` : ''}
        ${it.footwear ? `<p class="muted" style="font-size:12.5px">👟 ${esc(tr(it.footwear))}</p>` : ''}
        <div class="modal-section">
          <h3>📊 ${L('ค่าสเตตัส', 'Stats')}</h3>
          <div class="stat-chips">${stats.map((s) => `<span class="stat-chip">${esc(s)}</span>`).join('') || '<span class="muted">–</span>'}</div>
        </div>
        ${setObj ? `<div class="modal-section">
          <h3>🛡️ ${L('อยู่ในเซ็ต:', 'Part of Set:')} ${esc(tr(setObj.n))}</h3>
          <div style="font-size:13px;margin-bottom:8px">
            <div><strong style="color:var(--gold)">2pc:</strong> ${esc(tr(setObj.b2))} · <strong style="color:var(--gold)">3pc:</strong> ${esc(tr(setObj.b3))}</div>
            ${setObj.pas ? `<div style="margin-top:4px">✨ ${esc(tr(setObj.pas))}</div>` : ''}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(setObj.pcs || []).map((pid) => {
              const p = IT[pid];
              return `<button type="button" class="chip-link" data-open="item" data-id="${esc(pid)}">${itemSprite(p, 24)}<span>${esc(tr(p ? p.n : pid))}</span></button>`;
            }).join('')}
          </div>
        </div>` : ''}
        ${bossSetObj ? `<div class="modal-section">
          <h3>👑 ${L('อยู่ในเซ็ตบอส:', 'Part of Boss Set:')} ${esc(tr(bossSetObj.n))}</h3>
          <div style="font-size:13px;margin-bottom:8px;color:var(--text-1)">✨ ${esc(tr(bossSetObj.text))}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${bossSetObj.hat && IT[bossSetObj.hat] ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(bossSetObj.hat)}">${itemSprite(IT[bossSetObj.hat], 24)}<span>${esc(tr(IT[bossSetObj.hat].n))}</span></button>` : ''}
            ${bossSetObj.acc && IT[bossSetObj.acc] ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(bossSetObj.acc)}">${itemSprite(IT[bossSetObj.acc], 24)}<span>${esc(tr(IT[bossSetObj.acc].n))}</span></button>` : ''}
            <button type="button" class="chip-link" data-open="bossset" data-id="${esc(bossSetObj.boss)}">⚔️ ${L(`ดูอาวุธทั้งหมดในเซ็ต (${(bossSetObj.w || []).length})`, `View all ${(bossSetObj.w || []).length} weapons in set`)}</button>
          </div>
        </div>` : ''}
        ${(it.wsk || []).length ? `<div class="modal-section">
          <h3>✨ ${L('เสริมสกิล', 'Skill Boosts')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${it.wsk.map((b) => {
              const sk = SKILL_MAP[b[0]];
              return `<button type="button" class="chip-link" data-open="skill" data-id="${esc(b[0])}"><span>${esc(tr(sk ? sk.n : b[0]))}</span><strong style="color:var(--gold)">+${b[2]}%</strong></button>`;
            }).join('')}
          </div>
        </div>` : ''}
        ${craftObj && craftObj.isCraftable ? `<div class="modal-section">
          <h3>🔨 ${L('สูตรตีอาวุธที่ป๋าหมูหริ่ง (Forge)', 'Weapon Forging Recipe (Papa Moo)')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            ${craftObj.coins ? `<span class="stat-chip">💰 ${fmtCoin(craftObj.coins)}</span>` : ''}
            ${(craftObj.mats || []).map((m) => `<button type="button" class="chip-link" data-open="mat" data-id="${esc(m.id)}">${atlasImg('mats', m.id, 20)}<span>${esc(tr(m.name))} ×${m.qty}</span></button>`).join('')}
          </div>
        </div>` : ''}
        <div class="modal-section">
          <h3>👾 ${L('แหล่งที่มา / ดรอปจากมอนสเตอร์', 'Source / Dropped By')} (${droppers.length})</h3>
          ${srcHint ? `<div style="margin-bottom:8px;font-size:13px;color:var(--gold)">${esc(srcHint)}</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${droppers.map(({ mon, ratePct, gateLv }) => `<button type="button" class="chip-link" data-open="monster" data-id="${esc(mon.id)}">${monSprite(mon, 24)}<span>${esc(tr(mon.n))} (Lv ${mon._lvLabel})</span><strong style="color:var(--gold)">${fmtPct(ratePct)}</strong>${gateLv ? `<small class="muted">Lv ${gateLv}+</small>` : ''}</button>`).join('') || (!srcHint && (!craftObj || !craftObj.isCraftable) ? `<span class="muted">${L('ไม่มีข้อมูลดรอปจากมอนสเตอร์ (อาจมาจากร้านค้า/เควสต์/ชุดเริ่มต้น)', 'No monster drop sources (shop/quest/starter)')}</span>` : '')}
          </div>
        </div>`;
    } else if (kind === 'bossset') {
      const bs = BOSS_SET_BY_BOSS[id];
      if (!bs) return;
      const m = MON[bs.boss];
      const hatIt = IT[bs.hat];
      const accIt = IT[bs.acc];
      html = `
        <div class="modal-hero">
          ${m ? `<span class="sprite-box">${monSprite(m, 68)}</span>` : ''}
          <div style="flex:1">
            <h2>👑 ${esc(tr(bs.n))}${newTag('bossSets', bs.boss)}</h2>
            <div class="muted">${esc(bs.n)} · <code>${esc(bs.boss)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill('BOSS SET', '#f25c69')}
              ${bs._lvLabel ? pill(bs._lvLabel, '#f5b942') : ''}
              ${m ? `<button type="button" class="chip-link" data-open="monster" data-id="${esc(m.id)}">👾 ${esc(tr(m.n))} (Lv ${m._lvLabel})</button>` : ''}
            </div>
          </div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('โบนัสเซ็ตบอส', 'Boss Set Bonus')}</h3>
          <div style="font-size:13.5px;color:var(--text-0)">${esc(tr(bs.text))}</div>
        </div>
        <div class="modal-section">
          <h3>🎩 ${L('หมวก & เครื่องประดับในเซ็ต', 'Hat & Accessory')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${hatIt ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(hatIt.id)}">${itemSprite(hatIt, 28)}<span>${esc(tr(hatIt.n))}</span></button>` : ''}
            ${accIt ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(accIt.id)}">${itemSprite(accIt, 28)}<span>${esc(tr(accIt.n))}</span></button>` : ''}
          </div>
        </div>
        <div class="modal-section">
          <h3>⚔️ ${L('อาวุธที่เข้าเซ็ตทั้งหมด', 'Weapons in Boss Set')} (${(bs.w || []).length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(bs.w || []).map((wid) => {
              const wit = IT[wid];
              return wit ? `<button type="button" class="chip-link" data-open="item" data-id="${esc(wid)}">${itemSprite(wit, 24)}<span>${esc(tr(wit.n))}</span><small class="muted">${esc(tr((W.wtypes && W.wtypes[wit.wt]) || wit.wt || ''))}</small></button>` : '';
            }).join('')}
          </div>
        </div>`;
    } else if (kind === 'relic') {
      const rel = S2.relics && S2.relics.list && S2.relics.list[id];
      if (!rel) return;
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${elIcon(rel.el, 56)}</span>
          <div style="flex:1">
            <h2>🏺 ${esc(tr(rel.n))}</h2>
            <div class="muted">${esc(rel.n)} · <code>${esc(id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${elPill(rel.el)}</div>
          </div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('ผลของเรลิก (Relic Effect)', 'Relic Effect')}</h3>
          <div style="color:var(--green);font-size:13.5px">▲ <strong>${L('จุดเด่น:', 'Gain:')}</strong> ${esc(tr(rel.gain))}</div>
          <div style="color:var(--red);font-size:13.5px;margin-top:8px">▼ <strong>${L('ข้อแลกเปลี่ยน:', 'Price:')}</strong> ${esc(tr(rel.price))}</div>
        </div>`;
    } else if (kind === 'keystone') {
      const ks = S2.keystone && S2.keystone.branches && S2.keystone.branches[id];
      if (!ks) return;
      html = `
        <div class="modal-hero">
          <div style="flex:1">
            <h2>🗝️ ${esc(tr(ks.n))}</h2>
            <div class="muted">${esc(ks.n)} · <code>${esc(id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${pill(id.toUpperCase(), '#f5b942')}</div>
          </div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('โหนด & คีย์สโตน', 'Small Node & Keystone')}</h3>
          <div style="font-size:13px;margin-bottom:8px"><strong>${L('โหนดย่อย:', 'Small Node:')}</strong> ${esc(tr(ks.small))}</div>
          <div style="color:var(--green);font-size:13.5px">▲ <strong>${L('คีย์สโตน:', 'Keystone:')}</strong> ${esc(tr(ks.gain))}</div>
          <div style="color:var(--red);font-size:13.5px;margin-top:8px">▼ <strong>${L('ข้อแลกเปลี่ยน:', 'Price:')}</strong> ${esc(tr(ks.price))}</div>
        </div>`;
    } else if (kind === 'set') {
      const s = SET[id];
      if (!s) return;
      html = `
        <div class="modal-hero">
          <div style="flex:1">
            <h2>🛡️ ${esc(tr(s.n))}</h2>
            <div class="muted">${esc(s.n)} · <code>${esc(s.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(`Grade ${s.g}`, GRADE_COLOR[s.g] || '#8a8499')}
              ${pill(`Lv ${s.lv}`, '#f5b942')}
              ${pill(s.line || 'set', '#3f95ff')}
            </div>
          </div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('โบนัสเซ็ต', 'Set Bonuses')}</h3>
          <div style="font-size:13.5px;display:flex;flex-direction:column;gap:6px">
            <div><strong style="color:var(--gold)">2pc:</strong> ${esc(tr(s.b2))}</div>
            <div><strong style="color:var(--gold)">3pc:</strong> ${esc(tr(s.b3))}</div>
            ${s.pas ? `<div style="color:var(--text-0)">✨ ${esc(tr(s.pas))}</div>` : ''}
          </div>
        </div>
        <div class="modal-section">
          <h3>⚔️ ${L('ชิ้นส่วนในเซ็ต', 'Set Pieces')} (${(s.pcs || []).length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(s.pcs || []).map((pid) => {
              const p = IT[pid];
              return `<button type="button" class="chip-link" data-open="item" data-id="${esc(pid)}">${itemSprite(p, 28)}<span>${esc(tr(p ? p.n : pid))}</span></button>`;
            }).join('')}
          </div>
        </div>`;
    } else if (kind === 'quest') {
      const qObj = (W.quests || []).find((x) => x.id === id);
      if (!qObj) return;
      html = `
        <div class="modal-hero">
          <div style="flex:1">
            <h2>📜 ${esc(tr(qObj.t))}</h2>
            <div class="muted">${esc(qObj.t)} · <code>${esc(qObj.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(`Lv ${qObj.lv ?? 1}`, '#f5b942')}
              ${qObj.map ? pill(tr(qObj.map), '#38c97a') : ''}
              ${qObj.coins ? pill(`${fmt(qObj.coins)}c`, '#ff8f3f') : ''}
            </div>
          </div>
        </div>
        <div class="modal-section">
          <h3>📖 ${esc(tr(qObj.ch))}</h3>
          <ul style="margin:0;padding-left:18px;font-size:13px">${(qObj.obj || []).map((o) => `<li>${esc(tr(o))}</li>`).join('')}</ul>
        </div>`;
    } else if (kind === 'job') {
      const j = JOB[id];
      if (!j) return;
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${atlasImg('jobs', j.id, 72)}</span>
          <div style="flex:1">
            <h2>${esc(tr(j.n))}</h2>
            <div class="muted">${esc(j.n)} · <code>${esc(j.id)}</code> · Tier ${j.tier}</div>
          </div>
        </div>
        <p>${esc(tr(j.d))}</p>
        <div class="kv-grid">
          <div class="kv-box"><div class="kv-box__k">Max Job Lv</div><div class="kv-box__v">${j.maxJob}</div></div>
          <div class="kv-box"><div class="kv-box__k">HP / Lv</div><div class="kv-box__v">+${j.hp}</div></div>
          <div class="kv-box"><div class="kv-box__k">SP / Lv</div><div class="kv-box__v">+${j.sp}</div></div>
          <div class="kv-box"><div class="kv-box__k">${L('อาวุธที่ใช้ได้', 'Weapons')}</div><div class="kv-box__v" style="font-size:12px">${(j._wt || []).map((w) => tr((W.wtypes && W.wtypes[w]) || w)).join(', ') || '–'}</div></div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('สกิลประจำอาชีพ', 'Job Skills')} (${(j.sk || []).length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${(j.sk || []).map((s) => `
              <button type="button" class="chip-link" style="justify-content:space-between;width:100%;padding:8px 12px" data-open="skill" data-id="${esc(s.id)}">
                <span style="display:flex;align-items:center;gap:10px">${atlasImg('skills', s.icon, 32)}<span style="text-align:left"><strong>${esc(tr(s.n))}</strong><br><span class="muted" style="font-size:11.5px">${esc(tr(s.d))}</span></span></span>
                <span class="num muted">Max ${s.max}</span>
              </button>`).join('')}
          </div>
        </div>`;
    } else if (kind === 'skill') {
      const s = SKILL_MAP[id];
      if (!s) return;
      const boosters = SKILL_BOOSTERS[s.id] || [];
      const lvs = s.lvs || [];
      const fitRunes = Array.isArray(s.runes) ? s.runes.filter((rid) => RUNES[rid]) : [];
      const rsl = Array.isArray(s.rsl) ? s.rsl.filter((x) => x != null) : [];
      const reqList = Array.isArray(s.req) ? s.req : [];
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${atlasImg('skills', s.icon, 68)}</span>
          <div style="flex:1">
            <h2>${esc(tr(s.n))}</h2>
            <div class="muted">${esc(s.n)} · <code>${esc(s.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="chip-link" data-open="job" data-id="${esc(s.jobId)}">🧙 ${esc(tr(s.jobName))}</button>
              ${s.el ? elPill(s.el) : ''}
              ${s.rg ? pill(`Range ${s.rg}`, '#3f95ff') : ''}
              ${pill(`Max Lv ${s.max}`, '#f5b942')}
            </div>
          </div>
        </div>
        <p>${esc(tr(s.d))}</p>
        ${s.grow ? `<div class="modal-section">
          <h3>🌱 ${L('พัฒนาตามเลเวลสกิล', 'As It Levels Up')}</h3>
          <div style="font-size:13px;color:var(--text-1)">${String(s.grow).split(' · ').map((step) => `<div style="margin-bottom:4px">• ${esc(tr(step))}</div>`).join('')}</div>
        </div>` : ''}
        ${reqList.length ? `<div class="modal-section">
          <h3>🔑 ${L('สกิลที่ต้องอัปก่อน', 'Prerequisite Skills')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${reqList.map((rq) => {
              const rqId = Array.isArray(rq) ? rq[0] : rq;
              const rqLv = Array.isArray(rq) ? rq[1] : null;
              const rqSk = SKILL_MAP[rqId];
              return rqSk ? `<button type="button" class="chip-link" data-open="skill" data-id="${esc(rqId)}">${atlasImg('skills', rqSk.icon, 20)}<span>${esc(tr(rqSk.n))}${rqLv ? ` Lv ${rqLv}` : ''}</span></button>` : `<span class="stat-chip">${esc(String(rq))}</span>`;
            }).join('')}
          </div>
        </div>` : ''}
        ${fitRunes.length ? `<div class="modal-section">
          <h3>🔮 ${L('รูนที่ใส่สกิลนี้ได้', 'Compatible Runes')} (${fitRunes.length})</h3>
          ${rsl.length ? `<div class="muted" style="font-size:12px;margin-bottom:8px">${L(`ปลดล็อกช่องรูนที่สกิล Lv ${rsl.join(' และ Lv ')}`, `Rune slots open at skill Lv ${rsl.join(' and Lv ')}`)}</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${fitRunes.map((rid) => `<button type="button" class="chip-link" data-open="rune" data-id="${esc(rid)}">${atlasImg('mats', `bl_rune_${rid}_1`, 22)}<span>${esc(tr(RUNES[rid].n))}</span></button>`).join('')}
          </div>
        </div>` : ''}
        ${lvs.length ? `<div class="modal-section">
          <h3>📈 ${L('ค่าพลังตามเลเวล (Lv 1–' + lvs.length + ')', 'Scaling by Level')}</h3>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Lv</th><th>${L('ความแรง (%)', 'Power (%)')}</th><th>SP</th><th>CD (s)</th></tr></thead>
            <tbody>
              ${lvs.map((row, idx) => `<tr><td class="num">Lv ${idx + 1}</td><td class="num" style="color:var(--gold)">${row[0] != null ? `${row[0]}%` : '–'}</td><td class="num">${row[1] ?? '–'}</td><td class="num">${row[2] ?? '–'}</td></tr>`).join('')}
            </tbody>
          </table></div>
        </div>` : ''}
        ${boosters.length ? `<div class="modal-section">
          <h3>⚔️ ${L('อาวุธที่เสริมสกิลนี้', 'Weapons Boosting This Skill')} (${boosters.length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${boosters.slice(0, 12).map(({ item, boost }) => `<button type="button" class="chip-link" data-open="item" data-id="${esc(item.id)}">${itemSprite(item, 24)}<span>${esc(tr(item.n))}</span><strong style="color:var(--gold)">+${boost[2]}%</strong></button>`).join('')}
          </div>
        </div>` : ''}`;
    } else if (kind === 'map') {
      const mp = MAP[id];
      if (!mp) return;
      const children = (W.maps || []).filter((x) => x.parent === mp.id);
      const fit = S2.mapFit && S2.mapFit[mp.id];
      const mskDict = (S2.monSkills && S2.monSkills.sk) || {};
      const mapQuests = (W.quests || []).filter((q) => q.map === mp.n || q.map === mp.id);
      const isDark = DARK_MAPS.has(mp.id);
      html = `
        <div class="modal-hero">
          <div style="flex:1">
            <h2>🗺️ ${esc(tr(mp.n))}</h2>
            <div class="muted">${esc(mp.n)} · <code>${esc(mp.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(mp.lv || '–', '#f5b942')}
              ${pill(mp.kind || 'field', '#38c97a')}
              ${mp.secret ? pill('SECRET', '#f25c69') : ''}
              ${isDark ? pill(L('🌙 พื้นที่มืด/กลางคืนตลอด', '🌙 Always Night / Dark'), '#6a4fd0') : ''}
              ${mp.parent && MAP[mp.parent] ? `<button type="button" class="chip-link" data-open="map" data-id="${esc(mp.parent)}">↑ ${esc(tr(MAP[mp.parent].n))}</button>` : ''}
            </div>
          </div>
        </div>
        ${(mp.zones || []).length ? `<div class="modal-section"><h3>📌 ${L('โซนย่อย', 'Zones')}</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${mp.zones.map((z) => pill(tr(z), '#3f95ff')).join('')}</div></div>` : ''}
        ${fit ? `<div class="modal-section">
          <h3>🧭 ${L('ความเหมาะสมของสายอาชีพ & สกิลมอนที่ต้องระวัง', 'Recommended Style & Watch Out')}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(fit.best || []).map((b) => pill(`👍 ${L('เหมาะกับ', 'Best')}: ${tr(b)}`, '#38c97a')).join('')}
            ${(fit.watch || []).map((w) => pill(`⚠️ ${tr((mskDict[w] && mskDict[w].n) || w)}`, '#ff8f3f')).join('')}
          </div>
        </div>` : ''}
        <div class="modal-section">
          <h3>👾 ${L('มอนสเตอร์ในแผนที่', 'Spawning Monsters')} (${(mp.mons || []).length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${(mp.mons || []).map((mid) => {
              const m = MON[mid];
              const mlv = mp.mlv && mp.mlv[mid];
              const lvTxt = Array.isArray(mlv) ? (mlv[0] === mlv[1] ? `${mlv[0]}` : `${mlv[0]}–${mlv[1]}`) : (mlv || (m ? m.lv : '?'));
              if (!m) {
                return `<span class="chip-link" style="cursor:default;opacity:0.65" title="${esc(L('ไม่มีรายละเอียดมอนนี้ในข้อมูล wiki ต้นทาง', 'No monster profile in source wiki'))}"><span>${esc(mid)}</span><small class="muted">Lv ${lvTxt}</small></span>`;
              }
              return `<button type="button" class="chip-link" data-open="monster" data-id="${esc(mid)}">${monSprite(m, 26)}<span>${esc(tr(m.n))}${m.boss ? ' 👑' : (m.eliteOf ? ' ⚡' : '')}</span><strong style="color:var(--gold)">Lv ${lvTxt}</strong></button>`;
            }).join('') || '<span class="muted">Safe zone</span>'}
          </div>
        </div>
        ${mapQuests.length ? `<div class="modal-section">
          <h3>📜 ${L('เควสต์ในแผนที่นี้', 'Quests Here')} (${mapQuests.length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${mapQuests.map((q) => `<button type="button" class="chip-link" data-open="quest" data-id="${esc(q.id)}">📜 ${esc(tr(q.t))} <small class="muted">Lv ${q.lv ?? 1}</small></button>`).join('')}
          </div>
        </div>` : ''}
        ${children.length ? `<div class="modal-section"><h3>🪜 ${L('ดันเจี้ยน / ชั้นเชื่อมต่อ', 'Linked Sub-Maps')}</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${children.map((c) => `<button type="button" class="chip-link" data-open="map" data-id="${esc(c.id)}">🗺️ ${esc(tr(c.n))}</button>`).join('')}</div></div>` : ''}`;
    } else if (kind === 'mat') {
      const mat = MAT[id];
      if (!mat) return;
      const droppers = MAT_DROPPERS[mat.id] || [];
      const dish = DISH_BY_ID[mat.id];
      const fish = FISH_BY_ID[mat.id];
      const crop = CROP_BY_MAT[mat.id];
      const ore = ORE_BY_MAT[mat.id];
      const wood = WOOD_BY_MAT[mat.id];
      const smeltOut = SMELT_BY_OUT[mat.id];
      const sellP = matSellPrice(mat);
      const isNoCoco = /^(lc_|fd_)/.test(mat.id);
      const cardMatch = /^bl_card_(.+)$/.exec(mat.id);
      const runeMatch = /^bl_rune_(.+)_([123])$/.exec(mat.id);
      const linkedCard = cardMatch && CARD_BY_MON[cardMatch[1]];
      const linkedRune = runeMatch && RUNES[runeMatch[1]] ? runeMatch[1] : null;
      html = `
        <div class="modal-hero">
          <span class="sprite-box">${atlasImg('mats', mat.id, 64)}</span>
          <div style="flex:1">
            <h2>${esc(tr(mat.n))}${newTag('materials', mat.id)}</h2>
            <div class="muted">${esc(mat.n)} · <code>${esc(mat.id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${dish ? pill(L('อาหาร (Dish)', 'Dish'), '#e667ad') : ''}
              ${fish ? pill(L('ปลา (Fish)', 'Fish'), '#3aa6c4') : ''}
              ${pill(`${L(isNoCoco ? 'มูลค่าอ้างอิง' : 'ราคาขาย', isNoCoco ? 'Ref Value' : 'Sell')}: ${fmtCoin(sellP)}`, '#f5b942')}
              ${isNoCoco ? pill(L('ลุงโกโก้ไม่รับซื้อตรง', 'Not sold to Uncle Coco'), '#f25c69') : ''}
              ${dish ? pill(`Pot ${dish.pot}`, '#9a5cf0') : ''}
              ${dish ? pill(`Lv ${dish.lv}`, '#3f95ff') : ''}
              ${dish ? pill(L('บัฟ 30 นาที', '30m Buff'), '#38c97a') : ''}
              ${mat.rare ? pill('RARE', '#ff8f3f') : ''}
              ${mat.life ? pill('LIFE', '#38c97a') : ''}
            </div>
            ${linkedCard ? `<div style="margin-top:8px"><button type="button" class="chip-link" data-open="card" data-id="${esc(linkedCard.id)}">🃏 ${L('ดูข้อมูลการ์ด & สกิล Lore Art', 'Open Card & Lore Art Details')}</button></div>` : ''}
            ${linkedRune ? `<div style="margin-top:8px"><button type="button" class="chip-link" data-open="rune" data-id="${esc(linkedRune)}">🔮 ${L('ดูข้อมูลรูน & แหล่งดรอปทั้งหมด', 'Open Rune & Drop Maps')}</button></div>` : ''}
          </div>
        </div>
        <p>${esc(tr(mat.d || ''))}</p>
        ${matBrewHtml(mat)}
        ${fish ? `<div class="modal-section">
          <h3>🎣 ${L('ข้อมูลการตกปลา (Fishing)', 'Fishing Details')}</h3>
          <div class="kv-grid">
            <div class="kv-box"><div class="kv-box__k">Lv</div><div class="kv-box__v">${fish.lv}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('เบ็ดที่ต้องการ', 'Rod Tier')}</div><div class="kv-box__v">Rod ${fish.rod}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('ช่วงเวลา', 'Time')}</div><div class="kv-box__v">${esc(L((WHEN_LABELS[fish.when || 0] || WHEN_LABELS[0]).th, (WHEN_LABELS[fish.when || 0] || WHEN_LABELS[0]).en))}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('ราคาขายจริง', 'Real Sell Price')}</div><div class="kv-box__v" style="color:var(--gold)">${fmtCoin(fish.price)}</div></div>
          </div>
          ${(fish.waters || []).length ? `<div style="margin-top:8px;font-size:12.5px"><strong>${L('แหล่งน้ำ:', 'Waters:')}</strong> ${esc(fish.waters.join(', '))}</div>` : ''}
        </div>` : ''}
        ${crop ? `<div class="modal-section">
          <h3>🌱 ${L('ข้อมูลการปลูกผัก (Farming)', 'Farming Details')}</h3>
          <div class="kv-grid">
            <div class="kv-box"><div class="kv-box__k">Lv</div><div class="kv-box__v">${crop.lv}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('เวลาโต', 'Grow Time')}</div><div class="kv-box__v">${crop.mins} min</div></div>
            <div class="kv-box"><div class="kv-box__k">EXP</div><div class="kv-box__v">+${crop.xp}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('ราคาขาย', 'Sell Price')}</div><div class="kv-box__v" style="color:var(--gold)">${fmtCoin(crop.price)}</div></div>
          </div>
        </div>` : ''}
        ${ore ? `<div class="modal-section">
          <h3>⛏️ ${L('ข้อมูลการขุดแร่ (Mining)', 'Mining Details')}</h3>
          <div class="kv-grid">
            <div class="kv-box"><div class="kv-box__k">${L('โหนดแร่', 'Node')}</div><div class="kv-box__v">${esc(tr(ore.n))}</div></div>
            <div class="kv-box"><div class="kv-box__k">Lv / Tier</div><div class="kv-box__v">Lv ${ore.lv} · T${ore.tier}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('จำนวนครั้งขุด', 'Hits')}</div><div class="kv-box__v">${ore.hits} hits</div></div>
            <div class="kv-box"><div class="kv-box__k">EXP</div><div class="kv-box__v">+${ore.xp}</div></div>
          </div>
        </div>` : ''}
        ${wood ? `<div class="modal-section">
          <h3>🪓 ${L('ข้อมูลการตัดไม้ (Woodcutting)', 'Woodcutting Details')}</h3>
          <div class="kv-grid">
            <div class="kv-box"><div class="kv-box__k">${L('ต้นไม้', 'Tree')}</div><div class="kv-box__v">${esc(tr(wood.n))}</div></div>
            <div class="kv-box"><div class="kv-box__k">Lv / Tier</div><div class="kv-box__v">Lv ${wood.lv} · T${wood.tier}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('จำนวนครั้งตัด', 'Hits')}</div><div class="kv-box__v">${wood.hits} hits</div></div>
            <div class="kv-box"><div class="kv-box__k">EXP</div><div class="kv-box__v">+${wood.xp}</div></div>
          </div>
        </div>` : ''}
        ${smeltOut ? `<div class="modal-section">
          <h3>🔥 ${L('สูตรหลอม / แปรรูป (Smelter Recipe)', 'Smelter Recipe')}</h3>
          <div class="kv-grid" style="margin-bottom:8px">
            <div class="kv-box"><div class="kv-box__k">${L('สายสกิล / Lv', 'Skill / Lv')}</div><div class="kv-box__v">${esc(smeltOut.skill.toUpperCase())} Lv ${smeltOut.lv}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('ค่าหลอม', 'Fee')}</div><div class="kv-box__v">${fmtCoin(smeltOut.fee)}</div></div>
            <div class="kv-box"><div class="kv-box__k">${L('มูลค่าอ้างอิง', 'Ref Value')}</div><div class="kv-box__v" style="color:var(--gold)">${fmtCoin(smeltOut.revenue)}</div></div>
            <div class="kv-box"><div class="kv-box__k">EXP</div><div class="kv-box__v">+${smeltOut.xp}</div></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">
            ${smeltOut.inputs.map((inp) => inp.isWild
              ? `<span class="stat-chip">${esc(inp.id)} ×${inp.qty}</span>`
              : `<button type="button" class="chip-link" data-open="mat" data-id="${esc(inp.id)}">${atlasImg('mats', inp.id, 20)}<span>${esc(tr(inp.name))} ×${inp.qty}</span></button>`
            ).join('')}
          </div>
          ${(SMELT_WORK_ORDER_NPCS[mat.id] || []).length ? `<div class="muted" style="font-size:12px">📦 ${L('ส่ง Work Orders ได้ที่:', 'Work Order NPCs:')} ${SMELT_WORK_ORDER_NPCS[mat.id].map((n) => esc(tr(n))).join(', ')} (60% pay)</div>` : ''}
        </div>` : ''}
        ${dish ? `
          <div class="modal-section">
            <h3>🍲 ${L('สูตรและข้อมูลการปรุงอาหาร', 'Cooking & Recipe Details')}</h3>
            <div class="kv-grid" style="margin-bottom:10px">
              <div class="kv-box"><div class="kv-box__k">${L('หม้อต้มที่ต้องใช้', 'Required Pot')}</div><div class="kv-box__v" style="color:var(--gold)">Pot ${dish.pot}</div></div>
              <div class="kv-box"><div class="kv-box__k">${L('เลเวลที่ต้องการ', 'Required Lv')}</div><div class="kv-box__v">Lv ${dish.lv}</div></div>
              <div class="kv-box"><div class="kv-box__k">${L('ค่าปรุงอาหาร', 'Cook Fee')}</div><div class="kv-box__v" style="color:var(--red)">${fmtCoin(dish.cookCost)}</div></div>
              <div class="kv-box"><div class="kv-box__k">${L('มูลค่าอ้างอิง (แผง V)', 'Ref Value (Stall V)')}</div><div class="kv-box__v" style="color:var(--gold);font-weight:800">${fmtCoin(dish.sellPrice)}</div></div>
              <div class="kv-box"><div class="kv-box__k">${L('ส่วนต่างต่อจาน', 'Margin')}</div><div class="kv-box__v" style="color:var(--green);font-weight:700">+${fmtCoin(dish.netProfit)} (+${dish.profitPct}%)</div></div>
              <div class="kv-box"><div class="kv-box__k">${L('EXP ทำอาหาร', 'Cooking EXP')}</div><div class="kv-box__v">+${dish.xp}</div></div>
            </div>
            <div style="margin-bottom:8px">
              <strong>${L('⏱️ ผลบัฟ (นาน 30 นาที):', '⏱️ Buff Effects (30 min duration):')}</strong>
              <div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap">${formatBuff(dish.buff)}</div>
            </div>
            <div>
              <strong>${L('📋 วัตถุดิบที่ต้องใช้ (คลิกดูแหล่งดรอป):', '📋 Required Ingredients (click to inspect):')}</strong>
              <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
                ${dish.ingredients.map((ing) => `<button type="button" class="chip-link" data-open="mat" data-id="${esc(ing.id)}">${atlasImg('mats', ing.id, 20)}<span>${esc(tr(ing.name))} ×${ing.qty}</span><span class="muted">(${fmtCoin(ing.unitPrice)})</span></button>`).join('')}
              </div>
            </div>
          </div>
        ` : ''}
        ${droppers.length ? `
          <div class="modal-section">
            <h3>👾 ${L('ดรอปจากมอนสเตอร์', 'Dropped By')} (${droppers.length})</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${droppers.map(({ mon, ratePct }) => `<button type="button" class="chip-link" data-open="monster" data-id="${esc(mon.id)}">${monSprite(mon, 24)}<span>${esc(tr(mon.n))}</span><strong style="color:var(--green)">${fmtPct(ratePct)}</strong></button>`).join('')}
            </div>
          </div>
        ` : (dish ? `
          <div class="modal-section">
            <div class="muted">🐻 ${L('สถานที่ทำอาหาร: ป้าหมีหม้อดำ ข้างกองไฟกลางค่าย (Auntie Blackpot Bear, Central Campfire)', 'Cook Location: Auntie Blackpot Bear, Central Campfire')}</div>
          </div>
        ` : (mat.from ? `
          <div class="modal-section">
            <div class="muted">${esc(tr(mat.from))}</div>
          </div>
        ` : ''))}${matUsedInHtml(mat)}`;
    } else if (kind === 'rune') {
      const r = RUNES[id];
      if (!r) return;
      const droppers = RUNE_DROPPERS[id] || [];
      const allGroups = groupRuneDroppersByMap(droppers, 'density');
      const realMapCount = allGroups.filter((g) => g.mapId !== '__none__').length;
      const spellEls = SPELL_ELS_BY_RUNE[id] || [];
      const isGun = !!GUN_DROP[id];
      const isFire = !!FIRE_DROP[id];
      const isLow = !!LOW_DROP[id];
      const isProj = !!PROJ_DROP[id];
      const isAA = !!AA_DROP[id];
      const spellMinLv = Number((SPELL_CFG && SPELL_CFG.lv) || 70);
      const spellRatePct = Number((SPELL_CFG && SPELL_CFG.rate) || 0.00002) * 100;
      const spellElLabels = spellEls.map((el) => tr((W.elements && W.elements[el]) || el)).join(' / ');
      const ruleNote = spellEls.length
        ? L(
            `📖 กติการูนร่ายเวท: ดรอปเสริมจากมอนสเตอร์ Lv ${spellMinLv}+ ธาตุ ${spellElLabels} ทุกตัว โอกาส ${fmtPct(spellRatePct)} ต่อตัว (นอกเหนือจากรูนประจำตัว) — ด้านล่างคัดเฉพาะแมพที่มอนเลเวลถึง ${spellMinLv}+ เท่านั้น`,
            `📖 Spell Rune Rule: Drops as an extra ${fmtPct(spellRatePct)} chance from any Lv ${spellMinLv}+ ${spellElLabels} monster alongside its own rune — only maps reaching Lv ${spellMinLv}+ are shown below.`
          )
        : isGun
          ? L(
              `📖 กติการูนปืน: ดรอปจากตระกูลแมงป่อง (แมงป่องแดง / แมงป่องยิงพิษ) แทนรูนเจาะ (อัตรารวม 0.01% ต่อตัว แบ่งสุ่มตามแต่ละรูนปืน)`,
              `📖 Gun Rune Rule: Drops from Red Scorpion / Venom-Shot Scorpion in place of pierce runes (0.01% combined gun-rune roll split across eligible gun runes).`
            )
          : isFire
          ? L(
              `📖 กติการูนไฟ: ดรอปจากซาลาแมนเดอร์ (Salamander) โดยเฉพาะ อัตราราว 0.0025% ต่อตัว ต่อรูน`,
              `📖 Fire Rune Rule: Drops only from the Salamander, about 0.0025% a kill per rune.`
            )
          : isLow
          ? L(
              `📖 กติการูนเลือดต่ำ: ดรอปจากค้างคาว/อิมป์/ปลิง/หนอนรากดำ (0.002% – 0.05%) และบอส Bat King / Baphomet (0.8%) ตามตารางด้านล่าง`,
              `📖 Low-HP Blood Rune Rule: Drops from the bat / imp / leech / blackroot-worm family (0.002% – 0.05%) and the Bat King / Baphomet bosses (0.8%), as listed below.`
            )
          : isProj
          ? L(
              `📖 กติการูนโปรเจกไทล์: ดรอปเสริมจากมอนสเตอร์สายยิงไกล / แยกตัว / ธาตุน้ำ และร่างอีลิตของพวกมัน (มอนทั่วไป 0.002% · อีลิต 0.05%) ควบคู่รูนประจำตัว`,
              `📖 Projectile Rune Rule: Drops from shooting, splitting, and water monsters plus their elites (0.002% normal · 0.05% elite) alongside their own rune.`
            )
          : isAA
          ? L(
              `📖 กติการูนตีปกติ (Basic Attack): ดรอปเฉพาะจากมอนสเตอร์อีลิต (Elite) ทั้งหมด 118 ตัว อัตรา 0.0417% ต่อตัว ต่อรูน (สุ่ม 1 ใน 6 รูนตีปกติ ควบคู่รูนประจำตัว)`,
              `📖 Basic-Attack Rune Rule: Drops exclusively from all 118 Elite monsters at 0.0417% per kill per rune (1 of 6 basic-attack runes alongside its own rune).`
            )
          : L(
              `📖 กติการูนทั่วไป: ดรอปขั้น I จากมอนสเตอร์ในแผนที่ด้านล่าง (รวม ${RUNE_CFG.merge || 3} ชิ้นเป็นขั้นถัดไปฟรี I → II → III ที่แท็บรูนของป๋าหมูหริ่ง)`,
              `📖 Standard Drop Rule: Drops at Tier I from the monsters grouped below (merge ${RUNE_CFG.merge || 3} of a tier into the next for free at Papa Moo's Runes tab).`
            );
      html = `
        <div class="modal-hero">
          <div class="rune-tier-icons">
            ${[1, 2, 3].map((tier) => atlasImg('mats', `bl_rune_${id}_${tier}`, tier === 3 ? 60 : tier === 2 ? 52 : 44)).join('')}
          </div>
          <div style="flex:1">
            <h2>${esc(tr(r.n))}${newTag('runes', id)}</h2>
            <div class="muted">${esc(r.n)} · <code>${esc(id)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${pill(r.kind || 'rune', '#9a5cf0')}
              ${r.on ? pill(r.on, '#3f95ff') : ''}
              ${r.el ? elPill(r.el) : ''}
              ${spellEls.length ? pill(`Lv ${spellMinLv}+`, '#ff8f3f') : ''}
            </div>
          </div>
        </div>
        <div class="modal-section">
          <h3>✨ ${L('ความสามารถแต่ละระดับ', 'Effects by Tier')}</h3>
          ${(r.t || []).map((txt, idx) => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">${atlasImg('mats', `bl_rune_${id}_${idx + 1}`, 26)}<div><strong style="color:var(--gold)">Tier ${idx + 1}:</strong> ${esc(tr(txt))} <span class="muted">(${fmtCoin((r.price || [])[idx])})</span></div></div>`).join('')}
          <div class="rune-rule-note">${esc(ruleNote)}</div>
        </div>
        <div class="modal-section">
          <h3>🗺️ ${L('แผนที่ & มอนสเตอร์ที่ดรอป (จัดกลุ่มตามแมพ)', 'Drop Maps & Monsters (Grouped by Map)')} — ${droppers.length} ${L('มอน', 'monsters')} · ${realMapCount} ${L('แมพ', 'maps')}</h3>
          <div class="rune-modal-controls">
            <input class="input" id="runeModalFilter" type="search" placeholder="${L('กรองชื่อแมพ หรือ ชื่อมอนสเตอร์ในรูนนี้...', 'Filter map or monster name...')}">
            <button type="button" class="btn is-on" data-rmsort="density">${L('จัดกลุ่มแมพมอนเยอะ / เรตสูง', 'Best Rate & Density')}</button>
            <button type="button" class="btn" data-rmsort="level">${L('เรียงตามเลเวลแมพ', 'Sort by Map Lv')}</button>
          </div>
          <div id="runeMapGroups"></div>
        </div>`;
    }

    if (!html) return;
    $('#modalBody').innerHTML = html;
    if (kind === 'rune') {
      let modalSort = 'density';
      let modalFilter = '';
      renderRuneMapGroups(id, modalSort, modalFilter);
      const filterInput = $('#runeModalFilter');
      if (filterInput) {
        filterInput.addEventListener('input', (e) => {
          modalFilter = e.target.value;
          renderRuneMapGroups(id, modalSort, modalFilter);
        });
      }
      $('#modalBody').querySelectorAll('[data-rmsort]').forEach((btn) => {
        btn.addEventListener('click', () => {
          modalSort = btn.dataset.rmsort;
          $('#modalBody').querySelectorAll('[data-rmsort]').forEach((b) => b.classList.toggle('is-on', b === btn));
          renderRuneMapGroups(id, modalSort, modalFilter);
        });
      });
    }
    if (!opts.fromBack) {
      if ($('#modalBackdrop').hidden) { modalStack.length = 0; modalHistDepth = 0; }
      const top = modalStack[modalStack.length - 1];
      if (!top || top.kind !== kind || top.id !== id) {
        modalStack.push({ kind, id });
        if (typeof history.pushState === 'function') {
          history.pushState({ ncModal: true }, '', location.href);
          modalHistDepth++;
        }
      }
    }
    updateModalBack();
    $('#modalBackdrop').hidden = false;
    const dlg = $('#modalDialog');
    if (dlg) dlg.scrollTop = 0;
  }

  function closeModal() {
    const rewind = modalHistDepth;
    modalStack.length = 0;
    modalHistDepth = 0;
    updateModalBack();
    $('#modalBackdrop').hidden = true;
    if (rewind > 0 && typeof history.go === 'function') {
      suppressPop = true;
      history.go(-rewind);
    }
  }

  window.addEventListener('popstate', () => {
    if (suppressPop) { suppressPop = false; return; }
    if ($('#modalBackdrop').hidden) { modalHistDepth = 0; return; }
    modalHistDepth = Math.max(0, modalHistDepth - 1);
    if (modalStack.length > 1) {
      modalStepBack();
    } else {
      modalStack.length = 0;
      modalHistDepth = 0;
      updateModalBack();
      $('#modalBackdrop').hidden = true;
    }
  });

  // ------------------------------------------------------------------ GLOBAL SEARCH
  function runGlobalSearch(rawQuery) {
    const box = $('#globalSearchResults');
    const q = norm(rawQuery);
    if (!q || q.length < 1) {
      box.hidden = true;
      return;
    }

    const hits = [];
    const pushHits = (arr, kind, label, spriteFn, getSub, maxCat = 5) => {
      let catCount = 0;
      for (const x of arr) {
        if (catCount >= maxCat || hits.length >= 40) break;
        const n = x.n || x.t || x.cardName || x.name || '';
        const hay = x._q || biText(x.id, n);
        if (matchesQuery(hay, q)) {
          const newSetKey = { item: 'items', mat: 'materials', rune: 'runes', monster: 'monsters', map: 'maps', job: 'jobs', skill: 'skills', quest: 'quests', card: 'cards', set: 'sets' }[kind];
          const flag = newSetKey && isNew(newSetKey, x.id) ? '🆕 ' : '';
          hits.push({ kind, id: x.id, label: flag + label, title: tr(n), sub: getSub(x), icon: spriteFn(x) });
          catCount++;
        }
      }
    };

    pushHits(W.monsters || [], 'monster', L('มอนสเตอร์', 'Monster'), (m) => monSprite(m, 28), (m) => `${m.n} · Lv ${m._lvLabel}`);
    pushHits(W.items || [], 'item', L('ไอเทม', 'Item'), (it) => itemSprite(it, 28), (it) => `${it.n} · ${it.s}`);
    pushHits(W.sets || [], 'set', L('เซ็ต', 'Set'), () => '🛡️', (s) => `${tr(s.b2)} · ${tr(s.b3)}`);
    pushHits(W.jobs || [], 'job', L('อาชีพ', 'Job'), (j) => atlasImg('jobs', j.id, 28), (j) => `${j.n} · Tier ${j.tier}`);
    pushHits(ALL_SKILLS, 'skill', L('สกิล', 'Skill'), (s) => atlasImg('skills', s.icon, 28), (s) => `${s.n} · ${tr(s.jobName)}`);
    pushHits(W.maps || [], 'map', L('แผนที่', 'Map'), () => '🗺️', (mp) => `${mp.n} · ${mp.lv || ''}`);
    pushHits(W.materials || [], 'mat', L('วัตถุดิบ', 'Material'), (m) => atlasImg('mats', m.id, 28), (m) => `${m.n} · ${fmtCoin(matSellPrice(m))}${brewInfo(m.id) ? ' · 🧪 ' + L('ไม่ดรอป: ปั๊ม/ทำเอง', 'not a drop: brewed') : ''}`);
    pushHits(DISHES_LIST, 'mat', L('อาหาร', 'Dish'), (d) => atlasImg('mats', d.id, 28), (d) => `${d.n} · ${L('ราคาขาย', 'Sell')} ${fmtCoin(d.sellPrice)} · Pot ${d.pot}`);
    pushHits(CARDS_LIST.map((c) => ({ id: c.id, n: c.cardName, ...c })), 'card', L('การ์ด', 'Card'), (c) => atlasImg('mats', c.cardId, 28), (c) => `${tr(c.monName)} · ${fmtCoin(c.stallPrice)}`);
    pushHits(RUNES_LIST, 'rune', L('รูน', 'Rune'), (r) => atlasImg('mats', `bl_rune_${r.id}_1`, 28), (r) => `${r.n} · ${(RUNE_DROPPERS[r.id] || []).length} ${L('มอน', 'mons')} / ${RUNE_MAP_COUNTS[r.id] || 0} ${L('แมพ', 'maps')}`);
    pushHits(W.quests || [], 'quest', L('เควสต์', 'Quest'), () => '📜', (x) => `${tr(x.ch)} · Lv ${x.lv ?? 1}`);

    if (!hits.length) {
      box.innerHTML = `<div class="muted" style="padding:12px;text-align:center">${L('ไม่พบข้อมูลที่ค้นหา', 'No matches found')}</div>`;
      box.hidden = false;
      return;
    }

    box.innerHTML = hits.map((h) => `
      <button type="button" class="search-hit" data-open="${h.kind}" data-id="${esc(h.id)}">
        <span>${h.icon}</span>
        <div class="search-hit__text">
          <div class="search-hit__title">${esc(h.title)}</div>
          <div class="search-hit__sub">${esc(h.label)} · ${esc(h.sub)}</div>
        </div>
      </button>`).join('');
    box.hidden = false;
  }

  // ------------------------------------------------------------------ VIEW DISPATCH & EVENTS
  function renderCurrentView() {
    switch (state.view) {
      case 'overview': renderOverview(); break;
      case 'market': renderMarket(); break;
      case 'highdrops': renderHighDrops(); break;
      case 'guides': renderGuides(); break;
      case 'cooking': renderCooking(); break;
      case 'monsters': renderMonsters(); break;
      case 'items': renderItems(); break;
      case 'craft': renderCraftWeapons(); break;
      case 'sets': renderSets(); break;
      case 'jobs': renderJobs(); break;
      case 'maps': renderMaps(); break;
      case 'drops': renderDrops(); break;
      case 'cards': renderCards(); break;
      case 'runes': renderRunes(); break;
      case 'quests': renderQuests(); break;
      case 'season2': renderSeason2(); break;
      default: renderOverview();
    }
  }

  function closeMobileSidebar() {
    $('#sidebar').classList.remove('is-open');
    $('#sidebarBackdrop').classList.remove('is-open');
  }

  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-view]');
    if (navBtn) {
      setView(navBtn.dataset.view);
      return;
    }
    const openEl = e.target.closest('[data-open]');
    if (openEl) {
      hideHover();
      $('#globalSearchResults').hidden = true;
      openModal(openEl.dataset.open, openEl.dataset.id);
      return;
    }
    if (!e.target.closest('#globalSearchWrap')) {
      $('#globalSearchResults').hidden = true;
    }
  });

  $('#langToggle').addEventListener('click', () => {
    state.lang = state.lang === 'th' ? 'en' : 'th';
    renderNav();
    renderCurrentView();
  });

  $('#globalSearchInput').addEventListener('input', (e) => runGlobalSearch(e.target.value));
  $('#globalSearchInput').addEventListener('focus', (e) => runGlobalSearch(e.target.value));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#globalSearchInput').focus();
    }
    if (e.key === 'Escape') {
      closeModal();
      $('#globalSearchResults').hidden = true;
    }
    if (e.altKey && e.key === 'ArrowLeft' && !$('#modalBackdrop').hidden) {
      e.preventDefault();
      modalBack();
    }
  });

  $('#modalClose').addEventListener('click', closeModal);
  $('#modalBack').addEventListener('click', modalBack);
  $('#modalBackdrop').addEventListener('click', (e) => {
    if (e.target === $('#modalBackdrop')) closeModal();
  });

  $('#mobileMenuBtn').addEventListener('click', () => {
    $('#sidebar').classList.add('is-open');
    $('#sidebarBackdrop').classList.add('is-open');
  });
  $('#sidebarBackdrop').addEventListener('click', closeMobileSidebar);

  window.addEventListener('hashchange', () => {
    const h = location.hash.replace(/^#/, '');
    if (h && NAV_ITEMS.some((x) => x.id === h)) {
      state.view = h;
      renderNav();
      renderCurrentView();
    }
  });

  // Boot
  const initHash = location.hash.replace(/^#/, '');
  if (initHash && NAV_ITEMS.some((x) => x.id === initHash)) {
    state.view = initHash;
  }
  renderNav();
  renderCurrentView();
})();
