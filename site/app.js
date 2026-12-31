{
const LAT=68.35,LON=18.83,$=i=>document.getElementById(i),D=Math.PI/180;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

/* ---- settings, kept in this browser only ---- */
const S={time:'true',wx:'live',au:'live',view:'auto',wood:'birch',st:0,vroom:.6,vradio:.85,fire:'auto',hour:12,mon:new Date().getMonth(),lite:false};
try{Object.assign(S,JSON.parse(localStorage.cabin||'{}'))}catch{}
const save=()=>{try{localStorage.cabin=JSON.stringify(S)}catch{}};

/* ---- time: which real instant the window shows ---- */
const seFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Stockholm',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});
function seParts(t){const o={};for(const p of seFmt.formatToParts(t))o[p.type]=+p.value;return o}
function fromSwedish(y,m,d,h,mi,s){const g=Date.UTC(y,m,d,h,mi,s),p=seParts(g);return g-(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-g)}
function sceneTime(){const n=new Date();
  if(S.time==='true')return n.getTime();
  if(S.time==='pick')return fromSwedish(n.getFullYear(),S.mon,S.mon===n.getMonth()?n.getDate():21,0,Math.round(S.hour*60),0);
  return fromSwedish(n.getFullYear(),n.getMonth(),n.getDate(),n.getHours(),n.getMinutes(),n.getSeconds())}

/* ---- sun and moon, low-precision almanac formulas ---- */
function toAltAz(ra,dec,d){const th=(280.16+360.9856235*d+LON)*D,H=th-ra,p=LAT*D;
  return{alt:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/D,
    az:((Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/D+180)%360+360)%360}}
function sky(t){const d=t/864e5-10957.5,e=23.4397*D;
  const M=(357.5291+.98560028*d)*D,sl=M+(1.9148*Math.sin(M)+.02*Math.sin(2*M)+102.9372+180)*D;
  const sun=toAltAz(Math.atan2(Math.sin(sl)*Math.cos(e),Math.cos(sl)),Math.asin(Math.sin(e)*Math.sin(sl)),d);
  const m=(134.963+13.064993*d)*D,l=(218.316+13.176396*d)*D+6.289*D*Math.sin(m),b=5.128*D*Math.sin((93.272+13.22935*d)*D);
  const moon=toAltAz(Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l)),Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l)),d);
  let ph=((l-sl)/(2*Math.PI))%1;if(ph<0)ph+=1;moon.phase=ph;moon.lit=(1-Math.cos(ph*2*Math.PI))/2;
  if(sun.alt>-2)sun.alt+=.5;return{sun,moon}}
// The window looks south. Altitude is squeezed so a high moon still shows.
const place=o=>[752+(((o.az-180+540)%360)-180)*6.4,346-o.alt*5.2];
/* ---- seasons: ice-out in early June, birch gold in September, snow by mid October ---- */
function season(t){if(S.view!=='auto')return[S.view==='winter'?0:1,S.view==='autumn'?1:0];
  const p=seParts(t),d=(Date.UTC(p.year,p.month-1,p.day)-Date.UTC(p.year,0,1))/864e5+1;
  return[ss(148,165,d)*(1-ss(278,292,d)),ss(236,262,d)]}

/* ---- sky colours by sun altitude ---- */
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const K=[[-18,'#070d25','#1b3058',[.013,.024,.058]],[-10,'#0c1a42','#223c6b',[.030,.058,.135]],[-5,'#1d3c78','#7078a8',[.13,.20,.40]],[-1.5,'#4470ae','#e6b0a2',[.42,.48,.70]],[4,'#6a9bd4','#f2cfae',[.80,.77,.80]],[15,'#5b97de','#cbe0f4',[1.05,1.04,1.04]]].map(k=>[k[0],hex(k[1]),hex(k[2]),k[3]]);
function pal(a){let i=0;while(i<K.length-2&&a>K[i+1][0])i++;const t=clamp((a-K[i][0])/(K[i+1][0]-K[i][0]));
  return[1,2,3].map(j=>K[i][j].map((v,n)=>lerp(v,K[i+1][j][n],t)))}

/* ---- weather ---- */
let live=null,kp=null;
const sky3=(low,mid,high)=>({low,mid,high,cloud:1-(1-.95*low)*(1-.75*mid)*(1-.35*high)}); // cloud: how much light they stop
const names={0:'clear',1:'mostly clear',2:'partly cloudy',3:'overcast',45:'fog',48:'freezing fog',51:'drizzle',53:'drizzle',55:'drizzle',56:'freezing drizzle',57:'freezing drizzle',61:'light rain',63:'rain',65:'heavy rain',66:'freezing rain',67:'freezing rain',71:'light snow',73:'snow',75:'heavy snow',77:'snow grains',80:'showers',81:'showers',82:'heavy showers',85:'snow showers',86:'heavy snow showers',95:'thunder',96:'thunder',99:'thunder'};
async function met(){ // MET Norway: a Nordic service, and it reports the three cloud layers
  const r=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${LAT}&lon=${LON}&altitude=380`);if(!r.ok)throw 0;
  const ts=(await r.json()).properties.timeseries,now=Date.now(),e=ts.filter(x=>Date.parse(x.time)<=now).pop()||ts[0],d=e.data.instant.details;
  const code=((e.data.next_1_hours||e.data.next_6_hours)?.summary.symbol_code||'').split('_')[0],size=/heavy/.test(code)?.9:/light/.test(code)?.3:.6;
  const wet=/snow|sleet/.test(code)?'snow':/rain/.test(code)?'rain':'',F=d.fog_area_fraction/100||0;
  const say=wet?(size>.8?'heavy ':size<.4?'light ':'')+(/sleet/.test(code)?'sleet':wet)+(/showers/.test(code)?' showers':''):code==='fog'?'fog':{clearsky:'clear',fair:'mostly clear',partlycloudy:'partly cloudy',cloudy:'cloudy'}[code]||'weather';
  return{name:say,temp:d.air_temperature,wind:d.wind_speed,snow:wet==='snow'?size*(/sleet/.test(code)?.5:1):0,rain:wet==='rain'?size:/sleet/.test(code)?size*.5:0,fog:code==='fog'?Math.max(.45,F):F>.5?F*.6:0,
    ...sky3(d.cloud_area_fraction_low/100,d.cloud_area_fraction_medium/100,d.cloud_area_fraction_high/100)}}
async function openMeteo(){
  const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,visibility&wind_speed_unit=ms`);if(!r.ok)throw 0;
  const c=(await r.json()).current,w=c.weather_code,isS=[71,73,75,77,85,86].includes(w),isR=(w>=51&&w<=67)||(w>=80&&w<=82)||w>=95;
  return{name:names[w]||'weather',temp:c.temperature_2m,wind:c.wind_speed_10m,snow:isS?{71:.3,73:.55,75:.9,77:.25,85:.45,86:.85}[w]:0,rain:isR?({51:.2,53:.3,55:.4,61:.35,63:.6,65:1,80:.4,81:.6,82:1}[w]??.4):0,
    fog:w===45||w===48?clamp(1.1-c.visibility/2500,.35,1):0, // its visibility can read low under a clear sky, so fog needs a fog code
    ...sky3(c.cloud_cover_low/100,c.cloud_cover_mid/100,c.cloud_cover_high/100)}}
async function pull(){
  for(const f of[met,openMeteo])try{const w=await f();if(!isFinite(w.temp+w.cloud+w.wind))throw 0;live={...w,at:Date.now()};break}catch{}
  try{const r=await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');const j=await r.json(),e=j[j.length-1];const v=+(Array.isArray(e)?e[1]:e.Kp);if(isFinite(v))kp=v}catch{}}
pull();setInterval(pull,30*6e4);
const P={clear:{name:'clear',wind:1,...sky3(0,0,.12)},cloud:{name:'cloudy',wind:3,...sky3(.72,.5,.3)},snow:{name:'snow',snow:.5,wind:2,...sky3(.9,.7,.5)},storm:{name:'blizzard',snow:1,wind:15,...sky3(1,1,1)},fog:{name:'fog',fog:.8,wind:.5,...sky3(.5,.2,0)},rain:{name:'rain',rain:.7,wind:4,...sky3(.95,.8,.5)}};
function fronts(){const h=Date.now()/36e5,f=.5+.5*Math.sin(h*2.1)*Math.cos(h*.77+1),s=ss(.62,.95,f);
  return{name:s>.6?'snow':s>.05?'light snow':f>.45?'cloudy':f>.25?'partly cloudy':'clear',snow:s*.8,wind:1+f*5,sim:true,...sky3(ss(.3,.75,f),ss(.35,.8,f)*.8,ss(.05,.45,f)*.8)}}
const weather=()=>S.wx!=='live'?P[S.wx]:live&&Date.now()-live.at<3*36e5?live:fronts();

/* ---- eased state ---- */
let cur=null,lampSet=null,stoveSet=null,sound=false;
function target(){const t=sceneTime(),{sun,moon}=sky(t),w=weather(),[summer,autumn]=season(t),[z,h,a]=pal(sun.alt);
  const cl=w.cloud||0,dark=ss(-5,-11,sun.alt),mg=ss(-3,3,moon.alt)*moon.lit,k=S.au==='off'?0:S.au==='strong'?1:clamp(((kp??2.5)+.3)/6,.12,1);
  const dim=1-.35*cl*ss(-4,2,sun.alt),mo=mg*ss(-3,-9,sun.alt)*(1-.65*cl);
  const amb0=a.map((v,i)=>v*dim+mo*[.030,.045,.085][i]),l=amb0[0]*.3+amb0[1]*.5+amb0[2]*.2;
  const amb=amb0.map(v=>lerp(v,l*1.04,.45*cl)), // cloud greys the light as well as dimming it
    room=amb.map(v=>lerp(v,l,.45)*.82);
  const gloom=sun.alt<0||l<.34?1:0, // the lamp follows the dark, the stove follows the cold
    cold=(S.time!=='pick'&&w.temp!=null?w.temp<8:summer<.5||autumn>.5)?1:0,
    set=(v)=>S.fire==='on'?1:S.fire==='off'?0:v;
  return{sun:place(sun),moon:place(moon),n:{summer,autumn,pine:S.wood==='pine'?1:0,moonP:moon.phase,cloud:cl,cL:w.low||0,cM:w.mid||0,cH:w.high||0,snow:w.snow||0,rain:w.rain||0,fog:w.fog||0,wind:w.wind||0,aur:k*dark*1.1,star:dark,
    sunG:ss(-9,-1,sun.alt)*(1-.85*cl),moonG:ss(-2,2,moon.alt)*lerp(.35,1,dark),lamp:lampSet??set(gloom),stove:stoveSet??set(cold),radio:tuned?1:0},
    v:{zen:z,hor:h,amb,room,sunC:sun.alt<6?[1,.52,.26]:[1,.85,.62]},alt:sun.alt,w,t}}
function ease(g,k){if(!cur){cur=g;return}
  for(const i in g.n)cur.n[i]=i==='moonP'?g.n[i]:lerp(cur.n[i],g.n[i],k);
  for(const i in g.v)cur.v[i]=cur.v[i].map((v,j)=>lerp(v,g.v[i][j],k));
  cur.sun=g.sun;cur.moon=g.moon}

/* ---- status line ---- */
const clock=new Intl.DateTimeFormat(undefined,{timeZone:'Europe/Stockholm',hour:'numeric',minute:'2-digit'});
function status(g){const w=g.w,b=[];
  if(w===live)b.push(`${w.name}, ${Math.round(w.temp)}°C`);else b.push(w.name+(w.sim?' (simulated)':''));
  if(g.alt<-.3&&g.alt>-6)b.push('sun just below the horizon');
  if(g.n.aur>.25&&g.n.cloud<.6)b.push(S.au==='live'&&kp!=null?`northern lights, Kp ${kp.toFixed(1)}`:'northern lights');
  $('flip').textContent=(S.time==='match'?'My time ':S.time==='true'?'Abisko time ':'Chosen time ')+clock.format(g.t);
  $('flip').title=S.time==='true'?'Switch to my time':'Switch to Abisko time';
  $('status').textContent=b.join(' · ')}

/* ---- sound: wind, a crackling stove and tuning hiss, all made on the fly ---- */
let ac,bus,windG,windF,gustG,gustF,fireG,emberG,rainG,hissG,jetG;
// now and then a pine log lets go of a jet of burning resin, for a second or three
let J={t:-99,n:1,x:.5,y:.7,a:1},jetAt=0,jetNow=0;
function jets(T){if(jetAt-T>30)jetAt=T;const on=S.wood==='pine'&&cur.n.stove>.3;
  if(on&&T>jetAt){const r=Math.random,side=r()<.5;J={t:T,n:1+r()*2.2,x:side?.30+r()*.12:.58+r()*.12,y:.70+r()*.08,a:side?.35+r()*.6:Math.PI-.35-r()*.6};jetAt=T+J.n+5+r()*13}
  const u=(T-J.t)/J.n;jetNow=on&&u>0&&u<1?Math.min(1,u*J.n*9)*Math.min(1,(1-u)*3.2):0;gl.uniform4f(U.jet,J.x,J.y,J.a,jetNow)}
function desk(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();bus=ac.createGain();bus.gain.value=S.vroom**2;bus.connect(ac.destination);
    const n=ac.sampleRate*4,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0),wh=ac.createBuffer(1,n,ac.sampleRate),y=wh.getChannelData(0);
    let q=0;for(let i=0;i<n;i++){const r=Math.random()*2-1;y[i]=r;q=q*.98+r*.02;x[i]=q*6}
    const mk=(buf,type,f,Q)=>{const s=ac.createBufferSource(),F=ac.createBiquadFilter(),G=ac.createGain();s.buffer=buf;s.loop=true;F.type=type;F.frequency.value=f;F.Q.value=Q;G.gain.value=0;s.connect(F).connect(G).connect(bus);s.start();return[F,G]};
    [windF,windG]=mk(b,'bandpass',320,1.1);[gustF,gustG]=mk(wh,'bandpass',620,7);[,fireG]=mk(b,'lowpass',260,.5);[,emberG]=mk(wh,'bandpass',1100,.5);[,rainG]=mk(wh,'highpass',1500,.4);[,jetG]=mk(wh,'bandpass',3400,.8);[,hissG]=mk(wh,'bandpass',2400,.6);hissG.disconnect();hissG.connect(ac.destination); // tuning hiss belongs to the radio
    const pop=()=>{if(sound&&cur&&cur.n.stove>.3){const s=ac.createBufferSource(),n=ac.sampleRate*.03|0,c=ac.createBuffer(1,n,ac.sampleRate),y=c.getChannelData(0);for(let i=0;i<n;i++)y[i]=(Math.random()*2-1)*Math.exp(-i/(n*.12));
        const F=ac.createBiquadFilter(),G=ac.createGain();F.type='bandpass';F.frequency.value=900+Math.random()*3500;const pine=S.wood==='pine';if(pine&&Math.random()<.10)snap();G.gain.value=pine?.16+Math.random()**2*.95:.10+Math.random()**3*.55; // resin pops harder than birch
        s.buffer=c;s.connect(F).connect(G).connect(bus);s.start()}
      setTimeout(pop,S.wood==='pine'?25+Math.random()**2*430:90+Math.random()**2*1100)};
    // a pocket of resin going off: a hard crack and a short spray of sparks
    const snap=()=>{for(let k=0;k<7;k++){const s=ac.createBufferSource(),n=ac.sampleRate*(k?.012:.05)|0,c=ac.createBuffer(1,n,ac.sampleRate),y=c.getChannelData(0);for(let i=0;i<n;i++)y[i]=(Math.random()*2-1)*Math.exp(-i/(n*.16));
        const F=ac.createBiquadFilter(),G=ac.createGain();F.type='bandpass';F.frequency.value=k?3000+Math.random()*3500:1300;F.Q.value=.6;G.gain.value=k?.35*Math.random():1.1;s.buffer=c;s.connect(F).connect(G).connect(bus);s.start(ac.currentTime+(k?.03+Math.random()*.25:0))}};
    pop()}
  ac.resume()}
function audio(on){sound=on;$('snd').setAttribute('aria-pressed',on);$('vroom').hidden=!on;if(on)desk();else if(ac)for(const G of[windG,gustG,fireG,emberG,rainG,jetG])G.gain.setTargetAtTime(0,ac.currentTime,.2)}

/* ---- radio: Sveriges Radio's published direct streams ---- */
const ST=[{n:'SR Sápmi',id:224,s:'sameradion'},{n:'P4 Norrbotten',id:209,s:'p4nbtn'},{n:'P2',id:163,s:'p2'},{n:'P4 Plus',id:4951,s:'p4plus'}];
const set=new Audio();set.preload='none';
// phones pause the room sounds when the page is hidden, and don't always start them again
const back=()=>{if(sound&&ac&&ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{})};
for(const e of['visibilitychange','pointerup'])document.addEventListener(e,back);addEventListener('pageshow',back);
set.volume=.5;$('vradio').hidden=set.volume!==.5; // iPhones only allow the side buttons
set.volume=S.vradio**2;
$('vroom').value=S.vroom;$('vradio').value=S.vradio; // squared, so the slider feels even to the ear
$('vroom').oninput=e=>{S.vroom=+e.target.value;save();if(ac)bus.gain.setTargetAtTime(S.vroom**2,ac.currentTime,.03)};
$('vradio').oninput=e=>{S.vradio=+e.target.value;save();set.volume=S.vradio**2};
let tuned=false,kind='aac-128',song='',state='';
const hiss=v=>{if(ac)hissG.gain.setTargetAtTime(v*S.vradio**2,ac.currentTime,.12)};
function tune(i){S.st=(i+ST.length)%ST.length;save();tuned=true;kind='aac-128';song='';state='tuning';desk();hiss(.05);spin();face();playing()}
function spin(){set.src=`https://live1.sr.se/${ST[S.st].s}-${kind}`;set.play().catch(()=>{})}
function radioOff(){tuned=false;state='';hiss(0);set.pause();set.removeAttribute('src');set.load();face()}
set.addEventListener('playing',()=>{if(tuned){state='on';hiss(0);face()}});
set.addEventListener('waiting',()=>{if(tuned&&state==='on'){state='tuning';face()}});
set.addEventListener('error',()=>{if(!tuned)return;if(kind==='aac-128'){kind='mp3-96';spin()}else{state='lost';hiss(0);face()}});
async function playing(){if(!tuned)return;const at=S.st;
  try{const r=await fetch(`https://api.sr.se/api/v2/playlists/rightnow?channelid=${ST[at].id}&format=json`);const p=(await r.json()).playlist?.song;if(at===S.st)song=p?[p.artist,p.title].filter(Boolean).join(' – '):''}catch{song=''}
  if(tuned)face()}
setInterval(playing,45e3);
function face(){$('tuner').hidden=!tuned||!$('panel').hidden;const s=ST[S.st];
  $('station').textContent=s.n+(state==='tuning'?', tuning in':state==='lost'?', no signal here':song?': '+song:'');
  [...$('stations').children].forEach((b,i)=>b.setAttribute('aria-pressed',i<ST.length?tuned&&i===S.st:!tuned))}
[...ST.map(s=>s.n),'Off'].forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>i<ST.length?tune(i):radioOff();$('stations').append(b)});
$('next').onclick=()=>tune(S.st+1);
function mix(T){if(!sound||!ac)return;const g=.5+.5*Math.sin(T*.31)*Math.sin(T*.13+1);
  const w=clamp(cur.n.wind/14),now=ac.currentTime,to=(p,v,t)=>p.setTargetAtTime(v,now,t);
  to(windG.gain,(.10+.9*w)*(.4+g)*.9,.6);to(windF.frequency,240+g*260+cur.n.wind*12,.8);   // a draught even on a still day
  to(gustG.gain,w*w*g*.22,.7);to(gustF.frequency,480+g*420+cur.n.wind*10,.9);                // a whistle once it blows
  to(rainG.gain,cur.n.rain*.05,.8);
  to(fireG.gain,cur.n.stove*(.12+.05*g),.4);to(jetG.gain,jetNow*(.10+.07*Math.random()),.05);to(emberG.gain,cur.n.stove*(.008+.006*Math.random()),.12)}

/* ---- drawing ---- */
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
const look=[0,0],aim=[0,0];
let moved=false;
let U={},ready=false,pan=null,view,q=1;
const W=1466,H=1073,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o}
async function boot(){
  const p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
  gl.attachShader(p,sh(gl.FRAGMENT_SHADER,window.CABIN_FRAG));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  gl.bindVertexArray(gl.createVertexArray());
  const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(p,i);U[u.name]=gl.getUniformLocation(p,u.name)}
  await Promise.all([['tP','room.jpg'],['tW','winter.jpg'],['tU','summer.jpg'],['tM','panes.png'],['tWM','winter-mask.png'],['tUM','summer-mask.png'],['tL','lamp.png'],['tS','stove.png'],['tF','fire.jpg']].map(async([u,k],i)=>{
    const m=new Image();m.src='art/'+k;await m.decode();
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);
    for(const e of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,e,gl.CLAMP_TO_EDGE);
    if(i<6){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(U[u],i)}));
  ready=true}
// Wide screens show the whole picture with borders at the sides. Tall screens fill, and drag to look around.
const WIDEST=W/H;
function fit(){const ch=innerHeight,cw=Math.min(innerWidth,ch*WIDEST),s=Math.max(cw/W,ch/H),vw=cw/s,vh=ch/s,off=(innerWidth-cw)/2;
  if(!view||view.cw!==cw||view.off!==off){cv.style.left=off+'px';cv.style.width=cw+'px';document.documentElement.style.setProperty('--side',off+'px')}
  if(!pan||!moved)pan=[752-vw/2,0];
  pan[0]=clamp(pan[0],0,W-vw);pan[1]=clamp(pan[1],0,H-vh);
  const px=Math.sqrt(cw*ch),lim=S.lite?620:1250,r=Math.min(devicePixelRatio||1,1.1/s,lim/px)*q;
  const w=Math.max(1,Math.round(cw*r)),h=Math.max(1,Math.round(ch*r));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  view={s,off,cw,k:1/(s*r)};
  const cx=pan[0]+vw/2-752;aim[0]=clamp(cx*.10,-60,60); // only dragging the room moves the view, never the cursor
  for(const i of[0,1])look[i]+=(aim[i]-look[i])*.06}
function draw(T){fit();gl.viewport(0,0,cv.width,cv.height);
  gl.uniform4f(U.V,pan[0],pan[1],view.k,cv.height);gl.uniform1f(U.T,T);gl.uniform1f(U.seedT,Date.now()/1000%420);
  jets(T);
  for(const i in cur.n)if(U[i])gl.uniform1f(U[i],cur.n[i]);
  for(const i in cur.v)if(U[i])gl.uniform3fv(U[i],cur.v[i]);
  gl.uniform2fv(U.par,look);gl.uniform2fv(U.sun,cur.sun);gl.uniform2fv(U.moon,cur.moon);gl.drawArrays(gl.TRIANGLES,0,3)}
let last=0,slow=0,tick=0,g=target(),T0=Math.random()*400;
function loop(ms){requestAnimationFrame(loop);const gap=S.lite?66:32;if(!ready||ms-last<gap)return;
  const dt=ms-last;last=ms;
  if(dt<1000){slow=slow*.95+(dt>gap*1.9?1:0)*.05;if(slow>.6&&q>.45){q*=.85;slow=0}} // struggling screens get fewer pixels
  if(ms-tick>500){tick=ms;g=target();status(g)}
  const T=T0+ms/1000*(calm?.25:1);ease(g,Math.min(1,dt/900));draw(T);mix(T)}

/* ---- controls ---- */
function paint(){for(const r of document.querySelectorAll('[data-k]'))for(const b of r.children)b.setAttribute('aria-pressed',S[r.dataset.k]===b.dataset.v);
  $('picks').hidden=S.time!=='pick';$('hour').value=S.hour;$('mon').value=S.mon;$('lite').setAttribute('aria-pressed',S.lite);
  const h=S.hour%24;$('hl').textContent=`Hour: ${String(h|0).padStart(2,0)}:${String(Math.floor(h%1*60)).padStart(2,0)}`;
  $('ml').textContent='Month: '+new Date(2026,S.mon,15).toLocaleString(undefined,{month:'long'})}
const change=()=>{save();paint();g=target();status(g)};
for(const r of document.querySelectorAll('[data-k]'))r.onclick=e=>{const v=e.target.dataset.v;if(!v)return;S[r.dataset.k]=v;if(r.dataset.k==='fire')lampSet=stoveSet=null;change();if(r.dataset.k==='wood')tellWood()};
$('hour').oninput=e=>{S.hour=+e.target.value;change()};$('mon').oninput=e=>{S.mon=+e.target.value;change()};
$('lite').onclick=()=>{S.lite=!S.lite;change()};$('snd').onclick=()=>audio(!sound);
$('flip').onclick=()=>{S.time=S.time==='true'?'match':'true';change()};
$('full').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();p?.catch?.(()=>{})};
if(!document.documentElement.requestFullscreen)$('full').hidden=true;
const panel=v=>{$('panel').hidden=!v;$('open').setAttribute('aria-expanded',v);$('open').textContent=v?'Close':'Settings';face()};
new ResizeObserver(([e])=>document.documentElement.style.setProperty('--bar',e.contentRect.height+10+'px')).observe(document.querySelector('.bar'));
$('open').onclick=()=>panel($('panel').hidden);
let idle;const wake=()=>{document.body.classList.remove('quiet');clearTimeout(idle);idle=setTimeout(()=>{if($('panel').hidden&&!document.activeElement?.matches(':focus-visible'))document.body.classList.add('quiet')},7000)};
for(const e of['pointermove','pointerdown','keydown'])addEventListener(e,wake);wake();
addEventListener('keydown',e=>{if(e.key==='Escape')panel(false)});
const hot=(x,y)=>{x=pan[0]+(x-view.off)/view.s;y=pan[1]+y/view.s;const i=(a,b,c,d)=>x>a&&x<c&&y>b&&y<d;return i(338,560,452,752)?'wood':i(1163,96,1258,302)?'map':i(1345,150,1466,290)||i(1412,0,1466,100)?'books':i(1262,325,1335,560)?'lamp':i(95,440,350,755)?'stove':i(1105,435,1258,558)?'radio':''};
let dn=null;
cv.onpointerdown=e=>{dn={x:e.clientX,y:e.clientY,p:[...pan],m:0};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!view)return;if(dn){const dx=e.clientX-dn.x,dy=e.clientY-dn.y;dn.m=Math.max(dn.m,Math.hypot(dx,dy));if(dn.m>6)moved=true,pan=[dn.p[0]-dx/view.s,dn.p[1]-dy/view.s]}else cv.style.cursor=hot(e.clientX,e.clientY)?'pointer':'default'};
cv.onpointerup=e=>{if(dn&&dn.m<=6&&view){const h=hot(e.clientX,e.clientY);if(h==='lamp')lampSet=g.n.lamp>.5?0:1;else if(h==='stove')stoveSet=g.n.stove>.5?0:1;else if(h==='wood'){S.wood=S.wood==='pine'?'birch':'pine';change();tellWood()}else if(h==='map')showMap();else if(h==='books')showShelf();else if(h==='radio')tuned?radioOff():tune(S.st);else panel(false);g=target()}dn=null};
cv.onpointercancel=()=>dn=null;
/* ---- things to look at up close ---- */
let noteT;const note=t=>{$('note').textContent=t;$('note').classList.add('on');clearTimeout(noteT);noteT=setTimeout(()=>$('note').classList.remove('on'),4500)};
const tellWood=()=>{jetAt=0;note(S.wood==='pine'?'Pine. Full of resin, so it burns bright, spits and hisses.':'Birch. A steady flame and a soft crackle.')};
const open=h=>{panel(false);$('lookin').innerHTML=h;const d=$('look');if(!d.open)d.showModal();d.scrollTop=0};
$('shut').onclick=()=>$('look').close();$('look').onclick=e=>{if(e.target===$('look'))$('look').close()};
const showMap=()=>open(`<h2 id="lookt">You are here</h2><p class="by">Abisko, 68° 21′ N, 18° 49′ E</p><img src="art/map.svg" width="900" height="717" alt="Map of the far north of Sweden and Norway. Abisko is marked on the south shore of the lake Torneträsk, on the railway between Kiruna and Narvik.">
<p>The cabin is made up, but this is the spot it takes its sky and weather from: about 200 km north of the Arctic Circle, on the south shore of Torneträsk. The striped line is the railway from Kiruna to Narvik.</p><p>Charleston, where this was made, is about 7,000 km away.</p><p><a href="https://www.openstreetmap.org/?mlat=68.35&mlon=18.83#map=9/68.35/18.83" target="_blank" rel="noopener">See it on OpenStreetMap</a></p>`);
const B=window.CABIN_BOOKS;
const showShelf=()=>{open(`<h2 id="lookt">On the shelf</h2><p class="by">A page or so from each, in Swedish.</p><div class="shelf">${B.map((b,i)=>`<button data-b="${i}" style="background:${b.c}"><b>${b.t}</b>${b.by}, ${b.y}</button>`).join('')}</div>`);
  for(const e of document.querySelectorAll('[data-b]'))e.onclick=()=>showBook(+e.dataset.b)};
const showBook=i=>{const b=B[i];open(`<h2 id="lookt">${b.t}</h2><p class="by">${b.by}, ${b.y}</p><p>${b.note}</p><div class="pages${b.en?' one':''}" ${b.en?'':'lang="sv"'}>${b.en||!b.h?'':`<p><b>${b.h}</b></p>`}${b.p.map(x=>`<p>${x}</p>`).join('')}</div><p><a href="${b.src}" target="_blank" rel="noopener">${b.srct||'Read on at Project Runeberg'}</a>${b.cut?' (a few lines are left out here)':''}</p><p><button id="back">Back to the shelf</button></p>`);$('back').onclick=showShelf;$('back').style.color='#f1e3cc'};
$('tomap').onclick=showMap;$('tobooks').onclick=showShelf;
paint();face();
if(!gl)$('fail').style.display='grid';
else{cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});cv.addEventListener('webglcontextrestored',()=>{U={};q*=.7;boot()});
  boot().then(()=>requestAnimationFrame(loop)).catch(e=>{console.error(e);$('fail').style.display='grid'})}
window.cabin={audio,get sound(){return{ac,bus,set}},presets:P,look:()=>target().n,S,change,shot(T){g=target();cur=null;ease(g,1);status(g);draw(T)},stop(){ready=false},get ready(){return ready},sky,sceneTime};
}
