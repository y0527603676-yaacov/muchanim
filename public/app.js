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
  var vid = store.get('vid');
  if (!vid) { vid = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 20); store.set('vid', vid); }
  function api(path, body) {
    return fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.message || 'משהו השתבש. נסו שוב.'); e.code = j.code; e.field = j.field; e.status = r.status; throw e; } return j; });
    });
  }
  function ev(name, extra) { return api('/api/event', { name: name, vid: vid, extra: extra || '', ref: store.get('ref') || '' }).catch(function () {}); }
  var myCode = vid.slice(0, 8);
  function loadOffer() { return api('/api/offer?vid=' + encodeURIComponent(vid) + '&ref=' + encodeURIComponent(store.get('ref') || '')).then(function (o) { offer = o; }).catch(function () { offer = { base: cfg.price, price: cfg.price, count: 0, need: 3, off: 30, friendOff: 10 }; }); }
  function refreshOffer() { var before = offer && offer.count + '|' + offer.price; loadOffer().then(function () { if (before !== offer.count + '|' + offer.price && (top() === 'result' || top() === 'base' || top() === 'pay')) { var y = window.scrollY; render(); window.scrollTo(0, y); } }); }
  function priceHtml(small) { return (offer.price < offer.base ? '<s style="font-size:.55em;color:#636b88;font-weight:600">' + offer.base + '</s> ' : '') + offer.price + ' ש"ח <small>' + small + '</small>'; }
  // כרטיס ההטבה: שלושה צעדים, מונה, וכפתור שליחה אחד
  function dealBox() {
    var o = offer, left = o.need - o.count, dots = '';
    for (var i = 0; i < o.need; i++) dots += '<i class="' + (i < o.count ? 'on' : '') + '">' + (i < o.count ? '✓' : i + 1) + '</i>';
    var head = o.earned ? '<span class="tag ok">ההנחה שלכם פעילה</span><h2 style="margin-top:10px">כל הכבוד! המסלול המלא שלכם ב-' + o.price + ' ש"ח במקום ' + o.base + '</h2>'
      : '<span class="tag">' + o.off + ' ש"ח הנחה</span><h2 style="margin-top:10px">שלחו ל-' + o.need + ' חברים, ושלמו ' + (o.price - o.off) + ' במקום ' + o.price + '</h2>';
    var steps = o.earned ? '' : '<ol class="how"><li><b>שולחים</b> את מבחן הדוגמא החינמי לחברות ולחברים שנבחנים איתכם</li><li><b>' + o.need + ' מהם מסיימים</b> את המבחן. זה לוקח להם כמה דקות</li><li><b>המחיר שלכם יורד ב-' + o.off + ' ש"ח</b>, לבד, בלי קוד ובלי לבקש</li></ol>';
    var counter = '<div class="dots" aria-label="' + o.count + ' מתוך ' + o.need + '">' + dots + '</div><p class="cnt">' + (o.earned ? o.need + ' חברים סיימו. ההנחה כבר מחכה לכם בתשלום.' : o.count ? '<b>' + o.count + ' מתוך ' + o.need + ' כבר סיימו.</b> ' + (left === 1 ? 'עוד אחד, וההנחה שלכם.' : 'עוד ' + left + ', וההנחה שלכם.') : 'עוד אף אחד לא סיים. מתחילים?') + '</p>';
    var gift = '<p class="gift">🎁 גם הם מרוויחים: מי שנכנס מהקישור שלכם מקבל ' + o.friendOff + ' ש"ח הנחה.</p>';
    var btn = shareBtns(true) +
      '<p style="margin:10px 0 0;text-align:center"><a class="link" data-share="wa-noscore" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText(false)) + '">לשלוח בלי הציון שלי</a> · <button class="link" data-act="copyLink">העתקת הקישור</button></p>';
    return '<div class="card deal">' + head + steps + counter + (o.earned ? '<button class="btn block" data-act="pay">פותחים את המסלול המלא · ' + o.price + ' ש"ח</button><p class="muted" style="margin:14px 0 8px;text-align:center;font-size:15px">רוצים שגם אחרים ייהנו מ-' + o.friendOff + ' ש"ח הנחה?</p>' : gift) + btn + '</div>';
  }

  // ---- היסטוריה: כל מסך שנפתח מעל מסך הבסיס הוא צעד אחד. "אחורה" סוגר רק את המסך העליון. ----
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
    $('#topRight').innerHTML = me ? '<span class="tag">המסלול המלא</span>' : (t === 'base' && cfg.sales ? '<button class="link" data-act="resume">כבר רכשתי</button>' : '');
    window.scrollTo(0, 0);
    if (t === 'run' && run && (run.deadline || run.itemDeadline)) tick();
    if (t === 'pay') ev('paywall_view');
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
      (done && !cont && cfg.sales ? dealBox() + (offer.earned ? '' : '<button class="btn ghost block" data-act="pay">פותחים את המסלול המלא עכשיו · ' + offer.price + ' ש"ח</button>') : '');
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
    var r = lastResult && lastResult.kind === 'sample' ? lastResult : null, url = location.origin + '/?r=' + ((me && me.ref) || myCode), off = (offer && offer.friendOff) || 10;
    return (withScore && r ? 'עשיתי מבחן דוגמא לקראת מבחני תיל וקיבלתי ' + r.score + ' מתוך ' + r.total + ' 🎯\n' : 'מצאתי מבחן דוגמא חינמי לקראת מבחני תיל 🎯\n') + nSample() + ' שאלות, ופתרון מוסבר לכל שאלה. בלי הרשמה.\n' + (cfg.sales ? 'מי שנכנס מהקישור שלי מקבל גם ' + off + ' ש"ח הנחה על המסלול המלא:\n' : '') + url;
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
    if (Object.keys(r.by).length > 1) {
      h += '<div class="card"><h2>לפי סוג שאלות</h2>';
      Object.keys(r.by).forEach(function (k) { var b = r.by[k]; h += '<div class="secrow"><span>' + esc(b.name) + '</span><div class="bar"><i style="width:' + Math.round((b.score / b.total) * 100) + '%"></i></div><span>' + b.score + '/' + b.total + '</span></div>'; });
      h += '</div>';
    }
    if (r.kind === 'sample' && !me && !cfg.sales) h += shareBox('מכירים עוד מישהו שנבחן?', 'שלחו את מבחן הדוגמא החינמי לחברות ולחברים שמתכוננים למבחן.', true);
    if (r.kind === 'sample' && !me && cfg.sales) {
      h += '<div class="card pay"><span class="tag">המסלול המלא</span><h2 style="margin-top:10px">' + (weak && weak.p < 1 ? 'הכי כדאי לכם לחזק: ' + esc(weak.name) : 'רוצים לבדוק את עצמכם מול שעון?') + '</h2>' +
        '<ul class="check"><li>3 סימולציות מלאות: ' + simInfo() + ' בכל אחת, בתנאי מבחן</li><li>תרגול בלי הגבלה בכל סוג שאלות, בכל פעם שאלות חדשות</li><li>פתרון מוסבר לכל שאלה, ומעקב התקדמות</li></ul>' +
        '<div class="price">' + priceHtml('תשלום אחד · גישה ל-' + cfg.accessDays + ' ימים · בלי חידוש אוטומטי') + '</div>' +
        '<button class="btn block" style="margin-top:14px" data-act="pay">פותחים את המסלול המלא</button></div>';
      h += dealBox();
    }
    var list = r.all || r.showAll ? r.items : r.items.filter(function (x) { return !x.good; });
    h += '<div class="card"><h2>' + (r.all || r.showAll ? 'כל השאלות והפתרונות' : 'השאלות שטעיתם בהן') + '</h2>';
    if (!list.length) h += '<p class="muted">אין טעויות. כל הכבוד.</p>';
    list.forEach(function (x) {
      h += '<div class="rev"><span class="mark ' + (x.good ? 'y' : 'n') + '">' + esc(x.name) + ' · ' + (x.good ? 'נכון' : x.sel == null ? 'לא נענתה' : 'לא נכון') + '</span>' + qHtml(x.q, x.sel, true) + '<div class="exp"><b>ההסבר: </b>' + esc(x.q.exp) + '</div></div>';
    });
    if (!r.all && !r.showAll) h += '<button class="btn ghost block" data-act="showAll">להציג גם את התשובות הנכונות</button>';
    h += '</div>';
    if (me) h += '<button class="btn dark block" data-act="closeResult">חזרה למסלול</button>';
    else if (r.kind === 'sample' && cfg.sales) h += '<button class="btn block" data-act="pay">פותחים את המסלול המלא · ' + offer.price + ' ש"ח</button>';
    return h;
  }
  function vPay() {
    var f = payErr || {};
    return '<button class="link" data-act="closePay">חזרה</button><h1>המסלול המלא</h1>' +
      '<div class="card pay"><div class="price">' + priceHtml('תשלום אחד · בלי חידוש אוטומטי') + '</div>' +
      (offer.price < offer.base ? '<p class="cnt" style="text-align:start;margin:6px 0 0"><b>ההנחות שלכם:</b> ' + [offer.earned ? offer.off + ' ש"ח על ' + offer.need + ' חברים שסיימו' : '', offer.friend ? offer.friendOff + ' ש"ח כי הגעתם מקישור של חבר' : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      (!offer.earned ? '<p class="muted" style="font-size:15px;margin:8px 0 0">רוצים לשלם ' + (offer.price - offer.off) + '? <button class="link" data-act="closePay" style="font-size:15px">שלחו קודם ל-' + offer.need + ' חברים</button></p>' : '') +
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
    h += '<h1>שלום ' + esc(me.name.split(' ')[0]) + '</h1><p class="muted">המסלול המלא פתוח לעוד ' + days + ' ימים.</p>';
    var doneSims = 0; for (var n0 = 1; n0 <= cfg.sims; n0++) if (res.some(function (x) { return x.kind === 'sim' && x.n === n0; })) doneSims++;
    if (run && !run.done && run.kind === 'sim') h += '<div class="note">סימולציה ' + run.n + ' עדיין פתוחה, והשעון ממשיך לרוץ. <button class="link" data-act="contRun" style="color:inherit;font-weight:700">חזרה לסימולציה</button></div>';
    h += '<div class="card"><h2>הצעד הבא</h2>' + (doneSims < cfg.sims ? '<p>סימולציה ' + (doneSims + 1) + ' מתוך ' + cfg.sims + '. כדאי לפנות יותר משעתיים רצופות, כמו במבחן.</p><button class="btn block" data-sim="' + (doneSims + 1) + '">מתחילים את סימולציה ' + (doneSims + 1) + '</button>' : '<p>סיימתם את כל הסימולציות. ממשיכים לחזק את הפרקים החלשים בתרגול.</p>') + '</div>';
    h += '<div><h2>סימולציות מלאות</h2><div class="tiles">';
    for (var n = 1; n <= cfg.sims; n++) {
      var best = null; res.forEach(function (x) { if (x.kind === 'sim' && x.n === n && (!best || x.score > best.score)) best = x; });
      h += '<button class="tile" data-sim="' + n + '"><b>סימולציה ' + n + '</b>' + (best ? '<span class="done">' + Math.round((best.score / best.total) * 100) + '% · ' + best.score + '/' + best.total + '</span>' : '<span>' + simInfo() + '</span>') + '</button>';
    }
    h += '</div></div>';
    function tiles(list) { var t = '<div class="tiles">'; list.forEach(function (s) {
      var ok = 0, tot = 0; res.forEach(function (x) { var b = x.by_sec && x.by_sec[s.id]; if (b) { ok += b.score; tot += b.total; } });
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
    return h + '<p style="text-align:center"><button class="link" data-act="logout">יציאה מהמכשיר הזה</button></p>';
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
    var s = e.target.closest('[data-share]'); if (s) { ev('share_click', s.dataset.share); return; }
    var sim = e.target.closest('[data-sim]');
    if (sim) { busy(sim, true); return api('/api/sim?n=' + sim.dataset.sim).then(function (d) { newRun('sim', d.secs, { n: d.n }); open('run'); }).catch(function (er) { busy(sim, false); fail(er); }); }
    var pr = e.target.closest('[data-prac]');
    if (pr) { busy(pr, true); return api('/api/practice?sec=' + pr.dataset.prac).then(function (d) { newRun('practice', d.secs, { sec: pr.dataset.prac }); open('run'); }).catch(function (er) { busy(pr, false); fail(er); }); }
    var a = e.target.closest('[data-act]'); if (a && acts[a.dataset.act]) acts[a.dataset.act](a);
  });
  document.addEventListener('click', function (e) { var a = e.target.closest('#topRight [data-act]'); if (a && acts[a.dataset.act]) acts[a.dataset.act](a); });
  function fail(er) { if (er.status === 401) { me = null; S = ['base']; render(); } else app.insertAdjacentHTML('afterbegin', '<p class="err">' + esc(er.message) + '</p>'); }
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
    } else if (f.id === 'resForm') {
      busy(btn, true);
      api('/api/resume', { email: f.elements.email.value }).then(function () { $('#resMsg').innerHTML = '<div class="note">אם יש רכישה פעילה על המייל הזה, שלחנו אליו עכשיו את הקישור. כדאי לבדוק גם בתיבת הספאם.</div>'; busy(btn, false); }).catch(function (er) { busy(btn, false); fieldErr(f, er.field, er.message); });
    }
  });

  // כפתור השיתוף הקבוע: פותח את תפריט השיתוף של המכשיר, ואם אין כזה, וואטסאפ
  function shareNow(where) {
    var text = shareText(false); ev('share_click', where);
    if (navigator.share) navigator.share({ title: 'מבחן דוגמא חינמי לקראת מבחני תיל', text: text }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  $('#shareTop').addEventListener('click', function () { shareNow('top'); });

  // ---- פתיחה ----
  api('/api/config').then(function (c) {
    cfg = c;
    try { var r0 = new URLSearchParams(location.search).get('r'); if (r0 && /^[0-9a-f]{8}$/.test(r0) && r0 !== myCode && !store.get('ref')) store.set('ref', r0); } catch (e) {}
    return Promise.all([loadOffer(), c.me ? loadMe() : null]);
  }).then(function () {
    render();
    // מי שהגיע מכפתור התחלה בדף הבית מתחיל את מבחן הדוגמא מיד, בלי מסך ביניים
    var go = false; try { go = new URLSearchParams(location.search).get('go') === '1'; } catch (e) {}
    try { if (!sessionStorage.getItem('to')) { sessionStorage.setItem('to', '1'); ev('test_open', go ? 'go' : ''); } } catch (e) {}
    if (go && !me && !location.hash && !store.get('sampleScore')) acts.startSample();
    var h = location.hash;
    if (h === '#pay' && !me && cfg.sales) acts.pay(); else if (h === '#resume' && !me) acts.resume();
    if (h) try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }).catch(function () { app.innerHTML = '<p class="err">לא הצלחנו לטעון את הדף. רעננו ונסו שוב.</p>'; });
})();
