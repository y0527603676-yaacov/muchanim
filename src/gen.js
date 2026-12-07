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
    () => { const s = r.int(1, 9), d0 = r.pick([1, 2, 3]); const v = [s]; for (let i = 1; i < 9; i++) v.push(v[i - 1] + d0 * 2 ** (i - 1)); return { f: (i) => v[i], exp: `ההפרשים מוכפלים ב-2 בכל צעד: ${d0}, ${d0 * 2}, ${d0 * 4} וכן הלאה.` }; },
    () => { const s = r.int(1, 4), c = r.pick([1, 2, 3, -1]); return { f: (i) => (s + i) ** 2 + c, exp: `כל מספר הוא ריבוע של מספר עוקב (החל מ-${s}) ${c > 0 ? 'ועוד ' + c : 'פחות ' + -c}.` }; },
    () => { const s = r.int(2, 15), a = r.int(2, 5), b = a + r.int(1, 4); return { f: (i) => s + Math.ceil(i / 2) * a + Math.floor(i / 2) * b, exp: `ההפרשים מתחלפים לסירוגין: ${a}, ${b}, ${a}, ${b}.` }; },
    () => { const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37], o = r.int(0, 3); return { f: (i) => P[o + i], exp: 'אלה מספרים ראשוניים עוקבים: מספרים שמתחלקים רק ב-1 ובעצמם.' }; },
    () => { const s = r.int(1, 3); return { f: (i) => (s + i) ** 3, exp: `אלה חזקות שלישיות של מספרים עוקבים, החל מ-${s}.`, n: 4 }; },
    () => { const s = r.pick([2, 3, 4]), m = r.pick([2, 3]), add = r.int(1, 4); const v = [s]; for (let i = 1; i < 9; i++) v.push(i % 2 ? v[i - 1] + add : v[i - 1] * m); return { f: (i) => v[i], exp: `לסירוגין: מוסיפים ${add} ואז כופלים ב-${m}.` }; },
  ];
  for (;;) {
    const k = r.pick(kinds)(), n = k.n || r.int(5, 6);
    const all = Array.from({ length: n + 2 }, (_, i) => k.f(i));
    if (all.some((v) => v < 0 || v > 1500)) continue;
    // במבחן חסרים שני מספרים בסדרה: לפעמים בסופה, ולפעמים באמצעה או בתחילתה
    let i1 = n, i2 = n + 1;
    if (r() < 0.15) { i1 = r.int(1, n); i2 = r.int(i1 + 1, n + 1); }
    const x = all[i1], y = all[i2], d = Math.abs(all[1] - all[0]) || 1;
    const wrongs = r.shuffle([[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1], [x + d, y + d], [x + 2, y + 2], [x - 2, y], [x, y + 2], [y, x]]).filter((p) => p[0] >= 0 && p[1] >= 0);
    const p = pack(r, [x, y], wrongs, (v) => v.join(','));
    if (!p) continue;
    return { sec: 'series', q: 'מהם שני המספרים המשלימים את הסדרה?', big: all.map((v, i) => (i === i1 || i === i2 ? '__' : v)).join(', '), opts: p.opts.map((v) => v[0] + ' , ' + v[1]), a: p.a, exp: `${k.exp} הסדרה המלאה: ${all.join(', ')}. לכן המספרים החסרים הם ${x} ו-${y}.` };
  }
}

// ---------- שאלות חשבון ----------
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const frWrong = (list, correct) => { const out = []; for (const [a, b] of list) { if (a <= 0 || b <= 0 || a >= b) continue; const g = gcd(a, b), sfr = `${a / g}/${b / g}`; if (sfr !== correct && !out.includes(sfr)) out.push(sfr); } return out; };
const NAMES_F = ['רותי', 'מיכל', 'שרה', 'נועה', 'תמר', 'יעל', 'אסתר', 'חנה'];
const NAMES_M = ['דני', 'יוסי', 'אבי', 'משה', 'אורי', 'נתן', 'איתן', 'גדי'];
// שאלות על טבלה, כמו בפרק הידע הכמותי של מערכת ההדגמה: טבלת מחירים (שתי שאלות על אותה טבלה) וטבלת שנים עם אחוזים
const VEG = ['עגבנייה', 'מלפפון', 'גזר', 'בצל', 'פלפל', 'קישוא', 'תפוח אדמה', 'חציל'], SHOPS = ['ירק השדה', 'סל טרי', 'גן הירק', 'טעם הגינה'];
const mathQueue = new WeakMap(), sh = (v) => `${nf(v)} ₪`;
function priceTable(r) {
  const items = r.shuffle(VEG).slice(0, 3), even = r.pick([6, 8, 10, 12]), prices = r.shuffle([even, r.pick([4.5, 5.5, 6.5, 7.5, 8.5]), r.pick([5, 7, 9, 11])]);
  const shop = r.pick(SHOPS), txt = `הטבלה שלפניך מציגה מחירים בחנות הירקות "${shop}":`;
  const fig = `<table class="dtable"><tr><th>פריט</th><th>מחיר לק"ג</th></tr>${items.map((it, i) => `<tr><td>${it}</td><td>${sh(prices[i])}</td></tr>`).join('')}</table>`;
  const out = [], name = r.pick(NAMES_F);
  { const [i, j] = r.shuffle([0, 1, 2]), a = r.pick([1, 2, 3]), b = Number.isInteger(prices[j]) ? r.pick([0.5, 1.5, 2]) : 2, c = a * prices[i] + b * prices[j], hk = (x) => (x === 0.5 ? 'חצי ק"ג' : x === 1 ? 'ק"ג אחד' : `${nf(x)} ק"ג`);
    const pk = pack(r, c, r.shuffle([c + 1, c - 1, c + 4.5, c - 4.5, a * prices[j] + b * prices[i], prices[i] + prices[j], c + 3]).filter((x) => x > 0), (v) => nf(Number(v)));
    if (pk) out.push({ sec: 'math', txt, q: `${name} קנתה ${hk(a)} ${items[i]} ו${b === 0.5 ? '' : '-'}${hk(b)} ${items[j]}. כמה שילמה?`, fig, opts: pk.opts.map((v) => sh(Number(v))), a: pk.a, exp: `${nf(a)} × ${nf(prices[i])} = ${nf(a * prices[i])}, ועוד ${nf(b)} × ${nf(prices[j])} = ${nf(b * prices[j])}. יחד: ${sh(c)}.` }); }
  { const i = prices.indexOf(even), F = [['1/4', 0.25], ['1/2', 0.5], ['3/4', 0.75], ['2/3', 2 / 3], ['1', 1]], ok = r.pick([0, 1, 2]), paid = even * F[ok][1];
    const o = r.shuffle(F.filter((_, k) => k !== ok)).slice(0, 3).concat([F[ok]]).sort((x, y) => y[1] - x[1]);
    out.push({ sec: 'math', txt, q: `${r.pick(NAMES_F.filter((x) => x !== name))} שילמה ${sh(paid)} על ${items[i]}. כמה ${items[i]} קנתה?`, fig, opts: o.map((x) => `${x[0]} ק"ג`), a: o.indexOf(F[ok]), exp: `ק"ג ${items[i]} עולה ${sh(even)}. ${nf(paid)} ÷ ${even} = ${F[ok][0]}, כלומר ${F[ok][0]} ק"ג.` }); }
  return out;
}
function yearTable(r) {
  const y0 = r.int(2012, 2019), ys = [0, 1, 2, 3].map((i) => y0 + i), topic = r.pick([['בית ספר דמיוני', 'מספר התלמידים', 'אחוז המשתתפים בחוג', 'מספר המשתתפים בחוג'], ['ספרייה דמיונית', 'מספר המנויים', 'אחוז המנויים שהם ילדים', 'מספר המנויים שהם ילדים'], ['עיירה דמיונית', 'מספר ימי הגשם', 'אחוז ימי הגשם שבהם ירד גם ברד', 'מספר הימים שבהם ירד ברד']]);
  const small = topic[1].includes('ימי'), cnt = r.shuffle(small ? [40, 60, 80, 100, 120] : [200, 240, 300, 400, 500, 600]).slice(0, 4), pct = r.shuffle([10, 15, 20, 25, 30, 40]).slice(0, 4), val = cnt.map((c, i) => (c * pct[i]) / 100);
  const hi = r() < 0.6, best = hi ? Math.max(...val) : Math.min(...val);
  if (val.filter((v) => v === best).length !== 1 || val.some((v) => v % 1)) return [];
  // כדי שלא יספיק להסתכל בעמודה אחת
  const bi = val.indexOf(best); if (cnt[bi] === (hi ? Math.max(...cnt) : Math.min(...cnt)) && pct[bi] === (hi ? Math.max(...pct) : Math.min(...pct))) return [];
  const fig = `<table class="dtable"><tr><th>שנה</th><th>${topic[1]}</th><th>${topic[2]}</th></tr>${ys.map((y, i) => `<tr><td>${y}</td><td>${cnt[i]}</td><td>${pct[i]}%</td></tr>`).join('')}</table>`;
  return [{ sec: 'math', txt: `הטבלה הבאה מציגה, עבור ${topic[0]}, את ${topic[1]} ואת ${topic[2]}, בשנים ${ys[0]} עד ${ys[3]}.`, q: `באיזו שנה היה ${topic[3]} ה${hi ? 'גדול' : 'קטן'} ביותר?`, fig, opts: ys.map(String), a: bi, exp: `מחשבים לכל שנה את האחוז מתוך המספר: ${ys.map((y, i) => `${y}: ${pct[i]}% מ-${cnt[i]} הם ${val[i]}`).join('; ')}. ה${hi ? 'גדול' : 'קטן'} ביותר: ${ys[bi]}.` }];
}
function mathQ(r) {
  { let pend = mathQueue.get(r) || []; if (!pend.length && r() < 0.13) pend = r() < 0.6 ? priceTable(r) : yearTable(r); if (pend.length) { const q = pend.shift(); mathQueue.set(r, pend); return q; } }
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
    // --- שאלות רב-שלביות ---
    () => { const a = r.pick([2, 3, 4]), b = r.pick([2, 3, 4, 5]), k = r.pick([5, 6, 8, 10, 12]); const T0 = a * b * k, rest = (T0 * (a - 1)) / a, left = (rest * (b - 1)) / b; return { q: `${r.pick(NAMES_F)} קראה ביום הראשון 1/${a} מהספר, וביום השני קראה 1/${b} מהעמודים שנותרו. אחרי יומיים נשארו לה ${left} עמודים. כמה עמודים בספר?`, c: T0, w: [left * a, left * b, T0 + k, left + a * b, T0 - k, left * 2, rest], exp: `אחרי היום הראשון נשארו ${a - 1}/${a} מהספר. ביום השני נקראו 1/${b} מהיתרה, ולכן נשארו ${b - 1}/${b} ממנה: ${a - 1}/${a} × ${b - 1}/${b} = ${(a - 1) * (b - 1)}/${a * b} מהספר. אם ${(a - 1) * (b - 1)}/${a * b} הם ${left} עמודים, הספר כולו ${T0} עמודים.` }; },
    () => { const base = r.pick([200, 400, 500, 800]), p = r.pick([10, 20, 25, 50]), q = r.pick([10, 20, 25, 50]); const up = base * (1 + p / 100), c = up * (1 - q / 100); return { q: `מחיר מוצר היה ${base} שקלים. המחיר עלה ב-${p}%, ולאחר מכן ירד ב-${q}% מהמחיר החדש. מה המחיר כעת?`, c, w: [base * (1 + (p - q) / 100), base, up, c + 10, c - 10, base * (1 - q / 100)], exp: `אחרי העלייה: ${base} + ${p}% = ${nf(up)}. הירידה מחושבת מהמחיר החדש: ${q}% מ-${nf(up)} הם ${nf(up * q / 100)}. ${nf(up)} − ${nf(up * q / 100)} = ${nf(c)}. שימו לב שאי אפשר פשוט לחסר את האחוזים זה מזה.` }; },
    () => { const [v1, t1, stop, v2, t2] = r.pick([[60, 2, 30, 80, 1.5], [80, 1, 30, 60, 1.5], [90, 2, 60, 60, 1], [50, 2, 30, 100, 0.5], [70, 2, 60, 80, 2], [100, 1.5, 30, 50, 2]]); const dist = v1 * t1 + v2 * t2, time = t1 + t2 + stop / 60, c = dist / time; return { q: `נהג נסע ${nf(t1)} שעות במהירות ${v1} קמ"ש, עצר למנוחה של ${stop} דקות, והמשיך ${nf(t2)} שעות במהירות ${v2} קמ"ש. מה הייתה המהירות הממוצעת שלו בכל הדרך, כולל העצירה?`, c, w: [(v1 + v2) / 2, dist / (t1 + t2), c + 5, c - 5, c + 10, Math.round(c * 1.2)], exp: `המרחק הכולל: ${v1} × ${nf(t1)} + ${v2} × ${nf(t2)} = ${dist} ק"מ. הזמן הכולל, עם העצירה: ${nf(time)} שעות. ${dist} ÷ ${nf(time)} = ${nf(c)} קמ"ש. ממוצע פשוט של שתי המהירויות אינו נכון.` }; },
    () => { const m = r.pick([[4, 3, 5], [5, 3, 6], [3, 2, 10], [7, 4, 4], [5, 2, 8], [6, 4, 5]]), [mul, mul2, k] = m, son = (k * (mul2 - 1)) / (mul - mul2); if (!Number.isInteger(son)) return null; const dad = son * mul; return { q: `אב מבוגר מבנו פי ${mul}. בעוד ${k} שנים הוא יהיה מבוגר ממנו פי ${mul2}. בן כמה האב היום?`, c: dad, w: [son, dad + k, son * mul2, dad - k, dad + mul, son + k], exp: `נסמן את גיל הבן ב-x. האב בן ${mul}x. בעוד ${k} שנים: ${mul}x + ${k} = ${mul2}(x + ${k}). מכאן x = ${son}, והאב בן ${dad}.` }; },
    () => { const a = r.int(1, 3), b = a + r.int(1, 3), u = r.pick([2, 3, 4, 5, 6]); const diff = (b - a) * u, c = (a + b) * u; return { q: `היחס בין מספר הבנים למספר הבנות בכיתה הוא ${a}:${b}. מספר הבנות גדול ב-${diff} ממספר הבנים. כמה תלמידים בכיתה?`, c, w: [b * u, a * u, c + u, diff * (a + b), c - u, c + diff], exp: `ההפרש בין החלקים הוא ${b - a} חלקים, והם שווים ${diff} תלמידים. כל חלק: ${u}. בסך הכול ${a + b} חלקים: ${a + b} × ${u} = ${c}.` }; },
    () => { const n1 = r.pick([10, 15, 20]), n2 = r.pick([10, 20, 30]), a1 = r.pick([70, 75, 80]), a2 = r.pick([85, 90, 95]); const c = (n1 * a1 + n2 * a2) / (n1 + n2); if (!Number.isInteger(c)) return null; return { q: `בכיתה א' ${n1} תלמידים וממוצע הציונים שלהם ${a1}. בכיתה ב' ${n2} תלמידים וממוצע הציונים שלהם ${a2}. מה ממוצע הציונים של כל התלמידים יחד?`, c, w: [(a1 + a2) / 2, c + 1, c - 1, c + 2, c - 2, a2 - 1], exp: `סכום הציונים: ${n1} × ${a1} + ${n2} × ${a2} = ${n1 * a1 + n2 * a2}. מספר התלמידים: ${n1 + n2}. הממוצע: ${c}. כשהכיתות אינן באותו גודל, אי אפשר לחשב ממוצע פשוט של שני הממוצעים.` }; },
    () => { const D = r.pick([['a × b − a', (a, b) => a * b - a], ['2a + b', (a, b) => 2 * a + b], ['a × a − b', (a, b) => a * a - b], ['(a + b) × 2', (a, b) => (a + b) * 2], ['a × b + b', (a, b) => a * b + b], ['3a − b', (a, b) => 3 * a - b]]), sym = r.pick(['◊', '⊕', '★', '△']); const x = r.int(2, 5), y = r.int(1, 4), z = r.int(1, 4), inner = D[1](x, y), c = D[1](inner, z); if (inner <= 0 || c <= 0) return null; return { q: `הפעולה ${sym} מוגדרת כך: a ${sym} b = ${D[0]}. מהו ערך הביטוי (${x} ${sym} ${y}) ${sym} ${z}?`, c, w: [D[1](x, D[1](y, z)), inner, c + 1, c - 1, D[1](z, inner), c + x, inner + z], exp: `קודם פותרים את הסוגריים: ${x} ${sym} ${y} = ${inner}. אחר כך: ${inner} ${sym} ${z} = ${c}. מציבים את המספרים בהגדרה בדיוק לפי הסדר שלהם.` }; },
    () => { const red = r.int(2, 5), blue = r.int(2, 6), n = red + blue, g = gcd(red, n); return { txt: true, q: `בכד יש ${red} כדורים אדומים ו-${blue} כדורים כחולים. מוציאים כדור אחד באקראי. מה ההסתברות שהוא אדום?`, c: `${red / g}/${n / g}`, w: frWrong([[blue, n], [red, blue], [1, n], [red, n + 1], [1, 2], [red + 1, n]], `${red / g}/${n / g}`), exp: `ההסתברות היא מספר הכדורים האדומים חלקי מספר כל הכדורים: ${red}/${n}${g > 1 ? ' = ' + red / g + '/' + n / g : ''}.` }; },
    () => { const r1 = r.int(1, 3), n1 = r1 + r.int(1, 3), r2 = r.int(1, 3), n2 = r2 + r.int(1, 4), num = r1 * r2, den = n1 * n2, g = gcd(num, den); return { txt: true, q: `בכד א' יש ${n1} כדורים, מתוכם ${r1 === 1 ? 'אחד אדום' : r1 + ' אדומים'}. בכד ב' יש ${n2} כדורים, מתוכם ${r2 === 1 ? 'אחד אדום' : r2 + ' אדומים'}. מוציאים באקראי כדור אחד מכל כד. מה ההסתברות ששני הכדורים אדומים?`, c: `${num / g}/${den / g}`, w: frWrong([[r1 + r2, n1 + n2], [r1 * n2 + r2 * n1, den], [r1, n1], [r2, n2], [num, den + 1], [1, den], [num + 1, den]], `${num / g}/${den / g}`), exp: `ההסתברות לאדום בכד א': ${r1}/${n1}. בכד ב': ${r2}/${n2}. כדי ששניהם יקרו כופלים: ${r1}/${n1} × ${r2}/${n2} = ${num}/${den}${g > 1 ? ' = ' + num / g + '/' + den / g : ''}.` }; },
  ];
  for (;;) {
    const t = r.pick(T)(); if (!t) continue;
    if (t.txt) { const p = pack(r, t.c, r.shuffle(t.w)); if (!p) continue; return { sec: 'math', q: t.q, opts: p.opts, a: p.a, exp: t.exp, ltr: true }; }
    if (!Number.isInteger(t.c)) continue;
    const wrongs = r.shuffle(t.w.map(Number)).filter((v) => v > 0 && isFinite(v) && Number.isInteger(v * 2));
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
  T.push(() => rowPuzzle(r), () => rowPuzzle(r), () => prefPuzzle(r), () => queuePuzzle(r), () => liarPuzzle(r), () => liarPuzzle(r), () => cannotPuzzle(r));
  for (;;) {
    const pend = logicQueue.get(r) || []; const t = pend.length ? pend.shift() : r.pick(T)(); if (!t) continue;
    const p = t.fixed ? pack(r, t.c, t.w) : pack(r, t.c, r.shuffle(t.w));
    if (!p) continue;
    return { sec: 'logic', txt: t.txt, q: t.q, opts: p.opts, a: p.a, exp: t.exp };
  }
}

// ארבעה מקומות בשורה ותנאי שכנות, כמו בשאלת ההיגיון הראשונה במערכת ההדגמה. כל הסידורים נבדקים.
const ROWS = [['במרכז מסחרי יש 4 חנויות סמוכות המסודרות בשורה', 'חנות ה', ['ספרים', 'בגדים', 'נעליים', 'צעצועים', 'פרחים', 'מתנות'], 'איזו חנות נמצאת ליד'], ['על מדף עומדים 4 ספרים בשורה', 'ספר ה', ['שירה', 'בישול', 'טבע', 'היסטוריה', 'מדע'], 'איזה ספר עומד ליד'], ['ברחוב יש 4 בתים סמוכים בשורה', 'הבית ה', ['לבן', 'אדום', 'צהוב', 'כחול', 'ירוק'], 'איזה בית נמצא ליד']];
function rowPuzzle(r) { for (let i = 0; i < 60; i++) { const q = rowTry(r); if (q) return q; } return null; }
function rowTry(r) {
  const [intro, pre, pool, ask] = r.pick(ROWS), it = r.shuffle(pool).slice(0, 4), nm = (i) => pre + it[i], near = (p, a, b) => Math.abs(p.indexOf(a) - p.indexOf(b)) === 1, fem = pre === 'חנות ה';
  const want = r() < 0.15 ? 0 : 1, pairs = r.shuffle([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]), cl = [];
  for (const [a, b] of pairs.slice(0, r.pick([3, 3, 4]))) cl.push({ a, b, yes: cl.length === 0 ? true : r() < 0.35 });
  const sols = P4.filter((p) => cl.every((c) => near(p, c.a, c.b) === c.yes));
  const txt = `${intro}. ${cl.map((c) => `${nm(c.a)} ${c.yes ? '' : 'לא '}${fem ? 'נמצאת' : pre === 'ספר ה' ? 'עומד' : 'נמצא'} ליד ${nm(c.b)}`).join('. ')}.`;
  const x = r.int(0, 3), others = [0, 1, 2, 3].filter((i) => i !== x);
  if (!sols.length) { if (want) return null; return { txt, q: `${ask} ${nm(x)}?`, c: 'אין פתרון', w: others.map(nm), fixed: true, exp: 'אין סידור של ארבעת המקומות שמקיים את כל התנאים יחד, ולכן אין פתרון.' }; }
  if (!want) return null;
  const sets = sols.map((p) => others.filter((o) => near(p, x, o)).join(','));
  if (new Set(sets).size !== 1 || sets[0].includes(',') || cl.some((c) => c.yes && ((c.a === x && String(c.b) === sets[0]) || (c.b === x && String(c.a) === sets[0])))) return null;
  const ans = Number(sets[0]), ord = sols[0].map(nm).join(', ');
  return { txt, q: `${ask} ${nm(x)}?`, c: nm(ans), w: [...r.shuffle(others.filter((o) => o !== ans)).map(nm), 'אין פתרון'], fixed: true, exp: `${sols.length === 2 ? 'הסידור היחיד שמקיים את כל התנאים (או אותו סידור בכיוון ההפוך)' : 'בכל סידור שמקיים את התנאים התשובה זהה. סידור אפשרי אחד'}: ${ord}. לכן ליד ${nm(x)} ${fem ? 'נמצאת' : 'נמצא'} ${nm(ans)}.` };
}
// שלוש העדפות ופריט חדש אחד, עם שתי שאלות על אותו קטע: מה נכון, ומה בוודאות אינו נכון
const PREFS = [
  { a: 'אוהבת לקרוא', A: ['ביוגרפיות', 'ספרי מסע', 'ספרי מדע'], A1: ['ביוגרפיה', 'ספר מסע', 'ספר מדע'], b: 'קוראת רק ספרים', B: ['באנגלית', 'בצרפתית', 'בספרדית'], c: 'מעדיפה', C: ['סיפורים קצרים', 'ספרי שירה'], C1: ['אוסף של סיפורים קצרים', 'ספר שירה'], ev: 'לספריית בית הספר הגיע משלוח חדש של ספרים', one: 'באחד הספרים', it: 'הספר', long: 'ארוך במיוחד', un: 'מה הייתה שפת הספר' },
  { a: 'אוהבת', A: ['חוגי ציור', 'חוגי נגינה', 'חוגי התעמלות'], A1: ['חוג ציור', 'חוג נגינה', 'חוג התעמלות'], b: 'משתתפת רק בחוגים שמתקיימים', B: ['בבוקר', 'בערב', 'אחר הצהריים'], c: 'מעדיפה', C: ['הרצאות', 'סדנאות בישול'], C1: ['הרצאה', 'סדנת בישול'], ev: 'במרכז הקהילתי נפתחו כמה פעילויות חדשות', one: 'באחת הפעילויות', it: 'הפעילות', long: 'לקבוצה קטנה במיוחד', un: 'מתי התקיימה הפעילות' },
  { a: 'אוהבת', A: ['מרקים', 'פשטידות', 'תבשילי קדרה'], A1: ['מרק', 'פשטידה', 'תבשיל קדרה'], b: 'אוכלת רק מאכלים', B: ['חריפים', 'מתוקים', 'חמוצים'], c: 'מעדיפה', C: ['סלטים', 'כריכים'], C1: ['סלט', 'כריך'], ev: 'בחדר האוכל הוגשו כמה מנות חדשות', one: 'באחת המנות', it: 'המנה', long: 'גדולה במיוחד', un: 'מה היה טעם המנה' },
];
const FEMW = ['ביוגרפיה', 'פשטידה', 'הרצאה', 'סדנת בישול'];
function prefPuzzle(r) {
  const d = r.pick(PREFS), food = d.it === 'המנה', n = r.shuffle(NAMES_F).slice(0, 3), ai = r.int(0, 2), [b1, b2] = r.shuffle(d.B), ci = r.int(0, 1), T1 = d.A1[ai], fem = FEMW.includes(T1);
  const was = (x) => `${FEMW.includes(x) ? 'זו הייתה' : 'זה היה'} ${x}`, adj = (x, f) => (food ? x.slice(0, -2) + (f ? 'ה' : '') : x); // חריפים -> חריף / חריפה
  const long = food ? (fem ? 'גדולה במיוחד' : 'גדול במיוחד') : d.it === 'הספר' ? (fem ? 'ארוכה במיוחד' : 'ארוך במיוחד') : 'לקבוצה קטנה במיוחד', itF = d.it !== 'הספר';
  const txt = `${n[0]} ${d.a} ${d.A[ai]}. ${n[1]} ${d.b} ${b1}, ו${n[2]} ${d.c} ${d.C[ci]}. ${d.ev}. ${n[0]} ו${n[1]} מצאו עניין משותף ${d.one}. ${n[2]}, לעומת זאת, לא התעניינה ${itF ? 'בה' : 'בו'} כלל.`;
  const full = (b) => `${was(T1)} ${adj(b, fem)}.`;
  const q1 = { txt, q: 'איזה מהמשפטים הבאים נכון?', c: full(b1), w: [`${was(d.C1[ci])}.`, full(b2), `לא ניתן לדעת ${d.un}.`], fixed: true, exp: `${n[0]} התעניינה, ולכן ${was(T1)}. גם ${n[1]} התעניינה, ולכן ${d.it} ${itF ? 'הייתה' : 'היה'} ${adj(b1, itF)}. מכאן: ${full(b1)}` };
  const q2 = { txt, q: 'איזה מהמשפטים הבאים בוודאות אינו נכון?', c: full(b2), w: [full(b1), `${was(T1)} ${long}.`, `${n[2]} לא התעניינה ב${d.it.slice(1)}.`], fixed: true, exp: `${n[1]} התעניינה, ולכן ${d.it} ${itF ? 'הייתה' : 'היה'} ${adj(b1, itF)} ולא ${adj(b2, itF)}. המשפטים האחרים נכונים או אפשריים לפי הקטע.` };
  logicQueue.set(r, [q2]);
  return q1;
}

// כל הסידורים האפשריים של n פריטים
function perms(n) { const out = []; (function go(a, rest) { if (!rest.length) return out.push(a); rest.forEach((x, i) => go([...a, x], [...rest.slice(0, i), ...rest.slice(i + 1)])); })([], [...Array(n).keys()]); return out; }
const logicQueue = new WeakMap();
const P5 = perms(5), P4 = perms(4), ORD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];
// חידת תור: מוסיפים רמזים נכונים עד שנשאר פתרון אחד בלבד. הבדיקה עוברת על כל הסידורים האפשריים.
function queuePuzzle(r) {
  const n = r.pick([4, 5, 5]), all = n === 5 ? P5 : P4, names = r.shuffle(NAMES_M).slice(0, n), truth = r.pick(all); // truth[i] = מי עומד במקום i
  const pos = (perm, who) => perm.indexOf(who);
  const mk = () => { const a = r.int(0, n - 1); let b = r.int(0, n - 1); if (a === b) b = (a + 1) % n; const pa = pos(truth, a), pb = pos(truth, b), k = r.int(0, 5);
    if (k === 0 && pa < pb) return { t: `${names[a]} עומד לפני ${names[b]}, אך לא בהכרח מיד לפניו`, f: (p) => pos(p, a) < pos(p, b) };
    if (k === 1 && pb - pa === 1) return { t: `${names[b]} עומד מיד אחרי ${names[a]}`, f: (p) => pos(p, b) - pos(p, a) === 1 };
    if (k === 2 && (pa === 0 || pa === n - 1)) return { t: `${names[a]} עומד ${pa === 0 ? 'ראשון' : 'אחרון'} בתור`, f: (p) => pos(p, a) === pa };
    if (k === 3 && Math.abs(pa - pb) === 2) return { t: `בין ${names[a]} ל${names[b]} עומד בדיוק אדם אחד`, f: (p) => Math.abs(pos(p, a) - pos(p, b)) === 2 };
    if (k === 4 && Math.abs(pa - pb) > 1) return { t: `${names[a]} אינו עומד ליד ${names[b]}`, f: (p) => Math.abs(pos(p, a) - pos(p, b)) > 1 };
    if (k === 5 && pa !== 0 && pa !== n - 1) return { t: `${names[a]} אינו עומד בקצה התור`, f: (p) => pos(p, a) !== 0 && pos(p, a) !== n - 1 };
    return null; };
  const clues = [], seen = new Set(); let left = all, guard = 0;
  const open = r() < 0.2, maxClues = open ? 2 : 6;
  while (left.length > 1 && clues.length < maxClues && guard++ < 200) { const c = mk(); if (!c || seen.has(c.t)) continue; const nl = left.filter(c.f); if (nl.length === left.length) continue; seen.add(c.t); clues.push(c); left = nl; }
  const ask = r.int(0, n - 1), cand = [...new Set(left.map((p) => p[ask]))];
  const head = `${n === 5 ? 'חמישה' : 'ארבעה'} חברים, ${names.slice(0, -1).join(', ')} ו${names[n - 1]}, עומדים בתור. ${clues.map((c) => c.t).join('. ')}. מי עומד ${ORD[ask]} בתור?`;
  if (cand.length > 1) { if (cand.length < 2 || clues.length < 2) return null; return { q: head, c: 'אי אפשר לדעת', w: r.shuffle(cand.map((i) => names[i])).concat(names.filter((_, i) => !cand.includes(i))).slice(0, 3), exp: `הרמזים אינם מספיקים: במקום ה${ORD[ask]} יכולים לעמוד ${cand.map((i) => names[i]).join(' או ')}, וכל אחת מהאפשרויות מתיישבת עם כל הרמזים.` }; }
  if (left.length !== 1) return null;
  const order = left[0].map((i) => names[i]);
  // שאלה נוספת סביב אותו נושא, כמו במבחן
  { const a2 = r.int(0, n - 2), b2 = r.int(a2 + 1, n - 1), between = b2 - a2 - 1, stem = head.slice(0, head.lastIndexOf('. ') + 2);
    const q2 = { q: `${stem}כמה חברים עומדים בתור בין ${order[a2]} ל${order[b2]}?`, c: String(between), w: ['0', '1', '2', '3'].filter((v) => v !== String(between)), exp: `הסידור היחיד שמתיישב עם כל הרמזים: ${order.join(', ')}. בין ${order[a2]} ל${order[b2]} עומדים ${between}.`, fixed: true };
    logicQueue.set(r, [q2]); }
  return { q: head, c: names[truth[ask]], w: [...r.shuffle(names.filter((_, i) => i !== truth[ask])).slice(0, r() < 0.5 ? 3 : 2), 'אי אפשר לדעת'], exp: `יש רק סידור אחד שמתיישב עם כל הרמזים: ${order.join(', ')} (מהראשון לאחרון). לכן ${names[truth[ask]]} עומד ${ORD[ask]}.` };
}
// "איזה משפט אינו יכול להיות נכון": שלושה משפטים אפשריים באחד הסידורים לפחות, ואחד שאינו אפשרי באף סידור
function cannotPuzzle(r) {
  const n = 4, names = r.shuffle(NAMES_F).slice(0, n), truth = r.pick(P4), pos = (p, w) => p.indexOf(w), DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי'];
  const clues = [], seen = new Set(); let left = P4, g = 0;
  while (clues.length < 2 && g++ < 100) { const a = r.int(0, 3); let b = r.int(0, 3); if (a === b) b = (a + 1) % 4; const pa = pos(truth, a), pb = pos(truth, b), k = r.int(0, 2); let c = null;
    if (k === 0 && pa < pb) c = { t: `${names[a]} נבחנת לפני ${names[b]}`, f: (p) => pos(p, a) < pos(p, b) };
    if (k === 1 && pb - pa === 1) c = { t: `${names[b]} נבחנת יום אחד אחרי ${names[a]}`, f: (p) => pos(p, b) - pos(p, a) === 1 };
    if (k === 2 && pa !== 0) c = { t: `${names[a]} אינה נבחנת ביום ראשון`, f: (p) => pos(p, a) !== 0 };
    if (!c || seen.has(c.t)) continue; const nl = left.filter(c.f); if (nl.length === left.length) continue; seen.add(c.t); clues.push(c); left = nl; }
  if (clues.length < 2 || left.length < 3) return null;
  const can = [], cannot = [];
  for (let w = 0; w < n; w++) for (let d = 0; d < n; d++) (left.some((p) => p[d] === w) ? can : cannot).push(`${names[w]} נבחנת ביום ${DAYS[d]}`);
  if (!cannot.length || can.length < 3) return null;
  const c = r.pick(cannot);
  return { q: `ארבע תלמידות, ${names.slice(0, 3).join(', ')} ו${names[3]}, נבחנות בעל פה בימים ראשון עד רביעי, אחת בכל יום. ${clues.map((x) => x.t).join('. ')}. איזה מהמשפטים הבאים אינו יכול להיות נכון?`, c, w: r.shuffle(can).slice(0, 3), exp: `בודקים כל משפט מול הנתונים. לשלושת המשפטים האחרים אפשר למצוא סידור שמתיישב עם כל הנתונים, ולכן הם אפשריים. המשפט "${c}" סותר את הנתונים בכל סידור אפשרי.` };
}
// קטעים קצרים: מה נובע בהכרח. [שאלה, תשובה נכונה, מסיחים, הסבר]
export const PASSAGES = [
  ['בסקר שנערך בעיר נמצא שרוב התושבים שמגיעים לעבודה באופניים מרוצים מהדרך לעבודה, ואילו רוב הנוסעים ברכב פרטי אינם מרוצים ממנה. מה נובע מכך בהכרח?', 'לפחות חלק מרוכבי האופניים מרוצים מהדרך לעבודה', ['הרכיבה על אופניים היא שגורמת לשביעות הרצון', 'כל מי שנוסע ברכב פרטי אינו מרוצה מהדרך לעבודה', 'אם כל התושבים יעברו לאופניים, כולם יהיו מרוצים'], 'הסקר מתאר מצב ואינו מוכיח סיבה. "רוב" אינו "כולם". הדבר היחיד שנובע בוודאות הוא שיש רוכבי אופניים מרוצים.'],
  ['כל העובדים במחלקת הכספים עברו השתלמות מחשבים. דנה לא עברה השתלמות מחשבים. מה נובע מכך בהכרח?', 'דנה אינה עובדת במחלקת הכספים', ['דנה עובדת במחלקה אחרת באותה חברה', 'רק עובדי מחלקת הכספים עברו השתלמות מחשבים', 'דנה תעבור השתלמות מחשבים בקרוב'], 'אילו דנה עבדה במחלקת הכספים, היא הייתה עוברת את ההשתלמות. היא לא עברה, ולכן אינה עובדת שם. לא נאמר היכן היא כן עובדת.'],
  ['בחנות מסוימת, כל מוצר שמחירו גבוה מ-100 שקלים נמכר עם תעודת אחריות. המעיל שקנה יואב נמכר בלי תעודת אחריות. מה נובע מכך בהכרח?', 'מחיר המעיל אינו גבוה מ-100 שקלים', ['המעיל שקנה יואב פגום', 'כל מוצר שנמכר עם אחריות עולה יותר מ-100 שקלים', 'מחיר המעיל הוא בדיוק 100 שקלים'], 'אילו המעיל עלה יותר מ-100 שקלים, הוא היה נמכר עם אחריות. הוא נמכר בלי אחריות, ולכן מחירו 100 שקלים או פחות.'],
  ['בשנה שעברה גדל מספר המבקרים במוזיאון ב-20%, אך סך ההכנסות ממכירת כרטיסים לא השתנה. מה נובע מכך בהכרח?', 'ההכנסה הממוצעת ממבקר ירדה', ['מחיר הכרטיס הרגיל ירד', 'המוזיאון הפסיד כסף בשנה שעברה', 'מספר המבקרים יגדל גם השנה'], 'אותן הכנסות מתחלקות על יותר מבקרים, ולכן הממוצע למבקר ירד. ייתכן שמחיר הכרטיס לא השתנה, ורק נכנסו יותר מבקרים בחינם או בהנחה.'],
  ['רק תלמידים שהגישו את כל העבודות מקבלים אישור לגשת לבחינה. מיכל קיבלה אישור לגשת לבחינה. מה נובע מכך בהכרח?', 'מיכל הגישה את כל העבודות', ['כל מי שהגיש את כל העבודות ניגש לבחינה', 'מיכל הצליחה בבחינה', 'מי שלא ניגש לבחינה לא הגיש את כל העבודות'], 'האישור ניתן רק למי שהגיש את כל העבודות. מיכל קיבלה אישור, ולכן הגישה את כולן. לא נאמר שכל מי שהגיש אכן ניגש.'],
  ['אף אחד מחברי המקהלה אינו מנגן בכינור. חלק מתלמידי כיתה ח\' הם חברי המקהלה. מה נובע מכך בהכרח?', 'חלק מתלמידי כיתה ח\' אינם מנגנים בכינור', ['אף תלמיד בכיתה ח\' אינו מנגן בכינור', 'כל מי שאינו מנגן בכינור חבר במקהלה', 'חלק מתלמידי כיתה ח\' מנגנים בכינור'], 'התלמידים שחברים במקהלה אינם מנגנים בכינור. על שאר תלמידי הכיתה לא נאמר דבר, ולכן אי אפשר לקבוע שום דבר לגביהם.'],
  ['אם משלוח יוצא מהמחסן עד השעה 12:00, הוא מגיע ליעדו באותו יום. המשלוח של רינה לא הגיע ליעדו באותו יום. מה נובע מכך בהכרח?', 'המשלוח של רינה לא יצא מהמחסן עד השעה 12:00', ['המשלוח של רינה יצא מהמחסן בדיוק בשעה 12:00', 'משלוח שיוצא אחרי 12:00 לעולם אינו מגיע באותו יום', 'המשלוח של רינה אבד בדרך'], 'אילו המשלוח היה יוצא עד 12:00, הוא היה מגיע באותו יום. הוא לא הגיע, ולכן לא יצא עד 12:00. על משלוחים שיוצאים מאוחר יותר הכלל אינו אומר דבר.'],
  ['במפעל שלוש מכונות. מכונה א\' מייצרת ביום יותר יחידות ממכונה ב\', ומכונה ג\' מייצרת ביום פחות יחידות ממכונה ב\'. איזה מהמשפטים הבאים אינו יכול להיות נכון?', 'מכונה ג\' מייצרת יותר יחידות ממכונה א\'', ['מכונה א\' מייצרת פי שניים יחידות ממכונה ג\'', 'שלוש המכונות מייצרות יחד 100 יחידות ביום', 'מכונה ב\' מייצרת 40 יחידות ביום'], 'מהנתונים עולה הסדר: א\' מייצרת הכי הרבה, אחריה ב\', ואחריה ג\'. לכן ג\' אינה יכולה לייצר יותר מ-א\'. שאר המשפטים אפשריים.'],
  ['בבניין מגורים, כל הדירות בקומה השלישית פונות לים. הדירה של משפחת לוי אינה פונה לים. מה נובע מכך בהכרח?', 'הדירה של משפחת לוי אינה בקומה השלישית', ['הדירה של משפחת לוי בקומה נמוכה מהשלישית', 'רק דירות בקומה השלישית פונות לים', 'הדירה של משפחת לוי פונה לרחוב'], 'כל דירות הקומה השלישית פונות לים. דירה שאינה פונה לים אינה יכולה להיות בקומה השלישית. לא נאמר באיזו קומה היא כן נמצאת.'],
  ['בתחרות ריצה השתתפו חמישה רצים. יעל סיימה לפני תמר, ותמר סיימה לפני נועה. איזה מהמשפטים הבאים נכון בהכרח?', 'יעל סיימה לפני נועה', ['יעל סיימה ראשונה', 'נועה סיימה אחרונה', 'תמר סיימה שלישית'], 'יעל לפני תמר ותמר לפני נועה, ולכן יעל לפני נועה. על שני הרצים האחרים לא נאמר דבר, ולכן אי אפשר לדעת מי היה ראשון או אחרון.'],
];

// חידת "מי דובר אמת": בדיוק אחד מהשלושה דובר אמת (או בדיוק אחד משקר), ורק אחד עשה את המעשה
function liarPuzzle(r) {
  const names = r.shuffle(NAMES_M).slice(0, 3), act = r.pick([['שבר את האגרטל', 'שברתי', 'שבר'], ['אכל את העוגה', 'אכלתי', 'אכל'], ['השאיר את האור דולק', 'השארתי את האור דולק', 'השאיר את האור דולק'], ['איחר לשיעור', 'איחרתי', 'איחר']]);
  const short = act[2] === 'השאיר את האור דולק' ? ['השארתי', 'השאיר'] : [act[1], act[2]];
  const oneTrue = r() < 0.6;
  for (let tries = 0; tries < 60; tries++) {
    const st = names.map((_, i) => { const k = r.int(0, 3), o = (i + r.int(1, 2)) % 3;
      if (k === 0) return { t: `אני ${short[0]}`, f: (c) => c === i };
      if (k === 1) return { t: `לא אני ${short[1]}`, f: (c) => c !== i };
      if (k === 2) return { t: `${names[o]} ${short[1]}`, f: (c) => c === o };
      return { t: `${names[o]} לא ${short[1]}`, f: (c) => c !== o }; });
    const ok = [0, 1, 2].filter((c) => st.filter((x) => x.f(c)).length === (oneTrue ? 1 : 2));
    if (ok.length !== 1) continue;
    const c = ok[0], who = st.map((x, i) => `${names[i]} ${x.f(c) ? 'דובר אמת' : 'משקר'}`).join(', ');
    return { fixed: true, q: `אחד משלושה חברים ${act[0]}. ${st.map((x, i) => `${names[i]} אמר: "${x.t}"`).join('. ')}. ידוע ש${oneTrue ? 'רק אחד מהשלושה דובר אמת' : 'רק אחד מהשלושה משקר'}. מי ${act[0]}?`, c: names[c], w: [...names.filter((_, i) => i !== c), 'אי אפשר לדעת'], exp: `בודקים כל אפשרות. רק אם ${names[c]} הוא ש${act[0]}, מתקבל ש${oneTrue ? 'בדיוק אחד דובר אמת' : 'בדיוק אחד משקר'}: ${who}. בשתי האפשרויות האחרות התנאי אינו מתקיים.` };
  }
  return null;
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

const ARROW = `<svg viewBox="0 0 40 84" width="34" height="72" aria-hidden="true"><path d="M6 42h26M24 34l8 8-8 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const QM = (size) => QMARK.replace('width="84" height="84"', `width="${size}" height="${size}"`);
function figWrongs(r, correct, attrs) {
  const w = r.shuffle([
    { ...correct, rot: (correct.rot + 1) % 8 }, { ...correct, rot: (correct.rot + 7) % 8 }, { ...correct, rot: (correct.rot + 2) % 8 }, { ...correct, rot: (correct.rot + 4) % 8 },
    { ...correct, fill: (correct.fill + 1) % 3 }, { ...correct, fill: (correct.fill + 2) % 3 },
    ...(correct.dots < 4 ? [{ ...correct, dots: correct.dots + 1 }] : []), ...(correct.dots > 0 ? [{ ...correct, dots: correct.dots - 1 }] : []),
    ...(correct.sides < 7 ? [{ ...correct, sides: correct.sides + 1 }] : []), ...(correct.sides > 3 ? [{ ...correct, sides: correct.sides - 1 }] : []),
  ]);
  w.sort((x, y) => (attrs.some((k) => x[k] !== correct[k]) ? 0 : 1) - (attrs.some((k) => y[k] !== correct[k]) ? 0 : 1));
  return w;
}
const AT = { rot: 'מיקום הנקודה הכתומה', fill: 'המילוי', dots: 'מספר הנקודות השחורות', sides: 'מספר הצלעות' };
// מטריצה 3×3: תכונה אחת משתנה לאורך השורה, ותכונה אחרת לאורך הטור. המשבצת האחרונה חסרה.
function matrixQ(r) {
  const [ra, ca] = r.shuffle(['rot', 'fill', 'dots', 'sides']).slice(0, 2), rs = r.pick([1, 2, 3]), cs = r.pick([1, 2, 3]);
  const base = { sides: r.int(3, 5), rot: r.int(0, 7), fill: r.int(0, 2), dots: r.int(0, 2) };
  const set = (st, a, i, step) => { if (a === 'rot') st.rot = (base.rot + step * i) % 8; if (a === 'fill') st.fill = (base.fill + i) % 3; if (a === 'dots') st.dots = Math.min(4, base.dots + i); if (a === 'sides') st.sides = base.sides + i; };
  const cell = (row, col) => { const st = { ...base }; set(st, ra, col, rs); set(st, ca, row, cs); return st; };
  const correct = cell(2, 2), p = pack(r, correct, figWrongs(r, correct, [ra, ca]), JSON.stringify);
  if (!p) return null;
  let grid = '';
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) grid += row === 2 && col === 2 ? QM(84) : shapeSvg(cell(row, col));
  return { sec: 'fig', q: 'איזו צורה משלימה את הטבלה?', fig: `<div class="figgrid" dir="ltr">${grid}</div>`, opts: ['א', 'ב', 'ג', 'ד'], optFigs: p.opts.map((x) => shapeSvg(x, 96)), a: p.a, exp: `בכל שורה, משמאל לימין, משתנה ${AT[ra]}. בכל טור, מלמעלה למטה, משתנה ${AT[ca]}. הצורה החסרה ממשיכה את שני השינויים יחד.` };
}
// אנלוגיה צורנית: אותו שינוי שהפך את הצורה הראשונה לשנייה חל גם על השלישית
function figAnalogyQ(r) {
  const attrs = r.shuffle(['rot', 'fill', 'dots', 'sides']).slice(0, r.pick([1, 2, 2])), rs = r.pick([1, 2, 3, 5, 6]);
  const tr = (st) => { const o = { ...st }; if (attrs.includes('rot')) o.rot = (st.rot + rs) % 8; if (attrs.includes('fill')) o.fill = (st.fill + 1) % 3; if (attrs.includes('dots')) o.dots = st.dots + 1; if (attrs.includes('sides')) o.sides = st.sides + 1; return o; };
  const A = { sides: r.int(3, 5), rot: r.int(0, 7), fill: r.int(0, 2), dots: r.int(0, 2) }, C = { sides: r.int(3, 5), rot: r.int(0, 7), fill: r.int(0, 2), dots: r.int(0, 2) };
  if (JSON.stringify(A) === JSON.stringify(C)) return null;
  const correct = tr(C), p = pack(r, correct, [C, ...figWrongs(r, correct, attrs)], JSON.stringify);
  if (!p) return null;
  const parts = attrs.map((a) => a === 'rot' ? `הנקודה הכתומה זזה ${(rs > 4 ? 8 - rs : rs) * 45} מעלות ${rs > 4 ? 'נגד' : 'עם'} כיוון השעון` : a === 'fill' ? 'המילוי מתחלף לבא בתור (לבן, כהה, אפור)' : a === 'dots' ? 'נוספת נקודה שחורה אחת' : 'נוספת צלע אחת');
  return { sec: 'fig', q: 'הצורה הראשונה הפכה לשנייה. איזו צורה מתקבלת כשאותו שינוי חל על הצורה השלישית?', fig: `<div class="figrow" dir="ltr">${shapeSvg(A)}${ARROW}${shapeSvg(tr(A))}</div><div class="figrow" dir="ltr">${shapeSvg(C)}${ARROW}${QMARK}</div>`, opts: ['א', 'ב', 'ג', 'ד'], optFigs: p.opts.map((x) => shapeSvg(x, 72)), a: p.a, exp: `השינוי בין הצורה הראשונה לשנייה: ${parts.join(', ו')}. אותו שינוי בדיוק חל על הצורה השלישית.` };
}
const cellBox = (inner, size = 84) => `<svg viewBox="0 0 84 84" width="${size}" height="${size}" role="img" aria-label="צורה"><rect x="1" y="1" width="82" height="82" rx="8" fill="#fff" stroke="#d5daea"/>${inner}</svg>`;
const ST = `fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
function finishMatrix(r, cells, miss, correctSvg, wrongSvgs, exp) {
  const p = pack(r, correctSvg, wrongSvgs);
  if (!p) return null;
  let grid = ''; cells.forEach((c, i) => (grid += i === miss ? QM(84) : c));
  return { sec: 'fig', q: 'מהו החלק החסר?', fig: `<div class="figgrid" dir="ltr">${grid}</div>`, opts: ['1', '2', '3', '4'], optFigs: p.opts, a: p.a, exp };
}
// הצורה השלישית בכל שורה היא שתי הראשונות, זו על גבי זו
const PRIM = { h: `<line x1="16" y1="42" x2="68" y2="42" ${ST}/>`, v: `<line x1="42" y1="16" x2="42" y2="68" ${ST}/>`, d1: `<line x1="20" y1="20" x2="64" y2="64" ${ST}/>`, d2: `<line x1="64" y1="20" x2="20" y2="64" ${ST}/>`, c: `<circle cx="42" cy="42" r="26" ${ST}/>`, c2: `<circle cx="42" cy="42" r="12" ${ST}/>`, dot: `<circle cx="42" cy="42" r="5" fill="${INK}"/>`, sq: `<rect x="18" y="18" width="48" height="48" ${ST}/>`, tri: `<polygon points="42,14 68,64 16,64" ${ST}/>`, dia: `<polygon points="42,12 72,42 42,72 12,42" ${ST}/>` };
const PK = Object.keys(PRIM), drawSet = (set, size) => cellBox([...set].sort().map((k) => PRIM[k]).join(''), size);
function overlayMatrixQ(r) {
  const rows = [];
  for (let i = 0; i < 3; i++) { const ks = r.shuffle(PK), na = r.pick([1, 1, 2]), A = ks.slice(0, na), B = ks.slice(na, na + r.pick([1, 1, 2])); rows.push([A, B, [...A, ...B]]); }
  const col = r.pick([2, 2, 2, 0, 1]), miss = 6 + col, ans = rows[2][col], other = PK.filter((k) => !rows[2][2].includes(k)), key = (x) => [...x].sort().join('+');
  const cand = col === 2 ? [rows[2][0], rows[2][1], [...ans, other[0]], [...ans.slice(1), other[1]], [...rows[2][0], other[0]]] : [rows[2][2], rows[2][col === 0 ? 1 : 0], [...ans, other[0]], [other[1]], [...ans.slice(1), other[0]]];
  const seen = new Set([key(ans)]), wrongs = [];
  for (const c of r.shuffle(cand)) { if (!c.length || seen.has(key(c))) continue; seen.add(key(c)); wrongs.push(drawSet(c, 96)); }
  return finishMatrix(r, rows.flat().map((x) => drawSet(x)), miss, drawSet(ans, 96), wrongs, 'בכל שורה, הצורה השלישית מתקבלת כשמניחים את שתי הצורות הראשונות זו על גבי זו. לכן הצורה החסרה היא זו שמשלימה את החיבור בשורה השלישית.');
}
// בכל שורה ובכל טור מופיעים כל שלוש הצורות וכל שלוש הכמויות, פעם אחת כל אחת
const SHP = { circle: (x, y, f) => `<circle cx="${x}" cy="${y}" r="9" fill="${f}" stroke="${INK}" stroke-width="2.5"/>`, square: (x, y, f) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" fill="${f}" stroke="${INK}" stroke-width="2.5"/>`, triangle: (x, y, f) => `<polygon points="${x},${y - 10} ${x + 10},${y + 8} ${x - 10},${y + 8}" fill="${f}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`, diamond: (x, y, f) => `<polygon points="${x},${y - 11} ${x + 9},${y} ${x},${y + 11} ${x - 9},${y}" fill="${f}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` };
const FILLS = { black: INK, white: '#fff', gray: '#aab3cc' }, FNAME = { black: 'כהה', white: 'לבן', gray: 'אפור' }, SNAME = { circle: 'עיגול', square: 'ריבוע', triangle: 'משולש', diamond: 'מעוין' };
const drawCount = (shape, n, fill, size) => { const xs = n === 1 ? [42] : n === 2 ? [29, 55] : [18, 42, 66]; return cellBox(xs.map((x) => SHP[shape](x, 42, FILLS[fill])).join(''), size); };
function latinMatrixQ(r) {
  const shapes = r.shuffle(Object.keys(SHP)).slice(0, 3), fills = r.shuffle(['black', 'white', 'gray']), counts = r.shuffle([1, 2, 3]);
  const cell = (row, col) => ({ shape: shapes[(row + col) % 3], n: counts[(row + 2 * col) % 3] }), fillOf = (n) => fills[n - 1];
  const miss = r.pick([8, 8, 8, 7, 6, 5]), mr = Math.floor(miss / 3), mc = miss % 3, a = cell(mr, mc);
  const draw = (c, size, f) => drawCount(c.shape, c.n, f || fillOf(c.n), size);
  const others = [1, 2, 3].filter((n) => n !== a.n), oshape = shapes.filter((x) => x !== a.shape);
  const wrongs = r.shuffle([draw({ shape: a.shape, n: others[0] }, 96), draw({ shape: a.shape, n: others[1] }, 96), draw({ shape: oshape[0], n: a.n }, 96), draw({ shape: oshape[1], n: a.n }, 96), draw(a, 96, fillOf(others[0]))]);
  const cells = []; for (let i = 0; i < 9; i++) cells.push(draw(cell(Math.floor(i / 3), i % 3)));
  return finishMatrix(r, cells, miss, draw(a, 96), wrongs, `בכל שורה ובכל טור מופיעים שלוש הצורות ושלוש הכמויות, פעם אחת כל אחת. הצבע נקבע לפי הכמות: צורה אחת בצבע ${FNAME[fillOf(1)]}, שתיים בצבע ${FNAME[fillOf(2)]}, שלוש בצבע ${FNAME[fillOf(3)]}. לפי השורה והטור של המשבצת החסרה, חסרה בה הצורה ${SNAME[a.shape]}, בכמות ${a.n}.`);
}
// בכל שורה הצורה מסתובבת רבע סיבוב בכל צעד
const GLYPH = [`<polyline points="26,18 26,62 58,62" ${ST}/>`, `<path d="M42 66V22M26 38l16-16 16 16" ${ST}/>`, `<polygon points="22,62 22,22 62,62" ${ST}/>`, `<path d="M20 62A42 42 0 0 1 62 20" ${ST}/>`, `<path d="M26 66V18h30l-10 11 10 11H26" ${ST}/>`, `<path d="M20 24h44M42 24v40" ${ST}/>`];
const drawRot = (g, q, size) => cellBox(`<g transform="rotate(${q * 90} 42 42)">${GLYPH[g]}</g>`, size);
function rotMatrixQ(r) {
  const gs = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3), step = r.pick([1, 3]), start = [r.int(0, 3), r.int(0, 3), r.int(0, 3)];
  const rot = (row, col) => (start[row] + step * col) % 4, miss = r.pick([8, 8, 7, 6, 5, 4]), mr = Math.floor(miss / 3), mc = miss % 3, a = rot(mr, mc);
  const cells = []; for (let i = 0; i < 9; i++) cells.push(drawRot(gs[Math.floor(i / 3)], rot(Math.floor(i / 3), i % 3)));
  return finishMatrix(r, cells, miss, drawRot(gs[mr], a, 96), [1, 2, 3].map((d) => drawRot(gs[mr], (a + d) % 4, 96)), `בכל שורה אותה צורה מסתובבת רבע סיבוב ${step === 1 ? 'עם' : 'נגד'} כיוון השעון בכל צעד, משמאל לימין. הצורה החסרה היא הצורה של השורה, במצב הסיבוב המתאים למקומה.`);
}
const figSeriesQ = figQ;
function figMixQ(r) { for (;;) { const q = r.pick([overlayMatrixQ, overlayMatrixQ, overlayMatrixQ, latinMatrixQ, latinMatrixQ, latinMatrixQ, rotMatrixQ, rotMatrixQ, rotMatrixQ, matrixQ, figSeriesQ])(r); if (q) return q; } }

// ---------- זריזות ודיוק ----------
const CH = '2345679ACEFHKMNPRTWXY';
function speedQ(r) { const k = r.int(0, 2); return k === 0 ? speedSame(r) : k === 1 ? speedDigit(r) : speedPairs(r); }
// זיהוי ספרה: כמה פעמים מופיעה ספרה בשורת ספרות
function speedDigit(r) {
  const d = r.int(2, 9), near = { 3: 8, 8: 3, 6: 9, 9: 6, 2: 7, 7: 2, 5: 6, 4: 9 }[d], len = r.int(22, 30), want = r.int(3, 7), a = [];
  for (let i = 0; i < len; i++) { let c; do c = r() < 0.3 ? near : r.int(0, 9); while (c === d); a.push(c); }
  r.shuffle([...Array(len).keys()]).slice(0, want).forEach((i) => (a[i] = d));
  const str = a.join('').replace(/(.{5})/g, '$1 ').trim();
  const p = pack(r, want, r.shuffle([want - 1, want + 1, want + 2, want - 2].filter((v) => v > 0)));
  if (!p) return speedSame(r);
  return { sec: 'speed', q: `כמה פעמים מופיעה הספרה ${d} בשורה הזאת?`, big: str, opts: p.opts.map(String), a: p.a, ltr: true, exp: `הספרה ${d} מופיעה ${want} פעמים. כדאי לעבור על השורה פעם אחת, קבוצה אחרי קבוצה, ולספור רק את הספרה המבוקשת.` };
}
// צמדי תווים: כמה מהצמדים זהים לחלוטין
function speedPairs(r) {
  const N = 5, same = r.int(1, 4), idx = new Set(r.shuffle([0, 1, 2, 3, 4]).slice(0, same)), rows = [];
  for (let i = 0; i < N; i++) { const len = r.int(6, 8), a = Array.from({ length: len }, () => CH[r.int(0, CH.length - 1)]), b = a.slice();
    if (!idx.has(i)) { const j = r.int(0, len - 2); if (r() < 0.5 && b[j] !== b[j + 1]) [b[j], b[j + 1]] = [b[j + 1], b[j]]; else { let c; do c = CH[r.int(0, CH.length - 1)]; while (c === b[j]); b[j] = c; } }
    rows.push(a.join('') + '   |   ' + b.join('')); }
  const p = pack(r, same, r.shuffle([0, 1, 2, 3, 4, 5].filter((v) => v !== same)));
  return { sec: 'speed', q: 'בכמה מחמשת הצמדים שני הצדדים זהים לחלוטין?', pre: rows.join('\n'), opts: p.opts.map(String), a: p.a, ltr: true, exp: `${same} מהצמדים זהים לחלוטין. בכל אחד מהאחרים יש תו אחד שונה, או שני תווים סמוכים שהחליפו מקום.` };
}
function speedSame(r) {
  const len = r.int(8, 11), src = Array.from({ length: len }, () => CH[r.int(0, CH.length - 1)]);
  const dash = r.int(3, len - 3), show = (a) => a.slice(0, dash).join('') + '-' + a.slice(dash).join('');
  const mut = () => { const a = src.slice(), i = r.int(0, len - 2);
    if (r() < 0.5 && a[i] !== a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]]; else { let c; do c = CH[r.int(0, CH.length - 1)]; while (c === a[i]); a[i] = c; }
    return a; };
  const wrongs = []; let g = 0;
  while (wrongs.length < 3 && g++ < 50) { const m = show(mut()); if (m !== show(src) && !wrongs.includes(m)) wrongs.push(m); }
  const p = pack(r, show(src), wrongs);
  if (!p) return speedQ(r);
  return { sec: 'speed', q: 'איזו מהאפשרויות זהה בדיוק למחרוזת הזאת?', big: show(src), opts: p.opts, a: p.a, ltr: true, exp: 'רק האפשרות הנכונה זהה תו אחר תו. בכל אחת מהאחרות הוחלף תו אחד, או ששני תווים סמוכים החליפו מקום. כדאי להשוות בקבוצות של שלושה או ארבעה תווים.' };
}

// ---------- הסקה מתרשים: טבלה או תרשים עמודות, ושלוש שאלות על כל אחד ----------
const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני'];
const numOpts = (r, c, extra = []) => pack(r, c, r.shuffle([c + 10, c - 10, c + 20, c - 20, c + 5, c - 5, ...extra].filter((v) => v > 0 && v !== c)));
function chartSet(r) {
  const out = [];
  if (r() < 0.5) { // טבלה: ארבעה סניפים, ארבעה חודשים
    const topic = r.pick([['מספר הלקוחות בארבעה סניפים של רשת חנויות', 'סניף', ['הצפון', 'המרכז', 'הדרום', 'ירושלים'], 'לקוחות'], ['מספר הספרים שהושאלו בארבע ספריות', 'ספרייה', ['הגליל', 'השרון', 'הנגב', 'העמק'], 'ספרים'], ['מספר הכרטיסים שנמכרו בארבעה מוזיאונים', 'מוזיאון', ['המדע', 'הטבע', 'האמנות', 'ההיסטוריה'], 'כרטיסים']]);
    const unit = topic[1] === 'ספרייה' ? 'ספריית' : topic[1], at = (i) => `ב${unit} ${rows[i]}`, cols = MONTHS.slice(0, 4), rows = topic[2], v = rows.map(() => cols.map(() => r.int(2, 9) * 10));
    const tbl = `<div class="tcap">${topic[0]}, לפי חודש</div><table class="dtable"><tr><th>${topic[1]}</th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>${rows.map((n, i) => `<tr><th>${n}</th>${v[i].map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
    const colSum = cols.map((_, j) => v.reduce((s0, row) => s0 + row[j], 0)), mx = Math.max(...colSum);
    if (colSum.filter((x) => x === mx).length === 1) { const j = colSum.indexOf(mx), p = pack(r, cols[j], cols.filter((_, i) => i !== j)); out.push({ q: `באיזה חודש היה המספר הכולל של ה${topic[3]} בכל ארבעת המקומות הגבוה ביותר?`, opts: p.opts, a: p.a, exp: `מחברים כל עמודה: ${cols.map((c, i) => c + ' ' + colSum[i]).join(', ')}. הסכום הגבוה ביותר הוא ב${cols[j]}.` }); }
    { const i = r.int(0, 3), c = v[i].reduce((a, b) => a + b, 0), p = numOpts(r, c); if (p) out.push({ q: `כמה ${topic[3]} נרשמו ${at(i)} בארבעת החודשים יחד?`, opts: p.opts.map(String), a: p.a, exp: `מחברים את השורה: ${v[i].join(' + ')} = ${c}.` }); }
    { const rise = v.map((row) => row[3] - row[0]), m2 = Math.max(...rise); if (m2 > 0 && rise.filter((x) => x === m2).length === 1) { const i = rise.indexOf(m2), nm = (k) => `${unit} ${rows[k]}`, p = pack(r, nm(i), rows.map((_, k) => nm(k)).filter((_, k) => k !== i)); out.push({ q: `היכן נרשמה העלייה הגדולה ביותר במספר ה${topic[3]} בין ינואר לאפריל?`, opts: p.opts, a: p.a, exp: `מחשבים לכל שורה את ההפרש בין אפריל לינואר: ${rows.map((n, k) => n + ' ' + (rise[k] > 0 ? '+' : '') + rise[k]).join(', ')}. העלייה הגדולה ביותר: ${unit} ${rows[i]}.` }); } }
    { const a = r.int(0, 3), b = (a + r.int(1, 3)) % 4, c = cols.filter((_, j) => v[a][j] > v[b][j]).length, p = pack(r, c, r.shuffle([0, 1, 2, 3, 4].filter((x) => x !== c))); out.push({ q: `בכמה מארבעת החודשים היה מספר ה${topic[3]} ${at(a)} גבוה מהמספר ${at(b)}?`, opts: p.opts.map(String), a: p.a, exp: `משווים חודש אחר חודש: ${cols.map((cn, j) => `${cn} ${v[a][j]} מול ${v[b][j]}`).join(', ')}. ב-${c} חודשים המספר ${at(a)} גבוה יותר.` }); }
    return r.shuffle(out).slice(0, 3).map((q) => ({ sec: 'chart', fig: tbl, ...q }));
  }
  // תרשים עמודות: מדד אחד לאורך שישה חודשים
  const topic = r.pick(['מספר המנויים החדשים בחדר כושר', 'מספר ההזמנות בחנות מקוונת', 'מספר המשתתפים בחוג שחייה']), v = MONTHS.map(() => r.int(2, 9) * 10);
  const W = 320, H = 190, x0 = 34, y0 = 160, bw = 32, gap = 14;
  let svg = '';
  for (let t = 0; t <= 100; t += 20) { const y = y0 - t * 1.4; svg += `<line x1="${x0}" y1="${y}" x2="${W - 6}" y2="${y}" stroke="#d9deec"/><text x="${x0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#636b88" font-family="Arial">${t}</text>`; }
  v.forEach((val, i) => { const x = x0 + 8 + i * (bw + gap); svg += `<rect x="${x}" y="${y0 - val * 1.4}" width="${bw}" height="${val * 1.4}" rx="4" fill="#1b2440"/><text x="${x + bw / 2}" y="${y0 + 15}" text-anchor="middle" font-size="11" fill="#1b2440" font-family="Arial">${MONTHS[i]}</text>`; });
  const fig = `<div class="tcap">${topic}, לפי חודש</div><svg viewBox="0 0 ${W} ${H}" class="tech" style="max-width:420px" role="img" aria-label="תרשים עמודות: ${MONTHS.map((m, i) => m + ' ' + v[i]).join(', ')}"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="#fff" stroke="#d9deec"/>${svg}</svg>`;
  { const c = v.reduce((a, b) => a + b, 0), p = numOpts(r, c, [c + 30, c - 30]); if (p) out.push({ q: 'מה המספר הכולל בששת החודשים יחד?', opts: p.opts.map(String), a: p.a, exp: `קוראים את גובה כל עמודה ומחברים: ${v.join(' + ')} = ${c}.` }); }
  { const d = v.slice(1).map((x, i) => x - v[i]), m = Math.max(...d); if (m > 0 && d.filter((x) => x === m).length === 1) { const i = d.indexOf(m), lab = (k) => `מ${MONTHS[k]} ל${MONTHS[k + 1]}`, p = pack(r, lab(i), r.shuffle([0, 1, 2, 3, 4].filter((k) => k !== i).map(lab))); out.push({ q: 'בין אילו שני חודשים עוקבים נרשמה העלייה הגדולה ביותר?', opts: p.opts, a: p.a, exp: `ההפרשים בין חודש לחודש: ${d.map((x, k) => lab(k) + ' ' + (x > 0 ? '+' : '') + x).join(', ')}. העלייה הגדולה ביותר: ${lab(i)}.` }); } }
  { const th = r.pick([40, 50, 60]), c = v.filter((x) => x > th).length, p = pack(r, c, r.shuffle([0, 1, 2, 3, 4, 5, 6].filter((x) => x !== c))); out.push({ q: `בכמה חודשים היה המספר גבוה מ-${th}?`, opts: p.opts.map(String), a: p.a, exp: `העמודות שגבוהות מ-${th}: ${MONTHS.filter((_, i) => v[i] > th).join(', ') || 'אין'}. בסך הכול ${c}.` }); }
  { const c = v.reduce((a, b) => a + b, 0) / 6; if (Number.isInteger(c)) { const p = numOpts(r, c); if (p) out.push({ q: 'מה הממוצע החודשי בששת החודשים?', opts: p.opts.map(String), a: p.a, exp: `הסכום ${v.reduce((a, b) => a + b, 0)} חלקי 6 חודשים = ${c}.` }); } }
  return r.shuffle(out).slice(0, 3).map((q) => ({ sec: 'chart', fig, ...q }));
}
const chartQueue = new WeakMap();
function chartQ(r) { let q = chartQueue.get(r) || []; while (!q.length) q = chartSet(r); const x = q.shift(); chartQueue.set(r, q); return x; }

// ---------- מחרוזות: זהות או לא זהות, עם זמן קצוב לכל שאלה ----------
function strQ(r) {
  let a, b, same = r() < 0.5, exp;
  if (r() < 0.35) { // רצף של תו אחד שחוזר, כמו בדוגמה שבמערכת ההדגמה: ההבדל הוא באורך הרצף
    const c = CH[r.int(0, CH.length - 1)], k = r.int(6, 9), tail = CH[r.int(0, CH.length - 1)], lead = r() < 0.5;
    const mk = (n) => (lead ? tail + c.repeat(n) : c.repeat(n) + tail);
    a = mk(k); b = same ? a : mk(k + (r() < 0.5 ? 1 : -1)); exp = 'המחרוזות אינן זהות: באחת מהן התו החוזר מופיע פעם אחת יותר.';
  } else {
    const len = r.int(7, 10), x = Array.from({ length: len }, () => CH[r.int(0, CH.length - 1)]), y = x.slice();
    if (!same) { const j = r.int(0, len - 2); if (r() < 0.5 && y[j] !== y[j + 1]) [y[j], y[j + 1]] = [y[j + 1], y[j]]; else { let c; do c = CH[r.int(0, CH.length - 1)]; while (c === y[j]); y[j] = c; } }
    a = x.join(''); b = y.join(''); exp = 'המחרוזות אינן זהות: תו אחד הוחלף, או ששני תווים סמוכים החליפו מקום.';
  }
  return { sec: 'str', q: 'האם המחרוזות זהות?', pre: a + '    ' + b, opts: ['זהות', 'לא זהות'], a: same ? 0 : 1, auto: 7, ltr: false, exp: same ? 'שתי המחרוזות זהות תו אחר תו.' : exp };
}

const GEN = { series: seriesQ, math: mathQ, fig: figMixQ, logic: logicQ, tech: techQ, speed: speedQ, chart: chartQ, str: strQ };
// מחזיר n שאלות שונות זו מזו בפרק נתון
export function generate(sec, n, seed) {
  const r = rng(seed + ':' + sec), out = [], seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < n * 60) {
    const q = GEN[sec](r), k = (q.txt || '') + '|' + q.q + '|' + (q.big || '') + '|' + (q.pre || '') + '|' + (q.fig || '');
    if (seen.has(k)) continue;
    seen.add(k); out.push(q);
  }
  return out;
}
