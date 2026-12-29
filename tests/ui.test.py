import sys,os
from playwright.sync_api import sync_playwright as sp
import http.server,threading,functools
T=os.path.dirname(os.path.abspath(__file__));A=os.path.join(T,'../app/src/main/assets')
CSP=[l.split(': ',1)[1].strip() for l in open(os.path.join(T,'../web/site/_headers')) if 'Security-Policy' in l][0].replace('connect-src ','connect-src http://127.0.0.1:9 ')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s):
        s.send_header('Content-Security-Policy',CSP);super().end_headers()
    def translate_path(s,p):
        p=p.split('?')[0].strip('/') or 'index.html'
        if os.path.exists(os.path.join(T,'../web/site',p)): return os.path.join(T,'../web/site',p)
        return os.path.join(T,'both.js') if p=='db.js' else os.path.join(A,p)
open(T+'/both.js','w').write(open(A+'/logic.js').read().replace('const L =','var L0 =').split('if (typeof module')[0]+open(T+'/seed.js').read()+open(T+'/fakedb.js').read())
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/tmp/shots/';import os;os.makedirs(O,exist_ok=True)
with sp() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Asia/Dhaka',has_touch=True)
    NT=[]
    c.route('**/config.js',lambda q:q.fulfill(content_type='text/javascript',body="const PUSH_URL='http://127.0.0.1:9/push',APP_URL='http://127.0.0.1:9/app';"))
    c.route('**/push/send',lambda q:(NT.append(q.request.post_data_json) if q.request.method=='POST' else None,q.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body='{}')))
    c.route('**/app/version.json',lambda q:q.fulfill(content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"code":11,"name":"1.1"}'))
    g=c.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.on('console',lambda m:m.type=='error' and E.append(m.text))
    U=f'http://127.0.0.1:{srv.server_port}/index.html';g.goto(U);g.wait_for_timeout(300)
    sh=lambda n:(g.wait_for_timeout(120),g.screenshot(path=O+n+'.png'))
    ov=lambda w:E.append(f'overflow {w}') if g.evaluate("[...document.querySelectorAll('#app,#app main,.sh')].some(e=>e.scrollWidth>e.clientWidth+1)") else None
    t=lambda s:g.locator(s).first.click()
    sh('login');ov('login');t('button.p');assert g.inner_text('#a-n-e');g.fill('#a-n','শিহান');t('button.p');assert g.inner_text('#a-p-e');g.fill('#a-p','wrong!');t('button.p');g.wait_for_timeout(60);assert 'ভুল' in g.inner_text('#a-e')
    t('[data-a=resetform]');sh('resetform');g.fill('#a-r','bad');g.fill('#a-p','secret1');t('button.p');g.wait_for_timeout(60);assert 'পুরোনো' in g.inner_text('#a-e');t('[data-a=resetform]')
    g.fill('#a-n','শিহান');g.fill('#a-p','secret1');g.fill('#a-c','new');t('button.p');g.wait_for_timeout(150);sh('made');assert 'abcd2345' in g.inner_text('.sh');t('.sh .btn');sh('board');ov('board')
    txt=g.inner_text('#app');assert '৫ ঘণ্টা পিছিয়ে' in txt,txt
    t('button:has-text("Writing Task 1")');sh('panel');ov('panel');t('.sh [data-a=start]');g.wait_for_timeout(80);t('[data-a=close]') if g.locator('.sh [data-a=start]').count() else None;assert 'লগ দাও' in g.inner_text('.sh');assert g.evaluate('goBack()')
    t('[data-a=person][data-v=r]');sh('person');ov('person');t('[data-a=poke]');assert 'রাফিকে' in g.inner_text('#toast');t('[data-a=poke]');assert '৬০ মিনিট' in g.inner_text('#toast');t('[data-a=dm]');sh('dm')
    t('[data-v=tasks]');sh('tasks');ov('tasks');t('[data-a=newtask]');t('form .btn.p');assert g.inner_text('#t-name-e')
    g.fill('#t-name','<img src=x onerror=alert(1)> Section 4');g.fill('#t-link','javascript:alert(1)');g.fill('#t-h','২.৫');t('form .btn.p');assert g.inner_text('#t-link-e');g.fill('#t-link','example.com/a');sh('newtask');t('form .btn.p');g.wait_for_timeout(80)
    assert g.locator('main img').count()==0;assert 'বাকি ৬টি' in g.inner_text('#app')
    t('[data-a=logtask][data-v=T7]');g.fill('#l-h','১.৫');a=g.inner_text('#xp');assert '+২৪' in a,a;g.fill('#l-key','বানান');a=g.inner_text('#xp');assert '+২৮' in a,a;sh('log');ov('log');t('form .btn.p');sh('gain');assert '+২৮' in g.inner_text('.sh');t('.sh .btn')
    assert '৩ ঘণ্টা পিছিয়ে' in g.inner_text('#app');g.reload();g.wait_for_timeout(200);assert '৩ ঘণ্টা পিছিয়ে' in g.inner_text('#app')
    t('[data-a=person][data-v=me]');sh('mine');t('[data-a=editlog]');assert g.input_value('#l-h')=='১.৫',g.input_value('#l-h');assert g.evaluate('goBack()');t('[data-a=ask]');t('[data-a=del]');g.wait_for_timeout(80);assert g.evaluate('goBack()');assert '৫ ঘণ্টা পিছিয়ে' in g.inner_text('#app')
    t('[data-v=notice]');g.fill('#notice','কেমন চলছে @রা');sh('mention');t('#sug button');assert g.input_value('#notice').endswith('@রাফি ');t('.comp .btn');g.wait_for_timeout(80);assert g.input_value('#notice')=='';sh('notice');ov('notice')
    t('[data-v=chat]');g.fill('#chat','আসছি');t('.comp .btn');g.wait_for_timeout(80);g.fill('#chat','আধা লেখা');g.evaluate("DB.incoming('chats',{id:'zz',room:'group',p:'t',at:Date.now(),text:'<b>নতুন</b>'})");g.wait_for_timeout(80);assert g.input_value('#chat')=='আধা লেখা' and '<b>নতুন</b>' in g.inner_text('#msgs') and g.evaluate("document.activeElement.id")=='chat';sh('chat');ov('chat');t('[data-k=chat]');t('[data-a=del]');g.wait_for_timeout(80);assert 'আসছি' not in g.inner_text('#msgs')
    t('[data-v=board]');t('[data-a=goal]');g.check('#g-on');sh('goal');t('.sh .btn.p');g.wait_for_timeout(80);assert '/ ১৫' in g.inner_text('#app');sh('board2')
    t('[data-v=settings]');sh('settings');ov('settings');assert 'ব্যাটারি সীমা' not in g.inner_text('#app') and 'abcd2345' in g.inner_text('#app');assert g.locator('[data-a=pref]').count()==0 and 'শুধু ফোনের অ্যাপে' in g.inner_text('#app')
    with g.expect_download() as dl: t('[data-a=backup]')
    assert dl.value.suggested_filename.endswith('.json')
    g.go_back();g.wait_for_timeout(80);assert 'রাফি' in g.inner_text('#app') and g.locator('.per').count()==5
    t('[data-a=goal]');g.keyboard.press('Escape');assert g.locator('.sh').count()==0
    g.set_viewport_size({'width':1280,'height':800});sh('desktop');k=c.new_page();k.goto(U+'#'+'c'*32+'.'+'r'*28);k.evaluate('sessionStorage.clear()');k.goto('about:blank');k.goto(U+'#'+'c'*32+'.'+'r'*28);k.wait_for_timeout(200);assert k.input_value('#a-r')=='c'*32+'.'+'r'*28 and '#' not in k.url;k.set_viewport_size({'width':390,'height':844});k.goto(U.replace('index.html','get.html'));k.wait_for_timeout(200);k.screenshot(path=O+'get.png',full_page=True);assert k.evaluate('document.documentElement.scrollWidth')<=390;k.close()
    q=c.new_page();q.on('pageerror',lambda e:E.append(str(e)))
    q.add_init_script("window.C=[];window.OK=false;window.Native={notify(...a){C.push(a)},allow(){OK=true},battery(){C.push('battery')},autostart(){C.push('auto')},settings(){},share(x){window.SHARED=x},launch(){return JSON.stringify(window.LAUNCH||{})},status(){return JSON.stringify({token:'TOK',phone:'Xiaomi X',version:'0.3-demo',code:9,notes:OK,loud:4,free:false,limited:true,exact:true,due:Date.now()-60000,got:0})}}")
    q.goto(U);q.wait_for_timeout(200);q.fill('#a-n','শিহান');q.fill('#a-p','secret1');q.click('button.p');q.wait_for_timeout(150);assert q.evaluate('DEV[0]')=='TOK';assert q.locator('.sh [data-a=native]').count()==3;q.screenshot(path=O+'setup.png');q.click('.sh [data-v=allow]');q.evaluate("dispatchEvent(new Event('focus'))");assert q.locator('.sh [data-a=native]').count()==2;q.click('[data-a=setupdone]');assert q.locator('.sh').count()==0;q.wait_for_timeout(3200);assert 'নতুন ভার্সন ১.১' in q.inner_text('#app');q.click('[data-v=settings]');q.click('[data-k=poke][data-v="2"]');q.click('[data-a=test]');assert 'বন্ধ' in q.inner_text('#toast');q.locator('[data-v=battery]').scroll_into_view_if_needed();z=q.inner_text('#app');assert 'ফোন আটকে দিয়েছে' in z and 'Xiaomi X' in z
    q.click('[data-v=battery]');q.click('[data-v=autostart]');q.select_option('#test','msg');q.click('[data-a=test]');assert q.evaluate('C.length')==3 and q.evaluate('C[2][3]')==5000,q.evaluate('C')
    q.locator('main').evaluate('e=>e.scrollTop=9999');q.wait_for_timeout(150);q.screenshot(path=O+'phone.png');q.evaluate('goBack()')
    q.click('[data-a=person][data-v=i]');q.locator('[data-a=reset]').click();q.wait_for_timeout(50);q.screenshot(path=O+'askreset.png');q.click('[data-a=del]');q.wait_for_timeout(80);q.click('[data-a=share]');assert 'ইমরানের' in q.evaluate('SHARED') and '/r#' in q.evaluate('SHARED') and 'c'*32 in q.evaluate('SHARED'),q.evaluate('SHARED')
    q.evaluate('goBack()');q.evaluate('goBack()');q.click('[data-v=settings]');q.select_option('#rem-at','8');q.click('[data-a=remday][data-v="2"]');q.wait_for_timeout(60);assert q.evaluate('[DEV[1].at,DEV[1].days]')==[8,[1,2]];q.locator('#rem-at').scroll_into_view_if_needed();q.wait_for_timeout(2700);q.screenshot(path=O+'rem.png')
    q.evaluate("onPush('নাদিয়া','হাই',{go:'chat',room:'n'})");assert 'হাই' in q.inner_text('#toast');q.evaluate("LAUNCH={go:'chat',room:'n'};launched()");assert q.get_attribute('[data-a=room][data-v=n]','aria-pressed')=='true';q.close()
    g.set_viewport_size({'width':320,'height':640});
    for v in ['tasks','log','notice','chat','board']:
        while g.evaluate('goBack()'):pass
        t(f'nav [data-v={v}]');ov('320 '+v)
    sh('small');assert g.evaluate("(()=>{while(goBack());return goBack()})()")==False
    print('notes',[(n['t'],n.get('room'),n.get('lv')) for n in NT]);assert [n['t'] for n in NT[:4]]==['msg','task','log','notice'] and NT[0]['room']=='me_r'
    print('errors',E);b.close();sys.exit(bool(E))
