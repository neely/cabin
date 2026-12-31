"""Render the scene in set conditions and check the live paths against stubbed feeds. Usage: python3 shots.py <site dir> <out dir>"""
import asyncio,sys,base64,threading,functools,http.server,wave,io,struct
from playwright.async_api import async_playwright
site,out=sys.argv[1:3]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=site)); threading.Thread(target=srv.serve_forever,daemon=True).start(); URL=f'http://127.0.0.1:{srv.server_port}/'
C=[('winter-night',1,11,'clear','strong'),('winter-noon',12,11,'clear','live'),('june-noon',13,5,'clear','off'),('june-midnight',0,5,'cloud','off'),('september',18,8,'clear','off'),('september-night',23,8,'clear','strong'),('blizzard',12,1,'storm','off'),('summer-rain',12,6,'rain','off')]
b=io.BytesIO(); w=wave.open(b,'wb'); w.setparams((1,2,8000,0,'NONE','')); w.writeframes(b'\0\0'*80000); w.close(); WAV=b.getvalue()
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    pg=await br.new_page(viewport={'width':1466,'height':1000}); pg.on('pageerror',lambda e:print('PAGE ERROR',e)); pg.on('console',lambda m:print(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
    await pg.goto(URL); await pg.wait_for_function('window.cabin&&cabin.ready',timeout=60000); await pg.evaluate('cabin.stop()')
    for n,h,m,x,a in C:
      u=await pg.evaluate("([h,m,w,a])=>{Object.assign(cabin.S,{time:'pick',hour:h,mon:m,wx:w,au:a});cabin.change();cabin.shot(123);return document.getElementById('c').toDataURL('image/jpeg',.9)}",[h,m,x,a]); open(f'{out}/{n}.jpg','wb').write(base64.b64decode(u.split(',')[1]))
    c=await br.new_context(viewport={'width':390,'height':780},device_scale_factor=2,has_touch=True,timezone_id='America/New_York'); asked=[]
    async def J(r,d): await r.fulfill(json=d,headers={'access-control-allow-origin':'*'})
    # Abisko, 2026-12-31 12:00 UTC, as MET Norway reported it
    MET={'properties':{'timeseries':[{'time':'2026-12-31T12:00:00Z','data':{'instant':{'details':{'air_temperature':-9.9,'cloud_area_fraction_low':21.4,'cloud_area_fraction_medium':.1,'cloud_area_fraction_high':74.,'fog_area_fraction':0.,'wind_speed':1.}},'next_1_hours':{'summary':{'symbol_code':'partlycloudy_polartwilight'}}}}]}}
    met_up=[True]
    await c.route('**/api.met.no/**',lambda r:J(r,MET) if met_up[0] else r.fulfill(status=403))
    await c.route('**/api.open-meteo.com/**',lambda r:J(r,{'current':{'temperature_2m':-10.0,'weather_code':71,'cloud_cover_low':90,'cloud_cover_mid':40,'cloud_cover_high':0,'wind_speed_10m':2,'visibility':9000}}))
    await c.route('**/services.swpc.noaa.gov/**',lambda r:J(r,[{'Kp':3.67}]))
    await c.route('**/api.sr.se/**',lambda r:J(r,{'playlist':{'song':{'title':'Test title','artist':'Test artist'}}}))
    async def st(r):
      asked.append(r.request.url)
      if 'aac' in r.request.url and 'p4nbtn' in r.request.url: await r.fulfill(status=404)
      elif 'p2-' in r.request.url: await r.abort()
      else: await r.fulfill(body=WAV,content_type='audio/wav')
    await c.route('**/live1.sr.se/**',st)
    pg=await c.new_page(); pg.on('pageerror',lambda e:print('PAGE ERROR',e)); await pg.goto(URL); await pg.wait_for_timeout(3500)
    t=lambda i:pg.text_content(i)
    print('status:',await t('#flip'),'|',await t('#status'))
    await pg.click('#open'); await pg.click('#stations button:nth-child(1)'); await pg.wait_for_timeout(1500); print('tune:',await t('#station')); await pg.click('#open'); await pg.screenshot(path=f'{out}/phone.png')
    await pg.click('#next'); await pg.wait_for_timeout(1500); print('fallback:',await t('#station'))
    await pg.click('#next'); await pg.wait_for_timeout(1500); print('blocked:',await t('#station')); print(asked)
    await pg.click('#open'); await pg.click('#stations button:last-child'); print('off:',await pg.is_hidden('#tuner'))
    met_up[0]=False; await pg.reload(); await pg.wait_for_timeout(2500); print('backup feed:',await t('#status')); await br.close()
asyncio.run(main())
