import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; TK=sys.argv[1]; SALES=sys.argv[2]=='1'; errs=[]
def check(name, cond):
    print(('OK   ' if cond else 'FAIL ')+name)
    if not cond: errs.append(name)
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); ctx.route('**/fonts.g*/**', lambda r: r.abort())
    pg=ctx.new_page(); logs=[]; pg.on('pageerror', lambda e: logs.append(str(e)))
    pg.goto(B+'/'); pg.wait_for_timeout(700)
    check('landing: price section %s' % ('shown' if SALES else 'hidden'), pg.is_visible('#price')==SALES)
    check('landing no hscroll', pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth'))
    pg.goto(B+'/test'); pg.wait_for_selector('[data-act=startSample]'); check('intro says 16', '16' in pg.inner_text('h1'))
    pg.click('[data-act=startSample]'); pg.wait_for_selector('.opt')
    names={}
    for i in range(40):
        if pg.locator('.ring').count(): break
        sec=pg.inner_text('.runhead b'); 
        if sec not in names: names[sec]=1; pg.wait_for_timeout(300); pg.screenshot(path='/tmp/u_%d.png'%len(names)); check('no hscroll: '+sec, pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth'))
        auto=pg.locator('#itemBar').count()>0; pg.locator('.opt').nth(i%2).click()
        if not auto: pg.click('[data-act=next]')
    pg.wait_for_selector('.ring'); check('8 sections seen', len(names)==8); print(list(names))
    check('16 reviews', pg.locator('.rev').count()==16)
    check('pay button %s' % ('present' if SALES else 'absent'), (pg.locator('[data-act=pay]').count()>0)==SALES)
    check('share available on result', pg.locator('[data-share=wa]').count()>=1)
    pg.go_back(); pg.wait_for_selector('[data-act=startSample]'); check('back from result -> intro', pg.url.endswith('/test'))
    ctx.add_cookies([{'name':'tk','value':TK,'url':B}])
    pg.goto(B+'/test'); pg.wait_for_selector('[data-sim]'); check('dashboard shows 126 questions', '126' in pg.inner_text('#app'))
    pg.locator('[data-sim="1"]').first.click(); pg.wait_for_selector('[data-act=startSec]'); pg.click('[data-act=startSec]'); pg.wait_for_selector('.opt')
    check('sim hides timer and total', pg.locator('#timer').count()==0 and 'מתוך' not in pg.inner_text('.runhead'))
    for i in range(15): pg.locator('.opt').nth(0).click(); pg.click('[data-act=next]')
    pg.wait_for_selector('[data-act=startSec]'); check('after last question of section -> next section intro', 'הבנה מילולית' in pg.inner_text('h1'))
    pg.go_back(); pg.wait_for_selector('[data-act=contRun]'); check('back from sim -> dashboard', True)
    for sec in ['analog','read','eng','str','chart']:
        pg.click('[data-prac=%s]'%sec); pg.wait_for_selector('.opt'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/p_%s.png'%sec); check('practice %s no hscroll'%sec, pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth')); pg.go_back(); pg.wait_for_selector('[data-prac]')
    check('no page errors', not logs); print(logs[:3]); br.close()
print('FAILS:', errs)
