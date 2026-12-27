// The lit page: a small WebGL2 renderer that prints a real, lit scene in the game's own letters.
//
// Everything on it is geometry (a coat is a swept tube with folds, the street is a floor), and every surface is
// covered in small glyphs that belong to the surface: they follow a sleeve round the arm and the paving to the
// horizon. The page itself is near black. Light alone decides how strongly a letter is printed, so a lantern is a
// pool of readable ground, and what stands outside it is only its edge.

import { GLYPHS } from '../font';

export const VIEW_W = 960;
/** How much of the page the scene has: the top 38 rows in battle, 47 on a street. The camera's eye line moves with it. */
export const VIEW = { h: 342 };
export function setView(kind: 'battle' | 'walk' | 'title' | 'page', hz = 268, h = 2.3): void {
  VIEW.h = { battle: 342, walk: 423, title: 540, page: 540 }[kind];
  CAM.hz = { battle: 133, walk: 204, title: 268, page: hz }[kind];
  // The first page is seen from low over the water; a page's own picture or model, from wherever it says.
  CAM.h = kind === 'title' ? 0.9 : kind === 'page' ? h : 2.3;
}

/** The camera: a shifted lens, so uprights stay upright, and any spot on the page can be found on the ground. */
export const CAM = { f: 1160, d: 14, h: 2.3, hz: 133, x: 0 };

/** Which letters a surface is printed in, dark to bright. */
export const MAT = {
  cloth: 0,
  script: 1,
  skin: 2,
  metal: 3,
  wood: 4,
  stone: 5,
  wax: 6,
  hair: 7,
  glass: 8,
  paper: 9,
  matte: 10,
  leaf: 11,
  earth: 12,
  water: 13,
  relief: 14,
  coat: 15,
  /** A painted street, stood up behind the walk. */
  flat: 16,
} as const;

const V = (s: string): string => [...s].map((c) => String.fromCharCode(0xe000 + c.charCodeAt(0) - 97)).join('');
const RAMPS: string[] = [
  "'-=cscsu", // cloth: woven rows
  V('ilcvsoeh'), // script: Vellish, for whoever is made of names
  '.:-ocoa8', // skin
  '.-/=%#8@', // metal
  "'|!|l|IH", // wood: grain
  '.,-=rcs#', // stone
  '.~osoa88', // wax
  "`/)/(){}", // hair
  '.^/x*x%#', // glass
  '.-_=-=eg', // paper: lines of writing
  '.,:-=cso', // far things
  ",'/\\/|Yy", // leaf
  '.,:;~cs%', // earth
  '.-~=~=~s', // water
  '.:-csoa8', // relief
  '.-=+=cu#', // coat: heavier weave
];

const ATLAS_COLS = 16;
const GW = 24;
const GH = 36;

function buildAtlas(): { canvas: HTMLCanvasElement; index: Map<string, number>; rows: number } {
  const need = new Set<string>([' ']);
  for (const r of RAMPS) for (const c of r) need.add(c);
  for (const c of Object.keys(GLYPHS)) need.add(c);
  const list = [...need];
  const rows = Math.ceil(list.length / ATLAS_COLS);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * GW;
  canvas.height = rows * GH;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#fff';
  const index = new Map<string, number>();
  list.forEach((c, i) => {
    index.set(c, i);
    const bits = (GLYPHS[c] ?? GLYPHS['.']).trim().split(/\s+/);
    const ox = (i % ATLAS_COLS) * GW;
    const oy = Math.floor(i / ATLAS_COLS) * GH;
    for (let y = 0; y < 8; y++) {
      const m = parseInt(bits[y] ?? '0', 2);
      for (let x = 0; x < 5; x++) if (m & (16 >> x)) g.fillRect(ox + x * 4 + 2, oy + y * 4 + 2, 4.4, 4.4);
    }
  });
  return { canvas, index, rows };
}

// ---------------------------------------------------------------- shaders

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision mediump sampler2D; // (left to itself it is lowp, which need hold nothing brighter than 2)
`;

const PROJ = `
uniform vec4 uCam; // f, d, h, hz
uniform vec2 uView;
uniform float uFlip;
uniform vec2 uShake; uniform float uCamX;
vec4 project(vec3 p){
  if(uFlip>0.5) p.y = -p.y;
  float w = uCam.y - p.z;
  float x = uCam.x*(p.x-uCamX)/(uView.x*.5) + uShake.x*w;
  float y = ((uView.y*.5 - uCam.w)*w - uCam.x*(uCam.z - p.y))/(uView.y*.5) + uShake.y*w;
  float n=1.5, fa=90.0;
  float z = (fa+n)/(fa-n)*w - 2.0*fa*n/(fa-n);
  return vec4(x,y,z,w);
}
`;

/** The clouds, the same everywhere they are seen. */
const SKY = `
// The sky. Two layers of cloud on the same wind, worked out from the way you are looking, so the far country, the
// moon, the water and a window all see the same cloud in the same place. uSky: cover, how far it has drifted, how
// quick it changes, how much of it falls as shadow.
uniform vec4 uSky; uniform vec3 uMoon;
// Soft noise from a sheet of random points: one look at it instead of four sums.
uniform sampler2D uNoise;
float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.).r; }
float cloudAt(vec2 p){
  float a=cn(p*.9+cn(p*.5+uSky.z)*1.1)*.52+cn(p*2.1+uSky.z*1.6)*.28+cn(p*4.7-uSky.z)*.14+cn(p*9.7)*.06;
  return smoothstep(.60-.24*uSky.x,.80-.14*uSky.x,a);
}
/** How much of the light a cloud lets down on a spot on the ground: soft-edged, so two looks at the sheet are enough. */
float cloudShade(vec2 q){ if(uSky.w<=0.) return 1.; vec2 p=q*.16+vec2(uSky.y*1.4,3.);
  float a=cn(p*.9+cn(p*.5+uSky.z)*1.1)*.7+cn(p*2.1+uSky.z*1.6)*.3; return 1.-uSky.w*smoothstep(.58-.24*uSky.x,.80-.14*uSky.x,a); }
/** Where a look upward meets the clouds. */
vec2 skyPt(vec3 d){ return d.xz/max(d.y,.03)*vec2(.62,.42)*.95+vec2(uSky.y,0.); }
`;

/** Scenery on a hook, or with some give in it: body.ts says how far each corner is from where it is held. */
const SWAY = `
uniform vec4 uGust; // the wind now, how much it swings, the time
vec3 swayed(vec3 p, float held){
  if(held<2.) return p; float d=held-2.;
  float a=uGust.x*.30+uGust.y*(sin(uGust.z*2.1+p.x*.55)+.45*sin(uGust.z*3.7+p.x*1.15+1.));
  p.x+=d*a; p.y+=d*a*a*.45; p.z+=d*uGust.y*.5*sin(uGust.z*1.6+p.x*.8); return p;
}
`;
/** The same, for the light a swinging lamp gives. */
export function swayAt(x: number, d: number, gust: [number, number, number]): [number, number] {
  const a = gust[0] * 0.3 + gust[1] * (Math.sin(gust[2] * 2.1 + x * 0.55) + 0.45 * Math.sin(gust[2] * 3.7 + x * 1.15 + 1));
  return [d * a, d * a * a * 0.45];
}

const VS = COMMON + `
${SKY}
out float vCl;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aCol;  // rgb, emissive
layout(location=4) in vec4 aMat;  // material, glyph size (m), presence 0..1, rim
uniform mat4 uSun;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vCol; flat out vec4 vMat; out vec4 vS;
${PROJ}
${SWAY}
void main(){ vec3 p=swayed(aPos,aMat.z); vP=p; vN=aNor; vUv=aUv; vCol=aCol; vMat=aMat; vS=uSun*vec4(p,1.); vCl=cloudShade(p.xz); gl_Position=project(p); }
`;

const LIGHTING = `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uFog; uniform float uFogK;
uniform vec4 uL[10]; uniform vec4 uLC[10]; uniform int uLN;
uniform sampler2DShadow uShadow;
float shade(vec4 s, float nl){
  vec3 q = s.xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  float b = .0016+.003*(1.-nl); float r=0.;
  for(int i=0;i<4;i++){ vec2 o = vec2(float(i&1)-.5, float(i>>1)-.5)*1.4/1536.; r += texture(uShadow, vec3(q.xy+o, q.z-b)); }
  return r*.25;
}
vec3 lightAt(vec3 P, vec3 N, float wrap, vec4 s){
  float nl = dot(N,uSunDir);
  float d = clamp((nl+wrap)/(1.+wrap),0.,1.);
  // A cloud crossing the moon crosses the ground too.
  float cl = CLOUDED(P.xz);
  vec3 L = uAmb*(.55+.45*N.y) + uSunCol*d*cl*shade(s,max(nl,0.));
  for(int i=0;i<uLN;i++){
    vec3 v = uL[i].xyz-P; float r=length(v); v/=max(r,.001);
    float a = 1./(1.+ r*r/(uL[i].w*uL[i].w)); a *= a;
    L += uLC[i].rgb*a*clamp((dot(N,v)+.35)/1.35,0.,1.);
  }
  return L;
}
`;

const GLYPH = `
uniform sampler2D uAtlas; uniform vec2 uAtl; uniform sampler2D uRamp;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float glyphAt(vec2 cell, vec2 gx, vec2 gy, float mat, float k){
  vec2 id=floor(cell), f=fract(cell);
  float lv = clamp(floor(k*8. + (hash(id)-.5)*1.1),0.,7.);
  float gi = floor(texelFetch(uRamp, ivec2(int(lv), int(mat)),0).r*255.+.5);
  vec2 o = vec2(mod(gi,uAtl.x), floor(gi/uAtl.x));
  vec2 sz = 1./uAtl;
  return textureGrad(uAtlas,(o+vec2(f.x,f.y))*sz, gx*sz, gy*sz).r;
}
`;

const FS = COMMON + `
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vMat; in vec4 vS;
layout(location=0) out vec4 o;
${SKY}
#define CLOUDED(q) vCl
in float vCl;
${LIGHTING}
${GLYPH}
uniform float uT; uniform sampler2D uMatte; uniform float uFlipF; uniform float uMatteK; uniform float uFlatK;
void main(){
  if(uFlipF>.5 && vP.y<0.01) discard;
  float mat=vMat.x;
  vec2 cell = vUv/vec2(vMat.y*.667, vMat.y);
  vec2 gx=dFdx(cell), gy=dFdy(cell);
  vec2 id=floor(cell);
  // Something fading out of the world loses its letters one at a time.
  if(vMat.z<1. && hash(id+7.)>vMat.z) discard;
  vec3 N=normalize(vN);
  vec3 E=normalize(vec3(uCamXF,uCamH,uCamD)-vP);
  vec3 alb=vCol.rgb;
  vec3 c;
  if(mat>9.5&&mat<10.5){
    // The far country: what the world map says stands behind this place, in haze.
    vec4 mt=texture(uMatte,vUv); vec3 m=mt.rgb;
    if(uSky.x>0.&&mt.a>.02){
      vec3 d=normalize(vP-vec3(uCamXF,uCamH,uCamD)); d.y=vUv.y<.999?(1.-vUv.y)*.30+.035:.035;
      vec2 sp=skyPt(d); float a=cloudAt(sp), b=cloudAt(sp+vec2(uSunDir.x*.10,-.07));
      // Lit on the side the light comes from, thick and dark in the middle, silver at the rim.
      float edge=clamp((a-b)*1.8+.28,0.,1.); float thin=a*(1.-a)*4.;
      // Near the moon the thin places burn silver and there is a ring of light on the haze.
      float md=length((vP.xy-uMoon.xy)*vec2(.8,1.))/5.2; float halo=uMoon.z>0.?exp(-md*md*.55):.25;
      vec3 sc=min(uSunCol,vec3(1.8));
      vec3 cc2=uFog*(.75+.5*edge)+sc*(edge*.26+thin*.20+halo*(.25+thin*.9));
      m=mix(m+sc*halo*.05, cc2, a*mt.a*.92);
    }
    float l=dot(m,vec3(.3,.6,.1));
    vec2 cc=vUv*vec2(320.,76.); float g=glyphAt(cc,dFdx(cc),dFdy(cc),10.,sqrt(l));
    c = m*uMatteK*(g*1.5+.16);
    o=vec4(c,1.); return;
  }
  if(mat>15.5){
    // A painted street: its dots are its colour, the lantern and the lamps light it like any wall, and what was
    // painted as light (a window, a lamp) gives light.
    vec2 px=1./vec2(320.,188.); vec3 m=vec3(0.);
    for(int i=0;i<4;i++) m+=texture(uMatte,vUv+(vec2(float(i&1),float(i>>1))-.5)*px*1.3).rgb*.25;
    vec3 mx=texture(uMatte,vUv+vec2(px.x,0.)).rgb-texture(uMatte,vUv-vec2(px.x,0.)).rgb, my=texture(uMatte,vUv+vec2(0.,px.y)).rgb-texture(uMatte,vUv-vec2(0.,px.y)).rgb;
    vec3 n2=normalize(vec3(-dot(mx,vec3(.6)),dot(my,vec3(.6)),1.));
    vec3 L=lightAt(vP,n2,.5,vS);
    float l=max(m.r,max(m.g,m.b)); float warm=smoothstep(.22,.42,m.r-m.b)*smoothstep(.25,.55,l);
    float a0=texture(uMatte,vUv).a, ca=0.; vec3 cl=vec3(0.);
    if(uSky.x>0.&&a0>.02){
      // Clouds over the roofs, further off than the street, so they go by slower than it does. They take the colour of
      // the sky they are in: pale by day, lit from under at evening.
      vec3 d=normalize(vec3((vUv.x-.5)*.8+uCamXF*.012,(1.-vUv.y)*.40+.02,-1.));
      vec2 sp=skyPt(d)*1.6; float a=cloudAt(sp),b=cloudAt(sp+vec2(uSunDir.x*.10,-.07)); float e=clamp((a-b)*1.7+.42,0.,1.);
      vec3 sk=m/(1.+.5*l); cl=(sk*1.15+uFog*.30)*(.50+.75*e)+min(uSunCol,vec3(1.7))*e*.10; ca=a*a0*.82; warm*=1.-a0;
    }
    vec2 cc=vUv*vec2(240.,70.5); float g=glyphAt(cc,dFdx(cc),dFdy(cc),5.,clamp(sqrt(l)*1.05*sqrt(dot(L,vec3(.35))),0.,.999));
    // Pale skies and white walls stay under the lamps: they are paper, not light.
    vec3 mm=m/(1.+.9*l*l);
    c=mm*(L*uFlatK*(g*1.5+.22)+uMatteK*(g*.45+.16)) + m*warm*(g*1.0+.6);
    c=mix(c,cl*(g*.8+.55),ca);
    o=vec4(c,1.); return;
  }
  if(vCol.a>1.2&&mat>13.5&&mat<14.5&&vP.z<-30.){
    // The moon, with whatever is crossing it.
    vec3 d=normalize(vP-vec3(uCamXF,uCamH,uCamD)); float up=clamp((vP.y)/12.,0.,1.); d.y=up*.30+.035;
    alb*=1.-.80*cloudAt(skyPt(d));
  }
  float wrap = (mat==6.||mat==2.)?.45:.12;
  vec3 L=lightAt(vP,N,wrap,vS);
  float rim=pow(1.-clamp(dot(N,E),0.,1.),2.6)*vMat.w;
  L += (uSunCol*.55+uAmb*.8)*rim*(.35+.65*clamp(N.y*.6+.6+N.x*uSunDir.x,0.,1.));
  vec3 lit=alb*L;
  float k=clamp(sqrt(dot(L,vec3(.3,.55,.15)))*.78*(.55+.45*sqrt(dot(alb,vec3(.33)))),0.,.999);
  float g=glyphAt(cell,gx,gy,mat,max(k,vCol.a>0.?.75:0.));
  c = lit*(g*1.8+.15) + alb*vCol.a*(g*1.3+.35);
  if((mat>7.5&&mat<8.5)||(mat>2.5&&mat<3.5)){
    // Glass and bright metal hold the sky: the moon's side of it, and the clouds going over.
    vec3 R=reflect(-E,N); float up=clamp(R.y*.5+.5,0.,1.); float fr=pow(1.-clamp(dot(N,E),0.,1.),3.);
    vec2 sp=R.xz*1.5+vec2(uSky.y,0.); float cv=uSky.x>0.?cloudAt(sp):0.;
    float sd=pow(clamp(dot(R,uSunDir),0.,1.),24.);
    vec3 sk=mix(uFog*.35,uFog*.9+uSunCol*.10,up)+uSunCol*cv*.16; float am=(mat>7.?.62:.26)*(.35+.65*fr);
    c+=(sk*am+uSunCol*sd*(1.-cv*.7)*(mat>7.?1.4:.7))*(g*1.2+.25);
  }
  float fg=1.-exp(-max(0.,uCamD-vP.z-12.)*uFogK); if(vCol.a>1.) fg=0.;
  c=mix(c,uFog*(g*.8+.25),fg);
  o=vec4(c,1.);
}
`.replace('uniform float uT;', 'uniform float uT; uniform float uCamH; uniform float uCamD; uniform float uCamXF;');

/** The ground: one plane, and what it is made of is worked out here, stone by stone. */
const FS_GROUND = COMMON + `
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vMat; in vec4 vS;
layout(location=0) out vec4 o;
${SKY}
#define CLOUDED(q) cloudShade(q)
${LIGHTING}
${GLYPH}
uniform float uT; uniform float uCamD; uniform float uKind; uniform float uWet; uniform vec3 uGA; uniform vec3 uGB;
uniform sampler2D uRefl; uniform float uCamXG; uniform float uCamHG; uniform vec2 uRes; uniform float uRain; uniform vec4 uRip[8];
#define vn cn
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.1+3.)*.3+vn(p*4.3+9.)*.15; }
void main(){
  vec2 q=vP.xz; vec3 N=vec3(0,1,0); vec3 alb=uGA; float mat=12.; vec2 guv=q; float gap=1.;
  float gs=.062; float rough=fbm(q*.7);
  if(uKind<.5){ // paving: long worn setts, each with its own lean and its own letters
    float row=floor(q.y/.62); float off=hash(vec2(row,3.))*1.3; float w=.95+.5*hash(vec2(row,9.));
    vec2 b=vec2((q.x+off)/w, q.y/.62); vec2 bi=floor(b), bf=fract(b);
    float e=min(min(bf.x,1.-bf.x)*w, min(bf.y,1.-bf.y)*.62);
    gap=smoothstep(.012,.05,e);
    float h=hash(bi+.5); vec2 tl=vec2(hash(bi+2.)-.5,hash(bi+5.)-.5);
    N=normalize(vec3(tl.x*.42 + (bf.x-.5)*.10,1.,tl.y*.42+(bf.y-.5)*.10));
    float a=(hash(bi+8.)-.5)*.34; guv=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    alb=mix(uGA,uGB,h)*(.65+.6*h); mat=5.;
  } else if(uKind<1.5){ // open earth
    N=normalize(vec3(vn(q*2.3)-.5,1.6,vn(q*2.3+40.)-.5)); alb=mix(uGA,uGB,rough); mat=12.;
  } else if(uKind<2.5){ // boards
    float b=floor(q.y/.34); float bf=fract(q.y/.34); gap=smoothstep(.0,.06,bf)*(1.-smoothstep(.94,1.,bf));
    float jx=fract((q.x+hash(vec2(b,1.))*3.)/3.1); gap*=smoothstep(.0,.006,jx);
    N=normalize(vec3((hash(vec2(b,4.))-.5)*.1,1.,(bf-.5)*.25)); alb=mix(uGA,uGB,hash(vec2(b,7.))); mat=4.; guv=q.yx;
  } else if(uKind<3.5){ // open water
    // Long swells with a cross-chop on them, each a slope and not only a shade.
    float d1=q.x*1.7+uT*.8+sin(q.y*2.+uT*.5), d2=q.y*4.3-uT*1.1+q.x*.6, d3=q.x*5.1-q.y*3.2+uT*1.7;
    float far=clamp((uCamD-vP.z-10.)*.05,0.,1.); float ch2=1.-far*.6;
    N=normalize(vec3((cos(d1)*.085+cos(d2)*.022+cos(d3)*.05*ch2+(vn(q*3.1+uT*.4)-.5)*.10*ch2),1.,(cos(d2)*.13-cos(d3)*.045*ch2+(vn(q*3.1-uT*.35+7.)-.5)*.14*ch2))); alb=uGA; mat=13.; guv=q+vec2(sin(q.y*3.+uT*.7)*.06,uT*.05);
  } else if(uKind<4.5){ // drift: ash, salt, snow
    float h1=fbm(q*.9),hx=fbm(q*.9+vec2(.12,0.)),hz=fbm(q*.9+vec2(0.,.12));
    N=normalize(vec3((h1-hx)*5.,1.,(h1-hz)*5.)); alb=mix(uGA,uGB,h1); mat=12.;
  } else { // laid floor: square flags in a pattern
    vec2 b=q/.9; vec2 bi=floor(b),bf=fract(b); float e=min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y))*.9;
    gap=smoothstep(.01,.035,e); float ck=mod(bi.x+bi.y,2.);
    N=normalize(vec3((hash(bi)-.5)*.10,1.,(hash(bi+4.)-.5)*.10)); alb=mix(uGA,uGB,ck); mat=5.;
  }
  float dist=uCamD-vP.z;
  float lod=exp2(floor(max(0.,log2(dist/uCamD*1.02)+(hash(floor(guv/.25))-.5)*.25)));
  gs*=lod;
  vec2 cell=guv/vec2(gs*.667,gs*1.7); // set tall, so the slant of the view brings them back to size
  // Where the floor's kind steps sharply (one stone to the next) the derivatives would tear: take them from the plane.
  vec2 pc=q/vec2(gs*.667,gs*1.7); vec2 gx=dFdx(q)/vec2(gs*.667,gs*1.7), gy=dFdy(q)/vec2(gs*.667,gs*1.7);
  vec3 L=lightAt(vP,N,.05,vS);
  float wet=0.;
  if(uKind>2.5&&uKind<3.5) wet=.85; else if(uWet>0.){ float p=fbm(q*vec2(.55,.8)+11.); wet=smoothstep(.60-.24*uWet,.66-.16*uWet,p)*min(1.,.35+uWet); }
  // Rings: rain on standing water, and footfalls.
  float ring=0.; vec2 rn=vec2(0.);
  if(uRain>0.&&wet>.05){ vec2 rc=q*1.6; vec2 ri=floor(rc), rf=fract(rc)-.5; float ph=fract(uT*.9+hash(ri)); vec2 rr=rf-(vec2(hash(ri+3.+floor(uT*.9+hash(ri))),hash(ri+6.))-.5)*.5;
    float rd=length(rr); ring=(1.-smoothstep(.0,.05,abs(rd-ph*.42)))*(1.-ph)*uRain; rn=rr/max(rd,.01)*ring; }
  for(int i=0;i<8;i++){ if(uRip[i].w<=0.) continue; vec2 rr=(q-uRip[i].xy); rr.y*=1.; float rd=length(rr); float r=uRip[i].z; float s=(1.-smoothstep(.0,.10,abs(rd-r)))*uRip[i].w; ring+=s*wet; rn+=rr/max(rd,.01)*s; }
  vec3 lit=alb*L*gap*(1.-wet*.82);
  float k=clamp(sqrt(dot(L,vec3(.3,.55,.15)))*.8*(.5+.5*rough)*gap*(1.-wet*.5)+ring*.5,0.,.999);
  float g=glyphAt(cell,gx,gy,wet>.5?13.:mat,k);
  vec3 c=lit*(g*1.9+.07);
  if(wet>0.){
    vec2 suv=gl_FragCoord.xy/uRes; bool open=uKind>2.5&&uKind<3.5;
    // Even a puddle isn't glass: the wind keeps the smallest shiver on it.
    if(!open){ N.x+=(vn(q*4.5+vec2(uT*.5,0.))-.5)*.09; N.z+=(vn(q*4.5+vec2(9.,uT*.45))-.5)*.12; }
    vec2 d=vec2(N.x*.075+rn.x*.02,(N.z*.085+rn.y*.03)); d.x+=(hash(floor(cell))-.5)*.004;
    // Standing water draws a light out into a long broken streak, longer the further off it is.
    float len=(open?.030:.014); vec4 r4=vec4(0.);
    for(int i=0;i<5;i++){ float s=float(i)-1.5; vec2 o2=suv+d+vec2(d.x*.35*s,len*s); r4+=texture(uRefl,vec2(o2.x,min(o2.y,.995)))*(i==1||i==2?.27:.153); }
    vec3 V=normalize(vec3(uCamXG,uCamHG,uCamD)-vP); float fr=.42+.58*pow(1.-clamp(dot(N,V),0.,1.),4.);
    // Where nothing stands over it the water holds the open sky, and the clouds go by underfoot.
    vec3 Rd=reflect(-V,normalize(vec3(N.x*.6,1.,N.z*.6))); float cv=uSky.x>0.&&r4.a<.98?cloudAt(skyPt(vec3(Rd.x,max(Rd.y,.05),Rd.z))):0.;
    vec3 sk=uSky.x>0.?uFog*mix(.42,1.25,cv)+min(uSunCol,vec3(1.8))*cv*.13:uFog*.4;
    vec3 r=r4.rgb*1.35+sk*(1.-clamp(r4.a,0.,1.));
    c+=r*wet*mix(.70,1.25,fr)*(.60+.65*g)*(open?1.65:1.15);
    // The light's own road across the water: every wavelet that happens to face it.
    vec3 Hh=normalize(V+uSunDir*vec3(1.,1.,-1.)); float gl2=pow(clamp(dot(N,Hh),0.,1.),open?90.:160.);
    c+=uSunCol*gl2*wet*(open?.85:.35)*(.25+g*1.5)*(1.-uSky.x*.55);
    c+=ring*(uSunCol*.10+uAmb*.35)*(.3+g);
  }
  float fg=1.-exp(-max(0.,dist-12.)*uFogK);
  c=mix(c,uFog*(g*.8+.25),fg);
  o=vec4(c,1.);
}
`;

const VS_GRASS = COMMON + `
${SKY}
out float vCl;
layout(location=0) in vec2 aV;          // across -1..1, up 0..1
layout(location=1) in vec4 aI;          // x, z, height, seed
layout(location=2) in vec4 aC;          // rgb, kind (0 blade, 1 reed with a head)
uniform mat4 uSun; uniform float uT; uniform float uWind; uniform vec4 uPush[8]; uniform int uPushN; uniform float uWrap;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vCol; flat out vec4 vMat; out vec4 vS;
${PROJ}
void main(){
  float s=aI.w; float h=aI.z; float u=aV.y;
  float lean=(fract(s*7.13)-.5)*.9; float leanz=(fract(s*3.77)-.5)*.5;
  float w=sin(uT*(1.3+uWind*1.6)+aI.x*.9+aI.y*.55+s*2.)*(.10+.16*uWind)+uWind*.38*sin(uT*.7+aI.x*.3);
  float wx=lean+w;
  float bx=aI.x; if(uWrap>0.) bx=mod(aI.x-uCamX+uWrap*.5,uWrap)-uWrap*.5+uCamX;
  vec3 b=vec3(bx,0.,aI.y);
  for(int i=0;i<uPushN;i++){ vec2 d=b.xz-uPush[i].xy; d.y*=1.4; float r=length(d); float p=max(0.,1.-r/uPush[i].z); wx+=sign(d.x+.001)*p*1.3*uPush[i].w; h*=1.-.45*p*uPush[i].w; }
  float thick=(aC.a>.5? (u>.82? .030 : .010):.017*(1.-u*.75))*(1.+max(0.,-b.z)*.03);
  vec3 p=b+vec3(wx*u*u*h + aV.x*thick, u*h*(1.-.18*wx*wx*u), leanz*u*u*h);
  vP=p; vN=normalize(vec3(aV.x*.6+wx*.2,.55,.8)); vUv=vec2(aV.x*.02+s*9.,u*h); vCol=vec4(aC.rgb*(.25+.95*u),0.);
  vMat=vec4(11.,.07,1.,0.); vS=uSun*vec4(p,1.); vCl=cloudShade(b.xz); gl_Position=project(p);
}
`;
const FS_GRASS = COMMON + `
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vMat; in vec4 vS;
layout(location=0) out vec4 o;
${SKY}
#define CLOUDED(q) vCl
in float vCl;
${LIGHTING}
uniform float uCamD; uniform float uFlipF;
void main(){
  if(uFlipF>.5 && vP.y<0.01) discard;
  vec3 L=lightAt(vP,normalize(vN),.6,vS);
  vec3 c=vCol.rgb*L*1.25; float fg=1.-exp(-max(0.,uCamD-vP.z-12.)*uFogK);
  o=vec4(mix(c,uFog*.55,fg),1.);
}
`;

const VS_SHADOW = COMMON + `
layout(location=0) in vec3 aPos; layout(location=4) in vec4 aMat; uniform mat4 uSun;
${SWAY}
void main(){ gl_Position=uSun*vec4(swayed(aPos,aMat.z),1.); }
`;
const FS_SHADOW = COMMON + `void main(){}`;

/** Loose letters: sparks, rain, spells. Drawn as light, on top of the scene, before the glow. */
const VS_CELL = COMMON + `
layout(location=0) in vec4 aQ;    // x, y (page px), width, height
layout(location=1) in vec4 aC;    // rgb, how solid
layout(location=2) in vec4 aG;    // turn, kind (0 letter, 1 stroke, 2 disc, 3 ring), letter
uniform vec2 uView; out vec2 vF; flat out vec4 vC; flat out vec2 vG;
void main(){
  vec2 k=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1)); vF=k; vC=aC; vG=aG.yz;
  vec2 d=(k-.5)*aQ.zw; float s=sin(aG.x),c=cos(aG.x); d=mat2(c,s,-s,c)*d;
  vec2 p=aQ.xy+d; gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);
}
`;
const FS_CELL = COMMON + `
in vec2 vF; flat in vec4 vC; flat in vec2 vG; layout(location=0) out vec4 o; uniform sampler2D uAtlas; uniform vec2 uAtl;
void main(){
  if(vG.x>.5){
    // Light with no letter in it: a stroke, a disc, a ring, all soft at the edge.
    vec2 q=vF*2.-1.; float i;
    if(vG.x<1.5) i=exp(-q.y*q.y*4.5)*(1.-smoothstep(.62,1.,abs(q.x)))*(1.-smoothstep(.8,1.,abs(q.y)));
    else if(vG.x<2.5){ float r=length(q); i=exp(-r*r*4.2)*(1.-smoothstep(.75,1.,r)); }
    else { float r=length(q); float e=(r-.86)*vC.a; i=exp(-e*e); }
    o=vec4(vC.rgb*i,0.); return;
  }
  float gi=vG.y; vec2 q=vec2(mod(gi,uAtl.x),floor(gi/uAtl.x)); float g=texture(uAtlas,(q+vF)/uAtl).r; o=vec4(vC.rgb*g,g*vC.a); }
`;

const VS_FULL = COMMON + `out vec2 vF; void main(){ vF=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1)); gl_Position=vec4(vF*2.-1.,0.,1.); }`;
const FS_DOWN = COMMON + `
in vec2 vF; layout(location=0) out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uThr;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=texture(uS,vF+d*uPx).rgb; } c*=.25;
  if(uThr>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uThr,uThr*2.4,l); } o=vec4(min(c,vec3(6.)),1.); }
`;
const FS_UP = COMMON + `
in vec2 vF; layout(location=0) out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=texture(uS,vF).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=texture(uS,vF+d*uPx).rgb*2.; c+=texture(uS,vF+vec2(d.x*float(i<2),d.y*float(i>1))*uPx*2.).rgb; } o=vec4(c/16.*uK,1.); }
`;
const FS_FINAL = COMMON + `
in vec2 vF; layout(location=0) out vec4 o; uniform sampler2D uS; uniform sampler2D uB; uniform vec3 uTint; uniform float uFlash; uniform vec3 uFlashC;
void main(){
  vec3 c=texture(uS,vF).rgb+texture(uB,vF).rgb*.85;
  vec2 v=(vF-.5)*vec2(1.05,1.); float vg=1.-smoothstep(.36,.80,length(v))*.72; c*=vg;
  c+=uFlashC*uFlash*.35;
  c=c*(1.+c*.06)/(1.+c*.86);            // roll the highlights over
  c=pow(max(c,0.),vec3(.80));
  c+=vec3(.0085,.0125,.026);            // the page under the ink
  o=vec4(c*uTint,1.);
}
`;

// ---------------------------------------------------------------- the mesh being built this frame

/** Position 3, normal 3, uv 2, colour+glow 4, material 4: sixteen floats a corner. */
export const STRIDE = 16;
export type RGB = [number, number, number];
export type P3 = [number, number, number];

export class Mesh {
  v = new Float32Array(STRIDE * 40000);
  i = new Uint32Array(180000);
  nv = 0;
  ni = 0;
  reset(): void {
    this.nv = 0;
    this.ni = 0;
  }
  vert(p: P3, n: P3, u: number, w: number, c: RGB, glow: number, mat: number, gs: number, here: number, rim: number): number {
    return this.put(p[0], p[1], p[2], n[0], n[1], n[2], u, w, c[0], c[1], c[2], glow, mat, gs, here, rim);
  }
  put(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, r: number, g: number, b: number, glow: number, mat: number, gs: number, here: number, rim: number): number {
    const o = this.room();
    const v = this.v;
    v[o] = x; v[o + 1] = y; v[o + 2] = z;
    v[o + 3] = nx; v[o + 4] = ny; v[o + 5] = nz;
    v[o + 6] = u; v[o + 7] = w;
    v[o + 8] = r; v[o + 9] = g; v[o + 10] = b; v[o + 11] = glow;
    v[o + 12] = mat; v[o + 13] = gs; v[o + 14] = here; v[o + 15] = rim;
    return this.nv++;
  }
  /** Where the next corner goes in `v`, with room made for `n` of them. Whoever writes them there counts them in `nv`. */
  room(n = 1): number {
    const o = this.nv * STRIDE;
    while (o + n * STRIDE > this.v.length) {
      const more = new Float32Array(this.v.length * 2);
      more.set(this.v);
      this.v = more;
    }
    return o;
  }
  tri(a: number, b: number, c: number): void {
    if (this.ni + 3 > this.i.length) {
      const b2 = new Uint32Array(this.i.length * 2);
      b2.set(this.i);
      this.i = b2;
    }
    this.i[this.ni++] = a;
    this.i[this.ni++] = b;
    this.i[this.ni++] = c;
  }
}

export interface PointLight {
  p: P3;
  r: number;
  c: RGB;
}

export interface Air {
  sunDir: P3;
  sun: RGB;
  amb: RGB;
  fog: RGB;
  fogK: number;
  matteK: number;
  tint: RGB;
}

export interface Ground {
  kind: number;
  a: RGB;
  b: RGB;
  wet: number;
}

export interface FrameIn {
  t: number;
  air: Air;
  ground: Ground;
  lights: PointLight[];
  wind: number;
  rain: number;
  /** Where people stand in the grass: x, z, radius, strength. */
  push: Array<[number, number, number, number]>;
  ripples: Array<[number, number, number, number]>;
  shake: [number, number];
  /** What hangs swings: the push of the wind, how wide it swings, and the time. */
  gust: [number, number, number];
  /** Cloud: how much of it, how far it has drifted, how it changes, how dark its shadow is. */
  sky: [number, number, number, number];
  moon?: P3;
  flash: number;
  flashC: RGB;
  /** Grass repeats every this many metres and follows the camera along a street. */
  wrap?: number;
  /** How far the sky's light falls on a painted street. */
  flatK?: number;
}

function m4mul(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
const norm = (v: P3): P3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

interface Target {
  t: WebGLTexture;
  f: WebGLFramebuffer;
  w: number;
  h: number;
  d: WebGLRenderbuffer | null;
}

export class LitGL {
  readonly canvas: HTMLCanvasElement;
  readonly ok: boolean;
  private gl!: WebGL2RenderingContext;
  private prog: Record<string, WebGLProgram> = {};
  private loc = new Map<string, Map<string, WebGLUniformLocation | null>>();
  private atlasTex!: WebGLTexture;
  private rampTex!: WebGLTexture;
  private noiseTex!: WebGLTexture;
  private matteTex!: WebGLTexture;
  private atl: [number, number] = [16, 8];
  private glyphIx!: Map<string, number>;
  private dynV!: WebGLBuffer;
  private dynI!: WebGLBuffer;
  private dynA!: WebGLVertexArrayObject;
  private setV!: WebGLBuffer;
  private setI!: WebGLBuffer;
  private setA!: WebGLVertexArrayObject;
  private setN = 0;
  private groundA!: WebGLVertexArrayObject;
  private grassA!: WebGLVertexArrayObject;
  private grassB!: WebGLBuffer;
  private cellA!: WebGLVertexArrayObject;
  private cellB!: WebGLBuffer;
  private emptyA!: WebGLVertexArrayObject;
  private shadowT!: WebGLTexture;
  private shadowF!: WebGLFramebuffer;
  private rt: Target[] = [];
  private refl!: Target;
  private w = 0;
  private h = 0;
  /** 0 everything, 1 a smaller page and thinner grass, 2 smaller again and no grass in the puddles. */
  tier = 0;
  private vh = 0;
  /** This frame's people and things. */
  readonly dyn = new Mesh();
  /** Loose letters this frame: x, y, size, turn, r, g, b, glyph. */
  private cells = new Float32Array(12 * 9000);
  private nc = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'lit';
    const gl = this.canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    // (Half floats are all the page is kept in, and some phones can draw to those and no more.)
    this.ok = !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!gl || !this.ok) return;
    gl.getExtension('OES_texture_float_linear');
    this.gl = gl;
    this.prog.main = this.make(VS, FS);
    this.prog.ground = this.make(VS, FS_GROUND);
    this.prog.grass = this.make(VS_GRASS, FS_GRASS);
    this.prog.shadow = this.make(VS_SHADOW, FS_SHADOW);
    this.prog.cell = this.make(VS_CELL, FS_CELL);
    this.prog.down = this.make(VS_FULL, FS_DOWN);
    this.prog.up = this.make(VS_FULL, FS_UP);
    this.prog.final = this.make(VS_FULL, FS_FINAL);
    for (const p of Object.values(this.prog)) this.made(p);
    // Letters.
    const at = buildAtlas();
    this.glyphIx = at.index;
    this.atl = [ATLAS_COLS, at.rows];
    this.atlasTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, at.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 4);
    const ramp = new Uint8Array(8 * 16);
    RAMPS.forEach((r, m) => [...r].forEach((c, k) => (ramp[m * 8 + k] = at.index.get(c) ?? 0)));
    this.rampTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.rampTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 8, 16, 0, gl.RED, gl.UNSIGNED_BYTE, ramp);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.matteTex = this.tex(320, 188, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(320 * 188 * 4));
    const grain = new Uint8Array(256 * 256);
    for (let i = 0, s = 88172645; i < grain.length; i++) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      grain[i] = s & 255;
    }
    this.noiseTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, grain);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Buffers.
    [this.dynA, this.dynV, this.dynI] = this.meshArray();
    [this.setA, this.setV, this.setI] = this.meshArray();
    const floor = new Mesh();
    const up: P3 = [0, 1, 0];
    const q = ([[-60, 0, 11.5], [60, 0, 11.5], [60, 0, -70], [-60, 0, -70]] as P3[]).map((p) => floor.vert(p, up, p[0], p[2], [1, 1, 1], 0, 5, 0.06, 1, 0));
    floor.tri(q[0], q[1], q[2]);
    floor.tri(q[0], q[2], q[3]);
    const [ga, gv, gi] = this.meshArray();
    this.groundA = ga;
    this.fill(gv, gi, floor, gl.STATIC_DRAW);
    this.grassA = gl.createVertexArray()!;
    gl.bindVertexArray(this.grassA);
    const blade = new Float32Array([-1, 0, 1, 0, -1, 0.35, 1, 0.35, -0.8, 0.68, 0.8, 0.68, -0.6, 0.86, 0.6, 0.86, -0.2, 1, 0.2, 1]);
    const bb = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, bb);
    gl.bufferData(gl.ARRAY_BUFFER, blade, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.grassB = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.grassB);
    for (const [l, off] of [[1, 0], [2, 16]]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, off);
      gl.vertexAttribDivisor(l, 1);
    }
    this.cellA = gl.createVertexArray()!;
    gl.bindVertexArray(this.cellA);
    this.cellB = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cellB);
    for (const [l, off] of [[0, 0], [1, 16], [2, 32]]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, off);
      gl.vertexAttribDivisor(l, 1);
    }
    this.emptyA = gl.createVertexArray()!;
    // The moon's own view.
    this.shadowT = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.shadowT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1536, 1536, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shadowF = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowF);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowT, 0);
    gl.drawBuffers([gl.NONE]);
    this.resize(1920);
  }

  private make(vs: string, fs: string): WebGLProgram {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as Array<[number, string]>) {
      const s = gl.createShader(k)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  }
  /** Asked only once they are all on their way: to ask is to wait, and a machine with the hands for it makes several at once. */
  private made(p: WebGLProgram): void {
    const gl = this.gl;
    const parts = gl.getAttachedShaders(p) ?? [];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('lit link: ' + gl.getProgramInfoLog(p) + parts.map((s) => gl.getShaderInfoLog(s)).join(' '));
    for (const s of parts) gl.deleteShader(s);
  }

  private tex(w: number, h: number, internal: number, fmt: number, type: number, data: ArrayBufferView | null): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  private target(w: number, h: number, depth: boolean): Target {
    const gl = this.gl;
    const t = this.tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let d: WebGLRenderbuffer | null = null;
    if (depth) {
      d = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    }
    return { t, f, w, h, d };
  }

  /** The page is drawn at the size it is shown, between a phone's 1280 and a desk's 1920 across. */
  resize(px: number): void {
    if (this.vh !== VIEW.h) {
      this.vh = VIEW.h;
      this.w = 0;
    }
    const w = Math.max(960, Math.min([1920, 1280, 960][this.tier], Math.round(px / 2) * 2));
    if (w === this.w || !this.gl) return;
    this.w = w;
    this.h = Math.round((w * VIEW.h) / VIEW_W);
    this.canvas.width = w;
    this.canvas.height = this.h;
    const gl = this.gl;
    for (const r of this.refl ? [...this.rt, this.refl] : this.rt) {
      gl.deleteTexture(r.t);
      gl.deleteFramebuffer(r.f);
      gl.deleteRenderbuffer(r.d);
    }
    this.rt = [this.target(w, this.h, true)];
    let bw = w;
    let bh = this.h;
    for (let i = 0; i < 5; i++) {
      bw = Math.max(4, bw >> 1);
      bh = Math.max(4, bh >> 1);
      this.rt.push(this.target(bw, bh, false));
    }
    this.refl = this.target(w >> 1, this.h >> 1, true);
  }

  private meshArray(): [WebGLVertexArrayObject, WebGLBuffer, WebGLBuffer] {
    const gl = this.gl;
    const a = gl.createVertexArray()!;
    gl.bindVertexArray(a);
    const v = gl.createBuffer()!;
    const i = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
    let off = 0;
    [3, 3, 2, 4, 4].forEach((n, l) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, off);
      off += n * 4;
    });
    gl.bindVertexArray(null);
    return [a, v, i];
  }

  private fill(v: WebGLBuffer, i: WebGLBuffer, m: Mesh, use: number): void {
    const gl = this.gl;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, v);
    gl.bufferData(gl.ARRAY_BUFFER, m.v.subarray(0, m.nv * STRIDE), use);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i.subarray(0, m.ni), use);
  }

  /** The place: built once when the fight (or the street) opens. */
  setPlace(m: Mesh, grass: Float32Array): void {
    this.fill(this.setV, this.setI, m, this.gl.STATIC_DRAW);
    this.setN = m.ni;
    const gl = this.gl;
    void gl;
    this.grass = grass;
    this.sow();
  }
  private grass: Float32Array = new Float32Array(0);
  private grassTier = -1;
  private sown = 0;
  /** As much of the grass as this machine can manage, the nearest first. */
  private sow(): void {
    const gl = this.gl;
    this.grassTier = this.tier;
    this.sown = Math.floor((this.grass.length / 8) * [1, 0.6, 0.35][this.tier]);
    const g = this.grass;
    const order = Array.from({ length: this.sown }, (_, i) => i).sort((a, b) => g[b * 8 + 1] - g[a * 8 + 1]);
    const out = new Float32Array(this.sown * 8);
    let o = 0;
    for (const k of order) for (let q = 0; q < 8; q++) out[o++] = g[k * 8 + q];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.grassB);
    gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
  }

  /** What stands far off, as the world map paints it: 320 dots across. */
  setMatte(rgba: Uint8Array): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.matteTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 320, rgba.length / 1280, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  }

  /** A loose letter, in page pixels. Bright ones glow. */
  letter(x: number, y: number, size: number, ch: string, c: RGB, turn = 0, solid = Math.min(1, Math.max(c[0], c[1], c[2]) * 0.9)): void {
    this.mark(x, y, size * 0.667, size, c, turn, 0, this.glyphIx.get(ch) ?? 0, solid);
  }
  /** A stroke of light `len` long and `wide` across, soft at its edges. */
  streak(x: number, y: number, len: number, wide: number, turn: number, c: RGB): void {
    this.mark(x, y, len, wide, c, turn, 1, 0, 0);
  }
  /** A soft round light. */
  disc(x: number, y: number, size: number, c: RGB): void {
    this.mark(x, y, size, size, c, 0, 2, 0, 0);
  }
  /** A ring of light, the same few pixels thick however wide it has gone. */
  ring(x: number, y: number, w: number, h: number, c: RGB, thick = 4): void {
    this.mark(x, y, w, h, c, 0, 3, 0, Math.max(5, (w * 0.5) / thick));
  }
  private mark(x: number, y: number, w: number, h: number, c: RGB, turn: number, kind: number, g: number, solid: number): void {
    if (this.nc >= 9000 || (c[0] + c[1] + c[2] < 0.012 && kind)) return;
    const o = this.nc * 12;
    const a = this.cells;
    a[o] = x; a[o + 1] = y; a[o + 2] = w; a[o + 3] = h;
    a[o + 4] = c[0]; a[o + 5] = c[1]; a[o + 6] = c[2]; a[o + 7] = solid;
    a[o + 8] = turn; a[o + 9] = kind; a[o + 10] = g;
    this.nc++;
  }

  begin(): void {
    this.dyn.reset();
    this.nc = 0;
  }

  private readonly lightAt = new Float32Array(40);
  private readonly lightC = new Float32Array(40);
  private u(p: WebGLProgram, key: string, n: string): WebGLUniformLocation | null {
    let m = this.loc.get(key);
    if (!m) this.loc.set(key, (m = new Map()));
    let l = m.get(n);
    if (l === undefined) m.set(n, (l = this.gl.getUniformLocation(p, n)));
    return l;
  }

  /** Which programs have been told about this frame: a program keeps what it is told, so once is enough. */
  private readonly told = new Set<string>();
  private use(key: string, f: FrameIn, sun: Float32Array, flip: number, w: number, h: number): void {
    const gl = this.gl;
    const p = this.prog[key];
    const U = (n: string): WebGLUniformLocation | null => this.u(p, key, n);
    gl.useProgram(p);
    // Upright or upside down is all that differs between one use and the next in a frame.
    gl.uniform1f(U('uFlip'), flip);
    gl.uniform1f(U('uFlipF'), flip);
    if (this.told.has(key)) return;
    this.told.add(key);
    gl.uniform4f(U('uCam'), CAM.f, CAM.d, CAM.h, CAM.hz);
    gl.uniform2f(U('uView'), VIEW_W, VIEW.h);
    gl.uniform2f(U('uShake'), f.shake[0], f.shake[1]);
    gl.uniformMatrix4fv(U('uSun'), false, sun);
    gl.uniform3fv(U('uSunDir'), f.air.sunDir);
    gl.uniform3fv(U('uSunCol'), f.air.sun);
    gl.uniform3fv(U('uAmb'), f.air.amb);
    gl.uniform3fv(U('uFog'), f.air.fog);
    gl.uniform1f(U('uFogK'), f.air.fogK);
    gl.uniform1f(U('uMatteK'), f.air.matteK);
    gl.uniform1f(U('uFlatK'), f.flatK ?? 1);
    gl.uniform1f(U('uT'), f.t);
    gl.uniform4f(U('uGust'), f.gust[0], f.gust[1], f.gust[2], 0);
    gl.uniform1f(U('uCamH'), CAM.h);
    gl.uniform1f(U('uCamX'), CAM.x);
    gl.uniform1f(U('uCamXF'), CAM.x);
    gl.uniform1f(U('uCamXG'), CAM.x);
    gl.uniform1f(U('uCamHG'), CAM.h);
    gl.uniform1f(U('uWrap'), f.wrap ?? 0);
    gl.uniform1f(U('uCamD'), CAM.d);
    gl.uniform2f(U('uRes'), w, h);
    gl.uniform4fv(U('uSky'), f.sky);
    gl.uniform3f(U('uMoon'), f.moon?.[0] ?? 0, f.moon?.[1] ?? 0, f.moon ? 1 : 0);
    const n = Math.min(10, f.lights.length);
    const L = this.lightAt.fill(0);
    const C = this.lightC.fill(0);
    for (let i = 0; i < n; i++) {
      const l = f.lights[i];
      for (let k = 0; k < 3; k++) {
        L[i * 4 + k] = l.p[k];
        C[i * 4 + k] = l.c[k];
      }
      L[i * 4 + 3] = l.r;
    }
    gl.uniform4fv(U('uL'), L);
    gl.uniform4fv(U('uLC'), C);
    gl.uniform1i(U('uLN'), n);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.uniform1i(U('uAtlas'), 0);
    gl.uniform2f(U('uAtl'), this.atl[0], this.atl[1]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.rampTex);
    gl.uniform1i(U('uRamp'), 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowT);
    gl.uniform1i(U('uShadow'), 2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.matteTex);
    gl.uniform1i(U('uMatte'), 3);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
    gl.uniform1i(U('uNoise'), 5);
    if (key === 'grass') {
      gl.uniform1f(U('uWind'), f.wind);
      gl.uniform4fv(U('uPush'), pad(f.push, 8));
      gl.uniform1i(U('uPushN'), Math.min(8, f.push.length));
    }
    if (key === 'ground') {
      gl.uniform1f(U('uKind'), f.ground.kind);
      gl.uniform1f(U('uWet'), f.ground.wet);
      gl.uniform3fv(U('uGA'), f.ground.a);
      gl.uniform3fv(U('uGB'), f.ground.b);
      gl.uniform1f(U('uRain'), f.rain);
      gl.uniform4fv(U('uRip'), pad(f.ripples, 8));
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.refl.t);
      gl.uniform1i(U('uRefl'), 4);
    }
  }

  private solids(f: FrameIn, sun: Float32Array, flip: number, w: number, h: number): void {
    const gl = this.gl;
    this.use('main', f, sun, flip, w, h);
    // Near things first: what they hide is then never worked out at all. People, the grass they stand in, and last
    // what is built behind them, with the sky.
    gl.bindVertexArray(this.dynA);
    gl.drawElements(gl.TRIANGLES, this.dyn.ni, gl.UNSIGNED_INT, 0);
    if (this.grassTier !== this.tier) this.sow();
    // (Reeds are seen again in the water they stand in. Under a meadow there is only the odd puddle: nobody could tell.)
    const blades = flip && (this.tier > 0 || f.ground.wet < 0.5) ? 0 : this.sown;
    if (blades) {
      this.use('grass', f, sun, flip, w, h);
      gl.bindVertexArray(this.grassA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, blades);
    }
    this.use('main', f, sun, flip, w, h);
    gl.bindVertexArray(this.setA);
    gl.drawElements(gl.TRIANGLES, this.setN, gl.UNSIGNED_INT, 0);
  }

  draw(f: FrameIn): void {
    const gl = this.gl;
    this.told.clear();
    this.fill(this.dynV, this.dynI, this.dyn, gl.DYNAMIC_DRAW);
    // The light's view: a box round the field.
    const z = norm(f.air.sunDir);
    const x = norm(cross([0, 1, 0], z));
    const y = cross(z, x);
    const c: P3 = [CAM.x, 1, -2];
    const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const view = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, c), -dot(y, c), -dot(z, c), 1]);
    const R = 8.5;
    const Z = 22;
    const orth = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / Z, 0, 0, 0, 0, 1]);
    const sun = m4mul(orth, view);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowF);
    gl.viewport(0, 0, 1536, 1536);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog.shadow);
    gl.uniformMatrix4fv(this.u(this.prog.shadow, 'shadow', 'uSun'), false, sun);
    gl.uniform4f(this.u(this.prog.shadow, 'shadow', 'uGust'), f.gust[0], f.gust[1], f.gust[2], 0);
    gl.bindVertexArray(this.setA);
    gl.drawElements(gl.TRIANGLES, this.setN, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(this.dynA);
    gl.drawElements(gl.TRIANGLES, this.dyn.ni, gl.UNSIGNED_INT, 0);
    // What the wet ground sees.
    const bg = f.air.fog;
    const wet = f.ground.wet > 0 || f.ground.kind === 3;
    if (wet) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.refl.f);
      gl.viewport(0, 0, this.refl.w, this.refl.h);
      gl.clearColor(bg[0] * 0.07, bg[1] * 0.07, bg[2] * 0.07, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.solids(f, sun, 1, this.refl.w, this.refl.h);
    }
    const main = this.rt[0];
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.f);
    gl.viewport(0, 0, main.w, main.h);
    gl.clearColor(bg[0] * 0.07, bg[1] * 0.07, bg[2] * 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.solids(f, sun, 0, main.w, main.h);
    this.use('ground', f, sun, 0, main.w, main.h);
    gl.bindVertexArray(this.groundA);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0);
    // Loose letters, as light.
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    if (this.nc) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const p = this.prog.cell;
      gl.useProgram(p);
      gl.uniform2f(this.u(p, 'cell', 'uView'), VIEW_W, VIEW.h);
      gl.uniform2f(this.u(p, 'cell', 'uAtl'), this.atl[0], this.atl[1]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.uniform1i(this.u(p, 'cell', 'uAtlas'), 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.cellB);
      gl.bufferData(gl.ARRAY_BUFFER, this.cells.subarray(0, this.nc * 12), gl.DYNAMIC_DRAW);
      gl.bindVertexArray(this.cellA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nc);
    }
    gl.disable(gl.BLEND);
    // The glow: down five times, and back up.
    gl.bindVertexArray(this.emptyA);
    const pass = (key: string, src: WebGLTexture, sw: number, sh: number, dst: { f: WebGLFramebuffer; w: number; h: number }, name: string, v: number): void => {
      const p = this.prog[key];
      gl.useProgram(p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform1i(this.u(p, key, 'uS'), 0);
      gl.uniform2f(this.u(p, key, 'uPx'), 1 / sw, 1 / sh);
      gl.uniform1f(this.u(p, key, name), v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (let i = 1; i < this.rt.length; i++) pass('down', this.rt[i - 1].t, this.rt[i - 1].w, this.rt[i - 1].h, this.rt[i], 'uThr', i === 1 ? 0.85 : 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.rt.length - 1; i > 1; i--) pass('up', this.rt[i].t, this.rt[i].w, this.rt[i].h, this.rt[i - 1], 'uK', 0.8);
    gl.disable(gl.BLEND);
    const p = this.prog.final;
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, main.t);
    gl.uniform1i(this.u(p, 'final', 'uS'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.rt[1].t);
    gl.uniform1i(this.u(p, 'final', 'uB'), 1);
    gl.uniform3fv(this.u(p, 'final', 'uTint'), f.air.tint);
    gl.uniform1f(this.u(p, 'final', 'uFlash'), f.flash);
    gl.uniform3fv(this.u(p, 'final', 'uFlashC'), f.flashC);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}

function pad(a: Array<[number, number, number, number]>, n: number): Float32Array {
  const o = new Float32Array(n * 4);
  a.slice(0, n).forEach((v, i) => o.set(v, i * 4));
  return o;
}

// ---------------------------------------------------------------- finding places on the page

/** The spot on the ground that prints at this pixel of the page. */
export function groundAt(px: number, py: number): P3 {
  const w = (CAM.f * CAM.h) / Math.max(6, py - CAM.hz);
  return [CAM.x + ((px - VIEW_W / 2) * w) / CAM.f, 0, CAM.d - w];
}
/** How many metres a page pixel is, at that depth. */
export const metre = (z: number): number => (CAM.d - z) / CAM.f;
/** Where a point in the scene prints on the page. */
export function toPage(p: P3): [number, number] {
  const w = CAM.d - p[2];
  return [VIEW_W / 2 + (CAM.f * (p[0] - CAM.x)) / w, CAM.hz + (CAM.f * (CAM.h - p[1])) / w];
}
