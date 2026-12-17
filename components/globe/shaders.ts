/** The globe fades into the page towards its foot. */
const FADE = `float fade(vec2 c,vec2 s){
  float x=(c.x-.5*s.x)/s.y;
  return smoothstep(.025,.36,1.-c.y/s.y-.075*x*x);
}`;

export const SPHERE_VERTEX = `#version 300 es
in vec2 q;void main(){gl_Position=vec4(q,0,1);}`;

export const SPHERE_FRAGMENT = `#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 S,C;uniform float R,DP,G;uniform vec4 V;uniform sampler2D land,glow;out vec4 o;
${FADE}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y)/DP;
  vec2 u=vec2(p.x-C.x,C.y-p.y)/R;float r=length(u);
  vec3 col=vec3(0);
  if(r<1.002){
    float z=sqrt(max(0.,1.-r*r));
    float y1=V.y*u.y+V.x*z,z1=-V.x*u.y+V.y*z;
    float lat=asin(clamp(y1,-1.,1.)),lon=atan(u.x,z1)+V.z;
    vec2 t=vec2(fract(lon/6.2831853+.5),.5-lat/3.1415927);
    vec2 m=texture(land,t).rg;
    float w=clamp(.5*4096./6.2831853/(R*DP)/max(z,.12),.06,.5);
    float isLand=smoothstep(.5-w,.5+w,m.r);
    float seen=smoothstep(.5-w,.5+w,m.g);
    // One soft, distant light from the upper left, as if the sky over the skyline spilled down here.
    float key=max(0.,dot(vec3(u,z),normalize(vec3(-.42,.8,.42))));
    vec3 sea=vec3(.011,.011,.015)+vec3(.02,.019,.023)*key*key;
    vec3 ear=sea+vec3(.044,.043,.046)*(.5+.8*key);
    col=mix(sea,ear,isLand);
    col+=vec3(.052,.033,.014)*seen*G;
    col+=vec3(.30,.165,.062)*texture(glow,t).r*(.35+.65*isLand)*G;
    float d=(1.-r)*R;
    float side=.35+.65*smoothstep(.75,-.2,abs(u.x+.12));
    col+=vec3(.085,.066,.052)*exp(-d/26.)*side*.55;
    col+=vec3(.26,.215,.175)*exp(-d/1.3)*side*.62;
    col*=smoothstep(0.,1./DP,d);
  }
  col*=fade(p,S/DP);
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  o=vec4(r<1.002?col+(n-.5)/255.:col,1);
}`;

const PROJECT = `uniform vec2 S,C;uniform float R,DP;uniform vec4 V;${FADE}
vec3 turn(vec3 p){float c=cos(V.z),s=sin(V.z);float x=p.x*c-p.z*s,z=p.x*s+p.z*c;return vec3(x,V.y*p.y-V.x*z,V.x*p.y+V.y*z);}
vec4 clip(vec3 v,out vec2 px){px=vec2(C.x+v.x*R,C.y-v.y*R);vec2 n=px/(S/DP)*2.-1.;return vec4(n.x,-n.y,0,1);}`;

/** a: size, brightness, seed, and the country's index, or -1 for home. */
export const lightsVertex = (countries: number) => `#version 300 es
precision highp float;
in vec3 p;in vec4 a;in float rank;uniform float T,Z,ON,K[${Math.max(1, countries)}];
${PROJECT}
out vec4 c;out float s;flat out float home;
void main(){
  vec3 v=turn(p);vec2 px;gl_Position=clip(v,px);
  home=step(a.w,-.5);
  float lv=home>.5?1.:K[int(max(a.w,0.))];
  // Higher ranks surface as the globe gets closer, so density on screen stays even.
  float near=smoothstep(rank-.12,rank+.04,Z);
  float tw=step(.955,a.z);
  float flick=1.-tw*.75*pow(.5+.5*sin(T*(.7+fract(a.z*91.)*1.5)+a.z*700.),3.);
  float on=smoothstep(0.,.12,ON-fract(a.z*37.31)*.75);
  float b=a.y*near*flick*on*smoothstep(0.,.09,v.z)*lv;
  vec3 warm=mix(vec3(1.,.66,.34),vec3(1.,.84,.60),fract(a.z*13.7));
  warm=mix(warm,vec3(1.,.95,.87),step(.9,fract(a.z*13.7)));
  if(home>.5){warm=vec3(1.,.8118,.2118);b=on;}
  b*=fade(px,S/DP);
  s=a.x*mix(.8,1.2,smoothstep(350.,1200.,R))*DP;c=vec4(warm,b);
  gl_PointSize=(home>.5?22.*DP:s+2.);
  if(b<.004||v.z<=0.)gl_Position=vec4(2,2,0,1);
}`;

export const LIGHTS_FRAGMENT = `#version 300 es
precision highp float;in vec4 c;in float s;flat in float home;uniform float DP;out vec4 o;
void main(){
  float r=length(gl_PointCoord-.5);
  if(home>.5){float d=r*22.;float k=1.-smoothstep(2.1-.5/DP,2.1+.5/DP,d);float gap=1.-smoothstep(2.5,7.,d);o=vec4(c.rgb*k+vec3(.10,.065,.02)*gap*(1.-k),gap)*c.a;return;}
  float a=(1.-smoothstep(s*.5-.6,s*.5+.6,r*(s+2.)))*min(1.,c.a);o=vec4(c.rgb*a,a*.72);
}`;

export const OUTLINE_VERTEX = `#version 300 es
precision highp float;in vec3 p;${PROJECT}
out float k;void main(){vec3 v=turn(p);vec2 px;gl_Position=clip(v,px);k=smoothstep(0.,.08,v.z)*fade(px,S/DP);}`;

export const OUTLINE_FRAGMENT = `#version 300 es
precision highp float;in float k;uniform float A;out vec4 o;void main(){o=vec4(vec3(1.,.74,.44)*k*A,0);}`;
