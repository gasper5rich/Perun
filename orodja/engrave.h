// Raymarched forms -> banknote-style line engraving
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
#define PI 3.14159265f
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V nrm(V a){return mul(a,1.f/(len(a)+1e-9f));}
static inline V crs(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mx(float a,float b){return a>b?a:b;}
static inline float mn(float a,float b){return a<b?a:b;}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static inline V ry(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
static inline V rz(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static inline V rx(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
static inline float sph(V p,V c,float r){return len(sub(p,c))-r;}
static inline float ell(V p,V c,V r){p=sub(p,c);V a=v(p.x/r.x,p.y/r.y,p.z/r.z),b=v(a.x/r.x,a.y/r.y,a.z/r.z);float k0=len(a),k1=len(b);return k0*(k0-1)/(k1+1e-6f);}
static inline float box(V p,V c,V b,float r){p=sub(p,c);V q=v(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);V m=v(mx(q.x,0),mx(q.y,0),mx(q.z,0));return len(m)+mn(mx(q.x,mx(q.y,q.z)),0)-r;}
static inline float cap(V p,V a,V b,float r1,float r2){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-mix(r1,r2,h);}
static inline float cyl(V p,V c,float r,float h,float k){p=sub(p,c);float d=sqrtf(p.x*p.x+p.z*p.z)-r+k,e=fabsf(p.y)-h+k;return mn(mx(d,e),0)+sqrtf(mx(d,0)*mx(d,0)+mx(e,0)*mx(e,0))-k;}
static inline float tor(V p,V c,float R,float r){p=sub(p,c);float q=sqrtf(p.x*p.x+p.z*p.z)-R;return sqrtf(q*q+p.y*p.y)-r;}
// tapered quadratic curve
static float bez(V p,V a,V b,V c,float r0,float r1,float r2){float d=1e9;V q=a;float rq=r0;for(int i=1;i<=7;i++){float t=i/7.f,u=1-t;V n=add(add(mul(a,u*u),mul(b,2*u*t)),mul(c,t*t));float r=u*u*r0+2*u*t*r1+t*t*r2;d=smin(d,cap(p,q,n,rq,r),.02f);q=n;rq=r;}return d;}
static inline float hsh(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static float noi(V p){int x=(int)floorf(p.x),y=(int)floorf(p.y),z=(int)floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
#define H(i,j,k) hsh(x+i,y+j,z+k)
return mix(mix(mix(H(0,0,0),H(1,0,0),a),mix(H(0,1,0),H(1,1,0),a),b),mix(mix(H(0,0,1),H(1,0,1),a),mix(H(0,1,1),H(1,1,1),a),b),c);}
static float fbm(V p){float s=0,a=.5f;for(int i=0;i<4;i++){s+=a*noi(p);p=v(p.x*2.03f+7,p.y*2.03f+3,p.z*2.03f+1);a*=.5f;}return s;}
enum{WOOD,SILVER,GOLD,BRONZE,STONE,EARTH,WATER,FIRE,DARK,THREAD,SNOW,NM};
static const float COL[NM][3]={{196,158,118},{222,226,230},{238,190,88},{202,136,82},{176,180,184},{150,142,126},{140,166,180},{246,138,56},{112,116,122},{232,214,178},{206,212,218}};
static const float ALB[NM]={.72,1.0,1.0,.8,.62,.42,.5,1.0,.34,.95,.75};
static const float SPC[NM]={.05,.75,.7,.45,.08,0,.5,.2,.55,.05,.05};
static __thread float R;static __thread int M;
#define U(d,m) do{float _d=(d);if(_d<R){R=_d;M=m;}}while(0)
typedef struct{float t,r,g,b,s;}Bg;
typedef struct{const char*name;void(*map)(V);Bg(*bg)(float,float);V ro,ta;float fov;V tro,tta;float tfov;V l;float fog;float far;}Scene;
