/* Biology Masterclass: classes, students, photos and results.
   Everything is stored only in this browser (localStorage). Nothing is uploaded. */
(function () {
  var KC = 'bm.classes', KS = 'bm.results', KL = 'bm.last', KCUR = 'bm.cur';
  var DEFAULT = ['Elif', 'Semanur', 'Mahira', 'Ilham', 'Jada', 'Nyasha', 'Zikurullah'];
  var BASE = [['as', 'AS Level'], ['a2', 'A Level'], ['ig1', 'IGCSE 1'], ['ig2', 'IGCSE 2']];
  var LS = window.localStorage; var NATIVE = (typeof Storage !== "undefined") && (LS instanceof Storage);
  var raw = function (k) { try { return (NATIVE ? Storage.prototype.getItem.call(LS, k) : LS.getItem(k)); } catch (e) { return null; } };
  var put = function (k, v) { try { (NATIVE ? Storage.prototype.setItem.call(LS, k, v) : LS.setItem(k, v)); return true; } catch (e) { return false; } };
  var read = function (k, d) { var v = raw(k); if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } };
  var uid = function (p) { return (p || 's') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var stu = function (n) { return { id: uid(), name: n, photo: '' }; };

  function init() {
    var c = read(KC, null); if (c) return c;
    // first run, or upgrade from the single class list
    var old = read('bm.roster', null), seed = null;
    if (!old) { try { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (/^tp[0-9a-z]*\.g\.names$/.test(k)) { var n = JSON.parse(raw(k)); if (Array.isArray(n) && n.length) { seed = n; break; } } } } catch (e) {} }
    c = BASE.map(function (b) { return { id: b[0], name: b[1], roster: [] }; });
    c[0].roster = old || (seed || DEFAULT).map(stu);
    put(KC, JSON.stringify(c));
    var res = read(KS, []); res.forEach(function (r) { if (!r.c) r.c = 'as'; }); put(KS, JSON.stringify(res));
    return c;
  }
  var all = function () { return init(); }, saveAll = function (c) { return put(KC, JSON.stringify(c)); };
  var find = function (c, id) { for (var i = 0; i < c.length; i++) if (c[i].id === id) return c[i]; return null; };

  var BM = window.BM = {
    DEFAULT: DEFAULT,
    /* ---- classes ---- */
    classes: function () { return all().map(function (c) { return { id: c.id, name: c.name, size: c.roster.length }; }); },
    cur: function () { var c = all(), id = window.BM_CLS || raw(KCUR) || 'as'; return find(c, id) ? id : c[0] ? c[0].id : 'as'; },
    setCur: function (id) { window.BM_CLS = id; put(KCUR, id); },
    className: function (id) { var c = find(all(), id || BM.cur()); return c ? c.name : ''; },
    addClass: function (name) { name = String(name || '').trim(); if (!name) return null; var c = all(), x = { id: uid('c'), name: name, roster: [] }; c.push(x); saveAll(c); return x.id; },
    renameClass: function (id, name) { name = String(name || '').trim(); if (!name) return; var c = all(), x = find(c, id); if (x) { x.name = name; saveAll(c); } },
    removeClass: function (id) { var c = all().filter(function (x) { return x.id !== id; }); saveAll(c); put(KS, JSON.stringify(BM.results(true).filter(function (r) { return r.c !== id; }))); if (raw(KCUR) === id) put(KCUR, c[0] ? c[0].id : ''); },
    /* ---- students in the current class ---- */
    roster: function (cid) { var x = find(all(), cid || BM.cur()); return x ? x.roster : []; },
    saveRoster: function (r, cid) { var c = all(), x = find(c, cid || BM.cur()); if (!x) return false; x.roster = r; return saveAll(c); },
    names: function () { return BM.roster().map(function (s) { return s.name; }); },
    byName: function (n) { n = String(n || '').trim().toLowerCase(); var r = BM.roster(); for (var i = 0; i < r.length; i++) if (r[i].name.toLowerCase() === n) return r[i]; return null; },
    add: function (name, photo) { var r = BM.roster(); name = String(name || '').trim(); if (!name || BM.byName(name)) return null; var s = stu(name); s.photo = photo || ''; r.push(s); BM.saveRoster(r); return s; },
    update: function (id, patch) { var r = BM.roster(); r.forEach(function (s) { if (s.id === id) for (var k in patch) s[k] = patch[k]; }); return BM.saveRoster(r); },
    remove: function (id) { BM.saveRoster(BM.roster().filter(function (s) { return s.id !== id; })); },
    syncNames: function (list) {
      var r = BM.roster(), out = [];
      list.forEach(function (n) { n = String(n).trim(); if (!n) return; var s = r.filter(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })[0]; out.push(s || stu(n)); });
      BM.saveRoster(out);
    },
    /* ---- results ---- */
    results: function (everyClass) { var a = read(KS, []); if (everyClass) return a; var c = BM.cur(); return a.filter(function (r) { return (r.c || 'as') === c; }); },
    record: function (o) {
      var s = BM.byName(o.name); if (!s) return;
      var a = read(KS, []); var e = { t: Date.now(), c: BM.cur(), s: s.id, n: s.name, k: o.k, ch: o.ch || 0, sc: o.sc, mx: o.mx || 0 }; if (o.x) e.x = o.x; a.push(e);
      if (a.length > 8000) a = a.slice(a.length - 8000);
      put(KS, JSON.stringify(a));
    },
    clearResults: function () { var c = BM.cur(); put(KS, JSON.stringify(read(KS, []).filter(function (r) { return (r.c || 'as') !== c; }))); },
    last: function (v) { var k = KL + '.' + BM.cur(); if (v === undefined) return raw(k) || ''; put(k, v); },
    summary: function (cid) {
      var keep = window.BM_CLS; if (cid) window.BM_CLS = cid;
      var r = BM.roster(), res = BM.results(), m = {};
      window.BM_CLS = keep;
      r.forEach(function (s) { m[s.id] = { s: s, game: 0, quiz: [0, 0, 0], prac: [0, 0, 0], last: 0, ch: {} }; });
      res.forEach(function (x) {
        var e = m[x.s]; if (!e) return; e.last = Math.max(e.last, x.t);
        var c = e.ch[x.ch] || (e.ch[x.ch] = { game: 0, quiz: [], prac: [] });
        if (x.k === 'game') { e.game += x.sc; c.game += x.sc; }
        else if (x.k === 'rush' || x.k === 'mock') { }
        else if (x.mx) { var b = x.k === 'quiz' ? e.quiz : e.prac; b[0] += x.sc; b[1] += x.mx; b[2]++; (x.k === 'quiz' ? c.quiz : c.prac).push(Math.round(x.sc / x.mx * 100)); }
      });
      return r.map(function (s) { return m[s.id]; });
    },
    exportData: function () { return JSON.stringify({ app: 'biology-masterclass', v: 2, saved: new Date().toISOString(), classes: all(), results: read(KS, []) }); },
    importData: function (txt) {
      var d = JSON.parse(txt);
      if (d && Array.isArray(d.classes)) { put(KC, JSON.stringify(d.classes)); put(KS, JSON.stringify(d.results || [])); return; }
      if (d && Array.isArray(d.roster)) { var c = all(); c[0].roster = d.roster; saveAll(c); put(KS, JSON.stringify((d.results || []).map(function (r) { r.c = r.c || c[0].id; return r; }))); return; }
      throw new Error('Not a Biology Masterclass backup file');
    },
    avatar: function (name, size) {
      size = size || 32; var s = BM.byName(name); var st = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;flex:none;display:inline-grid;place-items:center;vertical-align:middle;object-fit:cover;';
      if (s && s.photo) return '<img class="bm-av" alt="" src="' + s.photo + '" style="' + st + '">';
      var h = 0, t = String(name || '?'); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360;
      var ini = t.split(/\s+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase();
      return '<span class="bm-av" aria-hidden="true" style="' + st + 'background:hsl(' + h + ' 65% 45%);color:#fff;font:700 ' + Math.round(size * 0.42) + 'px/1 sans-serif">' + ini + '</span>';
    },
    photoFromFile: function (file, cb) {
      var fr = new FileReader();
      fr.onload = function () { var img = new Image(); img.onload = function () { var S = 160, c = document.createElement('canvas'); c.width = c.height = S; var m = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S); cb(c.toDataURL('image/jpeg', 0.8)); }; img.onerror = function () { cb(''); }; img.src = fr.result; };
      fr.readAsDataURL(file);
    },
    /* class for a chapter page: the teacher's last choice for that chapter, else AS (1–11) or A Level (12–19) */
    classForChapter: function (ch, course) {
      var k = 'bm.cls.' + (course || 'al') + ch, v = raw(k), ids = BM.classes().map(function (c) { return c.id; });
      if (v && ids.indexOf(v) >= 0) return v;
      var d = course === 'ig' ? 'ig1' : ch >= 12 ? 'a2' : 'as'; return ids.indexOf(d) >= 0 ? d : ids[0];
    },
    setClassForChapter: function (ch, id, course) { put('bm.cls.' + (course || 'al') + ch, id); BM.setCur(id); },
    classSelect: function (sel) { return '<select class="bm-cls" style="font-size:15px;padding:5px 8px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a">' + BM.classes().map(function (c) { return '<option value="' + c.id + '"' + (c.id === (sel || BM.cur()) ? ' selected' : '') + '>' + c.name.replace(/</g, '&lt;') + ' (' + c.size + ')</option>'; }).join('') + '</select>'; },
    bindPicker: function (el, ch, course, onClass) {
      var cs = el.querySelector('.bm-cls'), who = el.querySelector('.bm-who');
      who.onchange = function () { BM.last(who.value); };
      cs.onchange = function () {
        BM.setClassForChapter(ch, cs.value, course); var last = BM.last();
        who.innerHTML = '<option value="">Not recorded</option>' + BM.roster().map(function (s) { return '<option' + (s.name === last ? ' selected' : '') + '>' + s.name.replace(/</g, '&lt;') + '</option>'; }).join('');
        if (onClass) onClass(cs.value);
      };
    },
    picker: function (label) {
      var r = BM.roster(), last = BM.last();
      return '<div class="bm-pick" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0"><b>Class</b>' + BM.classSelect() + '<b style="margin-left:6px">' + (label || 'Who is answering?') + '</b><select class="bm-who" style="font-size:16px;padding:6px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a"><option value="">Not recorded</option>' + r.map(function (s) { return '<option' + (s.name === last ? ' selected' : '') + '>' + s.name.replace(/</g, '&lt;') + '</option>'; }).join('') + '</select></div>';
    },
  };
  /* ---- student version: one person, scores kept for the signed-in student ---- */
  var KM = function () { return 'bm.my.' + (window.BM_USER || 'me'); };
  BM.myResults = function () { return read(KM(), []); };
  BM.myName = function () { return window.BM_NAME || window.BM_USER || 'Me'; };
  BM.exportMine = function () { var d = { app: 'biology-masterclass-progress', v: 2, user: window.BM_USER || '', name: BM.myName(), saved: new Date().toISOString(), photo: BM.myPhoto(), results: BM.myResults() }; d.sig = BM.sig(JSON.stringify(d.results) + d.user); return JSON.stringify(d); };
  BM.myPhoto = function (v) { var k = 'bm.photo.' + (window.BM_USER || 'me'); if (v === undefined) return raw(k) || ''; put(k, v); };
  var SIGK = 'bm-progress-2026';
  BM.sig = function (txt) { var h = 2166136261 >>> 0, t = SIGK + '|' + txt; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  BM.week = function (t) { var d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); var w1 = new Date(d.getFullYear(), 0, 4); var n = 1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7); return d.getFullYear() + '-W' + (n < 10 ? '0' : '') + n; };
  BM.weekLabel = function (wk) { var m = /^(\d+)-W(\d+)$/.exec(wk); if (!m) return wk; var y = +m[1], n = +m[2], j4 = new Date(y, 0, 4), mon = new Date(j4); mon.setDate(j4.getDate() - (j4.getDay() + 6) % 7 + (n - 1) * 7); var sun = new Date(mon); sun.setDate(mon.getDate() + 6); var f = function (d) { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }; return f(mon) + ' – ' + f(sun); };
  /* leaderboard rows for a class: Question Rush best (week and all time), mock average, activity */
  BM.board = function (cid, wk) {
    var keep = window.BM_CLS; if (cid) window.BM_CLS = cid; var r = BM.roster(), res = BM.results(); window.BM_CLS = keep; wk = wk || BM.week();
    var m = {}; r.forEach(function (s) { m[s.id] = { name: s.name, id: s.id, rushW: 0, rushAll: 0, mocks: [], mockW: [], acts: 0, actsW: 0 }; });
    res.forEach(function (x) { var e = m[x.s]; if (!e) return; var inW = BM.week(x.t) === wk; e.acts++; if (inW) e.actsW++;
      if (x.k === 'rush') { e.rushAll = Math.max(e.rushAll, x.sc); if (inW) e.rushW = Math.max(e.rushW, x.sc); }
      if (x.k === 'mock' && x.mx) { var p = Math.round(x.sc / x.mx * 100); e.mocks.push(p); if (inW) e.mockW.push(p); } });
    return Object.keys(m).map(function (k) { var e = m[k]; e.mockAvg = e.mocks.length ? Math.round(e.mocks.reduce(function (a, b) { return a + b; }, 0) / e.mocks.length) : null; e.mockAvgW = e.mockW.length ? Math.round(e.mockW.reduce(function (a, b) { return a + b; }, 0) / e.mockW.length) : null; return e; });
  };
  BM.saveBoard = function (txt) { var d = JSON.parse(txt); if (!d || d.app !== 'biology-masterclass-leaderboard') throw new Error('This is not a leaderboard file'); put('bm.board', txt); return d; };
  BM.loadBoard = function () { return read('bm.board', null); };
  if (window.BM_MODE === 'student') {
    var me = function () { return { id: 'u:' + (window.BM_USER || 'me'), name: BM.myName(), photo: BM.myPhoto() }; };
    BM.classes = function () { return [{ id: 'me', name: 'Me', size: 1 }]; };
    BM.cur = function () { return 'me'; };
    BM.roster = function () { return [me()]; };
    BM.byName = function (n) { return n == null || String(n).trim().toLowerCase() === BM.myName().toLowerCase() ? me() : null; };
    BM.names = function () { return [BM.myName()]; };
    BM.record = function (o) { if (o.k === 'game') return; var a = BM.myResults(), e = { t: Date.now(), k: o.k, ch: o.ch || 0, sc: o.sc, mx: o.mx || 0 }; if (o.x) e.x = o.x; a.push(e); put(KM(), JSON.stringify(a)); BM.logActivity(o.k); };
    BM.results = function () { return BM.myResults().map(function (r) { return { t: r.t, c: 'me', s: me().id, n: BM.myName(), k: r.k, ch: r.ch, sc: r.sc, mx: r.mx, x: r.x }; }); };
    BM.classForChapter = function () { return 'me'; }; BM.setClassForChapter = function () {};
    BM.picker = function () { return '<div class="bm-pick" style="margin:8px 0;font-size:14px;color:#166534">✅ Your score will be saved to <b>My progress</b>.<select class="bm-cls" hidden><option value="me" selected></option></select><select class="bm-who" hidden><option selected>' + BM.myName().replace(/</g, '&lt;') + '</option></select></div>'; };
    BM.bindPicker = function () {};
  }
  /* ---- teacher: bring in a progress file sent by a student ---- */
  BM.importStudentFile = function (txt) {
    var d = JSON.parse(txt); if (!d || d.app !== 'biology-masterclass-progress') throw new Error('This is not a student progress file'); var edited = d.v >= 2 && d.sig !== BM.sig(JSON.stringify(d.results || []) + (d.user || ''));
    var c = all(), hit = null, cls = null, u = String(d.user || '').toLowerCase();
    c.forEach(function (k) { k.roster.forEach(function (s) { if (!hit && s.user && s.user.toLowerCase() === u) { hit = s; cls = k; } }); });
    if (!hit) return { ok: false, user: d.user, name: d.name };
    var a = read(KS, []), seen = {};
    a.forEach(function (r) { if (r.s === hit.id) seen[r.t + r.k + r.ch] = 1; });
    var n = 0; (d.results || []).forEach(function (r) { if (seen[r.t + r.k + r.ch]) return; var e = { t: r.t, c: cls.id, s: hit.id, n: hit.name, k: r.k, ch: r.ch, sc: r.sc, mx: r.mx, from: 'student' }; if (r.x) e.x = r.x; a.push(e); n++; });
    if (edited) return { ok: false, edited: true, user: d.user, name: d.name };
    put(KS, JSON.stringify(a)); if (d.photo && !hit.photo) { hit.photo = d.photo; saveAll(c); } return { ok: true, user: d.user, name: hit.name, cls: cls.name, added: n };
  };
  /* ---- study streaks, badges and personal stores (per signed-in student, or this browser on the website) ---- */
  var UK = function (k) { return 'bm.' + k + '.' + (window.BM_USER || 'site'); };
  BM.mine = function (k, d) { return read(UK(k), d); };
  BM.saveMine = function (k, v) { put(UK(k), JSON.stringify(v)); };
  var day = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  BM.today = day;
  BM.logActivity = function (kind) { var a = BM.mine('days', {}); var d = day(); a[d] = (a[d] || 0) + 1; BM.saveMine('days', a); var c = BM.mine('counts', {}); c[kind] = (c[kind] || 0) + 1; BM.saveMine('counts', c); };
  BM.streak = function () {
    var a = BM.mine('days', {}); (window.BM_MODE === 'student' ? BM.myResults() : []).forEach(function (r) { a[day(r.t)] = 1; });
    var n = 0, d = new Date(); if (!a[day(d)]) d.setDate(d.getDate() - 1);
    while (a[day(d)]) { n++; d.setDate(d.getDate() - 1); }
    var best = 0, run = 0, keys = Object.keys(a).sort(), prev = null;
    keys.forEach(function (k) { var t = new Date(k + 'T12:00:00'); run = prev && (t - prev) / 864e5 < 1.5 ? run + 1 : 1; prev = t; best = Math.max(best, run); });
    return { now: n, best: Math.max(best, n), days: keys.length, today: !!a[day()] };
  };
  BM.badges = function () {
    var R = window.BM_MODE === 'student' ? BM.myResults() : [], st = BM.streak(), c = BM.mine('counts', {});
    var q = R.filter(function (r) { return r.k === 'quiz' || r.k === 'practice'; }), mk = R.filter(function (r) { return r.k === 'mock'; }), ru = R.filter(function (r) { return r.k === 'rush'; });
    var chs = {}; q.forEach(function (r) { chs[r.ch] = 1; });
    var best = function (a, f) { return a.reduce(function (m, r) { return Math.max(m, f(r)); }, 0); };
    var L = [
      ['🌱', 'First step', 'Complete your first quiz or topic questions', q.length >= 1],
      ['📚', 'Busy learner', 'Complete 10 quizzes or topic-question sets', q.length >= 10],
      ['🗺️', 'Explorer', 'Try questions in 10 different chapters', Object.keys(chs).length >= 10],
      ['🧬', 'Whole syllabus', 'Try questions in all 19 chapters', Object.keys(chs).length >= 19],
      ['📝', 'Exam ready', 'Finish your first mock exam', mk.length >= 1],
      ['🎯', 'Sharp shooter', 'Score 80% or more in a mock exam', best(mk, function (r) { return r.sc / r.mx; }) >= 0.8],
      ['🏅', 'Mock marathon', 'Finish 5 mock exams', mk.length >= 5],
      ['⚡', 'Quick thinker', 'Score 100 in Question Rush', best(ru, function (r) { return r.sc; }) >= 100],
      ['🚀', 'Rush legend', 'Score 300 in Question Rush', best(ru, function (r) { return r.sc; }) >= 300],
      ['🔥', 'On fire', 'Study 3 days in a row', st.best >= 3],
      ['🗓️', 'Week warrior', 'Study 7 days in a row', st.best >= 7],
      ['💎', 'Unstoppable', 'Study 30 days in a row', st.best >= 30],
      ['🧠', 'Memory builder', 'Review 50 smart flashcards', (c.cards || 0) >= 50],
      ['🔁', 'Learn from mistakes', 'Correct 20 of your mistakes', (c.fixed || 0) >= 20],
      ['🗣️', 'Command of words', 'Get 15 command-word questions right', (c.cmd || 0) >= 15],
      ['🧭', 'Planner', 'Set up your revision plan', !!BM.mine('plan', null)],
    ];
    return L.map(function (b) { return { icon: b[0], name: b[1], how: b[2], got: !!b[3] }; });
  };
  BM.addMistake = function (m) { var a = BM.mine('mistakes', []); if (a.some(function (x) { return x.q === m.q; })) return; a.push(m); BM.saveMine('mistakes', a.slice(-300)); };
})();
