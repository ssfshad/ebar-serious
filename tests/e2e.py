import json
# Two real users, in two separate browsers, sharing data through the Firebase emulator.
import os,sys,http.server,threading,functools
from playwright.sync_api import sync_playwright as sp
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../app/src/main/assets')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=A));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html';E=[]
with sp() as p:
    b=p.chromium.launch()
    def phone():
        c=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Dhaka');c.route('**/config.js',lambda q:q.fulfill(content_type='text/javascript',body="const PUSH_URL='',APP_URL='';"));g=c.new_page();g.add_init_script("window.EMU=1;window.Native={status:()=>'{\"token\":\"\"}',share(t){window.SHARED=t},launch:()=>'{}',allow(){},save(n,t){window.SAVED=t}}");g.on('pageerror',lambda e:E.append(str(e)));g.on('console',lambda m:print('  ',m.type,m.text[:200]) if m.type in('error','warning') else None);g.goto(U);g.wait_for_selector('#a-n');return g
    def enter(g,n,w,c=''):
        g.fill('#a-n',n);g.fill('#a-p',w);g.fill('#a-c',c);g.click('form .btn')
    see=lambda g,t,s='#app':g.wait_for_function('([s,t])=>document.querySelector(s).innerText.includes(t)',arg=[s,t],timeout=15000)
    x=phone();enter(x,'শিহান','secret1');see(x,'গ্রুপ তৈরি হয়েছে','#sheet');code=x.inner_text('.sh div');print('code',code);assert len(code)==8;x.click('.sh .btn');x.click('[data-a=setupdone]');see(x,'শিহান (তুমি)')
    y=phone();enter(y,'রাফি','secret2');see(y,'এই নামে কেউ নেই');enter(y,'রাফি','secret2','zzzzzzzz');see(y,'গ্রুপ কোড ঠিক নেই');enter(y,'রাফি','secret2',code.upper());see(y,'রাফি (তুমি)');y.click('[data-a=setupdone]');see(y,'শিহান');see(x,'রাফি');print('joined')
    x.click('[data-v=tasks]');x.click('[data-a=newtask]');x.fill('#t-name','Listening');x.fill('#t-h','২');x.fill('#t-link','youtube.com/x');x.click('form .btn.p');see(x,'Listening')
    y.click('nav [data-v=tasks]');see(y,'Listening');y.click('[data-a=logtask]');y.fill('#l-h','১');y.fill('#l-key','ok');y.click('form .btn.p');see(y,'+২৪ XP','#sheet');y.click('.sh .btn')
    x.click('nav [data-v=board]');see(x,'১০০%');see(x,'রাফির থেকে ২ ঘণ্টা পিছিয়ে');print('progress shared')
    x.click('nav [data-v=chat]');x.fill('#chat','হ্যালো');x.click('.comp .btn');y.click('nav [data-v=chat]');see(y,'হ্যালো');x.click('[data-k=chat]');x.click('[data-a=del]');y.wait_for_function("!document.querySelector('#msgs').innerText.includes('হ্যালো')")
    y.click('nav [data-v=board]');y.click('[data-a=person]:has-text("শিহান")');y.click('[data-a=poke]');y.wait_for_timeout(300);x.click('[data-a=room]:has-text("রাফি")');see(x,'রাফি তোমাকে খোঁচা দিয়েছে');print('chat and poke')
    def word(g,w,m,s=''):
        g.fill('#w-w',w);g.fill('#w-m',m);g.fill('#w-s',s);g.click('form .btn:not(.p)');g.wait_for_function("document.querySelector('#w-w').value===''")
    x.click('nav [data-v=words]');x.click('[data-a=newword]');word(x,'lucid','clear and easy to understand','clear');word(x,'scarce','hard to find');word(x,'candid','honest and direct','frank');x.evaluate('goBack()')
    y.evaluate('goBack()');y.click('nav [data-v=words]');see(y,'টি শব্দ জমেছে');y.click('[data-a=newword]');y.fill('#w-w','Lucid');y.fill('#w-m','x');y.click('form .btn.p');see(y,'আগে থেকেই আছে','#w-w-e');word(y,'mitigate','to make something less serious','alleviate');word(y,'brittle','easy to break');y.evaluate('goBack()');see(x,'mitigate');see(x,'আজকের শব্দগুলো কালকের প্রশ্নে আসবে')
    y.click('[data-a=flash]');y.click('.know');y.click('[data-a=rate][data-v="1"]');y.evaluate('goBack()');see(y,'আজ ৪টা শব্দ ঝালাই বাকি');see(x,'আজ ৫টা শব্দ ঝালাই বাকি')
    # as if the words were saved yesterday: the same questions for both, one try each
    for g in(x,y):g.evaluate("S.words.filter(w=>w.p===S.me).forEach(w=>DB.put('words',w.id,{...w,at:w.at-864e5}))")
    for g in(x,y):g.wait_for_function("L.quiz(S.words,S.quizzes,today()).length===5");g.wait_for_selector('[data-a=quiz]')
    qs=[g.evaluate("JSON.stringify(L.quiz(S.words,S.quizzes,today()))") for g in(x,y)];assert qs[0]==qs[1] and len(json.loads(qs[0]))==5
    for g,good in((x,True),(y,False)):
        g.click('[data-a=quiz]')
        for i in range(5):
            q=g.evaluate("S.quiz.q[S.quiz.res.length]")
            if q['k']=='m':k=q['o'].index(q['ok']);g.click(f'.opt[data-v="{k if good else (k+1)%len(q["o"])}"]')
            elif good:g.fill('#q-a',g.evaluate("([i,k])=>L.answers(S.words,W(i),k)[0]",[q['id'],q['k']]));g.click('form .btn.p')
            else:g.click('[data-a=skip]')
            g.click('[data-a=nextq]')
        see(g,'আজ পেয়েছ')
        if g.locator('.sh').count():g.click('.sh .btn')
    see(x,'৫');x.wait_for_function("S.quizzes.length===2");y.wait_for_function("S.quizzes.length===2");assert x.evaluate("L.scores(S,'').map(r=>r.sum)")==[5,0] and x.evaluate("L.xp(S,S.me)")==5;y.reload();y.wait_for_function("window.S||1");y.click('nav [data-v=words]');see(y,'তুমি ৫-এ ০ পেয়েছ');print('words, flashcards and one challenge a day')
    # colours: my choice shows on the friend's phone
    x.click('nav [data-v=board]');x.click('[data-v=settings]');x.click('[data-a=colour]');assert x.locator('.swatch:disabled').count()==1;x.click('[data-a=pickc][data-v="7"]');x.click('[data-a=savec]');y.wait_for_function("S.people.some(p=>p.color===7&&col(p.id)==='#a99bd6')");x.evaluate('goBack()');print('colours')
    # one Google Sheet: one friend syncs, both get the words, each under the right name
    csv='Word,Meaning,Synonym,Antonym,Example 1,Example 2,Level,Name\nobtain,to get something,acquire,lose,She obtained a visa.,,2,রাফি\nessential,completely necessary,vital,optional,,,1,শিহান\nlucid,clear,,,,,1,\n'
    ID='1AbC_-defGHIjklMNOpqrsTUV';x.click('nav [data-v=words]');x.click('[data-a=sheet]');x.fill('#s-u','https://docs.google.com/spreadsheets/d/'+ID+'/edit#gid=0');x.click('form .btn.p');y.wait_for_function(f"S.sheet==='{ID}/0'")
    x.evaluate("t=>{sh={text:t,error:'',busy:false,at:Date.now(),id:S.sheet};render()}",csv);see(x,'২টা শব্দ যোগ করো');x.click('[data-a=dosync]');see(x,'শিটের সব শব্দ অ্যাপে আছে');y.wait_for_function("S.words.some(w=>w.w==='obtain'&&w.p===S.me&&w.by&&w.by!==S.me&&w.l===2)&&S.words.some(w=>w.w==='essential'&&w.p!==S.me)")
    y.evaluate('goBack()');y.click('nav [data-v=board]') if y.locator('nav').count() else None;see(y,'২টা নতুন শব্দ যোগ করেছে')
    y.evaluate("DB.del('words',S.words.find(w=>w.w==='obtain'))");x.wait_for_function("!S.words.some(w=>w.w==='obtain')");see(x,'অ্যাপে মুছে ফেলা ১টা');x.evaluate("t=>{sh={...sh,text:t};render()}",csv.replace('completely','fully'));see(x,'১টা বদলাও');x.click('[data-a=dosync]');y.wait_for_function("S.words.some(w=>w.m==='fully necessary'&&w.p!==S.me)");x.evaluate('goBack()');print('google sheet')
    y.click('nav [data-v=board]');y.click('[data-a=person]:has-text("শিহান")')
    x.click('nav [data-v=board]');x.click('[data-a=goal]');x.fill('#g-n','IELTS');x.fill('#g-e','2027-06-30');x.click('.sh .btn.p');y.evaluate('goBack()');see(y,'IELTS');print('goal')
    y.reload();see(y,'IELTS');see(y,'১০০%');print('stays signed in')
    x.click('[data-a=person]:has-text("রাফি")');x.click('[data-a=reset]');x.click('[data-a=del]');see(x,'রিসেট লিংক তৈরি','#sheet');x.click('[data-a=share]');rc=x.evaluate('SHARED').split(': ')[-1];x.click('[data-a=close]')
    z=phone();z.click('[data-a=resetform]');z.fill('#a-r',rc);z.fill('#a-p','newpass');z.click('form .btn');see(z,'রাফি (তুমি)');see(z,'১০০%');print('reset works, progress kept')
    see(y,'পাসওয়ার্ড বদলানো হয়েছে');enter(y,'রাফি','secret2');see(y,'পাসওয়ার্ড ভুল','#a-e');enter(y,'রাফি','newpass');see(y,'রাফি (তুমি)');print('old login closed')
    w=phone();w.click('[data-a=resetform]');w.fill('#a-r',rc);w.fill('#a-p','another');w.click('form .btn');see(w,'আগে ব্যবহার হয়েছে');print('reset code is one-time')
    x.evaluate('goBack()');x.click('[data-v=settings]');x.click('[data-a=backup]');k=x.evaluate('JSON.parse(SAVED)');assert len(k['tasks'])==1 and len(k['logs'])==1 and 'code' not in k;x.click('[data-k=out]');x.click('[data-a=del]');x.wait_for_selector('#a-n');assert not x.evaluate("Object.keys(localStorage).some(k=>k.startsWith('ebar:'))");enter(x,'শিহান','secret1');see(x,'শিহান (তুমি)');see(x,'IELTS');print('log out and back in')
    b.close()
print('errors',E);sys.exit(bool(E))
