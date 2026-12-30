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
    SH={'s':200,'t':''};c.route('**/push/sheet',lambda q:q.fulfill(status=SH['s'],headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body=SH['t']))
    c.route('**/app/version.json',lambda q:q.fulfill(content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"code":11,"name":"1.1"}'))
    g=c.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.on('console',lambda m:m.type=='error' and '409' not in m.text and E.append(m.text))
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
    # vocabulary
    TX=lambda:g.inner_text('#app');t('nav [data-v=words]');sh('words');ov('words');assert '১২৬' in TX() and 'রাফি ৭/১০' in TX(),TX()[:300];assert g.locator('.days i').count()==126;assert g.evaluate("S.people.map(p=>p.color).filter(x=>x!==undefined)")==[2]
    g.fill('#find','LUCID');g.wait_for_timeout(30);assert g.locator('#list button').count()>=10 and 'inevitable' not in g.inner_text('#list');g.evaluate("DB.incoming('words',{id:'n1',p:'t',at:Date.now(),w:'lucid dream',m:'a dream you control',s:'',a:'',e:''})");g.wait_for_timeout(80);assert g.evaluate("document.activeElement.id")=='find' and g.input_value('#find')=='LUCID' and '১২৭' in TX();g.fill('#find','');g.locator('#list button').first.click();assert 'a dream you control' in g.inner_text('.sh') and g.locator('.sh [data-k=word]').count()==0;t('[data-a=close]')
    t('[data-a=newword]');t('form .btn.p');assert g.inner_text('#w-w-e');g.fill('#w-w','Lucid');t('form .btn.p');assert 'আগে থেকেই' in g.inner_text('#w-w-e');g.fill('#w-w','<b>ephemeral');g.fill('#w-m','ক্ষণস্থায়ী');t('form .btn.p');assert 'ইংরেজিতে' in g.inner_text('#w-m-e');g.fill('#w-m','lasting a very short time');g.fill('#w-s',' fleeting,, brief ');sh('newword');ov('newword');t('form .btn:not(.p)');g.wait_for_timeout(60);assert g.input_value('#w-w')=='' and 'আজ তোমার ৪টি' in TX() and g.evaluate("document.activeElement.id")=='w-w'
    g.fill('#w-w','transient');g.fill('#w-m','not permanent');g.keyboard.press('Enter');g.wait_for_timeout(60)
    if g.locator('#w-w').count():g.evaluate('goBack()')
    assert g.evaluate("S.words.find(w=>w.w==='<b>ephemeral').s")=='fleeting, brief' and g.locator('#list b:has-text("ephemeral")').count()==0 and g.evaluate("!!S.words.find(w=>w.w==='transient')")
    g.locator('#list button:has-text("transient")').click();t('[data-a=editword]');g.fill('#w-a','permanent');t('form .btn.p');g.wait_for_timeout(60);assert g.evaluate("S.words.find(w=>w.w==='transient').a")=='permanent';g.locator('#list button:has-text("transient")').click();t('.sh [data-a=ask]');t('[data-a=del]');g.wait_for_timeout(80);assert g.evaluate("!S.words.some(w=>w.w==='transient')")
    # flashcards: how many, flip, come back later
    n=g.evaluate("L.due(S.words,S.cards,today()).length");t('[data-a=many][data-v="10"]');t('[data-a=flash]');sh('cardfront');ov('cardfront');assert '১ / ১০' in TX();t('.know');assert 'একটু পরে আবার' in TX() and '৩ দিন পরে' in TX();sh('cardback');ov('cardback');t('[data-a=rate][data-v="1"]')
    order=g.evaluate('deck.all');assert len(set(order))==10 and sorted(order)==sorted(g.evaluate("[...deck.all]"));miss=[]
    for i in range(9):
        cid=g.evaluate('deck.q[0]');t('.know')
        if i%2==0:miss.append(cid)
        t('[data-a=rate][data-v="%d"]'%(i%2))
    assert '৬ / ১০' in TX() and g.evaluate('deck.q')==miss and 'আবার চেষ্টা করো' in TX();sh('cardagain');t('.know');assert 'এবার পেরেছি' in TX() and 'কাল আবার আসবে' in TX();t('[data-a=rate][data-v="0"]');assert g.evaluate('deck.q')==miss[1:]+miss[:1]
    for i in range(5):t('.know');t('[data-a=rate][data-v="1"]')
    assert g.evaluate("m=>m.every(i=>S.cards[i][0]===0&&S.cards[i][1]===L.add(today(),1))",miss);assert g.evaluate("(()=>{const s=[...Array(20).keys()],o=new Set();for(let i=0;i<8;i++){const r=round(s).q;if([...r].sort((a,b)=>a-b).join()!==s.join())return false;o.add(r.join())}return o.size>6})()")
    g.wait_for_timeout(60);sh('carddone');assert '৫/১০' in TX(),TX();assert g.evaluate("L.due(S.words,S.cards,today()).length")==n-10;t('[data-a=back]')
    # challenge: every answer locked, leaving half way keeps it, one try a day
    t('[data-a=quiz]');sh('quiz0');kinds=set()
    for i in range(10):
        q=g.evaluate("S.quiz.q[S.quiz.res.length]");kinds.add(q['k']);good=i not in (2,5)
        if q['k']=='m':
            if 'quizpick' not in kinds:sh('quizpick');kinds.add('quizpick')
            ov('pick');k=q['o'].index(q['ok']);t('.opt[data-v="%d"]'%(k if good else (k+1)%4));assert g.locator('.opt.ok').inner_text()==q['ok'];assert g.locator('.opt.no').count()==(0 if good else 1)
        elif good:g.fill('#q-a',' '+g.evaluate("([i,k])=>L.answers(S.words,W(i),k)[0]",[q['id'],q['k']]).upper()+'. ');t('form .btn.p');sh('quiztype')
        else:t('[data-a=skip]')
        ov('answer');assert ('ঠিক হয়েছে' if good else 'ভুল হয়েছে') in TX(),(i,TX())
        if i==4:g.evaluate('goBack()');assert 'বাকিটা দাও' in TX();g.reload();g.wait_for_timeout(250);t('nav [data-v=words]');t('[data-a=quiz]');assert '৫ / ১০' in TX() and g.locator('[data-a=nextq]').count()==1
        before=g.evaluate("L.xp(S,S.me)");t('[data-a=nextq]')
    assert {'m','s'}<=kinds or {'m','a'}<=kinds,kinds;g.wait_for_timeout(120);assert g.evaluate("L.xp(S,S.me)")==before+8
    if g.locator('.sh').count():assert 'লেভেল' in g.inner_text('.sh');t('.sh .btn')
    assert '৮/১০' in TX().replace('\n','') and 'আজ যা ভুল' in TX();sh('scoreday');t('[data-v=week]');sh('score');ov('score');t('[data-a=scoretab][data-v=all]');ov('all');sh('scoreall');assert NT[-1]['t']=='quiz' and NT[-1]['id'].startswith('me_');t('[data-a=flashbad]');assert '১ / ২' in TX();g.evaluate('goBack()');g.evaluate('goBack()');assert 'তুমি ১০-এ ৮ পেয়েছ' in TX() and g.locator('[data-a=quiz]').count()==0
    # google sheet: link, problems, preview, sync, levels, news after opening
    assert '১২৬' not in '' and g.locator('[data-a=lvl]').count()==0;t('[data-a=sheet]');sh('sheet0');ov('sheet0');g.fill('#s-u','https://docs.google.com/document/d/123');t('form .btn.p');assert 'লিংক না' in g.inner_text('#s-u-e')
    SH.update(s=409,t='private');g.fill('#s-u','https://docs.google.com/spreadsheets/d/1AbC_-defGHIjklMNOpqrsTUV/edit?gid=5#gid=5');t('form .btn.p');g.wait_for_timeout(1500);assert 'এখনো বন্ধ' in TX();sh('sheetprivate');assert g.get_attribute('main a.link','href')=='https://docs.google.com/spreadsheets/d/1AbC_-defGHIjklMNOpqrsTUV/edit#gid=5'
    SH.update(s=200,t='Word,Meaning,Synonym,Antonym,Example 1,Example 2,Level,Name\nessential,completely necessary,"necessary, vital",optional,Clean water is essential.,Reading is essential.,1,রাফি\nresilient-x,able to recover,tough,fragile,,,3,\nlucid,clear,,,,,1,\nbenefit,,,,,,1,\nobtain,to get,,,,,2,Karim\n<b>bad,x,,,,,2,\n');t('[data-a=resheet]');g.wait_for_timeout(200);assert '৩টা শব্দ যোগ করো' in TX() and 'সারি ৫' in TX() and 'মেলে না' in TX() and 'আগে থেকেই আছে ১টা' in TX() and g.locator('main b b').count()==0,TX();sh('sheet');ov('sheet')
    g.evaluate('goBack()');assert 'শিটে ৩টা নতুন শব্দ আছে' in TX();t('nav [data-v=board]');assert 'শিটে ৩টা নতুন শব্দ আছে' in TX();sh('boardnews');ov('boardnews');t('[data-a=sheet]');g.wait_for_timeout(100);t('[data-a=dosync]');g.wait_for_timeout(100);assert 'সব শব্দ অ্যাপে আছে' in TX() and g.evaluate("S.words.filter(w=>w.h).map(w=>[w.w,w.p,w.by,w.l||0].join()).sort().join('|')")=='<b>bad,me,me,2|essential,r,me,1|resilient-x,me,me,3',g.evaluate("S.words.filter(w=>w.h)")
    sh('sheetdone');g.evaluate('goBack()');assert 'শিটে' not in TX();t('nav [data-v=words]');assert g.locator('[data-a=lvl]').count()==4;t('[data-a=lvl][data-v="3"]');assert 'আজ ১টা শব্দ' in TX();sh('levels');ov('levels');t('[data-a=flash]');assert 'resilient-x' in TX() and 'Level 3' in TX();t('.know');t('[data-a=rate][data-v="1"]');t('[data-a=back]');assert 'Level 3-এর সব ঝালাই শেষ' in TX();t('[data-a=lvl][data-v="0"]')
    g.locator('#list button:has-text("essential")').first.click();assert 'Level 1' in g.inner_text('.sh') and g.inner_text('.sh').count('essential.')==2;sh('wordsheet');t('[data-a=close]');t('[data-a=newword]');g.select_option('#w-l','2');g.fill('#w-w','brisk');g.fill('#w-m','quick');g.evaluate('render()');assert g.input_value('#w-l')=='2';t('form .btn.p');g.wait_for_timeout(60);assert g.evaluate("S.words.find(w=>w.w==='brisk').l")==2
    t('nav [data-v=board]');g.evaluate("DB.incoming('words',{id:'n7',p:'n',at:Date.now()+5,w:'novel',m:'new',s:'',a:'',e:''})");g.wait_for_timeout(80);assert 'নাদিয়া ১টা নতুন শব্দ যোগ করেছে' in TX();sh('friendnews');t('main [data-v=words]');t('nav [data-v=board]');assert 'যোগ করেছে' not in TX()
    # colours
    t('nav [data-v=board]');t('[data-v=settings]');t('[data-a=colour]');assert g.locator('.swatch:disabled').count()==4;t('[data-a=pickc][data-v="7"]');sh('colour');ov('colour');t('[data-a=savec]');g.wait_for_timeout(80);assert g.evaluate("col('me')")=='#a99bd6' and g.evaluate("new Set(S.people.map(p=>p.c)).size")==5;g.evaluate('goBack()');sh('board3')
    g.evaluate("(()=>{for(let i=0;i<120;i++)D0=DB.put('words','m'+i,{p:'n',at:Date.now(),w:'many'+i,m:'m'+i,s:'',a:'',e:''})})()");g.wait_for_timeout(200);t('nav [data-v=words]');sh('manywords');ov('manywords');t('nav [data-v=board]')
    g.set_viewport_size({'width':1280,'height':800});sh('desktop');k=c.new_page();k.goto(U+'#'+'c'*32+'.'+'r'*28);k.evaluate('sessionStorage.clear()');k.goto('about:blank');k.goto(U+'#'+'c'*32+'.'+'r'*28);k.wait_for_timeout(200);assert k.input_value('#a-r')=='c'*32+'.'+'r'*28 and '#' not in k.url;k.set_viewport_size({'width':390,'height':844});k.goto(U.replace('index.html','get.html'));k.wait_for_timeout(200);k.screenshot(path=O+'get.png',full_page=True);assert k.evaluate('document.documentElement.scrollWidth')<=390;k.close()
    q=c.new_page();q.on('pageerror',lambda e:E.append(str(e)))
    q.add_init_script("window.C=[];window.OK=false;window.DLP={code:0,state:'none',part:0};window.Native={update(n){C.push('dl'+n);DLP={code:n,state:'run',part:40};return true},progress(){return JSON.stringify(DLP)},install(){C.push('install');return true},notify(...a){C.push(a)},allow(){OK=true},battery(){C.push('battery')},autostart(){C.push('auto')},settings(){},share(x){window.SHARED=x},launch(){return JSON.stringify(window.LAUNCH||{})},status(){return JSON.stringify({token:'TOK',phone:'Xiaomi X',version:'0.3-demo',code:9,notes:OK,loud:4,free:false,limited:true,exact:true,due:Date.now()-60000,got:0})}}")
    q.goto(U);q.wait_for_timeout(200);q.fill('#a-n','শিহান');q.fill('#a-p','secret1');q.click('button.p');q.wait_for_timeout(150);assert q.evaluate('DEV[0]')=='TOK';assert q.locator('.sh [data-a=native]').count()==3;q.screenshot(path=O+'setup.png');q.click('.sh [data-v=allow]');q.evaluate("dispatchEvent(new Event('focus'))");assert q.locator('.sh [data-a=native]').count()==2;q.click('[data-a=setupdone]');assert q.locator('.sh').count()==0;q.wait_for_timeout(3200);assert 'নতুন ভার্সন ১.১' in q.inner_text('#app');assert q.evaluate('DEV[1].code')==9;q.click('[data-a=update]');assert 'নতুন ভার্সন ১.১' in q.inner_text('.sh');q.click('[data-a=download]');assert 'নামছে, ৪০%' in q.inner_text('.sh');q.screenshot(path=O+'update.png');q.evaluate("DLP.state='done'");q.wait_for_timeout(700);assert q.evaluate('C')==['dl11','install'] and q.locator('[data-a=install]').count()==1;q.wait_for_timeout(700);assert q.evaluate('C.length')==2;q.evaluate("goBack();LAUNCH={go:'update'};launched()");q.wait_for_selector('[data-a=install]');q.evaluate("DLP.state='fail';drawSheet()");assert 'নামানো যায়নি' in q.inner_text('.sh');q.evaluate('goBack();C.length=0;LAUNCH={}');q.click('[data-v=settings]');q.click('[data-k=poke][data-v="2"]');q.click('[data-a=test]');assert 'বন্ধ' in q.inner_text('#toast');q.locator('[data-v=battery]').scroll_into_view_if_needed();z=q.inner_text('#app');assert 'ফোন আটকে দিয়েছে' in z and 'Xiaomi X' in z
    q.click('[data-v=battery]');q.click('[data-v=autostart]');q.select_option('#test','msg');q.click('[data-a=test]');assert q.evaluate('C.length')==3 and q.evaluate('C[2][3]')==5000,q.evaluate('C')
    q.locator('main').evaluate('e=>e.scrollTop=9999');q.wait_for_timeout(150);q.screenshot(path=O+'phone.png');q.evaluate('goBack()')
    q.click('[data-a=person][data-v=i]');q.locator('[data-a=reset]').click();q.wait_for_timeout(50);q.screenshot(path=O+'askreset.png');q.click('[data-a=del]');q.wait_for_timeout(80);q.click('[data-a=share]');assert 'ইমরানের' in q.evaluate('SHARED') and '/r#' in q.evaluate('SHARED') and 'c'*32 in q.evaluate('SHARED'),q.evaluate('SHARED')
    q.evaluate('goBack()');q.evaluate('goBack()');q.click('[data-v=settings]');q.select_option('#rem-at','8');q.click('[data-a=remday][data-v="2"]');q.wait_for_timeout(60);assert q.evaluate('[DEV[1].at,DEV[1].days]')==[8,[1,2]];q.locator('#rem-at').scroll_into_view_if_needed();q.wait_for_timeout(2700);q.screenshot(path=O+'rem.png')
    q.evaluate("onPush('নাদিয়া','হাই',{go:'chat',room:'n'})");assert 'হাই' in q.inner_text('#toast');q.evaluate("LAUNCH={go:'chat',room:'n'};launched()");assert q.get_attribute('[data-a=room][data-v=n]','aria-pressed')=='true';q.close()
    g.set_viewport_size({'width':320,'height':640});
    for v in ['tasks','log','words','notice','chat','board']:
        while g.evaluate('goBack()'):pass
        t(f'nav [data-v={v}]');ov('320 '+v)
    sh('small');assert g.evaluate("(()=>{while(goBack());return goBack()})()")==False
    print('notes',[(n['t'],n.get('room'),n.get('lv')) for n in NT]);assert [n['t'] for n in NT[:4]]==['msg','task','log','notice'] and NT[0]['room']=='me_r'
    print('errors',E);b.close();sys.exit(bool(E))
