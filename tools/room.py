"""Cut the room: cold plate, fire glass, lamplight and firelight maps. Usage: python3 tools/room.py source site/art
Prints the matrix that site/shader.js uses to place the fire (row major)."""
import cv2, numpy as np, sys
src,dst=sys.argv[1:3]
d=cv2.imread(src+'/room-day.png')[:,:,:3]; n=cv2.imread(src+'/room-night.png')[:,:,:3]
H,W=d.shape[:2]
# --- panes
pane=np.zeros((H,W),np.uint8)
for x0,y0,x1,y1 in [(443,75,728,243),(777,75,1062,243),(442,262,728,511),(777,262,1062,511)]:
    pane[y0:y1,x0:x1]=255
f=d.astype(np.float32); out=f.copy(); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
# --- fire glass from the night stove, fitted into the day door
q=np.float32([[272,521],[320,517],[320,640],[274,650]]); FW,FH=96,264
fire=cv2.warpPerspective(n,cv2.getPerspectiveTransform(q,np.float32([[0,0],[FW,0],[FW,FH],[0,FH]])),(FW,FH),flags=cv2.INTER_CUBIC)
g=np.float32([[278,518],[318,513],[319,656],[279,666]]); M=cv2.getPerspectiveTransform(np.float32([[0,0],[FW,0],[FW,FH],[0,FH]]),g)
gm=np.zeros((H,W),np.uint8); cv2.fillConvexPoly(gm,g.round().astype(np.int32),255,cv2.LINE_AA); gm=(gm/255.)[...,None]
cold=np.full((H,W,3),(30,27,26),np.float32)+np.clip(40-(xx-278+ (yy-515)*.35),0,40)[...,None]*.5
out=out*(1-gm)+cold*gm
frame=np.zeros((H,W),np.uint8); cv2.polylines(frame,[g.round().astype(np.int32)],True,255,2,cv2.LINE_AA)
out=out*(1-frame[...,None]/255.*.6)+np.array([70,62,60])*(frame[...,None]/255.*.6)
cv2.imwrite(dst+'/fire.jpg',fire,[1,92]); print(np.linalg.inv(M))
# --- lamplight and firelight, measured as night/day
keep=(pane==0).astype(np.float32); keep[505:660,262:328]=0; keep[330:480,1270:1340]=0; keep[95:310,1160:1262]=0
lin=lambda i:(i.astype(np.float32)/255)**2.2
def bl(i,s=11):
    k=cv2.GaussianBlur(keep,(0,0),s); i=cv2.GaussianBlur(i*keep[...,None],(0,0),s); return i/np.maximum(k,.02)[...,None]
r=np.clip((bl(lin(n))+.002)/(bl(lin(d))+.004)-np.array([.10,.05,.035]),0,6)
dl=(xx-1308)**2+(yy-440)**2; ds=(xx-300)**2+((yy-585))**2
wl=(1/(dl+4e4))/(1/(dl+4e4)+.8/(ds+4e4)); 
for nm,w in(('lamp',wl),('stove',1-wl)):
    m=np.sqrt(np.clip(r*w[...,None]/6,0,1)); cv2.imwrite(f'{dst}/{nm}.png',cv2.resize((m*255).astype(np.uint8),(184,135),interpolation=cv2.INTER_AREA))
# the map of Sweden, hung where two of the small pictures were
wm=cv2.resize(cv2.imread(src+'/wallmap.png'),(90,200),interpolation=cv2.INTER_AREA).astype(np.float32); mx,my=1166,99
sh=np.zeros((H,W),np.float32); sh[my+4:my+206,mx+3:mx+95]=1; out*=1-.45*cv2.GaussianBlur(sh,(0,0),3)[...,None]
wm*=(np.linspace(.86,.70,90)[None,:]*np.linspace(1.,.93,200)[:,None])[...,None]; out[my:my+200,mx:mx+90]=wm
P=pane>0; lum=f.mean(2,keepdims=True)
out[P]=(np.array([244,232,222])*(.86+.14*np.clip(lum/235,0,1)))[P] # panes hold only rime colour
cv2.imwrite(dst+'/room.jpg',out.clip(0,255).astype(np.uint8),[1,91])
