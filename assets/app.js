/* ============ 广东春季高考 · 学考刷题 SPA ============ */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const DAY = 86400000;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const addDays = (ds, n) => { const [y, m, d] = ds.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
  const fmtDate = ds => ds ? ds.slice(5).replace('-', '月') + '日' : '';
  const fmtTime = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`; };
  const jload = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const jsave = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('本地存储写入失败，可能空间不足'); } };

  /* ---------------- 图标 ---------------- */
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    papers: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    topics: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
    review: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 3.5v5h5"/>',
    formula: '<path d="M4 20l6.5-16H19M8 11h8"/>',
    guide: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM8 7h8M8 11h8M8 15h5"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    sheet: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2M8 16h2M14 16h2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/>'
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>`;

  /* ---------------- 状态 ---------------- */
  const settings = Object.assign({ theme: 'system', fs: 'standard' }, jload('xk.settings', {}));
  const prog = Object.assign({ q: {}, papers: {}, sessions: [], last: null, days: {} }, jload('xk.progress', {}));
  const saveProg = () => jsave('xk.progress', prog);
  const saveSettings = () => jsave('xk.settings', settings);
  let manifest = null;
  let knowledge = null;
  const paperCache = {};
  const subMap = {}; // id -> subject meta

  function applyTheme() {
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = settings.theme === 'dark' || (settings.theme === 'system' && sysDark);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.fs = settings.fs;
  }
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  applyTheme();

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); }

  function openModal(html) {
    $('#modal-root').innerHTML = `<div class="modal-mask"><div class="modal">${html}</div></div>`;
    $('#modal-root .modal-mask').addEventListener('click', e => { if (e.target.classList.contains('modal-mask')) closeModal(); });
    typeset($('#modal-root'));
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  /* ---- 页内图片灯箱：点击可放大，支持关闭按钮 / 点遮罩 / ESC 收回 ---- */
  let lightboxEl = null;
  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement('div');
    lightboxEl.className = 'lightbox';
    lightboxEl.innerHTML = '<button class="lightbox-close" aria-label="关闭图片">×</button><img alt=""><div class="lightbox-cap"></div>';
    lightboxEl.addEventListener('click', e => { if (e.target === lightboxEl || e.target.classList.contains('lightbox-close')) closeLightbox(); });
    document.body.appendChild(lightboxEl);
    return lightboxEl;
  }
  function openLightbox(src, alt, cap) {
    const el = ensureLightbox();
    const im = el.querySelector('img');
    im.src = src; im.alt = alt || '';
    el.querySelector('.lightbox-cap').textContent = cap || alt || '';
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove('open');
    lightboxEl.querySelector('img').removeAttribute('src');
    document.body.style.overflow = '';
  }
  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img.zoomable');
    if (im) { e.preventDefault(); openLightbox(im.currentSrc || im.src, im.getAttribute('alt') || '', im.getAttribute('data-cap') || ''); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });
  function confirmModal(title, desc, okText, onOk, danger) {
    openModal(`<h3>${esc(title)}</h3><p class="muted small" style="margin:6px 0 0">${desc || ''}</p>
      <div class="modal-actions"><button class="btn ghost" id="m-cancel">取消</button><button class="btn ${danger ? 'danger' : 'primary'}" id="m-ok">${esc(okText)}</button></div>`);
    $('#m-cancel').onclick = closeModal;
    $('#m-ok').onclick = () => { closeModal(); onOk(); };
  }

  /* ---------------- 数据加载 ---------------- */
  async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error('load fail ' + url); return r.json(); }
  async function loadManifest() {
    if (manifest) return manifest;
    manifest = await getJSON('data/manifest.json');
    (manifest.subjects || []).forEach(s => subMap[s.id] = s);
    return manifest;
  }
  async function getPaper(pid) {
    if (paperCache[pid]) return paperCache[pid];
    const meta = manifest.papers.find(p => p.id === pid);
    if (!meta) throw new Error('未找到试卷 ' + pid);
    const data = await getJSON(meta.file);
    // 统一字段
    data.id = pid; data.meta = meta;
    data.questions.forEach(q => { q.qid = `${pid}-${q.number}`; if (!q.score) q.score = meta.perScore && meta.perScore[q.type] || 0; });
    paperCache[pid] = data;
    return data;
  }
  async function getKnowledge() {
    if (knowledge) return knowledge;
    knowledge = await getJSON('data/knowledge.json');
    return knowledge;
  }
  const paperById = pid => manifest.papers.find(p => p.id === pid);
  const topicName = (sub, tid) => { const t = (manifest.topics || {})[sub] || []; const f = t.find(x => x.id === tid); return f ? f.name : tid; };

  /* ---------------- 进度 & 记忆 ---------------- */
  const SRS = [0, 1, 2, 4, 7, 15, 30];
  function getRec(qid) { return prog.q[qid]; }
  function touchDay() { const d = today(); prog.days[d] = prog.days[d] || 0; }
  function recordAnswer(q, paper, correct, opts = {}) {
    const qid = q.qid;
    const rec = prog.q[qid] || (prog.q[qid] = { sub: paper.subject, topic: q.topic || '', pid: paper.id, num: q.number, sn: (q.stem || (q.ocrText ? '' : '图片题')).slice(0, 60), pt: paper.shortTitle || paper.title, attempts: 0, right: 0, wrong: 0, wrongCount: 0, box: 0, due: '', mastered: false, last: 0 });
    rec.attempts++; rec.last = Date.now();
    if (correct) {
      rec.right++;
      if (opts.review) { rec.box = Math.min((rec.box || 0) + 1, 6); if (rec.box >= 6) { rec.mastered = true; } rec.due = addDays(today(), SRS[rec.box]); }
    } else {
      rec.wrong++; rec.wrongCount = (rec.wrongCount || 0) + 1; rec.box = 1; rec.mastered = false; rec.due = addDays(today(), 1);
    }
    touchDay(); prog.days[today()]++;
    saveProg();
  }
  /* ---------------- 错因备注 ---------------- */
  const NOTE_TIPS = ['概念记混', '计算失误', '审题不清', '公式没记住', '粗心看错选项'];
  function noteBoxHTML(qid) {
    const rec = prog.q[qid];
    if (!rec || !(rec.wrongCount > 0)) return '';
    return `<div class="note-box"><div class="note-label">📝 错因备注 <span class="tiny">为什么做错？写下来下次不再踩坑（自动保存）</span></div>
      <textarea class="note-input" data-note="${esc(qid)}" rows="2" placeholder="例如：把复数虚部看反了 / 诱导公式记错…">${esc(rec.note || '')}</textarea>
      <div class="note-chips">${NOTE_TIPS.map(t => `<button type="button" data-chip="${esc(t)}">＋${esc(t)}</button>`).join('')}</div></div>`;
  }
  function bindNoteBox(root) {
    $$('.note-input', root).forEach(t => {
      let timer; const rec = () => prog.q[t.dataset.note];
      const save = () => { const r = rec(); if (r) { r.note = t.value.trim(); saveProg(); syncNoteSnip(t.dataset.note, r.note); } };
      t.oninput = () => { clearTimeout(timer); timer = setTimeout(save, 350); };
      t.onblur = () => { clearTimeout(timer); save(); };
    });
    $$('.note-chips button', root).forEach(b => b.onclick = () => {
      const t = b.closest('.note-box').querySelector('.note-input'); if (!t) return;
      const cur = t.value.trim(); const add = b.dataset.chip;
      if (cur.includes(add)) return;
      t.value = cur ? cur.replace(/[；;]\s*$/, '') + '；' + add : add;
      t.dispatchEvent(new Event('input')); t.focus();
    });
  }
  function noteSnipHTML(qid) { const r = prog.q[qid]; return r && r.note ? `<div class="tiny note-snip">📝 备注：${esc(r.note)}</div>` : ''; }
  function syncNoteSnip(qid, val) {
    const r = prog.q[qid]; if (!r) return;
    const onResult = (location.hash || '').startsWith('#/result/');
    $$('.review-item').forEach(el => {
      const hit = el.dataset.qid === qid || (onResult && el.dataset.q && +el.dataset.q === +r.num);
      if (!hit) return;
      const grow = el.querySelector('.grow'); if (!grow) return;
      let sn = grow.querySelector('.note-snip');
      if (val) { if (!sn) { sn = document.createElement('div'); sn.className = 'tiny note-snip'; grow.appendChild(sn); } sn.textContent = '📝 备注：' + val; }
      else if (sn) sn.remove();
    });
  }
  function isDue(rec) { return rec && rec.wrongCount > 0 && !rec.mastered && rec.due && rec.due <= today(); }
  function dueList() { return Object.keys(prog.q).filter(qid => isDue(prog.q[qid])); }
  function wrongList() { return Object.keys(prog.q).filter(qid => { const r = prog.q[qid]; return r.wrongCount > 0 && !r.mastered; }); }
  function masteredCount() { return Object.keys(prog.q).filter(qid => prog.q[qid].mastered).length; }
  function setLast(type, href, title) { prog.last = { type, href, title, ts: Date.now() }; saveProg(); }

  /* ---------------- 文本渲染 ---------------- */
  function fmt(text) {
    let s = esc(text || '');
    s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    // 完形/语法填空的空位 ___21___ / ___36___
    s = s.replace(/_{2,}\s*(\d{1,2})\s*_{2,}/g, '<span class="blank">$1</span>');
    s = s.replace(/_{3,}/g, '<span class="blank gap">　</span>');
    // 向量组合箭头（U+20D7）在部分字体缺字形，改为上划线显示
    s = s.replace(/([A-Za-z]{1,2})⃗/g, '<span class="vec">$1</span>');
    s = s.replace(/\n/g, '<br>');
    return s;
  }
  function typeset(el) {
    if (!el || !window.renderMathInElement) return;
    try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: 'ignore', errorColor: 'inherit', ignoredTags: ['script', 'noscript', 'style', 'textarea', 'option', 'pre', 'code'] }); } catch (e) { }
  }
  function normAns(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/[，。；：、！？“”"'’‘（）()【】\[\]{}]/g, '').replace(/／/g, '/');
  }
  function checkFill(given, q) {
    const g = normAns(given); if (!g) return false;
    const ans = String(q.answerText || '').split(/[\/或]/).map(normAns).filter(Boolean);
    return ans.includes(g);
  }
  function typeName(q) {
    if (q.type === 'essay') return '主观题';
    if (q.type === 'fill') return '填空题';
    if (q.type === 'cloze') return '完形填空';
    if (q.type === 'choice') return '选择题';
    return '题';
  }
  const OPTK = 'ABCD';

  /* ---------------- 壳：导航 ---------------- */
  const NAV = [
    { id: 'home', href: '#/home', name: '首页', icon: 'home' },
    { id: 'papers', href: '#/papers', name: '题库', icon: 'papers' },
    { id: 'topics', href: '#/topics', name: '考点专项', icon: 'topics' },
    { id: 'review', href: '#/review', name: '复习', icon: 'review' },
    { id: 'formulas', href: '#/formulas', name: '公式速查', icon: 'formula' },
    { id: 'guides', href: '#/guides', name: '考点精讲', icon: 'guide' },
    { id: 'me', href: '#/me', name: '学情', icon: 'me' }
  ];
  const TABS = [
    { id: 'home', href: '#/home', name: '首页', icon: 'home' },
    { id: 'papers', href: '#/papers', name: '题库', icon: 'papers' },
    { id: 'review', href: '#/review', name: '复习', icon: 'review' },
    { id: 'knowledge', href: '#/topics', name: '知识', icon: 'guide' },
    { id: 'me', href: '#/me', name: '我的', icon: 'me' }
  ];
  function renderShell(active) {
    const sb = $('#sidebar');
    sb.innerHTML = `<a class="brand" href="#/home"><div class="brand-logo">学</div><div><div class="brand-name">春季高考 · 学考</div><div class="brand-sub">广东学考刷题站</div></div></a>
      ${NAV.map(n => `<a class="nav-item ${active === n.id ? 'active' : ''}" href="${n.href}">${icon(n.icon)}<span>${n.name}</span></a>`).join('')}
      <div class="side-foot"><button class="theme-btn" id="theme-cycle" title="切换浅色 / 深色 / 跟随系统">${themeIcon()}<span>${themeLabel()}</span></button><span class="author-note">作者 <b>@顶呱呱顶呱顶</b></span></div>`;
    const themeBtn = $('#theme-cycle'); if (themeBtn) themeBtn.onclick = cycleTheme;
    $('#tabbar').innerHTML = TABS.map(n => {
      const act = active === n.id || (n.id === 'knowledge' && ['topics', 'formulas', 'guides'].includes(active));
      return `<a href="${n.href}" class="${act ? 'active' : ''}">${icon(n.icon)}<span>${n.name}</span></a>`;
    }).join('');
  }
  function themeIcon() { return icon(settings.theme === 'light' ? 'sun' : settings.theme === 'dark' ? 'moon' : 'auto'); }
  function themeLabel() { return settings.theme === 'light' ? '浅色外观' : settings.theme === 'dark' ? '深色外观' : '跟随系统'; }
  function cycleTheme() { const o = ['system', 'light', 'dark']; settings.theme = o[(o.indexOf(settings.theme) + 1) % 3]; saveSettings(); applyTheme(); renderShell(currentNav); toast(themeLabel()); }

  /* ---------------- 首页 ---------------- */
  function greeting() { const h = new Date().getHours(); return h < 6 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'; }
  function dateLine() { const d = new Date(); const wd = '周日周一周二周三周四周五周六'.slice(d.getDay() * 2, d.getDay() * 2 + 2); return `${d.getMonth() + 1}月${d.getDate()}日 · ${wd}`; }
  function totalStats() {
    const ks = Object.keys(prog.q); let right = 0, wrong = 0;
    ks.forEach(k => { right += prog.q[k].right || 0; wrong += prog.q[k].wrong || 0; });
    return { done: ks.length, right, wrong, acc: right + wrong ? Math.round(right / (right + wrong) * 100) : 0 };
  }
  function subjectCount(sub) { return manifest.papers.filter(p => p.subject === sub).length; }

  function homeView() {
    const st = totalStats(); const due = dueList().length; const days = Object.keys(prog.days).length;
    const subs = manifest.subjects.filter(s => subjectCount(s.id) > 0);
    const lastHref = prog.last && prog.last.href ? prog.last.href : '#/papers';
    const heroLine = due > 0 ? `今天有 <b>${due}</b> 道错题等你复习，坚持一下把它拿下。` : (prog.last ? `上次学到「${esc(prog.last.title || '练习')}」，接着来吧。` : '把 2017–2026 真题和 2027 模拟卷刷透，春季高考稳稳上岸。');
    return `
    <div class="hero">
      <svg class="hero-art" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c4 4 4 16 0 20M12 2c-4 4-4 16 0 20"/></svg>
      <h1>${greeting()}，同学</h1>
      <div class="date">${dateLine()}</div>
      <p>${heroLine}</p>
      <div class="hero-cta">
        <a class="btn white lg" href="${lastHref}">${prog.last ? '继续学习' : '开始刷题'}</a>
        ${due > 0 ? `<a class="btn lg" href="#/review">今日复习 ${due} 题</a>` : ''}
      </div>
    </div>
    <div class="quick">
      <a href="#/papers"><div class="qicon" style="background:var(--accent-soft);color:var(--accent)">${icon('papers')}</div><b>真题模拟</b><span>整卷模考，计时交卷</span></a>
      <a href="#/topics"><div class="qicon" style="background:var(--green-soft);color:var(--green)">${icon('topics')}</div><b>考点专项</b><span>按考点分类刷题</span></a>
      <a href="#/review"><div class="qicon" style="background:var(--red-soft);color:var(--red)">${icon('review')}</div><b>错题复习</b><span>${due ? due + ' 题待复习' : '遗忘曲线安排'}</span></a>
      <a href="#/formulas"><div class="qicon" style="background:var(--orange-soft);color:var(--orange)">${icon('formula')}</div><b>公式速查</b><span>考前速记卡片</span></a>
      <a href="#/guides"><div class="qicon" style="background:var(--purple-soft);color:var(--purple)">${icon('guide')}</div><b>考点精讲</b><span>章节考点与易错点</span></a>
    </div>
    <div class="grid4 mt16">
      <div class="stat"><div class="num">${st.done}</div><div class="lab">已练题目</div></div>
      <div class="stat"><div class="num">${st.acc}<small style="font-size:14px">%</small></div><div class="lab">正确率</div></div>
      <div class="stat"><div class="num">${due}</div><div class="lab">今日待复习</div></div>
      <div class="stat"><div class="num">${days}</div><div class="lab">学习天数</div></div>
    </div>
    <div class="section-title">选择学科</div>
    <div class="grid3">
      ${subs.map(s => {
        const ps = manifest.papers.filter(p => p.subject === s.id);
        const realPs = ps.filter(p => p.kind === 'real');
        const mockN = ps.length - realPs.length;
        const realQ = realPs.reduce((a, p) => a + p.qCount, 0);
        const mockQ = ps.filter(p => p.kind !== 'real').reduce((a, p) => a + p.qCount, 0);
        const qn = realQ + mockQ;
        const dn = Object.keys(prog.q).filter(k => prog.q[k].sub === s.id).length;
        return `<div class="card clickable" onclick="location.hash='#/papers/${s.id}'">
          <div class="row between"><span class="pill" style="background:${s.color}1c;color:${s.color}">${s.name}</span><span class="tiny">真题 ${realPs.length} 套 · 模拟 ${mockN} 套</span></div>
          <div style="font-size:20px;font-weight:800;margin-top:14px;letter-spacing:-.3px">${s.name} · 学考</div>
          <div class="tiny mt4" style="margin-top:3px">十年真题 ${realQ} 题 + 2027 模拟卷${mockQ ? ` ${mockQ} 题` : '原卷'}</div>
          <div class="bar mt12"><i style="width:${qn ? Math.round(dn / qn * 100) : 0}%;background:${s.color}"></i></div>
          <div class="tiny" style="margin-top:6px">已练 ${dn} / ${qn} 题</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  /* ---------------- 题库 ---------------- */
  let curSubject = 'math';
  function papersView(sub) {
    if (sub && subMap[sub]) curSubject = sub;
    if (!subjectCount(curSubject)) { const f = manifest.subjects.find(s => subjectCount(s.id) > 0); if (f) curSubject = f.id; }
    const s = subMap[curSubject];
    const ps = manifest.papers.filter(p => p.subject === curSubject);
    const real = ps.filter(p => p.kind === 'real').sort((a, b) => b.year - a.year);
    const mock = ps.filter(p => p.kind !== 'real').sort((a, b) => (a.year - b.year) || (a.set - b.set));
    const st = totalStats();
    const card = p => {
      if (p.image) {
        return `<div class="paper-card" onclick="location.hash='#/paper/${p.id}'">
        <div class="year-badge" style="background:linear-gradient(145deg,${s.color},${s.color}bb)"><b>${p.year}</b><span>${esc(p.setName || '模拟')}</span></div>
        <div class="grow"><div class="paper-title">${esc(p.title)}</div>
          <div class="paper-meta">原卷图片版 · ${p.pages.length} 页 · ${p.totalScore} 分 · ${p.duration} 分钟 · 含答案册</div></div>
        <span class="pill">图片</span>
      </div>`;
      }
      const done = Object.keys(prog.q).filter(k => prog.q[k].pid === p.id).length;
      const pct = p.qCount ? Math.round(done / p.qCount * 100) : 0;
      const pr = prog.papers[p.id];
      return `<div class="paper-card" onclick="location.hash='#/paper/${p.id}'">
        <div class="year-badge" style="background:linear-gradient(145deg,${s.color},${s.color}bb)"><b>${p.year}</b><span>${p.kind === 'real' ? '真题' : (p.setName || '模拟')}</span></div>
        <div class="grow"><div class="paper-title">${esc(p.title)}</div>
          <div class="paper-meta">${p.qCount} 题 · ${p.totalScore} 分 · ${p.duration} 分钟${pr ? ` · 最佳 ${pr.best}%` : ''}</div></div>
        <div class="ring" style="--p:${pct}"><i>${pct}%</i></div>
      </div>`;
    };
    const realN = ps.filter(p => p.kind === 'real').length;
    const imgN = ps.filter(p => p.image).length;
    const mockTextN = ps.filter(p => p.kind !== 'real' && !p.image).length;
    const mockN = ps.filter(p => p.kind !== 'real').length;
    return `
    <div class="page-head"><div><div class="page-title">题库</div><div class="page-sub">共 ${ps.length} 套（真题 ${realN} 套 · ${ps.filter(p => p.kind === 'real').reduce((a, p) => a + p.qCount, 0)} 题；模拟卷 ${mockN} 套：可作答 ${mockTextN} 套${imgN ? ` + 原卷图片 ${imgN} 套` : ''}） · 已练 ${st.done} 题</div></div></div>
    <div class="seg">${manifest.subjects.map(x => `<button class="${x.id === curSubject ? 'on' : ''}" onclick="location.hash='#/papers/${x.id}'">${x.name}</button>`).join('')}</div>
    ${real.length ? `<div class="section-title">历年真题 · ${real.length} 套</div>${real.map(card).join('')}` : ''}
    ${mock.length ? `<div class="section-title">2027 模拟卷 · ${mock.length} 套</div>${mock.map(card).join('')}` : ''}
    ${!ps.length ? `<div class="empty"><div class="big">📚</div>${s ? s.name : ''}题库正在整理中</div>` : ''}`;
  }

  async function paperDetailView(pid) {
    if (paperById(pid) && paperById(pid).image) return imagePaperView(pid);
    const p = await getPaper(pid); const meta = p.meta; const s = subMap[meta.subject];
    const pr = prog.papers[pid];
    const done = p.questions.filter(q => prog.q[q.qid]).length;
    const inExam = jload('xk.exam.' + pid, null);
    const typeCount = {};
    p.questions.forEach(q => typeCount[q.type] = (typeCount[q.type] || 0) + 1);
    const topics = {};
    p.questions.forEach(q => { if (q.topic) topics[q.topic] = (topics[q.topic] || 0) + 1; });
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="location.hash='#/papers/${meta.subject}'">${icon('back')} 返回</button></div>
    <div class="card">
      <div class="row wrap">
        <div class="year-badge" style="background:linear-gradient(145deg,${s.color},${s.color}bb);width:64px;height:64px"><b>${meta.year}</b><span>${meta.kind === 'real' ? '真题' : (meta.setName || '模拟')}</span></div>
        <div class="grow"><div style="font-size:22px;font-weight:800;letter-spacing:-.4px">${esc(p.title)}</div>
          <div class="row wrap mt8"><span class="pill blue">${s.name}</span><span class="pill">${p.questions.length} 题</span><span class="pill">${p.totalScore || meta.totalScore} 分</span><span class="pill">${p.duration || meta.duration} 分钟</span></div></div>
      </div>
      <div class="row wrap mt16" style="gap:10px">
        <a class="btn primary lg" href="#/exam/${pid}">${inExam ? '继续考试' : '开始整卷模考'}</a>
        ${done ? `<span class="pill green">已练 ${done} / ${p.questions.length} 题</span>` : ''}
        ${pr ? `<span class="pill orange">上次客观题 ${pr.objScore} / ${pr.objTotal} 分</span><a class="btn sm ghost" href="#/result/${pid}">查看成绩</a>` : ''}
      </div>
      <div class="tiny mt12">考试模式：限时 ${p.duration || meta.duration} 分钟，自动保存作答；<strong>全部题目做完才能交卷查看解析</strong>，交卷后出分并逐题解析；做错的题自动进错题本。${meta.pair ? ' 本卷为图片题：选择题直接点 A/B/C/D 作答，填空/解答题交卷后对照答案图自评。' : ''}</div>
    </div>
    <div class="section-title">试卷结构</div>
    <div class="grid3">${Object.keys(typeCount).map(t => `<div class="stat"><div class="num" style="font-size:20px">${typeCount[t]} 题</div><div class="lab">${typeName({ type: t })}</div></div>`).join('')}</div>
    <div class="section-title">涉及考点</div>
    <div class="chip-list">${Object.keys(topics).map(t => `<a class="chip" href="#/topic/${meta.subject}/${t}">${esc(topicName(meta.subject, t))}<i>${topics[t]}</i></a>`).join('') || '<span class="tiny">暂无考点标签</span>'}</div>`;
  }

  /* ---- 2027 数学模拟卷: 题目—答案/解析对照版（文字题 + 原卷裁剪图兜底） ---- */
  async function pairPaperView(pid) {
    const p = await getPaper(pid); const meta = p.meta; const s = subMap[meta.subject];
    const done = p.questions.filter(q => prog.q[q.qid]).length;
    const textN = p.questions.filter(q => q.ocrText).length;
    const rows = p.questions.map(q => {
      const qbody = q.ocrText
        ? `<div class="qstem">${fmt(q.stem)}</div>${q.options && q.options.length ? `<div class="pair-opts">${q.options.map((o, i) => `<div><b>${OPTK[i]}.</b> ${fmt(o)}</div>`).join('')}</div>` : ''}`
        : `<img class="zoomable" loading="lazy" src="${q.img}" alt="第 ${q.number} 题题目（原卷）" data-cap="第 ${q.number} 题 · 点击图片放大，点右上角 × 或按 ESC 收回">`;
      const ansBig = q.type === 'choice' && q.answer ? `<div class="pair-answer-big">答案：${esc(q.answer)}</div>` : '';
      const abody = `${ansBig}<img class="zoomable" loading="lazy" src="${q.explImg}" alt="第 ${q.number} 题答案与解析（原卷）" data-cap="第 ${q.number} 题 · 答案与解析，点击图片放大">`;
      return `<div class="pair-row" id="pq-${q.number}">
        <div class="pair-col pair-q"><div class="pair-head"><span class="pill blue">第 ${q.number} 题</span><span class="pill">${typeName(q)}</span>${q.score ? `<span class="pill">${q.score} 分</span>` : ''}${q.ocrText ? '<span class="pill green">文字题</span>' : '<span class="pill">原卷图</span>'}</div>${qbody}</div>
        <div class="pair-col pair-a"><div class="pair-head"><span class="pill orange">答案 / 解析</span>${q.type === 'choice' ? '<span class="tiny">题目原卷图 · 答案册裁剪图</span>' : '<span class="tiny">答案与解析裁剪图</span>'}</div>${abody}</div>
      </div>`;
    }).join('');
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="history.back()">${icon('back')} 返回</button></div>
    <div class="card">
      <div class="row wrap">
        <div class="year-badge" style="background:linear-gradient(145deg,${s.color},${s.color}bb);width:64px;height:64px"><b>${meta.year}</b><span>${esc(meta.setName || '模拟')}</span></div>
        <div class="grow"><div style="font-size:22px;font-weight:800;letter-spacing:-.4px">${esc(p.title)}</div>
          <div class="row wrap mt8"><span class="pill blue">${s.name}</span><span class="pill green">题目 · 答案对照</span><span class="pill">${p.questions.length} 题</span><span class="pill">${p.totalScore || 150} 分</span><span class="pill">${p.duration || 90} 分钟</span></div></div>
      </div>
      <div class="tiny mt12">左栏为题目，右栏为参考答案与解析。为保证可读性：清晰的纯文字题（${textN} 题）显示文字版，其余题目与解析均使用原卷 300dpi 裁剪图展示；点击任意图片可放大，点右上角「×」、点遮罩或按 ESC 关闭。</div>
    </div>
    <div class="section-title">逐题对照 · ${p.questions.length} 题</div>
    <div class="pair-list">${rows}</div>`;
  }

  /* ---- 2027 模拟卷: 原卷图片版 ---- */
  function imagePaperView(pid) {
    const m = paperById(pid); const s = subMap[m.subject];
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="location.hash='#/papers/${m.subject}'">${icon('back')} 返回</button></div>
    <div class="card">
      <div class="row wrap">
        <div class="year-badge" style="background:linear-gradient(145deg,${s.color},${s.color}bb);width:64px;height:64px"><b>${m.year}</b><span>${esc(m.setName || '模拟')}</span></div>
        <div class="grow"><div style="font-size:22px;font-weight:800;letter-spacing:-.4px">${esc(m.title)}</div>
          <div class="row wrap mt8"><span class="pill blue">${s.name}</span><span class="pill">原卷图片版</span><span class="pill">${m.pages.length} 页（A3 双页对开）</span><span class="pill">${m.totalScore} 分</span><span class="pill">${m.duration} 分钟</span></div></div>
      </div>
      <div class="tiny mt12">该套为 2027 版模拟卷，原 PDF 为纯图片扫描件（公式/排版无法可靠转成文字），因此以<strong>原卷图片</strong>收录：先自己限时做完，再点下方「查看答案册」对照答案与解析。答案册为合集，按试卷标题查找本套。</div>
    </div>
    <div class="section-title">试卷原卷 · ${m.pages.length} 页</div>
    <div class="paper-imgs">${m.pages.map((u, i) => `<figure class="paper-page"><figcaption>第 ${i + 1} 页 / 共 ${m.pages.length} 页</figcaption><img loading="lazy" src="${u}" alt="第 ${i + 1} 页" class="zoomable"></figure>`).join('')}</div>
    <div class="section-title">参考答案</div>
    <div class="row wrap" style="gap:10px;margin-bottom:10px"><button class="btn primary" id="img-ans-toggle">查看答案册（${m.answerPages.length} 页）</button><span class="tiny">${esc(m.answerNote || '')}</span></div>
    <div id="img-ans-box" style="display:none" class="paper-imgs">${m.answerPages.map((u, i) => `<figure class="paper-page"><figcaption>答案册 第 ${i + 1} 页 / 共 ${m.answerPages.length} 页</figcaption><img loading="lazy" src="${u}" alt="答案第 ${i + 1} 页" class="zoomable"></figure>`).join('')}</div>`;
  }
  function bindImagePaper() {
    const b = $('#img-ans-toggle'); if (!b) return;
    b.onclick = () => { const box = $('#img-ans-box'); const show = box.style.display === 'none'; box.style.display = show ? '' : 'none'; b.textContent = show ? '收起答案册' : `查看答案册（${box.children.length} 页）`; if (show) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }

  /* ---------------- 试题渲染 ---------------- */
  function passageHTML(p, q, collapsible) {
    if (!q.passageId || !p.passages || !p.passages[q.passageId]) return '';
    const ps = p.passages[q.passageId];
    const short = (ps.text || '').length < 520;
    const psTitle = ps.label === 'cloze' ? '完形填空短文' : ps.label === 'grammar' ? '语法填空短文' : /^[A-Z]$/.test(ps.label || '') ? 'Passage ' + esc(ps.label) : esc(ps.label || '阅读材料');
    return `<div class="passage ${collapsible && !short ? 'clamp' : ''}" data-pid="${q.passageId}"><h4>${psTitle}</h4>${fmt(ps.text)}</div>${collapsible && !short ? `<a class="passage-toggle" data-more="1">展开全文 ▾</a>` : ''}`;
  }
  function isSelfQ(q) { return !!q && (q.type === 'essay' || (q.type === 'fill' && !!q.explImg)); }
  function qStemHTML(q, state) {
    if (q.ocrText && q.stem) return `<div class="qstem">${fmt(q.stem)}</div>`;
    if (q.img) return `<div class="qfig qimg"><img class="zoomable" loading="lazy" src="${q.img}" alt="第 ${q.number} 题题目（原卷）" data-cap="第 ${q.number} 题 · 点击图片放大，点右上角 × 或按 ESC 收回"></div>`;
    return `<div class="qstem">${q.stem ? fmt(q.stem) : (q.type === 'fill' ? '请根据短文内容，在空白处填入适当的单词。' : '')}</div>`;
  }
  function questionCardHTML(p, q, state) {
    // state: {chosen, revealed, given, correct, selfDone, mode}
    const rv = state.revealed;
    const selfQ = isSelfQ(q);
    let html = `<div class="qcard" data-qno="${q.number}">${passageHTML(p, q, state.collapsible)}`;
    html += `<div class="qhead mt12"><span class="pill blue">第 ${q.number} 题</span><span class="pill">${typeName(q)}</span>${q.score ? `<span class="pill">${q.score} 分</span>` : ''}${q.knowledge ? `<span class="pill purple">${esc(q.knowledge)}</span>` : (q.topic ? `<span class="pill purple">${esc(topicName(p.subject, q.topic))}</span>` : '')}</div>`;
    if (q.type === 'essay') {
      html += qStemHTML(q, state) + (q.fig ? `<div class="qfig"><img src="${q.fig}" alt="第 ${q.number} 题配图（原卷）" loading="lazy" class="zoomable"></div>` : '');
      html += `<textarea class="essay-box" placeholder="${state.mode === 'exam' ? '请写下你的解答过程或答案要点（全部完成后交卷）' : '在这里写下你的思路/答案（选填，自评用）'}" data-input="${q.number}">${esc(state.given || '')}</textarea>`;
      if (!rv && state.mode !== 'exam') html += `<div class="mt12"><button class="btn primary" data-act="reveal">查看参考答案</button></div>`;
    } else {
      html += qStemHTML(q, state) + (q.fig ? `<div class="qfig"><img src="${q.fig}" alt="第 ${q.number} 题配图（原卷）" loading="lazy" class="zoomable"></div>` : '');
      if (q.type === 'fill') {
        html += `<div class="fill-box"><input type="text" data-input="${q.number}" placeholder="输入答案" value="${esc(state.given || '')}" ${rv ? 'disabled' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">${rv || state.mode === 'exam' ? '' : '<button class="btn primary" data-act="submit-fill">提交</button>'}</div>`;
      } else {
        const hasTextOpts = q.options && q.options.length;
        const optList = hasTextOpts ? q.options.map((o, i) => [OPTK[i], o]) : OPTK.split('').map(k => [k, '']);
        html += `<div class="opts ${hasTextOpts ? '' : 'letter-opts'}">${optList.map(([k, o]) => {
          let cls = '';
          if (rv) {
            if (k === q.answer) cls = 'right';
            else if (k === state.chosen) cls = 'wrong';
            else cls = 'dim';
          } else if (k === state.chosen) cls = 'sel';
          return `<button class="opt ${cls}" data-pick="${k}" ${rv ? 'disabled' : ''}><span class="k">${k}</span>${o ? `<span>${fmt(o)}</span>` : ''}</button>`;
        }).join('')}</div>`;
      }
    }
    if (rv) {
      if (selfQ) {
        html += `<div class="result-panel neutral"><div class="verdict">参考答案</div>${q.explImg ? `<div class="qfig explimg"><img class="zoomable" loading="lazy" src="${q.explImg}" alt="第 ${q.number} 题参考答案与解析（原卷）" data-cap="第 ${q.number} 题 · 参考答案与解析，点击图片放大"></div>` : `<div class="expl" style="margin-top:8px">${fmt(q.explanation || q.answerText || '见原卷')}</div>`}</div>`;
        if ((state.mode === 'drill' || state.mode === 'result-eval') && !state.selfDone) {
          html += `<div class="mt12 row wrap"><span class="small muted">对照参考答案，自评一下：</span><button class="btn green" data-act="self-ok">我做对了</button><button class="btn danger" data-act="self-bad">我做错了</button></div>`;
        } else if (state.selfDone) {
          html += `<div class="mt12"><span class="pill ${state.correct ? 'green' : 'red'}">你的自评：${state.correct ? '✓ 做对了' : '✗ 做错了'}（错题本已更新）</span></div>`;
        }
      } else {
        const ok = state.correct;
        const ansTxt = q.answer || q.answerText || '见解析';
        html += `<div class="result-panel ${ok ? 'right' : 'wrong'}">
          <div class="verdict">${ok ? '✓ 回答正确' : '✗ 回答错误'}</div>
          <div class="ans-line">正确答案：<b>${esc(ansTxt)}${q.answer && q.answerText ? '. ' + esc(q.answerText.replace(/^[A-D][\.\s]*/, '')) : ''}</b>${!ok && state.chosen ? ` · 你的答案：${esc(state.chosen)}` : ''}${!ok && state.given && q.type === 'fill' ? ` · 你的答案：${esc(state.given)}` : ''}</div>
          ${q.explanation ? `<div class="mt12"><div class="expl-title">解析${q.knowledge ? ' · ' + esc(q.knowledge) : ''}</div><div class="expl">${fmt(q.explanation)}</div>${q.explImg ? `<div class="qfig explimg"><img class="zoomable" loading="lazy" src="${q.explImg}" alt="第 ${q.number} 题解析（原卷）" data-cap="第 ${q.number} 题 · 解析，点击图片放大"></div>` : ''}</div>` : (q.explImg ? `<div class="mt12"><div class="expl-title">解析</div><div class="qfig explimg"><img class="zoomable" loading="lazy" src="${q.explImg}" alt="第 ${q.number} 题解析（原卷）" data-cap="第 ${q.number} 题 · 解析，点击图片放大"></div></div>` : '')}
        </div>`;
      }
    }
    return html + '</div>';
  }

  function bindQuestionCard(root, p, q, state, handlers) {
    // handlers: {onPick(k), onSubmitFill(val), onReveal(), onSelfOk(), onSelfBad()}
    $$('.passage-toggle', root).forEach(a => a.onclick = () => { const ps = a.previousElementSibling; ps.classList.toggle('clamp'); a.textContent = ps.classList.contains('clamp') ? '展开全文 ▾' : '收起 ▴'; });
    if (!handlers) return;
    $$('.opt', root).forEach(b => b.onclick = () => { if (!state.revealed) handlers.onPick && handlers.onPick(b.dataset.pick); });
    const inp = $('[data-input]', root);
    if (inp) inp.oninput = () => handlers.onInput && handlers.onInput(inp.value);
    const sf = $('[data-act="submit-fill"]', root);
    if (sf) sf.onclick = () => { const v = inp ? inp.value : ''; if (!v.trim()) { toast('先输入答案哦'); return; } handlers.onSubmitFill && handlers.onSubmitFill(v); };
    if (inp && q.type === 'fill') inp.onkeydown = e => { if (e.key === 'Enter') sf && sf.click(); };
    const rv = $('[data-act="reveal"]', root); if (rv) rv.onclick = () => handlers.onReveal && handlers.onReveal();
    const ok = $('[data-act="self-ok"]', root); if (ok) ok.onclick = () => handlers.onSelfOk && handlers.onSelfOk();
    const bad = $('[data-act="self-bad"]', root); if (bad) bad.onclick = () => handlers.onSelfBad && handlers.onSelfBad();
  }

  /* ---------------- 整卷模考 ---------------- */
  let exam = null; // {pid, answers:{}, idx, elapsed, startedAt, tick}
  function examKey(pid) { return 'xk.exam.' + pid; }
  function examUsed() { return exam ? (exam.elapsed || 0) + Math.floor((Date.now() - exam.startedAt) / 1000) : 0; }
  function saveExam() { if (exam) jsave(examKey(exam.pid), { answers: exam.answers, idx: exam.idx, startedAt: Date.now(), elapsed: examUsed() }); }
  function pauseExam() {
    if (!exam) return;
    const used = examUsed();
    if (exam.tick) { clearInterval(exam.tick); exam.tick = null; }
    exam.elapsed = used; exam.startedAt = Date.now();
    jsave(examKey(exam.pid), { answers: exam.answers, idx: exam.idx, startedAt: exam.startedAt, elapsed: used });
    exam = null;
  }
  async function examView(pid) {
    const meta0 = paperById(pid);
    if (meta0 && meta0.image) { location.hash = '#/paper/' + pid; return; }
    const p = await getPaper(pid);
    const saved = jload(examKey(pid), null);
    const hasElapsed = saved && typeof saved.elapsed === 'number';
    exam = { pid, answers: saved ? saved.answers || {} : {}, idx: saved ? Math.min(saved.idx || 0, p.questions.length - 1) : 0, elapsed: hasElapsed ? Math.max(0, saved.elapsed) : 0, startedAt: Date.now(), tick: null };
    if (!hasElapsed) saveExam();
    const view = $('#view');
    view.innerHTML = `<div class="exam-top"><button class="btn sm exam-exit" id="ex-exit" title="退出考试（进度会保存）">${icon('back')}<span>退出</span></button>
        <div class="grow"><div class="tiny">${esc(p.shortTitle || p.title)} · 整卷模考</div><div class="row" style="gap:8px"><span class="timer" id="ex-timer">00:00</span><span class="tiny" id="ex-prog"></span></div></div>
        <button class="btn sm" id="ex-sheet">${icon('sheet')} 答题卡</button><button class="btn sm primary" id="ex-submit">交卷</button></div>
      <div id="ex-body"></div>`;
    const body = $('#ex-body');
    const duration = (p.duration || 90) * 60;
    function tickTimer() { const el = $('#ex-timer'); if (!el || !exam) return; const used = examUsed(); el.textContent = fmtTime(used); const left = duration - used; if (left <= 0) { clearInterval(exam.tick); exam.tick = null; doSubmit(true); } else if (left <= 300) el.style.color = 'var(--red)'; }
    function renderQ() {
      const q = p.questions[exam.idx];
      const chosen = exam.answers[q.number] || '';
      body.innerHTML = questionCardHTML(p, q, { chosen, given: chosen, revealed: false, mode: 'exam', collapsible: true }) + `
        <div class="exam-nav"><button class="btn ghost" id="ex-prev" ${exam.idx === 0 ? 'disabled' : ''}>上一题</button>
        <span class="tiny">${exam.idx + 1} / ${p.questions.length}</span>
        ${exam.idx === p.questions.length - 1 ? '<button class="btn primary" id="ex-next">检查并交卷</button>' : '<button class="btn primary" id="ex-next">下一题</button>'}</div>`;
      $('#ex-prog').textContent = `${exam.idx + 1}/${p.questions.length}`;
      const inp = $('[data-input]', body);
      if (inp) inp.oninput = () => { exam.answers[q.number] = inp.value; saveExam(); };
      $$('.opt', body).forEach(b => b.onclick = () => { exam.answers[q.number] = b.dataset.pick; saveExam(); renderQ(); });
      $('#ex-prev').onclick = () => { exam.idx--; saveExam(); renderQ(); window.scrollTo(0, 0); };
      $('#ex-next').onclick = () => { if (exam.idx === p.questions.length - 1) trySubmit(); else { exam.idx++; saveExam(); renderQ(); window.scrollTo(0, 0); } };
      bindQuestionCard(body, p, q, { revealed: false }, null);
      typeset(body);
    }
    function openSheet() {
      const ans = exam.answers;
      openModal(`<h3>答题卡</h3><div class="tiny" style="margin-top:2px">已答 ${p.questions.filter(q => ans[q.number] && String(ans[q.number]).trim()).length} / ${p.questions.length} 题 · 全部做完才能交卷查看解析</div>
        <div class="sheet-grid">${p.questions.map((q, i) => `<button class="${ans[q.number] && String(ans[q.number]).trim() ? 'done' : ''} ${i === exam.idx ? 'cur' : ''}" data-jump="${i}">${q.number}</button>`).join('')}</div>
        <div class="modal-actions"><button class="btn primary" id="sh-close">继续作答</button></div>`);
      $$('.sheet-grid button').forEach(b => b.onclick = () => { exam.idx = +b.dataset.jump; saveExam(); closeModal(); renderQ(); window.scrollTo(0, 0); });
      $('#sh-close').onclick = closeModal;
    }
    function trySubmit() {
      const un = p.questions.filter(q => !(exam.answers[q.number] && String(exam.answers[q.number]).trim())).length;
      if (un > 0) {
        toast(`还有 ${un} 道题未作答，全部做完才能交卷查看解析`);
        openSheet();
        return;
      }
      confirmModal('确认交卷？', '全部题目已作答，交卷后立即出分并显示答案与解析。', '交卷', () => doSubmit(false));
    }
    async function doSubmit(auto) {
      if (exam.tick) { clearInterval(exam.tick); exam.tick = null; }
      const usedSec = examUsed();
      let objScore = 0, objTotal = 0, right = 0, wrong = 0, blank = 0, essayQ = 0;
      p.questions.forEach(q => {
        const given = exam.answers[q.number];
        const has = given != null && String(given).trim() !== '';
        if (isSelfQ(q)) { if (has) essayQ++; return; }
        objTotal += q.score || 0;
        if (!has) { blank++; return; }
        const ok = (q.type === 'fill') ? checkFill(given, q) : (given === q.answer);
        if (ok) { right++; objScore += q.score || 0; recordAnswer(q, p, true, { exam: true }); } else { wrong++; recordAnswer(q, p, false, { exam: true }); }
      });
      const prev = prog.papers[pid];
      const best = Math.max(prev ? prev.best : 0, objTotal ? Math.round(objScore / objTotal * 100) : 0);
      prog.papers[pid] = { answers: exam.answers, submittedAt: Date.now(), usedSec, objScore, objTotal, right, wrong, blank, essayQ, best };
      prog.sessions.push({ ts: Date.now(), type: 'exam', sub: p.subject, title: p.shortTitle || p.title, right, total: p.questions.filter(q => !isSelfQ(q)).length, score: objScore, totalScore: objTotal, sec: usedSec, pid });
      if (prog.sessions.length > 100) prog.sessions = prog.sessions.slice(-100);
      setLast('exam', '#/result/' + pid, p.shortTitle || p.title);
      saveProg();
      localStorage.removeItem(examKey(pid));
      exam = null;
      if (auto) toast('考试时间到，已自动交卷');
      location.replace('#/result/' + pid);
    }
    $('#ex-exit').onclick = () => { confirmModal('退出考试？', '作答进度和已用时间都会保存，下次进入继续计时。', '退出', () => { pauseExam(); location.replace('#/paper/' + pid); }); };
    $('#ex-sheet').onclick = openSheet;
    $('#ex-submit').onclick = trySubmit;
    renderQ(); tickTimer(); exam.tick = setInterval(tickTimer, 1000);
  }

  async function resultView(pid) {
    const p = await getPaper(pid); const pr = prog.papers[pid];
    if (!pr) return `<div class="empty">还没有这套卷子的成绩，<a href="#/exam/${pid}">去考一次</a></div>`;
    const pct = pr.objTotal ? Math.round(pr.objScore / pr.objTotal * 100) : 0;
    const fmtT = t => new Date(t).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="location.hash='#/paper/${pid}'">${icon('back')} 返回试卷</button></div>
    <div class="score-hero">
      <div class="tiny">${esc(p.title)} · 客观题得分</div>
      <div class="score-num mt8">${pr.objScore}<small> / ${pr.objTotal}</small></div>
      <div class="row wrap" style="justify-content:center;margin-top:14px">
        <span class="pill green">答对 ${pr.right} 题</span><span class="pill red">答错 ${pr.wrong} 题</span>${pr.blank ? `<span class="pill">未答 ${pr.blank} 题</span>` : ''}<span class="pill blue">用时 ${fmtTime(pr.usedSec)}</span><span class="pill">正确率 ${pct}%</span>
      </div>
      <div class="tiny mt12">${fmtT(pr.submittedAt)} 交卷${pr.essayQ ? ' · 含主观题，请点开题号对照参考答案自评' : ''}</div>
    </div>
    <div class="section-title">逐题回顾</div>
    ${p.questions.map(q => {
      const given = pr.answers[q.number]; const has = given != null && String(given).trim() !== '';
      const ev = (pr.essayEval || {})[q.number];
      let cls = 'skip', mark = q.number;
      const selfQ = isSelfQ(q);
      if (selfQ) { cls = ev === 'ok' ? 'ok' : ev === 'bad' ? 'bad' : (has ? 'wait' : 'skip'); }
      else if (!has) { cls = 'skip'; }
      else if ((q.type === 'fill') ? checkFill(given, q) : given === q.answer) cls = 'ok'; else cls = 'bad';
      const evTxt = selfQ ? `<span class="pill ${ev === 'ok' ? 'green' : ev === 'bad' ? 'red' : 'orange'}" style="margin-left:6px">${ev === 'ok' ? '自评 ✓' : ev === 'bad' ? '自评 ✗' : '待自评'}</span>` : '';
      return `<div class="review-item" data-q="${q.number}"><span class="dot ${cls}">${mark}</span><div class="grow"><div style="font-weight:600;font-size:14.5px">第 ${q.number} 题 · ${typeName(q)}${evTxt}</div><div class="tiny">${esc((q.stem || (q.ocrText ? '' : '图片题')).slice(0, 46))}</div>${noteSnipHTML(q.qid)}</div><span class="tiny">查看解析 ${icon('chev', '')}</span></div>`;
    }).join('')}
    <div class="row mt16 wrap"><a class="btn primary" href="#/exam/${pid}">再做一次</a><a class="btn" href="#/paper/${pid}">返回试卷</a><a class="btn ghost" href="#/review">去复习错题</a></div>`;
  }
  function bindResultView(pid) {
    getPaper(pid).then(p => {
      const pr = prog.papers[pid]; if (!pr) return;
      $$('.review-item', $('#view')).forEach(el => el.onclick = () => {
        const q = p.questions.find(x => String(x.number) === el.dataset.q); const given = pr.answers[q.number];
        const ev = (pr.essayEval || {})[q.number];
        const selfQ = isSelfQ(q);
        const state = { chosen: q.type === 'fill' ? '' : (given || ''), given: given || '', revealed: true, correct: selfQ ? ev === 'ok' : (q.type === 'fill' ? checkFill(given, q) : given === q.answer), mode: selfQ ? 'result-eval' : 'review', selfDone: !!ev, collapsible: false };
        const wrongRec = prog.q[q.qid] && prog.q[q.qid].wrongCount > 0;
        openModal(`<div style="margin:-6px 0 0">${questionCardHTML(p, q, state).replace('class="qcard"', 'class=""')}</div>${noteBoxHTML(q.qid)}<div class="modal-actions">${wrongRec ? `<button class="btn" id="rm-similar">🔁 举一反三</button>` : ''}<button class="btn primary" id="rm-close">关闭</button></div>`);
        bindNoteBox($('#modal-root'));
        $('#rm-close').onclick = closeModal;
        const simBtn = $('#rm-similar'); if (simBtn) simBtn.onclick = () => startSimilar(p, q, '#/result/' + pid);
        if (selfQ) {
          const apply = ok => {
            pr.essayEval = pr.essayEval || {}; pr.essayEval[q.number] = ok ? 'ok' : 'bad';
            recordAnswer(q, p, ok, { exam: true });
            saveProg(); closeModal(); toast(ok ? '已记为做对' : '已记为做错，已加入错题本'); render();
          };
          const body = $('#modal-root .modal');
          bindQuestionCard(body, p, q, state, { onSelfOk: () => apply(true), onSelfBad: () => apply(false) });
        }
      });
    });
  }

  /* ---------------- 专项/复习 刷题引擎 ---------------- */
  let drill = null; // {title, sub, list:[{p,q}], idx, state:{chosen, given, revealed, correct, selfDone}, stats:{right,wrong,done}, mode, backHref}
  function startDrill(cfg) {
    drill = Object.assign({ idx: 0, stats: { right: 0, wrong: 0 }, state: { chosen: '', given: '', revealed: false, correct: false, selfDone: false } }, cfg);
    if (location.hash === '#/drill') { render(); } else location.hash = '#/drill';
  }
  async function drillView() {
    if (!drill) return `<div class="empty">没有进行中的练习，<a href="#/topics">去考点专项</a></div>`;
    const item = drill.list[drill.idx]; const p = item.p, q = item.q;
    const st = Object.assign(drill.state, { mode: 'drill', collapsible: true });
    const total = drill.list.length;
    const html = `
      <div class="exam-top"><button class="btn sm exam-exit" id="dr-back"><span>退出</span></button>
        <div class="grow"><div class="tiny">${esc(drill.title)}</div><div class="row" style="gap:8px"><b style="font-size:14px">${drill.idx + 1} / ${total}</b><span class="tiny">✓ ${drill.stats.right} · ✗ ${drill.stats.wrong}</span></div></div>
        <span class="pill">${esc(p.shortTitle || p.title)}</span></div>
      <div id="dr-body"></div>
      <div class="exam-nav"><button class="btn ghost" id="dr-prev" ${drill.idx === 0 ? 'disabled' : ''}>上一题</button>
        <button class="btn primary" id="dr-next">${st.revealed ? (drill.idx === total - 1 ? '完成练习' : '下一题') : '跳过'}</button></div>
      <div class="bar mt12"><i class="green" style="width:${Math.round((drill.idx + (st.revealed ? 1 : 0)) / total * 100)}%"></i></div>`;
    const view = $('#view'); view.innerHTML = html;
    const body = $('#dr-body');
    function paint() {
      body.innerHTML = questionCardHTML(p, q, Object.assign({}, drill.state, { mode: 'drill', collapsible: true }));
      $('#dr-next').textContent = drill.state.revealed ? (drill.idx === total - 1 ? '完成练习' : '下一题') : '跳过';
      bindQuestionCard(body, p, q, drill.state, {
        onPick: k => { drill.state.chosen = k; drill.state.revealed = true; drill.state.correct = (k === q.answer); afterAnswer(drill.state.correct); },
        onSubmitFill: v => { drill.state.given = v; drill.state.revealed = true; if (isSelfQ(q)) { paint(); } else { drill.state.correct = checkFill(v, q); afterAnswer(drill.state.correct); } },
        onInput: v => { drill.state.given = v; },
        onReveal: () => { drill.state.revealed = true; paint(); },
        onSelfOk: () => { drill.state.correct = true; drill.state.selfDone = true; afterAnswer(true); },
        onSelfBad: () => { drill.state.correct = false; drill.state.selfDone = true; afterAnswer(false); }
      });
      if (drill.state.revealed) {
        const nb = document.createElement('div'); nb.innerHTML = noteBoxHTML(q.qid);
        if (nb.innerHTML) { body.appendChild(nb); bindNoteBox(nb); }
      }
      typeset(body);
    }
    function afterAnswer(ok) {
      if (!drill.state.recorded) {
        drill.state.recorded = true;
        if (ok) drill.stats.right++; else drill.stats.wrong++;
        recordAnswer(q, p, ok, { review: drill.mode === 'review' });
      }
      paint();
      body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    paint();
    $('#dr-prev').onclick = () => { if (drill.idx > 0) { drill.idx--; drill.state = { chosen: '', given: '', revealed: false, correct: false, selfDone: false }; drillView(); window.scrollTo(0, 0); } };
    $('#dr-next').onclick = () => {
      if (!drill.state.revealed) { drill.state.revealed = true; drill.state.recorded = true; paint(); return; }
      if (drill.idx === total - 1) { finishDrill(); return; }
      drill.idx++; drill.state = { chosen: '', given: '', revealed: false, correct: false, selfDone: false, recorded: false };
      drillView(); window.scrollTo(0, 0);
    };
    $('#dr-back').onclick = () => { location.hash = drill.backHref || '#/topics'; };
  }
  /* ---------------- 举一反三：同考点同类题 ---------------- */
  async function collectSimilar(p, q, n) {
    if (!q.topic) return [];
    const metas = manifest.papers.filter(m => m.subject === p.subject && m.file && !m.image && m.id !== p.id);
    const out = [];
    for (const m of metas) {
      try {
        const pp = await getPaper(m.id);
        pp.questions.forEach(x => {
          if (x.topic === q.topic && x.type !== 'essay' && x.options && x.options.length) out.push({ p: pp, q: x });
        });
      } catch (e) { }
    }
    const yr = (p.meta && p.meta.year) || 2026;
    const realRank = x => (x.p.meta && x.p.meta.kind === 'real' ? 0 : 1);
    // 优先推送真题：真题不足再补模拟题，同类内按年份就近
    out.sort((a, b) => (realRank(a) - realRank(b)) || Math.abs(((a.p.meta && a.p.meta.year) || 2020) - yr) - Math.abs(((b.p.meta && b.p.meta.year) || 2020) - yr));
    const picks = []; const byYear = {};
    for (const it of out) { const y = (it.p.meta && it.p.meta.year) || 0; byYear[y] = (byYear[y] || 0) + 1; if (byYear[y] <= 1) picks.push(it); if (picks.length >= n) break; }
    if (picks.length < n) for (const it of out) { if (picks.length >= n) break; if (!picks.includes(it)) picks.push(it); }
    return picks;
  }
  async function startSimilar(p, q, backHref) {
    if (!q.topic) { toast('这道题没有标注考点，暂时无法举一反三'); return; }
    toast('正在挑选同考点题目…');
    const list = await collectSimilar(p, q, 5);
    if (!list.length) { toast('题库里暂时没有同考点的其他题目'); return; }
    closeModal();
    startDrill({ title: `举一反三 · ${topicName(p.subject, q.topic)}`, sub: p.subject, list, mode: 'similar', backHref: backHref || '#/review' });
  }

  function finishDrill() {
    const d = drill; drill = null;
    const t = d.stats.right + d.stats.wrong;
    prog.sessions.push({ ts: Date.now(), type: d.mode, sub: d.sub, title: d.title, right: d.stats.right, total: t, ts2: 1 });
    if (prog.sessions.length > 100) prog.sessions = prog.sessions.slice(-100);
    saveProg();
    openModal(`<h3>练习完成</h3><p class="muted small" style="margin-top:6px">${esc(d.title)}</p>
      <div class="grid3 mt16"><div class="stat"><div class="num" style="color:var(--green)">${d.stats.right}</div><div class="lab">答对</div></div><div class="stat"><div class="num" style="color:var(--red)">${d.stats.wrong}</div><div class="lab">答错</div></div><div class="stat"><div class="num">${t ? Math.round(d.stats.right / t * 100) : 0}%</div><div class="lab">正确率</div></div></div>
      <div class="modal-actions"><button class="btn" id="fd-back">返回</button><button class="btn primary" id="fd-again">再来一组</button></div>`);
    $('#fd-back').onclick = () => { closeModal(); location.hash = d.backHref || '#/topics'; };
    $('#fd-again').onclick = () => { closeModal(); startDrill(Object.assign({}, d, { idx: 0, stats: { right: 0, wrong: 0 }, state: {} })); };
  }

  /* ---------------- 考点专项 ---------------- */
  let topicSub = 'math';
  function topicStats(sub, tid) {
    let att = 0, right = 0;
    Object.keys(prog.q).forEach(k => { const r = prog.q[k]; if (r.sub === sub && r.topic === tid) { att += r.attempts || 0; right += r.right || 0; } });
    return { att, right, acc: att ? Math.round(right / att * 100) : null };
  }
  function topicsView(sub) {
    if (sub && subMap[sub] && subjectCount(sub)) topicSub = sub;
    if (!subjectCount(topicSub)) { const f = manifest.subjects.find(s => subjectCount(s.id) > 0); if (f) topicSub = f.id; }
    const list = (manifest.topics || {})[topicSub] || [];
    return `
    <div class="page-head"><div><div class="page-title">考点专项</div><div class="page-sub">按考点把历年真题与模拟卷里的同类题串起来刷，哪里薄弱补哪里</div></div></div>
    <div class="seg">${manifest.subjects.map(x => `<button class="${x.id === topicSub ? 'on' : ''}" ${subjectCount(x.id) ? '' : 'disabled'} onclick="location.hash='#/topics/${x.id}'">${x.name}</button>`).join('')}</div>
    ${list.length ? `<div class="grid2 mt16" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${list.map(t => {
      const ts = topicStats(topicSub, t.id);
      return `<div class="card clickable" onclick="location.hash='#/topic/${topicSub}/${t.id}'">
        <div class="row between"><b style="font-size:16.5px;letter-spacing:-.2px">${esc(t.name)}</b><span class="pill">${t.count} 题</span></div>
        <div class="bar mt12"><i class="${ts.acc == null ? '' : ts.acc >= 80 ? 'green' : ts.acc >= 60 ? 'orange' : 'red'}" style="width:${ts.acc == null ? 0 : ts.acc}%"></i></div>
        <div class="tiny" style="margin-top:6px">${ts.acc == null ? '尚未练习' : `正确率 ${ts.acc}% · 已练 ${ts.att} 次`}</div>
      </div>`;
    }).join('')}</div>` : `<div class="empty"><div class="big">🧭</div>该学科题库整理中</div>`}`;
  }

  async function topicDetailView(sub, tid) {
    // 找出该考点下所有题（加载该学科全部试卷）
    const metas = manifest.papers.filter(p => p.subject === sub && p.file && !p.image);
    const items = [];
    for (const m of metas) {
      const p = await getPaper(m.id);
      p.questions.forEach(q => { if (q.topic === tid) items.push({ p, q }); });
    }
    items.sort((a, b) => ((a.p.meta.kind === 'real' ? 0 : 1) - (b.p.meta.kind === 'real' ? 0 : 1)) || (b.p.meta.year - a.p.meta.year) || (a.q.number - b.q.number));
    const tn = topicName(sub, tid); const s = subMap[sub]; const ts = topicStats(sub, tid);
    // 章节知识入口
    let kn = null;
    try { const K = await getKnowledge(); kn = (K.subjects[sub] || {}).chapters.find(c => c.id === tid); } catch (e) { }
    window.__topicItems = items;
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="location.hash='#/topics/${sub}'">${icon('back')} 考点列表</button></div>
    <div class="card">
      <div class="row wrap"><span class="pill" style="background:${s.color}1c;color:${s.color}">${s.name}</span><span class="pill">${items.length} 题</span>${ts.acc != null ? `<span class="pill green">正确率 ${ts.acc}%</span>` : ''}</div>
      <div style="font-size:24px;font-weight:800;letter-spacing:-.4px;margin-top:10px">${esc(tn)}</div>
      ${kn ? `<div class="muted mt8" style="font-size:14.5px">${esc(kn.desc || '')}</div>` : ''}
      <div class="row wrap mt16"><button class="btn primary lg" id="tp-start">开始专项练习（${items.length} 题）</button>${kn ? `<a class="btn ghost" href="#/guide/${sub}/${tid}">看考点精讲</a>` : ''}</div>
    </div>
    <div class="section-title">题目来源</div>
    ${items.slice(0, 60).map(it => `<div class="review-item" onclick="window.__tpPreview && window.__tpPreview('${it.p.id}',${it.q.number})"><span class="dot ok" style="background:${s.color}">${it.q.number}</span><div class="grow"><div style="font-weight:600;font-size:14px">${esc(it.p.shortTitle || it.p.title)} · 第 ${it.q.number} 题 <span class="tiny">(${typeName(it.q)})</span></div><div class="tiny">${esc((it.q.stem || (it.q.ocrText ? '' : '图片题 · 点击开始练习后作答，做完一题显示一题解析')).slice(0, 50))}</div></div></div>`).join('')}
    ${items.length > 60 ? `<div class="tiny mt8">仅展示前 60 题，练习包含全部 ${items.length} 题。</div>` : ''}`;
  }
  function bindTopicDetail(sub, tid) {
    const btn = $('#tp-start'); if (btn) btn.onclick = () => {
      const items = window.__topicItems || [];
      startDrill({ title: `${subMap[sub].name} · ${topicName(sub, tid)}`, sub, list: items, mode: 'topic', backHref: `#/topic/${sub}/${tid}` });
    };
    window.__tpPreview = async (pid, num) => {
      const p = await getPaper(pid); const q = p.questions.find(x => x.number === num);
      openModal(`<div>${questionCardHTML(p, q, { chosen: '', given: '', revealed: true, correct: false, mode: 'review', collapsible: false }).replace('class="qcard"', 'class=""')}</div><div class="modal-actions"><button class="btn primary" id="pv-close">关闭</button></div>`);
      $('#pv-close').onclick = closeModal;
    };
  }

  /* ---------------- 复习 / 错题本 ---------------- */
  let reviewTab = 'due';
  function reviewView() {
    const due = dueList(), all = wrongList(), mastered = masteredCount();
    const dueSorted = due.sort((a, b) => (prog.q[a].due || '').localeCompare(prog.q[b].due || ''));
    const recRow = (qid, i) => {
      const r = prog.q[qid]; const s = subMap[r.sub] || {};
      return `<div class="review-item" data-qid="${qid}"><span class="dot bad">${i + 1}</span><div class="grow"><div style="font-weight:600;font-size:14.5px">${esc(r.pt || '')} · 第 ${r.num} 题</div><div class="tiny">${esc(r.sn || '')}…</div>${noteSnipHTML(qid)}</div>
        <div style="text-align:right"><div class="tiny">${isDue(r) ? '<span style="color:var(--red);font-weight:700">今日到期</span>' : '复习 ' + fmtDate(r.due)}</div><div class="tiny">错 ${r.wrongCount} 次 · 第${r.box || 1}轮</div></div></div>`;
    };
    return `
    <div class="page-head"><div><div class="page-title">复习</div><div class="page-sub">答错自动进错题本，按遗忘曲线（1→2→4→7→15→30 天）安排复习，连续答对 6 轮即掌握</div></div></div>
    <div class="card" style="background:linear-gradient(135deg,var(--red-soft),var(--card));">
      <div class="row between wrap">
        <div><div class="tiny">今日待复习</div><div style="font-size:34px;font-weight:800;letter-spacing:-1px;line-height:1.15">${due.length}<small style="font-size:15px;color:var(--text-3);font-weight:600"> 题</small></div></div>
        <div class="row wrap"><span class="pill red">错题本 ${all.length}</span><span class="pill green">已掌握 ${mastered}</span></div>
      </div>
      <div class="row wrap mt16"><button class="btn primary lg" id="rv-start" ${due.length ? '' : 'disabled'}>开始今日复习</button>${all.length > due.length ? `<button class="btn" id="rv-all">重练全部错题（${all.length}）</button>` : ''}</div>
    </div>
    <div class="mt16 seg"><button class="${reviewTab === 'due' ? 'on' : ''}" data-tab="due">今日待复习 ${due.length}</button><button class="${reviewTab === 'all' ? 'on' : ''}" data-tab="all">全部错题 ${all.length}</button></div>
    <div class="mt12">${(reviewTab === 'due' ? dueSorted : all).map(recRow).join('') || `<div class="empty"><div class="big">${reviewTab === 'due' ? '🎉' : '📭'}</div>${reviewTab === 'due' ? '今天没有到期要复习的错题' : '错题本还是空的，做错的题会自动收进来'}</div>`}</div>`;
  }
  function bindReviewView() {
    $$('.seg button', $('#view')).forEach(b => b.onclick = () => { reviewTab = b.dataset.tab; render(); });
    $$('.review-item', $('#view')).forEach(el => el.onclick = async () => {
      const qid = el.dataset.qid; const r = prog.q[qid];
      const p = await getPaper(r.pid); const q = p.questions.find(x => x.number === r.num); if (!q) return;
      openModal(`<div>${questionCardHTML(p, q, { chosen: '', given: '', revealed: true, correct: false, mode: 'review', collapsible: false }).replace('class="qcard"', 'class=""')}</div>${noteBoxHTML(qid)}<div class="modal-actions"><button class="btn" id="rv-similar">🔁 举一反三</button><button class="btn primary" id="rv-close">关闭</button></div>`);
      bindNoteBox($('#modal-root'));
      $('#rv-close').onclick = closeModal;
      $('#rv-similar').onclick = () => startSimilar(p, q, '#/review');
    });
    const startList = async ids => {
      const list = [];
      for (const qid of ids) { const r = prog.q[qid]; const p = await getPaper(r.pid); const q = p.questions.find(x => x.number === r.num); if (q) list.push({ p, q }); }
      if (!list.length) { toast('没有可复习的题目'); return; }
      startDrill({ title: '错题复习', sub: list[0].p.subject, list, mode: 'review', backHref: '#/review' });
    };
    $('#rv-start') && ($('#rv-start').onclick = () => startList(dueList().sort((a, b) => (prog.q[a].due || '').localeCompare(prog.q[b].due || ''))));
    $('#rv-all') && ($('#rv-all').onclick = () => startList(wrongList()));
  }

  /* ---------------- 公式速查 / 考点精讲 ---------------- */
  let fSub = null, gSub = null;
  async function formulasView(sub) {
    const K = await getKnowledge();
    const avail = manifest.subjects.filter(s => K.subjects[s.id]);
    if (!fSub || !K.subjects[fSub]) fSub = avail[0].id;
    if (sub && K.subjects[sub]) fSub = sub;
    const chs = K.subjects[fSub].chapters.filter(c => c.formulas && c.formulas.length);
    const s = subMap[fSub];
    return `
    <div class="page-head"><div><div class="page-title">公式速查</div><div class="page-sub">考前速记卡片 · 点标题展开收起</div></div></div>
    <div class="seg">${avail.map(x => `<button class="${x.id === fSub ? 'on' : ''}" onclick="location.hash='#/formulas/${x.id}'">${x.name}</button>`).join('')}</div>
    <div class="mt16">${chs.map((c, i) => `<div class="acc ${i === 0 ? 'open' : ''}"><div class="acc-head"><div class="grow"><b style="font-size:16.5px">${esc(c.name)}</b><div class="tiny">${c.formulas.length} 条公式</div></div><span class="chev">${icon('chev')}</span></div>
      <div class="acc-body">${c.formulas.map(f => `<div class="formula-item"><div class="fname">${esc(f.n)}</div><div class="fbody">${esc(f.f)}</div>${f.note ? `<div class="fnote">${esc(f.note)}</div>` : ''}</div>`).join('')}</div></div>`).join('') || '<div class="empty">整理中</div>'}</div>`;
  }
  async function guidesView(sub) {
    const K = await getKnowledge();
    const avail = manifest.subjects.filter(s => K.subjects[s.id]);
    if (!gSub || !K.subjects[gSub]) gSub = avail[0].id;
    if (sub && K.subjects[sub]) gSub = sub;
    const chs = K.subjects[gSub].chapters;
    const s = subMap[gSub];
    return `
    <div class="page-head"><div><div class="page-title">考点精讲</div><div class="page-sub">按章节梳理核心考点、易错点，并可直达该章专项练习</div></div></div>
    <div class="seg">${avail.map(x => `<button class="${x.id === gSub ? 'on' : ''}" onclick="location.hash='#/guides/${x.id}'">${x.name}</button>`).join('')}</div>
    <div class="grid2 mt16" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">
      ${chs.map(c => `<div class="card clickable" onclick="location.hash='#/guide/${gSub}/${c.id}'"><div class="row between"><b style="font-size:16.5px">${esc(c.name)}</b><span class="pill" style="background:${s.color}1c;color:${s.color}">精讲</span></div>
        <div class="muted small mt8">${esc(c.desc || '')}</div><div class="tiny mt12">进入学习 →</div></div>`).join('')}
    </div>`;
  }
  async function guideDetailView(sub, cid) {
    const K = await getKnowledge(); const ch = K.subjects[sub] && K.subjects[sub].chapters.find(c => c.id === cid);
    if (!ch) return `<div class="empty">未找到该章节</div>`;
    const s = subMap[sub];
    const hasTopic = ((manifest.topics || {})[sub] || []).some(t => t.id === cid);
    return `
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" onclick="location.hash='#/guides/${sub}'">${icon('back')} 考点精讲</button></div>
    <div class="card">
      <div class="row wrap"><span class="pill" style="background:${s.color}1c;color:${s.color}">${s.name}</span><span class="pill">${esc(ch.desc || '')}</span></div>
      <div style="font-size:26px;font-weight:800;letter-spacing:-.5px;margin-top:10px">${esc(ch.name)}</div>
      <div class="guide-body mt12">
        <p>${esc(ch.summary || '')}</p>
        ${(ch.points || []).length ? `<h3>核心考点</h3><ul>${ch.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        ${(ch.steps || []).length ? `<h3>解题步骤 / 方法</h3><ul>${ch.steps.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        ${ch.tips ? `<div class="tip"><b>易错提醒：</b>${esc(ch.tips)}</div>` : ''}
        ${(ch.formulas || []).length ? `<h3>本章公式</h3>${ch.formulas.map(f => `<div class="formula-item"><div class="fname">${esc(f.n)}</div><div class="fbody">${esc(f.f)}</div>${f.note ? `<div class="fnote">${esc(f.note)}</div>` : ''}</div>`).join('')}` : ''}
      </div>
      <div class="row wrap mt16">${hasTopic ? `<a class="btn primary" href="#/topic/${sub}/${cid}">去刷本章专项题</a>` : ''}<a class="btn ghost" href="#/formulas/${sub}">公式速查</a></div>
    </div>`;
  }

  /* ---------------- 学情 ---------------- */
  function chartSVG(sessions) {
    const ex = sessions.filter(s => s.type === 'exam' && s.totalScore).slice(-12);
    if (ex.length < 2) return '';
    const W = 600, H = 130, P = 14; const pts = ex.map((s, i) => { const pct = s.score / s.totalScore; return [P + i * (W - 2 * P) / (ex.length - 1), H - P - pct * (H - 2 * P)]; });
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      <path d="${path} L ${pts[pts.length - 1][0]} ${H - P} L ${pts[0][0]} ${H - P} Z" fill="url(#cg)"/>
      <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2"><title>${ex[i].title}: ${ex[i].score}/${ex[i].totalScore}</title></circle>`).join('')}</svg>`;
  }
  function meView() {
    const st = totalStats();
    const subRows = manifest.subjects.filter(s => subjectCount(s.id) > 0).map(s => {
      let att = 0, right = 0, cnt = 0;
      Object.keys(prog.q).forEach(k => { const r = prog.q[k]; if (r.sub === s.id) { cnt++; att += r.attempts || 0; right += r.right || 0; } });
      const acc = att ? Math.round(right / att * 100) : 0;
      const totalQ = manifest.papers.filter(p => p.subject === s.id).reduce((a, p) => a + p.qCount, 0);
      return { s, cnt, totalQ, att, acc };
    });
    // 薄弱考点
    const byTopic = {};
    Object.keys(prog.q).forEach(k => { const r = prog.q[k]; const key = r.sub + '|' + r.topic; if (!r.topic) return; byTopic[key] = byTopic[key] || { sub: r.sub, tid: r.topic, att: 0, right: 0 }; byTopic[key].att += r.attempts || 0; byTopic[key].right += r.right || 0; });
    const weak = Object.values(byTopic).filter(x => x.att >= 2).map(x => Object.assign(x, { acc: Math.round(x.right / x.att * 100) })).sort((a, b) => a.acc - b.acc).slice(0, 5);
    const sess = (prog.sessions || []).slice().reverse().slice(0, 8);
    const totalSec = (prog.sessions || []).reduce((a, s) => a + (s.sec || 0), 0);
    const days = Object.keys(prog.days).length;
    return `
    <div class="page-head"><div><div class="page-title">学情</div><div class="page-sub">数据只保存在这台设备的浏览器里，可随时导出备份</div></div></div>
    <div class="grid4">
      <div class="stat"><div class="num">${st.done}</div><div class="lab">累计练题（去重）</div></div>
      <div class="stat"><div class="num">${st.acc}%</div><div class="lab">总体正确率</div></div>
      <div class="stat"><div class="num">${days}</div><div class="lab">学习天数</div></div>
      <div class="stat"><div class="num">${Math.round(totalSec / 60)}<small style="font-size:13px"> 分</small></div><div class="lab">模考/练习用时</div></div>
    </div>
    <div class="section-title">各科掌握情况</div>
    <div class="card">${subRows.map(r => `<div class="list-row"><span class="pill" style="background:${r.s.color}1c;color:${r.s.color};min-width:48px;justify-content:center">${r.s.name}</span>
      <div class="grow"><div class="row between"><span class="small muted">已练 ${r.cnt} / ${r.totalQ} 题</span><span class="small"><b>${r.acc}%</b></span></div><div class="bar mt4"><i style="width:${r.acc}%;background:${r.s.color}"></i></div></div></div>`).join('')}</div>
    ${weak.length ? `<div class="section-title">薄弱考点 TOP${weak.length}</div><div class="card">${weak.map(w => `<div class="list-row"><div class="grow"><div style="font-weight:600;font-size:14.5px">${esc(topicName(w.sub, w.tid))} <span class="tiny">· ${subMap[w.sub]?.name}</span></div><div class="bar mt4"><i class="red" style="width:${w.acc}%"></i></div></div><span class="pill red">${w.acc}%</span></div>`).join('')}</div>` : ''}
    ${(prog.sessions || []).filter(s => s.type === 'exam').length >= 2 ? `<div class="section-title">模考成绩走势（最近 12 次）</div><div class="card">${chartSVG(prog.sessions)}<div class="tiny">按客观题得分率绘制</div></div>` : ''}
    <div class="section-title">最近学习记录</div>
    <div class="card">${sess.length ? sess.map(s => `<div class="list-row"><div class="grow"><div style="font-weight:600;font-size:14px">${esc(s.title)}</div><div class="tiny">${new Date(s.ts).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${s.type === 'exam' ? '整卷模考' : s.type === 'review' ? '错题复习' : s.type === 'similar' ? '举一反三' : '考点专项'}</div></div><span class="pill ${s.type === 'exam' ? 'blue' : s.type === 'review' ? 'red' : 'green'}">${s.totalScore ? `${s.score}/${s.totalScore} 分` : `${s.right}/${s.total} 题`}</span></div>`).join('') : '<div class="empty">还没有学习记录，去做一套卷子吧</div>'}</div>
    <div class="section-title">设置</div>
    <div class="card">
      <div class="kv"><span>外观主题</span><div class="seg"><button class="${settings.theme === 'system' ? 'on' : ''}" data-theme="system">跟随系统</button><button class="${settings.theme === 'light' ? 'on' : ''}" data-theme="light">浅色</button><button class="${settings.theme === 'dark' ? 'on' : ''}" data-theme="dark">深色</button></div></div>
      <div class="kv"><span>阅读字号</span><div class="seg"><button class="${settings.fs === 'standard' ? 'on' : ''}" data-fs="standard">标准</button><button class="${settings.fs === 'large' ? 'on' : ''}" data-fs="large">大号</button></div></div>
      <div class="kv"><span>学习数据</span><div class="row"><button class="btn sm" id="set-export">导出备份</button><button class="btn sm" id="set-import">导入备份</button><input type="file" id="set-file" accept="application/json" class="hidden"></div></div>
      <div class="kv"><span class="muted">清空全部学习数据</span><button class="btn sm danger" id="set-clear">清空</button></div>
    </div>
    <div class="tiny mt16" style="text-align:center">广东春季高考 · 学考刷题站 · 纯本地运行 · 数据存于浏览器</div>
    <div class="tiny mt8" style="text-align:center">作者 @顶呱呱顶呱顶</div>`;
  }
  function bindMeView() {
    $$('.seg button[data-theme]', $('#view')).forEach(b => b.onclick = () => { settings.theme = b.dataset.theme; saveSettings(); applyTheme(); render(); });
    $$('.seg button[data-fs]', $('#view')).forEach(b => b.onclick = () => { settings.fs = b.dataset.fs; saveSettings(); applyTheme(); render(); });
    $('#set-export').onclick = () => {
      const blob = new Blob([JSON.stringify({ app: 'gd-xuekao', version: 1, exportedAt: new Date().toISOString(), settings, progress: prog }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `学考学习数据备份-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('已导出备份文件');
    };
    $('#set-import').onclick = () => $('#set-file').click();
    $('#set-file').onchange = e => {
      const f = e.target.files[0]; if (!f) return; const reader = new FileReader();
      reader.onload = () => { try { const d = JSON.parse(reader.result); if (!d.progress || typeof d.progress !== 'object') throw 0; Object.assign(prog, { q: d.progress.q || {}, papers: d.progress.papers || {}, sessions: d.progress.sessions || [], last: d.progress.last || null, days: d.progress.days || {} }); saveProg(); if (d.settings) Object.assign(settings, d.settings); saveSettings(); applyTheme(); toast('已导入学习数据'); render(); } catch (err) { toast('文件格式不对，导入失败'); } };
      reader.readAsText(f); e.target.value = '';
    };
    $('#set-clear').onclick = () => confirmModal('清空全部学习数据？', '包括做题记录、错题本、模考成绩与设置，此操作不可恢复。建议先导出备份。', '清空', () => { Object.keys(prog).forEach(k => { if (k === 'q' || k === 'papers') prog[k] = {}; else if (k === 'sessions') prog[k] = []; else if (k === 'days') prog[k] = {}; else if (k === 'last') prog[k] = null; }); saveProg(); Object.keys(localStorage).filter(k => k.startsWith('xk.exam.')).forEach(k => localStorage.removeItem(k)); toast('已清空'); render(); }, true);
  }

  /* ---------------- 路由 ---------------- */
  let currentNav = 'home'; let renderToken = 0;
  function parseHash() { const h = (location.hash || '#/home').replace(/^#\/?/, ''); const p = h.split('/').filter(Boolean); return p; }
  async function render() {
    const token = ++renderToken;
    closeModal();
    if (exam) pauseExam(); // 离开模考页面即暂停计时（含点侧栏切走）
    const parts = parseHash(); const view = $('#view');
    const go = (nav, html) => { if (token !== renderToken) return false; currentNav = nav; renderShell(nav); view.innerHTML = html; view.scrollTop = 0; typeset(view); return true; };
    try {
      if (!manifest) { await loadManifest(); }
      const r = parts[0] || 'home';
      if (r === 'home' || r === '') { go('home', homeView()); }
      else if (r === 'papers') { go('papers', papersView(parts[1])); }
      else if (r === 'paper' && parts[1]) { const html = await paperDetailView(parts[1]); if (go('papers', html)) bindImagePaper(); }
      else if (r === 'exam' && parts[1]) { currentNav = 'papers'; renderShell('papers'); await examView(parts[1]); return; }
      else if (r === 'result' && parts[1]) { const html = await resultView(parts[1]); if (go('papers', html)) bindResultView(parts[1]); }
      else if (r === 'topics') { go('topics', topicsView(parts[1])); }
      else if (r === 'topic' && parts[1] && parts[2]) { const html = await topicDetailView(parts[1], parts[2]); if (go('topics', html)) bindTopicDetail(parts[1], parts[2]); }
      else if (r === 'drill') { if (!drill) { location.hash = '#/topics'; return; } renderShell(drill.mode === 'review' ? 'review' : 'topics'); await drillView(); }
      else if (r === 'review') { if (go('review', reviewView())) bindReviewView(); }
      else if (r === 'formulas') { const html = await formulasView(parts[1]); if (go('formulas', html)) { $$('.acc-head', view).forEach(h => h.onclick = () => h.parentElement.classList.toggle('open')); } }
      else if (r === 'guides') { const html = await guidesView(parts[1]); go('guides', html); }
      else if (r === 'guide' && parts[1] && parts[2]) { const html = await guideDetailView(parts[1], parts[2]); go('guides', html); }
      else if (r === 'me') { if (go('me', meView())) bindMeView(); }
      else { location.hash = '#/home'; }
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="empty"><div class="big">😵</div>页面加载失败：${esc(e.message || e)}<br><br><a class="btn" href="#/home">回到首页</a></div>`;
    }
  }
  window.addEventListener('hashchange', render);
  window.addEventListener('DOMContentLoaded', render);
  if (document.readyState !== 'loading') render();
})();