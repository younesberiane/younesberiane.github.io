/* His pixel initials (the GitHub avatar) as bare metal: solid blocks and their double-line shadow, no white border */
const LOGO=["██╗   ██╗   ██████╗    ","╚██╗ ██╔╝   ██╔══██╗   "," ╚████╔╝    ██████╔╝   ","  ╚██╔╝     ██╔══██╗   ","   ██║   ██╗██████╔╝██╗","   ╚═╝   ╚═╝╚═════╝ ╚═╝"];
function logoCanvas(px){
  const CW=15,CH=28,D=2.6,w=LOGO[0].length*CW,h=LOGO.length*CH,k=px/w,c=document.createElement('canvas');c.width=Math.ceil(px);c.height=Math.ceil(h*k);const g=c.getContext('2d');g.scale(k,k);g.fillStyle=g.strokeStyle=FOIL;g.lineWidth=2.7;g.lineJoin='round';
  const P={'═':(x,y,X,Y,cx,cy)=>[[x,cy-D,X,cy-D],[x,cy+D,X,cy+D]],'║':(x,y,X,Y,cx,cy)=>[[cx-D,y,cx-D,Y],[cx+D,y,cx+D,Y]],'╗':(x,y,X,Y,cx,cy)=>[[x,cy-D,cx+D,cy-D,cx+D,Y],[x,cy+D,cx-D,cy+D,cx-D,Y]],'╔':(x,y,X,Y,cx,cy)=>[[X,cy-D,cx-D,cy-D,cx-D,Y],[X,cy+D,cx+D,cy+D,cx+D,Y]],'╝':(x,y,X,Y,cx,cy)=>[[x,cy+D,cx+D,cy+D,cx+D,y],[x,cy-D,cx-D,cy-D,cx-D,y]],'╚':(x,y,X,Y,cx,cy)=>[[X,cy+D,cx-D,cy+D,cx-D,y],[X,cy-D,cx+D,cy-D,cx+D,y]]};
  LOGO.forEach((l,r)=>[...l].forEach((ch,i)=>{const x=i*CW,y=r*CH;if(ch==='█')g.fillRect(x-.3,y-.3,CW+.6,CH+.6);else if(P[ch])P[ch](x,y,x+CW,y+CH,x+CW/2,y+CH/2).forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.stroke()})}));
  return c;
}
