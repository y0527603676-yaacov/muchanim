// מקור התנועה: נשמר בדפדפן ל-90 יום, ומדווח ביקור אחד למערכת מנהל השיווק. בלי מידע אישי, ובלי לעכב שום דבר באתר.
(function () {
  var KEY = 'amm_src', TTL = 90 * 864e5, F = ['utm_source', 'utm_medium', 'utm_campaign'];
  function clean(v) { return String(v || '').replace(/[^\w\u0590-\u05FF .\-]/g, '').slice(0, 80); }
  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || !s.at || Date.now() - Date.parse(s.at) > TTL) return null;
      return s;
    } catch (e) { return null; }
  }
  var src = read();
  try {
    var q = new URLSearchParams(location.search), n = { at: new Date().toISOString() }, any = false;
    F.forEach(function (k) { n[k] = clean(q.get(k)); if (n[k]) any = true; });
    // שומרים רק את סוג מזהה הקליק, אף פעם לא את הערך שלו
    n.click = q.has('gclid') ? 'gclid' : q.has('fbclid') ? 'fbclid' : '';
    if (n.click) any = true;
    if (n.click === 'gclid' && !n.utm_source) { n.utm_source = 'google'; if (!n.utm_medium) n.utm_medium = 'cpc'; }
    if (any) { src = n; localStorage.setItem(KEY, JSON.stringify(n)); }
  } catch (e) {}
  function fields() { var s = src || {}; return { utm_source: s.utm_source || '', utm_medium: s.utm_medium || '', utm_campaign: s.utm_campaign || '', click: s.click || '' }; }
  window.ammSrc = fields;
  try {
    if (location.hostname !== 'muchanim.clearwise.me' || sessionStorage.getItem('amm_v')) return;
    sessionStorage.setItem('amm_v', '1');
    var b = fields(); b.kind = 'visit'; b.product = 'מוכנים';
    b.id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    fetch('https://amm-pilot.onrender.com/api/ingest/visit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), keepalive: true }).catch(function () {});
  } catch (e) {}
})();
