/* NaqaCut | panoramic split | transparent HTML Canvas 2D motion.
   Time is in seconds. All artwork and movement generated locally.
   scene(canvas, {gold}) : white scissors by default, gold ones for Pro. */
(function (global) {
'use strict';
const period=6.4, TAU=2*Math.PI, W=960, H=360;
const {sin,cos,pow,abs,exp,sqrt,min,max,PI}=Math;
const clamp=v=>max(0,min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t<.5?8*t**4:1-8*(1-t)**4}
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function createSurface(w,h,k) {
 const el=document.createElement('canvas');el.width=Math.round(w*k);el.height=Math.round(h*k);
 const ctx=el.getContext('2d');ctx.scale(k,k);return ctx;
}
function scene(canvas, opts) {
 const gold=!!(opts&&opts.gold);
 const metalStops=gold?['#fff8d9','#ffc669','#fcffeb','#c3eaff','#a9baf7']:['#ffffff','#dfe6f7','#ffffff','#c3eaff','#a9baf7'];
 const ringStops=gold?['#fffde4','#ffd899','#ffae47','#fff1ba']:['#ffffff','#e8eeff','#b4c2ea','#ffffff'];
 const warm=gold?'#ffc275':'#cfe3ff', pivot=gold?'#ffe9a8':'#f3f6ff', spark=gold?'#fff8dd':'#ffffff';
 const output=canvas.getContext('2d',{alpha:true});
 let c=output;
 function stops(g,cs){cs.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(cs.length-1),v));return g}
 const linear=(a,b,x,y,...cs)=>stops(c.createLinearGradient(a,b,x,y),cs);
 const vertical=(y,h,...cs)=>linear(0,y,0,y+h,...cs);
 const disk=(x,y,r,...cs)=>stops(c.createRadialGradient(x,y,0,x,y,r),cs);
 function area(x,y,w,h,col) { c.fillStyle=col;c.fillRect(x,y,w,h) }
 function rounded(x,y,w,h,r){
  c.beginPath();
  if(c.roundRect){c.roundRect(x,y,w,h,r);return}
  const [a,b,d,e]=Array.isArray(r)?r.map(v=>max(0,v)):[r,r,r,r];
  c.moveTo(x+a,y);c.arcTo(x+w,y,x+w,y+h,b);c.arcTo(x+w,y+h,x,y+h,d);c.arcTo(x,y+h,x,y,e);c.arcTo(x,y,x+w,y,a);c.closePath();
 }
 function paint(fill,stroke,width=1) {if(fill){c.fillStyle=fill;c.fill()} if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 function box(x,y,w,h,r,col,s,b){rounded(x,y,w,h,r);paint(col,s,b)}
 function oval(x,y,w,h,col,s,b){c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);paint(col,s,b)}
 function stroke(x,y,i,j,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(i,j);paint(null,col,w)}
 function shape(d,col,s,w){const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
 function glow(x,y,r,h,col,op=1) {
  if(op<=.001||r<=0||h<=0)return;
  c.save();c.translate(x,y);c.scale(r,h);c.globalAlpha*=clamp(op);
  area(-1,-1,2,2,disk(0,0,1,col,[.36,col+'82'],col+'00'));c.restore();
 }
 function star(x,y,r,col,alpha=1,rot=0){
  if(alpha<.005||r<.04)return;
  c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha*=clamp(alpha);glow(0,0,r*2,r*2,col,.42);
  c.scale(r*.87,r);shape('M0 -1 Q.07 -.086 .91 0 Q.07 .086 0 1 Q-.07 .086 -.91 0 Q-.07 -.086 0 -1',col);
  c.restore();
 }
 const K=2, cw=124, ch=220, fw=620;
 const base=createSurface(fw,ch,K),frame=createSurface(fw,ch,K);
 // Build a continuous miniature dusk landscape in a single coordinate system.
 function drawDusk(){
  c=base;const rng=seed(6482);
  area(0,0,620,220,vertical(0,153,'#080e35',[.32,'#252c75'],[.62,'#7358bb'],[.84,'#ee83ab'],'#ffbe9f'));
  glow(72,82,183,130,'#0097cb',.83);glow(196,85,163,78,'#4b7cfa',.76);
  glow(468,120,244,123,'#ff7799',.71);glow(421,114,102,91,'#ffa478',.88);
  glow(601,80,98,115,'#652fde',.57);
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<214;i++){
   let x=rng()*620,y=rng()**1.35*100;
   c.globalAlpha=(.22+.77*rng())*(1-y/112);oval(x,y,.18+rng()*.72,.25+rng()*.48,'#e1f9ff')
  } c.restore();
  // Fine translucent curtains of light cross the sky.
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<60;i++){
   const v=i/60;
   c.beginPath();c.moveTo(-15,74-v*56);c.bezierCurveTo(100,113-v*123,187,-6-v*46,326,27-v*42);
   paint(null,linear(0,0,290,0,'#3dbcd300','#22eadb13','#06f4ed1a','#8f6df800'),1.3);
  }
  shape('M-35 42 C106 141 175 -22 352 31 C186 -17 97 152 -35 42',linear(0,0,351,0,'#29dce601','#27f3de77','#8fbaff7a','#c197ff00'));
  shape('M76 90 C234 52 134 -25 377 -5 Q279 -38 214 5 C169 33 144 72 76 90',linear(72,90,279,-23,'#a9e4ff00','#32d8fb6b','#58aaff03'));
  shape('M219 87 C339 25 349 82 489 1 C409 76 296 44 219 87',linear(234,62,494,6,'#ddabff00','#ff7fce87','#c577ff00'));
  shape('M420 69 C544 42 558 -24 688 35 Q605 9 559 42 Q505 68 420 69',linear(432,66,623,38,'#ffb9dd00','#ec74cd44','#cf7cff02'));
  c.restore();
  glow(431,88,92,89,'#ff9767',.85);glow(431,88,50,50,'#ffdd73',.86);
  oval(431,88,29,29,vertical(59,58,'#fffef4','#ffe896','#ff9978'));
  shape('M314 104l46 -2 24 -4 16 2 30 2-61 3zM454 90l21 -3 17 -6 12 3 49 2zM193 95l42 -5 26 2 26 1-39 3z','#ffd6d374');
  // Three overlapping mountain ranges with facets lit by the sun.
  shape('M0 106 L55 68 100 108 161 85 190 99 238 83 283 113 330 92 350 100 367 91 418 124 461 106 478 109 551 73 620 90 V146 H0Z',
     linear(45,84,521,106,'#386bba','#796aca','#cb81cc','#fb9a97','#b177bf'));
  shape('M198 105 237 83 228 94 273 115 239 110M301 119 330 92 327 101 353 112 332 108 M365 93 412 120 385 114','#ffdbe95c');
  shape('M0 78 53 103 86 97 119 114 164 81 174 87 194 66 221 89 237 99 271 111 286 122 337 111 401 133 448 130 498 104 536 110 582 86 620 73 V144H0Z',linear(0,124,540,97,'#1b3579','#2758a6','#7253ab','#b268b4','#633d97'));
  shape('M194 66l6 16 23 22 -15 -6 -11 -11 -6 8 -11 -4 4 -12zM164 81l10 6 -9 4 -7 8 -7 4z',linear(177,63,186,110,'#ffe9ed','#8cacf8c4','#88b0f300'));
  shape('M194 66l27 23 16 10 43 20 -47 -7 -14 -11 -20 -15z','#ffabdd9c');
  shape('M0 92 24 85 60 62 81 76 105 92 163 123 198 126 226 132 288 138 401 137 462 123 503 115 530 99 568 59 601 78 620 89 V151 H0Z',
     linear(0,100,618,132,'#0a194b','#164288','#404296','#76409d','#36206d'));
  shape('M60 62l21 14 24 16 58 31 -63 -19 -44 -29 -16 4z','#72cbff73');
  shape('M568 59l-23 43 9 -6 -46 26 -46 1 41 -8 27 -16z','#ee96ea80');
  shape('M568 59l33 19 -5 14 -21 -20 -5 7 -8 -8z','#b599ff8a');
  area(0,137,620,83,vertical(137,83,'#df91c5','#574ab1','#28347a','#091b43'));
  glow(117,171,204,81,'#006ddd',.63);glow(419,138,114,77,'#ffbf8e',.76);
  glow(557,159,155,83,'#982dba',.66);
  for(let i=0;i<156;i++){
   let x=rng()*640-15,y=137+rng()*84;
   box(x,y,rng()*31+.6,.45+rng()*.9,.5,['#fcf3ff41','#100e483f','#c38aff36','#6ee4ff4d'][i%4])
  }
  shape('M0 88 33 117 58 116 99 136 164 147 235 154 168 159 86 157 57 168 0 167Z',vertical(105,67,'#101b4f','#102353','#11204b'));
  shape('M620 89 588 112 574 111 540 138 506 142 483 147 543 152 586 153 620 167Z',vertical(91,66,'#17113d','#27154f'));
  const fir=(x,y,h,col)=>{
   c.save();c.translate(x,y);c.scale(h*.01,h*.01);
   shape('M0 -100 -11 -64 -6 -67 -19 -39 -11 -43 -24 -10 -4 -15 -4 12H4V-15 L23 -10 12 -42 19 -39 6 -67 11 -64Z',col);c.restore()
  }
  for(let i=0;i<65;i++){
    let x=rng()*148;fir(x,122+x*.17,(rng()*34+4)*(1-x/175),'#0e1e4e');
    let j=rng()*106;fir(620-j,130+j*.18,(rng()*29+4)*(1-j/159),'#251649');
  }
  shape('M0 136 L49 170 78 173 90 184 177 198 215 220 H0Z M620 143 L577 174 558 177 524 197 487 201 457 220 H620Z',vertical(133,87,'#0c1241','#050c2d'));
  for(let i=0;i<44;i++){
    let x=rng()*93;fir(x,149+x*.49,(rng()*61+11)*(1-x/125),'#071433');
    x=rng()*104;fir(620-x,158+x*.48,(rng()*65+10)*(1-x/145),'#100d33');
  }
  c=output;
 }
 drawDusk();


 function landscape(phase){
  c=frame; c.drawImage(base.canvas,0,0,fw,ch);
  const rng=seed(868);
  c.save();c.globalCompositeOperation='screen';
  glow(171+30*cos(phase),61+6*sin(phase),132,46,'#23deff',.23+.08*sin(phase));
  glow(427,83,86,75,'#ff9f7b',.2+.11*cos(phase*2));
  for(let i=0;i<17;i++){
   const x=12+rng()*596,y=11+rng()*47,a=clamp(.28+.6*sin(phase*2+i*2.41));
   star(x,y,(2+rng()*3.9)*a,'#d6fcff',a);
  }
  for(let i=0;i<39;i++){
   let y=137+i*1.72,x=430+(4+i*.48)*sin(i*2.613+sin(phase*3)*.37+cos(phase+i*.3)*.34),r=2+rng()*16;
   c.globalAlpha=(1-i/41)*(.57+.41*sin(i*3.21+phase*4));
   box(x-r,y,r*2,.86+rng()*1.06,1,'#fff49c');
  }
  for(let i=0;i<14;i++){
   let y=146+55*rng(),x=108+437*rng()+6*sin(phase+i);
   c.globalAlpha=.19+.15*cos(3*phase+i);box(x,y,4+14*rng(),.95,.55,'#74f5ff');
  }
  c.restore();
  // Sail and reflection become visible as the middle story lifts out.
  c.save();c.translate(310+9*sin(phase-.53),170+1.2*sin(phase*3));
  c.rotate(.036*sin(phase*3+.2));
  oval(0,6,22,1.45,'#15143d96');oval(-1,8,13,1,'#09123260');
  shape('M-20 -2 Q-2 .3 21 -3 L14 4 H-14 Z M-1 0V-49L1 -48V0Z','#100e34');
  shape('M-2 -46Q-20 -26 -18 -9L-2 -5Z',vertical(-46,41,'#ffffff','#ffddae'));
  shape('M2 -40 L20 -9 2 -5Z',linear(2,-25,21,-27,'#ffb177','#fff8db'));
  shape('M0 -49L12 -46 0 -43Z','#ff5c94');stroke(-17,-1,19,-2,'#ffbe8e',1);
  for(let i=0;i<9;i++){let x=sin(i*53+phase*3)*3;c.globalAlpha=(1-i/9)*.27;box(x-13+i,10+i*2,29-i*2,1,.5,'#fff4c4')}
  c.restore();
  for(let i=0;i<3;i++) {
   const x=282+15*cos(phase+i*.2)+i*16, y=61-i*6+sin(phase+i)*3;
   const w=6-i*.8, b=sin(5*phase+i)*1.65;
   c.beginPath();c.moveTo(x-w,y-2+b);c.quadraticCurveTo(x-2,y-2,x,y+1);
   c.quadraticCurveTo(x+1,y-2,x+w,y-3+b);
   paint(null,'#171340',1.46);
  }
  c=output;
 }
 const cuts=[1.22,1.73,2.24,2.75];
 const colors=['#46e7ff','#6ac7ff','#a3a0ff','#cb93ff','#fe9cde'];
 function aura(t,phase,open){
  const y=184;
  c.save();c.globalCompositeOperation='screen';
  glow(272,y-5,259,185,'#008fee',.25+.08*open);
  glow(675,y+12,270,186,'#813cea',.3+.08*open);
  glow(475,y+12,306,155,'#3a4fc9',.22);
  // A receding pair of film leaders makes the cutting path clear at icon scale.
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(W,0);c.scale(-1,1)}
   let col=side?'#bc85ff':'#48daff';
   c.globalAlpha=.97-.62*open;
   let g=linear(6,0,188,0,col+'00',col+'76',col+'bc');
   for(const yy of [115,249]){
    stroke(2,yy,205,yy,g,1.3);
    for(let i=0;i<=12;i++){let x=(i*18+36*(1-t/period))%234-20;
     box(x,yy===115?yy+6:yy-10,9,4.4,1.4,g)}
   }
   for(let i=0;i<=3;i++){
    let x=(i*66+66*(1-t/period))%264-51;
    box(x,132,59,100,9,linear(0,0,195,0,col+'00',col+'17',col+'45'),linear(8,0,195,0,col+'00',col+'42'),.95);
   }
   glow(145,180,127,97,col,.15);c.restore();
  }
  const rng=seed(618);
  for(let i=0;i<63;i++){
   let x=23+rng()*912,y=20+rng()*320;
   x+=5*cos(phase+i*5);y+=8*sin(phase+i);
   const a=(.48+.43*sin(phase*2+i*2.62))*(1-smooth(0,50,15-min(y,360-y)));
   c.globalAlpha=a;let r=.56+rng()*1.27;
   oval(x,y,r,r,i%2?'#7bd5ff':'#d7bfff');
  }
  c.globalAlpha=1;
  star(107,89,9,'#9aebff',.6+.38*cos(2*phase),.04);
  star(873,229,9,'#ffdf96',.56+.44*sin(phase*3),-.08);
  star(742,56,6,'#c197ff',.42+.4*cos(phase*2+.6));
  c.restore();
 }
 function startButton(t,p){
  if(p<.002)return;
  const phase=t*TAU/period;
  c.save();c.translate(310,107);c.globalAlpha*=p;
  const k=(.68+.32*p)*(1+.039*sin(2*phase));
  c.scale(k,k);
  glow(0,10,62,53,'#0d0d3b',.5);
  oval(0,0,38.5,38.5,vertical(-37,74,'#f7f9ff68','#a5a0f942','#0b123566'),
    linear(-34,-31,30,41,'#ffffff','#a0f6ff9f','#ffffff4f','#ffecff'),1.9);
  oval(0,0,34,34,vertical(-35,70,'#14285750','#14113a7c'),'#fff6',.74);
  shape('M-9 -16 Q-12 -17 -12 -12 V12 Q-12 17 -7.7 15.5 L16 2.8 Q20 0 16 -3Z','#ffffff');
  c.restore();
  c.save();c.globalAlpha*=p;
  const v=t>4.8?t-period:t,progress=smooth(-.69,1.18,v);
  const x=28+564*progress;
  box(28,196,564,3.6,2,'#e5e3ff51');
  if(progress>.0005)box(28,196,564*progress,3.6,2,linear(28,194,592,194,'#5cf3ff','#9aaaff','#f89dfa'));
  glow(x,198,17,16,'#92f6ff',.82);oval(x,198,5,5,'white');
  c.restore()
 }
 function seam(t,idx) {
  const x=170+(4-idx)*cw,u=t-cuts[idx];
  if(u<-.22||u>.68)return;
  const m=smooth(.02,.29,u),p=1-smooth(.25,.55,u), col=idx%2?'#60e8ff':'#cb95ff';
  const a=smooth(-.22,-.01,u)*p;
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=a;
  const yy=m*229+68;const tilt=8*(1-m);
  
  if(u<.07){c.globalAlpha*=1-smooth(.01,.07,u);stroke(x,74,x,288,col+'aa',1.2)}
  c.globalAlpha=a;
  if(m>.002){
   c.save();c.translate(x,yy);c.transform(1,0,-tilt/140,1,0,0);
   const L=max(0,yy-69);
   area(-17,-L,34,L,linear(-17,0,17,0,col+'00',col+'8d',col+'00'));
   stroke(0,-L,0,0,col,5.6);stroke(0,-L,0,0,'white',2.6);
   c.restore()
  }
  glow(x,yy,67,42,col,.79);glow(x,yy,130,4,col,.72);
  star(x,yy,18*m+12,'#ffffff',1,PI/12);
  const rng=seed(671+idx);
  for(let i=0;i<19;i++){
    const h=rng(),age=clamp((u-h*.24)/.36),k=(rng()-.5)*2;
    const sx=x+age*k*60,sy=78+h*218-30*age+rng()*12;
    c.globalAlpha=a*sin(PI*age);const r=.99+rng()*1.26;
    oval(sx,sy,r,r,i%3?'#ccfbff':'#ffdd94')
  }
  c.restore();
 }


 function cutter(t){
  if(t<.79||t>3.47)return;
  let a=smooth(.79,1.12,t)*(1-smooth(2.99,3.45,t)),x=666+74*(1-ease(.76,1.18,t))-48*ease(3,3.42,t),y=62;
  let angle=-.26,closed=.0;
  for(let i=0;i<cuts.length;i++){
   const u=t-cuts[i];
   const close=smooth(-.035,.104,u)*(1-smooth(.13,.34,u));
   const bounce=smooth(-.1,.12,u)*(1-smooth(.12,.33,u));
   closed+=close; y+=17*bounce;
   if(i===3)break;
   const hop=ease(.10,.493,u);x-=cw*hop;
   y-=10*sin(PI*hop);angle+=.45*sin(hop*PI)
  }
  y+=16*(1-a);
  c.save();c.translate(x,y);c.scale(a*(.98+.107*closed),a*(.98+.107*closed));c.rotate(angle*(1-closed));
  glow(0,0,56,49,'#2f235e',.75);glow(0,0,39,39,warm,.36+.19*closed);
  c.lineJoin='round';
  for(const s of [1,-1]){
   c.save();c.scale(s,1);c.rotate(-(.435-.348*closed));
   const metal=linear(-6,-31,7,32,...metalStops);
   shape('M-8 -15 Q-2 -10 -2 -4 L-2 36 Q5 32 4 11 L3 -3 Q2 -12 -4 -17Z',metal,'#382962c7',1.05);
   shape('M-1 2 L-1 33 L.4 29 L.9 4Z','#ffffff');
   oval(-9.25,-24,8.5,9.75,'#30234a', '#251b4c99',7.9);
   oval(-9.25,-24,8.5,9.75,'#2a295378',linear(-11,-33,3,-15,...ringStops),5.1);
   c.restore()
  }
  oval(0,0,6.7,6.7,pivot,'#3720489e',1.15);oval(0,0,2.94,2.94,'#30325a');
  star(1,1,16,spark,closed*.96,.24);c.restore();
 }
 function motion(t,i,phase){
  const z=i-2,d=abs(z),t0=cuts[min(3,4-i)]+.247,age=t-t0;
  const on=1-ease(4.92+.062*d,5.74+.071*d,t);
  const v=smooth(0,.61,age),k=clamp(age/.77),u=(1+2.68*(k-1)**3+1.68*(k-1)**2)*on;
  const part=v*on;
  const kick=sin(PI*clamp(age/.47))*on;
  const factor=(1+.06*part-.044*d*part+.027*kick);
  let x=480+z*cw+z*31.5*u;
  let y=183+(9*d*d-19)*part+(-10+2*d)*kick+part*2.7*sin(phase*2+.95*i);
  return {x,y,skew:(.032*z)*part,sx:factor*(1-.021*d*part),sy:factor,
   angle:z*.071*u+.009*sin(phase*2+.74*i)*part,part,light:max(0,1-abs(age-.19)/.32)*on};
 }
 function glass(t,i,m,phase,play){
  const {x,y,sx,sy,angle,part,skew,light}=m;
  const left=i>0?smooth(cuts[4-i]+.195,cuts[4-i]+.51,t)*(1-smooth(5.46,5.87,t)):1;
  const right=i<4?smooth(cuts[3-i]+.195,cuts[3-i]+.51,t)*(1-smooth(5.46,5.87,t)):1;
  const corners=[23*left,23*right,23*right,23*left];
  const col=colors[i];
  c.save();c.translate(x,y);c.rotate(angle);c.transform(sx,skew*.21,0,sy,0,0);c.translate(-cw/2,-ch/2);
  if(part>.002) {
   c.save();c.globalAlpha*=part;
   // Faceted dark bottom edge, a fine inner reflection and a moving softbox.
   box(0,4,cw,220,corners,linear(0,0,122,0,'#0d0e2a','#555192','#151540'),col+'71',1.2);
   c.restore()
  }
  c.save();
  const bleed=clamp(1-part*3)*.03;
  rounded(-bleed,0,cw+2*bleed,ch,corners);c.clip();
  c.translate(-cw*i,0);
  c.drawImage(frame.canvas,0,0,620,220);
  startButton(t,play);
  c.translate(cw*i,0);
  if(part>0){
   c.save();c.globalAlpha=part;
   area(0,0,cw,ch,vertical(0,220,'#0c0f415c',[.24,'#0d194600'],[.68,'#0f0b2900'],'#0506256d'));
   area(0,0,cw,ch,linear(0,0,cw,0,col+'6c',[.12,col+'0d'],[.30,col+'00'],[.87,col+'03'],col+'54'));
   const progress=clamp((t-3.38-(4-i)*.31)/.31);
   box(14,14,96,3.5,3,'#eef5ff57');
   if(progress>.005)box(110-96*progress,14,96*progress,3.5,3,'#fdffff');
   if(progress>0&&progress<1){glow(110-96*progress,15.5,11,9,'#e9f8ff',.97)}
   c.restore();
  }
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.92;
  let u=smooth(3.42+.184*(4-i),4.12+.184*(4-i),t),r=237-359*u;
  area(-2,0,128,220,linear(r-35,0,r+64,21,'#ffffff00',[.49,'#e0f9ff35'],[.50,'#ffffff03'],[.69,'#ffffff11'],'#ffffff00'));
  area(-2,0,128,220,vertical(0,22,'#fff4','#fff0'));
  c.restore();
  c.restore();
  // Restrict the glass outline to the outside of the unsplit panorama.
  c.save();c.beginPath();c.rect(left>.001?-9:0,-8,cw+(left>.001?9:0)+(right>.001?9:0),244);c.clip();
  const rim=vertical(0,ch,'#eafaff','#c3d7ffaa',col+'84','#ffffffaa',col);
  box(left>.001?.68:-3,.7,cw+(right>.001?-.68:3)+(left>.001?-.68:3),ch-1.4,corners,null,rim,1.6);
  c.globalAlpha=.38;
  box(left>.001?3.3:-4,3.3,cw+(right>.001?-3.3:4)+(left>.001?-3.3:4),ch-6.6,corners,null,rim,1.05);c.restore();
  if(part>.005) {
   const l=(t-3.41-(4-i)*.31);
   const glint=exp(-l*l*47)*part;
   star(109,14,13.3*glint,'#edfdff',glint,.16);
   if(i%2===0)star(13,214,6.4*part,'#c4f5ff',part*(.45+.43*sin(3*phase+i)),.1);
  }
  c.restore();
 }
 function draw(time){
  const t=((time%period)+period)%period, phase=TAU*t/period;
  c=output;c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';
  const open=smooth(1.3,3.21,t)*(1-smooth(4.91,5.91,t));
  const play=1-smooth(.65,1.14,t)+smooth(5.79,6.25,t);
  landscape(phase);aura(t,phase,open);
  const ms=Array.from({length:5},(_,i)=>motion(t,i,phase));
  for(const i of [0,4,1,3,2]){
    const {x,y,part,angle}=ms[i];
    c.save();c.translate(x,y);c.rotate(angle);
    glow(0,105,110,51,'#060729',.93);glow(0,-98,116,60,colors[i],.19);
    if(part>.01)glow(0,0,119,155,colors[i],part*.34);
    c.restore();
  }
  for(const i of [0,4,1,3,2])glass(t,i,ms[i],phase,play);
  for(let i=0;i<cuts.length;i++)seam(t,i);
  cutter(t);
  const join=smooth(5.46,5.83,t)*(1-smooth(5.83,6.22,t));
  if(join>.002) {
    c.save();c.globalCompositeOperation='screen';glow(480,74,335,26,'#64e4ff',.53*join);
    glow(480,293,335,22,'#ac88ff',.45*join);
    star(480,73,12*join,'#f2fdff',join);c.restore()
  }
 }
 return {draw,period};
}
global.NaqaCut={scene,period,width:W,height:H};
})(window);
