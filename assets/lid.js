/* The lid: a laptop lid with one sticker per project. Plain WebGL2, no library.
   A sticker is a sheet of 56 strips that curls round a cylinder, so it peels, bends and lands like vinyl.
   pack() places the stickers; the page uses it too when WebGL2 is missing. */
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const random = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lap = (ax, ay, aw, ah, bx, by, bw, bh) => { const x = Math.min(ax + aw, bx + bw) - Math.max(ax - aw, bx - bw), y = Math.min(ay + ah, by + bh) - Math.max(ay - ah, by - bh); return x > 0 && y > 0 ? x * y : 0; };

/* how much of sticker i lies under later stickers or under the words, 0 to 1 */
function hidden(P, i, H) {
  let h = 0; const a = P[i];
  for (let j = i + 1; j < P.length; j++) { const b = P[j]; h += lap(a.x, a.y, a.bw, a.bh, b.x, b.y, b.bw, b.bh); }
  for (const q of H) h += lap(a.x, a.y, a.bw, a.bh, q.x, q.y, q.w, q.h) * 4;
  return h / (a.bw * a.bh * 4);
}

/* gives every sticker its place: big ones first, then all push each other apart; the calmest of a few tries wins and gets repaired.
   list: {nw, nh, rank}; zone and holes: {l, t, r, b}. Returns [{on, k, w, h, x, y, rot, bw, bh, z}] in the order of the list. */
export function pack(list, zone, holes, { cover = .9, kmin = .5, kmax = 1.3, tries = 5, seed = 11 } = {}) {
  const H = holes.map(r => ({ x: (r.l + r.r) / 2, y: (r.t + r.b) / 2, w: (r.r - r.l) / 2, h: (r.b - r.t) / 2 }));
  /* free area, counted on a grid because the holes may overlap */
  let free = 0; const step = 12; for (let y = zone.t + 6; y < zone.b; y += step) for (let x = zone.l + 6; x < zone.r; x += step) if (!H.some(q => Math.abs(x - q.x) < q.w && Math.abs(y - q.y) < q.h)) free += step * step;
  const all = list.map((s, i) => ({ i, s, a: s.nw * s.nh })).sort((a, b) => b.s.rank - a.s.rank); let n = all.length, sum = all.reduce((t, q) => t + q.a, 0), k = Math.sqrt(free * cover / sum);
  while (k < kmin && n > 14) { sum -= all[--n].a; k = Math.sqrt(free * cover / sum); }
  k = Math.min(k, kmax); const use = all.slice(0, n).sort((a, b) => b.a - a.a); let best = null, bestCost = Infinity;
  const out = s => {
    for (const q of H) { const ox = s.bw + q.w - Math.abs(s.x - q.x), oy = s.bh + q.h - Math.abs(s.y - q.y); if (ox <= 0 || oy <= 0) continue; if (ox < oy) s.x += ox * (s.x < q.x ? -1 : 1); else s.y += oy * (s.y < q.y ? -1 : 1); }
    s.x = clamp(s.x, zone.l + s.bw, zone.r - s.bw); s.y = clamp(s.y, zone.t + s.bh, zone.b - s.bh);
  };
  /* the emptiest of `tests` random places for s */
  const spot = (P, s, rnd, tests) => {
    let low = Infinity, X = s.x, Y = s.y;
    for (let j = 0; j < tests && low > 0; j++) {
      const x = mix(zone.l + s.bw, zone.r - s.bw, rnd()), y = mix(zone.t + s.bh, zone.b - s.bh, rnd()); let e = 0;
      for (const q of H) e += lap(x, y, s.bw, s.bh, q.x, q.y, q.w, q.h) * 9;
      for (let m = 0; m < P.length && e < low; m++) { const q = P[m]; if (q !== s) e += lap(x, y, s.bw, s.bh, q.x, q.y, q.bw, q.bh); }
      if (e < low) { low = e; X = x; Y = y; }
    }
    s.x = X; s.y = Y;
  };
  const push = (P, rounds, force) => {
    for (let it = 0; it < rounds; it++) {
      const f = force || (it < 120 ? .34 : .2);
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, ox = a.bw + b.bw - Math.abs(dx), oy = a.bh + b.bh - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
        const wa = b.bw * b.bh / (a.bw * a.bh + b.bw * b.bh);
        if (ox < oy * 1.2) { const p = ox * f * (dx < 0 ? -1 : 1); a.x -= p * wa; b.x += p * (1 - wa); } else { const p = oy * f * (dy < 0 ? -1 : 1); a.y -= p * wa; b.y += p * (1 - wa); }
      }
      for (const s of P) out(s);
    }
  };
  for (let t = 0; t < tries; t++) {
    const rnd = random(seed + t * 101), P = [];
    use.forEach((q, i) => {
      const s = { i: q.i, x: 0, y: 0, w: q.s.nw * k, h: q.s.nh * k, rot: (rnd() + rnd() - 1) * (i < 14 ? .16 : .26) }, c = Math.abs(Math.cos(s.rot)), z = Math.abs(Math.sin(s.rot));
      s.bw = (s.w * c + s.h * z) / 2 * .95; s.bh = (s.w * z + s.h * c) / 2 * .95; spot(P, s, rnd, 120); P.push(s);
    });
    push(P, 150);
    let cost = 0; for (let i = 0; i < P.length; i++) { const h = hidden(P, i, H); cost += h + (h > .2 ? (h - .2) * 8 : 0); }
    if (cost < bestCost) { bestCost = cost; best = P; }
  }
  /* what still lies half hidden comes to the top, or finds a new place */
  const rnd = random(seed + 7); let keep = best.map(s => ({ ...s })), keepWorst = Infinity;
  for (let r = 0; r < 18; r++) {
    let w = -1, worst = 0; best.forEach((s, i) => { const h = hidden(best, i, H); if (h > worst) { worst = h; w = i; } });
    if (worst < keepWorst) { keepWorst = worst; keep = best.map(s => ({ ...s })); } if (worst < .25) break;
    const s = best[w], up = best.filter(q => q !== s).concat(s); let after = 0; for (let i = 0; i < up.length; i++) after = Math.max(after, hidden(up, i, H));
    if (after < worst - .02) { best = up; continue; }
    spot(best, s, rnd, 260); push(best, 30, .2);
  }
  const res = list.map(() => ({ on: false })); keep.forEach((s, z) => { res[s.i] = { on: true, k, w: s.w, h: s.h, x: s.x, y: s.y, rot: s.rot, bw: s.bw, bh: s.bh, z }; }); return res;
}

const VS = `#version 300 es
layout(location=0) in vec3 v;layout(location=1) in vec4 A;layout(location=2) in vec4 B;layout(location=3) in vec4 C;layout(location=4) in vec4 D;layout(location=5) in vec4 E;
uniform vec2 res;uniform vec3 light;
out vec2 uv;out vec2 loc;out vec3 nrm;out vec3 wp;flat out vec4 m;flat out vec2 half_;flat out vec2 per_px;
void main(){
  float R=length(B.xy);if(v.z<.5)R+=9.+E.x*.12;vec2 dir=vec2(cos(D.x),sin(D.x)),per=vec2(-dir.y,dir.x);
  float s=v.y*R,along=s,h=0.,th=0.,t=s-D.y;
  if(t>0.){th=t/D.z;if(th<D.w){along=D.y+D.z*sin(th);h=D.z*(1.-cos(th));}else{float e=t-D.z*D.w;th=D.w;along=D.y+D.z*sin(th)+e*cos(th);h=D.z*(1.-cos(th))+e*sin(th);}}
  vec2 flat_=per*v.x*R+dir*s,p=per*v.x*R+dir*along;
  float c=cos(A.z),sn=sin(A.z);mat2 M=mat2(c,sn,-sn,c);
  h=h*A.w+E.x;vec2 w=A.xy+M*p*A.w;
  nrm=vec3(M*(-sin(th)*dir),cos(th));
  if(v.z<.5){vec2 L=(w-light.xy)/light.z;w+=L*(h*.95+2.2)+vec2(0.,h*.22+1.2);}
  else w=A.xy+(w-A.xy)*(1.+h/900.);
  loc=flat_;half_=B.xy;per_px=(C.xy-B.zw)/(2.*B.xy);uv=mix(B.zw,C.xy,flat_/(2.*B.xy)+.5);wp=vec3(w,h);m=vec4(v.z,C.z,C.w,E.y);
  gl_Position=vec4(w/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D atlas;uniform vec3 light;uniform vec2 texel;uniform float px;uniform float shade;uniform float deep;
in vec2 uv;in vec2 loc;in vec3 nrm;in vec3 wp;flat in vec4 m;flat in vec2 half_;flat in vec2 per_px;out vec4 o;
float ink(vec2 d,float l){vec2 q=abs((loc+d)/half_);return max(q.x,q.y)<1.?textureLod(atlas,uv+d*per_px,l).a:0.;}
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
vec3 rainbow(float t){return .5+.5*cos(6.28318*(t+vec3(0.,.34,.67)));}
void main(){
  if(m.x<.5){float r=1.1+wp.z*.15,l=clamp(log2(px*r*1.25),.6,deep),a=(ink(vec2(0.),l)*2.+ink(vec2(r,r),l)+ink(vec2(-r,r),l)+ink(vec2(r,-r),l)+ink(vec2(-r,-r),l))/6.;o=vec4(0.,0.,0.,a*m.w*shade*mix(1.,.5,clamp(wp.z/80.,0.,1.)));return;}
  vec2 st=abs(loc/half_);if(max(st.x,st.y)>1.)discard;
  vec4 c=texture(atlas,uv);if(c.a<.004)discard;
  vec3 N=normalize(nrm),L=normalize(vec3(light.xy-wp.xy,light.z-wp.z));bool back=N.z<0.;if(back)N=-N;
  vec3 col=c.rgb/max(c.a,.001);
  float s1=fract(m.z*7.13)-.5,s2=fract(m.z*3.77)-.5;vec3 T=normalize(N+vec3(s1,s2,0.)*.08),Hv=normalize(L+vec3(0.,0.,1.));
  float nl=max(dot(N,L),0.),nh=max(dot(T,Hv),0.);
  if(back){col=mix(vec3(.90,.895,.88),col,.05);col*=.60+.44*nl;}
  else{
    if(m.y>.5){
      float key=1.-smoothstep(.07,.17,distance(col,vec3(.722,.729,.776)));
      vec2 q=Hv.xy*1.35+N.xy*.6;float ph;float sp=0.;
      if(m.y<1.5)ph=dot(q,vec2(2.1,1.5))+loc.x*.0042+loc.y*.0068;
      else if(m.y<2.5){vec2 g=loc/15.,ip=floor(g),f=fract(g);float md=9.;vec2 id=vec2(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 n=vec2(float(i),float(j)),r=h2(ip+n+m.z);vec2 d=n+r-f;float dd=dot(d,d);if(dd<md){md=dd;id=ip+n;}}
        vec2 r=h2(id*1.7+m.z+3.)*2.-1.;ph=dot(q,r*3.2)+r.x*.9;sp=pow(max(0.,1.-abs(dot(q-r*.35,vec2(1.)))*2.2),6.)*.35;}
      else if(m.y<3.5)ph=dot(q,vec2(3.4,.4))+loc.x*.011;
      else{float g=(wp.y-light.y)*.0016+(wp.x-light.x)*.0009+loc.y*.013;vec3 met=mix(vec3(.24,.27,.34),vec3(.95,.965,.99),smoothstep(-.55,.55,sin(g*6.4)));col=mix(col,met,key);key=0.;ph=0.;}
      vec3 foil=mix(vec3(.80,.815,.86),rainbow(ph),.64);foil=foil*(.80+.42*pow(nh,10.))+sp;col=mix(col,foil,key);
    }
    col*=.79+.225*nl;
    col+=pow(nh,190.)*.085+pow(nh,30.)*.022;
  }
  vec2 e=normalize(light.xy-wp.xy+.01)*texel*1.7;float rim=c.a-texture(atlas,uv+e).a,rim2=c.a-texture(atlas,uv-e).a;
  if(m.y<3.5)col+=max(rim,0.)*.10-max(rim2,0.)*.16;
  o=vec4(clamp(col,0.,1.)*c.a,c.a)*m.w;
}`;
const VB = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const FB = `#version 300 es
precision highp float;uniform vec2 res;uniform float dpr;uniform vec3 light;uniform vec3 lid;uniform float rad;uniform float sheen;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;
  float d=length((p-light.xy)*vec2(1.,1.15))/max(res.x,res.y);
  float g=exp(-d*d*5.5);
  vec3 c=lid*(.87+.12*(1.-p.y/res.y))+sheen*g;
  float n=h(floor(gl_FragCoord.xy))-.5,n2=h(floor(gl_FragCoord.xy/2.)+7.)-.5;c+=(n*.020+n2*.014)*(.6+.7*g);
  vec2 q=abs(p-res*.5)-res*.5+rad;float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
  float e=smoothstep(-2.2,-1.2,sd)*(1.-smoothstep(-.6,.2,sd));c+=e*mix(.26,.08,clamp(p.y/res.y,0.,1.));c*=1.-.10*smoothstep(-9.,-1.6,sd)*(1.-e);
  o=vec4(c,1.);
}`;

export function startLid(o) {
  const cv = o.canvas, gl = cv.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const rnd = random(o.seed || 11); let W = 0, H = 0, DPR = 1, S = [], zone = null, holes = [], raf = 0, last = 0, seen = true, intro = null, dead = false, moved = false, air = null, airBox = null; const over = o.over, og = over.getContext("2d");
  const light = { x: 0, y: 0, tx: 0, ty: 0 }, look = { lid: [.8, .8, .8], sheen: .1, shade: .4, radius: 24 }; let goal = o.look;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const PS = prog(VS, FS), PB = prog(VB, FB); if (!PS || !PB) return null;

  /* the sheet: 56 strips, drawn from the stuck end to the lifted end, first as shadow, then as vinyl */
  const ROWS = 56, vv = [], ix = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i <= ROWS; i++) { const b = i / ROWS * 2 - 1, n = vv.length / 3; vv.push(-1, b, k, 1, b, k); if (i < ROWS) ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
  let buf = new Float32Array(20 * 160);

  /* the picture with all stickers; stickers drawn in the browser (new projects) come below it */
  const meta = o.meta, AW = meta.w, AH = meta.h, extra = o.extra || null, TH = AH + (extra ? extra.height : 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const small = Math.min(1, 4096 / Math.max(AW, TH), o.half ? .5 : 1), tw = Math.round(AW * small), thh = Math.round(TH * small), src = document.createElement("canvas"); src.width = tw; src.height = thh;
  { const g = src.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(o.image, 0, 0, tw, Math.round(AH * small)); if (extra) g.drawImage(extra, 0, Math.round(AH * small), tw, Math.round(extra.height * small)); }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  /* a small copy of the outlines: what is under the finger, and how far each sticker reaches in a direction */
  const MQ = 4, mk = document.createElement("canvas"); mk.width = Math.ceil(AW / MQ); mk.height = Math.ceil(TH / MQ); const mg = mk.getContext("2d", { willReadFrequently: true }); mg.drawImage(src, 0, 0, mk.width, mk.height);
  const mask = mg.getImageData(0, 0, mk.width, mk.height).data; src.width = src.height = 1; const solid = (x, y) => mask[(y * mk.width + x) * 4 + 3] > 120;
  const DIRS = 64;
  function reach(s, a) {
    if (!s.sup) {
      s.sup = new Float32Array(DIRS); const m = s.m, x0 = Math.floor(m.x / MQ), y0 = Math.floor(m.y / MQ), w = Math.ceil(m.w / MQ), h = Math.ceil(m.h / MQ), cx = (m.x + m.w / 2) / MQ, cy = (m.y + m.h / 2) / MQ, u = MQ / m.w;
      for (let y = y0; y <= y0 + h; y++) for (let x = x0; x <= x0 + w; x++) if (solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) for (let i = 0; i < DIRS; i++) { const t = i / DIRS * TAU, v = ((x + .5 - cx) * Math.cos(t) + (y + .5 - cy) * Math.sin(t)) * u; if (v > s.sup[i]) s.sup[i] = v; }
    }
    const f = ((a / TAU % 1) + 1) % 1 * DIRS, i = Math.floor(f) % DIRS; return mix(s.sup[i], s.sup[(i + 1) % DIRS], f - Math.floor(f)) * s.w + 1;
  }

  const flat = s => { s.mode = "flat"; s.L = 0; s.d = 1e4; s.sq = 1; };
  function layout(fly) {
    zone = o.zone(W, H); holes = o.holes(W, H); const P = pack(S.filter(s => !s.logo), zone, holes, { cover: o.cover, kmin: o.kmin(W), kmax: o.kmax, tries: W < 700 ? 3 : 5, seed: o.seed }); let i = 0;
    for (const s of S) {
      if (s.logo) { const g = o.logo(W, H); s.on = !!g; if (g) { s.w = g.w; s.h = s.nh * g.w / s.nw; s.x = g.x; s.y = g.y; s.rot = 0; } s.z = -1; flat(s); continue; }
      const p = P[i++], was = fly && s.on && !s.wait && [s.x, s.y, s.rot]; s.on = p.on; if (!p.on) continue; Object.assign(s, { k: p.k, w: p.w, h: p.h, bw: p.bw, bh: p.bh, x: p.x, y: p.y, x0: p.x, y0: p.y, r0: p.rot, rot: p.rot, z: p.z }); s.home = [p.x, p.y, p.rot, p.z]; if (was && Math.abs(was[0] - p.x) + Math.abs(was[1] - p.y) > 2) { [s.x, s.y, s.rot] = was; fling(s); } else flat(s);
    }
    S.sort((a, b) => a.z - b.z); moved = false; o.onMove && o.onMove(false);
  }
  const box = s => { const c = Math.abs(Math.cos(s.r0)), n = Math.abs(Math.sin(s.r0)); s.bw = (s.w * c + s.h * n) / 2 * .95; s.bh = (s.w * n + s.h * c) / 2 * .95; };
  function keepOut(s) { for (let t = 0; t < 3; t++) { let hit = false; for (const r of holes) { const w = (r.r - r.l) / 2, h = (r.b - r.t) / 2, x = r.l + w, y = r.t + h, ox = s.bw + w - Math.abs(s.x0 - x), oy = s.bh + h - Math.abs(s.y0 - y); if (ox <= 0 || oy <= 0) continue; hit = true; if (ox < oy) s.x0 += (ox + 1) * (s.x0 < x ? -1 : 1); else s.y0 += (oy + 1) * (s.y0 < y ? -1 : 1); } s.x0 = clamp(s.x0, zone.l + s.bw, zone.r - s.bw); s.y0 = clamp(s.y0, zone.t + s.bh, zone.b - s.bh); if (!hit) break; } }
  const corner = (s, lx, ly) => Math.atan2((ly < 0 ? -1 : 1) * s.h, (lx < 0 ? -1 : 1) * s.w);
  function local(s, x, y) { const c = Math.cos(s.rot), n = Math.sin(s.rot), dx = x - s.x, dy = y - s.y; return [c * dx + n * dy, -n * dx + c * dy]; }
  function hit(x, y) {
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; if (!s.on || s.logo || s.wait) continue; const [lx, ly] = local(s, x, y); if (Math.abs(lx) > s.w / 2 || Math.abs(ly) > s.h / 2) continue;
      if (solid(Math.floor((s.m.x + (lx / s.w + .5) * s.m.w) / MQ), Math.floor((s.m.y + (ly / s.h + .5) * s.m.h) / MQ))) return s;
    }
    return null;
  }
  const top = s => { const i = S.indexOf(s); if (i >= 0) { S.splice(i, 1); S.push(s); } };

  /* hands */
  let grab = null, hover = null, shown = null; const calm = () => o.reduced && o.reduced();
  function show(s, from) {
    if (shown && shown !== s) lay(shown);
    shown = s; if (s) { s.nudge = 0; s.mode = "show"; s.ang = from ?? corner(s, 1, -1); s.t = 0; if (s.d > 1e3) s.d = reach(s, s.ang); top(s); }
    o.onShow(s ? s.m : null, s ? { x: s.x, y: s.y, w: s.bw * 2, h: s.bh * 2 } : null); wake();
  }
  function lay(s) { s.mode = "lay"; s.t = 0; s.dA = Math.min(s.d, reach(s, s.ang || 0)); s.LA = s.L; }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  function down(e) {
    if (e.button || grab) return; const [x, y] = pos(e), s = hit(x, y); light.tx = x; light.ty = y; wake();
    if (!s) { if (shown) show(null); return; }
    const [lx, ly] = local(s, x, y); grab = { s, id: e.pointerId, x0: x, y0: y, x, y, lx, ly, vx: 0, vy: 0, lt: performance.now(), moved: false, touch: e.pointerType !== "mouse" };
    if (!grab.touch) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
  }
  function move(e) {
    const [x, y] = pos(e);
    if (!grab || e.pointerId !== grab.id) { if (e.pointerType === "mouse") { const h = hit(x, y); if (h !== hover) { hover = h; cv.style.cursor = h ? "grab" : ""; } if (h) { const l = local(h, x, y); h.hx = l[0]; h.hy = l[1]; } wake(); } return; }
    const g = grab, s = g.s, now = performance.now(), dt = Math.max(1, now - g.lt); g.lt = now; g.vx = mix(g.vx, (x - g.x) / dt * 1000, .5); g.vy = mix(g.vy, (y - g.y) / dt * 1000, .5); g.x = x; g.y = y; light.tx = x; light.ty = y;
    if (!g.moved && Math.hypot(x - g.x0, y - g.y0) > (g.touch ? 8 : 4)) {
      g.moved = true; if (g.touch) try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (shown && shown !== s) show(null); if (shown === s) { shown = null; o.onShow(null); }
      /* it lifts at the side you hold, and more so at the side you pull away from */
      const c = Math.cos(s.rot), n = Math.sin(s.rot), mx = x - g.x0, my = y - g.y0, ml = Math.hypot(mx, my), ux = g.lx / (s.w / 2) - .8 * (c * mx + n * my) / ml, uy = g.ly / (s.h / 2) - .8 * (-n * mx + c * my) / ml;
      s.nudge = 0; s.mode = "peel"; s.ang = Math.atan2(uy * s.h, ux * s.w); s.d = reach(s, s.ang); top(s); cv.style.cursor = "grabbing";
    }
    wake();
  }
  function up(e) {
    if (!grab || e.pointerId !== grab.id) return; const g = grab, s = g.s; grab = null; cv.style.cursor = hover ? "grab" : "";
    if (!g.moved) { if (e.type === "pointerup") show(shown === s ? null : s, corner(s, g.lx, g.ly)); return; }
    if (performance.now() - g.lt > 90) g.vx = g.vy = 0;
    if (s.mode === "free") {
      s.x0 = s.x + clamp(g.vx * .07, -170, 170); s.y0 = s.y + clamp(g.vy * .07, -170, 170); s.r0 = s.rot; box(s); s.x0 = clamp(s.x0, zone.l + s.bw, zone.r - s.bw); s.y0 = clamp(s.y0, zone.t + s.bh, zone.b - s.bh); keepOut(s); drop(s); moved = true; o.onMove && o.onMove(true);
    } else lay(s);
    wake();
  }
  function fling(s) { s.ang = s.ang || 0; s.rad = 60; s.thm = .7; s.L = 34; s.d = reach(s, s.ang) * .3; drop(s, .4); }
  function drop(s, T) { s.mode = "drop"; s.t = 0; s.T = T || .19; s.xa = s.x; s.ya = s.y; s.ra = s.rot; s.LA = s.L; s.dA = Math.min(s.d, reach(s, s.ang || 0)); }
  function tidy() { show(null); for (const s of S) if (s.on && !s.logo && s.home) { const [x, y, r, z] = s.home; s.z = z; if (Math.abs(s.x0 - x) + Math.abs(s.y0 - y) + Math.abs(s.r0 - r) < .5) continue; s.x0 = x; s.y0 = y; s.r0 = r; box(s); fling(s); } S.sort((a, b) => a.z - b.z); moved = false; o.onMove && o.onMove(false); wake(); }
  cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("pointerleave", () => { if (!grab && hover) { hover = null; cv.style.cursor = ""; wake(); } });

  /* one step of time */
  const easeOut = k => 1 - Math.pow(1 - k, 3), near = (v, to, r, dt) => v + (to - v) * (1 - Math.exp(-dt * r));
  function step(dt) {
    let busy = false; light.x = near(light.x, light.tx, 7, dt); light.y = near(light.y, light.ty, 7, dt); if (Math.abs(light.tx - light.x) + Math.abs(light.ty - light.y) > .4) busy = true;
    let far = 0; for (let i = 0; i < 3; i++) { look.lid[i] = near(look.lid[i], goal.lid[i], 9, dt); far += Math.abs(look.lid[i] - goal.lid[i]); } look.sheen = near(look.sheen, goal.sheen, 9, dt); look.shade = near(look.shade, goal.shade, 9, dt); look.radius = goal.radius; if (far > .004) busy = true;
    if (intro) { intro.t += dt; const k = clamp(intro.t / intro.len, 0, 1), e = k * k * (3 - 2 * k), r = o.rest(W, H); light.tx = mix(W * .08, r[0], e); light.ty = mix(H * 1.05, r[1], e); busy = true; if (k >= 1) { intro = null; o.onReady && o.onReady(); } }
    for (const s of S) {
      if (!s.on || s.logo) continue; const E = s.mode === "flat" && !s.hv && hover !== s && !s.nudge ? 0 : reach(s, s.ang || 0);
      switch (s.mode) {
        case "in": { s.t += dt; busy = true; const k = (s.t - s.delay) / .25; if (k < 0) { s.wait = true; break; } s.wait = false; if (k >= 1.7) { flat(s); s.x = s.x0; s.y = s.y0; s.rot = s.r0; break; } const q = Math.min(k, 1); s.L = 150 * (1 - q * q); s.x = s.x0 + s.fx * (1 - q); s.y = s.y0 + s.fy * (1 - q); s.rot = s.r0 + s.fr * (1 - q); s.d = mix(-E * .3, E, clamp((k - .5) / 1.1, 0, 1)); s.rad = E * .9 + 20; s.thm = .8; s.sq = k > 1 ? 1 - .035 * Math.sin((k - 1) / .7 * Math.PI) : 1; break; }
        case "peel": {
          busy = true; const g = grab; if (!g || g.s !== s) { lay(s); break; } const pull = Math.hypot(g.x - g.x0, g.y - g.y0); s.rad = 8 + E * .11; s.thm = 2.85; s.d = near(s.d, E - pull * 1.35, 34, dt); s.L = near(s.L, Math.min(pull * .05, 5), 20, dt);
          s.x = s.x0 + (g.x - g.x0) * .04; s.y = s.y0 + (g.y - g.y0) * .04;
          if (s.d < -E * .5) { s.mode = "free"; air = s; s.vx = g.vx * .3; s.vy = g.vy * .3; s.gx = g.lx; s.gy = g.ly; s.vr = 0; s.r1 = s.rot; } break; }
        case "free": {
          busy = true; const g = grab; if (!g || g.s !== s) { lay(s); break; } const c = Math.cos(s.rot), n = Math.sin(s.rot), z = 1 + s.L / 900, tx = clamp(g.x - (c * s.gx - n * s.gy) * z, s.w * .36, W - s.w * .36), ty = clamp(g.y - (n * s.gx + c * s.gy) * z, s.h * .4, H - s.h * .4);
          s.vx += ((tx - s.x) * 360 - s.vx * 31) * dt; s.vy += ((ty - s.y) * 360 - s.vy * 31) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
          const sp = Math.hypot(s.vx, s.vy); s.vr += ((s.r1 + clamp(s.vx * .00016, -.28, .28) - s.rot) * 120 - s.vr * 14) * dt; s.rot += s.vr * dt; s.L = near(s.L, 54, 12, dt);
          const b = clamp(sp / 1500, 0, 1), wa = Math.atan2(-s.vy, -s.vx) - s.rot; if (sp > 60) s.ang += Math.atan2(Math.sin(wa - s.ang), Math.cos(wa - s.ang)) * (1 - Math.exp(-dt * 9));
          s.d = near(s.d, E * mix(.35, -.55, b), 14, dt); s.rad = near(s.rad, mix(E * 1.5, E * .85, b) + 14, 12, dt); s.thm = near(s.thm, mix(.45, 1.15, b), 12, dt); break; }
        case "drop": { s.t += dt; busy = true; const k = s.t / s.T, q = clamp(k, 0, 1), e = easeOut(clamp(k / 1.2, 0, 1)); s.L = s.LA * (1 - q * q); s.x = mix(s.xa, s.x0, e); s.y = mix(s.ya, s.y0, e); s.rot = mix(s.ra, s.r0, e); s.d = mix(s.dA, E, clamp((k - .35) / 1.25, 0, 1)); s.sq = k > 1 ? 1 - .03 * Math.sin((k - 1) / .7 * Math.PI) : 1; if (k >= 1.7) { flat(s); s.x = s.x0; s.y = s.y0; s.rot = s.r0; } break; }
        case "show": { s.t += dt; const k = easeOut(clamp(s.t / .34, 0, 1)); s.rad = near(s.rad || 20, 10 + E * .17, 30, dt); s.thm = 2.35; s.d = near(s.d, E - E * .8 * k, 26, dt); s.L = near(s.L, 7, 14, dt); if (s.t < 1) busy = true; break; }
        case "lay": { s.t += dt; busy = true; const k = clamp(s.t / .22, 0, 1), e = easeOut(k); s.d = mix(s.dA, E, e); s.L = s.LA * (1 - e); s.x = near(s.x, s.x0, 22, dt); s.y = near(s.y, s.y0, 22, dt); if (k >= 1) { flat(s); s.x = s.x0; s.y = s.y0; } break; }
        default: { /* flat: the corner nearest the mouse comes up a little */
          const want = hover === s && !grab ? 1 : s.nudge || 0; s.hv = s.hv || 0; if (Math.abs(want - s.hv) > .004) { busy = true; s.hv = near(s.hv, want, 16, dt); } else s.hv = want;
          if (s.hv > .004) { if (hover === s) { const a = corner(s, s.hx, s.hy); if (s.hv < .3 || a === s.ang) s.ang = a; else s.hv *= .6; } const R = reach(s, s.ang || 0); s.rad = 13; s.thm = 1.7; s.d = R - s.hv * Math.min(20, R * .45); } else s.d = 1e4; }
      }
    }
    return busy;
  }

  /* a sticker in the hand flies above the words: drawn alone first, then copied to the sheet that lies over the text */
  function draw() {
    gl.viewport(0, 0, cv.width, cv.height); const Lz = clamp(Math.max(W, H) * .62, 420, 760);
    if (airBox) { og.clearRect(...airBox); airBox = null; }
    if (air && air.mode === "flat") air = null;
    if (air) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); sheets([air], Lz); const R = Math.hypot(air.w, air.h) * .62 + 34, x = Math.max(0, Math.floor((air.x - R) * DPR)), y = Math.max(0, Math.floor((air.y - R) * DPR)), w = Math.min(cv.width - x, Math.ceil(R * 2 * DPR)), h = Math.min(cv.height - y, Math.ceil(R * 2.2 * DPR)); if (w > 0 && h > 0) { airBox = [x, y, w, h]; og.drawImage(cv, x, y, w, h, x, y, w, h); } }
    gl.disable(gl.BLEND); gl.useProgram(PB.p); gl.uniform2f(PB.u.res, W, H); gl.uniform1f(PB.u.dpr, DPR); gl.uniform3f(PB.u.light, light.x, light.y, Lz); gl.uniform3fv(PB.u.lid, look.lid); gl.uniform1f(PB.u.rad, look.radius); gl.uniform1f(PB.u.sheen, look.sheen); gl.drawArrays(gl.TRIANGLES, 0, 3);
    sheets(S, Lz);
  }
  function sheets(list, Lz) {
    let n = 0, k = 1; if (buf.length < S.length * 20) buf = new Float32Array(S.length * 20); const P = meta.pad;
    for (const s of list) {
      if (!s.on || s.wait || list === S && s === air) continue; const m = s.m, q = s.w / m.w, i = n++ * 20; if (!s.logo) k = s.k; /* q: lid px per atlas px */
      buf[i] = s.x; buf[i + 1] = s.y; buf[i + 2] = s.rot; buf[i + 3] = s.sq || 1; buf[i + 4] = s.w / 2 + P * q; buf[i + 5] = s.h / 2 + P * q; buf[i + 6] = (m.x - P) / AW; buf[i + 7] = (m.y - P) / TH; buf[i + 8] = (m.x + m.w + P) / AW; buf[i + 9] = (m.y + m.h + P) / TH;
      buf[i + 10] = s.logo ? 4 : m.f || 0; buf[i + 11] = s.seed; buf[i + 12] = s.ang || 0; buf[i + 13] = s.d; buf[i + 14] = s.rad || 20; buf[i + 15] = s.thm || 1; buf[i + 16] = s.L || 0; buf[i + 17] = 1; buf[i + 18] = 0; buf[i + 19] = 0;
    }
    if (!n) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(PS.p); gl.uniform2f(PS.u.res, W, H); gl.uniform3f(PS.u.light, light.x, light.y, Lz); gl.uniform2f(PS.u.texel, 1 / tw, 1 / thh); gl.uniform1f(PS.u.px, small * meta.dens / Math.max(.3, k)); gl.uniform1f(PS.u.shade, look.shade); gl.uniform1f(PS.u.deep, Math.log2(P * small * .8));
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n * 20), gl.DYNAMIC_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0, n);
  }
  let slow = 0;
  function frame(t) {
    raf = 0; if (dead) return; const gap = t - last, dt = last ? Math.min(.034, gap / 1000) : .016; if (last && gap > 30 && gap < 200) slow++; else slow = Math.max(0, slow - .25); last = t;
    if (slow > 24 && DPR > 1) { DPR = Math.max(1, DPR - .5); size(); slow = 0; }
    let busy = step(dt); if (busy && calm() && !grab) { for (let i = 0; i < 90 && busy; i++) busy = step(.03); } /* reduced motion: straight to the end */
    draw(); if (busy && seen) raf = requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (!raf && !dead && seen) raf = requestAnimationFrame(frame); }
  function size() { cv.width = over.width = Math.round(W * DPR); cv.height = over.height = Math.round(H * DPR); airBox = null; }
  function resize(first, fly) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; W = w; H = h; DPR = Math.min(window.devicePixelRatio || 1, 2); size(); if (shown) { shown = null; o.onShow(null); } grab = null; hover = null; air = null; layout(fly);
    if (first || !intro) { const r = o.rest(W, H); light.x = light.tx = r[0]; light.y = light.ty = r[1]; } wake();
  }
  S = meta.s.map((m, i) => ({ m, nw: m.w / meta.dens, nh: m.h / meta.dens, rank: m.rank ?? -i, seed: rnd() * 40 + 1, logo: !!m.logo, d: 1e4, L: 0, mode: "flat", on: false }));
  look.lid = [...goal.lid]; look.sheen = goal.sheen; look.shade = goal.shade; look.radius = goal.radius; resize(true); const startW = W;
  if (!calm() && o.play !== false) {
    const on = S.filter(s => s.on && !s.logo), N = on.length, len = .55 + Math.min(N, 105) / 105 * .65;
    on.forEach((s, i) => { s.mode = "in"; s.t = 0; s.wait = true; s.delay = .1 + i / N * len + rnd() * .1; s.fx = (rnd() - .5) * 90; s.fy = 60 + rnd() * 90; s.fr = (rnd() - .5) * .8; s.ang = corner(s, rnd() - .5, rnd() - .5); });
    intro = { t: 0, len: len + .75 }; light.x = W * .08; light.y = H * 1.05;
  } else o.onReady && setTimeout(o.onReady, 0);
  let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (cv.clientWidth !== W || Math.abs(cv.clientHeight - H) > 2) resize(); }, 140); }).observe(cv);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; if (seen) wake(); }).observe(cv);
  document.addEventListener("visibilitychange", () => { last = 0; if (!document.hidden) wake(); });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); dead = true; o.onLost && o.onLost(); });
  wake();
  return {
    show(r) { const s = S.find(s => s.on && s.m.r === r); if (s) show(s); return !!s; }, hide() { show(null); }, tidy, again() { resize(false, !intro && !calm()); },
    repos: () => S.filter(s => s.on && !s.logo).sort((a, b) => b.m.k - a.m.k).map(s => s.m.r),
    light(x, y) { if (!grab && !intro) { light.tx = x; light.ty = y; wake(); } }, look(g) { goal = g; wake(); },
    nudge(r, v) { const s = S.find(s => s.on && s.m.r === r); if (s) { s.ang = corner(s, 1, -1); s.nudge = v; wake(); } }, step, get list() { return S; }, get size() { return [W, H]; }
  };
}
