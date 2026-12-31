"""Draw the wall map (source/wallmap.png) and the close-up map (site/art/map.svg) from Natural Earth, which is public domain.
Usage: python3 tools/map.py <folder with ne_10m_*.geojson> . Get them from github.com/nvkelso/natural-earth-vector/tree/master/geojson:
admin_0_countries, lakes, lakes_europe, rivers_europe, railroads."""
import json,sys,math,cv2,numpy as np
ne=sys.argv[1]; load=lambda n:json.load(open(f'{ne}/ne_10m_{n}.geojson'))['features']
def rings(g): return [r for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']) for r in p]
def lines(g): return [g['coordinates']] if g['type']=='LineString' else g['coordinates']
C={f['properties']['ADMIN']:rings(f['geometry']) for f in load('admin_0_countries') if f['properties']['ADMIN'] in('Sweden','Norway','Finland','Russia','Denmark','Estonia','Latvia','Lithuania','Germany','Poland','Aland')}
LK=[(f['properties'].get('name'),r) for n in('lakes','lakes_europe') for f in load(n) for r in rings(f['geometry'])]
def clip(r,b): # keep rings that touch the box
    a=np.array(r)[:,:2]; return a if a[:,0].max()>b[0] and a[:,0].min()<b[2] and a[:,1].max()>b[1] and a[:,1].min()<b[3] else None
INK='#4b3a2a'; SEA='#b7cdc9'; COL={'Sweden':'#ecd9a4','Norway':'#e2b99c','Finland':'#cdd3a6','Russia':'#d9c7b8','Denmark':'#d8b9a8','Aland':'#cdd3a6'}
bgr=lambda h:tuple(int(h[i:i+2],16) for i in(5,3,1))
AB=(18.83,68.35)
# ---- wall map: all of Sweden, hanging from two rods
S=6; W,H=90*S,200*S; box=(9.6,54.9,25.2,69.5); k=math.cos(math.radians(62.5))
mx,my,mw,mh=6*S,14*S,78*S,172*S; sc=min(mw/((box[2]-box[0])*k),mh/(box[3]-box[1])); ox=mx+(mw-(box[2]-box[0])*k*sc)/2
P=lambda a:np.stack([ox+(a[:,0]-box[0])*k*sc,my+(box[3]-a[:,1])*sc],1)
im=np.full((H,W,3),bgr('#efe3c4'),np.uint8); m=np.full((H,W,3),bgr(SEA),np.uint8)
poly=lambda a,c:cv2.fillPoly(m,[np.round(P(a)*8).astype(np.int32)],c,cv2.LINE_AA,3)
for n,rs in C.items():
    for r in rs:
        a=clip(r,box)
        if a is not None: poly(a,bgr(COL.get(n,'#ddcfb4'))); cv2.polylines(m,[np.round(P(a)*8).astype(np.int32)],True,bgr('#7a5f46'),S//3,cv2.LINE_AA,3)
for n,r in LK:
    a=clip(r,box)
    if a is not None: poly(a,bgr('#8fb0b4'))
y=int(my+(box[3]-66.56)*sc)
for x in range(mx,mx+mw,5*S): cv2.line(m,(x,y),(x+3*S,y),bgr('#8a5a4a'),max(1,S//3),cv2.LINE_AA)
q=P(np.array([AB]))[0].astype(int); cv2.circle(m,tuple(int(v) for v in q),int(2.6*S),bgr('#b3261e'),-1,cv2.LINE_AA); cv2.circle(m,tuple(int(v) for v in q),int(2.6*S),bgr('#5a120e'),S//4,cv2.LINE_AA)
im[my:my+mh,mx:mx+mw]=m[my:my+mh,mx:mx+mw]; cv2.rectangle(im,(mx,my),(mx+mw,my+mh),bgr(INK),S//2)
(tw,th),_=cv2.getTextSize('SVERIGE',cv2.FONT_HERSHEY_DUPLEX,S*.27,S//3); cv2.putText(im,'SVERIGE',((W-tw)//2,11*S+S//2),cv2.FONT_HERSHEY_DUPLEX,S*.27,bgr(INK),S//3,cv2.LINE_AA)
for y0 in(0,H-5*S):
    for i in range(5*S): im[y0+i]=np.array(bgr('#6b4327'))*(.55+.75*math.sin(math.pi*(i+.5)/(5*S)))
rng=np.random.default_rng(5); im=cv2.resize(im,(90*2,200*2),interpolation=cv2.INTER_AREA).astype(np.float32)
nz=cv2.GaussianBlur(rng.normal(0,1,im.shape[:2]).astype(np.float32),(0,0),7); nz/=nz.std(); fold=np.ones(im.shape[:2],np.float32)
for f in(.36,.68): d=np.abs(np.arange(400)-400*f); fold*=(1-.10*np.exp(-(d/3.)**2))[:,None]
im*=(fold*(1+.035*nz)*(1+.03*rng.normal(0,1,im.shape[:2])))[...,None]; cv2.imwrite('source/wallmap.png',im.clip(0,255).astype(np.uint8))
# ---- close-up
box=(15.3,67.35,22.1,69.35); k=math.cos(math.radians(68.35)); VW=900; sc=VW/((box[2]-box[0])*k); VH=round((box[3]-box[1])*sc)
def path(a,close=True,eps=.7):
    p=np.stack([(a[:,0]-box[0])*k*sc,(box[3]-a[:,1])*sc],1); p[:,0]=p[:,0].clip(-200,VW+200); p[:,1]=p[:,1].clip(-200,VH+200)
    p=cv2.approxPolyDP(p.astype(np.float32).reshape(-1,1,2),eps,close).reshape(-1,2); return '' if len(p)<(3 if close else 2) else 'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in p)+('Z' if close else '')
g=lambda items,at:'<path d="'+''.join(items)+f'" {at}/>'
o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VW} {VH}" font-family="Old Standard TT,Georgia,serif" fill="{INK}"><rect width="{VW}" height="{VH}" fill="{SEA}"/>']
for n in('Russia','Finland','Norway','Sweden'):
    r=[path(a) for a in(clip(r,box) for r in C[n]) if a is not None]; o.append(g(r,f'fill="{COL[n]}" stroke="#7a5f46" stroke-width="1.4" stroke-linejoin="round"'))
seen=[]
for n,r in LK:
    a=clip(r,box)
    if a is not None: seen.append(path(a,eps=.5))
o.append(g(seen,'fill="#8fb0b4" stroke="#5f8288" stroke-width=".8"'))
rv=[path(a,False) for f in load('rivers_europe') if f['geometry'] for a in(clip(l,box) for l in lines(f['geometry'])) if a is not None]; o.append(g(rv,'fill="none" stroke="#7fa3a8" stroke-width="1.4"'))
rr=[path(a,False) for f in load('railroads') for a in(clip(l,box) for l in lines(f['geometry'])) if a is not None]; o+= [g(rr,'fill="none" stroke="#3a2c20" stroke-width="3"'),g(rr,'fill="none" stroke="#efe3c4" stroke-width="1.4" stroke-dasharray="7 6"')]
xy=lambda lon,lat:((lon-box[0])*k*sc,(box[3]-lat)*sc)
for n,lon,lat,dx,dy,an in(('Narvik',17.43,68.44,-9,-9,'end'),('Kiruna',20.23,67.856,10,20,'start'),('Harstad',16.54,68.80,9,-7,'start')):
    x,y=xy(lon,lat); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="4.5" fill="#efe3c4" stroke="{INK}" stroke-width="1.6"/><text x="{x+dx:.0f}" y="{y+dy:.0f}" font-size="21" text-anchor="{an}">{n}</text>')
for n,lon,lat,sz,sp,st in(('NORGE',18.75,68.78,28,9,''),('SVERIGE',18.6,67.72,34,14,''),('FINLAND',21.35,69.02,20,3,''),('Torneträsk',20.62,68.30,19,1,'font-style="italic" fill="#3e646b"')):
    x,y=xy(lon,lat); o.append(f'<text x="{x:.0f}" y="{y:.0f}" font-size="{sz}" letter-spacing="{sp}" text-anchor="middle" {st}>{n}</text>')
x,y=xy(*AB); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="8" fill="#b3261e" stroke="#fff4dc" stroke-width="2.5"/><text x="{x-14:.0f}" y="{y+22:.0f}" font-size="27" font-weight="700" fill="#8f1b15" text-anchor="end">Abisko</text>')
L=50/111.2*sc; o.append(f'<g transform="translate({VW-L-28:.0f},{VH-26})"><path d="M0 -6V0H{L:.0f}V-6" fill="none" stroke="{INK}" stroke-width="2"/><text x="{L/2:.0f}" y="-9" font-size="17" text-anchor="middle">50 km</text></g>')
o.append(f'<rect x="3" y="3" width="{VW-6}" height="{VH-6}" fill="none" stroke="{INK}" stroke-width="3"/></svg>'); open('site/art/map.svg','w').write('\n'.join(o))
h=lambda a,b,c,d:2*6371*math.asin(math.sqrt(math.sin(math.radians(c-a)/2)**2+math.cos(math.radians(a))*math.cos(math.radians(c))*math.sin(math.radians(d-b)/2)**2))
print('Charleston to Abisko km',round(h(32.776,-79.931,AB[1],AB[0])),VW,VH)
