# מוכנים

אתר תרגול עצמאי לקראת מבחני המיון של מכון תיל: מבחן דוגמא חינמי (14 שאלות), ומסלול מלא ב-180 ש"ח (3 סימולציות של 116 שאלות, תרגול לפי סוג שאלות, פתרונות מוסברים, מעקב התקדמות, גישה ל-90 ימים).

- `public/index.html` דף הבית (ציבורי, לגוגל)
- `public/test.html` + `public/app.js` המבחן, התוצאות, התשלום והמסלול המלא
- `public/admin.html` מסך ניהול (נפתח בקוד `ADMIN_KEY`)
- `public/terms.html` תקנון, פרטיות וביטולים (טיוטה לבדיקת עורך דין)
- `src/gen.js` מחולל השאלות: סדרות, חשבון, צורות, היגיון, הבנה טכנית
- `src/verbal.js` המאגר המילולי: אנלוגיות ואוצר מילים
- `src/worker.js` השרת
- `schema.sql` מבנה מסד הנתונים (Cloudflare D1)
- `test/` בדיקות: `node test/gen.test.mjs`, `python3 test/ui.py <token>`

סודות ב-Worker: `ADMIN_KEY`, `ADMIN_EMAIL`, `MAKE_WEBHOOK_URL`, `MAKE_SECRET`, `PAYMENT_HOOK_SECRET`, `RESEND_API_KEY`, ולפי הצורך `MAIL_FROM`.
כל עוד `MAKE_WEBHOOK_URL` חסר, האתר במצב הדגמה: המסלול נפתח בלי חיוב.
המחיר ומשך הגישה: `PRICE` ו-`ACCESS_DAYS` ב-`wrangler.jsonc`.
