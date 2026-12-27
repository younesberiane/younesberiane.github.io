/* Drawing kit for the sticker sheet: canvas 2D helpers, icons, die-cut border. Units are "nominal" pixels. */
const INK='#17130F',PAPER='#FFFDF8',RED='#F4402C',ORANGE='#FF8A1F',YEL='#FFC700',GREEN='#0F9D63',MINT='#93E6C2',BLUE='#2A5BFF',SKY='#8CCBFF',VIO='#6B3DF0',PINK='#FF86BE',NAVY='#14204D',FOIL='#B8BAC6',CREAM='#FFEFC9';
const F={mona:['Mona Sans',900,'expanded'],monab:['Mona Sans',800,'normal'],monac:['Mona Sans',900,'condensed'],shri:['Shrikhand'],lil:['Lilita One'],bow:['Bowlby One'],bun:['Bungee'],ant:['Anton'],alfa:['Alfa Slab One'],mono:['Monoton'],pac:['Pacifico'],mark:['Permanent Marker'],px:['Press Start 2P'],dela:['Dela Gothic One'],unb:['Unbounded',900],tit:['Titan One'],rig:['Righteous'],rac:['Racing Sans One'],ram:['Rammetto One'],chan:['Chango'],blk:['Black Ops One'],yel:['Yellowtail'],rubm:['Rubik Mono One']};
const FONT_URL='https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,200..900&family=Shrikhand&family=Lilita+One&family=Bowlby+One&family=Bungee&family=Anton&family=Alfa+Slab+One&family=Monoton&family=Pacifico&family=Permanent+Marker&family=Press+Start+2P&family=Dela+Gothic+One&family=Unbounded:wght@900&family=Titan+One&family=Righteous&family=Racing+Sans+One&family=Rammetto+One&family=Chango&family=Black+Ops+One&family=Yellowtail&family=Rubik+Mono+One&display=block';
const TAU=Math.PI*2;

function setFont(c,f,size,ls){const[a,w,st]=F[f];c.font=`${w||400} ${size}px "${a}"`;c.fontStretch=st||'normal';c.letterSpacing=(ls||0)+'px';c.lineJoin='round';c.miterLimit=2}
function meas(c,s,f,size,ls){setFont(c,f,size,ls);c.textAlign='left';c.textBaseline='alphabetic';const m=c.measureText(s);return{l:m.actualBoundingBoxLeft,r:m.actualBoundingBoxRight,u:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent,w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,a:m.width}}

/* one word, centred on x,y. o: x y ls ol(outline width) olc ex(extrude steps) exc exd[dx,dy] skew hi(inline highlight) split(second fill, lower half) */
function word(c,s,f,size,fill,o={}){
  const m=meas(c,s,f,size,o.ls),x=(o.x||0)+m.l-m.w/2,y=(o.y||0)+m.u-m.h/2;
  c.save();if(o.rot){c.translate(o.x||0,o.y||0);c.rotate(o.rot);c.translate(-(o.x||0),-(o.y||0))}
  if(o.skew){c.translate(0,o.y||0);c.transform(1,0,-o.skew,1,0,0);c.translate(0,-(o.y||0))}
  const d=o.exd||[1,1];
  for(let i=o.ex||0;i>0;i--){if(o.ol){c.strokeStyle=o.exc||INK;c.lineWidth=o.ol*2;c.strokeText(s,x+d[0]*i,y+d[1]*i)}c.fillStyle=o.exc||INK;c.fillText(s,x+d[0]*i,y+d[1]*i)}
  if(o.ol){c.strokeStyle=o.olc||INK;c.lineWidth=o.ol*2;c.strokeText(s,x,y)}
  c.fillStyle=fill;c.fillText(s,x,y);
  if(o.split){c.save();c.beginPath();c.rect(x-9,(o.y||0)+(o.at||0),m.w+30,m.h);c.clip();c.fillStyle=o.split;c.fillText(s,x,y);c.restore()}
  c.restore();return m;
}
/* letters one by one: fn(i,n) gives {dy,rot,fill} */
function letters(c,s,f,size,fn,o={}){
  const m=meas(c,s,f,size,o.ls);let x=(o.x||0)-m.a/2;const base=(o.y||0)+m.u-m.h/2;
  const pos=[...s].map((ch,i)=>{const w=c.measureText(ch).width,p={ch,x:x+w/2,w};x+=w+(o.ls||0);return p});
  const put=(mode)=>pos.forEach((p,i)=>{const q=fn(i,pos.length)||{};c.save();c.translate(p.x,base+(q.dy||0));c.rotate(q.rot||0);if(q.sc)c.scale(q.sc,q.sc);c.textAlign='center';
    if(mode=='ex')for(let k=o.ex||0;k>0;k--){c.strokeStyle=c.fillStyle=o.exc||INK;c.lineWidth=(o.ol||0)*2;if(o.ol)c.strokeText(p.ch,k*(o.exd||[1,1])[0],k*(o.exd||[1,1])[1]);c.fillText(p.ch,k*(o.exd||[1,1])[0],k*(o.exd||[1,1])[1])}
    if(mode=='ol'&&o.ol){c.strokeStyle=o.olc||INK;c.lineWidth=o.ol*2;c.strokeText(p.ch,0,0)}
    if(mode=='fill'){c.fillStyle=q.fill||o.fill||INK;c.fillText(p.ch,0,0)}c.restore()});
  put('ex');put('ol');put('fill');
}
/* text on a circle; a: angle of the middle (-PI/2 = top), inside: reads from below */
function arcText(c,s,f,size,fill,R,a,o={}){
  setFont(c,f,size,o.ls);c.textAlign='center';c.textBaseline='alphabetic';const chars=[...s],ws=chars.map(ch=>c.measureText(ch).width+(o.ls||0));const tot=ws.reduce((x,y)=>x+y,0),dir=o.inside?-1:1;let t=a-dir*tot/2/R;c.fillStyle=fill;
  chars.forEach((ch,i)=>{t+=dir*ws[i]/2/R;c.save();c.translate(Math.cos(t)*R+(o.x||0),Math.sin(t)*R+(o.y||0));c.rotate(t+dir*Math.PI/2);c.letterSpacing='0px';c.fillText(ch,0,0);c.restore();t+=dir*ws[i]/2/R});
}
/* lines fitted to one width, piled up and centred */
function stack(c,lines,f,w,o={}){
  const fs=[].concat(f),fills=[].concat(o.fill||INK),gap=o.gap??4,L=lines.map((s,i)=>{const ff=fs[i%fs.length],m=meas(c,s,ff,100,o.ls);let size=100*w/m.w;if(o.max)size=Math.min(size,o.max);const n=meas(c,s,ff,size,o.ls);return{s,ff,size,h:n.h}});
  let y=-L.reduce((a,l)=>a+l.h,0)/2-gap*(L.length-1)/2+(o.y||0);
  L.forEach((l,i)=>{word(c,l.s,l.ff,l.size,fills[i%fills.length],{...o,x:o.x||0,y:y+l.h/2});y+=l.h+gap});
  return L.reduce((a,l)=>a+l.h,0)+gap*(L.length-1);
}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function block(c,w,h,r,fill,o={}){rr(c,-w/2+(o.x||0),-h/2+(o.y||0),w,h,r);c.fillStyle=fill;c.fill();if(o.line){const p=o.inset??5;rr(c,-w/2+p+(o.x||0),-h/2+p+(o.y||0),w-2*p,h-2*p,Math.max(0,r-p));c.strokeStyle=o.line;c.lineWidth=o.lw||2;c.stroke()}}
function disc(c,r,fill,x=0,y=0){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()}
function ring(c,r,col,lw,x=0,y=0){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function poly(c,pts,fill,stroke,lw){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.lineJoin='round';if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function ngon(n,r,a=0,x=0,y=0){return Array.from({length:n},(_,i)=>[x+Math.cos(a+i/n*TAU)*r,y+Math.sin(a+i/n*TAU)*r])}
function hex(c,r,fill,o={}){const p=ngon(6,r-6,Math.PI/2);poly(c,p,fill,fill,12);if(o.line)poly(c,ngon(6,r-9,Math.PI/2),null,o.line,o.lw||2.5)}
function burst(c,n,R,r,fill){poly(c,Array.from({length:n*2},(_,i)=>{const q=i%2?r:R,t=i/(n*2)*TAU-Math.PI/2;return[Math.cos(t)*q,Math.sin(t)*q]}),fill,fill,3)}
function clipTo(c,fn,paint){c.save();fn();c.clip();paint();c.restore()}
function stripes(c,w,h,step,col,ang=-.6,lw){c.save();c.rotate(ang);c.fillStyle=col;const m=Math.hypot(w,h);for(let x=-m;x<m;x+=step)c.fillRect(x,-m,lw||step/2,2*m);c.restore()}
function line(c,pts,col,lw,close){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();c.strokeStyle=col;c.lineWidth=lw;c.lineJoin=c.lineCap='round';c.stroke()}
function curve(c,d,fill,stroke,lw){const p=new Path2D(d);c.lineJoin=c.lineCap='round';if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke(p)}}
function at(c,x,y,s,fn,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);fn(c);c.restore()}

/* icon, gap, word: laid out together and centred, on a block when bg is given */
function tag(c,q){const m=meas(c,q.t,q.f,q.s,(q.o||{}).ls),iw=(q.iw??40)*(q.is??1),gap=q.gap??9,w=iw+gap+m.w,ol=(q.o||{}).ol||0;
  if(q.bg){block(c,w+2*(q.pad??15),q.h,q.r??q.h/2,q.bg,q.line||{})}
  at(c,-w/2+iw/2,q.iy||0,q.is??1,q.icon);word(c,q.t,q.f,q.s,q.fill,{...(q.o||{}),x:w/2-m.w/2+ol/2,y:q.ty||0})}

/* icons, about 40 units wide, centred on 0,0 */
const I={
  cube(c,a=INK,b=PAPER,d=FOIL){const h=ngon(6,20,Math.PI/2);poly(c,[h[3],h[4],[0,0],h[2]],b,a,2.6);poly(c,[h[2],[0,0],h[0],h[1]],d,a,2.6);poly(c,[h[4],[0,0],h[0],h[5]],a,a,2.6)},
  wire(c,a=INK){const h=ngon(6,20,Math.PI/2);line(c,h,a,3,1);line(c,[h[1],h[3],h[5]],a,3,1);line(c,[h[0],[0,0]],a,3);line(c,[h[2],[0,0]],a,3);line(c,[h[4],[0,0]],a,3)},
  mail(c,a=INK,b=PAPER){block(c,42,30,4,b);rr(c,-21,-15,42,30,4);c.strokeStyle=a;c.lineWidth=3;c.stroke();line(c,[[-19,-12],[0,4],[19,-12]],a,3)},
  bars(c,a=INK,b=a,d=a){[[-15,14,a],[-3,24,b],[9,34,d]].forEach(([x,h,k])=>{rr(c,x-1,17-h,9,h,2);c.fillStyle=k;c.fill()})},
  wave(c,a=INK){[-9,0,9].forEach((y,i)=>curve(c,`M-20 ${y}q5-7 10 0t10 0t10 0t10 0`,null,a,3.4))},
  ghost(c,a=INK,b=PAPER){curve(c,'M-17 18V-3a17 17 0 0 1 34 0V18l-6-5-5.5 5-5.5-5-5.500 5-5.500-5z',b,a,3);disc(c,2.8,a,-6,-4);disc(c,2.8,a,6,-4);c.beginPath();c.ellipse(0,5,2.6,3.4,0,0,TAU);c.fillStyle=a;c.fill()},
  cherry(c,a=RED,b=GREEN){curve(c,'M-10 4C-6-10 2-16 10-19M10 6C10-6 10-12 10-19',null,b,3);curve(c,'M10-19c-9-3-16 1-18 6c8 3 15 0 18-6z',b);disc(c,9.500,a,-11,10);disc(c,9.500,a,10,12);disc(c,2.200,PAPER,-14,7);disc(c,2.200,PAPER,7,9)},
  bowl(c,a=INK,b=RED){curve(c,'M-21-2h42c0 13-8 20-21 20S-21 11-21-2z',b,a,3);curve(c,'M-9-8q-4-5 0-9t0-8M3-8q-4-5 0-9t0-8',null,a,2.800)},
  snake(c,a=GREEN,b=INK){curve(c,'M-24 12c8 0 6-16 15-16s6 16 15 16s7-20 15-20',null,b,12);curve(c,'M-24 12c8 0 6-16 15-16s6 16 15 16s7-20 15-20',null,a,7.500);disc(c,7,b,22,-9);disc(c,5,a,22,-9);disc(c,1.500,b,23,-11)},
  cloud(c,a=PAPER,b=INK){curve(c,'M-14 12h28a9 9 0 0 0 1-18a14 14 0 0 0-26-4a11 11 0 0 0-3 22z',a,b,3)},
  moon(c,a=YEL){curve(c,'M6-18a18 18 0 1 0 12 26A15 15 0 0 1 6-18z',a)},
  sound(c,a=INK){[[-18,8],[-11,20],[-4,34],[3,16],[10,28],[17,10]].forEach(([x,h])=>{rr(c,x-2,-h/2,4,h,2);c.fillStyle=a;c.fill()})},
  bolt(c,a=YEL,b){poly(c,[[4,-20],[-13,4],[-2,4],[-5,20],[13,-5],[2,-5]],a,b||a,2)},
  key(c,a=INK){ring(c,8,a,5,-10,0);line(c,[[-2,0],[19,0],[19,8]],a,5);line(c,[[11,0],[11,6]],a,5)},
  flower(c,a=PINK,b=YEL,n=3){for(let i=0;i<n;i++){c.save();c.rotate(i/n*TAU);c.beginPath();c.ellipse(0,-12,n>4?6:9,12,0,0,TAU);c.fillStyle=a;c.fill();c.restore()}disc(c,6,b)},
  pin(c,a=RED,b=PAPER){curve(c,'M0 20C-12 6-15-1-15-7a15 15 0 0 1 30 0c0 6-3 13-15 27z',a);disc(c,6,b,0,-6)},
  bubble(c,a=INK){curve(c,'M-19-14h38a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4h-20l-10 9v-9h-8a4 4 0 0 1-4-4v-18a4 4 0 0 1 4-4z',a)},
  bell(c,a=INK){curve(c,'M-14 9c4-5 3-10 3-14a11 11 0 0 1 22 0c0 4-1 9 3 14z',a,a,2);disc(c,4,a,0,14)},
  disk(c,a=INK,b=PAPER){[10,0,-10].forEach(y=>{c.beginPath();c.ellipse(0,y,17,6.500,0,0,TAU);c.fillStyle=b;c.fill();c.strokeStyle=a;c.lineWidth=3;c.stroke()})},
  sad(c,a=YEL,b=INK){disc(c,20,a);ring(c,20,b,3);disc(c,2.700,b,-7,-5);disc(c,2.700,b,7,-5);curve(c,'M-8 11a10 10 0 0 1 16 0',null,b,3);curve(c,'M9-1c4 5 4 8 0 9c-4-1-4-4 0-9z',SKY,b,1.500)},
  spiral(c,a=INK,lw=4){c.beginPath();for(let t=0;t<17;t+=.15){const r=1+t*1.12;c.lineTo(Math.cos(t)*r,Math.sin(t)*r)}c.strokeStyle=a;c.lineWidth=lw;c.lineCap='round';c.stroke()},
  lens(c,a=INK){ring(c,12,a,5,-4,-4);line(c,[[6,6],[17,17]],a,6)},
  cross(c,a=INK){ring(c,14,a,3.500);[[0,-21,0,-8],[0,21,0,8],[-21,0,-8,0],[21,0,8,0]].forEach(q=>line(c,[[q[0],q[1]],[q[2],q[3]]],a,3.500));disc(c,2.500,a)},
  gear(c,a=INK,b=PAPER){for(let i=0;i<8;i++){c.save();c.rotate(i/8*TAU);rr(c,-4,-20,8,10,2);c.fillStyle=a;c.fill();c.restore()}disc(c,14,a);disc(c,5.500,b)},
  star(c,a=YEL,b){const p=Array.from({length:10},(_,i)=>{const r=i%2?8.500:20,t=i/10*TAU-Math.PI/2;return[Math.cos(t)*r,Math.sin(t)*r]});poly(c,p,a,b||a,3)},
  note(c,a=INK){c.beginPath();c.ellipse(-8,13,7,5.500,-.3,0,TAU);c.ellipse(12,9,7,5.500,-.3,0,TAU);c.fillStyle=a;c.fill();line(c,[[-2,12],[-2,-15],[18,-19],[18,8]],a,3.500)},
  layers(c,a=INK,b=PAPER){[9,0,-9].forEach((y,i)=>poly(c,[[0,y-9],[20,y],[0,y+9],[-20,y]],[b,FOIL,a][i],a,2.600))},
  quill(c,a=INK){curve(c,'M18-20C2-19-10-8-13 9l-6 11M18-20c1 14-8 26-26 28',a,a,2.600)},
  book(c,a=INK,b=PAPER){curve(c,'M0-12C-6-17-14-17-21-15v28c7-2 15-2 21 3c6-5 14-5 21-3v-28c-7-2-15-2-21 3z',b,a,3);line(c,[[0,-12],[0,15]],a,3)},
  house(c,a=INK,b=PAPER){poly(c,[[0,-19],[20,-1],[14,-1],[14,18],[-14,18],[-14,-1],[-20,-1]],a,a,2.500);rr(c,-4.500,5,9,13,2);c.fillStyle=b;c.fill()},
  cursor(c,a=INK,b=PAPER){poly(c,[[-9,-18],[-9,13],[-1,6],[4,18],[10,15],[5,4],[15,4]],a,b,3)},
  plug(c,a=INK){rr(c,-11,-4,22,14,5);c.fillStyle=a;c.fill();line(c,[[-6,-5],[-6,-16]],a,4);line(c,[[6,-5],[6,-16]],a,4);line(c,[[0,10],[0,20]],a,4)},
  cap(c,a=INK,b=YEL){poly(c,[[0,-14],[23,-3],[0,8],[-23,-3]],a,a,2);curve(c,'M-12 4v9c6 6 18 6 24 0v-9',null,a,4);line(c,[[23,-3],[23,12]],b,3);disc(c,3,b,23,13)},
  eye(c,a=INK,b=PAPER){curve(c,'M-22 0C-12-15 12-15 22 0C12 15-12 15-22 0z',b,a,3);disc(c,7,a);disc(c,2,b,2.500,-2.500)},
  pipe(c,a=INK){curve(c,'M22-13h-7C4-13 6 5-4 5M-19-6v10a8 8 0 0 0 16 0V-6z',a,a,3)},
  reel(c,a=INK,b=PAPER){disc(c,20,a);for(let i=0;i<5;i++)disc(c,4.200,b,Math.cos(i/5*TAU-1.570)*11,Math.sin(i/5*TAU-1.570)*11);disc(c,2.400,b)},
  crystal(c,a=VIO,b=INK){poly(c,[[0,-21],[13,-9],[10,13],[0,21],[-11,11],[-13,-8]],a,b,3);line(c,[[0,-21],[-2,3],[0,21]],b,2);line(c,[[-13,-8],[-2,3],[13,-9]],b,2)},
  box(c,a=ORANGE,b=INK){poly(c,[[-18,-8],[0,-17],[18,-8],[18,10],[0,19],[-18,10]],a,b,3);line(c,[[-18,-8],[0,1],[18,-8]],b,3);line(c,[[0,1],[0,19]],b,3)},
  prompt(c,a=INK){line(c,[[-14,-11],[-2,0],[-14,11]],a,5.500);line(c,[[2,12],[16,12]],a,5.500)},
  no(c,a=RED){ring(c,19,a,6);line(c,[[-13,-13],[13,13]],a,6)},
  camera(c,a=INK,b=PAPER){rr(c,-21,-11,42,28,6);c.fillStyle=a;c.fill();rr(c,-9,-17,18,10,3);c.fill();ring(c,8,b,3.500,0,3);disc(c,2.500,b,14,-5)},
  balloon(c,a=PINK,b=INK){c.beginPath();c.ellipse(0,-6,12,15,0,0,TAU);c.fillStyle=a;c.fill();c.strokeStyle=b;c.lineWidth=3;c.stroke();curve(c,'M0 9l-3 4h6zM0 13q-5 4 0 8',null,b,2.500)},
  bee(c,a=YEL,b=INK){poly(c,ngon(6,9,0,0,0),a,b,2.500);poly(c,ngon(6,9,0,14.500,8.500),a,b,2.500);poly(c,ngon(6,9,0,-14.500,8.500),b,b,2.500);poly(c,ngon(6,9,0,0,-17),b,b,2.500)},
  flow(c,a=INK,b=PAPER){ring(c,6,a,3,-20,0);rr(c,-7,-7,16,14,3);c.strokeStyle=a;c.lineWidth=3;c.stroke();ring(c,6,a,4.500,24,0);line(c,[[-13,0],[-8,0]],a,3);line(c,[[10,0],[17,0]],a,3)},
  tri(c,a=INK,b){poly(c,[[0,-18],[20,16],[-20,16]],b,a,4)}
};

/* perforated or notched blocks */
function stampShape(c,w,h,fill,hole=5){block(c,w,h,1,fill);c.save();c.globalCompositeOperation='destination-out';const n=Math.round(w/(hole*2.700)),m=Math.round(h/(hole*2.700));for(let i=0;i<=n;i++){disc(c,hole,'#000',-w/2+i*w/n,-h/2);disc(c,hole,'#000',-w/2+i*w/n,h/2)}for(let i=0;i<=m;i++){disc(c,hole,'#000',-w/2,-h/2+i*h/m);disc(c,hole,'#000',w/2,-h/2+i*h/m)}c.restore()}
function ticketShape(c,w,h,fill,r=9){block(c,w,h,6,fill);c.save();c.globalCompositeOperation='destination-out';disc(c,r,'#000',-w/2,0);disc(c,r,'#000',w/2,0);c.restore()}
function film(c,w,h,fill,hole){block(c,w,h,4,fill);c.fillStyle=hole;for(let x=-w/2+7;x<w/2-8;x+=13){rr(c,x,-h/2+4,7,6,1.500);c.fill();rr(c,x,h/2-10,7,6,1.500);c.fill()}}
function win(c,w,h,bar,body){block(c,w,h,9,body);clipTo(c,()=>rr(c,-w/2,-h/2,w,h,9),()=>{c.fillStyle=bar;c.fillRect(-w/2,-h/2,w,17)});[RED,YEL,GREEN].forEach((k,i)=>disc(c,3,k,-w/2+11+i*10,-h/2+8.500))}

/* die-cut: white border of b units around whatever art() paints, smooth, without holes */
function dieCut(art,W,H,K,b,paper){
  const mk=()=>{const c=document.createElement('canvas');c.width=W*K;c.height=H*K;return c},A=mk(),a=A.getContext('2d',{willReadFrequently:true});
  a.scale(K,K);a.translate(W/2,H/2);art(a);
  const B=mk(),g=B.getContext('2d',{willReadFrequently:true});
  for(let k=0;k<26;k++){const t=k/26*TAU;g.drawImage(A,Math.cos(t)*b*K,Math.sin(t)*b*K)}g.drawImage(A,0,0);
  /* round the outline off: blur, then cut at half */
  const S=mk(),s=S.getContext('2d',{willReadFrequently:true}),soft=b*.85*K;s.filter=`blur(${soft/2}px)`;s.drawImage(B,0,0);s.filter='none';
  const im=s.getImageData(0,0,W*K,H*K),p=im.data,n=W*K*H*K,w=W*K;const inv=new Uint8Array(n);
  for(let i=0;i<n;i++){const v=(p[i*4+3]/255-.5)*soft*1.300+.5;p[i*4+3]=v<=0?0:v>=1?255:Math.round(v*255)}
  /* what the outside cannot reach is paper too */
  const st=[0,w-1,n-w,n-1];while(st.length){const i=st.pop();if(inv[i]||p[i*4+3]>127)continue;inv[i]=1;const x=i%w;if(x>0)st.push(i-1);if(x<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<n-w)st.push(i+w)}
  const near=(i)=>inv[i]||inv[i-1]||inv[i+1]||inv[i-w]||inv[i+w];
  const q=[parseInt(paper.slice(1,3),16),parseInt(paper.slice(3,5),16),parseInt(paper.slice(5,7),16)];
  for(let i=0;i<n;i++){if(!near(i))p[i*4+3]=255;p[i*4]=q[0];p[i*4+1]=q[1];p[i*4+2]=q[2]}
  s.putImageData(im,0,0);s.drawImage(A,0,0);
  /* trim */
  const d=s.getImageData(0,0,W*K,H*K).data;let x0=w,y0=1e9,x1=0,y1=0,area=0;for(let y=0,i=0;y<H*K;y++)for(let x=0;x<w;x++,i++)if(d[i*4+3]>8){area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return{c:S,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,area:area/K/K};
}
