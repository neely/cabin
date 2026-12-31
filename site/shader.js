window.CABIN_FRAG=`#version 300 es
precision highp float;
uniform sampler2D tP,tM,tL,tS,tF,tW,tWM,tU,tUM;
uniform vec4 V;            // image x0,y0, image px per canvas px, canvas height
uniform float T,cloud,snow,rain,fog,wind,aur,star,lamp,stove,radio,moonP,seedT;
uniform float pine; // firewood: 0 birch, 1 pine
uniform vec4 jet;   // burning resin shooting out of a pine log: x, y, angle, strength
uniform float summer,autumn,cL,cM,cH; // cL cM cH: low, middle and high cloud, 0 to 1
 uniform vec2 par;
uniform vec3 zen,hor,amb,room,sunC; uniform vec2 sun,moon;
const float HZ=346.;                       // the far shore, in room pixels
const vec2 VO=vec2(335.,63.); const float VS=.489; // where the outside view sits behind the window
uniform float sunG,moonG;
out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 aurora(vec2 p){
  vec3 s=vec3(0);
  for(int i=0;i<3;i++){float k=float(i);
    float x=p.x*.006+k*3.7;
    float base=235.-k*46.+70.*(ns(vec2(x*1.3+T*.012,T*.016+k))-.5)+26.*sin(x*2.1+T*.05+k*2.);
    float d=base-p.y;
    float ray=.35+.65*ns(vec2(x*16.+ns(vec2(x*3.,T*.06))*5.,T*.11+k*9.));
    float on=smoothstep(.25,.75,ns(vec2(x*.9-T*.02,k*5.+T*.013)));
    float v=smoothstep(-26.,10.,d)*exp(-max(d,0.)/(38.+60.*ray));
    s+=mix(vec3(.10,.95,.42),vec3(.50,.20,.75),smoothstep(25.,130.,d))*v*ray*on*(1.-.22*k);
  }return s;}
// Clouds sit on flat sheets overhead, so they shrink and crowd together toward the horizon.
vec2 sheet(vec2 p,float h){float e=max((HZ-p.y)/271.,0.)+h;return vec2((p.x-752.)*.0042/e,1.05/e);}
float cover(float f,float c,float soft){float e=mix(.74,.20,c);return smoothstep(e,e+soft,f)*smoothstep(0.,.06,c);}
vec3 clouds(vec2 p,vec3 c){
  float near=exp(-length((p-sun)*vec2(1.,1.4))/210.),day=smoothstep(.25,.9,amb.g);
  vec3 glow=sunC*sunG*near,veil=vec3(.03,.22,.11)*aur;
  if(cH>.01){vec2 q=sheet(p,.42)*vec2(.55,2.3)+vec2(T*.0016,0.);q.y+=q.x*.45;
    float f=fbm(q+1.3*vec2(fbm(q*.7+3.),fbm(q*.6+8.)))+.10*(ns(q*vec2(2.,13.))-.5);
    vec3 k=mix(hor*1.12+sunC*sunG*(.16+.5*near),amb*1.02,day)+veil*.3;
    c=mix(c,k,cover(f,cH,.34)*.62);}
  if(cM>.01){vec2 q=sheet(p,.30)*vec2(1.5,2.6)+vec2(T*.003,4.);
    float f=.62*fbm(q)+.38*fbm(q*3.1+2.),g=.62*fbm(q+vec2(.05,.16))+.38*fbm((q+vec2(.05,.16))*3.1+2.);
    vec3 k=mix(hor*.72+zen*.2,amb*.86,day)*(.92+1.5*clamp(f-g,-.14,.14))+glow*.28+veil*.3;
    c=mix(c,k,cover(f,cM,.18)*.86);}
  if(cL>.01){vec2 q=sheet(p,.24)*vec2(.95,1.5)+vec2(T*.0045*(1.+wind*.25),9.);
    float w=.35*fbm(q*2.+5.),f=.74*fbm(q+w)+.26*fbm(q*3.7+1.),g=.74*fbm(q+vec2(.03,.17)+w)+.26*fbm((q+vec2(.02,.09))*3.7+1.);
    vec3 grey=mix(vec3(dot(amb,vec3(.3,.5,.2))),amb,.6);
    vec3 k=mix(hor*.34+zen*.34+amb*.06,grey*vec3(.70,.73,.78),day)*(1.+2.6*clamp(f-g,-.15,.2))*(1.1-.38*smoothstep(.45,.75,f))+glow*mix(.16,.05,day)+veil*.10;
    c=mix(c,k,cover(f,cL,.12)*.97);}
  return c;}
vec3 sky(vec2 p){
  float u=clamp((HZ-p.y)/271.,0.,1.);
  vec3 c=mix(hor,zen,pow(u,.62));
  float sd=length((p-sun)*vec2(1.,1.5));
  c+=sunC*sunG*(exp(-sd/170.)*.55+exp(-sd/40.)*.5);
  c+=sunC*sunG*smoothstep(13.,10.,length(p-sun))*3.;
  if(star>.01){vec2 g=p/7.,i=floor(g);float r=h1(i);vec2 o=vec2(h1(i+3.1),h1(i+7.7))*.7+.15;
    c+=star*step(.93,r)*smoothstep(.17,.02,length(fract(g)-o))*(.35+.65*h1(i+1.3))*(.75+.25*sin(T*(1.+r*2.)+r*90.))*vec3(.8,.9,1.);}
  c+=aurora(p+vec2(0.,34.))*aur;
  vec2 m=p-moon;float md=length(m);
  if(moonG>.001){float R=17.;vec3 n=vec3(m/R,sqrt(max(0.,1.-dot(m,m)/(R*R))));
    float a=moonP*6.28318;float lit=smoothstep(-.06,.10,dot(n,vec3(sin(a),0.,-cos(a))));
    float mar=.72+.28*smoothstep(.35,.65,fbm(m*.13+4.));
    c+=moonG*(vec3(1.,.95,.84)*smoothstep(R+.6,R-.8,md)*lit*mar*.95+vec3(.35,.45,.62)*exp(-md/34.)*.22);}
  return clouds(p,c);}
float flakes(vec2 p,float dep){
  float s=0.;
  for(int i=0;i<9;i++){float k=float(i)*.67,d=.25+k*.15;if(d+.02<dep)continue;
    float z=11.+k*7.,sp=(9.+k*11.)*(1.+wind*.05);
    vec2 q=p+vec2(-T*wind*(2.+k*2.4)+sin(T*.4+p.y*.02+k)*5.,-T*sp);q.x+=k*31.;
    vec2 g=q/z,c=floor(g);if(h1(c+k*13.)>snow*.95)continue;
    vec2 o=vec2(h1(c+2.3),h1(c+5.9))*.6+.2;
    s+=smoothstep(.06+.05*h1(c+9.),.015,length((fract(g)-o)*vec2(1./(1.+wind*.10),1.)))*(.5+k*.1);}
  return s;}
float drops(vec2 p,float dep){float s=0.;for(int i=0;i<4;i++){float k=float(i);if(.4+k*.2<dep)continue;
    vec2 q=vec2(p.x-p.y*-.02*wind+k*17.,p.y-T*(330.+k*90.))/vec2(5.+k*2.,46.+k*16.);vec2 c=floor(q);
    if(h1(c+k*7.)>rain*.5)continue;vec2 f=fract(q);s+=smoothstep(.16,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y)*.30;}return s;}
void main(){
  vec2 p=V.xy+vec2(gl_FragCoord.x,V.w-gl_FragCoord.y)*V.z,sz=vec2(1466.,1073.),uv=p/sz;
  vec3 base=L(texture(tP,uv).rgb),mk=texture(tM,uv).rgb;
  // firelight breathes, jumps and wanders over the walls; the lamp only wavers
  float fl=mix(.76+.30*ns(vec2(T*2.7,1.))+.14*(ns(vec2(T*7.,4.))-.5),.70+.50*ns(vec2(T*4.4,1.))+.36*(ns(vec2(T*10.,4.))-.5),pine),ff=.89+.15*ns(vec2(T*2.6,9.))+.07*(ns(vec2(T*8.,2.))-.5);fl+=jet.w*.10;
  float dance=1.+mix(.32,.58,pine)*(ns(p*.011+vec2(T*1.5,T*2.1))-.5);
  vec3 lm=texture(tL,uv).rgb;lm*=lm*6.;vec3 sm=texture(tS,uv).rgb;sm*=sm*6.*dance;
  float win=1.-.35*smoothstep(150.,900.,length((p-vec2(752.,330.))*vec2(.8,1.)));
  vec3 warm=lm*lamp*ff+sm*stove*fl;
  // the woodbox: birch is pale, pine is orange
  float logs=smoothstep(336.,344.,p.x)*smoothstep(434.,426.,p.x)*smoothstep(562.,570.,p.y)*smoothstep(642.,632.,p.y)*smoothstep(.02,.10,base.r);
  base=mix(base,dot(base,vec3(.45,.45,.1))*vec3(1.70,1.36,1.04),logs*.8*(1.-pine));
  vec3 c=base*(room*win+vec3(.010,.011,.016)+warm);
  if(mk.r>.004){
    // The view moves against the room as you look around, so work in its own space.
    vec2 v=p-par,q=(v-VO)/VS;
    float side=smoothstep(760.,420.,q.x)+smoothstep(1440.,1640.,q.x);
    q.x+=side*max(0.,1.-q.y/900.)*min(.5+wind*.28,3.2)*(sin(T*.9+q.y*.006)+.6*sin(T*2.3+q.x*.02+q.y*.013));
    vec2 vs=vec2(1672.,941.);
    if(summer>.01){float w=texture(tUM,q/vs).b;q+=w*summer*(.4+min(wind,10.)*.12)*vec2(2.2*sin(q.y*.55+T*1.7+3.*ns(q*.02)),1.1*sin(q.x*.03+T*1.3+q.y*.2));}
    vec3 art=vec3(0),m=vec3(0);
    if(summer<.99){art+=(1.-summer)*L(texture(tW,q/vs).rgb);m+=(1.-summer)*texture(tWM,q/vs).rgb;}
    if(summer>.01){vec3 g=texture(tU,q/vs).rgb;
      float leaf=autumn*smoothstep(.02,.16,g.g-g.b)*smoothstep(.20,.42,g.g)*smoothstep(-.06,.03,g.g-g.r);
      g=mix(g,vec3(g.g*1.32,g.g*(.66+.22*ns(q*.03)),g.b*.45),leaf*.9);
      art+=summer*L(g);m+=summer*texture(tUM,q/vs).rgb;}
    float dep=m.g,skyA=m.r,lake=m.b,open=1.-smoothstep(.85,1.,dep);vec3 au=vec3(.05,.42,.2)*aur*(1.-.85*cloud);
    vec3 s=sky(v);
    vec3 o=art*(amb+au*.10);
    if(lake>0.){float rp=ns(v*mix(vec2(.05,.4),vec2(.07,.9),summer)+vec2(0.,-T*.5*summer));
      vec3 rf=sky(vec2(v.x+mix(3.,16.,summer)*(rp-.5),2.*HZ-v.y-18.));
      o+=lake*open*rf*mix(.13,.10+.25*rp*rp,summer)*(.6+.4*rp);}
    // a neighbour's lit window, and now and then a snowmobile
    float dark=smoothstep(.5,.1,amb.b);vec2 nb=v-vec2(866.,342.);
    o+=dark*vec3(1.,.52,.16)*(exp(-dot(nb,nb)/3.)+.10*exp(-length((nb-vec2(0.,6.))*vec2(1.,.45))/9.))*open;
    float cyc=mod(seedT,420.);if(cyc<75.&&snow<.75&&summer<.5){vec2 e=v-vec2(mix(1080.,430.,cyc/75.),353.+1.5*sin(cyc*1.7));
      o+=dark*open*(vec3(1.,.93,.75)*exp(-dot(e,e)/4.)*1.4+vec3(.8,.75,.6)*.16*exp(-abs(e.y-2.)/2.6)*smoothstep(0.,-4.,e.x)*exp(e.x/42.));}
    o=mix(o,s,skyA);
    float dist=mix(1.-dep,1.05,skyA);
    vec3 fc=mix(hor,vec3(dot(hor,vec3(.3,.5,.2))),.6)*.85+amb*.05;
    float dens=fog*4.5+snow*snow*2.6+rain*.7;
    o=mix(o,fc,(1.-exp(-dens*dist*dist*(1.+.5*(fbm(v*.008+vec2(T*.02,0.))-.5)))));
    vec3 fk=amb*.95+vec3(.012,.016,.028)+hor*.12+vec3(.20,.10,.03)*(lamp+stove)*.12;
    if(snow>.01)o+=fk*flakes(v,mix(dep,.2,skyA))*.9;
    if(rain>.01)o+=fk*drops(v,mix(dep,.2,skyA));
    o=mix(o,base*(amb*.9+au*.08+vec3(.10,.045,.012)*(lamp+stove)*.35),mk.g*(1.-summer)); // rime on the panes
    o+=vec3(.55,.27,.08)*.010*(lamp+stove*.6); // room light on the glass
    vec2 lr=p-vec2(1010.,430.);o+=lamp*vec3(1.,.55,.2)*(.10*exp(-dot(lr,lr)/90.)+.012*exp(-length(lr)/45.))*smoothstep(.5,.05,amb.b);
    c=mix(c,o,mk.r);
  }
  // fire behind the stove glass
  vec3 h=mat3(2.317098640,0.222979382,-0.000841722,-0.015656072,1.783835056,0.000011588,-636.043576750,-986.014827262,1.227995857)*vec3(p,1.);vec2 f=h.xy/h.z/vec2(96.,264.);
  if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.&&stove>.003){
    float up=smoothstep(.82,.2,f.y);
    float sp=mix(1.,1.35,pine);
    vec2 w=vec2(ns(vec2(f.x*5.,f.y*4.+T*2.3))-.5,ns(vec2(f.x*4.+9.,f.y*3.+T*1.9))-.5)*vec2(.22,.20)*(.15+up)*sp;w.y+=pine*.05*up;w*=vec2(smoothstep(0.,.35,f.x)*smoothstep(1.,.62,f.x),smoothstep(0.,.22,f.y)); // keep the frame of the glass still
    vec3 e=L(texture(tF,clamp(f+w,.02,.98)).rgb);
    float ed=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.02,f.y)*smoothstep(1.,.98,f.y);
    e*=mix(vec3(1.),vec3(1.16,1.08,1.0),pine);
    float sk=0.;for(int i=0;i<5;i++){float k=float(i),t=T*(.55+.17*k)+k*.37,n=floor(t),a=fract(t),r=h1(vec2(n,k+3.));if(r>.55*pine+.03)continue;
      vec2 s=vec2(.2+.6*h1(vec2(n,k+11.))+.12*sin(a*9.+k),.78-a*.75);sk+=smoothstep(.030,.006,length((f-s)*vec2(1.,2.75)))*(1.-a);}
    vec2 jd=(f-jet.xy)*vec2(1.,2.75),ja=vec2(cos(jet.z),-sin(jet.z));float jl=.85*jet.w*(.86+.28*ns(vec2(T*13.,2.))),al=dot(jd,ja)/max(jl,.01);
    float wd=.028+.10*max(al,0.),ac=dot(jd,vec2(-ja.y,ja.x))+(ns(vec2(al*4.-T*11.,7.))-.5)*.09*al;al+=(ns(vec2(al*6.-T*15.,3.))-.5)*.16;
    float jt=step(.01,jet.w)*smoothstep(-.03,.03,al)*smoothstep(1.,.45,al)*smoothstep(wd,0.,abs(ac));
    c+=(e*1.35*fl+vec3(1.,.62,.22)*sk*1.6+mix(vec3(2.1,1.7,.95),vec3(1.6,.62,.10),clamp(al*1.3,0.,1.))*jt)*stove*ed;}
  // lamp flame and halo
  vec2 q=p-vec2(1300.,441.);q.x+=sin(T*2.3)*.5*smoothstep(4.,-14.,q.y);
  float fr=length(q*vec2(1.,q.y<0.?.42:1.));
  c+=lamp*ff*(vec3(1.,.72,.30)*smoothstep(6.,1.5,fr)*1.5+vec3(1.,.50,.15)*(.42*exp(-length(q)/15.)+.10*exp(-length(q)/70.)));
  c+=stove*fl*vec3(1.,.38,.08)*.07*exp(-length(p-vec2(298.,600.))/75.);
  // radio dial
  vec2 r=(p-vec2(1181.,491.))/vec2(56.,25.);c+=radio*vec3(1.,.62,.22)*.16*smoothstep(1.,.5,max(abs(r.x),abs(r.y)))*(.8+.2*sin(T*1.3));
  // steam from the mug
  vec2 z=p-vec2(1251.,518.);if(z.y<0.&&z.y>-90.&&stove>.01){float a=-z.y/90.;float x=z.x+14.*a*(ns(vec2(a*3.-T*.5,2.))-.5)*4.;
    c+=stove*(amb*.3+warm*.05+.02)*exp(-x*x/(18.+240.*a))*smoothstep(0.,.12,a)*(1.-a)*fbm(vec2(z.x*.07,z.y*.045+T*.7))*.5;}
  vec2 vg=gl_FragCoord.xy/vec2(V.w)*1.; c*=1.-.22*smoothstep(.35,.95,length((p/sz-.5)*vec2(1.,.9)));
  c=c/(1.+max(vec3(0),c-.75)*.6);
  c=pow(max(c,0.),vec3(1./2.2))+(h1(gl_FragCoord.xy+fract(T))-.5)/255.;
  O=vec4(c,1);
}`;
