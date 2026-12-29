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
    x.click('nav [data-v=board]');x.click('[data-a=goal]');x.fill('#g-n','IELTS');x.fill('#g-e','2027-06-30');x.click('.sh .btn.p');y.evaluate('goBack()');see(y,'IELTS');print('goal')
    y.reload();see(y,'IELTS');see(y,'১০০%');print('stays signed in')
    x.click('[data-a=person]:has-text("রাফি")');x.click('[data-a=reset]');x.click('[data-a=del]');see(x,'রিসেট লিংক তৈরি','#sheet');x.click('[data-a=share]');rc=x.evaluate('SHARED').split(': ')[-1];x.click('[data-a=close]')
    z=phone();z.click('[data-a=resetform]');z.fill('#a-r',rc);z.fill('#a-p','newpass');z.click('form .btn');see(z,'রাফি (তুমি)');see(z,'১০০%');print('reset works, progress kept')
    see(y,'পাসওয়ার্ড বদলানো হয়েছে');enter(y,'রাফি','secret2');see(y,'পাসওয়ার্ড ভুল','#a-e');enter(y,'রাফি','newpass');see(y,'রাফি (তুমি)');print('old login closed')
    w=phone();w.click('[data-a=resetform]');w.fill('#a-r',rc);w.fill('#a-p','another');w.click('form .btn');see(w,'আগে ব্যবহার হয়েছে');print('reset code is one-time')
    x.evaluate('goBack()');x.click('[data-v=settings]');x.click('[data-a=backup]');k=x.evaluate('JSON.parse(SAVED)');assert len(k['tasks'])==1 and len(k['logs'])==1 and 'code' not in k;x.click('[data-k=out]');x.click('[data-a=del]');x.wait_for_selector('#a-n');assert not x.evaluate("Object.keys(localStorage).some(k=>k.startsWith('ebar:'))");enter(x,'শিহান','secret1');see(x,'শিহান (তুমি)');see(x,'IELTS');print('log out and back in')
    b.close()
print('errors',E);sys.exit(bool(E))
