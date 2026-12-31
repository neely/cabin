"""Cut the two outside views into plate + mask (R sky, G nearness, B lake), and the frost mask for the panes."""
import cv2,numpy as np,sys
src,dst=sys.argv[1:3]
RIDGE=np.array([[0,398],[400,398],[560,403],[640,399],[780,362],[933,328],[1000,301],[1080,272],[1140,262],[1215,260],[1290,266],[1413,307],[1500,326],[1600,346],[1672,352]],float)
def model(i):
    lab=cv2.cvtColor(i,cv2.COLOR_BGR2LAB).astype(np.float32); row=np.median(lab[0:250,900:1400],1)
    m=np.stack([np.polyval(np.polyfit(np.arange(250),row[:,k],1),np.minimum(np.arange(941),400)) for k in range(3)],1)[:,None,:].repeat(1672,1).astype(np.float32)
    return lab,m
for name in('winter','summer'):
    i=cv2.resize(cv2.imread(f'{src}/{name}.png')[:,:,:3],(1672,941),interpolation=cv2.INTER_AREA); lab,m=model(i)
    d=np.sqrt((((lab-m)*np.array([1,1.3,1.3]))**2).sum(2)); yy,xx=np.mgrid[0:941,0:1672].astype(np.float32)
    lim=np.interp(np.arange(1672),RIDGE[:,0],RIDGE[:,1])[None]
    sky=np.clip((26-d)/18,0,1)*np.clip((lim+9-yy)/3,0,1)
    f=i.astype(np.float32); sc=cv2.cvtColor(np.clip(m,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
    fg=np.clip((f-sky[...,None]*sc)/np.maximum(1-sky,.3)[...,None],0,255)
    solid=(sky<.3).astype(np.float32); bl=cv2.GaussianBlur(fg*solid[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(solid,(0,0),3),1e-2)[...,None]
    fg=np.where((sky>.5)[...,None],np.minimum(bl,150),fg)
    b,g,r=[f[...,k] for k in range(3)]; lum=.114*b+.587*g+.299*r
    dep=np.interp(yy,[250,425,440,580,590,800,870],[.2,.32,.48,.55,.6,.85,1]).astype(np.float32)
    above=(yy<lim-14)*(1-sky)
    trunk=np.zeros((941,1672),np.uint8)
    for p in([(262,0),(320,0),(306,880),(230,860)],[(100,0),(130,0),(140,840),(90,840)],[(412,0),(440,0),(392,560),(362,830),(328,830),(372,480)],[(30,0),(45,0),(90,810),(60,810)],[(1500,510),(1525,510),(1620,850),(1420,850)],[(1392,670),(1400,670),(1450,880),(1330,880)]): cv2.fillPoly(trunk,[np.array(p)],255,cv2.LINE_AA)
    water=(yy>583)&((b-g>18)&(b-r>38) if name=='summer' else (lum>140)&(b-r>25))
    near=np.maximum(trunk/255.,above)
    near=np.maximum(near,((yy>592)&~water)*1.)
    side=(xx<470)|(xx>1500)
    near=np.maximum(near,side*(yy>390)*(yy<592)*((g>125)&(r>100) if name=='summer' else (lum<70)|(lum>185)))
    if name=='summer': near=np.maximum(near,(xx<250)*(yy>390)*1.)
    near=cv2.GaussianBlur(near.astype(np.float32),(0,0),.8); dep=np.maximum(dep,near)
    lake=cv2.GaussianBlur((water&(yy<905)).astype(np.float32),(0,0),.8)*np.clip((yy-582)/4,0,1)*(1-trunk/255.)
    cv2.imwrite(f'{dst}/{name}.jpg',fg.astype(np.uint8),[1,90])
    cv2.imwrite(f'{dst}/{name}-mask.png',np.dstack([lake*255,dep*255,sky*255]).clip(0,255).astype(np.uint8))
# frost: keep the painted snow on the outer sills and the rime round each pane
W,H=1466,1073; fr=np.zeros((H,W),np.float32); pane=np.zeros((H,W),np.uint8); rng=np.random.default_rng(3)
nz=sum(cv2.GaussianBlur(rng.random((H,W)).astype(np.float32),(0,0),s)*s*k for s,k in((2,1),(6,1.4),(14,1.6))); nz=(nz-nz.mean())/nz.std()
for x0,y0,x1,y1 in[(443,75,728,243),(777,75,1062,243),(442,262,728,511),(777,262,1062,511)]:
    pane[y0:y1,x0:x1]=255; y,x=np.mgrid[y0:y1,x0:x1].astype(np.float32); w,h=x1-x0,y1-y0
    e=np.minimum(np.minimum(x-x0,x1-x),np.minimum(y-y0,y1-y)); cx=np.minimum(x-x0,x1-x); cy=np.minimum(y-y0,y1-y)
    n=nz[y0:y1,x0:x1]; a=np.clip((5+3.0*n+12*np.exp(-np.hypot(cx,cy)/16)-e)/7,0,1)*.85
    a=np.maximum(a,np.clip((5+2.2*n-(y1-y))/2.5,0,1)); fr[y0:y1,x0:x1]=np.maximum(a,np.clip(2.2-e,0,1))
cv2.imwrite(f'{dst}/panes.png',np.dstack([np.zeros((H,W)),fr*255,pane]).astype(np.uint8))
