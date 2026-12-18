// מוכנים: שרת. מבחן דוגמא חינמי, מסלול מלא בתשלום חד-פעמי, סימולציות, תרגול ומעקב התקדמות.
import { generate, rng, PASSAGES } from './gen.js';
import { ANALOGY_BANK as ANALOGIES, VOCAB_BANK as VOCAB, SENTENCES, READING, ENGLISH, ENG_CLOZE, ENG_LONG } from './verbal.js';

const enc = new TextEncoder();
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const fail = (status, code, message, field) => json({ code, message, field }, status);
const uid = (p) => p + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());

// הפרקים של הסימולציה, לפי סוגי המבחנים במערכת ההדגמה הרשמית של תיל לסמינרים, ובאותו סדר.
// מספר השאלות והזמן לכל פרק נקבעו על ידינו: תיל אינה מפרסמת אותם.
export const SECS = [
  { id: 'analog', name: 'הקבלות מילוליות', n: 15, min: 9 },
  { id: 'read', name: 'הבנה מילולית', n: 6, min: 9 },
  { id: 'series', name: 'סדרות חשבוניות', n: 18, min: 16 },
  { id: 'eng', name: 'הבנת הנקרא באנגלית', n: 6, min: 7 },
  { id: 'fig', name: 'לוגיקה צורנית', n: 18, min: 15 },
  { id: 'str', name: 'מחרוזות', n: 30, min: 4 },
  { id: 'logic', name: 'שאלות היגיון', n: 14, min: 18 },
  { id: 'math', name: 'ידע כמותי', n: 20, min: 30 },
  // סוגים נוספים, לתרגול בלבד: אינם במערכת ההדגמה לסמינרים, אך מופיעים בדוגמאות הכלליות של תיל או בערכות ההכנה
  { id: 'vocab', name: 'אוצר מילים', n: 10, min: 5, extra: true },
  { id: 'chart', name: 'הסקה מתרשים', n: 9, min: 10, extra: true },
  { id: 'speed', name: 'זריזות ודיוק', n: 10, min: 4, extra: true },
  { id: 'tech', name: 'הבנה טכנית', n: 10, min: 8, extra: true },
];
const MAIN = SECS.filter((x) => !x.extra);
const SIMS = 3, SAMPLE_PER_SEC = 2;
const price = (env) => Number(env.PRICE) || 180;
const accessDays = (env) => Number(env.ACCESS_DAYS) || 90;
const refNeed = (env) => Number(env.REF_NEED) || 3, refOff = (env) => Number(env.REF_OFF) || 30, friendOff = (env) => Number(env.FRIEND_OFF) || 10;
const isCode = (c) => /^[0-9a-f]{8}$/.test(c);
// המחיר האישי: הנחה למי ששלושה חברים סיימו מבחן דוגמא דרך הקישור שלו, והנחה למי שהגיע מקישור של חבר
async function offer(env, vid, ref) {
  vid = String(vid || ''); ref = String(ref || '');
  const code = vid.slice(0, 8), base = price(env);
  let count = 0, friend = false;
  if (isCode(code)) count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM refs WHERE code = ?').bind(code).first()).n;
  if (isCode(ref) && ref !== code) friend = !!(await env.DB.prepare("SELECT 1 AS x FROM events WHERE name = 'sample_done' AND vid >= ? AND vid < ? LIMIT 1").bind(ref, ref + 'g').first()) || !!(await env.DB.prepare('SELECT 1 AS x FROM orders WHERE ref_code = ? LIMIT 1').bind(ref).first());
  const earned = count >= refNeed(env);
  return { base, price: base - (earned ? refOff(env) : 0) - (friend ? friendOff(env) : 0), count: Math.min(count, refNeed(env)), need: refNeed(env), off: refOff(env), friendOff: friendOff(env), earned, friend };
}
// ---- שיתוף תמורת גישה ----
// שלב ראשון: ארבע לחיצות שיתוף פותחות את סימולציה 1 במכשיר. שלב שני: ארבע חברות שפתחו את הקישור האישי ממכשיר אחר פותחות את כל המסלול.
const SHARE_NEED = 4, FRIEND_NEED = 4;
const isVid = (v) => /^[0-9a-f]{16,40}$/.test(v);
const freeCap = (env) => { const n = parseInt(env.FREE_CAP, 10); return Number.isFinite(n) && n >= 0 ? n : 30; };
async function shareState(env, vid) {
  const code = vid.slice(0, 8), now = Date.now();
  const [row, fr, used] = await Promise.all([
    env.DB.prepare('SELECT steps, sim_at, full_at FROM shares WHERE vid = ?').bind(vid).first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM ref_opens WHERE code = ?').bind(code).first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM shares WHERE full_at IS NOT NULL').first(),
  ]);
  let fullAt = row && row.full_at;
  if (!fullAt && fr.n >= FRIEND_NEED && used.n < freeCap(env)) { // החברה הרביעית נכנסה: כל המסלול נפתח לבד, כל עוד תקרת הניסוי לא התמלאה
    fullAt = new Date(now).toISOString();
    await env.DB.prepare('INSERT INTO shares (vid, code, steps, full_at, created_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(vid) DO UPDATE SET full_at = excluded.full_at').bind(vid, code, fullAt, fullAt).run();
    track(env, 'free_full_open', vid, fr.n);
  }
  const expires = fullAt ? new Date(Date.parse(fullAt) + accessDays(env) * 864e5).toISOString() : null, full = !!fullAt && Date.parse(expires) > now;
  return { steps: Math.min(row ? row.steps : 0, SHARE_NEED), need: SHARE_NEED, sim: !!(row && row.sim_at), full, friends: Math.min(fr.n, FRIEND_NEED), friendNeed: FRIEND_NEED, capOpen: full || (!fullAt && used.n < freeCap(env)), expires: full ? expires : null };
}
// גישה חינמית לפי מזהה המכשיר, בלי תשלום ובלי מייל
async function freeAccess(req, env) {
  const vid = req.headers.get('x-vid') || '';
  if (!isVid(vid)) return null;
  const st = await shareState(env, vid);
  if (!st.sim && !st.full) return null;
  return { free: st.full ? 'full' : 'sim', id: 'f:' + vid, vid, name: '', expires_at: st.expires, ref_code: vid.slice(0, 8) };
}
const LOCKED = () => fail(403, 'locked', 'החלק הזה נפתח כש-4 חברות נכנסות מהקישור שלך, או ברכישת המסלול המלא.');
const salesOpen = (env) => String(env.SALES_OPEN || '0') === '1';
const paymentsReady = (env) => /^https?:\/\/\S+$/.test((env.MAKE_WEBHOOK_URL || '').trim());

// מאגר הבנה מילולית: קטעי קריאה וקטעי הסקה, לסירוגין
const READ_BANK = []; for (let i = 0; i < Math.max(READING.length, PASSAGES.length); i++) { if (READING[i]) READ_BANK.push(READING[i]); if (PASSAGES[i]) READ_BANK.push(['', PASSAGES[i][0], PASSAGES[i][1], PASSAGES[i][2], PASSAGES[i][3]]); }
// אנגלית, כמו בהדגמה: קודם השלמת משפטים ואחריה קטע. במבחן הדוגמא: השלמה אחת וקטע אחד; בכל סימולציה: שלוש השלמות ושלושה קטעים
const ENG_BANK = [ENG_CLOZE[0], ENG_LONG[0]];
{ const c = ENG_CLOZE.slice(1), p = [ENG_LONG[1], ...ENGLISH]; for (let i = 0; i < 3; i++) ENG_BANK.push(c[i * 3], c[i * 3 + 1], p[i * 3], c[i * 3 + 2], p[i * 3 + 1], p[i * 3 + 2]); ENG_BANK.push(...p.slice(9)); }
const dash = (x) => x.replace(' : ', ' - ');
const mix = (r, correct, wrongs) => { const all = r.shuffle([{ v: correct, ok: true }, ...wrongs.map((v) => ({ v }))]); return { opts: all.map((x) => x.v), a: all.findIndex((x) => x.ok) }; };
const BUILD = {
  word: (it, r) => ({ sec: 'analog', q: 'בחרו את הזוג שהקשר בין שתי מילותיו זהה לקשר שבזוג הזה:', big: dash(it[0]), ...mix(r, dash(it[1]), it[2].slice(0, 3).map(dash)), exp: `הקשר: ${it[3]} כך גם ב"${dash(it[1])}".` }),
  sent: (it, r) => ({ sec: 'analog', q: 'איזה משפט מקביל למשפט הזה? סדר החלקים במשפט אינו משנה.', txt: it[0], ...mix(r, it[1], it[2]), exp: `הקשר בין חלקי המשפט: ${it[3]}` }),
  vocab: (it, r) => ({ sec: 'vocab', q: 'מה הפירוש הקרוב ביותר למילה?', big: it[0], ...mix(r, it[1], it[2]), exp: `"${it[0]}" פירושה: ${it[1]}.` }),
  read: (it, r) => ({ sec: 'read', q: it[1], txt: it[0] || undefined, ...mix(r, it[2], it[3]), exp: it[4] }),
  eng: (it, r) => ({ sec: 'eng', q: it[1], txt: it[0], en: true, ...mix(r, it[2], it[3]), exp: it[4] }),
};
// פריטים ממאגר כתוב: לפי מיקום קבוע (דוגמא וסימולציות), או באקראי (תרגול)
const take = (bank, n, r, offset) => (offset == null ? r.shuffle(bank).slice(0, n) : bank.slice(offset, offset + n));
// sim: 0 למבחן הדוגמא, 1 עד 3 לסימולציות, null לתרגול
function sectionQs(sec, n, seed, sim) {
  const r = rng(seed + ':' + sec), s0 = SECS.find((x) => x.id === sec), off = (per, first) => (sim == null ? null : sim === 0 ? 0 : first + (sim - 1) * per);
  if (sec === 'analog') { const nw = sim === 0 ? 1 : Math.round((n * 2) / 3), ns = n - nw, pw = Math.round((s0.n * 2) / 3), ps = s0.n - pw;
    return [...take(ANALOGIES, nw, r, off(pw, 1)).map((it) => BUILD.word(it, r)), ...take(SENTENCES, ns, r, off(ps, 1)).map((it) => BUILD.sent(it, r))]; }
  if (sec === 'vocab') return take(VOCAB, n, r, null).map((it) => BUILD.vocab(it, r));
  if (sec === 'read') return take(READ_BANK, n, r, off(s0.n, SAMPLE_PER_SEC)).map((it) => BUILD.read(it, r));
  if (sec === 'eng') return take(ENG_BANK, n, r, off(s0.n, SAMPLE_PER_SEC)).map((it) => BUILD.eng(it, r));
  return generate(sec, n, seed);
}
const sampleTest = () => MAIN.map((s) => ({ id: s.id, name: s.name, qs: sectionQs(s.id, SAMPLE_PER_SEC, 'sample', 0) }));
const simTest = (n) => MAIN.map((s) => ({ id: s.id, name: s.name, min: s.min, qs: sectionQs(s.id, s.n, 'sim' + n, n) }));

function cookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const setCookie = (token, maxAge) => `tk=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
async function limited(env, key, max, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('DELETE FROM attempts WHERE ts < ?').bind(now - 86400).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND ts > ?').bind(key, now - windowSec).first();
  if (r.n >= max) return true;
  await env.DB.prepare('INSERT INTO attempts (key, ts) VALUES (?, ?)').bind(key, now).run();
  return false;
}
const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);
function normPhone(v) {
  let p = String(v || '').replace(/[^\d+]/g, '');
  if (p.startsWith('+972')) p = '0' + p.slice(4); else if (p.startsWith('972')) p = '0' + p.slice(3);
  return /^0\d{8,9}$/.test(p) ? p : '';
}
// גישה למסלול המלא: לפי העוגייה, ורק להזמנה ששולמה ושלא פג תוקפה
async function access(req, env) {
  const token = cookie(req, 'tk');
  if (!token || !/^[0-9a-f]{40}$/.test(token)) return null;
  const o = await env.DB.prepare("SELECT id, name, email, status, expires_at, ref_code FROM orders WHERE token_hash = ? AND status IN ('PAID', 'DEMO')").bind(await sha(token)).first();
  if (!o || !o.expires_at || o.expires_at < new Date().toISOString()) return null;
  return o;
}
const track = (env, name, vid, extra) => env.DB.prepare('INSERT INTO events (name, vid, day, extra, ts) VALUES (?, ?, ?, ?, ?)').bind(name, String(vid || '').slice(0, 40), today(), String(extra || '').slice(0, 60), Date.now()).run().catch(() => {});

async function sendMail(env, to, subject, html) {
  const key = (env.RESEND_API_KEY || '').trim();
  if (!key) return { ok: false, error: 'חסר מפתח Resend.' };
  const from = (env.MAIL_FROM || 'מוכנים <no-reply@clearwise.me>').trim();
  try {
    const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html, ...(validEmail((env.ADMIN_EMAIL || '').trim()) ? { reply_to: env.ADMIN_EMAIL.trim() } : {}) }) });
    if (!res.ok) { const t = (await res.text()).slice(0, 300); console.log('mail failed', res.status, t); return { ok: false, error: res.status + ' ' + t }; }
    return { ok: true };
  } catch (e) { console.log('mail error', String(e)); return { ok: false, error: String(e) }; }
}
const mailShell = (inner) => `<div dir="rtl" style="font-family:Arial,sans-serif;background:#f4f6fb;padding:24px"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px;color:#1b2440">
<div style="font-size:22px;font-weight:bold">◎ מוכנים</div>${inner}<p style="color:#6b7391;font-size:13px;margin-top:24px">מוכנים · מבית Clearwise</p></div></div>`;

// פתיחת המסלול אחרי תשלום: יוצרים קישור גישה אישי, קובעים תוקף ושולחים במייל
// דיווח למערכת מנהל השיווק: מקור תנועה, סכום ומזהה הזמנה בלבד. בלי מידע אישי. כישלון בדיווח אינו משפיע על האתר או על התשלום.
const AMM = 'https://amm-pilot.onrender.com/api/ingest/event';
const srcClean = (v) => String(v || '').replace(/[^\w\u0590-\u05FF .\-]/g, '').slice(0, 80);
const srcOf = (x) => ({ utm_source: srcClean(x && x.utm_source), utm_medium: srcClean(x && x.utm_medium), utm_campaign: srcClean(x && x.utm_campaign), click: ['gclid', 'fbclid'].includes(x && x.click) ? x.click : '' });
function ammReport(env, ctx, data) {
  try {
    const secret = (env.AMM_INGEST_SECRET || '').trim();
    if (!secret || !ctx) return;
    ctx.waitUntil(fetch((env.AMM_URL || AMM).trim(), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` }, body: JSON.stringify({ product: 'מוכנים', ...data }), signal: AbortSignal.timeout(10000) }).catch(() => {}));
  } catch (e) {}
}
async function openAccess(env, ctx, origin, orderId, status, ref) {
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
  if (!o) return null;
  const token = uid('') + uid(''), exp = new Date(Date.now() + accessDays(env) * 864e5).toISOString();
  const r = await env.DB.prepare("UPDATE orders SET status = ?, token_hash = ?, provider_ref = ?, paid_at = ?, expires_at = ? WHERE id = ? AND status = 'PENDING'")
    .bind(status, await sha(token), String(ref || '').slice(0, 80), new Date().toISOString(), exp, orderId).run();
  if (!r.meta.changes) return null;
  await env.DB.prepare('UPDATE orders SET link_token = ? WHERE id = ?').bind(token, orderId).run();
  track(env, 'paid', o.vid, status);
  if (status === 'PAID' && ref !== 'manual') ammReport(env, ctx, { kind: 'purchase', amount: String(o.amount), id: o.id, at: new Date().toISOString(), ...srcOf(o) }); // רק אחרי אישור גראו, ופעם אחת להזמנה
  const link = origin + '/a/' + token;
  const mail = sendMail(env, o.email, 'המסלול המלא שלך נפתח', mailShell(`<h2 style="margin:18px 0 8px">התשלום התקבל, המסלול המלא פתוח</h2>
<p>שלום ${esc(o.name)},</p><p>סכום: ${o.amount} ש"ח · אסמכתה: ${esc(String(ref || o.id))} · תוקף הגישה: ${accessDays(env)} ימים.</p>
<p><a href="${link}" style="display:inline-block;background:#e4572e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">כניסה למסלול המלא</a></p>
<p style="font-size:13px;color:#6b7391">זה קישור אישי. שמרו את המייל הזה כדי לחזור למסלול מכל מכשיר.</p>`));
  const admin = (env.ADMIN_EMAIL || '').trim();
  const note = admin ? sendMail(env, admin, 'רכישה חדשה במוכנים', mailShell(`<p>${esc(o.name)} · ${esc(o.email)} · ${esc(o.phone)} · ${o.amount} ש"ח · ${status}</p>`)) : null;
  if (ctx) ctx.waitUntil(Promise.all([mail, note]));
  return token;
}

const routes = {
  async 'GET /api/config'(req, env) {
    const me = await access(req, env);
    return json({ price: price(env), accessDays: accessDays(env), sims: SIMS, sales: salesOpen(env), demo: !paymentsReady(env), secs: SECS, me: me ? { name: me.name, expires: me.expires_at, ref: me.ref_code } : null });
  },
  async 'GET /api/sample'() { return json({ secs: sampleTest() }, 200, { 'cache-control': 'public, max-age=3600' }); },
  async 'POST /api/event'(req, env, body, ip) {
    const name = String(body.name || '');
    if (!['visit', 'sample_start', 'sample_check', 'sample_done', 'paywall_view', 'checkout_open', 'share_click', 'ref_open', 'cta_click', 'demo_answer', 'test_open', 'offer_seen', 'parent_open'].includes(name)) return json({ ok: false });
    if (await limited(env, 'ev:' + ip, 120, 3600)) return json({ ok: true });
    await track(env, name, body.vid, body.extra);
    // חבר שסיים מבחן דוגמא דרך קישור אישי נספר פעם אחת לבעל הקישור
    const ref = String(body.ref || ''), vid = String(body.vid || '');
    if (name === 'sample_done' && isCode(ref) && vid.length >= 16 && ref !== vid.slice(0, 8) && !(await limited(env, 'ref:' + ip, 10, 86400)))
      await env.DB.prepare('INSERT OR IGNORE INTO refs (code, friend_vid, ts) VALUES (?, ?, ?)').bind(ref, vid.slice(0, 40), Date.now()).run();
    // חברה שפתחה קישור אישי ממכשיר אחר נספרת פעם אחת לבעלת הקישור (עד 10 ספירות ביום מאותה רשת)
    const code = name === 'ref_open' ? (isCode(String(body.extra || '')) ? String(body.extra) : ref) : '';
    if (isCode(code) && isVid(vid) && code !== vid.slice(0, 8) && !(await env.DB.prepare('SELECT 1 AS x FROM ref_opens WHERE code = ? AND friend_vid = ?').bind(code, vid).first()) && !(await limited(env, 'ro:' + ip, 10, 86400)))
      await env.DB.prepare('INSERT OR IGNORE INTO ref_opens (code, friend_vid, ts) VALUES (?, ?, ?)').bind(code, vid, Date.now()).run();
    return json({ ok: true });
  },
  async 'GET /api/share'(req, env) {
    const vid = new URL(req.url).searchParams.get('vid') || '';
    if (!isVid(vid)) return json({ steps: 0, need: SHARE_NEED, sim: false, full: false, friends: 0, friendNeed: FRIEND_NEED, capOpen: true, expires: null });
    return json(await shareState(env, vid));
  },
  // כל לחיצה על כפתור שיתוף היא צעד אחד. הספירה נשמרת בשרת לפי מזהה המכשיר, ולכן רענון אינו מאפס אותה.
  async 'POST /api/share/step'(req, env, body, ip) {
    const vid = String(body.vid || '');
    if (!isVid(vid)) return fail(400, 'bad_vid', 'משהו השתבש. רעננו את הדף ונסו שוב.');
    if (await limited(env, 'sh:' + ip, 60, 3600)) return json(await shareState(env, vid));
    const now = new Date().toISOString();
    await env.DB.prepare('INSERT INTO shares (vid, code, steps, created_at) VALUES (?, ?, 0, ?) ON CONFLICT(vid) DO NOTHING').bind(vid, vid.slice(0, 8), now).run();
    const r = await env.DB.prepare('UPDATE shares SET steps = steps + 1 WHERE vid = ? AND steps < ? RETURNING steps').bind(vid, SHARE_NEED).first();
    if (r) {
      await track(env, 'share_step', vid, r.steps);
      if (r.steps >= SHARE_NEED) { await env.DB.prepare('UPDATE shares SET sim_at = ? WHERE vid = ? AND sim_at IS NULL').bind(now, vid).run(); await track(env, 'free_sim_open', vid); }
    }
    return json(await shareState(env, vid));
  },
  // רשות בלבד: מייל עם קישור שפותח את אותה גישה חינמית במכשיר נוסף
  async 'POST /api/share/mail'(req, env, body, ip, me, ctx) {
    const vid = String(body.vid || ''), email = String(body.email || '').trim().toLowerCase();
    if (!isVid(vid)) return fail(400, 'bad_vid', 'משהו השתבש. רעננו את הדף ונסו שוב.');
    if (!validEmail(email)) return fail(400, 'bad_email', 'כתובת המייל לא תקינה.', 'email');
    if (await limited(env, 'shm:' + ip, 4, 3600)) return fail(429, 'rate_limited', 'יותר מדי ניסיונות. נסו שוב בעוד שעה.');
    const st = await shareState(env, vid);
    if (!st.sim && !st.full) return fail(403, 'locked', 'עוד אין גישה חינמית במכשיר הזה.');
    await env.DB.prepare('UPDATE shares SET email = ? WHERE vid = ?').bind(email, vid).run();
    const link = new URL(req.url).origin + '/test#d=' + vid;
    ctx.waitUntil(sendMail(env, email, 'הקישור שלך למוכנים, לפתיחה במכשיר נוסף', mailShell(`<h2 style="margin:18px 0 8px">הגישה שלך, גם במכשיר אחר</h2><p>פתחי את הקישור במכשיר שבו את רוצה להמשיך:</p><p><a href="${link}" style="display:inline-block;background:#e4572e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">פתיחה במכשיר הזה</a></p><p style="font-size:13px;color:#6b7391">זה קישור אישי. לא כדאי להעביר אותו הלאה.</p>`)));
    return json({ ok: true });
  },
  async 'GET /api/offer'(req, env) {
    const q = new URL(req.url).searchParams;
    return json(await offer(env, q.get('vid'), q.get('ref')));
  },
  async 'POST /api/checkout'(req, env, body, ip, me, ctx) {
    const name = String(body.name || '').trim().slice(0, 60), email = String(body.email || '').trim().toLowerCase(), phone = normPhone(body.phone);
    if (!salesOpen(env)) return fail(503, 'sales_closed', 'המסלול המלא סגור כרגע לרכישה.');
    if (name.length < 2) return fail(400, 'bad_name', 'חסר שם מלא.', 'name');
    if (!validEmail(email)) return fail(400, 'bad_email', 'כתובת המייל לא תקינה. לשם נשלח קישור הגישה.', 'email');
    if (!phone) return fail(400, 'bad_phone', 'מספר הטלפון לא תקין.', 'phone');
    if (body.terms !== true) return fail(400, 'bad_terms', 'צריך לאשר את התקנון.', 'terms');
    if (await limited(env, 'pay:' + ip, 10, 3600)) return fail(429, 'rate_limited', 'יותר מדי ניסיונות. נסו שוב בעוד שעה.');
    const origin = new URL(req.url).origin, id = uid('o'), returnKey = uid('') + uid(''), amount = (await offer(env, body.vid, body.ref)).price;
    await env.DB.prepare('INSERT INTO orders (id, name, email, phone, amount, return_key, vid, ref_by, ref_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, name, email, phone, amount, returnKey, String(body.vid || '').slice(0, 40), String(body.ref || '').slice(0, 12), uid('').slice(0, 8), new Date().toISOString()).run();
    track(env, 'checkout_open', body.vid);
    const src = srcOf(body);
    try { await env.DB.prepare('UPDATE orders SET utm_source = ?, utm_medium = ?, utm_campaign = ?, click = ? WHERE id = ?').bind(src.utm_source, src.utm_medium, src.utm_campaign, src.click, id).run(); } catch (e) { console.log('src save', String(e)); }
    if (paymentsReady(env)) ammReport(env, ctx, { kind: 'checkout', amount: String(amount), id, ...src });
    if (!paymentsReady(env)) { // מצב הדגמה: התשלום עדיין לא מחובר, נפתחת גישה בלי חיוב
      await openAccess(env, ctx, origin, id, 'DEMO', 'demo');
      return json({ url: origin + '/paid/' + returnKey, demo: true });
    }
    let text = '', status = 0;
    try {
      const res = await fetch(env.MAKE_WEBHOOK_URL.trim(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        secret: (env.MAKE_SECRET || '').trim(), orderId: id, tool: 'muchanim', product: 'מוכנים: המסלול המלא להכנה למבחני מיון',
        amount, currency: 'ILS', fullName: name, phone, email,
        successUrl: origin + '/paid/' + returnKey, cancelUrl: origin + '/test#pay',
        notifyUrl: origin + '/api/payments/webhook/' + (env.PAYMENT_HOOK_SECRET || '').trim(),
      }) });
      status = res.status; text = await res.text();
    } catch (e) { console.log('make error', String(e)); }
    let url = '';
    try { const x = JSON.parse(text); url = typeof x === 'string' ? x : x.url || x.paymentUrl || x.link || (x.data && x.data.url) || ''; } catch (e) { url = text; }
    url = String(url || '').trim().replace(/^"+|"+$/g, '');
    if (!/^https?:\/\/\S+$/.test(url)) {
      console.log('make no url', status, text.slice(0, 200));
      const admin = (env.ADMIN_EMAIL || '').trim();
      if (admin && ctx) ctx.waitUntil(sendMail(env, admin, 'תקלה: דף התשלום לא נפתח במוכנים', mailShell(`<p>הזמנה ${id}, ${esc(email)}. תגובת Make: ${status} ${esc(text.slice(0, 200))}</p>`)));
      return fail(502, 'pay_failed', 'לא הצלחנו לפתוח את דף התשלום. לא חויבתם. נסו שוב בעוד רגע.');
    }
    return json({ url });
  },
  async 'POST /api/resume'(req, env, body, ip, me, ctx) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!validEmail(email)) return fail(400, 'bad_email', 'כתובת המייל לא תקינה.', 'email');
    if (await limited(env, 'res:' + ip, 5, 3600)) return fail(429, 'rate_limited', 'יותר מדי ניסיונות. נסו שוב בעוד שעה.');
    const o = await env.DB.prepare("SELECT name, link_token FROM orders WHERE email = ? AND status IN ('PAID', 'DEMO') AND expires_at > ? ORDER BY paid_at DESC").bind(email, new Date().toISOString()).first();
    if (o && o.link_token) ctx.waitUntil(sendMail(env, email, 'קישור הכניסה שלך למסלול המלא', mailShell(`<p>שלום ${esc(o.name)},</p><p><a href="${new URL(req.url).origin}/a/${o.link_token}">כניסה למסלול המלא</a></p>`)));
    return json({ ok: true });
  },
  async 'GET /api/me'(req, env, body, ip, me) {
    const res = await env.DB.prepare('SELECT kind, n, sec, score, total, by_sec, created_at FROM results WHERE order_id = ? ORDER BY created_at DESC LIMIT 60').bind(me.id).all();
    return json({ name: me.name, expires: me.expires_at, ref: me.ref_code, free: me.free || '', results: res.results.map((x) => ({ ...x, by_sec: JSON.parse(x.by_sec || '{}') })) });
  },
  async 'GET /api/sim'(req, env, body, ip, me) {
    const n = Number(new URL(req.url).searchParams.get('n'));
    if (!(n >= 1 && n <= SIMS)) return fail(400, 'bad_n', 'סימולציה לא קיימת.');
    if (me.free === 'sim' && n !== 1) return LOCKED();
    track(env, 'sim_start', me.id, n);
    return json({ n, secs: simTest(n) });
  },
  async 'GET /api/practice'(req, env, body, ip, me) {
    const sec = new URL(req.url).searchParams.get('sec'), s = SECS.find((x) => x.id === sec);
    if (!s) return fail(400, 'bad_sec', 'פרק לא קיים.');
    if (me.free === 'sim') return LOCKED();
    return json({ secs: [{ id: s.id, name: s.name, qs: sectionQs(sec, sec === 'str' ? 20 : sec === 'eng' || sec === 'read' ? 6 : 10, 'p' + crypto.randomUUID(), null) }] });
  },
  async 'POST /api/result'(req, env, body, ip, me) {
    const kind = body.kind === 'sim' ? 'sim' : 'practice', score = Math.round(Number(body.score)) || 0, total = Math.round(Number(body.total)) || 0;
    if (total < 1 || total > 200 || score < 0 || score > total) return fail(400, 'bad_result', 'תוצאה לא תקינה.');
    const by = {};
    for (const s of SECS) { const v = body.by_sec && body.by_sec[s.id]; if (v && v.total > 0) by[s.id] = { score: Math.round(v.score) || 0, total: Math.round(v.total) || 0 }; }
    await env.DB.prepare('INSERT INTO results (id, order_id, kind, n, sec, score, total, by_sec, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('r'), me.id, kind, Math.round(Number(body.n)) || 0, String(body.sec || '').slice(0, 10), score, total, JSON.stringify(by), new Date().toISOString()).run();
    if (kind === 'sim') track(env, 'sim_done', me.id, body.n);
    return json({ ok: true });
  },
  async 'POST /api/logout'() { return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) }); },
  async 'POST /api/admin'(req, env, body, ip, me, ctx) {
    const key = (env.ADMIN_KEY || '').trim();
    if (await limited(env, 'adm:' + ip, 20, 3600)) return fail(429, 'rate_limited', 'יותר מדי ניסיונות.');
    if (!key || key.length < 8 || (await sha('k:' + String(body.key || ''))) !== (await sha('k:' + key))) return fail(401, 'unauthorized', 'קוד הניהול שגוי.');
    const origin = new URL(req.url).origin;
    if (body.action === 'open' && body.id) { const t = await openAccess(env, ctx, origin, String(body.id), 'PAID', 'manual'); return json({ ok: !!t }); }
    if (body.action === 'testmail') return json(await sendMail(env, (env.ADMIN_EMAIL || '').trim(), 'מייל בדיקה ממוכנים', mailShell('<p>המיילים עובדים.</p>')));
    const since = Date.now() - 30 * 864e5;
    const [ev, orders, sums, shr, perRef] = await Promise.all([
      env.DB.prepare('SELECT name, COUNT(DISTINCT vid) AS people, COUNT(*) AS n FROM events WHERE ts > ? GROUP BY name').bind(since).all(),
      env.DB.prepare('SELECT id, name, email, phone, amount, status, ref_by, created_at, paid_at, expires_at FROM orders ORDER BY created_at DESC LIMIT 100').all(),
      env.DB.prepare("SELECT COUNT(*) AS opened, SUM(status = 'PAID') AS paid, SUM(status = 'DEMO') AS demo, COALESCE(SUM(CASE WHEN status = 'PAID' THEN amount END), 0) AS income, SUM(status IN ('PAID','DEMO') AND ref_by != '') AS via_ref FROM orders").first(),
      env.DB.prepare('SELECT COALESCE(SUM(steps > 0), 0) AS sharers, COALESCE(SUM(sim_at IS NOT NULL), 0) AS free_sim, COALESCE(SUM(full_at IS NOT NULL), 0) AS free_full FROM shares').first(),
      env.DB.prepare('SELECT code, COUNT(*) AS friends FROM ref_opens GROUP BY code ORDER BY friends DESC, code LIMIT 50').all(),
    ]);
    return json({ events: ev.results, orders: orders.results, sums, share: { ...shr, cap: freeCap(env), perRef: perRef.results }, price: price(env), paymentsReady: paymentsReady(env), mailReady: !!(env.RESEND_API_KEY || '').trim() });
  },
};

const sameSecret = async (a, b) => !!a && !!b && (await sha('k:' + a)) === (await sha('k:' + String(b).trim()));
async function paymentWebhook(req, env, url, ctx) {
  const pathSecret = url.pathname.split('/')[4] || '';
  const raw = await req.text();
  let body = {};
  try { body = JSON.parse(raw); } catch (e) { body = Object.fromEntries(new URLSearchParams(raw)); }
  const flat = {};
  (function walk(o, pre) { if (o && typeof o === 'object') for (const k in o) walk(o[k], pre ? pre + '[' + k + ']' : k); else flat[pre] = String(o == null ? '' : o); })(body, '');
  const pick = (re) => { for (const k in flat) if (re.test(k)) return flat[k]; return ''; };
  const orderId = pick(/^orderId$/) || pick(/(^|\[)cField1\]?$/) || pick(/customField1\]?$/);
  const statusCode = pick(/(^|\[)statusCode\]?$/), status = pick(/^status$/) || pick(/^data\[status\]$/);
  const sum = pick(/(^|\[)sum\]?$/) || pick(/(^|\[)amount\]?$/);
  const txn = pick(/(^|\[)transactionId\]?$/) || pick(/asmachta\]?$/) || 'grow';
  const given = pathSecret || req.headers.get('x-cw-secret') || pick(/^secret$/);
  const okSecret = (await sameSecret(given, env.PAYMENT_HOOK_SECRET)) || (await sameSecret(given, env.MAKE_SECRET));
  const p = orderId ? await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first() : null;
  if (!p || !okSecret || (sum && Math.abs(Number(sum) - p.amount) > 0.011)) return json({ ok: false }, 401);
  const paid = statusCode ? statusCode === '2' : !status || /^(paid|success|approved|ok|1|true|שולם)$/i.test(status);
  if (!paid) return json({ ok: true, paid: false });
  await openAccess(env, ctx, url.origin, p.id, 'PAID', txn); // אישור כפול אינו פותח פעמיים: העדכון חל רק על הזמנה ממתינה
  return json({ ok: true, paid: true });
}
const page = (title, text, next, label, wait, headers = {}) => new Response('<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1">' + (wait ? '<meta http-equiv="refresh" content="' + wait + ';url=' + next + '">' : '') + '<title>' + title + '</title></head><body style="font-family:Heebo,system-ui,Arial,sans-serif;background:#f4f6fb;color:#1b2440;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center;padding:24px;max-width:420px"><h1 style="font-size:26px">' + title + '</h1><p style="font-size:17px;line-height:1.6">' + text + '</p><p><a href="' + next + '" style="color:#e4572e;font-weight:700">' + label + '</a></p></div></body></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers } });
// חוזרים לכאן מדף התשלום. החזרה עצמה אינה הוכחת תשלום: ממתינים לאישור מחברת הסליקה.
async function paidPage(env, url) {
  const key = url.pathname.split('/')[2] || '', n = Math.max(0, Number(url.searchParams.get('n')) || 0);
  const p = /^[0-9a-f]{40}$/.test(key) ? await env.DB.prepare('SELECT status, link_token FROM orders WHERE return_key = ?').bind(key).first() : null;
  if (p && (p.status === 'PAID' || p.status === 'DEMO') && p.link_token) return page('התשלום התקבל', 'המסלול המלא נפתח. קישור הגישה נשלח גם למייל.', '/test#home', 'אם הדף לא מתקדם, לחצו כאן', 2, { 'set-cookie': setCookie(p.link_token, 120 * 86400) });
  if (!p || n >= 12) return page('התשלום עדיין לא אושר', 'אם חויבתם, האישור יגיע תוך כמה דקות וקישור הגישה יישלח למייל. אם לא, אפשר לנסות שוב.', '/test#pay', 'חזרה', 0);
  return page('מאשרים את התשלום', 'זה לוקח כמה שניות. אין צורך לעשות דבר.', '/paid/' + key + '?n=' + (n + 1), 'אם הדף לא מתקדם, לחצו כאן', 3);
}
async function linkPage(env, url) {
  const token = url.pathname.split('/')[2] || '';
  const o = /^[0-9a-f]{40}$/.test(token) ? await env.DB.prepare("SELECT expires_at FROM orders WHERE token_hash = ? AND status IN ('PAID', 'DEMO')").bind(await sha(token)).first() : null;
  if (!o) return page('הקישור לא תקין', 'בדקו שהעתקתם את הקישור במלואו מהמייל.', '/', 'לדף הבית', 0);
  if (o.expires_at < new Date().toISOString()) return page('תוקף הגישה הסתיים', 'אפשר לרכוש את המסלול מחדש.', '/test#pay', 'למסלול המלא', 0);
  return page('נכנסים למסלול', 'רגע אחד.', '/test#home', 'כניסה', 1, { 'set-cookie': setCookie(token, 120 * 86400) });
}

const PUBLIC = new Set(['GET /api/config', 'GET /api/offer', 'GET /api/sample', 'POST /api/event', 'POST /api/checkout', 'POST /api/resume', 'POST /api/logout', 'POST /api/admin', 'GET /api/share', 'POST /api/share/step', 'POST /api/share/mail']);

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (req.method === 'POST' && url.pathname.startsWith('/api/payments/webhook')) return await paymentWebhook(req, env, url, ctx);
      if (req.method === 'GET' && url.pathname.startsWith('/paid/')) return await paidPage(env, url);
      if (req.method === 'GET' && url.pathname.startsWith('/a/')) return await linkPage(env, url);
    } catch (e) { console.log('page error', (e && e.stack) || e); return fail(500, 'unavailable', 'משהו השתבש.'); }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const key = req.method + ' ' + url.pathname, handler = routes[key];
    if (!handler) return fail(404, 'not_found', 'לא נמצא.');
    if (req.method === 'POST') {
      const origin = req.headers.get('origin');
      if (origin && new URL(origin).host !== url.host) return fail(403, 'forbidden', 'מקור לא מורשה.');
    }
    try {
      let body = {};
      if (req.method === 'POST') { const t = await req.text(); if (t.length > 20000) return fail(413, 'too_large', 'הבקשה גדולה מדי.'); body = t ? JSON.parse(t) : {}; }
      const ip = req.headers.get('cf-connecting-ip') || 'local';
      let me = null;
      if (!PUBLIC.has(key)) { me = (await access(req, env)) || (await freeAccess(req, env)); if (!me) return fail(401, 'no_access', 'התוכן הזה שייך למסלול המלא.'); }
      return await handler(req, env, body, ip, me, ctx);
    } catch (e) { console.log('api error', key, (e && e.stack) || e); return fail(500, 'unavailable', 'משהו השתבש. נסו שוב בעוד רגע.'); }
  },
};
