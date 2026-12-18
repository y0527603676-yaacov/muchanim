# בדיקות קבלה לשיתוף תמורת גישה. מריצים מול שרת מקומי עם FREE_CAP=1.
from playwright.sync_api import sync_playwright
import json, urllib.request, sys
B='http://localhost:8787'; errs=[]
def check(n,c,extra=''):
    print(('OK   ' if c else 'FAIL ')+n+(' '+str(extra) if extra and not c else ''))
    if not c: errs.append(n)
def get(path, vid=None):
    req=urllib.request.Request(B+path, headers={'x-vid':vid} if vid else {})
    try: r=urllib.request.urlopen(req); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
def ctx_new(br, w=390, h=844):
    c=br.new_context(viewport={'width':w,'height':h}); c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('https://wa.me/**', lambda r: r.fulfill(status=200, body='wa'))
    c.add_init_script("navigator.share = function(){ window.__shared=(window.__shared||0)+1; return Promise.resolve(); };")
    return c
def do_sample(pg):
    pg.goto(B+'/test'); pg.wait_for_selector('[data-act=startSample]'); pg.click('[data-act=startSample]')
    for i in range(40):
        pg.wait_for_selector('.opt, .score', timeout=8000)
        if pg.locator('.score').count(): break
        pg.locator('.opt').first.click(); pg.wait_for_timeout(60)
        if pg.locator('.score').count(): break
        if pg.locator('[data-act=next]').count(): pg.click('[data-act=next]')
        pg.wait_for_timeout(60)
    pg.wait_for_selector('.score')
with sync_playwright() as p:
    br=p.chromium.launch(); c=ctx_new(br); pg=c.new_page(); logs=[]; pg.on('pageerror', lambda e: logs.append(str(e)))
    do_sample(pg)
    vid=pg.evaluate("localStorage.getItem('vid')"); code=vid[:8]
    txt=pg.inner_text('#app')
    check('two ways under the score', 'פותחים הכול עכשיו ב-180' in txt and 'משתפים 4 חברות ופותחים בחינם' in txt)
    order=pg.evaluate("(function(){var a=[].slice.call(document.querySelectorAll('#app .card'));return a.map(function(x){return x.className})})()")
    check('offer cards right after the score card', 'score' in order[0] and 'pay' in order[1] and 'deal' in order[2], order[:4])
    check('share text has no score', 'קיבלתי' not in pg.evaluate("decodeURIComponent(document.querySelector('#unlock [data-share=wa]').href)") and ('?r='+code) in pg.evaluate("decodeURIComponent(document.querySelector('#unlock [data-share=wa]').href)"))
    def bar(): return pg.evaluate("document.querySelector('#shBar').getAttribute('aria-valuenow')")
    check('bar starts at 0', bar()=='0')
    pg.click('#unlock [data-act=shareSys]'); pg.wait_for_function("document.querySelector('#shBar').getAttribute('aria-valuenow')==='25'"); check('step 1 -> 25%, message', 'מעולה, עוד 3' in pg.inner_text('#shMsg'))
    check('device share menu opened', pg.evaluate('window.__shared')==1)
    with c.expect_page() as np: pg.click('#unlock [data-share=wa]')
    np.value.close(); pg.wait_for_function("document.querySelector('#shBar').getAttribute('aria-valuenow')==='50'"); check('step 2 -> 50%, message', 'חצי דרך' in pg.inner_text('#shMsg'))
    pg.reload(); pg.wait_for_selector('#shBar'); check('refresh keeps progress (50%)', bar()=='50')
    st,_=get('/api/sim?n=1', vid); check('sim 1 still locked before 4 shares', st==401, st)
    pg.click('#unlock [data-act=shareSys]'); pg.wait_for_function("document.querySelector('#shBar').getAttribute('aria-valuenow')==='75'"); check('step 3 -> 75%, message', 'עוד אחת וזה נפתח' in pg.inner_text('#shMsg'))
    pg.click('#unlock [data-act=shareSys]'); pg.wait_for_selector('#win'); 
    check('step 4 -> celebration text', 'קיבלת! הסימולציה המלאה הראשונה נפתחה' in pg.inner_text('#win'))
    check('confetti shown', pg.locator('.confetti i').count()>20)
    check('one start button', pg.locator('#win button[data-sim="1"]').count()==1 and 'מתחילים עכשיו' in pg.inner_text('#win button[data-sim="1"]'))
    check('second-stage bar shown', pg.locator('#frBar').count()==1 and 'כש-4 חברות ייכנסו מהקישור שלך' in pg.inner_text('#stage2'))
    pg.screenshot(path='/tmp/s_win.png', full_page=False)
    st1,_=get('/api/sim?n=1', vid); st2,_=get('/api/sim?n=2', vid); st3,_=get('/api/sim?n=3', vid); stp,_=get('/api/practice?sec=math', vid)
    check('sim 1 open, sims 2-3 and practice locked', (st1,st2,st3,stp)==(200,403,403,403), (st1,st2,st3,stp))
    # כפתור אחורה: מהסימולציה חוזרים צעד אחד, לא יוצאים מהאתר
    pg.click('#win button[data-sim="1"]'); pg.wait_for_selector('[data-act=startSec], .opt'); url0=pg.url
    pg.go_back(); pg.wait_for_timeout(400); check('back from simulation returns one step, stays on site', pg.url.startswith(B+'/test') and pg.locator('#app').count()==1 and pg.locator('.score, h1').count()>0)
    pg.go_back(); pg.wait_for_timeout(400); check('back from result goes to free home', 'הסימולציה הראשונה שלך פתוחה' in pg.inner_text('#app'), pg.inner_text('#app')[:80])
    check('home: sims 2-3 locked tiles', pg.locator('.tile.locked').count()>=2)
    pg.locator('.tile.locked').first.click(); pg.wait_for_timeout(300); check('locked tile points to stage 2', pg.locator('#stage2.flash').count()==1)
    pg.screenshot(path='/tmp/s_home.png', full_page=True)
    # ארבע חברות ממכשירים שונים; פתיחה חוזרת מאותו מכשיר לא נספרת; המכשיר של המשתפת לא נספר
    pg.goto(B+'/?r='+code); pg.wait_for_timeout(400)
    fr=[]
    for i in range(3):
        fc=ctx_new(br); fp=fc.new_page(); fp.goto(B+'/?r='+code); fp.wait_for_timeout(500)
        if i==0: fp.reload(); fp.wait_for_timeout(400); fp.goto(B+'/?r='+code); fp.wait_for_timeout(400)
        fr.append(fc)
    _,stt=get('/api/share?vid='+vid); check('3 friends counted, repeat and own device ignored', stt['friends']==3 and not stt['full'], stt)
    fc=ctx_new(br); fp=fc.new_page(); fp.goto(B+'/test?r='+code); fp.wait_for_timeout(700)
    _,stt=get('/api/share?vid='+vid); check('4th friend (via /test link) opens the full track', stt['friends']==4 and stt['full'] and stt['expires'], stt)
    st2,_=get('/api/sim?n=2', vid); stp,_=get('/api/practice?sec=math', vid); check('sims 2-3 and practice now open', (st2,stp)==(200,200), (st2,stp))
    pg.goto(B+'/test'); pg.wait_for_selector('[data-sim="3"]'); check('next entry: full track + celebration', 'כל המסלול נפתח לך' in pg.inner_text('#app') and pg.locator('.confetti i').count()>20 and pg.locator('.tile.locked').count()==0)
    pg.reload(); pg.wait_for_selector('[data-sim="3"]'); check('celebration only once', pg.locator('.confetti').count()==0)
    # תקרת הניסוי (FREE_CAP=1): משתפת שנייה מקבלת רק את סימולציה 1
    v2='b'*20
    for i in range(4): urllib.request.urlopen(urllib.request.Request(B+'/api/share/step', data=json.dumps({'vid':v2}).encode(), headers={'content-type':'application/json'}))
    for i in range(4): urllib.request.urlopen(urllib.request.Request(B+'/api/event', data=json.dumps({'name':'ref_open','vid':('c%d'%i)*10,'extra':v2[:8]}).encode(), headers={'content-type':'application/json'}))
    _,s2=get('/api/share?vid='+v2); check('cap reached: sim 1 only, no free full track', s2['sim'] and s2['friends']==4 and not s2['full'] and not s2['capOpen'], s2)
    # הורים: קישור שנפתח ישר על מסך התשלום, ולא נספר כחברה
    c3=ctx_new(br, 820, 1180); p3=c3.new_page(); p3.on('pageerror', lambda e: logs.append(str(e))); do_sample(p3)
    ptxt=p3.evaluate("decodeURIComponent(document.querySelector('[data-share=parent]').href)")
    check('parent text: score, weak area, price, pay link, no personal code', 'קיבלתי' in ptxt and '180' in ptxt and '/test?p=1#pay' in ptxt and '?r=' not in ptxt, ptxt)
    with c3.expect_page() as np: p3.click('[data-share=parent]')
    np.value.close(); p3.wait_for_timeout(400); check('parent share does not advance the bar', p3.evaluate("document.querySelector('#shBar').getAttribute('aria-valuenow')")=='0')
    check('tablet: no horizontal scroll, rtl', not p3.evaluate('document.documentElement.scrollWidth>window.innerWidth') and p3.evaluate("getComputedStyle(document.documentElement).direction")=='rtl')
    p3.screenshot(path='/tmp/s_tablet.png')
    c4=ctx_new(br); p4=c4.new_page(); p4.goto(B+'/test?p=1#pay'); p4.wait_for_selector('#payForm'); check('parent link opens the pay screen', p4.locator('#payForm').count()==1)
    p4.go_back(); p4.wait_for_timeout(400); check('back from pay stays on site', p4.url.startswith(B+'/test') and p4.locator('#payForm').count()==0)
    check('phone: no horizontal scroll', not pg.evaluate('document.documentElement.scrollWidth>window.innerWidth'))
    check('no page errors', not logs, logs)
    br.close()
print('FAILS:', errs); sys.exit(1 if errs else 0)
