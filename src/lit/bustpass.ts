// The two heads beside a conversation, lit and drawn over the scene in the letters everything else is printed in. They
// have a lens and a light of their own: the light is the scene's (warm by lamps, cold at night and under water), brought
// round to the middle of the page, between the two of them. Behind each the scene only goes darker; it doesn't stop.

import { STRIDE, VIEW, VIEW_W, CAM, type Air, type PointLight, type RGB } from './gl';
import { Bust, BustKey, EYE, LOOK, MOVES, Move, TEAR, buildBust, bustSteps } from './bust';
import type { Steps } from './shelf';
import { FOLK_BUSTS } from './bustfolk';
import { busts, type Expr, type PortraitKey } from './cue';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision mediump sampler2D;
`;
/** How a corner stands: its share of the head's turn, the breath in the shoulders, and the lean of the whole of them. */
const POSED = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=4) in vec4 aMat;
uniform mat3 uHead; uniform mat3 uBody; uniform vec3 uNod; uniform float uBreath; uniform mat4 uSun;
const vec3 PIV = vec3(0.,-1.08,-.22);
vec3 posed(out vec3 n){
  float w=aMat.z; vec3 p=aPos;
  vec3 h=uHead*(p-PIV)+PIV+uNod;
  p=mix(p,h,w); n=normalize(mix(aNor,uHead*aNor,w));
  float b=uBreath*smoothstep(-3.6,-1.5,p.y); p.y+=b; p.z+=b*1.3*(1.-w)*smoothstep(0.,.6,p.z);
  p=uBody*(p-vec3(0.,-3.,0.))+vec3(0.,-3.,0.); n=uBody*n; return p;
}
`;
const VS = HEAD + POSED + `
layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol;
uniform vec3 uPage; uniform vec2 uView;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vCol; flat out vec4 vMat; out vec3 vS; out vec2 vPg;
void main(){
  vec3 n; vec3 p=posed(n); vP=p; vN=n; vUv=aUv; vCol=aCol; vMat=aMat;
  vec4 s=uSun*vec4(p,1.); vS=s.xyz;
  float k=9./(9.-p.z); vec2 q=uPage.xy+vec2(p.x,-p.y)*uPage.z*k; vPg=vec2((q.x-uPage.x)/uPage.z,(q.y-uPage.y)/uPage.z);
  gl_Position=vec4(q.x/uView.x*2.-1., 1.-q.y/uView.y*2., -p.z/5., 1.);
}
`;
const VS_SHADE = HEAD + POSED + `void main(){ vec3 n; vec3 p=posed(n); gl_Position=uSun*vec4(p,1.); }`;
const FS_NONE = HEAD + `void main(){}`;
const FS = HEAD + `
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vMat; in vec3 vS; in vec2 vPg;
layout(location=0) out vec4 o;
uniform sampler2D uAtlas; uniform vec2 uAtl; uniform sampler2D uRamp; uniform sampler2DShadow uShade; uniform vec4 uTile; uniform float uLooks;
uniform vec3 uKeyD; uniform vec3 uKey; uniform vec3 uFill; uniform vec3 uRim; uniform float uGlow; uniform float uDim; uniform float uSide; uniform float uHere; uniform vec3 uTear;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float glyphAt(vec2 cell, vec2 gx, vec2 gy, float mat, float k){
  vec2 id=floor(cell), f=fract(cell);
  float lv = clamp(floor(k*8. + (hash(id)-.5)*1.1),0.,7.);
  float gi = floor(texelFetch(uRamp, ivec2(int(lv), int(mat)),0).r*255.+.5);
  vec2 sz = 1./uAtl;
  return textureGrad(uAtlas,(vec2(mod(gi,uAtl.x), floor(gi/uAtl.x))+f)*sz, gx*sz, gy*sz).r;
}
float shade(float nl){
  if(uLooks<.5) return 1.;
  vec3 q=vS*.5+.5; if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.) return 1.;
  float b=(.006+.012*(1.-nl))*(uLooks<2.?2.2:1.); float r=0.; vec2 a=uTile.xy+q.xy*uTile.zw;
  if(uLooks<2.) return texture(uShade, vec3(a,q.z-b));
  for(int i=0;i<4;i++){ vec2 e=(vec2(float(i&1),float(i>>1))-.5)*.011*uTile.zw; r+=texture(uShade, vec3(a+e,q.z-b)); }
  return r*.25;
}
void main(){
  float mat=vMat.x; vec3 N=normalize(vN); vec3 E=normalize(vec3(0.,0.,9.)-vP);
  if(dot(N,E)<0.) N=-N;
  vec3 alb=vCol.rgb; float foot=1.-smoothstep(3.05,3.65,vPg.y);
  // The shoulders go off into the scene: no edge to them, only less and less.
  float here=uHere*(1.-smoothstep(.60,.98,length(vec2(vPg.x/2.2,(vPg.y-.25)/3.35))));
  float nl=dot(N,uKeyD); vec3 H=normalize(uKeyD+E);
  if(mat>${TEAR}.-.5){
    // A tear: a wet line, and the drop that is making it.
    if(uTear.x<.01||vMat.w*uTear.z<0.) discard;
    float at=uTear.y, x=vUv.x, y=vUv.y;
    float d=length(vec2(x*.9,(y-at)*(y<at?8.5:17.))); float drop=1.-smoothstep(.55,1.,d);
    float trail=step(y,at)*(1.-smoothstep(.18,.42,abs(x)))*(1.-smoothstep(0.,1.4,at-y))*(1.-smoothstep(.86,1.,at)*.4);
    float hi=1.-smoothstep(.1,.42,length(vec2((x-uSide*-.25)*1.,(y-at+.012)*24.)));
    float a=max(drop*.85,trail*.75)*uTear.x*uHere*step(at,1.02);
    vec3 c=alb*(uKey*.62*(drop*.8+trail*.8)+uRim*.4)+vec3(2.4)*hi*drop*(uKey*.6+.4);
    o=vec4(c*uDim*a,a*.6); return;
  }
  float key=clamp((nl+(mat==2.||mat==6.?.32:.1))/(mat==2.||mat==6.?1.32:1.1),0.,1.);
  float sh=mat>${EYE}.-.5&&mat<${EYE}.5?mix(1.,shade(1.),.75):shade(max(nl,0.));
  float up=N.y*.5+.5;
  float fr=1.-clamp(dot(N,E),0.,1.);
  vec3 L=uKey*key*mix(.16,1.,sh)+uFill*(.45+.55*up)*(.72+.28*clamp(N.x*-uSide+.5,0.,1.));
  // The light behind them, thin along the far edge.
  float rim=pow(fr,2.4)*clamp(.25+N.y*.5+N.x*uSide*.9,0.,1.); L+=uRim*rim*vMat.w;
  // A lantern held low.
  vec3 gv=vec3(uSide*-.35,-2.0,1.7)-vP; float gr=length(gv); L+=vec3(1.,.55,.2)*uGlow*clamp(dot(N,gv/gr)*.8+.2,0.,1.)/(1.+gr*gr*.35);
  if(mat>${EYE}.-.5){
    // Wet, and printed in no letters: too small for any.
    float sp=smoothstep(.9945,.9985,dot(N,normalize(H+E*.45)))*2.2+pow(clamp(dot(N,H),0.,1.),40.)*.10;
    vec3 c=alb*(L*1.15+vCol.a*1.5/max(uDim*uDim,.4))+(vMat.y>.075?0.:1.)*sp*(uKey*.7+.25);
    o=vec4(c*uDim*foot,1.)*here; return;
  }
  vec3 lit=alb*L;
  if(mat==2.) {
    // Skin lets a little light through: the edge of a shadow on it is warm.
    float e=smoothstep(-.35,.05,nl)*(1.-smoothstep(.05,.5,nl)); lit+=alb*vec3(.34,.06,.03)*uKey*e*.55*mix(.4,1.,sh);
    lit+=pow(clamp(dot(N,H),0.,1.),22.)*.11*uKey*sh;
  } else if(mat==3.||mat==8.) lit+=pow(clamp(dot(N,H),0.,1.),mat==8.?70.:26.)*(mat==8.?1.6:.9)*uKey*sh*(mat==8.?vec3(1.):alb*1.6+.12)+uRim*pow(fr,2.)*(mat==8.?.9:.35);
  else if(mat==7.) lit+=alb*pow(clamp(1.-abs(dot(normalize(vec3(0.,1.,.25)),H)-.1),0.,1.),9.)*uKey*.8*sh;
  vec2 cell=vUv/vec2(vMat.y*.667,vMat.y); vec2 gx=dFdx(cell), gy=dFdy(cell);
  float k=clamp(sqrt(dot(L,vec3(.3,.55,.15)))*.86*(.5+.5*sqrt(dot(alb,vec3(.33)))),0.,.999);
  float g=glyphAt(cell,gx,gy,mat,max(k,vCol.a>0.?.7:0.));
  float soft=mat==2.||mat==6.?1.:0.;
  vec3 em=alb*vCol.a/max(uDim*uDim,.4);
  vec3 c=lit*(mat==7.?g*1.45+.46:mix(g*1.75+.22,g*.95+.56,soft))+em*(g*1.2+.4);
  c*=uDim*foot*(1.-.74*smoothstep(1.75,2.5,vPg.y));
  o=vec4(c,1.)*here;
}
`;
const VS_DARK = HEAD + `uniform vec4 uBox; uniform vec2 uView; out vec2 v;
void main(){ v=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.; vec2 q=uBox.xy+v*uBox.zw; gl_Position=vec4(q.x/uView.x*2.-1.,1.-q.y/uView.y*2.,0.,1.); }`;
const FS_DARK = HEAD + `in vec2 v; uniform float uHere; layout(location=0) out vec4 o;
void main(){ float r=length(v); float a=1.-smoothstep(.10,1.,r); o=vec4(vec3(.0012,.0016,.004)*a*uHere,a*a*(3.-2.*a)*.86*uHere); }`;

interface Kept { b: Bust; a: WebGLVertexArrayObject; v: WebGLBuffer; i: WebGLBuffer; cur: Float32Array; at: Float32Array; seen: number }
interface Live {
  key: PortraitKey; expr: Expr; side: number; here: number; going: boolean; lit: number; w: Float32Array; k: Float32Array;
  bow: number; roll: number; yaw: number; tear: number; tearAt: number; tears: number; glow: number;
  blinkAt: number; look: [number, number]; lookAt: number; seed: number; talk: number;
  x: number; y: number; size: number; fixed: boolean; wait?: boolean;
}
const J = Object.fromEntries(MOVES.map((m, i) => [m, i])) as Record<Move, number>;
const V3 = (a: number, b: number, c: number): [number, number, number] => { const l = Math.hypot(a, b, c); return [a / l, b / l, c / l]; };

/** Turned by yaw, then bowed, then tipped: columns of a 3x3. */
function turned(yaw: number, bow: number, roll: number, out: Float32Array): Float32Array {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(bow), sx = Math.sin(bow), cz = Math.cos(roll), sz = Math.sin(roll);
  // R = Ry * Rx * Rz
  out[0] = cy * cz + sy * sx * sz; out[1] = cx * sz; out[2] = -sy * cz + cy * sx * sz;
  out[3] = -cy * sz + sy * sx * cz; out[4] = cx * cz; out[5] = sy * sz + cy * sx * cz;
  out[6] = sy * cx; out[7] = -sx; out[8] = cy * cx;
  return out;
}

export interface Lamps { air: Air; lights: PointLight[]; t: number }

export class BustPass {
  private readonly prog: Record<'main' | 'deep' | 'shade' | 'dark', WebGLProgram>;
  private readonly loc = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private readonly kept = new Map<string, Kept>();
  private readonly live: Live[] = [];
  private last = -1;
  private sheetT: WebGLTexture | null = null;
  private sheetF: WebGLFramebuffer | null = null;
  private sheetW = 0;
  private asked = false;
  private readonly key: RGB = [1, 0.8, 0.6];
  private readonly fill: RGB = [0.1, 0.12, 0.2];
  private readonly rim: RGB = [0.3, 0.4, 0.8];
  private warm = false;

  constructor(private readonly gl: WebGL2RenderingContext, make: (vs: string, fs: string) => WebGLProgram, private readonly atlas: WebGLTexture, private readonly ramp: WebGLTexture, private readonly atl: [number, number]) {
    this.prog = { main: make(VS, FS), deep: make(VS, FS_NONE), shade: make(VS_SHADE, FS_NONE), dark: make(VS_DARK, FS_DARK) };
  }

  /**
   * One head, drawn where nobody can see it, before anybody has spoken. Many machines finish building a program only when
   * it is first drawn with, and stop everything while they do it: that was the first word of the first conversation,
   * and it could be seconds. It is done over the title instead, or in the first quiet moment there is.
   */
  primed = false;
  prime(f: Lamps, target: { f: WebGLFramebuffer; w: number; h: number }, shade: number, looks: number): void {
    if (this.primed || this.live.length || busts.sheet) return;
    // (Where the machine can say whether they are finished without being made to wait, it is asked first.)
    const soonDone = (this.gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null)?.COMPLETION_STATUS_KHR;
    if (soonDone && Object.values(this.prog).some((p) => !this.gl.getProgramParameter(p, soonDone))) return;
    if (!this.ready('sera', 'calm')) return;
    this.primed = true;
    const l = this.come('sera', -1);
    l.here = 0.5;
    l.x = -4000;
    this.live.push(l);
    this.asked = true;
    this.lamps(f, 0.016);
    this.warm = false;
    this.before(shade, looks, f.t);
    this.draw(target, f.t);
    this.live.length = 0;
    this.asked = false;
  }

  /** Anyone there at all? */
  get any(): boolean {
    return this.live.length > 0;
  }

  private u(p: WebGLProgram, n: string): WebGLUniformLocation | null {
    let m = this.loc.get(p);
    if (!m) this.loc.set(p, (m = new Map()));
    let l = m.get(n);
    if (l === undefined) m.set(n, (l = this.gl.getUniformLocation(p, n)));
    return l;
  }

  /** A head being made, a few milliseconds a frame: whoever it is waits in the dark until it is done. */
  private making: { id: string; steps: Steps<Bust> } | null = null;
  private ready(key: PortraitKey, expr: Expr): boolean {
    const name: BustKey = key === 'dace' && expr === 'blank' ? 'dace:gone' : key;
    const id = name === 'ashgrey' ? 'hesk' : name;
    if (this.kept.has(id)) return true;
    this.making ??= { id, steps: bustSteps(FOLK_BUSTS[name]) };
    const until = performance.now() + 7;
    const q = this.making;
    while (performance.now() < until) {
      const r = q.steps.next();
      if (!r.done) continue;
      this.making = null;
      this.had(q.id as PortraitKey, 'calm', q.id, r.value);
      return q.id === id;
    }
    return false;
  }

  private had(key: PortraitKey, expr: Expr, id = key === 'dace' && expr === 'blank' ? 'dace:gone' : key === 'ashgrey' ? 'hesk' : key, made?: Bust): Kept {
    let k = this.kept.get(id);
    if (!k) {
      const gl = this.gl;
      const b = made ?? buildBust(FOLK_BUSTS[id as BustKey]);
      const a = gl.createVertexArray()!;
      const v = gl.createBuffer()!;
      const i = gl.createBuffer()!;
      gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, v);
      gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b.i), gl.STATIC_DRAW);
      let off = 0;
      [3, 3, 2, 4, 4].forEach((n, l) => {
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, off);
        off += n * 4;
      });
      gl.bindVertexArray(null);
      k = { b, a, v, i, cur: b.rest.slice(), at: new Float32Array(MOVES.length).fill(-1), seen: 0 };
      // (The chip has it now; only what moves is wanted here.)
      b.v = new Float32Array(0);
      b.i = new Uint32Array(0);
      this.kept.set(id, k);
      if (this.kept.size > 9) {
        const old = [...this.kept.entries()].sort((p, q) => p[1].seen - q[1].seen).find(([n]) => n !== id && !this.live.some((l) => (l.key === 'ashgrey' ? 'hesk' : l.key) === n.split(':')[0]));
        if (old) {
          gl.deleteVertexArray(old[1].a);
          gl.deleteBuffer(old[1].v);
          gl.deleteBuffer(old[1].i);
          this.kept.delete(old[0]);
        }
      }
    }
    k.seen = this.last;
    return k;
  }

  /** The face as it is now, handed to the chip if it has changed. */
  private feel(k: Kept, w: Float32Array): void {
    let same = true;
    for (let i = 0; i < w.length; i++) if (Math.abs(w[i] - k.at[i]) > 0.004) same = false;
    if (same || k.b.to === k.b.from) return;
    k.at.set(w);
    k.cur.set(k.b.rest);
    for (let i = 0; i < w.length; i++) {
      const m = k.b.moves[MOVES[i]];
      const s = w[i];
      if (!m || Math.abs(s) < 0.004) continue;
      const { at, d } = m;
      const c = k.cur;
      for (let j = 0, q = 0; j < at.length; j++, q += 6) {
        const o = at[j];
        c[o] += d[q] * s; c[o + 1] += d[q + 1] * s; c[o + 2] += d[q + 2] * s;
        c[o + 3] += d[q + 3] * s; c[o + 4] += d[q + 4] * s; c[o + 5] += d[q + 5] * s;
      }
    }
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, k.v);
    gl.bufferSubData(gl.ARRAY_BUFFER, k.b.from * STRIDE * 4, k.cur);
  }

  private come(key: PortraitKey, side: number): Live {
    const k = FOLK_BUSTS[key].small ?? 1;
    const seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
    return {
      key, expr: 'calm', side, here: 0, going: false, lit: 0.3, w: new Float32Array(MOVES.length), k: new Float32Array(MOVES.length), bow: 0, roll: 0, yaw: side < 0 ? 0.5 : -0.5,
      tear: 0, tearAt: 0, tears: 0, glow: 0, blinkAt: 1 + (seed % 7) * 0.4, look: [0, 0], lookAt: 0, seed, talk: 0, x: side < 0 ? 122 : VIEW_W - 122, y: 212 + (1 - k) * 96, size: 62 * k, fixed: false,
    };
  }

  /** Where everyone has got to since the last picture: who comes, who goes, and what they feel. */
  step(f: Lamps): void {
    // (Somewhere else for a while: whoever was here has gone.)
    if (f.t > this.last + 3 || f.t < this.last) this.live.length = 0;
    const dt = this.last < 0 || f.t < this.last ? 0.016 : Math.min(0.25, f.t - this.last);
    this.last = f.t;
    const t = f.t;
    if (busts.sheet) {
      this.live.length = 0;
      for (const s of busts.sheet) {
        const l = this.come(s.key, s.side);
        Object.assign(l, { x: s.x, y: s.y + (l.y - 212) * s.k, size: l.size * s.k, here: 1, fixed: true, expr: s.expr, lit: s.speaking ? 1 : 0, glow: s.glow ? 1 : 0, tear: s.tear ? 1 : 0, tearAt: 0.45, talk: s.talking ? 1 : 0, blinkAt: 9 });
        for (let i = 0; i < 40; i++) this.act(l, s, 0.1, t);
        this.live.push(l);
      }
    } else for (const i of [0, 1] as const) {
      const s = busts.seat[i];
      let now = this.live.find((l) => l.side === (i ? 1 : -1) && !l.going) ?? null;
      if (now && (!s || s.key !== now.key || (s.expr === 'blank') !== (now.expr === 'blank'))) {
        now.going = true;
        now = null;
      }
      if (s && !now) {
        // Back before they had quite gone: the same one, coming on again.
        now = this.live.find((l) => l.side === (i ? 1 : -1) && l.key === s.key && (l.expr === 'blank') === (s.expr === 'blank')) ?? null;
        if (now) now.going = false;
        else this.live.push((now = this.come(s.key, i ? 1 : -1)));
        now.expr = s.expr;
      }
      const made = !!now && !!s && this.ready(now.key, s.expr);
      if (now && s && made) this.act(now, s, dt, t);
      if (now) now.wait = !!s && !made;
      busts.shown[i] = now ? now.here : 0;
      busts.who[i] = now?.key ?? null;
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const l = this.live[i];
      if (l.fixed) continue;
      // Whoever comes to a seat waits till the last one has mostly left it.
      const busy = !l.going && this.live.some((o) => o !== l && o.side === l.side && o.going && o.here > 0.45);
      l.here = Math.max(0, Math.min(1, l.here + (l.going ? -dt / 0.32 : busy || l.wait ? 0 : dt / 0.42)));
      if (l.going && l.here <= 0) this.live.splice(i, 1);
    }
    // Nobody waiting to be made: then whoever will be wanted next.
    if (!busts.sheet && !this.live.some((l) => l.wait)) for (const s of busts.soon) if (!this.ready(s.key, s.expr)) break;
    this.asked = this.live.length > 0;
    if (this.asked) this.lamps(f, dt);
    else this.warm = false;
  }

  private act(l: Live, s: { expr: Expr; talking: boolean; speaking: boolean; tear: boolean; glow: boolean }, dt: number, t: number): void {
    const who = this.had(l.key, s.expr);
    const ease = (r: number): number => 1 - Math.exp(-dt * r);
    l.expr = s.expr;
    const look = LOOK[s.expr];
    const to = l.k.fill(0);
    for (const m of MOVES) to[J[m]] = (look[m] ?? 0) + (who.b.mood[m] ?? 0) * (s.expr === 'calm' ? 1 : 0.45);
    // Talking: the jaw keeps the time of syllables, never twice the same, and the lips go in and out with it.
    l.talk += ((s.talking ? 1 : 0) - l.talk) * ease(12);
    if (l.talk > 0.01) {
      const q = t * 10.5 + l.seed;
      const beat = Math.max(0, Math.sin(q)) ** 0.8 * (0.45 + 0.55 * Math.abs(Math.sin(q * 0.37 + 1.3)));
      const singing = s.expr === 'sing';
      to[J.jaw] = to[J.jaw] * (1 - l.talk * (singing ? 0.45 : 0.6)) + l.talk * (singing ? 0.35 * (0.6 + 0.4 * Math.sin(t * 2.7)) : 0.08 + 0.52 * beat);
      to[J.round] += l.talk * (singing ? 0.1 * Math.sin(t * 1.9) : 0.42 * Math.max(0, Math.sin(q * 0.53 + 2)) * beat);
      to[J.smile] = Math.max(0, to[J.smile] - 0.12 * l.talk * beat);
      to[J.up] += 0.16 * l.talk * Math.max(0, Math.sin(t * 1.7 + l.seed));
    }
    // A glance away now and then, and back.
    if (t > l.lookAt) {
      const r = Math.sin(t * 127.1 + l.seed) * 43758.5453;
      const a = r - Math.floor(r);
      l.look = a > 0.72 && s.expr !== 'shock' ? [(a - 0.86) * 5, -0.3] : [(a - 0.36) * 0.35, (a - 0.36) * 0.2];
      l.lookAt = t + (a > 0.72 ? 0.5 + a * 0.5 : 1.3 + 2.6 * a);
    }
    if (!l.fixed) {
      to[J.lookx] += l.look[0] + (s.speaking ? -l.side * 0.1 : -l.side * 0.28);
      to[J.looky] += l.look[1];
    }
    for (let i = 0; i < to.length; i++) if (i !== J.blink) l.w[i] += (to[i] - l.w[i]) * ease(i === J.jaw ? 26 : i === J.round ? 18 : i === J.lookx || i === J.looky ? 24 : 6.5);
    // Lids come down quicker than they go up.
    if (t > l.blinkAt + 0.22) {
      const r = Math.sin(t * 311.7 + l.seed * 3) * 9631.71;
      l.blinkAt = t + 1.6 + (r - Math.floor(r)) * 3.8;
    }
    const b = t - l.blinkAt;
    const shut = l.fixed || b < 0 || b > 0.22 ? 0 : b < 0.07 ? b / 0.07 : 1 - (b - 0.07) / 0.15;
    l.w[J.blink] = Math.max(to[J.blink], shut);
    const lead = s.speaking ? 1 : 0;
    l.lit += (lead - l.lit) * (l.fixed ? 1 : ease(5));
    l.bow += ((look.bow ?? 0) + 0.012 * Math.sin(t * 1.1 + l.seed) + l.talk * 0.022 * Math.sin(t * 3.3) - l.bow) * ease(4);
    l.roll += (((look.roll ?? 0) * -l.side + 0.014 * Math.sin(t * 0.7 + l.seed)) - l.roll) * ease(3.5);
    l.yaw += (-l.side * (lead ? 0.34 : 0.56) + 0.018 * Math.sin(t * 0.6 + l.seed * 2) - l.yaw) * ease(3.5);
    l.glow += ((s.glow ? 1 : 0) - l.glow) * ease(3);
    // One runs, and when it has gone, after a while, another.
    l.tear += ((s.tear ? 1 : 0) - l.tear) * ease(3);
    if (s.tear && !l.fixed) {
      l.tearAt += dt * (l.tearAt < 0.12 ? 0.10 : 0.16 + 0.34 * l.tearAt) * (1 + 0.5 * Math.sin(t * 2.1));
      if (l.tearAt > 1.75) { l.tearAt = 0; l.tears++; }
    } else if (l.tear < 0.02) l.tearAt = 0;
  }

  /** The scene's own light, brought to where they are: its colour kept, its strength made fit to see a face by. */
  private lamps(f: Lamps, dt: number): void {
    const { air } = f;
    const w: RGB = [0, 0, 0];
    for (const l of f.lights) {
      const near = Math.min(1.5, l.r / 2.5) / (1 + ((l.p[0] - CAM.x) / 4.5) ** 2) / (1 + Math.max(0, -l.p[2] - 1) * 0.25);
      for (let i = 0; i < 3; i++) w[i] += Math.min(3, l.c[i]) * near;
    }
    const lum = (c: RGB): number => c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15 + 1e-4;
    const wl = lum(w);
    const wk = 1.1 / (0.5 + wl);
    const raw: RGB = [0, 1, 2].map((i) => w[i] * wk + air.sun[i] * 0.55 + air.amb[i] * 0.5) as RGB;
    const l = lum(raw);
    // How bright it is there tells a little: dawn is lighter than a cellar.
    const K = 1.02 + 0.28 * Math.min(1, lum(air.sun) + 0.3 * wl);
    const aim = (o: RGB, c: RGB, k: number, grey: number): void => {
      const q = lum(c);
      const e = this.warm ? 1 - Math.exp(-dt * 2.5) : 1;
      for (let i = 0; i < 3; i++) o[i] += ((c[i] / q) * (1 - grey) + grey) * k * e - o[i] * e;
    };
    void l;
    aim(this.key, [raw[0] * 1.12 + 0.05, raw[1] + 0.03, raw[2] * 0.86], K, 0.42);
    aim(this.fill, [air.amb[0] + air.fog[0] * 0.5, air.amb[1] + air.fog[1] * 0.5, air.amb[2] + air.fog[2] * 0.5], 0.135, 0.3);
    aim(this.rim, [air.sun[0] + 0.05, air.sun[1] + 0.07, air.sun[2] + 0.14], 0.62, 0.12);
    this.warm = true;
  }

  private readonly m3 = new Float32Array(9);
  private readonly b3 = new Float32Array(9);
  private readonly sun = new Float32Array(16);
  /** The light, and how it sees them. */
  private light(side: number): [number, number, number] {
    const z = V3(-side * 0.62, 0.52, 0.80);
    const x = V3(z[2], 0, -z[0]);
    const y: [number, number, number] = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const c = [0, -0.75, 0];
    const R = 1 / 2.35;
    const o = this.sun;
    for (let i = 0; i < 3; i++) { o[i * 4] = x[i] * R; o[i * 4 + 1] = y[i] * R; o[i * 4 + 2] = -z[i] / 4; o[i * 4 + 3] = 0; }
    const d = (a: number[]): number => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
    o[12] = -d(x) * R; o[13] = -d(y) * R; o[14] = d(z) / 4; o[15] = 1;
    return z;
  }
  private pose(p: WebGLProgram, l: Live, k: Kept, t: number): void {
    const gl = this.gl;
    const g = k.b.give;
    const talk = l.talk;
    // A bell answers by rocking; everyone else by bowing the head.
    const bell = k.b.kind === 'bell' ? Math.sin(t * (talk > 0.3 ? 7.5 : 1.3)) * (0.02 + 0.075 * talk) : 0;
    turned(l.yaw * 0.62 * (0.4 + 0.6 * g), l.bow * (0.5 + 0.5 * g) + bell * 0.4, l.roll * (0.4 + 0.6 * g) + bell, this.m3);
    turned(l.yaw * 0.55, 0.045 * l.lit, 0, this.b3);
    gl.uniformMatrix3fv(this.u(p, 'uHead'), false, this.m3);
    gl.uniformMatrix3fv(this.u(p, 'uBody'), false, this.b3);
    gl.uniform3f(this.u(p, 'uNod'), 0, 0, 0.05 * l.lit);
    gl.uniform1f(this.u(p, 'uBreath'), 0.022 * Math.sin(t * 1.55 + l.seed) + 0.01);
    gl.uniformMatrix4fv(this.u(p, 'uSun'), false, this.sun);
  }
  private shadow(l: Live, n: number, t: number): void {
    const gl = this.gl;
    const h = this.sheetW / 2;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sheetF);
    gl.viewport((n % 2) * h, (n >> 1) * h, h, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor((n % 2) * h, (n >> 1) * h, h, h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    gl.useProgram(this.prog.shade);
    const k = this.had(l.key, l.expr);
    this.feel(k, l.w);
    this.light(l.side);
    this.pose(this.prog.shade, l, k, t);
    gl.bindVertexArray(k.a);
    gl.drawElements(gl.TRIANGLES, k.b.solid, gl.UNSIGNED_SHORT, 0);
  }
  private looks = 4;
  private turn = 0;
  /** The light's picture of each of them, before the page itself is begun. */
  before(shade: number, looks: number, t: number): void {
    if (!this.asked) return;
    const gl = this.gl;
    this.looks = shade ? looks : 0;
    if (!shade) return;
    const w = shade >= 1024 ? 1024 : 512;
    if (w !== this.sheetW) {
      this.sheetW = w;
      this.sheetT ??= gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, this.sheetT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, w, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (!this.sheetF) {
        this.sheetF = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.sheetF);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sheetT, 0);
        gl.drawBuffers([gl.NONE]);
      }
    }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    if (this.live.length <= 4) this.live.forEach((l, n) => {
      // (On a slow machine the two of them take turns: a shadow a frame old is still where the face is.)
      if (l.here >= 0.004 && (looks > 1 || l.here < 0.99 || (this.turn + n) % 2 === 0)) this.shadow(l, n, t);
    });
    this.turn++;
  }

  /** Over the scene, under the page's words. */
  draw(target: { f: WebGLFramebuffer; w: number; h: number }, t: number): void {
    if (!this.asked) return;
    const gl = this.gl;
    const many = this.live.length > 4;
    this.live.forEach((l, n) => {
      if (l.here < 0.004) return;
      if (many && this.looks) this.shadow(l, 0, t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.f);
      gl.viewport(0, 0, target.w, target.h);
      const k = this.had(l.key, l.expr);
      const here = l.here * l.here * (3 - 2 * l.here);
      const s = l.size * (1 + 0.045 * l.lit);
      const x = l.x + l.side * 34 * (1 - here) - l.side * 7 * l.lit;
      const y = l.y;
      // The dark they sit in.
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      let p = this.prog.dark;
      gl.useProgram(p);
      gl.uniform2f(this.u(p, 'uView'), VIEW_W, VIEW.h);
      gl.uniform4f(this.u(p, 'uBox'), x, y + 0.9 * s, 3.7 * s, 4.3 * s);
      gl.uniform1f(this.u(p, 'uHere'), here);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Nearest first, so what is behind a hood is never seen through it while they come and go.
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.SCISSOR_TEST);
      const px = target.w / VIEW_W;
      const x0 = Math.max(0, Math.floor((x - 2.6 * s) * px));
      gl.scissor(x0, 0, Math.min(target.w - x0, Math.ceil(5.2 * s * px)), target.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.light(l.side);
      if (many) this.feel(k, l.w);
      gl.bindVertexArray(k.a);
      for (const pass of ['deep', 'main'] as const) {
        p = this.prog[pass];
        gl.useProgram(p);
        this.pose(p, l, k, t);
        gl.uniform3f(this.u(p, 'uPage'), x, y, s);
        gl.uniform2f(this.u(p, 'uView'), VIEW_W, VIEW.h);
        if (pass === 'deep') {
          gl.colorMask(false, false, false, false);
          gl.drawElements(gl.TRIANGLES, k.b.solid, gl.UNSIGNED_SHORT, 0);
          gl.colorMask(true, true, true, true);
          continue;
        }
        const z = this.light(l.side);
        gl.uniform3f(this.u(p, 'uKeyD'), z[0], z[1], z[2]);
        // The one who speaks is in the light. The other has it only from the side.
        const lit = 0.42 + 0.58 * l.lit;
        gl.uniform3f(this.u(p, 'uKey'), this.key[0] * lit, this.key[1] * lit, this.key[2] * lit);
        const fk = 0.8 + 0.2 * l.lit;
        gl.uniform3f(this.u(p, 'uFill'), this.fill[0] * fk, this.fill[1] * fk, this.fill[2] * fk);
        gl.uniform3f(this.u(p, 'uRim'), this.rim[0], this.rim[1], this.rim[2]);
        gl.uniform1f(this.u(p, 'uGlow'), l.glow * (0.5 + 0.5 * l.lit) * (1.5 + 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 12.1)));
        gl.uniform1f(this.u(p, 'uDim'), 0.72 + 0.28 * l.lit);
        gl.uniform1f(this.u(p, 'uSide'), l.side);
        gl.uniform1f(this.u(p, 'uHere'), here);
        // (The cheek that is toward us, and now and then the other.)
        gl.uniform3f(this.u(p, 'uTear'), l.tear, l.tearAt, (l.tears % 3 === 2 ? -1 : 1) * l.side);
        const T = n % 4;
        gl.uniform4f(this.u(p, 'uTile'), many ? 0 : (T % 2) * 0.5, many ? 0 : (T >> 1) * 0.5, 0.5, 0.5);
        gl.uniform1f(this.u(p, 'uLooks'), this.looks);
        gl.uniform2f(this.u(p, 'uAtl'), this.atl[0], this.atl[1]);
        for (const [i, tx, name] of [[0, this.atlas, 'uAtlas'], [1, this.ramp, 'uRamp'], [2, this.sheetT, 'uShade']] as Array<[number, WebGLTexture | null, string]>) {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, tx);
          gl.uniform1i(this.u(p, name), i);
        }
        gl.drawElements(gl.TRIANGLES, k.b.solid, gl.UNSIGNED_SHORT, 0);
        if (k.b.tears && l.tear > 0.01) {
          gl.depthMask(false);
          gl.drawElements(gl.TRIANGLES, k.b.tears, gl.UNSIGNED_SHORT, k.b.solid * 2);
          gl.depthMask(true);
        }
      }
      gl.disable(gl.SCISSOR_TEST);
    });
    gl.bindVertexArray(null);
    // (As it was: two things in one plane, and the scene keeps whichever it drew first.)
    gl.depthFunc(gl.LESS);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }
}
