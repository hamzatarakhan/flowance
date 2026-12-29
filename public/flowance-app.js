/* ════════════════════════════════════════
   Demo: /?demo shows a year of made-up spending, in its own databases so real data is never touched
   ════════════════════════════════════════ */
const DEMO = window.FlowanceDemo; // sample data, in its own databases

async function seedDemo() {
  let seed = 7; // fixed, so the demo looks the same every time
  const rnd = (a, b) => { seed = (seed * 48271) % 2147483647; return a + (seed % 1000) / 999 * (b - a); };
  const jd = (a, b) => Math.round(rnd(a, b) * 4) / 4;
  // every section has groups, and there is one the user added
  const groups = [
    ['البيت', 'needs'], ['التزامات', 'needs'], ['أكل وشرب', 'needs'], ['مواصلات', 'needs'], ['صحة', 'needs'],
    ['مطاعم وقهوة', 'wants'], ['ترفيه', 'wants'], ['تسوق', 'wants'],
    ['جمعية', 'save'], ['توفير', 'save'], ['أهلي', 'family'],
  ];
  const cats_order = groups.map(([name, section], i) => ({ id: 'demo' + i, name, section, dec: 3, colorIdx: i }));
  const labels = Object.fromEntries(cats_order.map(c => [c.id, c.name]));
  const sections = [
    { id: 'needs', name: 'أساسيات', limit: 480 },
    { id: 'wants', name: 'رفاهية', limit: 140 },
    { id: 'save', name: 'ادخار', limit: 120, save: true },
    { id: 'family', name: 'العيلة', limit: 60 },
  ];
  const now = new Date(), all = [];
  for (let back = 11; back >= 0; back--) {
    const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const month = first.getMonth();
    const key = first.getFullYear() + '-' + String(month + 1).padStart(2, '0');
    const last = back ? new Date(first.getFullYear(), month + 1, 0).getDate() : now.getDate();
    const heavy = [0, 1, 6, 7, 11].includes(month); // heating and air conditioning
    const bill = (name, amount, paid = true) => ({ id: _id(), name, amount, paid: back > 0 || paid, recurring: true });
    const cats = { misc: [] };
    cats_order.forEach(c => { cats[c.id] = []; });
    cats.demo0 = [bill('الإيجار', 180), bill('كهرباء', heavy ? jd(32, 40) : jd(18, 26)), bill('مي', jd(7, 12)), bill('إنترنت', 20, false)];
    cats.demo1 = [bill('قسط السيارة', 90), bill('خط الموبايل', 12)];
    cats.demo6 = [bill('اشتراك نتفليكس', 8)];
    cats.demo8 = [bill('دور الجمعية', 50)];
    cats.demo9 = [bill('حساب التوفير', 25, false)];
    cats.demo10 = [bill('مصروف الأهل', 40)];
    const daily = [];
    const spend = (day, name, amount, group) => {
      if (day >= 1 && day <= last) daily.push({ id: _id(), name, amount, group, date: key + '-' + String(day).padStart(2, '0') });
    };
    for (let day = 1; day <= last; day++) {
      if (rnd(0, 1) < 0.6) spend(day, 'قهوة', jd(0.75, 1.5), 'demo5');
      if (rnd(0, 1) < 0.18) spend(day, 'غدا', jd(3, 4.5), 'demo2');
      if (rnd(0, 1) < 0.06) spend(day, 'تكسي', jd(1.5, 3), 'demo3');
      if (day % 8 === 2) spend(day, 'سوبرماركت', jd(12, 20), 'demo2');
      if (day % 10 === 4) spend(day, 'بنزين', jd(10, 15), 'demo3');
      if (day === 6 || day === 19) spend(day, 'عشا برا', jd(6, 10), 'demo5');
    }
    spend(9, 'حلاق', 5, 'demo4');
    spend(11, 'صيدلية', jd(5, 12), 'demo4');
    spend(12, 'سينما', 10, 'demo6');
    spend(14, ['ملابس', 'حذاء', 'هدية', 'أغراض بيت'][month % 4], jd(14, 30), 'demo7');
    if (month === 2 || month === 4) { spend(18, 'عيدية', 60, 'demo10'); spend(17, 'ملابس العيد', jd(55, 75), 'demo7'); }
    if (month === 7) spend(14, 'طلعة العطلة', 70, 'demo6');
    if (!back) {
      spend(last, 'قهوة', 1.5, 'demo5');
      spend(last, 'غدا', 4, 'demo2');
      spend(last, 'بنزين', 10, 'demo3');
      spend(last, 'هدية', 5); // not filed yet, so the home shows that too
    }
    all.push(...daily);
    const data = { budget: 800, salary: 800, onboarded: true, month_key: key, cats_order, cats, labels, sections };
    if (back) await HISTORY_DB.saveSnapshot(key, { ...data, daily });
    else S = { ...data, daily: all };
  }
  await DB.save(S);
  localStorage.setItem('flowance_profile_demo', JSON.stringify({ name: 'أحمد', photo: '' }));
}

/* ════════════════════════════════════════
   Storage: src/data/idb.ts does the work, behind the Store in src/core/data.ts
   ════════════════════════════════════════ */
const DB = {
  load: () => FlowanceStore.load(),
  // a write that fails must be said out loud, or the money is lost without a word
  save: data => FlowanceStore.save(data).catch(() => toast('ما قدرت أحفظ! شيّك على مساحة الموبايل', 'var(--c-danger)')),
};
const HISTORY_DB = {
  saveSnapshot: (key, data) => FlowanceStore.saveMonth(key, data),
  loadSnapshot: key => FlowanceStore.month(key),
  listSnapshots: () => FlowanceStore.months(),
  deleteSnapshot: key => FlowanceStore.deleteMonth(key),
};

/* ════════════════════════════════════════
   Default Data
   ════════════════════════════════════════ */

function _id() { return Math.random().toString(36).slice(2,9); }

const CAT_COLORS = [
  { color:'#4F8EF7', dim:'rgba(79,142,247,0.10)'  },
  { color:'#2DC9A2', dim:'rgba(45,201,162,0.10)'  },
  { color:'#A97CF8', dim:'rgba(169,124,248,0.10)' },
  { color:'#F2B040', dim:'rgba(242,176,64,0.10)'  },
  { color:'#FF7A9A', dim:'rgba(255,122,154,0.10)' },
  { color:'#38BDF8', dim:'rgba(56,189,248,0.10)'  },
];

let S = null;

/* ════════════════════════════════════════
   Formatting
   ════════════════════════════════════════ */
function f(n, d) { return (+n||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
function fJOD(n) { return f(n,3)+' JOD'; }
function esc(s)  { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* ════════════════════════════════════════
   Calculations
   ════════════════════════════════════════ */
function sub(id)       { return FlowanceCore.sum(S.cats[id]); }
function subPaid(id)   { return FlowanceCore.sum((S.cats[id]||[]).filter(r=>r.paid)); }
function grandTotal()  { return FlowanceCore.billTotals(S).total; }
function grandPaid()   { return FlowanceCore.billTotals(S).paid; }
function paidCount()   { return FlowanceCore.billTotals(S).paidCount; }
function miscTotal()   { return sub('misc'); }

/* ════════════════════════════════════════
   Number Counter Animation
   ════════════════════════════════════════ */

/* ════════════════════════════════════════
   Render
   ════════════════════════════════════════ */

function render() {
  recalc();
  renderListView();

  requestAnimationFrame(initLvSortables);
}

/* ════════════════════════════════════════
   Toggle Paid
   ════════════════════════════════════════ */

/* ════════════════════════════════════════
   Inline Edit
   ════════════════════════════════════════ */
let activeEdit = null;

// The money rules live in src/core/ledger.ts, shared with the tests and, later, a React Native app.
function toWestern(str) { return FlowanceCore.toWestern(str); }

function applyArabicNums(inp) {
  inp.addEventListener('input', () => {
    const v = toWestern(inp.value);
    if (v !== inp.value) { inp.value = v; }
  });
}

function lvStartEdit(el, itemId, catId, field) {
  if (activeEdit) commitEdit();
  const isNum = field === 'amount';
  const item  = (S.cats[catId]||[]).find(r=>r.id===itemId);
  if (!item) return;
  const dec = catId === 'misc' ? 2 : 3;
  const inp = document.createElement('input');
  inp.className = 'lv-i-input ' + (isNum ? 'num' : 'str');
  inp.type = 'text';
  inp.inputMode = isNum ? 'decimal' : 'text';
  inp.value = isNum ? item.amount : item.name;
  if (isNum) { inp.dir = 'ltr'; applyArabicNums(inp); }
  activeEdit = {el, itemId, catId, field, inp, dec, mode: 'lv'};
  el.replaceWith(inp);
  inp.focus(); if (!isNum) inp.select();
  inp.addEventListener('blur',    commitEdit);
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault(); commitEdit();
      if (field === 'name') {
        const row = document.getElementById('lv-item-' + itemId);
        const amtEl = row && row.querySelector('.lv-item-amt');
        if (amtEl) lvStartEdit(amtEl, itemId, catId, 'amount');
      }
    }
    if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
    if (e.key === 'Tab') {
      e.preventDefault(); commitEdit();
      const row = document.getElementById('lv-item-' + itemId);
      if (!row) return;
      const sibling = row.nextElementSibling;
      if (sibling && sibling.classList.contains('lv-item')) {
        const nextItem = (S.cats[catId]||[]).find(r => r.id === sibling.id.replace('lv-item-',''));
        if (nextItem) {
          const nextEl = sibling.querySelector(field === 'name' ? '.lv-item-name' : '.lv-item-amt');
          if (nextEl) nextEl.click();
        }
      }
    }
  });
}

function makeAmtText(amount, dec, catId) {
  return f(amount, dec) + ' ' + (catId === 'misc' ? 'USD' : 'JOD');
}

function commitEdit() {
  if (!activeEdit) return;
  const {itemId, catId, field, inp, dec} = activeEdit; activeEdit = null;
  if (!inp.parentNode) return;
  const item = (S.cats[catId]||[]).find(r=>r.id===itemId);
  if (!item) { inp.remove(); return; }
  if (field === 'amount') { const v = parseFloat(toWestern(inp.value)); if (!isNaN(v) && v >= 0) item.amount = v; }
  else { const v = inp.value.trim(); if (v) item.name = v; }
  DB.save(S);
  const neo = document.createElement('span');
  neo.className = field === 'name' ? 'lv-item-name' : 'lv-item-amt';
  neo.textContent = field === 'amount' ? f(item.amount, dec) : item.name;
  neo.onclick = () => lvStartEdit(neo, itemId, catId, field);
  inp.replaceWith(neo);
  recalc();
}

function cancelEdit() {
  if (!activeEdit) return;
  const {itemId, catId, field, inp, dec} = activeEdit; activeEdit = null;
  if (!inp.parentNode) return;
  const item = (S.cats[catId]||[]).find(r=>r.id===itemId);
  const neo  = document.createElement('span');
  neo.className = field === 'name' ? 'lv-item-name' : 'lv-item-amt';
  neo.textContent = field === 'amount' ? f(item.amount, dec) : item.name;
  neo.onclick = () => lvStartEdit(neo, itemId, catId, field);
  inp.replaceWith(neo);
}

/* ════════════════════════════════════════
   Add / Delete
   ════════════════════════════════════════ */

function showMoveSheet(itemId, fromCatId) {
  const allCats = [
    ...(S.cats_order || []).map(c => ({ id: c.id, name: S.labels?.[c.id] || c.name, colorIdx: c.colorIdx }))
  ].filter(c => c.id !== fromCatId);

  if (!allCats.length) { toast('ما في بنود تانية تنقل إلها', 'var(--c-var)'); return; }

  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-sheet" style="padding-bottom:env(safe-area-inset-bottom,12px)">
      ${sheetHead('move', 'على أي بند ننقلها؟', 'بتنتقل مع مبلغها.')}
      <div class="move-cats-list"></div>
      <button class="confirm-no" style="margin-top:8px;width:100%">إلغاء</button>
    </div>`;
  const list = overlay.querySelector('.move-cats-list');
  allCats.forEach(cat => {
    const pal = cat.id === 'misc' ? { color: '#F2B040' } : (CAT_COLORS[cat.colorIdx % CAT_COLORS.length] || CAT_COLORS[0]);
    const btn = document.createElement('button');
    btn.className = 'move-cat-option';
    btn.innerHTML = `<span class="move-cat-dot" style="background:${pal.color}"></span>${esc(cat.name)}`;
    btn.onclick = () => {
      overlay.remove();
      const item = (S.cats[fromCatId] || []).find(r => r.id === itemId);
      if (!item) return;
      S.cats[fromCatId] = (S.cats[fromCatId] || []).filter(r => r.id !== itemId);
      if (!S.cats[cat.id]) S.cats[cat.id] = [];
      S.cats[cat.id].push(item);
      DB.save(S);
      render();
      toast(`✓ انتقلت «${item.name}» على ${cat.name}`, 'var(--c-ok)');
    };
    list.appendChild(btn);
  });
  overlay.querySelector('.confirm-no').onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  document.body.appendChild(overlay);
}

/* ════════════════════════════════════════
   Recalc + Animate
   ════════════════════════════════════════ */
let _recalcPending = false;
function recalc() {
  if (_recalcPending) return;
  _recalcPending = true;
  requestAnimationFrame(() => { _recalcPending = false; _recalcNow(); });
}
function _recalcNow() {
  window.FlowanceUI.publish(S); // the home screen is React and redraws from the state
  renderListView(); // the sections and groups carry their own totals
}

/* the last three things you paid for, on the home screen */

/* ════════════════════════════════════════
   Toast / Undo
   ════════════════════════════════════════ */
function showUndo(name, fn) {
  const box = document.getElementById('toasts');
  const t   = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span class="toast-msg">انحذف <strong>${esc(name)}</strong></span>
                 <button class="undo-btn">تراجع</button>
                 <div class="t-bar" style="width:100%"></div>`;
  let gone = false;
  const rm = () => { if(gone)return; gone=true; t.classList.add('out'); setTimeout(()=>t.remove(),240); };
  t.querySelector('.undo-btn').addEventListener('click', () => { fn(); toast('رجّعنا "'+name+'"'); rm(); });
  setTimeout(() => t.querySelector('.t-bar').style.width = '0%', 30);
  setTimeout(rm, 5000);
  box.appendChild(t);
}

function toast(msg, color) {
  const box = document.getElementById('toasts');
  const t   = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span class="toast-msg">${esc(msg)}</span>`;
  if (color) t.style.borderColor = color;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(()=>t.remove(),240); }, 2400);
}

/* ════════════════════════════════════════
   Theme
   ════════════════════════════════════════ */
// 'light', 'dark' or 'auto' (follow the phone, the default: nothing is stored)
function setTheme(mode) {
  if (mode === 'auto') localStorage.removeItem('ftheme_ar'); else localStorage.setItem('ftheme_ar', mode);
  const dark = mode === 'auto' ? !matchMedia('(prefers-color-scheme: light)').matches : mode === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  updateThemeIcon(dark);
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
  if (!localStorage.getItem('ftheme_ar')) setTheme('auto');
});
function updateThemeIcon(isDark) {
  const top = getComputedStyle(document.documentElement).getPropertyValue('--top').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top); // the status bar, where the phone uses it
  const ico = document.getElementById('themeIco');
  if (!ico) return;
  if (isDark) ico.innerHTML=`<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;
  else ico.innerHTML=`<path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"/>`;
}
function initTheme() {
  updateThemeIcon(document.documentElement.dataset.theme === 'dark');
}

/* ════════════════════════════════════════
   Tabs
   ════════════════════════════════════════ */
/* ════════════════════════════════════════
   Confirm Sheet
   ════════════════════════════════════════ */
const ART_ICONS = {
  reset: 'M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8M3 3v5h5',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  exit: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  money: 'M3 7a2 2 0 012-2h13v4M3 7v11a2 2 0 002 2h15V9H5a2 2 0 01-2-2M17 14h.01',
  folder: 'M3 7a2 2 0 012-2h4l2 3h8a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 11v6M9 14h6',
  move: 'M5 12h14M13 6l6 6-6 6',
  calendar: 'M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2M3 10h18M8 3v4M16 3v4',
};
// drawn at the top of a sheet: three cards fanned out, and what is about to happen in a circle
function sheetArt(kind) {
  return `<svg class="confirm-art" viewBox="0 0 168 116" aria-hidden="true">
  <rect class="art-card back" x="40" y="22" width="88" height="60" rx="13"/>
  <rect class="art-card mid" x="40" y="22" width="88" height="60" rx="13"/>
  <g class="art-card front"><rect x="40" y="22" width="88" height="60" rx="13"/><path d="M104 40H84M112 54H76M112 66H96"/></g>
  <g class="art-back"><circle cx="124" cy="84" r="22"/><path transform="translate(112 72)" d="${ART_ICONS[kind]}"/></g>
</svg>`;
}

function sheetHead(art, title, note) {
  return `<div class="sheet-head">${sheetArt(art)}<div><p class="confirm-msg">${title}</p><p class="confirm-note">${note}</p></div></div>`;
}

// every question comes the same way: a drawing, what is asked, what it will do.
// more: { art, title, goes, goesTitle, stays } where a line isn't enough
function showConfirm(msg, label, onYes, more) {
  const art = more?.art ?? (label === 'خروج' ? 'exit' : label === 'شهر جديد' ? 'calendar' : 'trash');
  const ask = msg.indexOf('؟') + 1;
  const title = more?.title ?? (ask ? msg.slice(0, ask) : msg);
  const note = more?.title ? msg : msg.slice(ask || msg.length).trim()
    || { trash: 'بعد الحذف ما بترجع.', calendar: 'الشهر اللي خلص بينحفظ بالسجل.' }[art] || '';
  const list = (items, name, cls) => items ? `<div class="${cls}"><b>${name}</b><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>` : '';
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-sheet confirm-rich ask-${art}">
      ${sheetArt(art)}
      <p class="confirm-msg">${title}</p>
      <p class="confirm-note">${note}</p>
      ${more?.goes ? `<div class="confirm-lists">${list(more.goes, more.goesTitle ?? 'بينحذف', art === 'reset' ? 'back' : 'gone')}${list(more.stays, 'بيضل زي ما هو', 'stays')}</div>` : ''}
      <div class="confirm-btns">
        <button class="confirm-yes">${label}</button>
        <button class="confirm-no">إلغاء</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('.confirm-yes').onclick = () => { overlay.remove(); onYes(); };
  overlay.querySelector('.confirm-no').onclick  = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
}

/* ════════════════════════════════════════
   Category Management
   ════════════════════════════════════════ */
// ask for the name first: creating "new group" silently looked like nothing had happened
const GROUP_IDEAS = {
  needs: ['البيت', 'فواتير', 'أقساط', 'أكل وشرب', 'مواصلات', 'صحة'],
  wants: ['ترفيه', 'مطاعم وقهوة', 'تسوق', 'اشتراكات', 'سفر'],
  save: ['جمعية', 'توفير'],
};

/* one tap on a suggested name */
function quickGroup(name, section) {
  makeGroup(name, section);
  DB.save(S);
  render();
}

function setSections(sections) {
  S.sections = sections;
  DB.save(S);
  render();
}

function pickSection(catId) {
  const cat = (S.cats_order || []).find(c => c.id === catId);
  if (!cat) return;
  if (!FlowanceCore.sectionsOf(S).length) return toast('ضيف قسم أول');
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = '<div class="confirm-sheet">' + sheetHead('folder', 'بأي قسم؟', 'بينحسب البند من حصة هالقسم.') + '<div class="move-cats-list"></div><button class="confirm-no">إلغاء</button></div>';
  for (const s of FlowanceCore.sectionsOf(S)) {
    const b = document.createElement('button');
    b.className = 'move-cat-option';
    b.textContent = s.name;
    b.onclick = () => { overlay.remove(); cat.section = s.id; DB.save(S); render(); };
    overlay.querySelector('.move-cats-list').appendChild(b);
  }
  overlay.querySelector('.confirm-no').onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  document.body.appendChild(overlay);
}

function addCategory(section = 'needs') {
  const have = new Set((S.cats_order || []).map(c => groupName(c)));
  const ideas = (GROUP_IDEAS[section] || []).filter(n => !have.has(n));
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <form class="confirm-sheet add-sheet">
      ${sheetHead('folder', 'بند جديد', 'البند بيجمع مصاريف من نوع واحد، مثل «فواتير».')}
      <input class="add-name" placeholder="شو اسمها؟" enterkeyhint="done">
      <div class="add-chips">${ideas.map(n => `<button type="button">${n}</button>`).join('')}</div>
      <button class="scan-apply-btn" type="submit" disabled>ضيف البند</button>
    </form>`;
  document.body.appendChild(overlay);
  const inp = overlay.querySelector('input'), ok = overlay.querySelector('.scan-apply-btn');
  const save = name => {
    if (!name) return;
    overlay.remove();
    if (have.has(name)) return toast(`«${name}» موجود أصلاً`);
    makeGroup(name, section);
    DB.save(S);
    render();
    toast(`✓ انضاف «${name}»`, 'var(--c-day-bd)');
    setTimeout(() => [...document.querySelectorAll('.lv-cat')].at(-1)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
  };
  overlay.querySelectorAll('.add-chips button').forEach(b => { b.onclick = () => save(b.textContent); });
  inp.oninput = () => { ok.disabled = !inp.value.trim(); };
  overlay.querySelector('form').onsubmit = e => { e.preventDefault(); save(inp.value.trim()); };
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  inp.focus({ preventScroll: true });
}

function deleteCategory(catId) {
  const cat = (S.cats_order||[]).find(c=>c.id===catId);
  const name = cat ? (S.labels?.[catId] || cat.name) : catId;
  const count = (S.cats[catId]||[]).length;
  showConfirm(`تحذف بند «${esc(name)}»؟ ${count ? `فيه ${count} دفعة وبتنحذف معه.` : ''}`, 'حذف', () => foldAway(`.lv-cat[data-catid="${catId}"]`, () => {
    S.cats_order = (S.cats_order||[]).filter(c=>c.id!==catId);
    delete S.cats[catId];
    delete S.labels?.[catId];
    DB.save(S);
    render();

    toast('انحذف "'+name+'"', 'var(--c-danger)');
  }));
}

/* ════════════════════════════════════════
   Group Filter Chips
   ════════════════════════════════════════ */

function toggleAllPaid(catId) {
  const items = S.cats[catId] || [];
  if (!items.length) return;
  const allPaid = items.every(r => r.paid);
  items.forEach(r => r.paid = !allPaid);
  DB.save(S);
  render();
}


/* ════════════════════════════════════════
   View Toggle (Cards / List)
   ════════════════════════════════════════ */

function renderListView() {
  const wrap = document.getElementById('listViewArea');
  if (!wrap || !window.FlowanceUI) return;
  // Don't tear down the DOM while a name is being edited inline
  if (activeEdit || wrap.querySelector('.lv-cat-name input, .lv-item-name input, .lv-item-amt input')) return;

  const month = dailyMonthItems();
  const spend = i => ({ id: i.id, name: i.name || 'مصروف', amount: +i.amount || 0, date: i.date });
  const newest = list => list.slice().reverse().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const sections = FlowanceCore.sectionSummary(S, dailyItems(), currentMonthKey());
  const cats = (S.cats_order || []).map(cat => ({
    id: cat.id,
    section: sections.find(s => s.groupIds.includes(cat.id))?.id,
    color: (CAT_COLORS[cat.colorIdx % CAT_COLORS.length] || CAT_COLORS[0]).color,
    label: S.labels?.[cat.id] || cat.name,
    items: S.cats[cat.id] || [],
    total: sub(cat.id),
    spends: newest(month.filter(i => i.group === cat.id)).map(spend),
    dec: cat.dec || 3,
    isMisc: false
  }));
  const known = new Set(cats.map(c => c.id));
  const loose = newest(month.filter(i => !known.has(i.group))).map(spend);

  window.FlowanceUI.listView(wrap, { sections, cats, loose, budget: S.budget || 0 });
}

/* ════════════════════════════════════════
   List View Sortables
   ════════════════════════════════════════ */
let _lvSortables = [];

function _lvInitItemSortable(wrapEl, catId) {
  const inst = Sortable.create(wrapEl, {
    animation: 200,
    handle: '.lv-drag',
    group: 'lv-items',
    ghostClass: 'sort-ghost',
    chosenClass: 'sort-chosen',
    onEnd(evt) {
      const fromWrap  = evt.from;
      const toWrap    = evt.to;
      const fromCatId = fromWrap.closest('.lv-cat')?.dataset.catid;
      const toCatId   = toWrap.closest('.lv-cat')?.dataset.catid;
      if (!fromCatId || !toCatId) return;
      const itemId = evt.item.id.replace('lv-item-', '');

      if (fromCatId === toCatId) {
        const arr    = S.cats[fromCatId] || [];
        const moved  = arr.splice(evt.oldIndex, 1)[0];
        arr.splice(evt.newIndex, 0, moved);
      } else {
        const fromArr = S.cats[fromCatId] || [];
        const item    = fromArr.find(r => r.id === itemId);
        if (!item) return;
        S.cats[fromCatId] = fromArr.filter(r => r.id !== itemId);
        if (!S.cats[toCatId]) S.cats[toCatId] = [];
        S.cats[toCatId].splice(evt.newIndex, 0, item);
        // Show/hide empty labels
        const fromSec = fromWrap.closest('.lv-cat');
        if (fromSec && !S.cats[fromCatId].length) {
          const em = document.createElement('div');
          em.className = 'lv-empty'; em.textContent = 'ما في إشي لسا';
          fromSec.insertBefore(em, fromWrap);
        }
        const toSec = toWrap.closest('.lv-cat');
        if (toSec) toSec.querySelector('.lv-empty')?.remove();
        toast(`✓ انتقلت «${item.name}»`, 'var(--c-ok)');
      }
      DB.save(S);
      recalc();
    }
  });
  _lvSortables.push(inst);
  return inst;
}

function initLvSortables() {
  _lvSortables.forEach(s => { try { s.destroy(); } catch(e){} });
  _lvSortables = [];
  if (typeof Sortable === 'undefined') return; // still loading, or no network: everything but dragging works

  // Groups reorder, and move between sections
  const wrap = document.getElementById('listViewArea');
  for (const box of wrap ? wrap.querySelectorAll('.sec-groups') : []) {
    _lvSortables.push(Sortable.create(box, {
      group: 'lv-cats',
      animation: 200,
      handle: '.lv-cat-drag',
      draggable: '.lv-cat',
      ghostClass: 'sort-ghost',
      chosenClass: 'sort-chosen',
      onEnd(evt) {
        const moved = (S.cats_order || []).find(c => c.id === evt.item.dataset.catid);
        const section = evt.to.dataset.section;
        const order = [...wrap.querySelectorAll('.lv-cat')].map(el => el.dataset.catid);
        // React owns these nodes: put the dragged one back, then let it redraw from the state
        evt.from.insertBefore(evt.item, evt.from.children[evt.oldIndex] || null);
        if (moved) moved.section = section;
        S.cats_order.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        DB.save(S);
        render();
      }
    }));
  }

  // Item-level reorder + cross-category drag
  document.querySelectorAll('#listViewArea .lv-items-wrap').forEach(wrapEl => {
    const catId = wrapEl.closest('.lv-cat')?.dataset.catid;
    if (catId) _lvInitItemSortable(wrapEl, catId);
  });
}

function lvTogglePaid(itemId, catId) {
  const item = (S.cats[catId] || []).find(r => r.id === itemId);
  if (!item) return;
  item.paid = !item.paid;
  DB.save(S);
  document.getElementById('lv-item-' + itemId)?.classList.toggle('paid', item.paid);
  recalc();
}

// a row folds away before it leaves the data
function foldAway(selector, done) {
  const el = [...document.querySelectorAll(selector)].find(e => e.offsetParent);
  if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  el.style.overflow = 'hidden';
  const fold = el.animate(
    [{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0, transform: 'translateX(-40px)' }],
    { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
  // a timer, not the animation's end: the delete must happen even if no frames are drawn
  setTimeout(() => { done(); setTimeout(() => { fold.cancel(); el.style.overflow = ''; }, 120); }, 260);
}

function lvDeleteItem(itemId, catId) {
  showConfirm('تحذف هالدفعة؟', 'حذف', () => foldAway('#lv-item-' + itemId, () => {
    S.cats[catId] = (S.cats[catId] || []).filter(r => r.id !== itemId);
    DB.save(S);
    commitEdit(); // an open inline edit would block the re-render
    renderListView(); // React owns the list rows, so let it remove them
    recalc();
  }));
}

/* ════════════════════════════════════════
   Budget Edit
   ════════════════════════════════════════ */
function editBudget() {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <form class="confirm-sheet add-sheet">
      ${sheetHead('money', 'قديش راتبك بالشهر؟', 'منه بنحسب قديش باقي معك.')}
      <label class="add-amount"><input inputmode="decimal" dir="ltr" placeholder="0" value="${S.budget > 0 ? S.budget : ''}"><span>JOD</span></label>
      <label class="add-payday"><span>بينزل يوم</span><select><option value="0" ${S.payDates ? 'selected' : ''}>بيتغيّر كل شهر</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${!S.payDates && i + 1 === FlowanceCore.payDay(S) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
      <label class="add-payday pay-date" ${S.payDates ? '' : 'hidden'}><span>آخر راتب نزل</span><input type="date" max="${todayKey()}" value="${S.payDates?.at(-1) ?? todayKey()}"></label>
      <button class="scan-apply-btn" type="submit">حفظ</button>
    </form>`;
  document.body.appendChild(overlay);
  const inp = overlay.querySelector('input');
  inp.focus({ preventScroll: true }); inp.select();
  const day = overlay.querySelector('select'), when = overlay.querySelector('.pay-date');
  day.onchange = () => { when.hidden = day.value !== '0'; };
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (!setBudget(inp.value)) return;
    setPayday(day.value, when.querySelector('input').value);
    overlay.remove();
  };
}

// the salary dates with this one in: one close to another is that same salary, corrected
function payDatesWith(date) {
  const apart = d => Math.abs(new Date(d) - new Date(date)) / 864e5;
  return [...(S.payDates ?? []).filter(d => apart(d) > 20), date].sort().slice(-36);
}

// value: a day of the month, or 0 for a salary that moves, with the date it last landed
async function setPayday(value, date) {
  if (Number(value) === 0) {
    const dates = payDatesWith(date || todayKey());
    if (String(dates) === String(S.payDates)) return;
    S.payDates = dates;
  } else {
    const payday = FlowanceCore.payDay({ payday: value });
    if (!S.payDates && payday === FlowanceCore.payDay(S)) return;
    delete S.payDates;
    S.payday = payday;
  }
  // what is on screen moves with today's salary month without starting it over. It never takes the name
  // of an earlier month that was saved: that one would be written over; the next salary day lines them up
  const key = currentMonthKey();
  if (!(S.month_key > key) || !(await FlowanceStore.month(key))) S.month_key = key;
  DB.save(S);
  render();
  recalc();
}

// «نزل الراتب»: for a salary with no fixed day, this is what starts the new month
function salaryArrived() {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <form class="confirm-sheet add-sheet">
      ${sheetHead('calendar', 'نزل الراتب؟ مبروك', 'الشهر اللي خلص بينحفظ بالسجل.')}
      <label class="add-amount"><input inputmode="decimal" dir="ltr" placeholder="0" aria-label="الراتب" value="${S.budget > 0 ? S.budget : ''}"><span>JOD</span></label>
      <label class="add-payday"><span>نزل بتاريخ</span><input type="date" max="${todayKey()}" value="${todayKey()}"></label>
      <button class="scan-apply-btn" type="submit">بلّش شهر الراتب الجديد</button>
    </form>`;
  document.body.appendChild(overlay);
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const [amount, date] = [...overlay.querySelectorAll('input')].map(i => i.value);
    if (!(parseFloat(toWestern(amount).replace(',', '.')) > 0)) return;
    overlay.remove();
    S.payDates = payDatesWith(date || todayKey());
    await DB.save(S);
    await checkMonthRollover(); // the month that ended is saved with its own salary
    setBudget(amount);
    render();
  };
}

function setBudget(value) {
  const n = parseFloat(toWestern(String(value)).replace(',', '.'));
  if (!(n > 0)) return false;
  if (n > (S.budget || 0)) window.dispatchEvent(new CustomEvent('flowance:sound', { detail: 'money' }));
  S.budget = n; DB.save(S);
  recalc();
  return true;
}

/* ════════════════════════════════════════
   Salary Edit
   ════════════════════════════════════════ */

/* ════════════════════════════════════════
   Edit Category Title
   ════════════════════════════════════════ */
function editCatTitle(catId) {
  const lvSec = document.querySelector(`#listViewArea .lv-cat[data-catid="${catId}"]`);
  const lvEl = lvSec ? lvSec.querySelector('.lv-cat-name') : null;
  if (lvEl && !lvEl.querySelector('input')) {
    const cur = lvEl.textContent.trim();
    const catMeta = (S.cats_order||[]).find(c=>c.id===catId);
    const catColor = catMeta ? CAT_COLORS[catMeta.colorIdx % CAT_COLORS.length].color : (catId==='misc'?'#F2B040':'#4F8EF7');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.value = cur;
    inp.style.cssText = `background:transparent;border:none;border-bottom:1.5px solid ${catColor};color:${catColor};font-family:inherit;font-size:12px;font-weight:700;width:100%;outline:none;padding:0;`;
    lvEl.textContent = '';
    lvEl.appendChild(inp);
    inp.focus(); inp.select();
    const commit = () => {
      const v = inp.value.trim();
      const label = v || cur;
      if (!S.labels) S.labels = {};
      S.labels[catId] = label;
      DB.save(S);
      lvEl.textContent = label;
      lvEl.onclick = () => editCatTitle(catId);

      toast('✓ تعدّل الاسم: "'+label+'"', catColor);
    };
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter')  { e.preventDefault(); inp.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); lvEl.textContent = cur; }
    });
  }
}

/* ════════════════════════════════════════
   Export CSV
   ════════════════════════════════════════ */
/* ════════════════════════════════════════
   SCAN / AI IMPORT
   ════════════════════════════════════════ */

let _scanData = null;

// The Gemini key stays on the server; the browser only talks to our own API.
async function aiRequest(path, init) {
  const send = () => fetch(path, { method: 'POST', signal: AbortSignal.timeout?.(20000), ...init });
  const r = await send().catch(send)
    .catch(() => { throw new Error('النت بطيء وما وصل رد. جرّب كمان مرة'); });
  const d = await r.json().catch(() => ({}));
  // Static hosting (GitHub Pages) has no /api routes.
  if (r.status === 404 || r.status === 405) throw new Error('الذكاء الاصطناعي متوفر بنسخة Vercel: flowance-mocha.vercel.app');
  if (!r.ok) throw new Error(d.error || `صار خطأ (${r.status})`);
  return d.text || '';
}

async function transcribeVoice(blob, signal, live) {
  const form = new FormData();
  form.append('file', blob, 'voice');
  if (live) form.append('live', '1'); // a preview while talking: speed over care
  return aiRequest('/api/transcribe', { body: form, ...(signal && { signal }) });
}

let _voiceTranscriptDirty = false;

function onVoiceTranscriptInput() {
  _voiceTranscriptDirty = true;
  updateScanBtn();
}

function showVoiceTranscript(text) {
  const wrap = document.getElementById('scanVoiceTranscriptWrap');
  const box  = document.getElementById('scanVoiceTranscript');
  if (!wrap || !box) return;
  box.value = text;
  wrap.style.display = 'block';
}

function hideVoiceTranscript() {
  const wrap = document.getElementById('scanVoiceTranscriptWrap');
  const box  = document.getElementById('scanVoiceTranscript');
  _voiceTranscriptDirty = false;
  if (box) box.value = '';
  if (wrap) wrap.style.display = 'none';
}

async function runVoiceExtraction(aiCall) {
  const box = document.getElementById('scanVoiceTranscript');
  const edited = (box?.value || '').trim();
  let transcript;
  if (_voiceTranscriptDirty && edited) {
    transcript = edited;
  } else {
    if (!_voiceBlob) throw new Error('سجّل صوتك أول');
    transcript = await transcribeVoice(_voiceBlob);
    showVoiceTranscript(transcript);
    _voiceTranscriptDirty = false;
  }
  if (!transcript.trim()) throw new Error('ما سمعت إشي واضح، جرّب كمان مرة');
  return await aiCall(voicePrompt(transcript));
}

function voicePrompt(transcript) {
  const sections = FlowanceCore.sectionsOf(S);
  const groups = (S.cats_order || []).map(c => {
    const section = sections.find(s => s.id === FlowanceCore.sectionOf(c, sections, groupName(c)));
    return groupName(c) + (section ? ' [' + section.name + ']' : '');
  });
  return 'You are an expert Arabic expense extractor. Extract EVERY single expense item mentioned in the spoken transcript below.\n\n'
    + 'RULES:\n'
    + '- Extract ALL items mentioned with a name and/or amount — miss nothing\n'
    + '- The transcript may also be notes the user pasted: skip headings, totals, sums, balances, dates, times and phone or account numbers\n'
    + '- The "name" field: clean Arabic/English name only, no numbers, no symbols\n'
    + '- The "amount" field: numeric value only (convert Arabic-Indic ٠١٢٣٤٥٦٧٨٩ and spoken numbers to Western digits)\n'
    + '- If amount is missing or unclear, use 0\n'
    + '- The "group" field: the category this spend belongs to. Use one of CATEGORIES exactly, without the part in [brackets]; if none fits, a short new Arabic category name such as البيت, أكل وشرب, مواصلات, تسوق, شخصي, صحة, ترفيه\n'
    + (sections.length ? '- The "section" field: the one of SECTIONS this spend belongs to\n' : '')
    + '- Return ONLY valid JSON, no markdown, no explanation\n\n'
    + 'Format: {"items":[{"name":"...","amount":0.00,"group":"...","section":"..."}]}\n\n'
    + 'CATEGORIES: ' + (groups.join('، ') || 'none') + '\n'
    + (sections.length ? 'SECTIONS: ' + sections.map(s => s.name).join('، ') + '\n' : '')
    + 'Transcript:\n' + transcript;
}

function openScanSheet(mode) {
  document.getElementById('scanOverlay').style.display = 'flex';
  if (mode) setScanMode(mode);
  updateScanBtn();
}

function closeScanSheet() {
  document.getElementById('scanOverlay').style.display = 'none';
  setTimeout(resetScanSheet);
}

function resetScanSheet() {
  document.getElementById('scanResults').style.display = 'none';
  document.getElementById('scanStatus').textContent = '';
  document.getElementById('scanLoader').classList.remove('active');
  if (_voiceRecorder && _voiceRecorder.state === 'recording') _voiceRecorder.stop();
  clearVoiceRecording(false);
  _scanData = null;
  setScanMode('img');
}

let _scanMode = 'img';

function setScanMode(mode) {
  _scanMode = mode;
  document.getElementById('scanImgPanel').style.display = mode === 'img' ? '' : 'none';
  document.getElementById('scanVoicePanel').style.display = mode === 'voice' ? '' : 'none';
  updateScanBtn();
}

function updateScanBtn() {
  const hasImg = document.getElementById('scanPreviewWrap').style.display === 'block';
  const hasVoice = !!_voiceBlob || (_voiceTranscriptDirty && (document.getElementById('scanVoiceTranscript')?.value || '').trim().length > 2);
  const hasContent = _scanMode === 'img' ? hasImg : hasVoice;
  document.getElementById('scanBtn').disabled = !hasContent;
}

/* ── Voice recording ── */
let _voiceBlob = null, _voiceRecorder = null, _voiceStream = null, _voiceTimerInt = null, _voiceStartTs = 0;
let _voiceAsWav = null;
let _voiceAudioCtx = null, _voiceMeter = null, _voiceChunks = [];

function _voiceFmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}

async function toggleVoiceRecording() {
  if (_voiceRecorder && _voiceRecorder.state === 'recording') { await stopVoiceRecording(); return; }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (e) {
    toast('ما سمحت للتطبيق يستخدم المايك', 'var(--c-danger)');
    return;
  }
  _voiceStream = stream;
  _voiceChunks = [];
  // the phone's own recorder: it holds up take after take, where reading raw samples went silent on iPhone
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
  recorder.ondataavailable = e => e.data.size && _voiceChunks.push(e.data);
  recorder.start(1000); // a piece a second, so the words can be written out while you talk
  _voiceRecorder = { state: 'recording', media: recorder, stop: stopVoiceRecording };
  // only so the orb can move with the voice: recording does not depend on it
  try {
    _voiceAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    _voiceMeter = _voiceAudioCtx.createAnalyser();
    _voiceAudioCtx.createMediaStreamSource(stream).connect(_voiceMeter);
  } catch (e) { _voiceMeter = null; }
  _voiceStartTs = Date.now();
  document.getElementById('scanVoiceBtn').classList.add('recording');
  document.getElementById('scanVoiceTimer').textContent = '00:00 — اكبس لتوقف';
  _voiceTimerInt = setInterval(() => {
    document.getElementById('scanVoiceTimer').textContent = _voiceFmtTime(Date.now() - _voiceStartTs) + ' — اكبس لتوقف';
  }, 300);
}

function _encodeVoiceWav(chunks, inputRate) {
  const inputLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const input = new Float32Array(inputLength);
  let offset = 0;
  chunks.forEach(chunk => { input.set(chunk, offset); offset += chunk.length; });
  const outputRate = 16000;
  const ratio = inputRate / outputRate;
  const outputLength = Math.max(0, Math.floor(input.length / ratio));
  const buffer = new ArrayBuffer(44 + outputLength * 2);
  const view = new DataView(buffer);
  const text = (at, value) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + outputLength * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, outputRate, true);
  view.setUint32(28, outputRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, outputLength * 2, true);
  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio));
    let sample = 0;
    for (let j = start; j < end && j < input.length; j++) sample += input[j];
    sample = Math.max(-1, Math.min(1, sample / (end - start)));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

// a recording as the WAV the transcriber takes, and whether anyone spoke: it makes up a sentence for silence
// the take as recorded, whether anything was said in it, and a WAV copy should the server not read it
async function _voiceTake(chunks, type) {
  const blob = new Blob(chunks, { type });
  let heard = blob.size > 0, wav = null;
  const reader = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const audio = await reader.decodeAudioData(await blob.arrayBuffer());
    const samples = audio.getChannelData(0);
    heard = samples.some(v => Math.abs(v) > 0.02);
    wav = () => _encodeVoiceWav([samples], audio.sampleRate);
  } catch (e) { /* a format this browser cannot read back is sent as it is */ }
  reader.close();
  return { blob, heard, wav };
}

async function stopVoiceRecording() {
  if (!_voiceRecorder || _voiceRecorder.state !== 'recording') return;
  _voiceRecorder.state = 'inactive';
  clearInterval(_voiceTimerInt);
  const recorder = _voiceRecorder.media;
  await new Promise(done => { recorder.onstop = done; recorder.stop(); });
  _voiceStream?.getTracks().forEach(t => t.stop());
  _voiceAudioCtx?.close();
  _voiceAudioCtx = _voiceMeter = null;
  const { blob, heard, wav } = await _voiceTake(_voiceChunks, recorder.mimeType);
  _voiceChunks = [];
  _voiceBlob = blob;
  _voiceAsWav = wav;
  document.getElementById('scanVoiceBtn')?.classList.remove('recording');
  if (_voiceBlob.size < 4000 || !heard) {
    _voiceBlob = null;
    // the opening screen says it itself; a second notice would sit on top of its field
    if (document.getElementById('scanOverlay').style.display === 'flex') toast('ما سمعت إشي، حاول مرة أخرى', 'var(--c-danger)');
    updateScanBtn();
    return;
  }
  const audio = document.getElementById('scanVoiceAudio');
  audio.src = URL.createObjectURL(_voiceBlob);
  document.getElementById('scanVoiceIdle').style.display = 'none';
  document.getElementById('scanVoicePreview').style.display = 'flex';
  updateScanBtn();
}

function clearVoiceRecording(reRecord) {
  const audio = document.getElementById('scanVoiceAudio');
  if (audio && audio.src) { URL.revokeObjectURL(audio.src); audio.src = ''; }
  hideVoiceTranscript();
  _voiceBlob = null;
  if (_voiceRecorder?.state === 'recording') { _voiceRecorder.state = 'inactive'; _voiceRecorder.media.stop(); }
  _voiceStream?.getTracks().forEach(t => t.stop());
  if (_voiceAudioCtx && _voiceAudioCtx.state !== 'closed') _voiceAudioCtx.close();
  _voiceAudioCtx = _voiceMeter = null;
  _voiceChunks = [];
  document.getElementById('scanVoicePreview').style.display = 'none';
  document.getElementById('scanVoiceIdle').style.display = '';
  document.getElementById('scanVoiceBtn')?.classList.remove('recording');
  const timerEl = document.getElementById('scanVoiceTimer');
  if (timerEl) timerEl.textContent = 'اكبس وابدأ احكي';
  updateScanBtn();
  if (reRecord) toggleVoiceRecording();
}

function onScanFileSelected(input, then) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  const use = (url, mime) => {
    const img = document.getElementById('scanPreviewImg');
    img.src = url;
    document.getElementById('scanPreviewWrap').style.display = 'block';
    document.getElementById('scanDropZone').style.display = 'none';
    img._base64 = url.split(',')[1];
    img._mime  = mime;
    updateScanBtn();
    then?.();
  };
  reader.onload = e => {
    // Vercel rejects request bodies over 4.5MB, so phone photos are scaled down first.
    const src = new Image();
    src.onload = () => {
      const k = Math.min(1, 2000 / Math.max(src.width, src.height));
      const c = document.createElement('canvas');
      c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(src, 0, 0, c.width, c.height);
      use(c.toDataURL('image/jpeg', 0.85), 'image/jpeg');
    };
    src.onerror = () => use(e.target.result, file.type || 'image/jpeg');
    src.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// a photo picked straight from the + button: show it and read it, no sheet to go through first
function scanPicked(input) {
  if (!input.files[0]) return;
  openScanSheet('img');
  onScanFileSelected(input, () => runScan());
  input.value = ''; // the same photo can be picked again
}

function clearScanImage() {
  const img = document.getElementById('scanPreviewImg');
  img.src = '';
  img._base64 = null;
  img._mime = null;
  document.getElementById('scanPreviewWrap').style.display = 'none';
  document.getElementById('scanDropZone').style.display = '';
  document.getElementById('scanFileInput').value = '';
  updateScanBtn();
}

async function runScan() {
  const img    = document.getElementById('scanPreviewImg');
  const status = document.getElementById('scanStatus');
  const btn    = document.getElementById('scanBtn');

  btn.disabled = true;
  status.className = 'scan-status';
  status.textContent = '';
  document.getElementById('scanResults').style.display = 'none';

  const loader = document.getElementById('scanLoader');
  const setStep = (step) => {
    [1,2].forEach(i => {
      const el = document.getElementById(`loaderStep${i}`);
      const ico = document.getElementById(`loaderIcon${i}`);
      if (i < step) {
        el.className = 'scan-loader-step step-done';
        ico.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="3 8 6 12 13 4"/></svg>`;
      } else if (i === step) {
        el.className = 'scan-loader-step step-active';
        ico.innerHTML = `<div class="scan-spin"></div>`;
      } else {
        el.className = 'scan-loader-step';
        ico.innerHTML = `<div class="scan-dot-idle"></div>`;
      }
    });
  };
  loader.classList.add('active');
  // Update step 1 label based on mode
  const step1Label = document.querySelector('#loaderStep1 .scan-loader-step-label');
  const step1Sub   = document.querySelector('#loaderStep1 .scan-loader-step-sub');
  if (_scanMode === 'voice') {
    step1Label.textContent = 'تحويل الصوت إلى نص';
    step1Sub.textContent   = 'سماع التسجيل وقراءة المصاريف';
  } else {
    step1Label.textContent = 'قراءة الصورة';
    step1Sub.textContent   = 'قراءة المصاريف والمبالغ';
  }
  setStep(1);

  const aiCall = async (text, imgData) => {
    const content = imgData
      ? [{ type: 'image_url', image_url: { url: `data:${imgData.mime};base64,${imgData.base64}` } }, { type: 'text', text }]
      : text;
    return aiRequest('/api/chat', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content }] })
    });
  };

  try {
    // ── Step 1: extract flat list from image or text ───────────────────
    let rawText;
    if (_scanMode === 'voice') {
      rawText = await runVoiceExtraction(aiCall);
    } else {
      rawText = await aiCall(
        `You are an expert Arabic expense extractor with perfect OCR ability. Read this expense image carefully.

RULES:
- Extract EVERY SINGLE line item visible in the image — miss absolutely nothing
- Read both Arabic and English text
- Convert Arabic-Indic numerals (٠١٢٣٤٥٦٧٨٩) to Western digits
- The "name" field: clean item name only, no numbers
- The "amount" field: the numeric amount for that item
- Include ALL rows: expenses, fees, subscriptions, utilities, transport, food, etc.
- If amount is unclear, use 0
- Return ONLY valid JSON, no markdown, no explanation

Format: {"items":[{"name":"...","amount":0.00}]}`,
        { mime: img._mime, base64: img._base64 }
      );
    }

    const rawMatch = rawText.match(/\{[\s\S]*\}/);
    if (!rawMatch) throw new Error('ما قدرت أقرأ المصاريف');
    const { items } = JSON.parse(rawMatch[0]);
    if (!Array.isArray(items) || items.length === 0) throw new Error('ما لقيت مصاريف');

    // ── Step 2: categorize the flat list ─────────────────────────────
    setStep(2);
    const catText = await aiCall(`أنت مساعد مالي شخصي محترف. مهمتك تصنيف قائمة مصاريف إلى مجموعات منطقية بأسماء واقعية وطبيعية بالعربي.

تعليمات التصنيف:
- اقرأ كل البنود أولاً وافهم طبيعتها، ثم قرر التصنيف المناسب
- اسم كل مجموعة يجب أن يعبّر بدقة عن البنود اللي فيها — مش أسماء عامة
- استخدم أسماء طبيعية يستخدمها الناس فعلاً في حياتهم اليومية، مثل:
  "أقساط السيارة والبنزين" لو فيه قسط + بنزين
  "فاتورة الكهرباء والمياه" لو فيه كهرباء + ماء
  "مصاريف الأكل والمطاعم" لو فيه أكل ومطاعم
  "اشتراكات الترفيه" لو فيه نتفليكس وسبوتيفاي
  "مصاريف الأطفال والمدرسة" لو فيه مصاريف تعليمية للأطفال
  "الإيجار والسكن" لو فيه إيجار
  لا تستخدم "متفرقات" إلا كآخر خيار لما فعلاً ما في مكان ثاني
- لا تجبر التقسيم — لو 3 بنود من نوع مختلف وكل واحد وحده، اجمعهم في مجموعة واحدة تصفهم كلهم
- كل بند يظهر في مجموعة واحدة فقط — لا حذف ولا تكرار
- احتفظ بالاسم والمبلغ الأصلي لكل بند بدون تعديل
- أرجع JSON فقط بدون أي شرح أو ماركداون

البنود:
${items.map((it,i) => `${i+1}. ${it.name} — ${it.amount}`).join('\n')}

الصيغة المطلوبة: {"groups":[{"name":"اسم المجموعة","items":[{"name":"...","amount":0.00}]}]}`);

    const catMatch = catText.match(/\{[\s\S]*\}/);
    if (!catMatch) throw new Error('ما قدرت أرتّب المصاريف');

    _scanData = JSON.parse(catMatch[0]);
    if (!Array.isArray(_scanData.groups) || _scanData.groups.length === 0) throw new Error('ما طلع تصنيف، جرّب كمان مرة');

    setStep(3);
    const totalItems = _scanData.groups.reduce((s, g) => s + (g.items||[]).length, 0);
    loader.classList.remove('active');
    renderScanPreview(_scanData);
    status.textContent = `✓ ${totalItems} مصروف في ${_scanData.groups.length} بند`;
  } catch(e) {
    loader.classList.remove('active');
    status.className = 'scan-status err';
    status.textContent = '✗ ' + (e.message || 'صار خطأ');
    _scanData = null;
  } finally {
    btn.disabled = false;
  }
}

const DRAG_DOTS = `<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="5.5" cy="4" r="1.2"/><circle cx="10.5" cy="4" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12" r="1.2"/><circle cx="10.5" cy="12" r="1.2"/></svg>`;
const TRASH_ICO = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="2 4 14 4"/><path d="M12 4l-.8 9H4.8L4 4"/><path d="M6.5 4V3h3v1"/></svg>`;

let _scanSortables = [];

function renderScanPreview(data) {
  const body = document.getElementById('scanResultsBody');
  body.innerHTML = '';
  _scanSortables.forEach(s => { try { s.destroy(); } catch(e){} });
  _scanSortables = [];

  data.groups.forEach((g, gIdx) => {
    g.items = g.items || [];
    const card = document.createElement('div');
    card.className = 'scan-group-card';
    card.style.marginBottom = '12px';
    card.dataset.gidx = gIdx;

    // — header —
    const head = document.createElement('div');
    head.className = 'scan-group-head';
    head.innerHTML = `
      <span class="scan-group-drag">${DRAG_DOTS}</span>
      <input class="scan-group-title-input" value="${esc(g.name)}" placeholder="اسم المصروف">
      <span class="scan-group-meta" id="scan-meta-${gIdx}"></span>
      <button class="scan-group-del" title="حذف البند">${TRASH_ICO}</button>`;
    head.querySelector('.scan-group-title-input').addEventListener('input', e => {
      _scanData.groups[gIdx].name = e.target.value;
    });
    head.querySelector('.scan-group-del').addEventListener('click', () => deleteScanGroup(gIdx));
    card.appendChild(head);

    // — destination (new group / existing group) —
    const dest = document.createElement('div');
    dest.className = 'scan-group-dest';
    const opts = (S.cats_order || [])
      .map(c => `<option value="${esc(c.id)}"${g.targetId === c.id ? ' selected' : ''}>${esc((S.labels && S.labels[c.id]) || c.name || 'بند')}</option>`)
      .join('');
    dest.innerHTML = `
      <span class="scan-group-dest-label">الوجهة</span>
      <select class="scan-group-dest-select">
        <option value=""${g.targetId ? '' : ' selected'}>➕ بند جديد</option>
        ${opts}
      </select>`;
    const sel = dest.querySelector('.scan-group-dest-select');
    const syncDest = () => {
      const titleInput = head.querySelector('.scan-group-title-input');
      titleInput.disabled = !!_scanData.groups[gIdx].targetId;
      titleInput.style.opacity = titleInput.disabled ? '.5' : '';
    };
    sel.addEventListener('change', e => {
      _scanData.groups[gIdx].targetId = e.target.value || null;
      syncDest();
    });
    syncDest();
    card.appendChild(dest);

    // — items —
    const itemsWrap = document.createElement('div');
    itemsWrap.id = `scan-items-${gIdx}`;
    g.items.forEach((it, iIdx) => itemsWrap.appendChild(makeScanItemRow(gIdx, iIdx, it)));
    card.appendChild(itemsWrap);

    // — add item —
    const addBtn = document.createElement('button');
    addBtn.className = 'scan-add-item-btn';
    addBtn.textContent = '+ ضيف مصروف';
    addBtn.addEventListener('click', () => addScanItem(gIdx));
    card.appendChild(addBtn);

    body.appendChild(card);
    updateScanMeta(gIdx);

    // sortable items
    if (typeof Sortable !== 'undefined') {
      _scanSortables.push(Sortable.create(itemsWrap, {
        animation: 150, handle: '.scan-item-drag', ghostClass: 'sort-ghost',
        onEnd(evt) {
          if (evt.oldIndex === evt.newIndex) return;
          const arr = _scanData.groups[gIdx].items;
          arr.splice(evt.newIndex, 0, arr.splice(evt.oldIndex, 1)[0]);
          updateScanMeta(gIdx);
        }
      }));
    }
  });

  // sortable groups
  if (typeof Sortable !== 'undefined') {
    _scanSortables.push(Sortable.create(body, {
      animation: 150, handle: '.scan-group-drag', ghostClass: 'sort-ghost',
      onEnd(evt) {
        if (evt.oldIndex === evt.newIndex) return;
        _scanData.groups.splice(evt.newIndex, 0, _scanData.groups.splice(evt.oldIndex, 1)[0]);
        renderScanPreview(_scanData);
      }
    }));
  }

  document.getElementById('scanResults').style.display = 'flex';
}

function makeScanItemRow(gIdx, iIdx, it) {
  const row = document.createElement('div');
  row.className = 'scan-item-row';
  row.dataset.iidx = iIdx;
  row.innerHTML = `
    <span class="scan-item-drag">${DRAG_DOTS}</span>
    <input class="scan-item-name-input" value="${esc(it.name)}" placeholder="اسم المصروف">
    <input class="scan-item-amt-input" value="${(+it.amount||0).toFixed(2)}" inputmode="decimal" placeholder="0.00">
    <button class="scan-item-del">${TRASH_ICO}</button>`;
  row.querySelector('.scan-item-name-input').addEventListener('input', e => {
    _scanData.groups[gIdx].items[iIdx].name = e.target.value;
  });
  row.querySelector('.scan-item-amt-input').addEventListener('input', e => {
    const v = parseFloat(toWestern(e.target.value)) || 0;
    _scanData.groups[gIdx].items[iIdx].amount = v;
    updateScanMeta(gIdx);
  });
  row.querySelector('.scan-item-del').addEventListener('click', () => deleteScanItem(gIdx, iIdx));
  return row;
}

function updateScanMeta(gIdx) {
  const g = _scanData.groups[gIdx];
  const items = g.items || [];
  const total = items.reduce((s, it) => s + (+it.amount || 0), 0);
  const el = document.getElementById(`scan-meta-${gIdx}`);
  if (el) el.textContent = `${items.length} مصروف · ${total.toFixed(2)}`;
}

function deleteScanGroup(gIdx) {
  _scanData.groups.splice(gIdx, 1);
  renderScanPreview(_scanData);
}

function deleteScanItem(gIdx, iIdx) {
  _scanData.groups[gIdx].items.splice(iIdx, 1);
  const wrap = document.getElementById(`scan-items-${gIdx}`);
  if (wrap) {
    const rows = wrap.querySelectorAll('.scan-item-row');
    rows[iIdx]?.remove();
    // re-index remaining rows
    wrap.querySelectorAll('.scan-item-row').forEach((r, i) => r.dataset.iidx = i);
  }
  updateScanMeta(gIdx);
}

function addScanItem(gIdx) {
  const newItem = { name: '', amount: 0 };
  _scanData.groups[gIdx].items.push(newItem);
  const iIdx = _scanData.groups[gIdx].items.length - 1;
  const wrap = document.getElementById(`scan-items-${gIdx}`);
  if (wrap) {
    const row = makeScanItemRow(gIdx, iIdx, newItem);
    wrap.appendChild(row);
    row.querySelector('.scan-item-name-input').focus();
  }
  updateScanMeta(gIdx);
}

function applyScanResults() {
  if (!_scanData?.groups) return;
  const COLORS = CAT_COLORS;
  let colorIdx = S.cats_order.length % COLORS.length;
  let added = 0, merged = 0;

  _scanData.groups.forEach(g => {
    const rows = (g.items||[]).map(it => ({
      id: 'r' + Date.now() + Math.random().toString(36).slice(2,5),
      name: it.name || 'مصروف',
      amount: parseFloat(toWestern(String(it.amount))) || 0,
      paid: false
    }));

    if (g.targetId && S.cats[g.targetId]) {
      S.cats[g.targetId] = (S.cats[g.targetId] || []).concat(rows);
      merged++;
      return;
    }

    const id = 'g' + Date.now() + Math.random().toString(36).slice(2,5);
    S.cats[id] = rows;
    S.cats_order.push({ id, name: g.name, colorIdx: colorIdx % COLORS.length });
    S.labels = S.labels || {};
    S.labels[id] = g.name;
    colorIdx++;
    added++;
  });

  DB.save(S);
  render();
  closeScanSheet();
  const parts = [];
  if (added) parts.push(`${added} بند جديد`);
  if (merged) parts.push(`${merged} بند موجود`);
  toast(`✓ انضافوا على ${parts.join(' و ')}`, 'var(--c-paid)');
}

function exportCSV() {
  if (typeof XLSX === 'undefined') { toast('تصدير Excel بده إنترنت، جرّب كمان شوي', 'var(--t-low)'); return; }

  const now    = new Date();
  const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const monthName = months[now.getMonth()] + ' ' + now.getFullYear();
  const wb = XLSX.utils.book_new();

  /* ── Helper: styled cell ── */
  const C = (v, bold, bg, color, numFmt) => ({
    v, t: typeof v === 'number' ? 'n' : 's',
    s: {
      font:      { bold: !!bold, color: { rgb: color||'111126' }, name:'Calibri', sz:11 },
      fill:      bg ? { patternType:'solid', fgColor:{ rgb: bg } } : undefined,
      alignment: { horizontal: typeof v==='number' ? 'right' : 'right', vertical:'center', wrapText: false },
      numFmt:    numFmt || (typeof v === 'number' ? '#,##0.000' : undefined),
      border:    { bottom:{ style:'thin', color:{ rgb:'CCCCDD' } } }
    }
  });

  /* ══════════════════════════
     SHEET 1 — ملخص الشهر
  ══════════════════════════ */
  const bgt      = S.budget ?? 0;
  const grand    = grandTotal();
  const paid     = grandPaid();
  const ms       = miscTotal();
  const daily    = dailyMonthTotal();
  const rem      = bgt - grand - daily;
  const pct      = bgt > 0 ? ((grand + daily) / bgt * 100) : 0;

  const sumRows = [
    [ C('تحويشتي — تقرير مالي شهري', true, '0D0D1C', 'EEEEF5'), C(''), C('') ],
    [ C(monthName, false, '171730', '9696C8'), C(''), C('') ],
    [ C(''), C(''), C('') ],
    [ C('البيان', true, '1A1A36', '9696C8'), C('المبلغ', true, '1A1A36', '9696C8'), C('العملة', true, '1A1A36', '9696C8') ],
    [ C('الميزانية الشهرية', true), C(bgt, true, null, '111126'), C('JOD') ],
    [ C('إجمالي المصاريف'), C(grand), C('JOD') ],
    [ C('المدفوع حتى الآن'), C(paid, false, '0C2A1F', '2DC9A2'), C('JOD') ],
    [ C('غير المدفوع'), C(grand - paid, false, '2A0C0C', 'FF7070'), C('JOD') ],
    [ C('المصاريف اليومية'), C(daily), C('JOD') ],
    [ C('المتبقي من الميزانية'), C(rem, false, rem >= 0 ? '0C2A1F' : '2A0C0C', rem >= 0 ? '2DC9A2' : 'FF7070'), C('JOD') ],
    [ C('إجمالي المتغير (USD)'), C(ms, false, null, '111126', '#,##0.00'), C('USD') ],
    [ C(''), C(''), C('') ],
    [ C('نسبة الإنفاق'), C(+(pct.toFixed(1)), false, null, '111126', '0.0"%"'), C('من الميزانية') ],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(sumRows);
  ws1['!cols']  = [{wch:32},{wch:16},{wch:10}];
  ws1['!rows']  = [{hpt:28},{hpt:20},{hpt:8},{hpt:22}];
  ws1['!merges']= [{s:{r:0,c:0},e:{r:0,c:2}},{s:{r:1,c:0},e:{r:1,c:2}}];
  XLSX.utils.book_append_sheet(wb, ws1, 'ملخص الشهر');

  /* ══════════════════════════
     SHEET 2 — تفاصيل المصاريف
  ══════════════════════════ */
  const detRows = [
    [ C('البند', true, '1A1A36', '9696C8'), C('الاسم', true, '1A1A36', '9696C8'),
      C('المبلغ', true, '1A1A36', '9696C8'), C('العملة', true, '1A1A36', '9696C8'),
      C('الحالة', true, '1A1A36', '9696C8') ]
  ];

  const catColors = ['0D1A2E','0D2218','1A0D2E','2A1A05','2A0D1A','051A2A'];

  (S.cats_order||[]).forEach((cat, ci) => {
    const label  = S.labels?.[cat.id] || cat.name;
    const rowBg  = catColors[cat.colorIdx % catColors.length];
    const items  = S.cats[cat.id] || [];
    items.forEach(item => {
      const paid = item.paid;
      const bg   = paid ? '0A2218' : null;
      const tc   = paid ? '2DC9A2' : '111126';
      detRows.push([
        C(label,      false, bg, paid ? '2DC9A2' : '9696C8'),
        C(item.name,  false, bg, tc),
        C(+item.amount, false, bg, tc),
        C('JOD',      false, bg, tc),
        C(paid ? '✓ مدفوع' : '—', false, bg, tc),
      ]);
    });
    if (items.length) {
      const catTotal = sub(cat.id);
      const catPaid  = subPaid(cat.id);
      detRows.push([
        C('مجموع: '+label, true, '111126', '7272AA'),
        C(''),
        C(catTotal, true, '111126', '7272AA'),
        C('JOD', true, '111126', '7272AA'),
        C(catPaid > 0 ? `مدفوع ${f(catPaid,3)}` : '', false, '111126', '2DC9A2'),
      ]);
      detRows.push([C(''),C(''),C(''),C(''),C('')]);
    }
  });

  // Misc
  const miscItems = S.cats.misc || [];
  if (miscItems.length) {
    const miscLabel = S.labels?.misc || 'متفرقات';
    miscItems.forEach(item => {
      const paid = item.paid;
      const bg   = paid ? '0A2218' : null;
      const tc   = paid ? '2DC9A2' : '111126';
      detRows.push([
        C(miscLabel, false, bg, paid ? '2DC9A2' : 'F2B040'),
        C(item.name, false, bg, tc),
        C(+item.amount, false, bg, tc, '#,##0.00'),
        C('USD',    false, bg, tc),
        C(paid ? '✓ مدفوع' : '—', false, bg, tc),
      ]);
    });
    detRows.push([
      C('مجموع: '+miscLabel, true, '111126', '7272AA'), C(''),
      C(ms, true, '111126', '7272AA', '#,##0.00'), C('USD', true, '111126', '7272AA'), C(''),
    ]);
  }

  const ws2 = XLSX.utils.aoa_to_sheet(detRows);
  ws2['!cols'] = [{wch:26},{wch:26},{wch:14},{wch:8},{wch:16}];
  XLSX.utils.book_append_sheet(wb, ws2, 'تفاصيل المصاريف');

  /* ── Export ── */
  const fname = `tahweeshti-${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}.xlsx`;
  XLSX.writeFile(wb, fname);
  toast('جهز ملف Excel ✓', 'var(--c-day-bd)');
}

/* ════════════════════════════════════════
   Month Label
   ════════════════════════════════════════ */
const MONTHS_AR = FlowanceCore.MONTHS_AR;

// «this month» runs from one salary day to the next; with no salary day it is the calendar month
function currentMonthKey() { return FlowanceCore.cycleKey(new Date(), FlowanceCore.payDay(S)); }
function monthKeyToLabel(key) { return key ? FlowanceCore.salaryLabel(key, FlowanceCore.payDay(S)) : ''; }

/* ════════════════════════════════════════
   Monthly History
   ════════════════════════════════════════ */
let _viewSnap = null;
let _snapOrigin = 'history';

async function openHistorySheet() {
  const overlay = document.getElementById('historyOverlay');
  overlay.style.display = 'flex';
  const listEl = document.getElementById('historyList');
  listEl.innerHTML = '<div class="history-empty">عم يحمّل...</div>';
  const curKey = S.month_key || currentMonthKey();
  document.getElementById('historyCurLabel').textContent = monthKeyToLabel(curKey);
  const snapshots = await HISTORY_DB.listSnapshots();
  if (!snapshots.length) {
    listEl.innerHTML = '<div class="history-empty">ما في شهور محفوظة لسا<br><span style="font-size:11px;opacity:.6">اكبس «شهر جديد» لتحفظ هالشهر</span></div>';
    return;
  }
  listEl.innerHTML = '';
  snapshots.forEach(snap => {
    const { total: catTot, paid: catPaid, count: itemCnt } = FlowanceCore.billTotals(snap);
    const item = document.createElement('div');
    item.className = 'history-month-item';
    item.innerHTML = `
      <div class="history-month-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      </div>
      <div class="history-month-info">
        <div class="history-month-name">${monthKeyToLabel(snap.key)}</div>
        <div class="history-month-meta">${itemCnt} دفعة · ${f(catPaid,3)} JOD مدفوع</div>
      </div>
      <div class="history-month-total">${f(catTot + dailyTotalFor(snap.key),3)}</div>
      <button class="history-month-del" title="حذف" onclick="deleteHistorySnap('${snap.key}',event)">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="2 4 14 4"/><path d="M12 4l-.8 9H4.8L4 4"/><path d="M6 4V3h4v1"/></svg>
      </button>`;
    item.addEventListener('click', () => { _snapOrigin = 'history'; openSnapshotView(snap); });
    listEl.appendChild(item);
  });
}

function closeHistorySheet() {
  document.getElementById('historyOverlay').style.display = 'none';
}

async function deleteHistorySnap(key, e) {
  e.stopPropagation();
  showConfirm(`تحذف سجل ${monthKeyToLabel(key)}؟`, 'حذف', async () => {
    await HISTORY_DB.deleteSnapshot(key);
    toast('انحذف السجل', 'var(--c-danger)');
    openHistorySheet();
  });
}

function openSnapshotView(snap) {
  _viewSnap = snap;
  closeHistorySheet();
  document.getElementById('yearView').style.display = 'none';
  const view = document.getElementById('historyView');
  view.style.display = 'flex';
  document.getElementById('historyViewTitle').textContent = monthKeyToLabel(snap.key);
  const body = document.getElementById('historyViewBody');
  body.innerHTML = '';

  const miscItems = snap.cats?.misc || [];
  const listed    = FlowanceCore.billTotals(snap);
  const grandTot  = listed.total + FlowanceCore.sum(miscItems);
  const grandPaid = listed.paid + FlowanceCore.sum(miscItems.filter(r=>r.paid));
  const bgt       = snap.budget || 0;
  const sal       = snap.salary || 0;
  const remaining = sal > 0 ? sal - grandTot : null;

  // ── Hero (same as main view) ───────────────────────────────────────
  const hero = document.createElement('div');
  hero.className = 'hero-card';
  hero.innerHTML = `
    <div class="hero-divider">
      <div class="hero-col" style="padding-right:0;padding-left:16px;">
        <div class="hero-lbl">الراتب الشهري</div>
        <span class="salary-val" style="cursor:default">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:22px;font-weight:700">${sal>0?f(sal,3):'—'}</span>
          ${sal>0?'<span class="salary-cur">JOD</span>':''}
        </span>
      </div>
      <div class="hero-col" style="padding-right:16px;padding-left:0;">
        <div class="hero-lbl">المتبقي بعد المصاريف</div>
        <div style="display:flex;align-items:baseline;gap:5px;margin-top:2px;">
          <span class="remaining-val ${remaining===null?'zero':remaining<0?'neg':''}" style="cursor:default">
            ${remaining===null?'—':f(Math.abs(remaining),3)}
          </span>
          ${remaining!==null?'<span class="salary-cur">JOD</span>':''}
        </div>
        <span class="hero-sub" style="color:${remaining!==null&&remaining<0?'var(--c-danger)':''}">
          ${remaining!==null&&remaining<0?'تجاوز الراتب':''}
        </span>
      </div>
    </div>`;
  if (sal > 0) body.appendChild(hero); // an empty salary card says nothing

  // ── Stats grid ────────────────────────────────────────────────────
  const stats = document.createElement('div');
  stats.className = 'stats-grid';
  const unpaid = grandTot - grandPaid;
  const paidCntAll = (snap.cats_order||[]).reduce((a,c)=>a+(snap.cats[c.id]||[]).filter(r=>r.paid).length,0)
                   + miscItems.filter(r=>r.paid).length;
  stats.innerHTML = `
    <div class="stat-card paid-c">
      <div class="stat-lbl">المدفوع ✓</div>
      <div class="stat-amt"><span>${f(grandPaid,3)}</span><span class="stat-cur">JOD</span></div>
      <div class="stat-sub">${paidCntAll} دفعة مدفوعة</div>
    </div>
    <div class="stat-card combined">
      <div class="stat-lbl">المجموع الكلي</div>
      <div class="stat-amt"><span>${f(grandTot,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">لسا ما اندفع</div>
      <div class="stat-amt" style="color:${unpaid>0?'var(--c-danger)':'var(--c-ok)'}"><span>${f(unpaid,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">عدد الدفعات</div>
      <div class="stat-amt"><span>${(snap.cats_order||[]).reduce((a,c)=>a+(snap.cats[c.id]||[]).length,0)+miscItems.length}</span></div>
    </div>`;
  body.appendChild(stats);

  // ── Budget bar ────────────────────────────────────────────────────
  if (bgt > 0) {
    const bgtUsed = grandTot + dailyTotalFor(snap.key);
    const bgtPct  = Math.min(bgtUsed / bgt * 100, 100).toFixed(1);
    const bgtOver = bgtUsed > bgt;
    const bgtCard = document.createElement('div');
    bgtCard.className = 'budget-card';
    bgtCard.innerHTML = `
      <div class="budget-top">
        <span class="budget-title">راتب الشهر</span>
        <span class="budget-amt" style="color:${bgtOver?'var(--c-danger)':'var(--t-mid)'}">${f(bgtUsed,3)} / ${f(bgt,3)} JOD</span>
      </div>
      <div class="budget-track"><div class="budget-fill" style="width:${bgtPct}%;background:${bgtOver?'var(--c-danger)':'var(--c-ess)'}"></div></div>
      <div class="budget-sub">${bgtOver?'زدت عن راتبك بـ '+f(bgtUsed-bgt,3)+' JOD':'باقي '+f(bgt-bgtUsed,3)+' JOD'}</div>`;
    body.appendChild(bgtCard);
  }

  // ── Divider ───────────────────────────────────────────────────────
  const panel = document.createElement('div');
  panel.className = 'panel panel-main';
  panel.style.cssText = 'margin:0 12px;';
  panel.innerHTML = `
    <div class="panel-head">
      <div><div class="panel-title">مصاريف ${monthKeyToLabel(snap.key)}</div></div>
      <span class="cur-badge">JOD</span>
    </div>
    <div class="col-head">
      <span class="ch ch-chk"></span>
      <span class="ch ch-name">الاسم</span>
      <span class="ch ch-amt">المبلغ</span>
    </div>`;
  body.appendChild(panel);

  // ── Categories (same structure, read-only) ─────────────────────────
  const catsWrap = document.createElement('div');
  catsWrap.style.cssText = 'padding: 0 12px 32px; display:flex; flex-direction:column; gap:10px;';

  const renderSnapCat = (label, colorStyle, dimStyle, items, catBudget) => {
    if (!items.length) return;
    const total   = items.reduce((a,r)=>a+(+r.amount||0),0);
    const paidCnt = items.filter(r=>r.paid).length;
    const sec     = document.createElement('div');
    sec.className = 'cat-section';
    const catBgtPct = (catBudget||0)>0 ? Math.min(total/catBudget*100,100).toFixed(1) : 0;
    sec.innerHTML = `
      <div class="cat-head" style="--cat-color:${colorStyle};--cat-dim:${dimStyle}">
        <div class="cat-head-left">
          <div class="cat-title-row"><span class="cat-name">${esc(label)}</span></div>
          <span class="cat-count">${paidCnt}/${items.length} مدفوع · ${fJOD(total)}</span>
          ${(catBudget||0)>0?`<div class="cat-budget-row">
            <div class="cat-budget-track"><div class="cat-budget-fill" style="width:${catBgtPct}%"></div></div>
            <span class="cat-budget-lbl">${f(total,3)} / ${f(catBudget,3)} JOD</span>
          </div>`:''}
        </div>
      </div>
      <div class="cat-rows-wrap" style="pointer-events:none"><div class="snap-rows-inner"></div></div>`;
    const rowsEl = sec.querySelector('.snap-rows-inner');
    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'e-row' + (item.paid?' paid':'');
      row.innerHTML = `
        <div class="check-wrap${item.paid?' chk':''}">
          <svg class="check-icon" viewBox="0 0 12 12" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><polyline points="1.5 6 4.5 9 10.5 3"/></svg>
        </div>
        <div class="row-content">
          <span class="row-name">${esc(item.name)}</span>
          ${item.recurring?'<span class="row-rec-ico">↺</span>':''}
          <span class="row-amt">${fJOD(+item.amount||0)}</span>
        </div>`;
      rowsEl.appendChild(row);
    });
    catsWrap.appendChild(sec);
  };

  (snap.cats_order||[]).forEach(cat => {
    const pal = CAT_COLORS[cat.colorIdx % CAT_COLORS.length] || CAT_COLORS[0];
    renderSnapCat(snap.labels?.[cat.id]||cat.name, pal.color, pal.dim, snap.cats[cat.id]||[], cat.budget);
  });
  renderSnapCat(snap.labels?.misc||'متفرقات', '#F2B040', '#F2B04022', miscItems, 0);
  body.appendChild(catsWrap);
}

function closeSnapshotView() {
  document.getElementById('historyView').style.display = 'none';
  _viewSnap = null;
  if (_snapOrigin === 'year') {
    document.getElementById('yearView').style.display = 'flex';
  } else {
    openHistorySheet();
  }
}

/* ════════════════════════════════════════
   Yearly Analysis
   ════════════════════════════════════════ */
let _yaYear = null;
let _yaYears = [];

async function openYearAnalysis() {
  const snapshots = await HISTORY_DB.listSnapshots();
  const years = new Set(snapshots.map(s => s.key.slice(0,4)));
  if (S.month_key) years.add(S.month_key.slice(0,4));
  _yaYears = [...years].sort();
  if (!_yaYears.length) { toast('لسا ما في بيانات كفاية', 'var(--c-danger)'); return; }
  _yaYear = S.month_key ? S.month_key.slice(0,4) : _yaYears[_yaYears.length-1];
  document.getElementById('yearView').style.display = 'flex';
  await renderYearAnalysis();
}

function closeYearAnalysis() {
  document.getElementById('yearView').style.display = 'none';
}

function yaChangeYear(dir) {
  const idx = _yaYears.indexOf(_yaYear) + dir;
  if (idx < 0 || idx >= _yaYears.length) return;
  _yaYear = _yaYears[idx];
  renderYearAnalysis();
}

function yaSelectYear(y) {
  _yaYear = y;
  renderYearAnalysis();
}

function _yaOpenMonth(key, data) {
  _snapOrigin = 'year';
  openSnapshotView({ ...data, key });
}

async function _yaGetMonthData(key) {
  if (key === S.month_key) return S;
  return await HISTORY_DB.loadSnapshot(key);
}

function _yaTotals(data, key) {
  return data ? FlowanceCore.yearTotals(data, dailyTotalFor(key)) : null;
}

async function renderYearAnalysis() {
  const idx = _yaYears.indexOf(_yaYear);
  document.getElementById('yaPrevBtn').disabled = idx <= 0;
  document.getElementById('yaNextBtn').disabled = idx >= _yaYears.length-1;
  const sel = document.getElementById('yaYearSelect');
  sel.innerHTML = _yaYears.slice().reverse().map(y => `<option value="${y}"${y===_yaYear?' selected':''}>${y}</option>`).join('');

  const months = [];
  for (let m = 1; m <= 12; m++) {
    const key = `${_yaYear}-${String(m).padStart(2,'0')}`;
    const data = await _yaGetMonthData(key);
    months.push({ key, m, data, tot: _yaTotals(data, key) });
  }
  const withData = months.filter(x => x.tot);
  const body = document.getElementById('yaBody');
  body.innerHTML = '';

  if (!withData.length) {
    body.innerHTML = '<div class="ya-empty">ما في بيانات لهالسنة</div>';
    return;
  }

  const yearTotal = withData.reduce((a,x)=>a+x.tot.total,0);
  const yearPaid  = withData.reduce((a,x)=>a+x.tot.paid,0);
  const yearUnpaid = yearTotal - yearPaid;
  const avg = yearTotal / withData.length;
  const top = withData.reduce((a,x)=> x.tot.total > a.tot.total ? x : a, withData[0]);
  const low = withData.reduce((a,x)=> x.tot.total < a.tot.total ? x : a, withData[0]);

  const secTitle = (t) => { const h = document.createElement('div'); h.style.cssText='margin:14px 16px 2px;font-size:13px;font-weight:700;color:var(--t-mid)'; h.textContent = t; return h; };

  body.appendChild(secTitle('نظرة عامة'));
  const stats = document.createElement('div');
  stats.className = 'stats-grid';
  stats.innerHTML = `
    <div class="stat-card combined">
      <div class="stat-lbl">إجمالي السنة</div>
      <div class="stat-amt"><span>${f(yearTotal,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card paid-c">
      <div class="stat-lbl">المدفوع ✓</div>
      <div class="stat-amt"><span>${f(yearPaid,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">لسا ما اندفع</div>
      <div class="stat-amt" style="color:${yearUnpaid>0?'var(--c-danger)':'var(--c-day)'}"><span>${f(yearUnpaid,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">متوسط الشهر</div>
      <div class="stat-amt"><span>${f(avg,3)}</span><span class="stat-cur">JOD</span></div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">أعلى شهر</div>
      <div class="stat-amt" style="font-size:13px">${MONTHS_AR[top.m-1]}</div>
      <div class="stat-sub">${f(top.tot.total,3)} JOD</div>
    </div>
    <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="stat-lbl">أقل شهر</div>
      <div class="stat-amt" style="font-size:13px">${MONTHS_AR[low.m-1]}</div>
      <div class="stat-sub">${f(low.tot.total,3)} JOD</div>
    </div>`;
  body.appendChild(stats);

  // ── Savings ───────────────────────────────────────────────────────
  const withIncome = withData.filter(x => x.tot.saved !== null);
  if (withIncome.length) {
    const yearIncome = withIncome.reduce((a,x)=>a+x.tot.salary,0);
    const yearSaved  = withIncome.reduce((a,x)=>a+x.tot.saved,0);
    const savingsRate = yearIncome > 0 ? (yearSaved/yearIncome*100) : 0;
    const bestSave = withIncome.reduce((a,x)=> x.tot.saved > a.tot.saved ? x : a, withIncome[0]);

    body.appendChild(secTitle('التوفير'));
    const savStats = document.createElement('div');
    savStats.className = 'stats-grid';
    savStats.innerHTML = `
      <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
        <div class="stat-lbl">إجمالي الدخل</div>
        <div class="stat-amt"><span>${f(yearIncome,3)}</span><span class="stat-cur">JOD</span></div>
      </div>
      <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
        <div class="stat-lbl">إجمالي التوفير</div>
        <div class="stat-amt" style="color:${yearSaved>=0?'var(--c-day)':'var(--c-danger)'}"><span>${f(Math.abs(yearSaved),3)}</span><span class="stat-cur">JOD</span></div>
      </div>
      <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
        <div class="stat-lbl">نسبة التوفير</div>
        <div class="stat-amt" style="color:${savingsRate>=0?'var(--c-day)':'var(--c-danger)'}">${savingsRate.toFixed(1)}%</div>
      </div>
      <div class="stat-card" style="background:var(--bg-card);border:1px solid var(--border)">
        <div class="stat-lbl">أفضل شهر توفير</div>
        <div class="stat-amt" style="font-size:13px">${MONTHS_AR[bestSave.m-1]}</div>
        <div class="stat-sub">${f(bestSave.tot.saved,3)} JOD</div>
      </div>`;
    body.appendChild(savStats);

    const maxAbsSaved = Math.max(...withIncome.map(x=>Math.abs(x.tot.saved)), 1);
    const savPanel = document.createElement('div');
    savPanel.className = 'panel panel-main';
    savPanel.style.cssText = 'margin:12px 12px 0;';
    savPanel.innerHTML = '<div class="panel-head"><div class="panel-title">التوفير الشهري</div></div>';
    const savWrap = document.createElement('div');
    savWrap.style.cssText = 'padding:4px 14px 14px;';
    withIncome.forEach(x => {
      const pos = x.tot.saved >= 0;
      const color = pos ? 'var(--c-day)' : 'var(--c-danger)';
      const row = document.createElement('div');
      row.className = 'ya-cat-row';
      row.style.cursor = 'pointer';
      row.innerHTML = `
        <span class="ya-cat-dot" style="background:${color}"></span>
        <span class="ya-cat-name">${MONTHS_AR[x.m-1]}</span>
        <div class="ya-cat-track"><div class="ya-cat-fill" style="width:${(Math.abs(x.tot.saved)/maxAbsSaved*100).toFixed(1)}%;background:${color}"></div></div>
        <span class="ya-cat-amt" style="color:${color}">${pos?'+':'-'}${f(Math.abs(x.tot.saved),3)} JOD</span>`;
      row.addEventListener('click', () => _yaOpenMonth(x.key, x.data));
      savWrap.appendChild(row);
    });
    savPanel.appendChild(savWrap);
    body.appendChild(savPanel);
  }

  const maxTot = Math.max(...withData.map(x=>x.tot.total), 1);
  const chart = document.createElement('div');
  chart.className = 'ya-chart';
  months.forEach(x => {
    const h = x.tot ? Math.max((x.tot.total / maxTot) * 100, x.tot.total>0?4:0) : 100;
    const isCur = x.key === S.month_key;
    const col = document.createElement('div');
    col.className = 'ya-bar-col';
    col.innerHTML = `
      <div class="ya-bar${x.tot?(isCur?' cur':''):' empty'}" style="height:${h}%" title="${MONTHS_AR[x.m-1]}: ${x.tot?f(x.tot.total,3)+' JOD':'ما في بيانات'}"></div>
      <span class="ya-bar-lbl">${x.m}</span>`;
    if (x.tot) { col.style.cursor = 'pointer'; col.addEventListener('click', () => _yaOpenMonth(x.key, x.data)); }
    chart.appendChild(col);
  });
  const chartPanel = document.createElement('div');
  chartPanel.className = 'panel panel-main';
  chartPanel.style.cssText = 'margin:14px 12px 0;';
  chartPanel.innerHTML = '<div class="panel-head"><div class="panel-title">المصروف الشهري</div></div>';
  chartPanel.appendChild(chart);
  body.appendChild(chartPanel);

  const listPanel = document.createElement('div');
  listPanel.className = 'panel panel-main';
  listPanel.style.cssText = 'margin:12px 12px 0;';
  listPanel.innerHTML = '<div class="panel-head"><div class="panel-title">تفاصيل الشهور</div></div>';
  const listWrap = document.createElement('div');
  listWrap.style.cssText = 'padding:4px 10px 10px;';
  withData.forEach(x => {
    const isCur = x.key === S.month_key;
    const itemCnt = (x.data.cats_order||[]).reduce((a,c)=>a+(x.data.cats[c.id]||[]).length,0) + (x.data.cats?.misc||[]).length;
    const row = document.createElement('div');
    row.className = 'history-month-item';
    row.innerHTML = `
      <div class="history-month-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      </div>
      <div class="history-month-info">
        <div class="history-month-name">${MONTHS_AR[x.m-1]}${isCur?' · الحالي':''}</div>
        <div class="history-month-meta">${itemCnt} دفعة · ${f(x.tot.paid,3)} JOD مدفوع${x.tot.saved!==null?` · ${x.tot.saved>=0?'وفرت':'تجاوزت'} ${f(Math.abs(x.tot.saved),3)} JOD`:''}</div>
      </div>
      <div class="history-month-total">${f(x.tot.total,3)}</div>`;
    row.addEventListener('click', () => _yaOpenMonth(x.key, x.data));
    listWrap.appendChild(row);
  });
  listPanel.appendChild(listWrap);
  body.appendChild(listPanel);

  const catTotals = {}, catColor = {}, topItems = [];
  withData.forEach(x => {
    const d = x.data;
    (d.cats_order||[]).forEach(cat => {
      const label = d.labels?.[cat.id] || cat.name;
      const color = (CAT_COLORS[cat.colorIdx % CAT_COLORS.length] || CAT_COLORS[0]).color;
      const items = d.cats[cat.id]||[];
      const amt = items.reduce((s,r)=>s+(+r.amount||0),0);
      if (amt > 0) {
        catTotals[label] = (catTotals[label]||0) + amt;
        if (!catColor[label]) catColor[label] = color;
      }
      items.forEach(r => { if ((+r.amount||0) > 0) topItems.push({ name:r.name, amount:+r.amount, cat:label, color, key:x.key, m:x.m, data:x.data }); });
    });
    const miscItems = d.cats?.misc||[];
    const miscAmt = miscItems.reduce((s,r)=>s+(+r.amount||0),0);
    if (miscAmt > 0) {
      const label = d.labels?.misc || 'متفرقات';
      catTotals[label] = (catTotals[label]||0) + miscAmt;
      if (!catColor[label]) catColor[label] = '#F2B040';
    }
    miscItems.forEach(r => { if ((+r.amount||0) > 0) topItems.push({ name:r.name, amount:+r.amount, cat:d.labels?.misc||'متفرقات', color:'#F2B040', key:x.key, m:x.m, data:x.data }); });
  });
  const catEntries = Object.entries(catTotals).sort((a,b)=>b[1]-a[1]);
  if (catEntries.length) {
    body.appendChild(secTitle('توزيع الفئات خلال السنة'));
    const catPanel = document.createElement('div');
    catPanel.className = 'panel panel-main';
    catPanel.style.cssText = 'margin:0 12px;';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'padding:4px 14px 14px;';
    const catMax = catEntries[0][1] || 1;
    catEntries.forEach(([label, amt]) => {
      const row = document.createElement('div');
      row.className = 'ya-cat-row';
      row.innerHTML = `
        <span class="ya-cat-dot" style="background:${catColor[label]||'#888'}"></span>
        <span class="ya-cat-name">${esc(label)}</span>
        <div class="ya-cat-track"><div class="ya-cat-fill" style="width:${(amt/catMax*100).toFixed(1)}%;background:${catColor[label]||'#888'}"></div></div>
        <span class="ya-cat-amt">${f(amt,3)} JOD <span style="opacity:.55">${(amt/yearTotal*100).toFixed(0)}%</span></span>`;
      wrap.appendChild(row);
    });
    catPanel.appendChild(wrap);
    body.appendChild(catPanel);
  }

  topItems.sort((a,b)=>b.amount-a.amount);
  if (topItems.length) {
    body.appendChild(secTitle('أكبر المصاريف'));
    const topPanel = document.createElement('div');
    topPanel.className = 'panel panel-main';
    topPanel.style.cssText = 'margin:0 12px 32px;';
    const topWrap = document.createElement('div');
    topWrap.style.cssText = 'padding:2px 14px 8px;';
    topItems.slice(0,10).forEach((it,i) => {
      const row = document.createElement('div');
      row.className = 'ya-top-row';
      row.innerHTML = `
        <span class="ya-top-rank">${i+1}</span>
        <span class="ya-top-dot" style="background:${it.color}"></span>
        <div class="ya-top-info">
          <div class="ya-top-name">${esc(it.name)}</div>
          <div class="ya-top-meta">${esc(it.cat)} · ${MONTHS_AR[it.m-1]}</div>
        </div>
        <span class="ya-top-amt">${f(it.amount,3)} JOD</span>`;
      row.addEventListener('click', () => _yaOpenMonth(it.key, it.data));
      topWrap.appendChild(row);
    });
    topPanel.appendChild(topWrap);
    body.appendChild(topPanel);
  }
}

async function rolloverMonth(curKey, newKey) {
  await HISTORY_DB.saveSnapshot(curKey, S);
  S = FlowanceCore.rollover(S, newKey, _id);
  await DB.save(S);
}

function nextMonthKey(curKey) { return FlowanceCore.nextMonthKey(curKey); }

async function restoreDaily() {
  if (localStorage.getItem('flowance_daily_restored')) return;
  const have = new Set(dailyItems().map(it => it.id));
  for (const snap of await HISTORY_DB.listSnapshots()) {
    for (const it of snap.daily || []) {
      if (!have.has(it.id)) { have.add(it.id); dailyItems().push(it); }
    }
  }
  await DB.save(S);
  localStorage.setItem('flowance_daily_restored', '1');
}

async function checkMonthRollover() {
  if (activeEdit) return; // don't yank the state out from under an in-progress edit
  const nowKey = currentMonthKey();
  if (S.month_key && S.month_key < nowKey) {
    const endedLabel = monthKeyToLabel(S.month_key);
    await rolloverMonth(S.month_key, nowKey);
    render();
    toast(`✓ انحفظ ${endedLabel} وبلّش ${monthKeyToLabel(nowKey)}`, 'var(--c-day-bd)');
  }
}

// one-time cleanup: wipe the old demo/test data if it was ever seeded
async function _purgeDevSeed() {
  if (!localStorage.getItem('flowance_dev_seeded')) return;
  try {
    const snaps = await HISTORY_DB.listSnapshots();
    for (const s of snaps) await HISTORY_DB.deleteSnapshot(s.key || s.month_key || s);
  } catch (e) {}
  S = FlowanceCore.emptyState(currentMonthKey());
  await DB.save(S);
  localStorage.removeItem('flowance_dev_seeded');
}

async function startNewMonth() {
  if (S.payDates) { closeHistorySheet(); return salaryArrived(); }
  const curKey = S.month_key || currentMonthKey();
  const recurCount = Object.values(S.cats).reduce((a,arr)=>a+arr.filter(r=>r.recurring).length,0);
  showConfirm(
    `نحفظ ${monthKeyToLabel(curKey)} ونبلّش شهر جديد؟\n${recurCount>0?recurCount+' دفعة متكررة بتنتقل لحالها.':''}`,
    'شهر جديد',
    async () => {
      const newKey = nextMonthKey(curKey);
      await rolloverMonth(curKey, newKey);
      closeHistorySheet();
      render();
      const carried = Object.values(S.cats).reduce((a,arr)=>a+arr.length,0);
      toast(`✓ بلّش شهر ${monthKeyToLabel(newKey)}`, 'var(--c-day-bd)');
    }
  );
}

/* ════════════════════════════════════════
   Budget per Category
   ════════════════════════════════════════ */

/* ════════════════════════════════════════
   Recurring Items
   ════════════════════════════════════════ */
function toggleRecurring(itemId, catId) {
  const item = (S.cats[catId]||[]).find(r=>r.id===itemId);
  if (!item) return;
  item.recurring = !item.recurring;
  DB.save(S);
  const row = document.querySelector(`[data-id="${itemId}"]`);
  if (row) {
    const btn = row.querySelector('.recurring-btn');
    if (btn) { btn.classList.toggle('on', item.recurring); btn.title = item.recurring?'إيقاف التكرار الشهري':'تكرار شهري'; }
    row.classList.toggle('recurring', item.recurring);
  }
  const lvRow = document.getElementById('lv-item-' + itemId);
  if (lvRow) {
    lvRow.classList.toggle('recurring', item.recurring);
    const lvBtn = lvRow.querySelector('.lv-item-rec');
    if (lvBtn) { lvBtn.classList.toggle('on', item.recurring); lvBtn.title = item.recurring ? 'إيقاف التكرار الشهري' : 'تكرار شهري'; }
  }
  toast(item.recurring?'↺ رح تتكرر الشهر الجاي لحالها':'وقّفنا التكرار', item.recurring?'var(--c-ess-bd)':'');
}

/* ════════════════════════════════════════
   Search
   ════════════════════════════════════════ */
function openSearch() {
  document.getElementById('searchOverlay').style.display = 'flex';
  const inp = document.getElementById('searchInput');
  inp.value = '';
  document.getElementById('searchResults').innerHTML = '<div class="search-empty">ابدأ الكتابة للبحث في مصاريفك</div>';
  setTimeout(()=>inp.focus(),80);
}

function closeSearch() {
  document.getElementById('searchOverlay').style.display = 'none';
}

function onSearchInput(val) {
  const q = val.trim();
  const resultsEl = document.getElementById('searchResults');
  if (!q) { resultsEl.innerHTML='<div class="search-empty">ابدأ الكتابة للبحث في مصاريفك</div>'; return; }

  const hl = (text, q) => {
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx===-1) return esc(text);
    return esc(text.slice(0,idx))+'<mark>'+esc(text.slice(idx,idx+q.length))+'</mark>'+esc(text.slice(idx+q.length));
  };

  const groups = [];
  const allCatIds = [...(S.cats_order||[]).map(c=>c.id),'misc'];
  allCatIds.forEach(catId => {
    const cat   = catId==='misc'?null:(S.cats_order||[]).find(c=>c.id===catId);
    const label = catId==='misc'?'متفرقات':(S.labels?.[catId]||cat?.name||'');
    const color = catId==='misc'?'#F2B040':(CAT_COLORS[(cat?.colorIdx||0)%CAT_COLORS.length]?.color||'#888');
    const dec   = catId==='misc'?2:3;
    const cur   = catId==='misc'?'USD':'JOD';
    const hits  = (S.cats[catId]||[]).filter(item=>item.name.toLowerCase().includes(q.toLowerCase()));
    if (hits.length) groups.push({label, color, catId, hits, dec, cur});
  });
  // the things already paid for, newest first
  const spent = dailyItems().filter(it => String(it.name || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (spent.length) groups.unshift({label: 'مصاريفي', color: 'var(--brand)', catId: 'daily', hits: spent, dec: 3, cur: 'JOD'});

  if (!groups.length) { resultsEl.innerHTML=`<div class="search-empty">لا نتائج لـ "<strong>${esc(q)}</strong>"</div>`; return; }

  resultsEl.innerHTML = groups.map(g=>`
    <div class="search-cat-label" style="color:${g.color}">${esc(g.label)}</div>
    ${g.hits.map(item=>`
    <div class="search-hit" onclick="jumpToItem('${item.id}','${g.catId}')">
      <div class="search-hit-dot" style="background:${g.color}"></div>
      <div class="search-hit-body">
        <div class="search-hit-name">${hl(item.name,q)}</div>
        <div class="search-hit-cat">${item.date ? dayLabel(item.date) : esc(g.label)}${item.recurring?' · ↺':''}</div>
      </div>
      <div class="search-hit-amt">${f(item.amount,g.dec)} ${g.cur}</div>
    </div>`).join('')}
  `).join('');
}

function jumpToItem(itemId, catId) {
  closeSearch();
  if (catId==='daily') { const hit = dailyItems().find(r => r.id === itemId); _dailyFocus = hit ? { date: hit.date } : null; setMode('daily'); return; }
  setMode('monthly');
  window.dispatchEvent(new CustomEvent('flowance:show-group', { detail: catId })); // its section may be closed
  // open the group the item sits in
  document.querySelector(`.lv-cat[data-catid="${catId}"] .lv-cat-text[aria-expanded="false"]`)?.click();
  setTimeout(()=>{
    const row = document.getElementById('lv-item-' + itemId);
    if (row) {
      row.scrollIntoView({behavior:'smooth',block:'center'});
      row.classList.add('paid-anim');
      setTimeout(()=>row.classList.remove('paid-anim'),600);
    }
  },180);
}

function exportPDF() {
  const key = S.month_key || currentMonthKey();
  const monthName = monthKeyToLabel(key);
  const grand = grandTotal(), paid = grandPaid(), bgt = S.budget||0;
  let rows = '';
  (S.cats_order||[]).forEach(cat => {
    const label = S.labels?.[cat.id]||cat.name;
    const items = S.cats[cat.id]||[];
    if (!items.length) return;
    rows += `<tr class="cat-hdr"><td colspan="3">${label}</td><td>${f(sub(cat.id),3)} JOD</td></tr>`;
    items.forEach(it=>{
      rows += `<tr class="${it.paid?'paid':''}"><td style="color:${it.paid?'#17A880':'#bbb'}">${it.paid?'✓':'○'}</td><td>${it.name}${it.recurring?' <span style="color:#4F8EF7;font-size:10px">↺</span>':''}</td><td></td><td>${f(+it.amount||0,3)} JOD</td></tr>`;
    });
  });
  const html=`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>تحويشتي — ${monthName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Cairo',sans-serif;color:#111;background:#fff;padding:28px;font-size:13px}
  h1{font-size:20px;font-weight:800;margin-bottom:3px}
  .sub{color:#888;font-size:12px;margin-bottom:20px}
  .summary{display:flex;gap:14px;margin-bottom:22px}
  .sum-box{border:1px solid #e0e0e0;border-radius:8px;padding:12px 16px;flex:1}
  .sum-label{font-size:9px;text-transform:uppercase;letter-spacing:.07em;color:#999;margin-bottom:4px}
  .sum-val{font-size:16px;font-weight:800}
  table{width:100%;border-collapse:collapse}
  th{background:#f5f5f5;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#666;padding:8px 10px;text-align:right;border-bottom:2px solid #e0e0e0}
  td{padding:8px 10px;border-bottom:1px solid #f0f0f0;text-align:right}
  tr.cat-hdr td{background:#f8f8ff;font-weight:700;font-size:12px}
  tr.paid td{color:#17A880}
  @media print{body{padding:0}}</style>
  </head><body>
  <h1>تحويشتي — تقرير مالي</h1><div class="sub">${monthName}</div>
  <div class="summary">
    <div class="sum-box"><div class="sum-label">الإجمالي</div><div class="sum-val">${f(grand,3)} JOD</div></div>
    <div class="sum-box"><div class="sum-label">المدفوع</div><div class="sum-val" style="color:#17A880">${f(paid,3)} JOD</div></div>
    ${bgt>0?`<div class="sum-box"><div class="sum-label">الميزانية</div><div class="sum-val" style="${grand+dailyTotalFor(key)>bgt?'color:#E84040':''}">${f(bgt,3)} JOD</div></div>`:''}
  </div>
  <table><thead><tr><th width="28"></th><th>الاسم</th><th width="22"></th><th width="130">المبلغ</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <script>window.onload=()=>{window.print()}<\/script>
  </body></html>`;
  const win = window.open('','_blank');
  if (win) { win.document.write(html); win.document.close(); }
}

/* ════════════════════════════════════════
   Boot
   ════════════════════════════════════════ */
async function boot() {
  initTheme();

  const saved = await DB.load();
  if (saved) {
    S = FlowanceCore.normalize(saved, currentMonthKey());
  } else {
    S = FlowanceCore.emptyState(currentMonthKey());
    await DB.save(S);
  }

  if (DEMO && !saved) await seedDemo();
  if (!DEMO) await restoreDaily(); // its "done" flag belongs to the real data
  await checkMonthRollover();
  if (!DEMO) await _purgeDevSeed();

  render();
  window.dispatchEvent(new Event('flowance:data')); // which data, and whose name

  setInterval(checkMonthRollover, 5 * 60 * 1000); // catches rollover if tab stays open across midnight

  // let the splash finish its animation (time since the page opened, so slow loads add nothing)
  await new Promise(r => setTimeout(r, Math.max(0, 2500 - performance.now())));
  const ls = document.getElementById('loadScreen');
  window.dispatchEvent(new Event('flowance:capture')); // under the splash, so home never flashes
  ls.classList.add('hide');
  setTimeout(() => ls.remove(), 600);
  if (DEMO) toast('بيانات تجريبية، وبياناتك ما بتنلمس', 'var(--c-day-bd)');
}

/* ════════════════════════════════════════
   Onboarding
   ════════════════════════════════════════ */
function finishOnboarding() {
  S.onboarded = true; DB.save(S);
}

/* ════════════════════════════════════════
   QUICK ADD (one-line natural input)
   ════════════════════════════════════════ */

/* ════════════════════════════════════════
   Mode: Monthly commitments  /  Daily expenses
   ════════════════════════════════════════ */
let _mode = 'monthly';

function setMode(mode) {
  window.dispatchEvent(new Event('flowance:report-close'));
  _mode = mode === 'daily' ? 'daily' : 'monthly';
  document.getElementById('modeTabMonthly')?.classList.toggle('on', _mode === 'monthly');
  document.getElementById('modeTabDaily')?.classList.toggle('on', _mode === 'daily');
  window.dispatchEvent(new CustomEvent('flowance:mode', { detail: _mode }));
  // what each tab hides is in redesign.css
  document.getElementById('dailyArea').style.display = _mode === 'daily' ? 'block' : 'none';
  if (_mode === 'daily') renderDaily();
  else { renderListView(); initLvSortables(); }
}

function todayKey() { return FlowanceCore.dayKey(new Date()); } // local day, not UTC

function dayLabel(key) { return FlowanceCore.dayLabel(key); }

function dailyItems() {
  if (!Array.isArray(S.daily)) S.daily = [];
  return S.daily;
}

function dailyMonthItems() {
  const mk = currentMonthKey();
  return dailyItems().filter(it => FlowanceCore.inMonth(it.date, mk, FlowanceCore.payDay(S)));
}

function dailyTotalFor(key) { return FlowanceCore.spentIn(dailyItems(), key, FlowanceCore.payDay(S)); }

function dailyMonthTotal() {
  return dailyTotalFor(currentMonthKey());
}

let _dailyFocus = null; // the day the search jumped to
function renderDaily() {
  recalc(); // daily expenses count against the monthly budget
  const el = document.getElementById('dailyArea');
  if (!el || !window.FlowanceUI) return;
  const items = dailyItems().map(it => {
    const c = (S.cats_order || []).find(c => c.id === it.group);
    return { ...it, groupName: c ? groupName(c) : '', color: c ? CAT_COLORS[c.colorIdx % CAT_COLORS.length].color : '' };
  });
  window.FlowanceUI.dailyView(el, { items, limit: FlowanceCore.dailyLimit(S, currentMonthKey()), focus: _dailyFocus, payday: FlowanceCore.payDay(S) });

  renderListView(); // group cards carry their daily spends
  window.dispatchEvent(new Event('flowance:changed'));
}
function dailyAdd(name, amount, date) {
  const item = {
    id: _id(),
    name: name || '',
    amount: +amount || 0,
    date: date || todayKey()
  };
  const guess = item.name && suggestGroup(item.name);
  if (guess && !guess.startsWith('new:')) item.group = guess;
  dailyItems().push(item);
  DB.save(S);
  renderDaily();
  setTimeout(() => {
    const wrap = document.getElementById('dailyArea');
    const inp = wrap?.querySelector('.daily-item input.daily-item-name');
    if (inp && !item.name) { inp.focus(); inp.select?.(); }
  }, 30);
  return item;
}

function dailyUpdate(id, field, value) {
  const it = dailyItems().find(r => r.id === id);
  if (!it) return;
  if (field === 'name') it.name = String(value || '').trim();
  else if (field === 'amount') { const v = parseFloat(toWestern(String(value))); it.amount = isNaN(v) ? 0 : v; }
  else if (field === 'date') { if (value) it.date = value; }
  DB.save(S);
  renderDaily();
}

function dailyDelete(id) {
  foldAway(`.daily-item[data-id="${id}"], .recent-row[data-id="${id}"]`, () => dailyRemove(id));
}
function dailyRemove(id) {
  const arr = dailyItems();
  const idx = arr.findIndex(r => r.id === id);
  if (idx === -1) return;
  const [item] = arr.splice(idx, 1);
  DB.save(S);
  renderDaily();
  showUndo(item.name || 'مصروف', () => {
    arr.splice(idx, 0, item); DB.save(S); renderDaily();
  });
}

function _qaGuessCat(name) { return FlowanceCore.similarGroup(name, S); }

/* Ask the user which group the new item belongs to (existing or brand new) */
function _qaPickGroup(itemName, suggestedId, onPick, cancelLabel = 'إلغاء', section) {
  const cats = groupChoices().map(c => ({ id: c.key, name: c.name, color: c.color }));
  if (suggestedId) {
    const i = cats.findIndex(c => c.id === suggestedId);
    if (i > 0) cats.unshift(cats.splice(i, 1)[0]);
  }

  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-sheet" style="padding-bottom:env(safe-area-inset-bottom,12px)">
      ${sheetHead('folder', `«${esc(itemName)}» على أي بند؟`, 'اختار بند، أو اعمل واحد جديد.')}
      <div class="move-cats-list"></div>
      <div class="qa-newgroup" style="display:flex;gap:6px;margin-top:8px">
        <input class="qa-newgroup-inp" placeholder="اسم بند جديد" style="flex:1;min-width:0;padding:10px;border-radius:10px;border:1px solid var(--c-border,#2b2b45);background:transparent;color:inherit;font:inherit">
        <button class="confirm-yes qa-newgroup-go" style="white-space:nowrap">＋ إنشاء</button>
      </div>
      <button class="confirm-no" style="margin-top:8px;width:100%">${cancelLabel}</button>
    </div>`;

  const list = overlay.querySelector('.move-cats-list');
  if (!cats.length) {
    const p = document.createElement('div');
    p.style.cssText = 'opacity:.7;font-size:13px;padding:6px 2px';
    p.textContent = 'ما في بنود لسا، اعمل واحد تحت';
    list.appendChild(p);
  }
  cats.forEach((cat, idx) => {
    const btn = document.createElement('button');
    btn.className = 'move-cat-option';
    btn.innerHTML = `<span class="move-cat-dot" style="background:${cat.color || '#8a93a6'}"></span>${esc(cat.name)}`
      + (idx === 0 && suggestedId === cat.id ? '<span style="margin-inline-start:auto;font-size:11px;opacity:.7">مقترحة</span>' : '');
    btn.onclick = () => { overlay.remove(); onPick(resolveGroup(cat.id)); };
    list.appendChild(btn);
  });

  const inp = overlay.querySelector('.qa-newgroup-inp');
  const createNew = () => {
    const id = makeGroup((inp.value || '').trim() || 'بند جديد', section);
    overlay.remove();
    onPick(id);
  };
  overlay.querySelector('.qa-newgroup-go').onclick = createNew;
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') createNew(); });

  overlay.querySelector('.confirm-no').onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  document.body.appendChild(overlay);
  setTimeout(() => { if (!cats.length) inp.focus(); }, 60);
}

function addExpense(rawName, rawAmount, due, monthly, group, date) {
  const amount = parseFloat(toWestern(String(rawAmount || '')).replace(',', '.'));
  if (!(amount > 0)) { toast('اكتب المبلغ', 'var(--c-danger)'); return false; }
  const name = String(rawName || '').trim() || (due ? 'التزام' : 'مصروف');
  if (navigator.vibrate) navigator.vibrate(12);
  window.dispatchEvent(new CustomEvent('flowance:sound', { detail: 'money' }));

  if (!due) {
    const added = dailyAdd(name, amount, date);
    if (group) setDailyGroup(added.id, group); else pickDailyGroup(added.id);
    const left = FlowanceCore.leftThisMonth(S, dailyItems(), currentMonthKey());
    toast(`سجّلت "${name}"` + (S.budget > 0 ? ` · باقي معك ${f(left, 3)}` : ''), '#2DC9A2');
    return true;
  }

  const file = (catId) => {
    if (!S.cats[catId]) S.cats[catId] = [];
    S.cats[catId].push({ id: _id(), name, amount, paid: false, recurring: !!monthly });
    DB.save(S);
    render();

    recalc();
    const label = (S.labels && S.labels[catId]) || (S.cats_order || []).find(c => c.id === catId)?.name || 'البند';
    toast(`✓ انضاف «${name}» على ${label}`, '#2DC9A2');
  };
  if (group) file(group); else _qaPickGroup(name, _qaGuessCat(name), file);
  return true;
}

/* ════════════════════════════════════════
   Groups: daily spends go under the same groups as the bills
   ════════════════════════════════════════ */

function groupName(c, labels) { return FlowanceCore.groupName(c, labels, S.labels); }

// the user's groups, then the starters they don't have yet (key "new:name")
function groupChoices() {
  const mine = (S.cats_order || []).map(c => ({ key: c.id, name: groupName(c), color: CAT_COLORS[c.colorIdx % CAT_COLORS.length].color }));
  const missing = FlowanceCore.STARTER_GROUPS.filter(([n]) => !mine.some(m => m.name === n)).map(([n]) => ({ key: 'new:' + n, name: n, color: '' }));
  return [...mine, ...missing];
}

// last time's choice for this name, then what the word means, then a bill with a like name
function suggestGroup(name) { return FlowanceCore.suggestGroup(name, S, dailyItems()); }

function makeGroup(name, section) {
  const id = _id();
  if (!S.cats_order) S.cats_order = [];
  S.cats_order.push({ id, name, dec: 3, colorIdx: S.cats_order.length % CAT_COLORS.length, ...(section && { section }) });
  S.cats[id] = [];
  if (!S.labels) S.labels = {};
  S.labels[id] = name;
  return id;
}

function resolveGroup(key, section) {
  if (!String(key).startsWith('new:')) return key;
  const name = key.slice(4);
  return (S.cats_order || []).find(c => groupName(c) === name)?.id || makeGroup(name, section);
}

function setDailyGroup(itemId, key) {
  const item = dailyItems().find(i => i.id === itemId);
  if (!item) return null;
  item.group = resolveGroup(key);
  DB.save(S); render(); renderDaily();
  return item.group;
}

function pickDailyGroup(itemId) {
  const item = dailyItems().find(i => i.id === itemId);
  if (item) _qaPickGroup(item.name || 'مصروف', item.group || suggestGroup(item.name), id => setDailyGroup(itemId, id), 'بدون تغيير');
}

/* ════════════════════════════════════════
   "Where did it go": one month, by group
   ════════════════════════════════════════ */
async function reportMonths() {
  const cur = S.month_key || currentMonthKey();
  const saved = (await HISTORY_DB.listSnapshots()).map(s => s.key);
  return [...new Set([cur, ...saved, ...dailyItems().map(i => FlowanceCore.keyOfDate(String(i.date), FlowanceCore.payDay(S)))])].sort().reverse();
}

async function monthReport(key) {
  const current = key === (S.month_key || currentMonthKey());
  const data = current ? S : (await HISTORY_DB.loadSnapshot(key)) || { cats_order: [], cats: {} };
  const report = FlowanceCore.monthBreakdown(data, S, dailyItems(), key);
  return {
    ...report, key, current, label: monthKeyToLabel(key),
    groups: report.groups.map(({ colorIdx, ...g }) => ({ ...g, color: colorIdx === null ? '#8a93a6' : CAT_COLORS[colorIdx % CAT_COLORS.length].color })),
  };
}

/* ════════════════════════════════════════
   Capture screen: "what did you spend?" on open
   ════════════════════════════════════════ */
// "قهوة 2.5 وبنزين 20" or "2.5 قهوة" → [{name, amount}]
function parseExpenseLine(line) { return FlowanceCore.parseExpenseLine(line); }

const _billKey = s => FlowanceCore.nameKey(s);

function unpaidBills() {
  return (S.cats_order || []).flatMap(c => (S.cats[c.id] || []).filter(item => !item.paid).map(item => ({ item })));
}

/* a name that matches an unpaid bill pays that bill, anything else is a daily expense */
// the unpaid bill a spoken name pays, if any
function billFor(name) {
  const key = _billKey(name);
  return unpaidBills().find(({ item }) => {
    const other = _billKey(item.name);
    return other === key || (key.length > 2 && other.includes(key)) || (other.length > 2 && key.includes(other));
  })?.item;
}

function captureSection(key, said) {
  const sections = FlowanceCore.sectionsOf(S);
  if (!sections.length) return '';
  const group = (S.cats_order || []).find(c => c.id === key);
  if (group) return FlowanceCore.sectionOf(group, sections, groupName(group));
  return sections.find(s => s.name === said)?.id
    || FlowanceCore.sectionOf({}, sections, String(key || '').replace(/^new:/, ''))
    || sections[0].id;
}

// where a spend would go, shown to the user before anything is saved. A بند they already use for it
// wins, then what the model heard, then the everyday words
function captureGuess({ name, amount, group, section }) {
  const bill = billFor(name);
  if (bill) return { name: bill.name, amount, bill: true };
  const local = suggestGroup(name);
  const said = String(group || '').trim();
  const mine = (S.cats_order || []).find(c => groupName(c) === said);
  const key = local && !local.startsWith('new:') ? local : mine ? mine.id : said ? 'new:' + said.slice(0, 30) : local || '';
  return { name, amount, bill: false, group: key, section: captureSection(key, section) };
}

function captureSave(items) {
  const saved = items.map(({ name, amount, group, section }) => {
    const bill = billFor(name);
    if (bill) {
      const before = bill.amount;
      bill.paid = true;
      bill.amount = +amount;
      return { name: bill.name, amount: +amount, bill: true,
        undo: () => { bill.paid = false; bill.amount = before; DB.save(S); render(); recalc(); } };
    }
    const added = dailyAdd(name, amount);
    if (group !== undefined) {
      if (group) added.group = resolveGroup(group, section); else delete added.group;
      DB.save(S); render(); renderDaily();
    }
    return { id: added.id, name: added.name, amount: added.amount, bill: false, group: added.group || '',
      undo: () => {
        const list = dailyItems(), i = list.indexOf(added);
        if (i > -1) list.splice(i, 1);
        DB.save(S); render(); renderDaily();
      } };
  });
  if (saved.some(e => e.bill)) { DB.save(S); render(); recalc(); }
  return saved;
}

function captureSummary() {
  const today = dailyItems().filter(i => i.date === todayKey()).reduce((sum, i) => sum + (+i.amount || 0), 0);
  return {
    today,
    firstTime: !S.onboarded,
    left: FlowanceCore.leftThisMonth(S, dailyItems(), currentMonthKey()),
    due: unpaidBills().filter(({ item }) => +item.amount > 0).slice(0, 3).map(({ item }) => ({ id: item.id, name: item.name, amount: +item.amount || 0 })),
  };
}

let _capLevel = null;
function _capStopLevel() {
  _capAbort?.abort();
  clearInterval(_capWords);
  clearInterval(_capLevel);
  document.documentElement.style.removeProperty('--lvl');
}

/* the browser's own dictation shows the words while you talk; without it we record and transcribe.
   Not on iPhone: there it hears one take and leaves the microphone silent for every take after */
const _isIPhone = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const _speech = () => _isIPhone() ? null : window.SpeechRecognition || window.webkitSpeechRecognition;
let _live = null, _noLive = false;

// ponytail: some phones repeat everything said so far in each new result: keep the longer one, don't add them up
function _joinHeard(parts) {
  return parts.reduce((all, part) => {
    const p = String(part).replace(/\s+/g, ' ').trim();
    if (!p) return all;
    if (all.length && p.startsWith(all[all.length - 1])) all[all.length - 1] = p; else all.push(p);
    return all;
  }, []).join(' ');
}

function _liveStart(onText, onFail) {
  const live = { done: '', parts: [], stopped: false, broken: false, ended: false, r: null };
  live.text = () => _joinHeard([live.done, ...live.parts]);
  // a fresh recogniser every time: a reused one hands back what it heard before
  const run = () => {
    const r = live.r = new (_speech())();
    live.ended = false;
    r.lang = 'ar-JO';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = e => {
      if (live.r !== r) return;
      live.parts = Array.from(e.results, result => result[0].transcript);
      onText(live.text());
      const style = document.documentElement.style;
      style.setProperty('--lvl', '0.8');
      clearTimeout(_capLevel);
      _capLevel = setTimeout(() => style.setProperty('--lvl', '0.1'), 250);
    };
    r.onerror = e => {
      if (live.r !== r || e.error === 'no-speech' || e.error === 'aborted' || live.stopped) return;
      live.broken = true;
      if (live.text()) return; // keep what we heard
      live.stopped = true; _live = null; _noLive = true;
      _capStopLevel();
      onFail();
    };
    r.onend = () => {
      if (live.r !== r) return;
      live.ended = true;
      if (live.stopped) return live.resolve?.();
      if (live.broken) return;
      // phones stop listening at a pause: keep what was said and carry on
      live.done = live.text(); live.parts = [];
      try { run(); } catch (e) { live.broken = true; live.ended = true; }
    };
    r.start();
  };
  run();
  _live = live;
}

// the words while you talk, without the phone's dictation: what was said so far is written out as you go
// ponytail: the whole take is sent again each time, 10 times at most (the app allows 30 requests a minute)
let _capWords = null;
let _capAbort = null;
let _capPeak = 0; // the loudest the microphone has been in this take; 0 when the meter cannot tell
function _liveWords(onText) {
  const take = _voiceRecorder;
  _capAbort = new AbortController();
  let rounds = 0, busy = false, sent = 0;
  _capWords = setInterval(async () => {
    // under two seconds is too little to go on: the model guesses a word nobody said
    if (busy || rounds >= 10 || take.state !== 'recording' || Date.now() - _voiceStartTs < 1800) return;
    const pieces = _voiceChunks.length;
    take.media.requestData?.(); // some phones hold the sound back until they are asked for it
    // nothing new, or a working meter that has heard only silence: a sentence would be made up
    if (pieces === sent || (_capPeak > 0 && _capPeak < 0.02)) return;
    busy = true; sent = pieces; rounds++;
    try {
      // sent as it is: a phone often cannot read back half a recording, the server can
      const blob = new Blob(_voiceChunks.slice(0, pieces), { type: take.media.mimeType });
      const text = (await transcribeVoice(blob, _capAbort.signal, true)).trim();
      if (text && take.state === 'recording') onText(text);
    } catch (e) { /* the whole take is written out at the end anyway */ }
    busy = false;
  }, 900);
}

async function captureRecordStart(onText, onFail) {
  if (_speech() && !_noLive) {
    try { _liveStart(onText, onFail); return true; } catch (e) { _noLive = true; }
  }
  clearVoiceRecording();
  await toggleVoiceRecording();
  if (_voiceRecorder?.state !== 'recording') return false;
  // the orb swells with the voice
  _capPeak = 0;
  _capLevel = setInterval(() => {
    if (!_voiceMeter) return;
    const chunk = new Float32Array(_voiceMeter.fftSize);
    _voiceMeter.getFloatTimeDomainData(chunk);
    let sum = 0;
    for (const v of chunk) { sum += v * v; _capPeak = Math.max(_capPeak, Math.abs(v)); }
    document.documentElement.style.setProperty('--lvl', Math.min(1, Math.sqrt(sum / chunk.length) * 6).toFixed(2));
  }, 90);
  _liveWords(onText);
  return true;
}

function captureRecordCancel() {
  _capStopLevel();
  if (_live) { _live.stopped = true; _live.r.abort(); _live = null; }
  clearVoiceRecording();
}

async function _capTranscript(onText) {
  if (_live) {
    const live = _live; _live = null;
    live.stopped = true;
    if (!live.ended) await new Promise(done => { live.resolve = done; live.r.stop(); setTimeout(done, 800); });
    live.r.onresult = null;
    live.r.abort(); // let go of the microphone, even if it never said it ended
    if (!live.text()) { _noLive = true; throw new Error('ما وصلني كلام. اكبس الكرة واحكي كمان مرة'); }
    return live.text();
  }
  await stopVoiceRecording();
  if (!_voiceBlob) throw new Error('ما سمعت إشي. قرّب الموبايل واحكي كمان مرة');
  const text = (await transcribeVoice(_voiceBlob).catch(e => {
    if (!_voiceAsWav || !e.message.includes('(400)')) throw e;
    return transcribeVoice(_voiceAsWav());
  })).trim();
  if (!text) throw new Error('ما سمعت إشي. قرّب الموبايل واحكي كمان مرة');
  onText(text);
  return text;
}

/* stop only hands back the words, so they show at once and can be fixed before anything is saved */
async function captureRecordStop(onText) {
  _capStopLevel();
  try {
    return await _capTranscript(onText);
  } finally {
    clearVoiceRecording();
  }
}

async function captureRecordParse(transcript) {
  const raw = await aiRequest('/api/chat', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: voicePrompt(transcript) }] })
  });
  const items = (JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] || '{}').items || [])
    .map(it => ({ name: it.name, amount: parseFloat(toWestern(String(it.amount))), group: it.group, section: it.section }))
    .filter(it => it.amount > 0);
  if (!items.length) throw new Error('ما لقيت مبلغ. اكتبه جنب الإشي، مثلاً: قهوة 2');
  return items.map(captureGuess);
}

/* imported items the user already paid for go to the daily list */
function applyScanAsDaily() {
  if (!_scanData?.groups) return;
  const items = _scanData.groups.flatMap(g => g.items || []);
  items.forEach(it => dailyItems().push({
    id: _id(), name: it.name || 'مصروف',
    amount: parseFloat(toWestern(String(it.amount))) || 0, date: todayKey()
  }));
  DB.save(S);
  closeScanSheet();
  setMode('daily');
  toast(`سجّلت ${items.length} بمصاريفك`, 'var(--c-paid)');
}

// how much of the screen the phone keyboard covers, so bottom sheets can sit above it
function setKeyboardInset() {
  const v = window.visualViewport, root = document.documentElement; // offsetTop: iOS also pans the page when the keyboard opens
  root.style.setProperty('--kb', Math.max(0, window.innerHeight - v.height - v.offsetTop) + 'px');
  root.style.setProperty('--vv-top', v.offsetTop + 'px');
}
// iOS can leave the page shifted after the keyboard closes: put it back
document.addEventListener('focusout', () => setTimeout(() => {
  if (!document.activeElement?.matches('input, textarea')) window.scrollTo(0, 0);
}, 60));
window.visualViewport?.addEventListener('resize', setKeyboardInset);
window.visualViewport?.addEventListener('scroll', setKeyboardInset);
document.addEventListener('gesturestart', e => e.preventDefault()); // iOS pinch zoom

// phone sheets: pull down to close (mouse too, for the desktop preview)
(() => {
  let sheet, startY, startT, dy;
  const y = e => (e.touches ? e.touches[0] : e).clientY;
  const scrolled = (el, stop) => { for (; el && el !== stop.parentElement; el = el.parentElement) if (el.scrollTop > 0) return true; return false; };
  const start = e => {
    const s = e.target.closest?.('.confirm-sheet, .scan-sheet, .history-sheet');
    sheet = s && !e.target.closest('input, textarea, select') && !scrolled(e.target, s) ? s : null;
    if (sheet) { startY = y(e); startT = e.timeStamp; dy = 0; }
  };
  const move = e => {
    if (!sheet || (!e.touches && !e.buttons)) return;
    dy = y(e) - startY;
    if (dy <= 0 || sheet.scrollTop > 0) { sheet.style.transform = ''; return; }
    if (e.cancelable) e.preventDefault();
    sheet.style.animation = sheet.style.transition = 'none';
    sheet.style.transform = 'translateY(' + dy + 'px)';
  };
  const end = e => {
    if (!sheet) return;
    const s = sheet; sheet = null;
    if (dy <= 0) return;
    const close = dy > 110 || (dy > 30 && dy / (e.timeStamp - startT) > 0.5);
    s.style.transition = 'transform 0.22s ease';
    s.style.transform = close ? 'translateY(105%)' : '';
    if (!close) return;
    setTimeout(() => { s.parentElement.dataset.swiped = '1'; s.parentElement.click(); s.style.transform = s.style.transition = ''; }, 220);
  };
  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('mousedown', start);
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', end);
})();

// a sheet that closes slides away: whether it was removed or hidden, a copy of it does the leaving
(() => {
  const SHEETS = '.confirm-overlay, .scan-overlay, .history-overlay';
  const leave = el => {
    if (el.dataset.swiped) return delete el.dataset.swiped; // already dragged off the screen
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ghost = el.cloneNode(true);
    ghost.classList.add('sheet-ghost');
    ghost.style.display = 'flex';
    [ghost, ...ghost.querySelectorAll('[id]')].forEach(node => node.removeAttribute('id'));
    document.body.appendChild(ghost);
    const panel = ghost.firstElementChild;
    if (!panel) return ghost.remove();
    panel.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' }).onfinish = () => ghost.remove();
  };
  new MutationObserver(changes => {
    for (const { type, target, removedNodes, oldValue } of changes) {
      if (type === 'childList') removedNodes.forEach(node => {
        if (node.nodeType === 1 && !node.isConnected && node.matches(SHEETS) && !node.classList.contains('sheet-ghost')) leave(node);
      });
      else if (target.matches(SHEETS) && !target.classList.contains('sheet-ghost')
        && target.style.display === 'none' && !/display:\s*none/.test(oldValue || 'display: none')) leave(target);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'], attributeOldValue: true });
})();

// swipe a row sideways to delete it, as in iOS: it stays open on «حذف», a long swipe deletes at once
(() => {
  const OPEN = 96, SPACE = 8; // room between the button and the row
  let row, del, run, x0, y0, base, dx, lock, swallow = false;
  const close = () => {
    if (!del) return;
    const r = row; del.remove(); del = row = null;
    r.style.transition = 'transform 0.2s ease'; r.style.transform = '';
  };
  const fire = () => { const go = run; close(); go(); };
  const find = t => {
    let el;
    if ((el = t.closest('.lv-item'))) { const id = el.id.replace('lv-item-', ''), cat = el.closest('.lv-cat').dataset.catid; return [el, () => lvDeleteItem(id, cat)]; }
    if ((el = t.closest('.daily-item'))) { const id = el.dataset.id; return [el, () => dailyDelete(id)]; }
    if ((el = t.closest('.recent-row'))) { const id = el.dataset.id; return [el, () => dailyDelete(id)]; }
    if ((el = t.closest('.lv-cat-head')?.closest('.lv-cat')) && el.dataset.catid !== 'misc') { const id = el.dataset.catid; return [el, () => deleteCategory(id)]; }
  };
  const start = e => {
    swallow = false;
    if (e.target === del) return;
    const hit = e.target.closest && find(e.target), again = hit && hit[0] === row;
    if (del && !again) { close(); swallow = true; return; } // a touch elsewhere only closes, as on iOS
    if (!hit) { row = null; return; }
    base = again ? parseFloat(row.style.transform.slice(11)) || 0 : 0;
    [row, run] = hit; x0 = e.clientX; y0 = e.clientY; dx = base; lock = 0;
  };
  const move = e => {
    if (!row || lock < 0 || (e.pointerType === 'mouse' && !e.buttons)) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!lock) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      lock = Math.abs(mx) > Math.abs(my) * 1.3 ? 1 : -1;
      if (lock < 0) return;
      if (!del) {
        del = document.createElement('button'); del.type = 'button'; del.className = 'swipe-del'; del.textContent = 'حذف';
        del.onclick = fire;
        const r = row.getBoundingClientRect();
        del.dataset.left = r.left; del.dataset.right = r.right;
        Object.assign(del.style, { top: r.top + 'px', height: r.height + 'px' });
        if (parseFloat(getComputedStyle(row).borderRadius)) del.style.borderRadius = getComputedStyle(row).borderRadius;
        document.body.appendChild(del);
      }
    }
    dx = base + mx;
    row.style.transition = 'none'; row.style.transform = 'translateX(' + dx + 'px)';
    paint(Math.abs(dx));
  };
  // the button fills exactly the strip the row left empty
  const paint = w => { if (del) Object.assign(del.style, { width: Math.max(0, w - SPACE) + 'px', left: (dx > 0 ? +del.dataset.left : +del.dataset.right - w + SPACE) + 'px' }); };
  const end = e => {
    if (!row || e.target === del) return;
    if (lock !== 1) { if (del) { swallow = true; close(); } row = null; return; } // a tap on an open row closes it
    swallow = true; lock = 0;
    if (Math.abs(dx) > row.offsetWidth * 0.6) return fire();
    if (Math.abs(dx) < 40) return close();
    dx = dx > 0 ? OPEN : -OPEN;
    row.style.transition = 'transform 0.2s ease'; row.style.transform = 'translateX(' + dx + 'px)';
    paint(OPEN);
  };
  // pointer events: the rows' touch-action keeps vertical scrolling with the browser
  document.addEventListener('pointerdown', start);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('click', e => { // the click that ends a swipe must not open anything
    if (swallow && e.target !== del) { e.stopPropagation(); e.preventDefault(); }
    swallow = false;
  }, true);
  document.addEventListener('scroll', close, true);
})();

boot();
