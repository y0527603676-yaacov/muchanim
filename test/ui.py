import sys, json
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; TK=sys.argv[1]; errs=[]
def check(name, cond):
    print(('OK   ' if cond else 'FAIL ')+name)
    if not cond: errs.append(name)
with sync_playwright() as p:
    br=p.chromium.launch()
    ctx=br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, locale='he-IL')
    ctx.route('**/fonts.g*/**', lambda r: r.abort()); pg=ctx.new_page(); logs=[]
    pg.on('console', lambda m: logs.append(m.text) if (m.type=='error' and 'ERR_FAILED' not in m.text) else None); pg.on('pageerror', lambda e: logs.append(str(e)))
    pg.goto(B+'/'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/s_home.png', full_page=True)
    check('landing h1', pg.locator('h1').count()==1)
    check('no horizontal scroll landing', pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth'))
    pg.click('#cta1'); pg.wait_for_selector('[data-act=startSample]'); pg.screenshot(path='/tmp/s_intro.png')
    pg.click('[data-act=startSample]'); pg.wait_for_selector('.opt')
    # back from run closes only the run layer, stays on site
    pg.go_back(); pg.wait_for_selector('[data-act=startSample]'); check('back from run -> intro (still /test)', pg.url.endswith('/test'))
    check('continue label', 'ממשיכים' in pg.inner_text('[data-act=startSample]'))
    pg.click('[data-act=startSample]'); pg.wait_for_selector('.opt')
    shots={0:'analog',4:'series',8:'fig',12:'tech'}
    for i in range(14):
        if i in shots: pg.screenshot(path='/tmp/s_q_%s.png'%shots[i])
        check('no hscroll q%d'%i, pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth')) if i in shots else None
        pg.locator('.opt').nth(i%4).click(); pg.click('[data-act=next]')
    pg.wait_for_selector('.ring'); pg.screenshot(path='/tmp/s_result.png', full_page=True)
    check('result shows paywall', pg.locator('[data-act=pay]').count()>=1)
    check('14 reviews', pg.locator('.rev').count()==14)
    check('wa share link', 'wa.me' in pg.get_attribute('[data-share=wa]','href'))
    pg.locator('[data-act=pay]').first.click(); pg.wait_for_selector('#payForm'); pg.screenshot(path='/tmp/s_pay.png', full_page=True)
    pg.click('#payBtn'); pg.wait_for_selector('[data-err=name]:not([hidden])'); check('field error at name', True)
    pg.fill('[name=name]','בודקת בדיקה'); pg.fill('[name=email]','a@b.co'); pg.fill('[name=phone]','0501234567'); pg.click('#payBtn'); pg.wait_for_selector('[data-err=terms]:not([hidden])')
    check('kept values after error', pg.input_value('[name=name]')=='בודקת בדיקה')
    pg.go_back(); pg.wait_for_selector('.ring'); check('back from pay -> result', pg.locator('#payForm').count()==0)
    pg.locator('[data-act=pay]').first.click(); pg.wait_for_selector('#payForm'); pg.click('[data-act=closePay]'); pg.wait_for_selector('.ring')
    pg.go_back(); pg.wait_for_selector('[data-act=startSample]'); check('on-screen close left no extra step: back from result -> intro', pg.locator('.ring').count()==0 and pg.url.endswith('/test'))
    pg.go_back(); pg.wait_for_load_state('load'); check('back on base leaves /test', not pg.url.endswith('/test'))
    # resume layer
    pg.goto(B+'/test#resume'); pg.wait_for_selector('#resForm'); pg.go_back(); pg.wait_for_selector('[data-act=startSample]'); check('resume layer back', True)
    # paid user
    ctx.add_cookies([{'name':'tk','value':TK,'url':B}])
    pg.goto(B+'/test'); pg.wait_for_selector('[data-sim]'); pg.screenshot(path='/tmp/s_dash.png', full_page=True)
    pg.click('[data-prac=math]'); pg.wait_for_selector('.opt')
    for i in range(10):
        pg.locator('.opt').nth(0).click(); pg.click('[data-act=next]'); pg.wait_for_selector('.exp')
        if i==0: pg.screenshot(path='/tmp/s_prac.png')
        pg.click('[data-act=next]')
    pg.wait_for_selector('.ring'); pg.click('[data-act=closeResult]'); pg.wait_for_selector('[data-sim]')
    pg.wait_for_timeout(600); pg.reload(); pg.wait_for_selector('[data-sim]'); check('practice saved in progress', 'תרגול: שאלות חשבון' in pg.inner_text('#app'))
    pg.locator('[data-sim="1"]').first.click(); pg.wait_for_selector('[data-act=startSec]'); pg.screenshot(path='/tmp/s_sec.png'); pg.click('[data-act=startSec]'); pg.wait_for_selector('#timer')
    check('timer shows', ':' in pg.inner_text('#timer')); pg.screenshot(path='/tmp/s_sim.png')
    pg.go_back(); pg.wait_for_selector('[data-act=contRun]'); check('back from sim -> dashboard with continue', True)
    pg.click('[data-act=contRun]'); pg.wait_for_selector('#timer')
    check('no console errors', len(logs)==0); print(logs[:5])
    # desktop + og image
    d=br.new_context(viewport={'width':1280,'height':800}); d.route('**/fonts.g*/**', lambda r: r.abort()); pd=d.new_page(); pd.goto(B+'/'); pd.wait_for_timeout(500); pd.screenshot(path='/tmp/s_desk.png')
    # no-JS content check for SEO
    import urllib.request; html=urllib.request.urlopen(B+'/').read().decode(); check('SSR content has h1+faq', '<h1>' in html and 'מה זה מבחן תיל' in html and 'application/ld+json' in html)
    br.close()
print('FAILS:', errs)
