import asyncio,sys,random,json
import os
MOCK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mock.js')
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
from playwright.async_api import async_playwright
KEYS=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
HIDE="()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}"
SHOW="()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))}"
SIG="()=>{const M=__kg.M;return JSON.stringify({ph:M.ph,rd:M.rd,mt:M.mt,sl:M.sl})}"
FULL="()=>JSON.stringify(__kg.M).length+':'+JSON.stringify(__kg.M).slice(0,4000)"
async def one(b,g):
  errs=[];BASE=f'http://localhost:8766/kwgames/{g}/'
  ctx=await b.new_context(viewport={'width':1100,'height':720});await ctx.add_init_script(path=MOCK)
  a=await ctx.new_page();a.on('pageerror',lambda x:errs.append('A:'+str(x)[:150]))
  await a.goto(BASE);await a.wait_for_timeout(500);await a.click('#m3');await a.wait_for_timeout(900)
  c=await ctx.new_page();c.on('pageerror',lambda x:errs.append('C:'+str(x)[:150]))
  await c.goto(a.url);await c.wait_for_timeout(1500)
  await a.click('#nready');await c.click('#nready');await a.wait_for_timeout(4500)
  r={'g':g,'start':await a.evaluate('__kg.M.ph'),'hostA0':await a.evaluate('__kg.isHost()')}
  await a.evaluate(HIDE);await c.bring_to_front();await c.wait_for_timeout(1500)
  r['hostC']=await c.evaluate('__kg.isHost()');r['hostA1']=await a.evaluate('__kg.isHost()')
  f1=await c.evaluate(FULL)
  for i in range(14):
    await c.keyboard.press(random.choice(KEYS));await c.wait_for_timeout(200)
  f2=await c.evaluate(FULL);r['Cmoves']=f1!=f2;r['phC']=await c.evaluate('__kg.M.ph')
  r['Aadopts']=(await a.evaluate(SIG))==(await c.evaluate(SIG))
  await a.evaluate(SHOW);await a.bring_to_front();await a.wait_for_timeout(1500)
  r['after: hostA']=await a.evaluate('__kg.isHost()');r['hostC2']=await c.evaluate('__kg.isHost()')
  for i in range(8):
    for x in (a,c):await x.keyboard.press(random.choice(KEYS))
    await a.wait_for_timeout(200)
  r['agree']=(await a.evaluate(SIG))==(await c.evaluate(SIG));r['ph']=await a.evaluate('__kg.M.ph')
  r['err']=errs[:3];await ctx.close();return r
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME)
    for g in sys.argv[1:]:
      try:print(await one(b,g),flush=True)
      except Exception as e:print(g,'EXC',str(e)[:200],flush=True)
    await b.close()
asyncio.run(main())
