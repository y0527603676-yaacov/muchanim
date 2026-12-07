// מחולל השאלות. כל שאלה נבנית מכלל ברור, כך שהתשובה הנכונה מחושבת ולא מוקלדת ביד.
// כל שאלה: { sec, q, fig?, opts[4], optFigs?, a (אינדקס התשובה הנכונה), exp }

export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.shuffle = (arr) => { const x = arr.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return f;
}

// בונה ארבע תשובות שונות זו מזו, מערבב, ומחזיר את מקום התשובה הנכונה
function pack(r, correct, wrongs, key = String) {
  const seen = new Set([key(correct)]), out = [];
  for (const w of wrongs) { const k = key(w); if (!seen.has(k)) { seen.add(k); out.push(w); } if (out.length === 3) break; }
  if (out.length < 3) return null;
  const all = r.shuffle([{ v: correct, ok: true }, ...out.map((v) => ({ v }))]);
  return { opts: all.map((x) => x.v), a: all.findIndex((x) => x.ok) };
}
const nf = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

// ---------- סדרות חשבוניות: בוחרים את שני המספרים הבאים ----------
function seriesQ(r) {
  const kinds = [
    () => { const s = r.int(2, 30), d = r.int(3, 12); return { f: (i) => s + d * i, exp: `בכל צעד מוסיפים ${d}.` }; },
    () => { const s = r.int(60, 120), d = r.int(3, 9); return { f: (i) => s - d * i, exp: `בכל צעד מחסירים ${d}.` }; },
    () => { const s = r.int(1, 4), m = r.pick([2, 3]); return { f: (i) => s * m ** i, exp: `כל מספר הוא המספר הקודם כפול ${m}.` }; },
    () => { const s = r.int(1, 12), d0 = r.int(1, 4); return { f: (i) => s + d0 * i + (i * (i - 1)) / 2, exp: `ההפרשים גדלים ב-1 בכל צעד: ${d0}, ${d0 + 1}, ${d0 + 2} וכן הלאה.` }; },
    () => { const s = r.int(1, 5); return { f: (i) => (s + i) ** 2, exp: `אלה ריבועים של מספרים עוקבים, החל מ-${s} בריבוע.` }; },
    () => { const a = r.int(1, 5), b = r.int(a + 1, 9); const v = [a, b]; for (let i = 2; i < 9; i++) v.push(v[i - 1] + v[i - 2]); return { f: (i) => v[i], exp: 'כל מספר הוא סכום שני המספרים שלפניו.' }; },
    () => { const s = r.int(5, 20), up = r.int(5, 11), dn = r.int(1, up - 2); return { f: (i) => s + Math.ceil(i / 2) * up - Math.floor(i / 2) * dn, exp: `לסירוגין: מוסיפים ${up} ואז מחסירים ${dn}.` }; },
    () => { const s1 = r.int(1, 9), d1 = r.int(2, 6), s2 = r.int(20, 50), d2 = r.int(2, 7); return { f: (i) => (i % 2 === 0 ? s1 + d1 * (i / 2) : s2 - d2 * ((i - 1) / 2)), exp: `שתי סדרות משולבות: במקומות האי-זוגיים מוסיפים ${d1}, ובמקומות הזוגיים מחסירים ${d2}.` }; },
    () => { const s = r.int(1, 4), add = r.int(1, 3); const v = [s]; for (let i = 1; i < 9; i++) v.push(v[i - 1] * 2 + add); return { f: (i) => v[i], exp: `כל מספר הוא המספר הקודם כפול 2 ועוד ${add}.` }; },
    () => { const s = r.int(2, 6), m = 2, sub = r.int(1, 3); const v = [s]; for (let i = 1; i < 9; i++) v.push(i % 2 ? v[i - 1] * m : v[i - 1] - sub); return { f: (i) => v[i], exp: `לסירוגין: כופלים ב-${m} ואז מחסירים ${sub}.` }; },
  ];
  for (;;) {
    const k = r.pick(kinds)(), n = r.int(5, 6);
    const shown = Array.from({ length: n }, (_, i) => k.f(i)), x = k.f(n), y = k.f(n + 1);
    if ([...shown, x, y].some((v) => v < 0 || v > 1500)) continue;
    const last = shown[n - 1], d = x - last || 1;
    const wrongs = r.shuffle([[x, x + d], [x + 1, y + 1], [x - 1, y - 1], [x, y + 1], [x, y - 1], [x + d, y + d], [last + 1, last + 2], [y, y + (y - x)], [x + 2, y + 2], [x - 2, y]]).filter((p) => p[0] >= 0 && p[1] >= 0);
    const p = pack(r, [x, y], wrongs, (v) => v.join(','));
    if (!p) continue;
    return { sec: 'series', q: 'מהם שני המספרים הבאים בסדרה?', big: shown.join('   ') + '   ?   ?', opts: p.opts.map((v) => v[0] + ' , ' + v[1]), a: p.a, exp: `${k.exp} לכן המספרים הבאים הם ${x} ו-${y}.` };
  }
}

// ---------- שאלות חשבון ----------
const NAMES_F = ['רותי', 'מיכל', 'שרה', 'נועה', 'תמר', 'יעל', 'אסתר', 'חנה'];
const NAMES_M = ['דני', 'יוסי', 'אבי', 'משה', 'אורי', 'נתן', 'איתן', 'גדי'];
function mathQ(r) {
  const T = [
    () => { const p = r.pick([10, 20, 25, 30, 40, 50, 75]), base = r.pick([80, 120, 160, 200, 240, 360, 400]); const c = (base * p) / 100; return { q: `כמה הם ${p}% מתוך ${base}?`, c, w: [c + 10, c - 10, base - c, c * 2, c / 2, p], exp: `${p}% הם ${p}/100. ${base} × ${p} ÷ 100 = ${nf(c)}.` }; },
    () => { const p = r.pick([10, 20, 25, 30, 40]), base = r.pick([80, 120, 160, 200, 240, 300, 400]); const c = base - (base * p) / 100; return { q: `חולצה עולה ${base} שקלים. במבצע המחיר יורד ב-${p}%. מה המחיר במבצע?`, c, w: [(base * p) / 100, base - p, c + 10, c - 10, base + (base * p) / 100], exp: `ההנחה היא ${nf((base * p) / 100)} שקלים (${p}% מ-${base}). ${base} פחות ${nf((base * p) / 100)} = ${nf(c)}.` }; },
    () => { const p = r.pick([10, 20, 25, 50]), c = r.pick([80, 120, 200, 240, 400]); const after = c + (c * p) / 100; return { q: `מחיר מוצר עלה ב-${p}% וכעת הוא ${nf(after)} שקלים. מה היה המחיר לפני העלייה?`, c, w: [after - p, nf(after - (after * p) / 100) * 1, c + 10, c - 10, after - 10], exp: `המחיר החדש הוא ${100 + p}% מהמחיר הישן. ${nf(after)} ÷ ${(100 + p) / 100} = ${c}.` }; },
    () => { const a = r.int(1, 4), b = r.int(a + 1, 6), u = r.pick([10, 12, 20, 30]); const tot = (a + b) * u, c = b * u; return { q: `${r.pick(NAMES_F)} ו${r.pick(NAMES_M)} חילקו ביניהם ${tot} שקלים ביחס של ${a}:${b}. כמה קיבל מי שקיבל את החלק הגדול?`, c, w: [a * u, tot / 2, c + u, c - u, tot - a], exp: `יש ${a + b} חלקים שווים, וכל חלק שווה ${tot} ÷ ${a + b} = ${u}. החלק הגדול הוא ${b} חלקים: ${b} × ${u} = ${c}.` }; },
    () => { const v = r.pick([40, 50, 60, 80, 90]), t = r.pick([2, 3, 4, 5]); const c = v * t; return { q: `מכונית נוסעת במהירות קבועה של ${v} קמ"ש. איזה מרחק היא תעבור ב-${t} שעות?`, c, w: [c + v, c - v, v + t, c / 2, c + 10], exp: `מרחק = מהירות × זמן. ${v} × ${t} = ${c} ק"מ.` }; },
    () => { const v1 = r.pick([40, 50, 60, 70]), v2 = r.pick([30, 40, 50, 60]), t = r.pick([2, 3, 4]); const dist = (v1 + v2) * t; return { q: `שתי מכוניות יוצאות באותו רגע משתי ערים שהמרחק ביניהן ${dist} ק"מ, ונוסעות זו לקראת זו. האחת נוסעת ${v1} קמ"ש והשנייה ${v2} קמ"ש. אחרי כמה שעות ייפגשו?`, c: t, w: [t + 1, t - 1, t + 2, t * 2, nf(dist / v1) * 1, t + 0.5], exp: `המרחק ביניהן קטן בכל שעה ב-${v1} + ${v2} = ${v1 + v2} ק"מ. ${dist} ÷ ${v1 + v2} = ${t} שעות.` }; },
    () => { const [a, b, c] = r.pick([[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [20, 30, 12], [6, 3, 2]]); return { q: `פועל אחד מסיים עבודה ב-${a} שעות, ופועל שני מסיים אותה עבודה ב-${b} שעות. בכמה שעות יסיימו את העבודה אם יעבדו יחד?`, c, w: [(a + b) / 2, a + b, Math.min(a, b), c + 1, c - 1, Math.abs(a - b)], exp: `בשעה אחת הראשון מבצע 1/${a} מהעבודה והשני 1/${b}. יחד: 1/${a} + 1/${b} = 1/${c}. לכן יסיימו ב-${c} שעות.` }; },
    () => { const n = r.pick([4, 5]), avg = r.int(70, 90); const vals = Array.from({ length: n - 1 }, () => avg + r.int(-8, 8)); const c = avg * n - vals.reduce((s, v) => s + v, 0); return { q: `הממוצע של ${n} ציונים הוא ${avg}. ${n - 1} מהציונים הם: ${vals.join(', ')}. מהו הציון הנוסף?`, c, w: [avg, c + 2, c - 2, c + n, c - n, avg + 1], exp: `סכום כל הציונים: ${avg} × ${n} = ${avg * n}. סכום הציונים הידועים: ${vals.reduce((s, v) => s + v, 0)}. ההפרש: ${c}.` }; },
    () => { const k = r.pick([3, 4, 5, 6]), price = r.pick([12, 15, 18, 24]), m = r.pick([7, 8, 9, 10]); const c = price * m; return { q: `${k} מחברות עולות ${price * k} שקלים. כמה יעלו ${m} מחברות כאלה?`, c, w: [price * k + m, c + price, c - price, price * k * 2, c + k], exp: `מחברת אחת עולה ${price * k} ÷ ${k} = ${price} שקלים. ${m} מחברות: ${price} × ${m} = ${c}.` }; },
    () => { const x = r.int(4, 15), add = r.int(3, 9), mul = r.pick([2, 3, 4]); const res = x * mul + add; return { q: `חשבתי על מספר, כפלתי אותו ב-${mul} והוספתי ${add}. קיבלתי ${res}. על איזה מספר חשבתי?`, c: x, w: [x + 1, x - 1, res - add, x + add, x * mul, x + 2], exp: `הולכים אחורה: ${res} פחות ${add} = ${res - add}. ${res - add} ÷ ${mul} = ${x}.` }; },
    () => { const boys = r.int(8, 16), girls = r.int(8, 16) * 1, tot = boys + girls; const pct = (girls / tot) * 100; if (!Number.isInteger(pct)) return null; return { q: `בכיתה ${tot} תלמידים, מתוכם ${girls} בנות. איזה אחוז מהתלמידים הן בנות?`, c: pct, w: [100 - pct, girls, pct + 5, pct - 5, pct + 10, tot], exp: `${girls} ÷ ${tot} = ${nf(girls / tot)}, כלומר ${pct}%.`, pc: true }; },
    () => { const w = r.int(3, 8), l = w + r.int(2, 6); const c = 2 * (w + l); return { q: `אורכו של מלבן ${l} ס"מ ורוחבו ${w} ס"מ. מהו היקף המלבן?`, c, w: [w * l, w + l, c + 2, c - 2, 2 * w + l, c + 4], exp: `היקף מלבן = 2 × (אורך + רוחב) = 2 × (${l} + ${w}) = ${c} ס"מ.` }; },
    () => { const mins = r.pick([20, 30, 40, 45]), pages = r.pick([4, 6, 8, 12]), h = r.pick([2, 3]); const c = (h * 60 * pages) / mins; if (!Number.isInteger(c)) return null; return { q: `קלדנית מקלידה ${pages} עמודים ב-${mins} דקות. כמה עמודים תקליד ב-${h} שעות, באותו קצב?`, c, w: [pages * h, c + pages, c - pages, c / 2, c + 2, pages * mins], exp: `${h} שעות הן ${h * 60} דקות, כלומר ${nf((h * 60) / mins)} פעמים ${mins} דקות. ${nf((h * 60) / mins)} × ${pages} = ${c}.` }; },
  ];
  for (;;) {
    const t = r.pick(T)(); if (!t) continue;
    const wrongs = r.shuffle(t.w.map(Number)).filter((v) => v > 0 && isFinite(v));
    const p = pack(r, t.c, wrongs, (v) => nf(Number(v)));
    if (!p) continue;
    return { sec: 'math', q: t.q, opts: p.opts.map((v) => nf(Number(v)) + (t.pc ? '%' : '')), a: p.a, exp: t.exp };
  }
}

// ---------- שאלות היגיון ----------
const ABS = ['זרנים', 'בולגים', 'טפרים', 'מולנים', 'קרדים', 'שפנדים', 'גלוזים', 'פרטולים'];
function logicQ(r) {
  const T = [
    () => { // סדר לפי גובה
      const pool = r.pick([NAMES_F, NAMES_M]), fem = pool === NAMES_F, n = r.shuffle(pool).slice(0, 4); // n[0] הכי גבוה
      const adj = fem ? ['גבוהה', 'נמוכה'] : ['גבוה', 'נמוך'];
      const facts = r.shuffle([0, 1, 2].map((i) => (r() < 0.5 ? `${n[i]} ${adj[0]} מ${n[i + 1]}` : `${n[i + 1]} ${adj[1]} מ${n[i]}`)));
      const ask = r.pick([[0, `מי ${fem ? 'הגבוהה' : 'הגבוה'} ביותר?`], [3, `מי ${fem ? 'הנמוכה' : 'הנמוך'} ביותר?`], [1, `מי ${fem ? 'השנייה' : 'השני'} בגובה?`]]);
      return { q: facts.join('. ') + '. ' + ask[1], c: n[ask[0]], w: n.filter((_, i) => i !== ask[0]), exp: `מהנתונים עולה הסדר מהגבוה לנמוך: ${n.join(', ')}.` };
    },
    () => { const [A, B, C] = r.shuffle(ABS); return { q: `כל ה${A} הם ${B}. כל ה${B} הם ${C}. מה נובע מכך בהכרח?`, c: `כל ה${A} הם ${C}`, w: [`כל ה${C} הם ${A}`, `אף אחד מה${A} אינו ${C.slice(0, -2)}`, `כל ה${B} הם ${A}`], exp: `כל ה${A} נמצאים בתוך קבוצת ה${B}, וזו נמצאת כולה בתוך קבוצת ה${C}. לכן כל ה${A} הם ${C}. ההפך אינו נובע.` }; },
    () => { const [A, B, C] = r.shuffle(ABS); return { q: `כל ה${A} הם ${B}. אף אחד מה${B} אינו שייך ל${C}. מה נובע מכך בהכרח?`, c: `אף אחד מה${A} אינו שייך ל${C}`, w: [`כל ה${A} שייכים ל${C}`, `חלק מה${A} שייכים ל${C}`, `כל ה${B} הם ${A}`], exp: `כל ה${A} הם ${B}, ואין ${B} ששייכים ל${C}. לכן גם אין ${A} ששייכים ל${C}.` }; },
    () => { const [A, B] = r.shuffle(ABS); return { q: `כל ה${A} הם ${B}. מה אפשר לומר בוודאות?`, c: `יצור שאינו שייך ל${B} אינו שייך ל${A}`, w: [`כל ה${B} הם ${A}`, `יצור שאינו שייך ל${A} אינו שייך ל${B}`, `רוב ה${B} הם ${A}`], exp: `אם כל ה${A} הם ${B}, אז מי שאינו ${B.slice(0, -2)} לא יכול להיות ${A.slice(0, -2)}. אי אפשר להסיק שכל ה${B} הם ${A}.` }; },
    () => { const s = r.pick([['יורד גשם', 'דני לוקח מטריה', 'דני לא לקח מטריה', 'לא ירד גשם', 'ירד גשם', 'דני לקח מטריה'], ['יש מבחן', 'רותי קמה מוקדם', 'רותי לא קמה מוקדם', 'אין מבחן', 'יש מבחן', 'רותי קמה מוקדם'], ['האור דולק', 'הדלת נעולה', 'הדלת אינה נעולה', 'האור אינו דולק', 'האור דולק', 'הדלת נעולה']]);
      if (r() < 0.5) return { q: `ידוע: אם ${s[0]}, אז ${s[1]}. היום ${s[2]}. מה נובע מכך בהכרח?`, c: `${s[3]}`, w: [`${s[4]}`, 'אי אפשר לדעת', `${s[5]}`], exp: `אילו התנאי היה מתקיים, גם התוצאה הייתה מתקיימת. התוצאה לא התקיימה, ולכן גם התנאי לא התקיים: ${s[3]}.` };
      return { q: `ידוע: אם ${s[0]}, אז ${s[1]}. היום ${s[5]}. מה נובע מכך בהכרח לגבי התנאי?`, c: 'אי אפשר לדעת', w: [`${s[4]}`, `${s[3]}`, `${s[2]}`], exp: `הכלל אומר מה קורה כשהתנאי מתקיים, אבל התוצאה יכולה להתקיים גם מסיבה אחרת. לכן אי אפשר לדעת.` }; },
    () => { // ישיבה בשורה
      const n = r.shuffle(NAMES_M).slice(0, 4); // סדר מימין לשמאל
      const ask = r.int(0, 3);
      return { q: `ארבעה יושבים בשורה. ${n[0]} בקצה הימני. ${n[2]} בין ${n[1]} ל${n[3]}. ${n[1]} ליד ${n[0]}. מי יושב במקום ה-${ask + 1} מימין?`, c: n[ask], w: n.filter((_, i) => i !== ask), exp: `${n[0]} בקצה הימני ו${n[1]} לידו, כלומר במקום השני. ${n[2]} בין ${n[1]} ל${n[3]}, ולכן הסדר מימין: ${n.join(', ')}.` };
    },
    () => { const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'], st = r.int(0, 1), gap = r.int(1, 2), n = r.shuffle(NAMES_F).slice(0, 2); const d2 = st + gap, d3 = d2 + 1;
      return { q: `${n[0]} עובדת ביום ${days[st]}. ${n[1]} עובדת ${gap === 1 ? 'יום אחד' : 'יומיים'} אחריה. מי שמחליפה את ${n[1]} עובדת יום אחד אחריה. באיזה יום עובדת המחליפה?`, c: days[d3], w: days.filter((_, i) => i !== d3), exp: `${n[0]} ביום ${days[st]}, ${n[1]} ביום ${days[d2]}, והמחליפה יום אחד אחר כך: יום ${days[d3]}.` }; },
  ];
  for (;;) {
    const t = r.pick(T)();
    const p = pack(r, t.c, r.shuffle(t.w));
    if (!p) continue;
    return { sec: 'logic', q: t.q, opts: p.opts, a: p.a, exp: t.exp };
  }
}

// ---------- סדרות צורניות ----------
const INK = '#1b2440';
function shapeSvg(s, size = 84) {
  const cx = 42, cy = 42, R = 24, pts = [];
  for (let i = 0; i < s.sides; i++) { const ang = -Math.PI / 2 + (i * 2 * Math.PI) / s.sides; pts.push((cx + R * Math.cos(ang)).toFixed(1) + ',' + (cy + R * Math.sin(ang)).toFixed(1)); }
  const fill = s.fill === 1 ? INK : s.fill === 2 ? '#aab3cc' : '#fff', stroke = INK;
  const ang = -Math.PI / 2 + (s.rot * Math.PI) / 4, ax = cx + 30 * Math.cos(ang), ay = cy + 30 * Math.sin(ang);
  let dots = '';
  const corners = [[10, 10], [74, 10], [74, 74], [10, 74]];
  for (let i = 0; i < s.dots; i++) dots += `<circle cx="${corners[i][0]}" cy="${corners[i][1]}" r="4" fill="${INK}"/>`;
  return `<svg viewBox="0 0 84 84" width="${size}" height="${size}" role="img" aria-label="צורה"><rect x="1" y="1" width="82" height="82" rx="10" fill="#fff" stroke="#d5daea"/><polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5" fill="#e4572e"/>${dots}</svg>`;
}
const QMARK = `<svg viewBox="0 0 84 84" width="84" height="84" role="img" aria-label="הצורה החסרה"><rect x="1" y="1" width="82" height="82" rx="10" fill="#fff6e9" stroke="#e4572e" stroke-dasharray="5 4" stroke-width="2"/><text x="42" y="56" text-anchor="middle" font-size="40" font-weight="700" fill="#e4572e" font-family="Arial">?</text></svg>`;
function figQ(r) {
  for (;;) {
    const base = { sides: r.int(3, 6), rot: r.int(0, 7), fill: r.int(0, 2), dots: r.int(0, 2) };
    const attrs = r.shuffle(['rot', 'fill', 'dots', 'sides']).slice(0, r.pick([1, 2, 2]));
    const step = { rot: r.pick([1, 2, 3, -1, -2]), fill: 1, dots: 1, sides: 1 }, parts = [];
    if (attrs.includes('sides')) base.sides = 3;
    if (attrs.includes('dots')) base.dots = 0;
    const at = (i) => { const s = { ...base };
      if (attrs.includes('rot')) s.rot = (((base.rot + step.rot * i) % 8) + 8) % 8;
      if (attrs.includes('fill')) s.fill = (base.fill + i) % 3;
      if (attrs.includes('dots')) s.dots = base.dots + i;
      if (attrs.includes('sides')) s.sides = base.sides + i;
      return s; };
    if (attrs.includes('rot')) parts.push(`הנקודה הכתומה מסתובבת בכל צעד ${Math.abs(step.rot) * 45} מעלות ${step.rot > 0 ? 'עם' : 'נגד'} כיוון השעון`);
    if (attrs.includes('fill')) parts.push('המילוי מתחלף במחזור קבוע: לבן, כהה, אפור');
    if (attrs.includes('dots')) parts.push('בכל צעד נוספת נקודה שחורה אחת בפינה');
    if (attrs.includes('sides')) parts.push('בכל צעד נוספת לצורה צלע אחת');
    const N = 5, miss = r.pick([4, 4, 3, 2]), correct = at(miss);
    const wrongs = r.shuffle([
      { ...correct, rot: (correct.rot + 1) % 8 }, { ...correct, rot: (correct.rot + 7) % 8 }, { ...correct, rot: (correct.rot + 2) % 8 }, { ...correct, rot: (correct.rot + 4) % 8 },
      { ...correct, fill: (correct.fill + 1) % 3 }, { ...correct, fill: (correct.fill + 2) % 3 },
      ...(correct.dots < 4 ? [{ ...correct, dots: correct.dots + 1 }] : []), ...(correct.dots > 0 ? [{ ...correct, dots: correct.dots - 1 }] : []),
      { ...correct, sides: correct.sides + 1 }, ...(correct.sides > 3 ? [{ ...correct, sides: correct.sides - 1 }] : []),
    ]);
    // מעדיפים מסיחים שנוגעים בתכונות שמשתנות, כדי שהשאלה לא תהיה קלה מדי
    wrongs.sort((x, y) => { const sc = (w) => attrs.some((k) => w[k] !== correct[k]) ? 0 : 1; return sc(x) - sc(y); });
    const p = pack(r, correct, wrongs, JSON.stringify);
    if (!p) continue;
    const row = Array.from({ length: N }, (_, i) => (i === miss ? QMARK : shapeSvg(at(i))));
    return { sec: 'fig', q: 'איזו צורה חסרה בסדרה?', fig: `<div class="figrow" dir="ltr">${row.join('')}</div><div class="fignote">הסדרה מתקדמת משמאל לימין</div>`, opts: ['א', 'ב', 'ג', 'ד'], optFigs: p.opts.map((s) => shapeSvg(s, 72)), a: p.a, exp: `החוקיות: ${parts.join(', ו')}. שאר התכונות נשארות קבועות.` };
  }
}

// ---------- הבנה טכנית ----------
const gear = (x, y, rad, label, color = '#fff') => { let teeth = ''; const n = Math.round(rad / 3.2); for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; teeth += `<line x1="${(x + rad * Math.cos(a)).toFixed(1)}" y1="${(y + rad * Math.sin(a)).toFixed(1)}" x2="${(x + (rad + 5) * Math.cos(a)).toFixed(1)}" y2="${(y + (rad + 5) * Math.sin(a)).toFixed(1)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`; } return `${teeth}<circle cx="${x}" cy="${y}" r="${rad}" fill="${color}" stroke="${INK}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="3.5" fill="${INK}"/><text x="${x}" y="${y - 8}" text-anchor="middle" font-size="15" font-weight="700" fill="${INK}" font-family="Arial">${label}</text>`; };
const svgWrap = (w, h, inner, label) => `<svg viewBox="0 0 ${w} ${h}" class="tech" role="img" aria-label="${label}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="#fff" stroke="#d5daea"/>${inner}</svg>`;
function techQ(r) {
  const T = [
    () => { const n = r.int(2, 5), L = 'ABCDE'; let inner = '', x = 45; for (let i = 0; i < n; i++) { inner += gear(x, 60, 24, L[i], i === 0 ? '#ffe3d6' : '#fff'); x += 58; }
      const same = n % 2 === 1;
      return { q: `בשרשרת יש ${n} גלגלי שיניים שמשולבים זה בזה. גלגל A מסתובב עם כיוון השעון. לאיזה כיוון יסתובב גלגל ${L[n - 1]}?`, fig: svgWrap(45 + 58 * (n - 1) + 45, 120, inner, 'שרשרת גלגלי שיניים'), c: same ? 'עם כיוון השעון' : 'נגד כיוון השעון', w: [same ? 'נגד כיוון השעון' : 'עם כיוון השעון', 'הוא לא יסתובב', 'אי אפשר לדעת'], fixed: true, exp: `כל שני גלגלים משולבים מסתובבים בכיוונים הפוכים. הכיוון מתהפך ${n - 1} פעמים, ולכן גלגל ${L[n - 1]} מסתובב ${same ? 'עם' : 'נגד'} כיוון השעון.` }; },
    () => { const [ta, tb, ra] = r.pick([[20, 10, 3], [30, 10, 2], [12, 24, 4], [10, 30, 6], [40, 20, 5], [15, 45, 9], [24, 8, 2]]); const c = (ta * ra) / tb;
      return { q: `לגלגל A יש ${ta} שיניים ולגלגל B יש ${tb} שיניים, והם משולבים זה בזה. גלגל A משלים ${ra} סיבובים. כמה סיבובים משלים גלגל B?`, fig: svgWrap(190, 120, gear(60, 60, ta >= tb ? 32 : 18, 'A', '#ffe3d6') + gear(60 + (ta >= tb ? 32 : 18) + (ta >= tb ? 18 : 32) + 6, 60, ta >= tb ? 18 : 32, 'B'), 'שני גלגלי שיניים'), c, w: [ra, (tb * ra) / ta, c + 1, c + 2, ra + 1, c * 2], exp: `מספר השיניים שעוברות בנקודת המגע זהה בשני הגלגלים: ${ta} × ${ra} = ${ta * ra}. גלגל B: ${ta * ra} ÷ ${tb} = ${c} סיבובים. הגלגל הקטן מסתובב מהר יותר.` }; },
    () => { const [w1, d1, d2] = r.pick([[6, 2, 3], [8, 3, 2], [10, 2, 4], [9, 4, 3], [12, 1, 3], [4, 3, 1], [6, 4, 2]]); const c = (w1 * d1) / d2;
      const X = (d) => 130 + d * 28;
      const inner = `<line x1="14" y1="62" x2="246" y2="62" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><polygon points="130,66 116,98 144,98" fill="#aab3cc" stroke="${INK}" stroke-width="2"/><rect x="${X(-d1) - 15}" y="32" width="30" height="27" rx="4" fill="#ffe3d6" stroke="${INK}" stroke-width="2"/><text x="${X(-d1)}" y="51" text-anchor="middle" font-size="13" font-weight="700" font-family="Arial" fill="${INK}">${w1}</text><rect x="${X(d2) - 15}" y="32" width="30" height="27" rx="4" fill="#fff" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/><text x="${X(d2)}" y="51" text-anchor="middle" font-size="15" font-weight="700" font-family="Arial" fill="#e4572e">?</text>`;
      return { q: `על נדנדה מאוזנת מונח משקל של ${w1} ק"ג במרחק ${d1} מטר${d1 > 1 ? 'ים' : ''} מנקודת המשען. איזה משקל צריך להניח בצד השני, במרחק ${d2} מטר${d2 > 1 ? 'ים' : ''} מנקודת המשען, כדי שהנדנדה תישאר מאוזנת?`, fig: svgWrap(260, 110, inner, 'נדנדה עם משקלים'), c, w: [w1, (w1 * d2) / d1, c + 1, c + 2, w1 + d1, c * 2, w1 * d1], unit: ' ק"ג', exp: `בנדנדה מאוזנת, משקל × מרחק שווה בשני הצדדים. ${w1} × ${d1} = ${w1 * d1}. בצד השני: ${w1 * d1} ÷ ${d2} = ${c} ק"ג.` }; },
    () => { const k = r.pick([2, 3, 4]), w = r.pick([60, 120, 240]); const c = w / k;
      return { q: `משא שמשקלו ${w} ק"ג תלוי על מערכת גלגלות, כך ש-${k} קטעי חבל נושאים אותו יחד. כמה כוח צריך להפעיל על קצה החבל כדי להחזיק את המשא (בלי להתחשב בחיכוך)?`, c, w: [w, w * k, c / 2, w - k * 10, c + 10, w / (k + 1)], unit: ' ק"ג', exp: `המשקל מתחלק שווה בשווה בין ${k} קטעי החבל. ${w} ÷ ${k} = ${c} ק"ג.` }; },
    () => { const t = r.shuffle([8, 12, 16, 24, 36]).slice(0, 4), fast = r() < 0.5, c = fast ? Math.min(...t) : Math.max(...t);
      return { q: `ארבעה גלגלי שיניים משולבים בשרשרת אחת. מספר השיניים שלהם: ${t.join(', ')}. איזה גלגל מסתובב ${fast ? 'הכי מהר' : 'הכי לאט'}?`, c: `הגלגל עם ${c} השיניים`, w: t.filter((v) => v !== c).map((v) => `הגלגל עם ${v} השיניים`), exp: `בשרשרת גלגלים משולבים, ככל שלגלגל יש פחות שיניים הוא מסתובב מהר יותר. לכן הגלגל ${fast ? 'הקטן ביותר' : 'הגדול ביותר'}, עם ${c} שיניים, הוא ${fast ? 'המהיר' : 'האיטי'} ביותר.` }; },
    () => { const a = r.pick([['שני כדורים זהים משוחררים ממנוחה מאותו גובה. האחד מתגלגל במדרון תלול וקצר, והשני במדרון מתון וארוך. איזה כדור יגיע ראשון לתחתית?', 'הכדור שעל המדרון התלול', ['הכדור שעל המדרון המתון', 'שניהם יגיעו יחד', 'אי אפשר לדעת'], 'במדרון התלול הכדור מאיץ מהר יותר וגם עובר דרך קצרה יותר. לכן הוא מגיע ראשון.'], ['שתי כוסות זהות מלאות במים עד אותו גובה. לאחת מכניסים אבן שוקעת ולשנייה לא מכניסים דבר. באיזו כוס פני המים גבוהים יותר?', 'בכוס עם האבן', ['בכוס בלי האבן', 'הגובה זהה בשתיהן', 'אי אפשר לדעת'], 'האבן תופסת מקום ודוחקת את המים כלפי מעלה. לכן פני המים בכוס עם האבן גבוהים יותר.'], ['רוצים לפתוח בורג חזק בעזרת מפתח ברגים. באיזה מפתח יהיה קל יותר לפתוח אותו?', 'במפתח עם הידית הארוכה', ['במפתח עם הידית הקצרה', 'אין הבדל', 'במפתח הכבד יותר'], 'ידית ארוכה יותר יוצרת מנוף גדול יותר, ולכן אותו כוח מסובב את הבורג בקלות רבה יותר.']]);
      return { q: a[0], c: a[1], w: a[2], fixed: true, exp: a[3] }; },
  ];
  for (;;) {
    const t = r.pick(T)();
    const num = typeof t.c === 'number';
    if (num && !Number.isInteger(t.c)) continue;
    const wrongs = num ? r.shuffle(t.w).filter((v) => v > 0 && Number.isInteger(v)) : t.fixed ? t.w : r.shuffle(t.w);
    const p = pack(r, t.c, wrongs);
    if (!p) continue;
    return { sec: 'tech', q: t.q, fig: t.fig, opts: p.opts.map((v) => (num ? v + (t.unit || '') : v)), a: p.a, exp: t.exp };
  }
}

const GEN = { series: seriesQ, math: mathQ, fig: figQ, logic: logicQ, tech: techQ };
// מחזיר n שאלות שונות זו מזו בפרק נתון
export function generate(sec, n, seed) {
  const r = rng(seed + ':' + sec), out = [], seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < n * 60) {
    const q = GEN[sec](r), k = q.q + '|' + (q.big || '') + '|' + (q.fig || '');
    if (seen.has(k)) continue;
    seen.add(k); out.push(q);
  }
  return out;
}
