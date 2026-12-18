// מוכנים: מבחן הדוגמא, המסלול המלא, תוצאות ותשלום. עמוד אחד, עם היסטוריה תקינה לכפתור "אחורה".
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var app = $('#app'), offer = null, cfg = null, me = null, run = null, lastResult = null, payErr = null;
  var KEYS = ['1', '2', '3', '4', '5'];
  function mainSecs() { return cfg.secs.filter(function (s) { return !s.extra; }); }
  function nSample() { return mainSecs().length * 2; }
  function simInfo() { var q = 0, m = 0; mainSecs().forEach(function (s) { q += s.n; m += s.min; }); return q + ' שאלות · כ-' + m + ' דקות'; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  // קישור מהמייל: אותה גישה חינמית במכשיר נוסף
  try { var dm = /^#d=([0-9a-f]{16,40})$/.exec(location.hash); if (dm) { store.set('vid', dm[1]); history.replaceState(null, '', location.pathname); } } catch (e) {}
  var vid = store.get('vid');
  if (!vid) { vid = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 20); store.set('vid', vid); }
  function api(path, body) {
    return fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-vid': vid }, body: JSON.stringify(body), keepalive: true } : { headers: { 'x-vid': vid } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.message || 'משהו השתבש. נסו שוב.'); e.code = j.code; e.field = j.field; e.status = r.status; throw e; } return j; });
    });
  }
  function ev(name, extra) { return api('/api/event', { name: name, vid: vid, extra: extra || '', ref: store.get('ref') || '' }).catch(function () {}); }
  var myCode = vid.slice(0, 8);
  function loadOffer() { return api('/api/offer?vid=' + encodeURIComponent(vid) + '&ref=' + encodeURIComponent(store.get('ref') || '')).then(function (o) { offer = o; }).catch(function () { offer = { base: cfg.price, price: cfg.price, count: 0, need: 3, off: 30, friendOff: 10 }; }); }
  function refreshOffer() { var before = offer && offer.count + '|' + offer.price; loadOffer().then(function () { if (before !== offer.count + '|' + offer.price && (top() === 'result' || top() === 'base' || top() === 'pay')) { var y = window.scrollY; render(); window.scrollTo(0, y); } }); }
  function priceHtml(small) { return (offer.price < offer.base ? '<s style="font-size:.55em;color:#636b88;font-weight:600">' + offer.base + '</s> ' : '') + offer.price + ' ש"ח <small>' + small + '</small>'; }
  // ---- שיתוף תמורת גישה ----
  var sh = { steps: 0, need: 4, sim: false, full: false, friends: 0, friendNeed: 4, capOpen: true, expires: null }, celeFull = false, justWon = false;
  var enc = encodeURIComponent, paid = function () { return !!me && !me.free; };
  function loadShare() { return api('/api/share?vid=' + enc(vid)).then(function (x) { sh = x; }).catch(function () {}); }
  var STEP_MSG = ['כל שיתוף מקדם אותך ב-25%', 'מעולה, עוד 3', 'חצי דרך', 'עוד אחת וזה נפתח', 'נפתח!'];
  function bigBar(id, pct, label) { return '<div class="bigbar" id="' + id + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i><b>' + label + '</b></div>'; }
  function shareRow() {
    return '<a class="btn wa block" data-share="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + enc(shareText(false)) + '">שולחת בוואטסאפ</a>' +
      '<button class="btn ghost block" style="margin-top:10px" data-act="shareSys">שיתוף בסטטוס או בכל אפליקציה</button>';
  }
  // שלב ראשון: כל לחיצת שיתוף מוסיפה 25%
  function unlockBox() {
    var pct = sh.steps * 25;
    return '<div class="card deal" id="unlock"><span class="tag">בחינם</span><h2 style="margin-top:10px">משתפים 4 חברות ופותחים בחינם</h2>' +
      '<p class="muted" style="margin:0">כל שיתוף מוסיף 25%. ב-100% נפתחת לך הסימולציה המלאה הראשונה, בלי תשלום ובלי הרשמה.</p>' +
      bigBar('shBar', pct, pct + '%') + '<p class="cnt" id="shMsg" aria-live="polite">' + STEP_MSG[sh.steps] + '</p>' + shareRow() +
      (lastResult && lastResult.kind === 'sample' ? '<p style="margin:10px 0 0;text-align:center"><a class="link" data-share="wa-score" target="_blank" rel="noopener" href="https://wa.me/?text=' + enc(shareText(true)) + '">לשתף עם הציון שלי</a></p>' : '') + '</div>';
  }
  function mailOpt() {
    return '<details class="more"><summary>רוצה לפתוח גם במכשיר אחר?</summary><form id="devForm" novalidate><p class="muted" style="font-size:15px;margin:8px 0">לא חובה. נשלח למייל קישור שפותח את אותה גישה במכשיר נוסף.</p><label>מייל<input type="email" name="email" dir="ltr" autocomplete="email"></label><div class="err" data-err="email" hidden></div><button class="btn dark block">שלחו לי קישור</button></form><div id="devMsg"></div></details>';
  }
  function wonBox() {
    return '<div class="card deal win" id="win"><span class="tag ok">נפתח</span><h2 style="margin-top:10px">קיבלת! הסימולציה המלאה הראשונה נפתחה</h2>' +
      '<p class="muted" style="margin:0 0 14px">' + simInfo() + ', בתנאי מבחן. הגישה שמורה במכשיר הזה.</p><button class="btn block" data-sim="1">מתחילים עכשיו</button>' + mailOpt() + '</div>';
  }
  // שלב שני: ארבע חברות שנכנסו מהקישור האישי פותחות את כל המסלול
  function stage2Box() {
    var payBtn = cfg.sales ? '<button class="btn dark block" style="margin-top:14px" data-act="pay">' + (sh.capOpen ? 'או הכול עכשיו ב-' : 'פותחים הכול עכשיו ב-') + offer.price + ' ש"ח</button>' : '';
    if (!sh.capOpen) return cfg.sales ? '<div class="card" id="stage2"><h2>רוצה את כל המסלול?</h2><p class="muted" style="margin:0">עוד 2 סימולציות מלאות ותרגול בלי הגבלה בכל סוגי השאלות.</p>' + payBtn + '</div>' : '';
    var f = sh.friends, left = sh.friendNeed - f;
    return '<div class="card" id="stage2"><span class="tag">השלב הבא</span><h2 style="margin-top:10px">כש-4 חברות ייכנסו מהקישור שלך, כל המסלול נפתח</h2>' +
      '<p class="muted" style="margin:0">עוד 2 סימולציות ותרגול בלי הגבלה. חברה נספרת כשהיא פותחת את הקישור שלך במכשיר שלה.</p>' +
      bigBar('frBar', f * 25, f + ' מתוך ' + sh.friendNeed) + '<p class="cnt">' + (f ? (left === 1 ? 'עוד חברה אחת, וכל המסלול שלך.' : 'עוד ' + left + ' חברות, וכל המסלול שלך.') : 'עוד אף חברה לא נכנסה מהקישור שלך.') + '</p>' +
      shareRow() + '<p style="margin:10px 0 0;text-align:center"><button class="link" data-act="copyLink">העתקת הקישור האישי</button></p>' + payBtn + '</div>';
  }
  function fullBox() {
    return '<div class="card deal win" id="win"><span class="tag ok">נפתח</span><h2 style="margin-top:10px">כל המסלול נפתח לך!</h2><p class="muted" style="margin:0 0 14px">4 חברות נכנסו מהקישור שלך. ' + cfg.sims + ' סימולציות מלאות ותרגול בלי הגבלה, ל-' + cfg.accessDays + ' ימים.</p><button class="btn block" data-act="goHome">למסלול המלא</button></div>';
  }
  function parentText(r, weak) {
    return 'היי, עשיתי ' + (r.kind === 'sim' ? 'סימולציה מלאה' : 'מבחן דוגמא') + ' לקראת מבחן תיל וקיבלתי ' + r.score + ' מתוך ' + r.total + '.\n' +
      (weak && weak.p < 1 ? 'התחום שהכי כדאי לי לחזק: ' + weak.name + '.\n' : '') +
      (!paid() && cfg.sales ? 'המסלול המלא (' + cfg.sims + ' סימולציות מלאות ותרגול בלי הגבלה) עולה ' + cfg.price + ' ש"ח, בתשלום אחד:\n' + location.origin + '/test?p=1#pay' : '');
  }
  function endShare(r, weak) {
    return '<div class="card"><h2>שולחים את התוצאה</h2><a class="btn ghost block" data-share="parent" target="_blank" rel="noopener" href="https://wa.me/?text=' + enc(parentText(r, weak)) + '">שולחים את התוצאה להורים</a>' +
      '<button class="btn ghost block" style="margin-top:10px" data-act="shareSys">משתפים עם חברות</button></div>';
  }
  function confetti() {
    try {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var c = document.createElement('div'), cols = ['#e4572e', '#1b2440', '#f2b632', '#128c4a', '#5b8def'];
      c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 70; i++) { var p = document.createElement('i'); p.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + cols[i % cols.length] + ';animation-delay:' + Math.random() * 0.7 + 's;animation-duration:' + (1.9 + Math.random() * 1.5) + 's'; c.appendChild(p); }
      document.body.appendChild(c); setTimeout(function () { c.remove(); }, 4200);
    } catch (e) {}
  }
  function party() { if (document.hidden) { var f = function () { if (!document.hidden) { document.removeEventListener('visibilitychange', f); confetti(); } }; document.addEventListener('visibilitychange', f); } else confetti(); }
  // לחיצה על כפתור שיתוף: צעד אחד בשרת, והפס מתקדם במקום
  function doStep() {
    if (paid() || sh.sim || sh.steps >= sh.need) return;
    api('/api/share/step', { vid: vid }).then(function (x) {
      var was = sh.steps; sh = x; if (sh.steps === was && !sh.sim) return;
      if (sh.sim) return loadMe().then(function () { justWon = true; if (top() === 'result' || top() === 'base') { render(); var w = $('#win'); if (w) w.scrollIntoView({ block: 'center' }); } party(); });
      var bar = $('#shBar'), pct = sh.steps * 25;
      if (bar) { bar.querySelector('i').style.width = pct + '%'; bar.querySelector('b').textContent = pct + '%'; bar.setAttribute('aria-valuenow', pct); $('#shMsg').textContent = STEP_MSG[sh.steps]; bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
    }).catch(function () {});
  }
  function refreshShare() {
    var before = sh.friends + '|' + sh.full + '|' + sh.sim;
    loadShare().then(function () {
      if (before === sh.friends + '|' + sh.full + '|' + sh.sim) return;
      var go = function () { if (top() === 'result' || top() === 'base') { var y = window.scrollY; render(); window.scrollTo(0, y); } if (sh.full && !paid() && !store.get('fullCele')) { store.set('fullCele', '1'); party(); } };
      if (!paid() && (sh.sim || sh.full)) loadMe().then(go); else go();
    });
  }

  var navStack = [], navIgnore = 0, S = ['base'];
  function navOpen(n, f) { if (navStack.some(function (x) { return x.n === n; })) return; navStack.push({ n: n, f: f }); try { history.pushState({ am: navStack.length }, ''); } catch (e) {} }
  function navDrop(n) { for (var i = navStack.length - 1; i >= 0; i--) { if (navStack[i].n === n) { var top = i === navStack.length - 1; navStack.splice(i, 1); if (top) { navIgnore++; try { history.back(); } catch (e) { navIgnore--; } } return true; } } return false; }
  window.addEventListener('popstate', function () { if (navIgnore > 0) { navIgnore--; return; } var l = navStack.pop(); if (l) l.f(); });
  function open(name) {
    if (S.indexOf(name) > -1) { while (S[S.length - 1] !== name) { var t = S.pop(); navDrop(t); } render(); return; }
    S.push(name); navOpen(name, function () { S.pop(); render(); }); render();
  }
  function close(name) { if (S[S.length - 1] !== name) return; S.pop(); navDrop(name); render(); }
  function swap(name) { var old = S[S.length - 1]; S[S.length - 1] = name; for (var i = 0; i < navStack.length; i++) if (navStack[i].n === old) navStack[i].n = name; render(); }
  var top = function () { return S[S.length - 1]; };

  // ---- ציור ----
  var timerId = null;
  function render() {
    clearInterval(timerId);
    var t = top(), html = t === 'run' ? vRun() : t === 'result' ? vResult() : t === 'pay' ? vPay() : t === 'resume' ? vResume() : me ? vHome() : vIntro();
    app.innerHTML = '<div class="fade stack">' + html + '</div>';
    $('#topRight').innerHTML = me ? '<span class="tag">' + (me.free === 'sim' ? 'סימולציה 1 פתוחה' : 'המסלול המלא') + '</span>' : (t === 'base' && cfg.sales ? '<button class="link" data-act="resume">כבר רכשתי</button>' : '');
    window.scrollTo(0, 0);
    if (t === 'run' && run && (run.deadline || run.itemDeadline)) tick();
    if (t === 'pay') ev('paywall_view');
    if (t === 'result' && lastResult && lastResult.kind === 'sample' && !me && !sh.sim) try { if (!sessionStorage.getItem('os')) { sessionStorage.setItem('os', '1'); ev('offer_seen'); } } catch (e) {}
  }
  function ring(pct) {
    var c = 2 * Math.PI * 60, off = c * (1 - pct / 100);
    return '<svg class="ring" viewBox="0 0 150 150" role="img" aria-label="' + pct + ' אחוז"><circle cx="75" cy="75" r="60" fill="none" stroke="#d9deec" stroke-width="12"/><circle cx="75" cy="75" r="60" fill="none" stroke="#e4572e" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 75 75)"/><text x="75" y="86" text-anchor="middle" font-size="34" font-weight="900" fill="#1b2440" font-family="Heebo,Arial">' + pct + '%</text></svg>';
  }
  function vIntro() {
    var cont = run && !run.done && run.kind === 'sample';
    var done = store.get('sampleScore');
    return (offer.friend && cfg.sales ? '<div class="note gift-note">🎁 הגעתם מקישור של חבר: <b>' + offer.friendOff + ' ש"ח הנחה</b> על המסלול המלא שמורה לכם.</div>' : '') +
      '<span class="tag">מבחן דוגמא · חינם</span><h1>' + nSample() + ' שאלות, שתיים מכל סוג</h1>' +
      '<p>בסוף תקבלו ציון לכל סוג שאלות, ופתרון מוסבר לכל שאלה. אין צורך בהרשמה.</p>' +
      '<ul class="check"><li>שמונה סוגי מבחנים, לפי מערכת ההדגמה של תיל לסמינרים</li><li>כמה תשובות לכל שאלה, רק אחת נכונה</li><li>בלי מחשבון. כדאי להכין דף ועט</li><li>רוצים לדעת מיד אם צדקתם? לחצו "בדקו אותי" אחרי שבחרתם תשובה</li><li>במבחן הדוגמא אין שעון. בסימולציות המלאות יש שעון לכל פרק</li></ul>' +
      '<p class="note"><b>חשוב לדעת:</b> המבחן האמיתי נערך רק במכון תיל, והשאלות שלו חסויות. התרגול באתר נבנה על בסיס דף הדוגמאות הרשמי של תיל ומערכת ההדגמה הרשמית לסמינרים, שמפרטים את סוגי המבחנים. כל השאלות כאן מקוריות, והמבחן האמיתי עשוי להיות שונה.</p>' +
      '<button class="btn block" data-act="startSample">' + (cont ? 'ממשיכים מהמקום שעצרתם' : 'מתחילים') + '</button>' +
      (lastResult && lastResult.kind === 'sample' ? '<button class="btn ghost block" data-act="showResult">לתוצאות המבחן שעשיתי</button>' : '') +
      (done && !cont ? unlockBox() + (cfg.sales ? '<button class="btn ghost block" data-act="pay">פותחים הכול עכשיו ב-' + offer.price + ' ש"ח</button>' : '') : '');
  }
  function qHtml(q, sel, reveal) {
    var figs = !!q.optFigs, n = q.opts.length, ltr = q.sec === 'series' || q.ltr || q.en;
    var h = '<div class="qtext"' + (q.en ? ' dir="ltr"' : '') + '>' + esc(q.q) + '</div>';
    if (q.txt) h = '<div class="qtxt"' + (q.en ? ' dir="ltr"' : '') + '>' + esc(q.txt) + '</div>' + h;
    if (q.big) h += '<div class="qbig' + (q.sec === 'series' || q.ltr ? ' ltr' : '') + (q.sec === 'speed' ? ' mono' : '') + '">' + esc(q.big) + '</div>';
    if (q.pre) h += '<pre class="qpre" dir="ltr">' + esc(q.pre) + '</pre>';
    if (q.fig) h += q.fig;
    h += '<div class="opts' + (figs ? ' figs' : '') + (n === 2 ? ' two' : '') + '"' + (q.en ? ' dir="ltr"' : '') + '>';
    for (var i = 0; i < n; i++) {
      var cls = 'opt' + (reveal ? (i === q.a ? ' right' : i === sel ? ' wrong' : '') : i === sel ? ' sel' : '');
      h += '<button class="' + cls + '" data-opt="' + i + '"' + (reveal ? ' disabled' : '') + ' aria-pressed="' + (i === sel) + '">' + '<span class="k">' + KEYS[i] + '</span>' + (figs ? q.optFigs[i] : '<span' + (ltr ? ' dir="ltr"' : '') + '>' + esc(q.opts[i]) + '</span>') + '</button>';
    }
    return h + '</div>';
  }
  function vRun() {
    if (!run) return vIntro();
    var sec = run.secs[run.si];
    if (run.kind === 'sim' && !run.started[run.si]) {
      return '<span class="tag">סימולציה ' + run.n + ' · פרק ' + (run.si + 1) + ' מתוך ' + run.secs.length + '</span><h1>' + esc(sec.name) + '</h1>' +
        (run.timeUp ? '<div class="note">הזמן של הפרק הקודם הסתיים.</div>' : '') +
        '<p>כמו במבחן האמיתי, לא תדעו כמה שאלות יש בפרק וכמה זמן הוקצב לו. כשהזמן נגמר, עוברים לפרק הבא.</p><p class="muted">עבדו מהר ובדיוק. אפשר לחזור לשאלה קודמת בתוך הפרק. שאלה שלא נענתה נחשבת טעות, ולכן כדאי לנחש.</p>' +
        '<button class="btn block" data-act="startSec">מתחילים את הפרק</button>';
    }
    var q = sec.qs[run.qi], sel = run.ans[run.si][run.qi], total = 0, before = 0;
    run.secs.forEach(function (s, i) { total += s.qs.length; if (i < run.si) before += s.qs.length; });
    var timed = run.kind === 'sim', pos = timed ? run.qi + 1 : before + run.qi + 1, of = timed ? sec.qs.length : total;
    var skey = run.si + '-' + run.qi, reveal = run.kind !== 'sim' && !!run.shown[skey];
    var lastQ = run.qi === sec.qs.length - 1, lastSec = run.si === run.secs.length - 1;
    var nextLabel = !timed && lastQ && lastSec ? 'סיום וציון' : sel == null ? 'דלג' : 'המשך';
    if (run.kind === 'practice' && !reveal && !q.auto) nextLabel = 'בדיקה';
    if (q.auto) { if (run.autoKey !== skey) { run.autoKey = skey; run.itemDeadline = Date.now() + q.auto * 1000; }
      return '<div><div class="runhead"><span><b>' + esc(sec.name) + '</b> · שאלה ' + pos + (timed ? '' : ' מתוך ' + of) + '</span></div><div class="bar item"><i id="itemBar" style="width:100%"></i></div></div>' + qHtml(q, sel, false) + '<p class="muted" style="text-align:center;font-size:14px">זמן קצוב לכל שאלה. אחרי הבחירה עוברים מיד לשאלה הבאה, ואי אפשר לחזור.</p>'; }
    return '<div><div class="runhead"><span><b>' + esc(sec.name) + '</b> · שאלה ' + pos + (timed ? '' : ' מתוך ' + of) + '</span></div>' + (timed ? '' : '<div class="bar"><i style="width:' + Math.round((pos / of) * 100) + '%"></i></div>') + '</div>' +
      qHtml(q, sel, reveal) + (reveal ? '<div class="rev" style="border:0;padding:0"><div class="exp"><b>' + (sel === q.a ? 'נכון. ' : 'לא נכון. ') + '</b>' + esc(q.exp) + '</div></div>' : '') +
      '<div class="runfoot">' + (run.qi > 0 && run.kind !== 'practice' ? '<button class="btn ghost" data-act="prev">חזור</button>' : '') + (run.kind === 'sample' && !reveal ? '<button class="btn ghost" data-act="check"' + (sel == null ? ' disabled' : '') + '>בדקו אותי</button>' : '') + '<button class="btn dark" data-act="next"' + (run.kind === 'practice' && !reveal && sel == null ? ' disabled' : '') + '>' + nextLabel + '</button></div>';
  }
  function tick() {
    function upd() {
      if (run.deadline && run.deadline - Date.now() <= 0) { clearInterval(timerId); run.timeUp = true; run.itemDeadline = 0; return endSection(); }
      var q = run.secs[run.si] && run.secs[run.si].qs[run.qi];
      if (q && q.auto && run.itemDeadline) { var left = run.itemDeadline - Date.now(), bar = document.getElementById('itemBar'); if (bar) bar.style.width = Math.max(0, (left / (q.auto * 1000)) * 100) + '%'; if (left <= 0) { clearInterval(timerId); advance(); } }
    }
    upd(); timerId = setInterval(upd, 200);
  }
  // מעבר לשאלה הבאה בלי שלב בדיקה (לשאלות עם זמן קצוב)
  function advance() {
    var sec = run.secs[run.si]; run.itemDeadline = 0;
    if (run.qi < sec.qs.length - 1) { run.qi++; return render(); }
    if (run.kind === 'sim') { clearInterval(timerId); run.timeUp = false; return endSection(); }
    if (run.si < run.secs.length - 1) { run.si++; run.qi = 0; return render(); }
    finish();
  }
  function endSection() {
    run.deadline = 0; run.itemDeadline = 0;
    if (run.si < run.secs.length - 1) { run.si++; run.qi = 0; render(); } else finish();
  }
  function finish() {
    var by = {}, score = 0, total = 0, items = [];
    run.secs.forEach(function (s, si) {
      var ok = 0;
      s.qs.forEach(function (q, qi) { var a = run.ans[si][qi], good = a === q.a; if (good) ok++; items.push({ q: q, sel: a, good: good, name: s.name }); });
      by[s.id] = { score: ok, total: s.qs.length, name: s.name }; score += ok; total += s.qs.length;
    });
    run.done = true;
    lastResult = { kind: run.kind, n: run.n, sec: run.sec, by: by, score: score, total: total, items: items, all: run.kind !== 'sim' };
    if (run.kind === 'sample') { ev('sample_done', score + '/' + total).then(refreshOffer); store.set('sampleScore', score + '/' + total); }
    else api('/api/result', { kind: run.kind, n: run.n || 0, sec: run.sec || '', score: score, total: total, by_sec: by }).then(loadMe).catch(function () {});
    swap('result');
  }
  function shareText(withScore) {
    var r = lastResult && lastResult.kind === 'sample' ? lastResult : null, url = location.origin + '/?r=' + ((me && me.ref) || myCode);
    return (withScore && r ? 'עשיתי מבחן דוגמא לקראת מבחני תיל וקיבלתי ' + r.score + ' מתוך ' + r.total + ' 🎯\nרוצה לנסות גם? ' : 'מצאתי מבחן דוגמא חינמי לקראת מבחני תיל 🎯\n') + nSample() + ' שאלות, ופתרון מוסבר לכל שאלה. בחינם ובלי הרשמה:\n' + url;
  }
  function mailHref(withScore) { return 'mailto:?subject=' + encodeURIComponent('מבחן דוגמא חינמי לקראת מבחני תיל') + '&body=' + encodeURIComponent(shareText(withScore)); }
  function shareBtns(withScore) {
    return '<a class="btn wa block" data-share="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText(withScore)) + '">שולחים בוואטסאפ</a>' +
      '<a class="btn ghost block" style="margin-top:10px" data-share="mail" href="' + mailHref(withScore) + '">שולחים במייל</a>';
  }
  function shareBox(title, sub, withScore) {
    return '<div class="card"><h2>' + title + '</h2><p class="muted">' + sub + '</p>' + shareBtns(withScore) +
      '<p style="margin:10px 0 0;text-align:center">' + (withScore ? '<a class="link" data-share="wa-noscore" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText(false)) + '">לשלוח בלי הציון שלי</a> · ' : '') + '<button class="link" data-act="copyLink">העתקת קישור</button></p></div>';
  }
  function vResult() {
    var r = lastResult; if (!r) return vIntro();
    var pct = Math.round((r.score / r.total) * 100), weak = null, h = '';
    Object.keys(r.by).forEach(function (k) { var b = r.by[k], p = b.score / b.total; if (!weak || p < weak.p) weak = { p: p, name: b.name, id: k }; });
    h += '<div class="card score">' + ring(pct) + '<div class="big">' + r.score + ' תשובות נכונות מתוך ' + r.total + '</div><p class="muted" style="margin:4px 0 0">' + (r.kind === 'sample' ? 'מבחן הדוגמא' : r.kind === 'sim' ? 'סימולציה ' + r.n : 'תרגול') + '</p></div>';
    // מיד מתחת לציון: שתי דרכים להמשיך
    if (r.kind === 'sample' && !paid()) {
      if (sh.full) h += fullBox();
      else if (sh.sim) h += wonBox() + stage2Box();
      else {
        if (cfg.sales) h += '<div class="card pay"><span class="tag">המסלול המלא</span><h2 style="margin-top:10px">' + (weak && weak.p < 1 ? 'הכי כדאי לחזק: ' + esc(weak.name) : 'רוצה לבדוק את עצמך מול שעון?') + '</h2>' +
          '<ul class="check"><li>3 סימולציות מלאות: ' + simInfo() + ' בכל אחת, בתנאי מבחן</li><li>תרגול בלי הגבלה בכל סוג שאלות, בכל פעם שאלות חדשות</li><li>פתרון מוסבר לכל שאלה, ומעקב התקדמות</li></ul>' +
          '<div class="price">' + priceHtml('תשלום אחד · גישה ל-' + cfg.accessDays + ' ימים · בלי חידוש אוטומטי') + '</div>' +
          '<button class="btn block" style="margin-top:14px" data-act="pay">פותחים הכול עכשיו ב-' + offer.price + ' ש"ח</button></div><p class="or"><span>או</span></p>';
        h += unlockBox();
      }
    }
    if (Object.keys(r.by).length > 1) {
      h += '<div class="card"><h2>לפי סוג שאלות</h2>';
      Object.keys(r.by).forEach(function (k) { var b = r.by[k]; h += '<div class="secrow"><span>' + esc(b.name) + '</span><div class="bar"><i style="width:' + Math.round((b.score / b.total) * 100) + '%"></i></div><span>' + b.score + '/' + b.total + '</span></div>'; });
      h += '</div>';
    }
    if (r.kind !== 'practice') h += endShare(r, weak);
    var list = r.all || r.showAll ? r.items : r.items.filter(function (x) { return !x.good; });
    h += '<div class="card"><h2>' + (r.all || r.showAll ? 'כל השאלות והפתרונות' : 'השאלות שטעיתם בהן') + '</h2>';
    if (!list.length) h += '<p class="muted">אין טעויות. כל הכבוד.</p>';
    list.forEach(function (x) {
      h += '<div class="rev"><span class="mark ' + (x.good ? 'y' : 'n') + '">' + esc(x.name) + ' · ' + (x.good ? 'נכון' : x.sel == null ? 'לא נענתה' : 'לא נכון') + '</span>' + qHtml(x.q, x.sel, true) + '<div class="exp"><b>ההסבר: </b>' + esc(x.q.exp) + '</div></div>';
    });
    if (!r.all && !r.showAll) h += '<button class="btn ghost block" data-act="showAll">להציג גם את התשובות הנכונות</button>';
    h += '</div>';
    if (me) h += '<button class="btn dark block" data-act="closeResult">חזרה למסלול</button>';
    else if (r.kind === 'sample' && cfg.sales) h += '<button class="btn block" data-act="pay">פותחים הכול עכשיו ב-' + offer.price + ' ש"ח</button>';
    return h;
  }
  function vPay() {
    var f = payErr || {};
    return '<button class="link" data-act="closePay">חזרה</button><h1>המסלול המלא</h1>' +
      '<div class="card pay"><div class="price">' + priceHtml('תשלום אחד · בלי חידוש אוטומטי') + '</div>' +
      (offer.price < offer.base ? '<p class="cnt" style="text-align:start;margin:6px 0 0"><b>ההנחות שלכם:</b> ' + [offer.earned ? offer.off + ' ש"ח על ' + offer.need + ' חברים שסיימו' : '', offer.friend ? offer.friendOff + ' ש"ח כי הגעתם מקישור של חבר' : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      '<ul class="check"><li>3 סימולציות מלאות בתנאי מבחן: ' + simInfo() + ' בכל אחת</li><li>תרגול בלי הגבלה בכל אחד מסוגי השאלות</li><li>פתרון מוסבר לכל שאלה, ומעקב התקדמות</li><li>גישה ל-' + cfg.accessDays + ' ימים מרגע התשלום, מכל מכשיר</li></ul>' +
      '<p class="muted" style="margin:0;font-size:15px">לא כלול: שאלון אישיות, מבחן באנגלית וליווי אישי. השאלות מקוריות, ואינן שאלות מהמבחן האמיתי.</p></div>' +
      (cfg.demo ? '<div class="note"><b>מצב הדגמה:</b> התשלום עדיין לא מחובר. הגישה תיפתח בלי חיוב.</div>' : '') +
      '<form id="payForm" class="card" novalidate>' +
      '<label>שם מלא<input type="text" name="name" autocomplete="name" value="' + esc(f.name || '') + '"></label><div class="err" data-err="name" hidden></div>' +
      '<label>מייל <span class="muted" style="font-weight:400">(לשם נשלח קישור הגישה האישי)</span><input type="email" name="email" autocomplete="email" dir="ltr" value="' + esc(f.email || '') + '"></label><div class="err" data-err="email" hidden></div>' +
      '<label>טלפון<input type="tel" name="phone" autocomplete="tel" dir="ltr" value="' + esc(f.phone || '') + '"></label><div class="err" data-err="phone" hidden></div>' +
      '<label class="checkrow"><input type="checkbox" name="terms"><span>קראתי ואני מאשר/ת את <a href="/terms" target="_blank" rel="noopener">התקנון, מדיניות הפרטיות ותנאי הביטול</a></span></label><div class="err" data-err="terms" hidden></div>' +
      '<div class="err" data-err="general" hidden></div>' +
      '<button class="btn block" id="payBtn">' + (cfg.demo ? 'פתיחת המסלול (הדגמה)' : 'לתשלום מאובטח · ' + offer.price + ' ש"ח') + '</button>' +
      '<p class="muted" style="font-size:14px;margin:12px 0 0;text-align:center">התשלום מתבצע בדף מאובטח של חברת הסליקה Grow. פרטי הכרטיס אינם עוברים דרך האתר.</p></form>';
  }
  function vResume() {
    return '<button class="link" data-act="closeResume">חזרה</button><h1>כבר רכשתם?</h1><p>הקלידו את המייל שאיתו רכשתם, ונשלח אליו שוב את קישור הגישה האישי.</p>' +
      '<form id="resForm" class="card" novalidate><label>מייל<input type="email" name="email" dir="ltr" autocomplete="email"></label><div class="err" data-err="email" hidden></div><button class="btn dark block">שליחת הקישור</button></form><div id="resMsg"></div>';
  }
  function vHome() {
    var res = me.results || [], h = '', days = Math.max(0, Math.ceil((Date.parse(me.expires) - Date.now()) / 864e5));
    var lock = me.free === 'sim';
    if (celeFull) h += '<div class="note" id="win"><b>כל המסלול נפתח לך!</b> 4 חברות נכנסו מהקישור שלך.</div>';
    h += lock ? '<h1>הסימולציה הראשונה שלך פתוחה</h1><p class="muted">הגישה שמורה במכשיר הזה.</p>' : '<h1>שלום' + (me.name ? ' ' + esc(me.name.split(' ')[0]) : '') + '</h1><p class="muted">המסלול המלא פתוח לעוד ' + days + ' ימים.</p>';
    var doneSims = 0; for (var n0 = 1; n0 <= cfg.sims; n0++) if (res.some(function (x) { return x.kind === 'sim' && x.n === n0; })) doneSims++;
    if (run && !run.done && run.kind === 'sim') h += '<div class="note">סימולציה ' + run.n + ' עדיין פתוחה, והשעון ממשיך לרוץ. <button class="link" data-act="contRun" style="color:inherit;font-weight:700">חזרה לסימולציה</button></div>';
    if (lock && justWon && !doneSims) h += wonBox(); else
    h += '<div class="card"><h2>הצעד הבא</h2>' + (lock && doneSims >= 1 ? '<p>סיימת את סימולציה 1. כדי להמשיך לסימולציות הבאות ולתרגול, פותחים את כל המסלול.</p>' : doneSims < cfg.sims ? '<p>סימולציה ' + (doneSims + 1) + ' מתוך ' + cfg.sims + '. כדאי לפנות יותר משעתיים רצופות, כמו במבחן.</p><button class="btn block" data-sim="' + (doneSims + 1) + '">מתחילים את סימולציה ' + (doneSims + 1) + '</button>' : '<p>סיימתם את כל הסימולציות. ממשיכים לחזק את הפרקים החלשים בתרגול.</p>') + '</div>';
    if (lock) h += stage2Box();
    h += '<div><h2>סימולציות מלאות</h2><div class="tiles">';
    for (var n = 1; n <= cfg.sims; n++) {
      var best = null; res.forEach(function (x) { if (x.kind === 'sim' && x.n === n && (!best || x.score > best.score)) best = x; });
      if (lock && n > 1) { h += '<button class="tile locked" data-act="locked"><b>סימולציה ' + n + '</b><span>נעול · נפתח עם 4 חברות או ברכישה</span></button>'; continue; }
      h += '<button class="tile" data-sim="' + n + '"><b>סימולציה ' + n + '</b>' + (best ? '<span class="done">' + Math.round((best.score / best.total) * 100) + '% · ' + best.score + '/' + best.total + '</span>' : '<span>' + simInfo() + '</span>') + '</button>';
    }
    h += '</div></div>';
    function tiles(list) { var t = '<div class="tiles">'; list.forEach(function (s) {
      var ok = 0, tot = 0; res.forEach(function (x) { var b = x.by_sec && x.by_sec[s.id]; if (b) { ok += b.score; tot += b.total; } });
      if (lock) { t += '<button class="tile locked" data-act="locked"><b>' + esc(s.name) + '</b><span>נעול</span></button>'; return; }
      t += '<button class="tile" data-prac="' + s.id + '"><b>' + esc(s.name) + '</b><span>' + (tot ? 'עד עכשיו: ' + Math.round((ok / tot) * 100) + '% מתוך ' + tot + ' שאלות' : 'עוד לא תרגלתם') + '</span></button>'; }); return t + '</div>'; }
    h += '<div><h2>תרגול לפי סוג מבחן</h2><p class="muted" style="margin-bottom:10px">בכל פעם שאלות אחרות, עם הסבר מיד אחרי כל תשובה.</p>' + tiles(mainSecs()) + '</div>';
    h += '<div><h2>תרגול נוסף</h2><p class="muted" style="margin-bottom:10px">סוגים שאינם במערכת ההדגמה לסמינרים, אך מופיעים בדוגמאות הכלליות של תיל או בערכות ההכנה. תיל רשאית לשנות את הרכב המבחן, ולכן כדאי להכיר גם אותם.</p>' + tiles(cfg.secs.filter(function (s) { return s.extra; })) + '</div>';
    if (res.length) {
      h += '<div class="card"><h2>ההתקדמות שלכם</h2>';
      res.slice(0, 8).forEach(function (x) {
        var nm = x.kind === 'sim' ? 'סימולציה ' + x.n : 'תרגול: ' + ((cfg.secs.filter(function (s) { return s.id === x.sec; })[0] || {}).name || '');
        h += '<div class="secrow"><span>' + esc(nm) + '</span><div class="bar"><i style="width:' + Math.round((x.score / x.total) * 100) + '%"></i></div><span>' + x.score + '/' + x.total + '</span></div>';
      });
      h += '</div>';
    }
    h += shareBox('מי עוד נבחן איתכם?', 'שלחו את מבחן הדוגמא החינמי לחברים שמתכוננים לאותו מבחן.', false);
    return h + (me.free ? '<div class="card">' + mailOpt() + '</div>' : '<p style="text-align:center"><button class="link" data-act="logout">יציאה מהמכשיר הזה</button></p>');
  }

  // ---- פעולות ----
  function newRun(kind, secs, extra) {
    run = { kind: kind, secs: secs, si: 0, qi: 0, itemDeadline: 0, autoKey: '', ans: secs.map(function (s) { return []; }), started: [], shown: {}, deadline: 0, done: false };
    for (var k in extra) run[k] = extra[k];
  }
  function loadMe() { return api('/api/me').then(function (m) { me = m; }).catch(function () { me = null; }); }
  function busy(btn, on) { if (btn) { btn.disabled = on; } }
  var acts = {
    startSample: function (btn) {
      if (run && !run.done && run.kind === 'sample') return open('run');
      busy(btn, true);
      api('/api/sample').then(function (d) { newRun('sample', d.secs); ev('sample_start'); open('run'); }).catch(function (e) { busy(btn, false); app.insertAdjacentHTML('beforeend', '<p class="err">' + esc(e.message) + '</p>'); });
    },
    startSec: function () { run.timeUp = false; run.started[run.si] = true; run.deadline = Date.now() + run.secs[run.si].min * 60000; render(); },
    check: function () { if (run.ans[run.si][run.qi] == null) return; if (!run.checked) { run.checked = true; ev('sample_check'); } run.shown[run.si + '-' + run.qi] = true; var y = window.scrollY; render(); window.scrollTo(0, y); },
    prev: function () { if (run.qi > 0) { run.qi--; render(); } },
    next: function () {
      var sec = run.secs[run.si];
      if (run.kind === 'practice' && !sec.qs[run.qi].auto && !run.shown[run.si + '-' + run.qi]) { run.shown[run.si + '-' + run.qi] = true; return render(); }
      if (run.qi < sec.qs.length - 1) { run.qi++; return render(); }
      if (run.kind === 'sim') { clearInterval(timerId); run.timeUp = false; return endSection(); }
      if (run.si < run.secs.length - 1) { run.si++; run.qi = 0; return render(); }
      finish();
    },
    showResult: function () { open('result'); },
    shareSys: function () { shareNow('sys'); },
    goHome: function () { if (top() === 'result') close('result'); else render(); },
    locked: function () { var b = $('#stage2'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); } else acts.pay(); },
    contRun: function () { open('run'); },
    showAll: function () { lastResult.showAll = true; render(); },
    closeResult: function () { close('result'); },
    pay: function () { if (!cfg.sales) return; payErr = null; open('pay'); refreshOffer(); },
    closePay: function () { close('pay'); },
    resume: function () { open('resume'); },
    closeResume: function () { close('resume'); },
    copyLink: function (btn) { var t = location.origin + '/?r=' + ((me && me.ref) || myCode); ev('share_click', 'copy'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { btn.textContent = 'הקישור הועתק'; }).catch(function () { btn.textContent = t; }); },
    logout: function () { api('/api/logout', {}).then(function () { me = null; run = null; lastResult = null; S = ['base']; render(); }); },
  };
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-opt]');
    if (b && run && top() === 'run') { if (run.shown[run.si + '-' + run.qi]) return; run.ans[run.si][run.qi] = Number(b.dataset.opt); if (run.secs[run.si].qs[run.qi].auto) return advance(); var keep = window.scrollY; render(); window.scrollTo(0, keep); return; }
    var s = e.target.closest('[data-share]'); if (s) { ev('share_click', s.dataset.share); if (s.dataset.share !== 'parent') doStep(); return; }
    var sim = e.target.closest('[data-sim]');
    if (sim) { busy(sim, true); return api('/api/sim?n=' + sim.dataset.sim).then(function (d) { newRun('sim', d.secs, { n: d.n }); open('run'); }).catch(function (er) { busy(sim, false); fail(er); }); }
    var pr = e.target.closest('[data-prac]');
    if (pr) { busy(pr, true); return api('/api/practice?sec=' + pr.dataset.prac).then(function (d) { newRun('practice', d.secs, { sec: pr.dataset.prac }); open('run'); }).catch(function (er) { busy(pr, false); fail(er); }); }
    var a = e.target.closest('[data-act]'); if (a && acts[a.dataset.act]) acts[a.dataset.act](a);
  });
  document.addEventListener('click', function (e) { var a = e.target.closest('#topRight [data-act]'); if (a && acts[a.dataset.act]) acts[a.dataset.act](a); });
  function fail(er) { if (er.code === 'locked') return acts.locked(); if (er.status === 401) { me = null; S = ['base']; render(); } else app.insertAdjacentHTML('afterbegin', '<p class="err">' + esc(er.message) + '</p>'); }
  function fieldErr(form, field, msg) {
    form.querySelectorAll('[data-err]').forEach(function (x) { x.hidden = true; }); form.querySelectorAll('.badf').forEach(function (x) { x.classList.remove('badf'); });
    var box = form.querySelector('[data-err="' + (field || 'general') + '"]') || form.querySelector('[data-err="general"]') || form.querySelector('[data-err]');
    box.textContent = msg; box.hidden = false;
    var inp = field && form.elements[field]; if (inp) { inp.classList.add('badf'); inp.focus(); }
  }
  app.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('button');
    if (f.id === 'payForm') {
      var d = { name: f.elements.name.value, email: f.elements.email.value, phone: f.elements.phone.value, terms: f.elements.terms.checked, vid: vid, ref: store.get('ref') || '' };
      try { var ms = window.ammSrc ? window.ammSrc() : {}; d.utm_source = ms.utm_source || ''; d.utm_medium = ms.utm_medium || ''; d.utm_campaign = ms.utm_campaign || ''; d.click = ms.click || ''; } catch (e2) {}
      payErr = d; busy(btn, true);
      api('/api/checkout', d).then(function (r) { location.href = r.url; }).catch(function (er) { busy(btn, false); fieldErr(f, er.field, er.message); });
    } else if (f.id === 'devForm') {
      busy(btn, true);
      api('/api/share/mail', { vid: vid, email: f.elements.email.value }).then(function () { $('#devMsg').innerHTML = '<div class="note">שלחנו את הקישור. כדאי לבדוק גם בתיבת הספאם.</div>'; busy(btn, false); }).catch(function (er) { busy(btn, false); fieldErr(f, er.field, er.message); });
    } else if (f.id === 'resForm') {
      busy(btn, true);
      api('/api/resume', { email: f.elements.email.value }).then(function () { $('#resMsg').innerHTML = '<div class="note">אם יש רכישה פעילה על המייל הזה, שלחנו אליו עכשיו את הקישור. כדאי לבדוק גם בתיבת הספאם.</div>'; busy(btn, false); }).catch(function (er) { busy(btn, false); fieldErr(f, er.field, er.message); });
    }
  });

  // כפתור השיתוף הקבוע: פותח את תפריט השיתוף של המכשיר, ואם אין כזה, וואטסאפ
  function shareNow(where) {
    var text = shareText(false); ev('share_click', where); doStep();
    if (navigator.share) navigator.share({ title: 'מבחן דוגמא חינמי לקראת מבחני תיל', text: text }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  $('#shareTop').addEventListener('click', function () { shareNow('top'); });

  // ---- פתיחה ----
  api('/api/config').then(function (c) {
    cfg = c;
    try { var r0 = new URLSearchParams(location.search).get('r'); if (r0 && /^[0-9a-f]{8}$/.test(r0) && r0 !== myCode && !store.get('ref')) store.set('ref', r0); if (r0 && /^[0-9a-f]{8}$/.test(r0) && r0 !== myCode && !sessionStorage.getItem('ro')) { sessionStorage.setItem('ro', '1'); ev('ref_open', r0); } } catch (e) {}
    return Promise.all([loadOffer(), loadShare(), c.me ? loadMe() : null]);
  }).then(function () { return !me && (sh.sim || sh.full) ? loadMe() : null; }).then(function () {
    if (sh.full && !paid() && !store.get('fullCele')) { store.set('fullCele', '1'); celeFull = true; party(); }
    render();
    try { if (new URLSearchParams(location.search).get('p') === '1') ev('parent_open'); } catch (e) {}
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshShare(); });
    // מי שהגיע מכפתור התחלה בדף הבית מתחיל את מבחן הדוגמא מיד, בלי מסך ביניים
    var go = false; try { go = new URLSearchParams(location.search).get('go') === '1'; } catch (e) {}
    try { if (!sessionStorage.getItem('to')) { sessionStorage.setItem('to', '1'); ev('test_open', go ? 'go' : ''); } } catch (e) {}
    if (go && !me && !location.hash && !store.get('sampleScore')) acts.startSample();
    var h = location.hash;
    if (h === '#pay' && !me && cfg.sales) acts.pay(); else if (h === '#resume' && !me) acts.resume();
    if (h) try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }).catch(function () { app.innerHTML = '<p class="err">לא הצלחנו לטעון את הדף. רעננו ונסו שוב.</p>'; });
})();
