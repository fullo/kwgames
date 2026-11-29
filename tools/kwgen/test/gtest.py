import asyncio,sys,random
import os
MOCK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mock.js')
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
from playwright.async_api import async_playwright
G=sys.argv[1];BASE=f'http://localhost:8766/kwgames/{G}/'
SOLO_KEYS=sys.argv[2].split(',') if len(sys.argv)>2 else ['ArrowLeft','ArrowRight','Space']
SECS=int(sys.argv[3]) if len(sys.argv)>3 else 12
async def play(pg,keys,secs,hold=False):
  t=0
  while t<secs*1000:
    k=random.choice(keys)
    if hold:
      await pg.keyboard.down(k);await pg.wait_for_timeout(random.randint(80,400));await pg.keyboard.up(k)
    else:await pg.keyboard.press(k)
    w=random.randint(80,300);await pg.wait_for_timeout(w);t+=w+200
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME);errs=[]
    ctx=await b.new_context(viewport={'width':1100,'height':720})
    pg=await ctx.new_page();pg.on('pageerror',lambda x:errs.append('solo:'+str(x)))
    await pg.goto(BASE);await pg.wait_for_timeout(700);await pg.screenshot(path=f'/tmp/kwtest_{G}_title.png')
    await pg.click('#m1');await pg.wait_for_timeout(2500)
    await play(pg,SOLO_KEYS,SECS,hold=True)
    await pg.screenshot(path=f'/tmp/kwtest_{G}_solo.png')
    print('solo ov visible:',await pg.evaluate("!document.getElementById('ov').hidden"),'| M.ph',await pg.evaluate('__kg.M.ph'),'| sb:',(await pg.inner_text('#sb')).replace('\n',' '))
    await pg.click('#menu');await pg.wait_for_timeout(300)
    if await pg.query_selector('#m2'):
      await pg.click('#m2');await pg.wait_for_timeout(2500);await play(pg,SOLO_KEYS+['KeyA','KeyD','KeyW','KeyS'],6,hold=True);await pg.screenshot(path=f'/tmp/kwtest_{G}_local.png')
      print('local M.ph',await pg.evaluate('__kg.M.ph'),'| sb:',(await pg.inner_text('#sb')).replace('\n',' '))
    await pg.close()
    await ctx.add_init_script(path=MOCK)
    a=await ctx.new_page();a.on('pageerror',lambda x:errs.append('A:'+str(x)))
    await a.goto(BASE);await a.wait_for_timeout(500);await a.click('#m3');await a.wait_for_timeout(900)
    c=await ctx.new_page();c.on('pageerror',lambda x:errs.append('C:'+str(x)))
    await c.goto(a.url);await c.wait_for_timeout(1500)
    await a.click('#nready');await c.click('#nready');await a.wait_for_timeout(3500)
    print('net started:',await a.evaluate('__kg.M.ph'),await c.evaluate('__kg.M.ph'),'sl',await a.evaluate('__kg.M.sl.length'))
    for i in range(int(SECS*1.5)):
      for x in (a,c):await x.keyboard.press(random.choice(SOLO_KEYS))
      await a.wait_for_timeout(250)
    await a.screenshot(path=f'/tmp/kwtest_{G}_netA.png');await c.screenshot(path=f'/tmp/kwtest_{G}_netC.png')
    print('net after: A',await a.evaluate('__kg.M.ph'),'C',await c.evaluate('__kg.M.ph'),'| sbA:',(await a.inner_text('#sb')).replace('\n',' '),'| sbC:',(await c.inner_text('#sb')).replace('\n',' '))
    print('errors:',errs[:6])
    await b.close()
asyncio.run(main())
