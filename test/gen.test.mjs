import { generate } from '../src/gen.js';
let bad = 0, total = 0;
for (const sec of ['series','math','fig','logic','tech','speed','chart']) for (const seed of ['sample','sim1','sim2','sim3','p1','p2','p3','p4']) {
  const qs = generate(sec, 20, seed);
  if (qs.length < 15) { console.log('SHORT', sec, seed, qs.length); bad++; }
  for (const q of qs) { total++;
    const o = q.optFigs || q.opts;
    if (o.length !== 4 || new Set(o).size !== 4 || q.a < 0 || q.a > 3 || !q.exp || /undefined|NaN/.test(JSON.stringify(q))) { bad++; console.log('BAD', sec, JSON.stringify(q).slice(0,300)); }
  }
}
console.log('total', total, 'bad', bad);
for (const sec of ['series','math','logic','tech']) for (const q of generate(sec, 6, 'show')) console.log(sec, '|', q.q, q.big||'', '|', q.opts.join(' ; '), '| ->', q.opts[q.a], '|', q.exp);
