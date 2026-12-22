#include "engrave.h"
static const Bg B0={0,170,175,182,0};
// ---- shared pieces ----
// idol face, front +z, ~1.5 tall. flags: 1 moustache(gold) 2 beard 4 cap 8 blind band(gold) 16 no mouth
static void head(V p,int m,int fl){
  float bs=len(p)-1.25f; if(bs>.5f){U(bs,m);return;}
  float ax=fabsf(p.x);V q=v(ax,p.y,p.z);
  float d=ell(p,v(0,.08f,0),v(.46f,.66f,.47f));
  d=smin(d,ell(p,v(0,-.32f,.06f),v(.33f,.42f,.38f)),.18f);
  d=smin(d,ell(q,v(.23f,-.12f,.27f),v(.15f,.13f,.15f)),.12f); // cheeks
  d=smax(d,-ell(q,v(.185f,.085f,.52f),v(.15f,.085f,.13f)),.07f); // sockets
  d=smin(d,bez(q,v(0,.17f,.47f),v(.17f,.27f,.46f),v(.37f,.13f,.27f),.055f,.06f,.03f),.045f); // brow
  d=smin(d,cap(p,v(0,.16f,.46f),v(0,-.14f,.56f),.045f,.085f),.05f); // nose
  d=smin(d,ell(q,v(.07f,-.15f,.5f),v(.055f,.045f,.06f)),.03f);
  float eye=ell(q,v(.18f,.075f,.36f),v(.115f,.058f,.075f));
  eye=smax(eye,-(fabsf(p.y-.072f)-.006f+mx(0,(fabsf(ax-.18f)-.08f))),.012f);
  d=mn(d,eye);
  if(!(fl&16)){d=smin(d,ell(p,v(0,-.33f,.385f),v(.15f,.055f,.08f)),.04f);d=smax(d,-ell(p,v(0,-.325f,.46f),v(.14f,.012f,.07f)),.015f);}
  d=smin(d,ell(q,v(.46f,.02f,-.02f),v(.05f,.13f,.09f)),.03f); // ears
  if(fl&2){float g=.018f*sinf(p.x*38+sinf(p.y*7)*1.2f);float b=ell(p,v(0,-.62f,.17f),v(.33f,.5f,.27f));b=smax(b,p.y+.36f-.5f*ax*ax,.1f);d=smin(d,b+g,.05f);}
  U(d,m);
  if(fl&4){float c=ell(p,v(0,.3f,-.02f),v(.53f,.62f,.54f));c=smax(c,-(p.y-.33f),.04f);U(c,m);U(tor(p,v(0,.34f,-.02f),.5f,.06f),m);}
  if(fl&1){float a=bez(q,v(.0f,-.2f,.53f),v(.24f,-.18f,.55f),v(.36f,-.52f,.34f),.055f,.075f,.018f);a+=.006f*sinf((p.y+ax*.5f)*110);U(a,GOLD);}
  if(fl&8){float s=ell(p,v(0,.0f,.02f),v(.5f,.62f,.52f));float b1=mx(fabsf(s-.03f)-.02f,fabsf(p.y-.08f)-.1f),b2=mx(fabsf(s-.0f)-.06f,fabsf(p.y+.33f)-.075f);
    b1=mx(b1,-(p.z+.3f));b2=mx(b2,-(p.z+.1f));U(b1+.006f*cosf(p.x*40),GOLD);U(b2+.006f*cosf(p.x*40),GOLD);}
}
static float hill(V p,float h){return (p.y-h)*.6f;}
static float grass(float x,float z){return .05f*fbm(v(x*3,0,z*3))+.02f*noi(v(x*22,0,z*22));}
static void house(V p,V c,float ang,float w,float h,float l,int m){V q=ry(sub(p,c),ang);float bb=len(q)-(w+h+l);if(bb>.6f){U(bb,m);return;}
  float log=.012f*fabsf(sinf(q.y*(PI/.09f)));U(box(q,v(0,h*.5f,0),v(w,h*.5f,l),.01f)+log-.01f,m);
  float ax=fabsf(q.x);float n=(ax*.82f+(q.y-h-w*.95f)*.57f);float roof=mx(mx(n,-(n+.06f)),mx(fabsf(q.z)-l-.09f,h-.12f-q.y));roof+=.008f*sinf(q.z*42)+.006f*sinf(ax*50);
  U(roof*.8f,STONE);U(mx(mx(n+.03f,h-q.y),fabsf(q.z)-l+.02f)+.01f*fabsf(sinf(q.y*34)),m);
  U(box(q,v(0,h*.33f,l),v(w*.22f,h*.33f,.02f),.01f),DARK);
  // crossed gable boards
  for(int s=-1;s<=1;s+=2)U(cap(v(ax,q.y,q.z),v(-.09f,h+w*.95f+.16f,s*(l+.09f)),v(.1f,h+w*.8f,s*(l+.09f)),.016f,.018f),m);}
static float pal(V p,float x0,float x1,float y,float z,float h){float s=.085f;float x=cl(roundf(p.x/s),ceilf(x0/s),floorf(x1/s));float hh=h*(.92f+.16f*hsh((int)x,3,1));V q=v(p.x-x*s,p.y-y,p.z-z);float d=cyl(q,v(0,hh*.5f,0),.036f,hh*.5f,.004f);return mn(d,cap(q,v(0,hh,0),v(0,hh+.06f,0),.034f,.002f));}
static void pine(V p,V c,float h){V q=sub(p,c);float r=sqrtf(q.x*q.x+q.z*q.z);float bb=mx(r-h*.35f,mx(q.y-h*1.05f,-q.y-.1f));if(bb>.4f){U(bb,EARTH);return;}
  float t=q.y/h;float k=(1-t)*h*.3f;float saw=t*7-floorf(t*7);float d=(r-k*(1.05f-.5f*saw)+.02f*sinf(atan2f(q.z,q.x)*11))*.55f;U(mx(d,mx(-(q.y-h*.12f),q.y-h)),EARTH);U(cyl(q,v(0,h*.1f,0),h*.022f,h*.12f,.01f),WOOD);}
static Bg cloud(float x,float y,float lo,float hi,float sc){Bg b=B0;float w=fbm(v(x*sc+3,y*sc*1.9f,2));float w2=fbm(v(x*sc*1.3f+w*2,y*sc*2.2f+5,7));b.t=mix(lo,hi,ss(.35f,.75f,w2));b.s=y+.16f*w2+.05f*w;return b;}
static float seg2(float x,float y,float ax,float ay,float bx,float by){float px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay;float h=cl((px*dx+py*dy)/(dx*dx+dy*dy),0,1);px-=dx*h;py-=dy*h;return sqrtf(px*px+py*py);}
static void fig(V p,int m){}
// ---- 1 PERUN: idol on the hill, lightning ----
static void m_perun(V p){
  U(hill(p,-1.9f-.09f*(p.x*p.x)-.03f*p.z*p.z+grass(p.x,p.z)),EARTH);
  head(sub(p,v(0,.62f,0)),SILVER,1|4);
  float ax=fabsf(p.x);float w=.44f+.05f*(-p.y);V q=v(p.x,p.y,p.z);
  float b=box(q,v(0,-1.15f,0),v(w,1.1f,.36f),.12f)*.9f;b+=.008f*sinf(p.x*34+3*fbm(v(p.x*2,p.y*.7f,1)));
  // arms carved, belt
  b=smin(b,bez(v(ax,p.y,p.z),v(.42f,-.25f,.2f),v(.56f,-.75f,.35f),v(.1f,-.82f,.4f),.09f,.08f,.06f),.05f);
  b=smax(b,-(mx(fabsf(p.y+1.12f)-.02f,-(p.z-.2f))),.02f);b=smax(b,-(mx(fabsf(p.y+1.3f)-.02f,-(p.z-.2f))),.02f);
  float zz=fabsf(fabsf(p.y+1.62f)-.1f-.12f*fabsf(fmodf(p.x*3.2f+30,1)-.5f)*2);b=smax(b,-(mx(zz-.02f,-(p.z-.2f))),.02f);
  U(b,WOOD);
  // axe in hand
  U(cap(p,v(.12f,-1.0f,.5f),v(.12f,-.12f,.46f),.032f,.03f),WOOD);
  {V a=sub(p,v(.12f,-.16f,.46f));float bl=mx(fabsf(a.z)-.03f+.05f*mx(a.x,0),mx(fabsf(a.y+.03f)-.07f-.34f*mx(a.x,0),mx(-a.x-.08f,len(v(a.x,a.y+.03f,0))-.32f)));U(bl*.8f,SILVER);}
}
static Bg b_perun(float x,float y){Bg b=cloud(x,y,.04f,.5f,1.5f);b.t*=ss(-1.2f,.4f,y);
  static const float L[][4]={{.62f,1.1f,.5f,.72f},{.5f,.72f,.66f,.6f},{.66f,.6f,.5f,.2f},{.5f,.2f,.64f,.1f},{.64f,.1f,.52f,-.42f},
   {.5f,.72f,.36f,.55f},{.5f,.2f,.36f,.02f},{-.72f,1.1f,-.6f,.8f},{-.6f,.8f,-.7f,.66f},{-.7f,.66f,-.55f,.36f},{-.55f,.36f,-.64f,.26f},{-.64f,.26f,-.57f,-.05f},{-.7f,.66f,-.8f,.5f}};
  float d=9;for(int i=0;i<13;i++){float k=(i==5||i==6||i==12)?.008f:i<5?0:.004f;d=mn(d,seg2(x,y,L[i][0],L[i][1],L[i][2],L[i][3])+k);}
  float g=expf(-d*7)*.45f;b.t+=g;if(d<.014f){b.t=1.6f;}if(d<.03f){b.r=250;b.g=240;b.b=205;}else{b.r=mix(b.r,240,g*1.6f);b.g=mix(b.g,215,g*1.6f);b.b=mix(b.b,160,g*1.6f);}return b;}
// ---- 2 VELES: bull head with great horns in a forest ----
static void m_veles(V p){
  float ax=fabsf(p.x);V q=v(ax,p.y,p.z);
  float d=ell(p,v(0,.12f,0),v(.5f,.42f,.42f));
  d=smin(d,cap(p,v(0,.0f,.2f),v(0,-.72f,.55f),.36f,.23f),.18f);
  d=smin(d,ell(p,v(0,-.82f,.58f),v(.29f,.2f,.24f)),.08f);
  d=smin(d,bez(q,v(.12f,.18f,.45f),v(.3f,.24f,.42f),v(.45f,.04f,.25f),.06f,.07f,.04f),.06f);
  d=smax(d,-ell(q,v(.34f,-.02f,.42f),v(.1f,.07f,.09f)),.05f);d=mn(d,ell(q,v(.315f,-.025f,.34f),v(.08f,.055f,.08f)));
  d=smax(d,-ell(q,v(.13f,-.8f,.79f),v(.06f,.045f,.09f)),.04f);
  d=smax(d,-ell(p,v(0,-.95f,.75f),v(.2f,.012f,.15f)),.02f);
  // curls of the forehead
  float cu=0;if(p.y>.02f)cu=.03f*noi(v(p.x*14,p.y*14,p.z*9))*ss(.02f,.25f,p.y);d-=cu;
  U(d,BRONZE);
  {float b=ell(p,v(0,-1.75f,-.75f),v(1.35f,1.75f,.8f));b-=.05f*noi(v(p.x*7,p.y*4,p.z*7));U(b*.8f,DARK);}
  U(bez(q,v(.48f,.1f,.02f),v(.95f,.28f,.05f),v(1.0f,-.12f,.15f),.09f,.17f,.02f),BRONZE);//ears
  {float h=bez(q,v(.32f,.38f,.0f),v(1.35f,.5f,.05f),v(.86f,1.5f,.3f),.17f,.15f,.018f);float a=atan2f(p.y-.95f,ax-.45f);h+=.014f*sinf(a*34)*ss(.25f,.5f,ax);U(h,SILVER);}
  // ring of twisted metal
  {V r=sub(p,v(0,-1.0f,.78f));float k=sqrtf(r.x*r.x+r.y*r.y)-.15f;U(sqrtf(k*k+r.z*r.z)-.028f,GOLD);}
  // trunks
  static const float T[][3]={{-1.75f,-2.6f,.2f},{1.7f,-2.4f,.22f},{-1.05f,-4.2f,.2f},{.95f,-4.4f,.18f},{.1f,-5.4f,.2f},{-2.6f,-4.5f,.26f},{2.6f,-4.7f,.25f},{-.5f,-7,.2f},{1.6f,-7,.2f}};
  for(int i=0;i<9;i++){float dx=p.x-T[i][0]-.05f*sinf(p.y*1.3f+i),dz=p.z-T[i][1];float r=sqrtf(dx*dx+dz*dz)-T[i][2]*(1+.25f*ss(-1,-2.2f,p.y));if(r<.2f)r+=.035f*noi(v(atan2f(dz,dx)*6,p.y*2.2f,i));U(r*.8f,WOOD);}
  U(hill(p,-1.9f+.3f*fbm(v(p.x*1.2f,0,p.z*1.2f))),EARTH);
}
static Bg b_veles(float x,float y){Bg b=B0;b.r=170;b.g=176;b.b=160;float r=sqrtf(x*x+(y-.45f)*(y-.45f));b.t=.55f*expf(-r*1.5f);b.s=y+.03f*sinf(x*5);return b;}
// ---- 3 MOKOS: spindle, whorl, warp threads ----
static void m_mokos(V p){
  V q=rz(p,-.16f);
  float sp=cyl(q,v(0,-.05f,0),.05f,1.65f,.03f);U(sp,WOOD);
  U(ell(q,v(0,1.62f,0),v(.075f,.12f,.075f)),WOOD);
  {float r=sqrtf(q.x*q.x+q.z*q.z);float y=q.y-.25f;float b=ell(q,v(0,.25f,0),v(.44f,.82f,.44f));if(b<.15f){float a=atan2f(q.z,q.x);float s=y*30+a*(y>0?2:-2)+3*sinf(y*3);b+=.014f*sinf(s*2.1f)+.02f*sinf(y*9+a);}U(b*.8f,THREAD);(void)r;}
  {V w=sub(q,v(0,-.86f,0));float a=atan2f(w.z,w.x);float d=ell(w,v(0,0,0),v(.42f,.19f,.42f));d=smax(d,fabsf(w.y)-.13f,.03f);d+=.02f*ss(.2f,.9f,cosf(a*9))*ss(.12f,.0f,fabsf(w.y));U(d*.85f,STONE);}
  // running thread to the distaff
  U(bez(p,v(.22f,1.55f,.02f),v(.2f,2.3f,.4f),v(1.3f,2.5f,.2f),.016f,.016f,.016f),GOLD);
  U(bez(p,v(.26f,1.6f,.0f),v(.5f,.6f,.62f),v(.12f,.5f,.47f),.016f,.016f,.016f),GOLD);
  // warp behind, woven band at the bottom
  if(p.z<.0f||1){float z=p.z+1.0f;float s=.12f;float i=cl(roundf(p.x/s),-14,14);float dx=p.x-i*s;float th=sqrtf(dx*dx+z*z)-.019f;U(th,THREAD);
    float yb=p.y+1.55f;if(yb<1.1f){float t=.12f;float j=cl(roundf((p.y+2.6f)/t),0,10);float dy=p.y+2.6f-j*t;int ii=(int)i,jj=(int)j;float zz=z-.035f*cosf(p.x*PI/s+PI*(jj&1));float d=sqrtf(dy*dy*.55f+zz*zz)-.036f;int pat=((abs(ii)+jj)%4==0)||((abs(ii)-jj+40)%4==0);d=mx(d*.7f,fabsf(p.x)-1.76f);U(d,pat?GOLD:BRONZE);}}
}
static Bg b_mokos(float x,float y){Bg b=B0;b.t=.05f;b.s=y;return b;}
// ---- 4 DAZBOG: relief sun over furrowed land ----
static void m_dazbog(V p){
  V c=sub(p,v(0,.55f,-1.2f));float r=sqrtf(c.x*c.x+c.y*c.y),a=atan2f(c.y,c.x);
  if(fabsf(c.z)<1.f&&r<2.6f){
  float disc=mx(r-.78f,fabsf(c.z)-.16f);disc=smax(disc,-(mx(fabsf(r-.62f)-.03f,.06f-c.z)),.03f);
  disc=smin(disc,ell(c,v(0,0,.1f),v(.55f,.55f,.2f)),.05f);
  // six-petal rosette, attested folk ornament, as pure decoration
  float pr=.27f*fabsf(cosf(a*3));disc=smin(disc,mx(r-.12f-pr*1.45f,c.z-.33f+r*.1f)*.6f,.03f);
  U(disc*.8f,GOLD);
  float n=16;float k=a/(2*PI)*n;float i=roundf(k);float da=(k-i)*2*PI/n;float x=r*cosf(da),y=r*sinf(da);int od=((int)i)&1;float L=od?1.5f:1.95f;
  y+=.05f*sinf((x-.85f)*6)*(od?1:-1);float w=(od?.085f:.12f)*(1-ss(.86f,L,x))+.004f;float ray=mx(mx(fabsf(y)-w,.88f-x),x-L);ray=mx(ray,fabsf(c.z)+fabsf(y)*.9f-.12f);U(ray*.6f,od?BRONZE:GOLD);}
  else U(mx(r-2.0f,fabsf(c.z)-.4f)+.1f,GOLD);
  float h=-1.35f+.35f*sinf(p.x*.55f+.4f)-.12f*p.z*.4f;float u=p.x*1.0f/(1+.0f)+.35f*sinf(p.z*.8f);
  float f=.05f*sinf(u*13);U((p.y-h-f*ss(6,0,fabsf(p.z)))*.45f,EARTH);
}
static Bg b_dazbog(float x,float y){Bg b=B0;float dy=y-.3f;float r=sqrtf(x*x+dy*dy);b.r=226;b.g=178;b.b=96;b.t=.1f+.42f*expf(-r*1.6f)*ss(-.7f,.0f,y);b.s=r;return b;}
// ---- 5 STRIBOG: arrows on the sea wind ----
static float sea(V p,float amp){float x=p.x,z=p.z;float a=x*1.1f+z*.7f;float w=.5f*sinf(a)+.27f*sinf(x*2.3f-z*1.3f+1)+.12f*sinf(x*4.1f+z*3.7f)+.05f*sinf(x*9-z*7);float c=1-fabsf(sinf(a*.75f+.4f*sinf(z)));return amp*(w*.5f+c*c*.9f)+.015f*noi(v(x*14,0,z*14));}
static void arrow(V p,V a,V d,float L){V b=add(a,mul(d,L));float bb=cap(p,a,b,.2f,.2f);if(bb>.3f){U(bb,WOOD);return;}
  U(cap(p,a,b,.02f,.02f),WOOD);V q=sub(p,b);float t=dot(q,d);V r=sub(q,mul(d,t));V sd=nrm(crs(d,v(0,0,1)));float u=fabsf(dot(r,sd)),w=fabsf(dot(r,crs(sd,d)));
  float hd=mx(u-(.26f-t)*.32f,mx(w-.02f*(1-t*3),mx(-t-.03f,t-.26f)));U(hd*.8f,SILVER);
  V qa=sub(p,a);float ta=dot(qa,d);V ra=sub(qa,mul(d,ta));u=fabsf(dot(ra,sd));w=fabsf(dot(ra,crs(sd,d)));float fl=mx(mx(u-.1f+.12f*mx(ta-.1f,0),w-.01f),mx(-ta+.6f*u-.03f,ta-.36f));fl+=.006f*sinf((ta-u)*90);U(fl*.8f,SILVER);}
static void m_stribog(V p){U((p.y+1.25f-sea(p,.42f))*.5f,WATER);
  V d=nrm(v(-.9f,-.34f,.32f));
  arrow(p,v(1.55f,1.35f,.3f),d,1.5f);arrow(p,v(.75f,1.75f,-1.0f),d,1.45f);arrow(p,v(1.35f,.25f,-.3f),d,1.35f);arrow(p,v(.1f,.95f,-.7f),d,1.2f);arrow(p,v(-.1f,.35f,.6f),d,1.0f);arrow(p,v(2.2f,1.3f,-2),d,1.5f);arrow(p,v(-.6f,1.9f,-2.2f),d,1.3f);}
static Bg b_stribog(float x,float y){Bg b=B0;float X=x*1.2f,Y=y*1.2f;float w=0;for(int i=0;i<3;i++){float cx[3]={.55f,-.5f,.15f},cy[3]={.95f,.62f,.2f};float dx=X-cx[i],dy=(Y-cy[i])*1.5f;float r=sqrtf(dx*dx+dy*dy);w+=1.3f*expf(-r*2.4f)*sinf(atan2f(dy,dx)+r*7);}
  float f=Y+.28f*w+.12f*sinf(X*2.4f+Y);float bn=fbm(v(X*.7f,f*5,3));b.t=mix(.06f,.62f,ss(.4f,.68f,bn));b.s=f*.8f;return b;}
// ---- 6 KHORS: great disc and the running wolf ----
static void wolf(V p,int m){ // runs to -x
  float bb=ell(p,v(0,.1f,0),v(1.6f,.95f,.4f));if(bb>.4f){U(bb,m);return;}
  float az=fabsf(p.z);V q=v(p.x,p.y,az);
  float d=cap(p,v(-.5f,.22f,0),v(.5f,.16f,0),.24f,.17f);
  d=smin(d,ell(p,v(-.46f,.12f,0),v(.3f,.3f,.2f)),.12f);
  d=smin(d,ell(p,v(.55f,.16f,0),v(.25f,.24f,.17f)),.1f);
  d=smin(d,cap(p,v(-.6f,.32f,0),v(-.95f,.52f,0),.19f,.13f),.12f);
  d=smin(d,ell(p,v(-1.02f,.54f,0),v(.18f,.145f,.13f)),.06f);
  d=smin(d,cap(p,v(-1.1f,.51f,0),v(-1.4f,.43f,0),.085f,.045f),.06f);
  d=smin(d,cap(p,v(-1.1f,.43f,0),v(-1.33f,.34f,0),.045f,.025f),.03f);
  d=smin(d,cap(q,v(-.93f,.62f,.07f),v(-.84f,.82f,.09f),.055f,.008f),.03f);
  #define LEG(x0,y0,x1,y1,x2,y2,x3,y3,z,r) d=smin(d,mn(cap(p,v(x0,y0,z),v(x1,y1,z),r,r*.55f),mn(cap(p,v(x1,y1,z),v(x2,y2,z),r*.55f,r*.36f),cap(p,v(x2,y2,z),v(x3,y3,z),r*.4f,r*.3f))),.05f)
  LEG(-.52f,.05f,-.86f,-.22f,-1.2f,-.18f,-1.33f,-.24f,.1f,.12f);LEG(-.46f,.02f,-.68f,-.32f,-.98f,-.44f,-1.12f,-.5f,-.1f,.12f);
  LEG(.6f,.1f,.72f,-.26f,1.08f,-.3f,1.3f,-.46f,.1f,.15f);LEG(.62f,.1f,.9f,-.16f,1.2f,-.08f,1.45f,-.2f,-.1f,.15f);
  d=smin(d,bez(p,v(.72f,.24f,0),v(1.15f,.42f,0),v(1.55f,.22f,0),.07f,.13f,.015f),.06f);
  d-=.03f*noi(v(p.x*10+p.y*7,p.y*26-p.x*5,p.z*10));U(d*.8f,m);}
static void m_khors(V p){wolf(rz(sub(p,v(.02f,-.62f,.3f)),.12f),SILVER);
  U((p.y+1.42f+.12f*p.x-.35f*fbm(v(p.x*1.1f,0,p.z*1.1f))-.05f*noi(v(p.x*9,0,p.z*9)))*.55f,SNOW);}
static Bg b_khors(float x,float y){Bg b=B0;float dy=y-.28f;float r=sqrtf(x*x+dy*dy);b.s=r;b.r=226;b.g=222;b.b=208;if(r<.56f){b.t=mix(.95f,.55f,ss(.1f,.56f,r))-.35f*ss(.45f,.7f,fbm(v(x*4,y*4,1)));}else{b.t=.07f+.5f*expf(-(r-.56f)*6);if(fabsf(r-.66f)<.012f||fabsf(r-.7f)<.005f){b.t=1;b.r=238;b.g=190;b.b=88;}}return b;}
// ---- 7 SIMARGL: winged beast, invented form ----
static void m_simargl(V p){
  float az=fabsf(p.z);V q=v(p.x,p.y,az);int m=SILVER;
  float d=cap(p,v(-.35f,-.05f,0),v(.55f,-.42f,0),.33f,.27f);
  d=smin(d,cap(p,v(-.45f,.1f,0),v(-.62f,.75f,.0f),.25f,.17f),.16f);
  d=smin(d,ell(p,v(-.75f,.95f,0),v(.25f,.2f,.19f)),.08f);
  d=smin(d,cap(p,v(-.88f,.92f,0),v(-1.24f,.84f,0),.12f,.075f),.06f);
  d=smin(d,cap(p,v(-.88f,.8f,0),v(-1.14f,.68f,0),.055f,.035f),.03f);
  d=smin(d,cap(q,v(-.62f,1.06f,.1f),v(-.42f,1.38f,.14f),.08f,.012f),.04f);
  d=smax(d,-ell(q,v(-.86f,1.0f,.19f),v(.07f,.035f,.05f)),.03f);
  #define LG(x0,y0,x1,y1,x2,y2,z,r) d=smin(d,mn(cap(p,v(x0,y0,z),v(x1,y1,z),r,r*.6f),mn(cap(p,v(x1,y1,z),v(x2,y2,z),r*.6f,r*.45f),cap(p,v(x2,y2,z),v(x2-.2f,y2-.02f,z),r*.5f,r*.4f))),.06f)
  LG(-.45f,-.15f,-.85f,-.45f,-.98f,-.95f,.16f,.16f);LG(-.4f,-.2f,-.45f,-.7f,-.42f,-1.32f,-.16f,.16f);
  LG(.55f,-.45f,.42f,-.95f,.62f,-1.32f,.18f,.22f);LG(.6f,-.45f,.85f,-.85f,.98f,-1.32f,-.16f,.22f);
  // knotted tail
  d=smin(d,bez(p,v(.75f,-.4f,0),v(1.5f,-.4f,0),v(1.25f,.25f,0),.1f,.09f,.07f),.06f);d=smin(d,bez(p,v(1.25f,.25f,0),v(1.02f,.75f,.0f),v(1.4f,.85f,.0f),.07f,.08f,.02f),.03f);
  d-=.02f*noi(v(p.x*9,p.y*22,p.z*9));U(d*.85f,m);
  // collar
  {V c=rz(sub(p,v(-.55f,.45f,0)),.25f);U(tor(c,v(0,0,0),.23f,.045f)+.008f*sinf(atan2f(c.z,c.x)*24),GOLD);}
  // wing: fan of feathers
  for(int i=0;i<9;i++){float t=i/8.f;float a=mix(1.95f,.28f,t);float L=mix(1.55f,1.15f,t)*(1-.0f);V a0=v(-.12f+.12f*t,.12f-.1f*t,.3f+.012f*i);V e=add(a0,v(cosf(a)*L,sinf(a)*L,.12f));V md=add(a0,v(cosf(a+.32f)*L*.6f,sinf(a+.32f)*L*.6f,.16f));
    float f=bez(p,a0,md,e,.05f,.115f,.03f);U(f*.9f+.005f*sinf((p.x+p.y)*70),i%2?GOLD:BRONZE);}
  U(ell(p,v(-.1f,.12f,.32f),v(.22f,.2f,.1f)),GOLD);
  U(hill(p,-1.38f+.05f*fbm(v(p.x*3,0,p.z*3))),EARTH);}
static Bg b_simargl(float x,float y){Bg b=B0;b.r=150;b.g=165;b.b=160;/* sprouting tendrils */float f=0;for(int i=0;i<5;i++){float cx=-.75f+i*.38f,cy=.55f+.3f*sinf(i*2.1f);float dx=x-cx,dy=y-cy;float r=sqrtf(dx*dx+dy*dy),a=atan2f(dy,dx);float s=sinf(a+logf(r+.02f)*5*(i&1?1:-1));f=mx(f,ss(.93f,.99f,s)*ss(.34f,.26f,r));}b.t=.07f+.45f*f;b.s=y+.02f*sinf(x*8);return b;}
// ---- 8 SVAROG: anvil, hammer, tongs from the sky ----
static void m_svarog(V p){
  float an=box(p,v(0,-.45f,0),v(.78f-.0f,.17f,.3f),.04f);
  {V q=sub(p,v(-.98f,-.38f,0));an=smin(an,cap(q,v(.25f,0,0),v(-.42f,.08f,0),.17f,.015f),.05f);}
  float w=.2f+.55f*(p.y+.98f)*(p.y+.98f)*1.6f;an=smin(an,box(p,v(0,-.86f,0),v(w,.3f,.2f+.3f*(p.y+.95f)*(p.y+.95f)),.03f)*.8f,.05f);an=smin(an,box(p,v(0,-1.24f,0),v(.58f,.1f,.34f),.04f),.06f);U(an,DARK);
  {float r=sqrtf(p.x*p.x+p.z*p.z);float st=mx(r-.72f-.02f*sinf(atan2f(p.z,p.x)*9),p.y+1.34f);U(st*.8f,WOOD);}
  // glowing bar on the anvil
  U(box(rz(p,.0f),v(.1f,-.235f,.08f),v(.5f,.045f,.07f),.02f),FIRE);
  // hammer raised
  {V q=rz(sub(p,v(.42f,.62f,.12f)),-.62f);U(cap(q,v(0,-.0f,0),v(1.25f,-.05f,0),.05f,.065f),WOOD);U(box(q,v(-.05f,0,0),v(.17f,.38f,.17f),.04f)+.0f,SILVER);U(box(q,v(-.05f,.0f,0),v(.185f,.05f,.185f),.02f),GOLD);}
  // tongs descending
  {V q=rz(sub(p,v(-.62f,.72f,.0f)),.32f);float ax=fabsf(q.x);V h=v(ax,q.y,q.z);U(bez(h,v(.02f,.1f,0),v(.22f,.6f,0),v(.12f,1.4f,0),.045f,.045f,.035f),SILVER);U(bez(h,v(.02f,.1f,0),v(.26f,-.2f,0),v(.03f,-.5f,0),.05f,.055f,.03f),SILVER);U(sph(q,v(0,.1f,.03f),.085f),GOLD);}
  // sparks
  for(int i=0;i<26;i++){float a=hsh(i,1,1)*PI,r=.45f+1.25f*hsh(i,2,1);V c=v(.1f+cosf(a)*r*.9f,-.2f+sinf(a)*r*.75f,.2f+.4f*hsh(i,3,1));V e=add(c,v(cosf(a)*.07f,sinf(a)*.07f,0));U(cap(p,c,e,.006f,.014f),FIRE);}
  U(hill(p,-1.75f),EARTH);}
static Bg b_svarog(float x,float y){Bg b=B0;b.r=240;b.g=130;b.b=58;float dy=y+.12f;float r=sqrtf(x*x+dy*dy*.6f);float f=fbm(v(x*3.2f,y*1.6f-3,4));b.t=.75f*expf(-r*2.0f)*(.45f+f);b.s=x*.95f+.16f*sinf(y*5+x*3)+.2f*f;return b;}
// ---- 9 SVANTOVIT: four-headed figure with horn ----
static void m_svantovit(V p){
  if(p.y>-.3f){for(int i=0;i<4;i++){V q=ry(sub(p,v(0,.8f,0)),.62f+i*PI/2);q=sub(q,v(0,0,.36f));float R0=R;int M0=M;R=1e9f;head(mul(q,1/.86f),WOOD,2);float d=R*.86f;R=R0;M=M0;U(d,WOOD);}
  }
  // robe
  float r=sqrtf(p.x*p.x*.8f+p.z*p.z*1.2f),a=atan2f(p.z,p.x);float w=.52f+.13f*ss(-.2f,-2.2f,p.y)-.12f*ss(-.1f,.3f,p.y);float d=mx(r-w+.022f*sinf(a*15)*ss(-.5f,-1.2f,p.y),mx(p.y-.28f,-(p.y+2.3f)));d=smax(d,p.y-.22f,.2f);
  // arms: right (viewer left) lifts the horn, left bent to the side
  d=smin(d*.85f,bez(p,v(-.5f,.05f,.05f),v(-.95f,-.55f,.2f),v(-.5f,-.45f,.62f),.15f,.12f,.085f),.06f);
  d=smin(d,bez(p,v(.5f,.05f,.05f),v(1.05f,-.5f,.05f),v(.5f,-.78f,.32f),.15f,.12f,.085f),.06f);U(d,WOOD);
  U(tor(v(p.x*.95f,p.y,p.z*1.1f),v(0,-.82f,0),.56f,.05f),GOLD);
  {float h=bez(p,v(-.62f,.12f,.62f),v(-.52f,-.55f,.78f),v(-.05f,-.5f,.72f),.15f,.1f,.02f);U(h,SILVER);V m=sub(p,v(-.625f,.15f,.615f));U(tor(rz(m,-.12f),v(0,.02f,0),.15f,.028f),GOLD);U(mx(len(sub(p,v(-.62f,.18f,.62f)))-.13f,fabsf(p.y-.17f)-.01f),DARK);}
  // sword hanging
  {V q=rz(sub(p,v(.42f,-.85f,.5f)),-.18f);U(box(q,v(0,-.62f,0),v(.065f,.62f,.022f),.02f),SILVER);U(box(q,v(0,.03f,0),v(.18f,.03f,.045f),.015f),GOLD);U(cap(q,v(0,.05f,0),v(0,.27f,0),.035f,.035f),BRONZE);U(ell(q,v(0,.32f,0),v(.085f,.055f,.05f)),GOLD);}
  // hangings of the inner sanctuary
  {float z=p.z+1.7f-.13f*sinf(p.x*5.2f)-.05f*sinf(p.x*11+1);if(fabsf(p.x)>.0f)U(z*.6f,BRONZE);}
  for(int s=-1;s<=1;s+=2)U(cyl(p,v(s*1.45f,0,-.9f),.13f,4,.02f)+.01f*sinf(p.y*14),WOOD);
  U(hill(p,-2.25f),STONE);}
static Bg b_flat(float x,float y){Bg b=B0;b.t=.05f;b.s=y;return b;}
// ---- 10 TRIGLAV: three heads, golden bands ----
static void m_triglav(V p){
  static const float A[3]={0,1.2f,-1.2f};
  for(int i=0;i<3;i++){V q=ry(sub(p,v(i==1?.42f:i==2?-.42f:0,i?.24f:.44f,i?-.22f:.22f)),A[i]);q=sub(q,v(0,0,i?.34f:.2f));float R0=R;int M0=M;R=1e9f;head(mul(q,1/.98f),SILVER,2|8|16);float d=R*.98f;int mm=M;R=R0;M=M0;U(d,mm);}
  float d=cap(p,v(0,-.2f,-.1f),v(0,-1.0f,-.1f),.42f,.5f);d=smin(d,ell(p,v(0,-1.75f,-.1f),v(1.25f,.72f,.55f)),.25f);d+=.02f*sinf(p.x*16+sinf(p.y*3))*ss(-.9f,-1.3f,p.y);U(d*.9f,WOOD);
  {V q=v(p.x*.8f,p.y+1.05f+.22f*mx(p.z,0)*.8f,p.z);float t=tor(q,v(0,0,-.05f),.62f,.07f);t+=.018f*sinf(atan2f(q.z,q.x)*34+q.y*30);U(t*.8f,GOLD);}
}
static Bg b_triglav(float x,float y){Bg b=B0;b.r=190;b.g=186;b.b=176;/* three realms: rays, horizon lines, deep */
  if(y>.42f){float r=sqrtf(x*x+(y+.2f)*(y+.2f));float a=atan2f(x,y+.2f);b.s=a*.9f;b.t=.1f+.34f*ss(.0f,1,cosf(a*26))*ss(.4f,.7f,y);(void)r;}else{b.s=y+.02f*sinf(x*9);b.t=.05f+.1f*ss(-1,.4f,y);}return b;}
// ---- 11 ARKONA: chalk cape, rampart, temple ----
static float f_ark(V p){ // chalk cliff: plateau cut by an edge
  float e=p.z*.9f+.55f*p.x-.15f+.6f*fbm(v(p.x*1.3f,3,p.z*1.3f))-.22f*(p.y+.2f)+.1f*fbm(v(p.x*5,p.y*1.2f,p.z*5));float top=.05f*fbm(v(p.x*2,1,p.z*2));
  float rr=sqrtf((p.x+.35f)*(p.x+.35f)*.8f+(p.z+1.5f)*(p.z+1.5f));top+=.36f*expf(-(rr-1.75f)*(rr-1.75f)*28);
  return smax((p.y-top)*.7f,e*.7f,.08f);}
static void m_arkona(V p){
  float h=f_ark(p);U(h*.8f,(p.y<-.1f)?SNOW:EARTH);
  U((p.y+1.5f-sea(mul(p,1.6f),.1f))*.5f,WATER);
  V c=v(-.35f,.02f,-1.5f);house(p,c,.45f,.5f,.55f,.62f,WOOD);
  {V q=ry(sub(p,c),.45f);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)U(cyl(q,v(i*.72f,.42f,j*.86f),.045f,.44f,.01f),WOOD);
   U(box(v(fabsf(q.x),q.y,q.z),v(.72f,.84f,0),v(.035f,.035f,.95f),.01f),WOOD);U(box(v(q.x,q.y,fabsf(q.z)),v(0,.84f,.86f),v(.8f,.035f,.035f),.01f),WOOD);}
  {V q=sub(p,v(.72f,.0f,-1.0f));U(cyl(q,v(0,.75f,0),.022f,.8f,.005f),WOOD);float fl=mx(fabsf(q.z-.05f*sinf(q.x*9))-.012f,mx(fabsf(q.y-1.32f+.05f*q.x)-.16f+.1f*q.x,mx(-q.x,q.x-.55f)));U(fl*.7f,GOLD);}
}
static Bg b_arkona(float x,float y){Bg b=cloud(x,y,.05f,.5f,1.1f);float r=sqrtf((x+.4f)*(x+.4f)+(y-.62f)*(y-.62f));b.t*=ss(-.3f,.5f,y);if(r<.11f){b.t=.95f;b.r=238;b.g=214;b.b=160;}else b.t+=.3f*expf(-(r-.11f)*6);return b;}
// ---- 12 WOLIN: riverside town ----
static void boat(V p,V c,float ang,float s){V q=mul(ry(sub(p,c),ang),1/s);float bb=len(q)-1.6f;if(bb>.4f){U(bb*s,WOOD);return;}
  float t=q.x/1.25f;float sh=.32f*t*t*t*t;float w=.3f*(1-t*t)+.0f;float hh=ell(v(q.x,q.y-sh,q.z),v(0,.1f,0),v(1.28f,.34f,.36f));hh=mx(hh,q.y-sh-.12f);hh=mx(hh,-ell(v(q.x,q.y-sh,q.z),v(0,.16f,0),v(1.16f,.3f,.29f)));hh+=.008f*sinf((q.y-sh)*60);U(hh*s*.8f,WOOD);(void)w;
  U(cap(q,v(1.12f,.3f,0),v(1.4f,.72f,0),.05f,.03f)*s,WOOD);U(cap(q,v(-1.12f,.3f,0),v(-1.35f,.6f,0),.05f,.03f)*s,WOOD);for(int i=-1;i<=1;i++)U(box(q,v(i*.45f,.1f,0),v(.05f,.02f,.3f),.01f)*s,WOOD);}
static void m_wolin(V p){
  U((p.y+1.0f-sea(mul(p,2.2f),.035f))*.5f,WATER);
  float land=-.72f+.12f*fbm(v(p.x,0,p.z*2))+.1f*ss(-1,-5,p.z);float e=ss(-.35f,-.75f,p.z+.15f*sinf(p.x*2));U((p.y-mix(-1.6f,land,e))*.45f,EARTH);
  static const float H[][6]={{-1.55f,-1.4f,.25f,.42f,.4f,.55f},{-.35f,-1.55f,-.2f,.4f,.42f,.6f},{.95f,-1.45f,.3f,.46f,.42f,.55f},{2.1f,-1.8f,-.3f,.42f,.4f,.5f},{-2.5f,-2.2f,-.2f,.45f,.4f,.5f},{-1.0f,-2.9f,.5f,.42f,.45f,.5f},{.35f,-2.9f,-.4f,.42f,.45f,.5f},{1.6f,-3.1f,.3f,.45f,.45f,.5f},{-2.2f,-3.9f,.2f,.5f,.5f,.6f},{-.3f,-4.3f,.1f,.5f,.6f,.6f},{1.0f,-4.6f,-.2f,.5f,.5f,.6f}};
  for(int i=0;i<11;i++)house(p,v(H[i][0],-.68f+(i>4?.12f:0)+(i>7?.14f:0),H[i][1]),H[i][2],H[i][3],H[i][4],H[i][5],WOOD);
  // jetty
  U(box(p,v(.85f,-.82f,-.05f),v(.22f,.03f,.85f),.01f)+.008f*sinf(p.z*44),WOOD);{V q=v(fabsf(p.x-.85f)-.2f,p.y,p.z-cl(roundf(p.z/.4f),-1,2)*.4f);U(cyl(q,v(0,-1,0),.035f,.32f,.01f),WOOD);}
  boat(p,v(-.72f,-.98f,.62f),.18f,.66f);boat(p,v(2.0f,-.98f,.25f),-.4f,.5f);
  U(pal(p,-4,4,-.4f,-5.4f,.8f),WOOD);}
static Bg b_wolin(float x,float y){Bg b=cloud(x,y,.12f,.42f,1.2f);for(int i=0;i<4;i++){float cx=-.35f+i*.27f;float t=(y+.02f);if(t>0){float dx=x-cx-.09f*sinf(t*6+i)*t*2-.18f*t;float w=.018f+.07f*t;b.t+=.34f*expf(-dx*dx/(w*w))*expf(-t*2.4f);}}return b;}
// ---- 13 SCZECIN: three hills over the river, the middle one highest ----
static float f_szc(V p){float h=-1.15f;float a=p.x+1.75f,b=p.x-.05f,c=p.x-1.8f;h+=.95f*expf(-(a*a+(p.z+2.4f)*(p.z+2.4f))*.95f);h+=1.75f*expf(-(b*b+(p.z+3.1f)*(p.z+3.1f))*.62f);h+=.85f*expf(-(c*c+(p.z+2.2f)*(p.z+2.2f))*.95f);h+=.07f*fbm(v(p.x*3,2,p.z*3));return h-.55f*ss(-.7f,.1f,p.z);}
static void m_szczecin(V p){U((p.y-f_szc(p))*.42f,EARTH);U((p.y+1.32f-sea(mul(p,2.4f),.03f))*.5f,WATER);
  house(p,v(.05f,.52f,-3.0f),.35f,.36f,.42f,.42f,WOOD);
  {V q=sub(p,v(.72f,.35f,-2.75f));U(cap(q,v(0,-.2f,0),v(.02f,.35f,0),.05f,.035f),WOOD);U(sph(q,v(.02f,.62f,0),.27f)-.12f*noi(mul(q,9)),EARTH);} // the oak
  static const float H[][3]={{-1.75f,-2.3f,.3f},{-2.15f,-1.75f,-.2f},{-1.35f,-1.65f,.4f},{1.8f,-2.1f,-.3f},{1.4f,-1.55f,.2f},{2.2f,-1.5f,-.3f},{-.45f,-1.75f,.1f},{.45f,-1.6f,-.2f},{-.75f,-1.05f,.3f},{.05f,-1.05f,0},{.9f,-1.0f,-.3f},{-1.65f,-1.0f,.1f},{1.75f,-.95f,.2f}};
  for(int i=0;i<13;i++){V c=v(H[i][0],0,H[i][1]);c.y=f_szc(c)-.05f;house(p,c,H[i][2],.2f,.2f,.26f,WOOD);}
  U(pal(p,-3.2f,3.2f,-1.25f,-.62f,.42f),WOOD);boat(p,v(-.7f,-1.32f,.55f),.1f,.42f);}
static Bg b_szc(float x,float y){Bg b=B0;b.r=190;b.g=190;b.b=186;float r=sqrtf(x*x+(y-.25f)*(y-.25f));b.t=.12f+.5f*expf(-r*2.2f)+.12f*fbm(v(x*2,y*5,1));b.s=y+.05f*fbm(v(x*2,y*4,1));return b;}
// ---- 14 KUMIR: rough-hewn pole in a snowy clearing ----
static void m_kumir(V p){
  float n=fbm(v(p.x*1.5f,p.y*.5f,p.z*1.5f));float r=sqrtf(p.x*p.x+p.z*p.z);float a=atan2f(p.z,p.x);
  float w=.36f+.03f*sinf(p.y*1.7f)+.05f*ss(.2f,.9f,p.y)-.1f*ss(.45f,.3f,p.y)*ss(.05f,.25f,p.y);
  float d=mx(r-w,mx(p.y-1.35f+.35f*fabsf(p.x),-(p.y+2.4f)));if(d<.2f){d+=.022f*fabsf(sinf(a*6+n*6))+.012f*sinf(a*23+n*9);
    float f=p.z;float ax=fabsf(p.x);if(f>0){
     // planed face: T-shaped brow and nose left standing
     float cut=mx(mx(ax-.27f,fabsf(p.y-.75f)-.4f),.27f-f);d=smax(d,-cut,.03f);
     d=smin(d,box(p,v(0,.94f,.29f),v(.25f,.045f,.07f),.02f),.02f);d=smin(d,cap(p,v(0,.92f,.28f),v(0,.62f,.31f),.04f,.065f),.02f);
     d=smax(d,-ell(v(ax,p.y,p.z),v(.14f,.82f,.29f),v(.06f,.028f,.05f)),.012f);d=smax(d,-box(p,v(0,.49f,.28f),v(.11f,.018f,.05f),.005f),.012f);
     for(int i=0;i<3;i++)d=smax(d,-(mx(fabsf(p.y+.28f+i*.16f+.35f*ax)-.018f,.2f-f)),.02f);}}
  U(d*.75f,WOOD);
  U((p.y+1.75f-.35f*expf(-r*r*1.5f)-.25f*fbm(v(p.x*.9f,0,p.z*.9f)))*.6f,SNOW);
  {float ra=sqrtf(p.x*p.x+(p.z+.1f)*(p.z+.1f));float k=roundf(a/(2*PI)*18);float an=k*2*PI/18;V q=v(p.x-1.35f*cosf(an),p.y,p.z-1.35f*sinf(an));if((int)k!=4&&(int)k!=5)U(cap(q,v(0,-2,0),v(0,-1.05f-.14f*hsh((int)k,1,1),0),.055f,.045f)*.9f,WOOD);(void)ra;}
  static const float P[][3]={{-1.9f,-3,3.4f},{1.8f,-2.8f,3.1f},{-2.9f,-4.2f,4.2f},{2.9f,-4.4f,4.3f},{-1,-5,4},{.9f,-5.4f,4.3f},{0,-6.5f,4.4f},{-4,-6,5},{4,-6,5}};
  for(int i=0;i<9;i++)pine(p,v(P[i][0],-1.75f,P[i][1]),P[i][2]);}
static Bg b_kumir(float x,float y){Bg b=B0;b.t=.1f+.18f*ss(1,-.4f,y);b.s=y;float X=x*46,Y=y*46;float h=hsh((int)floorf(X),(int)floorf(Y),5);if(h>.965f){float dx=X-floorf(X)-.5f,dy=Y-floorf(Y)-.5f;if(dx*dx+dy*dy<.05f)b.t=1.3f;}return b;}
// ---- 15 SREBRNA GLAVA: turned silver head ----
static void m_srebrna(V p){V q=ry(sub(p,v(.05f,.12f,0)),.72f);float R0=R;int M0=M;R=1e9f;head(mul(q,1/1.45f),SILVER,16|2);float d=R*1.45f;R=R0;M=M0;
  // hammered surface and strands of hair
  V h=mul(q,1/1.45f);if(d<.2f){d+=.008f*noi(mul(q,9));float hair=ell(h,v(0,.18f,-.1f),v(.52f,.68f,.52f));hair=smax(hair,-(h.y-.22f+1.1f*mx(-h.z,0)*.7f),.03f);hair+=.016f*sinf(atan2f(h.z,h.x)*30+h.y*5);d=smin(d,hair*1.45f,.02f);}
  U(d*.85f,SILVER);
  U(mx(sqrtf(p.x*p.x+p.z*p.z)-.62f,p.y+1.0f)+.015f*sinf(atan2f(p.z,p.x)*22+4*fbm(mul(p,2))),WOOD);
  U(tor(p,v(0,-1.02f,0),.63f,.07f),BRONZE);{float a=atan2f(p.z,p.x);float k=roundf(a/(2*PI)*20)*2*PI/20;U(sph(p,v(.7f*cosf(k),-1.02f,.7f*sinf(k)),.035f),SILVER);}}
static Bg b_srebrna(float x,float y){Bg b=B0;float r=sqrtf((x+.35f)*(x+.35f)+(y-.4f)*(y-.4f));b.t=.05f+.3f*expf(-r*2);b.s=x*.7f+y*.7f;return b;}
// ---- 16 ZLATI BRKI: moustache on dark hammered plate ----
static void m_brki(V p){float n=0;{float s=.2f;float X=p.x/s,Y=p.y/s;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){int cx=(int)floorf(X)+i,cy=(int)floorf(Y)+j;float dx=X-cx-hsh(cx,cy,1),dy=Y-cy-hsh(cx,cy,2);n=mx(n,expf(-(dx*dx+dy*dy)*3.2f));}}
  U((p.z+.3f+.05f*n)*.7f,DARK);float ax=fabsf(p.x);V q=v(ax,p.y,p.z);
  for(int k=0;k<6;k++){float t=k/5.f;float d=bez(q,v(.02f,.42f-.5f*t,.06f+.08f*sinf(t*PI)),v(.72f+.05f*t,.62f-.95f*t,.26f+.06f*sinf(t*PI)),v(1.2f,-.42f-.03f*t,.02f),.09f,.13f,.03f);
    U(d*.9f+.005f*sinf((ax*.7f-p.y)*70),GOLD);}
  // curled tips
  {V c=sub(q,v(1.27f,-.32f,.02f));float r=sqrtf(c.x*c.x+c.y*c.y);float a=atan2f(c.y,c.x);float s=r-(.05f+.026f*(a+PI));if(r<.26f)U(sqrtf(s*s+c.z*c.z)-.035f,GOLD);}
  U(ell(p,v(0,.3f,.1f),v(.09f,.13f,.09f)),GOLD);
  // rivets at the edge
  for(int s=0;s<2;s++){V r=v(ax-1.22f,fabsf(p.y)-1.5f,p.z+.26f);U(ell(r,v(0,0,0),v(.075f,.075f,.06f)),SILVER);r=v(ax,fabsf(p.y)-1.5f,p.z+.26f);U(ell(r,v(0.41f,0,0),v(.075f,.075f,.06f)),SILVER);}
}
// ---- 17 STIRJE OBRAZI: four faces around one axis, seen from above ----
static void m_stirje(V p){ // camera looks down -z; faces radiate in the plane
  for(int i=0;i<4;i++){V q=rz(p,i*PI/2);q=sub(q,v(0,1.02f,0));float R0=R;int M0=M;R=1e9f;head(mul(v(q.x,q.y,q.z),1/.95f),i&1?SILVER:BRONZE,(i&1?1:0)|2);float d=R*.95f;int m=M;R=R0;M=M0;U(d,m);}
  float r=sqrtf(p.x*p.x+p.y*p.y);float a=atan2f(p.y,p.x);
  U(mx(r-1.92f,fabsf(p.z+.35f)-.12f),DARK);{float q=r-1.92f;U(sqrtf(q*q+(p.z+.25f)*(p.z+.25f))-.07f+.016f*sinf(a*60+p.z*20),GOLD);q=r-1.72f;U(sqrtf(q*q+(p.z+.23f)*(p.z+.23f))-.018f,SILVER);}
  U(box(rz(p,PI/4),v(0,0,.42f),v(.17f,.17f,.12f),.04f),GOLD);
  for(int i=0;i<4;i++){V q=rz(p,PI/4+i*PI/2);U(ell(q,v(0,1.38f,-.18f),v(.13f,.22f,.1f)),GOLD);U(cap(q,v(0,.35f,-.1f),v(0,1.1f,-.2f),.05f,.02f),BRONZE);}}
// ---- 18 ZLATI IDOL: small gilded figure hidden in a hollow tree ----
static void m_idol(V p){
  float a=atan2f(p.z,p.x),r=sqrtf(p.x*p.x+p.z*p.z);float fl=1.28f+.55f*ss(-.9f,-2.1f,p.y)*(.6f+.4f*sinf(a*5+1))+.1f*sinf(a*3+p.y*.8f);
  float d=r-fl;float cav=ell(p,v(0,-.12f,1.05f),v(.62f+.06f*sinf(p.y*5),1.12f,1.0f));
  if(d<.5f||cav<.4f){float bark=.12f*fabsf(sinf(a*9+2.4f*fbm(v(p.x*1.4f,p.y*.8f,p.z*1.4f))*3))+.05f*noi(v(p.x*9,p.y*3,p.z*9));d+=bark*ss(-.02f,.25f,cav);}
  d=smax(d,-cav,.16f);U(d*.6f,WOOD);
  // swollen lip of the hollow
  // figure
  V q=mul(sub(p,v(0,.28f,.62f)),1/.34f);float R0=R;int M0=M;R=1e9f;head(q,GOLD,4|2);float h=R*.34f;R=R0;M=M0;U(h,GOLD);
  {float w=.17f+.05f*(-p.y);float b=box(sub(p,v(0,-.42f,.6f)),v(0,0,0),v(w,.52f,.14f),.07f);float ax=fabsf(p.x);b=smin(b,bez(v(ax,p.y,p.z),v(.17f,-.08f,.62f),v(.27f,-.34f,.72f),v(.03f,-.36f,.79f),.06f,.055f,.04f),.03f);b+=.006f*sinf(p.y*46)*ss(-.45f,-.55f,p.y);U(b*.9f,GOLD);}
  U(ell(p,v(0,-1.02f,.62f),v(.5f,.12f,.3f))-.03f*noi(mul(p,14)),EARTH);
  U((p.y+2.0f-.25f*fbm(v(p.x*1.5f,0,p.z*1.5f)))*.6f,EARTH);
  static const float T[][3]={{-2.6f,-3,.3f},{2.5f,-3.4f,.3f},{-1.7f,-5,.25f},{1.9f,-5.6f,.25f}};for(int i=0;i<4;i++){float dx=p.x-T[i][0],dz=p.z-T[i][1];U((sqrtf(dx*dx+dz*dz)-T[i][2])*.9f,WOOD);}}
static Bg b_idol(float x,float y){Bg b=B0;b.r=170;b.g=176;b.b=160;b.t=.2f*ss(-1,.8f,y)+.04f;b.s=y;return b;}
#undef H
#define VV(a,b,c) {a,b,c}
static Scene SC[]={
{"perun",m_perun,b_perun,VV(-.5f,-.75f,5.4f),VV(0,-.28f,0),0.44f,VV(-.5f,.4f,3.4f),VV(0,.5f,0),.52f,VV(.55f,.7f,.6f),.0f,14},
{"veles",m_veles,b_veles,VV(0,-.2f,5.6f),VV(0,.18f,0),0.38f,VV(.6f,.1f,4.2f),VV(0,.2f,0),.62f,VV(-.5f,.8f,.55f),.16f,16},
{"mokos",m_mokos,b_mokos,VV(.7f,.2f,6.0f),VV(0,-.12f,0),0.40f,VV(.8f,.3f,3.2f),VV(0,-.35f,0),.55f,VV(-.6f,.6f,.7f),.0f,12},
{"dazbog",m_dazbog,b_dazbog,VV(0,-.1f,6.2f),VV(0,.18f,0),0.45f,VV(.6f,.6f,3.4f),VV(0,.55f,-1.2f),.5f,VV(-.4f,.75f,.5f),.05f,22},
{"stribog",m_stribog,b_stribog,VV(-.2f,.1f,5.2f),VV(0,.25f,0),0.46f,VV(.2f,.7f,3.9f),VV(.45f,.75f,-.4f),.55f,VV(-.5f,.8f,.3f),.07f,24},
{"khors",m_khors,b_khors,VV(0,-.5f,6.0f),VV(0,-.02f,0),0.42f,VV(-.4f,-.3f,4.2f),VV(-.35f,-.2f,0),.55f,VV(-.35f,.6f,.7f),.06f,24},
{"simargl",m_simargl,b_simargl,VV(-.4f,.2f,5.8f),VV(.08f,.18f,0),0.36f,VV(-1.0f,.9f,3.6f),VV(-.35f,.65f,0),.55f,VV(-.5f,.75f,.6f),.03f,18},
{"svarog",m_svarog,b_svarog,VV(.5f,.35f,5.6f),VV(0,.0f,0),0.38f,VV(.9f,.1f,3.8f),VV(.15f,-.05f,0),.6f,VV(.1f,.5f,.85f),.03f,16},
{"svantovit",m_svantovit,b_flat,VV(0,-.1f,5.9f),VV(0,-.32f,0),0.40f,VV(.3f,.9f,3.4f),VV(0,.72f,0),.52f,VV(-.6f,.6f,.65f),.0f,14},
{"triglav",m_triglav,b_triglav,VV(0,.0f,5.9f),VV(0,-.28f,0),0.36f,VV(-1.0f,.5f,3.9f),VV(-.1f,.28f,0),.56f,VV(-.45f,.7f,.6f),.0f,14},
{"arkona",m_arkona,b_arkona,VV(2.4f,1.15f,3.9f),VV(-.0f,.02f,-1.0f),0.44f,VV(1.4f,1.5f,2.6f),VV(-.35f,.35f,-1.5f),.5f,VV(.35f,.6f,.75f),.02f,30},
{"wolin",m_wolin,b_wolin,VV(-1.1f,.95f,4.3f),VV(0,-.15f,-1.2f),0.50f,VV(-1.3f,.2f,2.4f),VV(-.5f,-.45f,-.6f),.62f,VV(-.6f,.65f,.5f),.05f,30},
{"szczecin",m_szczecin,b_szc,VV(0,.3f,4.4f),VV(0,-.02f,-2),0.52f,VV(-.4f,1.0f,.6f),VV(.15f,.55f,-3),.55f,VV(-.65f,.6f,.45f),.03f,30},
{"kumir",m_kumir,b_kumir,VV(.7f,-.5f,5.6f),VV(0,-.05f,0),0.40f,VV(.6f,.6f,2.6f),VV(0,.62f,0),.55f,VV(-.65f,.6f,.5f),.09f,20},
{"srebrna-glava",m_srebrna,b_srebrna,VV(0,.1f,5.2f),VV(0,.02f,0),0.36f,VV(.9f,.3f,3.4f),VV(.2f,.15f,.2f),.55f,VV(-.35f,.6f,.75f),.0f,12},
{"zlati-brki",m_brki,b_flat,VV(0,.0f,5.4f),VV(0,-.05f,0),0.40f,VV(.9f,-.3f,2.9f),VV(.45f,.0f,0),.6f,VV(-.55f,.75f,.5f),.0f,12},
{"stirje-obrazi",m_stirje,b_flat,VV(0,0,6.8f),VV(0,0,0),0.40f,VV(.9f,.6f,3.9f),VV(.55f,.55f,0),.62f,VV(-.5f,.6f,.7f),.0f,14},
{"zlati-idol",m_idol,b_idol,VV(.35f,-.1f,5.6f),VV(0,-.18f,0),0.42f,VV(.25f,.2f,3.2f),VV(0,-.02f,.5f),.42f,VV(-.35f,.55f,.8f),.07f,20}};
// ---- renderer ----
static int W,HH;static Scene*S;static int TH;static float *T,*Sx,*Dp;static unsigned char*Cc;static short*Id;
static float map(V p){R=1e9f;M=0;S->map(p);return R;}
static void*work(void*arg){int k=(int)(long)arg;V ro=TH?S->tro:S->ro,ta=TH?S->tta:S->ta;float fov=TH?S->tfov:S->fov;V f=nrm(sub(ta,ro)),r=nrm(crs(f,v(0,1,0))),u=crs(r,f);V L=nrm(S->l),L2=nrm(v(-L.x*1.3f,.25f,-.45f));V hd=nrm(add(add(mul(u,.93f),mul(f,.42f)),mul(r,.16f)));
 for(int y=k;y<HH;y+=2)for(int x=0;x<W;x++){int i=y*W+x;float X=(2*(x+.5f)-W)/HH,Y=1-2*(y+.5f)/HH;V rd=nrm(add(f,add(mul(r,X*fov),mul(u,Y*fov))));
  Bg b=S->bg(X,Y);float t=.5f;int hit=0;for(int s=0;s<170;s++){float d=map(add(ro,mul(rd,t)));if(d<.0008f*t){hit=1;break;}t+=d;if(t>S->far)break;}
  if(!hit){T[i]=b.t;Sx[i]=b.s;Id[i]=-1;Dp[i]=99;Cc[i*3]=b.r;Cc[i*3+1]=b.g;Cc[i*3+2]=b.b;continue;}
  V p=add(ro,mul(rd,t));map(p);int m=M;float e=.0016f*t*.5f;V n;{V a=v(1,-1,-1),bb=v(-1,-1,1),c=v(-1,1,-1),d=v(1,1,1);n=add(add(mul(a,map(add(p,mul(a,e)))),mul(bb,map(add(p,mul(bb,e))))),add(mul(c,map(add(p,mul(c,e)))),mul(d,map(add(p,mul(d,e))))));n=nrm(n);}
  float sh=1;{float tt=.03f;V o=add(p,mul(n,.012f));for(int s=0;s<34&&tt<5;s++){float d=map(add(o,mul(L,tt)));sh=mn(sh,9*d/tt);if(sh<.02f)break;tt+=cl(d,.02f,.35f);}sh=cl(sh,0,1);}
  float ao=0;{float w=1;for(int s=1;s<=4;s++){float h=.05f*s*s*.6f;ao+=w*(h-map(add(p,mul(n,h))));w*=.6f;}ao=cl(1-2.2f*ao,0,1);}
  float df=mx(dot(n,L),0),rim=powf(1-mx(-dot(n,rd),0),2.6f)*mx(dot(n,L2)+.25f,0);V hf=nrm(sub(L,rd));float sp=powf(mx(dot(n,hf),0),26);float amb=.5f+.5f*n.y;V rf=sub(rd,mul(n,2*dot(rd,n)));float env=ss(-.1f,.8f,rf.y)*.35f+ss(.55f,.95f,rf.x*L.x+rf.y*.5f+.2f)*.3f;
  float tn=ALB[m]*(.03f+.78f*df*sh+.15f*amb*ao)+SPC[m]*(sp*sh*.9f+env*.75f*ao)+.55f*rim*ao;if(m==FIRE)tn=1.25f;
  float fg=1-expf(-S->fog*mx(t-4.5f,0));tn=mix(tn,b.t,fg);
  T[i]=tn;Dp[i]=t;Id[i]=m;Sx[i]=dot(p,hd)+(m==WATER?0:.0f);for(int c=0;c<3;c++){float bc=c==0?b.r:c==1?b.g:b.b;Cc[i*3+c]=mix(COL[m][c],bc,fg*.7f);}
 }return 0;}
int main(int c,char**a){ // name out w h pitch thumb
 for(unsigned i=0;i<sizeof SC/sizeof*SC;i++)if(!strcmp(SC[i].name,a[1]))S=&SC[i];if(!S)return 1;W=atoi(a[3]);HH=atoi(a[4]);float pit=atof(a[5]);TH=atoi(a[6]);int N=W*HH;T=calloc(N,4);Sx=calloc(N,4);Dp=calloc(N,4);Cc=calloc(N,3);Id=calloc(N,2);
 pthread_t th;pthread_create(&th,0,work,(void*)1L);work((void*)0L);pthread_join(th,0);
 unsigned char*o=malloc(N*3);const float P[3]={15,16,18};
 for(int y=0;y<HH;y++)for(int x=0;x<W;x++){int i=y*W+x;
  float gx=0,gy=0;int st=2;{int l=x>=st&&Id[i-st]==Id[i]?i-st:i,rr=x<W-st&&Id[i+st]==Id[i]?i+st:i;if(rr!=l)gx=(Sx[rr]-Sx[l])/(rr-l);int up=y>=st&&Id[i-st*W]==Id[i]?-st:0,dn=y<HH-st&&Id[i+st*W]==Id[i]?st:0;if(dn!=up)gy=(Sx[i+dn*W]-Sx[i+up*W])/(dn-up);}
  float g=sqrtf(gx*gx+gy*gy);g=cl(g,2e-5f,.06f);float want=log2f(g*pit*1.45f);float fl=floorf(want),fr=want-fl;float s0=exp2f(fl);
  float q=Sx[i]/s0;float n=roundf(q);float dist=fabsf(q-n)*s0/g; // px to line centre
  float tn=T[i];tn=tn/(1+.28f*tn);tn=cl(tn*1.12f,0,1);float gap=s0/g; // px between lines
  float odd=((long)n)&1?1-ss(.35f,1,fr):1;float w=powf(tn,.85f)*.5f*gap*1.04f;w=w*odd+(odd>.99f?ss(.35f,1,fr)*.35f*gap*tn*.5f:0);
  float ink=cl(w-dist+.6f,0,1)*ss(.0f,.09f,tn);
  // cross-hatch in deep shade kept out; bright edge at silhouettes
  float ed=0;if(x>1&&y>1&&x<W-2&&y<HH-2){float dz=mx(mx(Dp[i-2],Dp[i+2]),mx(Dp[i-2*W],Dp[i+2*W]))-Dp[i];if(Id[i]>=0&&dz>.09f*(1+Dp[i]*.08f))ed=.35f+.5f*tn;}
  ink=mx(ink,cl(ed,0,1)*.8f);float under=.26f*tn;float k=cl(under+ink*(1-under)*(.62f+.38f*tn),0,1);
  for(int j=0;j<3;j++)o[i*3+j]=cl(P[j]+(Cc[i*3+j]-P[j])*k,0,255);}
 FILE*fp=fopen(a[2],"wb");fprintf(fp,"P6\n%d %d\n255\n",W,HH);fwrite(o,3,N,fp);fclose(fp);return 0;}
