/** data/models/model_roc.js — Quái Điểu Khổng Lồ Roc (bản thay thế) */
(function(global){
  'use strict';
  const W=96,H=70,DW=168,DH=122;
  const R=Math.round, shade=(h,k)=>'#'+[1,3,5].map(i=>Math.min(255,R(parseInt(h.substr(i,2),16)*k)).toString(16).padStart(2,'0')).join('');
  const tone=h=>({hi:shade(h,1.18),base:h,lo:shade(h,0.68)});
  let CELL,MASK,OUT;
  function px(c,x,y,w,h,col){const a=Math.max(1,R(x)),b=Math.max(1,R(y)),e=Math.min(W-1,R(x)+R(w)),f=Math.min(H-1,R(y)+R(h));if(e>a&&f>b){c.fillStyle=col;c.fillRect(a,b,e-a,f-b);}}
  function ell(c,cx,cy,rx,ry,t){ry=Math.max(1,R(ry));for(let y=-ry;y<=ry;y++){const n=y/ry,s=Math.floor(rx*Math.sqrt(1-n*n));px(c,R(cx)-s,R(cy)+y,s*2+1,1,n<-0.55?t.hi:n>0.5?t.lo:t.base);}}
  function limb(c,x0,y0,x1,y1,w0,w1,t){const n=Math.ceil(Math.hypot(x1-x0,y1-y0))||1;for(let i=0;i<=n;i++){const u=i/n,r=(w0+(w1-w0)*u)/2;ell(c,x0+(x1-x0)*u,y0+(y1-y0)*u,r,r,t);}}
  function tri(c,a,b,d,col){const P=[a,b,d];for(let y=Math.floor(Math.min(a[1],b[1],d[1]));y<=Math.max(a[1],b[1],d[1]);y++){const m=y+0.5,xs=[];P.forEach((p,i)=>{const q=P[(i+1)%3];if((p[1]<=m)!==(q[1]<=m))xs.push(p[0]+(m-p[1])/(q[1]-p[1])*(q[0]-p[0]));});if(xs.length>1)px(c,Math.min(...xs),y,Math.abs(xs[1]-xs[0])||1,1,col);}}
  function ensureLiveBuffers(w,h){if(typeof document==='undefined')return null;if(!CELL)[CELL,MASK,OUT]=[0,1,2].map(()=>document.createElement('canvas'));if(CELL.width!==w||CELL.height!==h)[CELL,MASK,OUT].forEach(x=>{x.width=w;x.height=h;});return{cell:CELL,mask:MASK,out:OUT};}
  const anchor=(x,y)=>({x:R((x/W-0.5)*DW*10)/10,y:R(((y/H-1)*DH+12)*10)/10});
  const set=(x,y,d,u)=>({right:anchor(x,y),left:anchor(W-x,y),down:anchor(W/2,d),up:anchor(W/2,u)});
  function drawFrame(c,dir,pose,pal){if(!c)return;pal=pal||{};const o={baby:!!(pal.isCuteForm||pal.formKey==='juv'),male:pal.gender!=='F',walk:pose==='walk_a'?1:pose==='walk_b'?-1:0,atk:pose==='attack',sleep:pose==='sleep',br:pose==='idle_b'?1:0,glow:{ice:'#8ceeff',lightning:'#fff066',poison:'#66f285',shadow:'#bf73ff'}[pal.elemId]};c.save();c.imageSmoothingEnabled=false;if(dir==='left'){c.translate(W,0);c.scale(-1,1);}if(dir==='left'||dir==='right')side(c,o,pal);else front(c,o,pal,dir==='up');c.restore();}
  const colors=(o,pal)=>({body:tone(pal.base||'#4d3f63'),dark:tone(shade(pal.base||'#4d3f63',0.62)),ruff:tone('#d9d4e4'),gold:tone('#f0aa2c'),tip:o.glow||pal.accent||'#ffc85a'});
  const flying=(o,pal)=>typeof pal.landed==='boolean'?!pal.landed:pal.isFly===true;
  function wing(c,S,E,tips,t,tip){tips.forEach(([x,y],i)=>{tri(c,[S[0]-i*3,S[1]+i],E,[x,y],i%2?t.lo:t.base);limb(c,(x+E[0])/2,(y+E[1])/2,x,y,4,1,t);px(c,x-1,y-1,3,2,tip);});limb(c,S[0],S[1],E[0],E[1],9,6,t);}
  function foot(c,x,y,fx,fy,p){limb(c,x,y,(x+fx)/2,(y+fy)/2,9,6,p.body);limb(c,(x+fx)/2,(y+fy)/2,fx,fy,5,4,p.gold);px(c,fx-4,fy,10,2,p.gold.base);[-5,0,6].forEach(d=>px(c,fx+d,fy+1,2,2,'#1d1424'));}
  function tuck(c, x, y, thigh, shin) {
    ell(c, x, y + 2, 5, 4, thigh); limb(c, x, y + 3, x - 4, y + 12, 6, 3, shin);
    px(c, x - 6, y + 12, 5, 2, shin.lo || shin.deep); [-6, -3].forEach(d => px(c, x + d, y + 14, 1, 2, '#1d1424'));
  }
  function side(c,o,pal){const p=colors(o,pal),fly=flying(o,pal),by=(o.sleep?54:fly?36:43)+o.br,up=o.walk>0,s=o.baby?0.55:1;
    const tips=k=>[0,1,2,3,4].map(i=>fly?(up?[10+i*9+k,4+i*3]:[10+i*9+k,66-i*2]):[9+i*5+k,by-6+i*4]);
    if(fly)wing(c,[58,by-5],[48,up?by-24:by+6],tips(10),p.dark,p.tip);
    if(fly)tuck(c,54,by+8,p.dark,tone('#a8731c'));
    else if(!o.sleep)foot(c,52,by+6,56-o.walk*7,65-(o.walk<0?4:0),{body:p.dark,gold:tone('#a8731c')});
    [-6,0,6].forEach((d,i)=>{tri(c,[34,by-2],[34,by+6],[12+i*3,by+d+6],i%2?p.body.base:p.dark.base);px(c,12+i*3,by+d+5,4,2,p.tip);});
    ell(c,46,by,18,13*(o.baby?0.85:1),p.body);ell(c,55,by+2,10,11,p.body);
    if(fly){tuck(c,45,by+9,p.body,p.gold);}else if(!o.sleep)foot(c,43,by+8,46+o.walk*7,65-(o.walk>0?4:0),p);
    const hx=o.atk?74:o.sleep?68:70,hy=o.sleep?by-2:by-(o.atk?13:20);
    limb(c,57,by-5,hx,hy+2,14,10,p.body);[0,1,2,3].forEach(i=>tri(c,[52+i*4,by-9],[62+i*3,by-8],[50+i*5,by+2+(i%2)*3],p.ruff.base));
    [0,1,2].forEach(i=>tri(c,[hx-2,hy-4],[hx+2,hy-6],[hx-(14-i*3)*s,hy-(6+i*5)*s],i%2?p.tip:p.dark.base));
    ell(c,hx,hy,8,7,p.body);const j=o.atk?6:0;if(j)px(c,hx+6,hy+1,8,j,'#4a1424');
    tri(c,[hx+5,hy-4],[hx+17,hy+1],[hx+5,hy+2],p.gold.base);tri(c,[hx+14,hy-1],[hx+17,hy+1],[hx+14,hy+6],p.gold.lo);tri(c,[hx+5,hy+1+j],[hx+12,hy+2+j],[hx+5,hy+5+j],p.gold.lo);
    if(o.sleep)px(c,hx+1,hy-1,4,1,'#140c18');else{px(c,hx+1,hy-2,3,3,p.tip);px(c,hx+2,hy-1,1,2,'#140c18');px(c,hx,hy-3,6,1,p.dark.lo);}
    wing(c,[52,by-4],[fly?40:38,fly?(up?by-26:by+2):by-(o.sleep?7:15)],tips(0),p.dark,p.tip);}
  function front(c,o,pal,back){const p=colors(o,pal),fly=flying(o,pal),by=(o.sleep?52:fly?36:43)+o.br,up=o.walk>0,s=o.baby?0.75:1;
    [-1,1].forEach(d=>{const X=v=>48+d*v*s;wing(c,[X(10),by-5],[X(fly?24:23),fly?(up?by-24:by+2):by-17],[0,1,2,3].map(i=>fly?[X(46-i*8),up?by-24+i*7:by+16+i*4]:[X(31-i*4),by-3+i*7]),p.dark,p.tip);});
    if(!o.sleep)[-1,1].forEach(d=>foot(c,48+d*9,by+5,48+d*10,fly?by+19:65-(o.walk===d?4:0),p));
    ell(c,48,by,15*s,14*s,p.body);const hy=by-(back?20:16)+(o.atk?3:0);limb(c,48,by-5,48,hy,13,11,p.body);
    [-9,-4,1,6].forEach(d=>tri(c,[48+d-2,by-9],[48+d+5,by-9],[49+d,by+(d===-4||d===1?5:1)],p.ruff.base));
    [-1,0,1].forEach(d=>tri(c,[48+d*4-2,hy-5],[48+d*4+2,hy-5],[48+d*9,hy-(d?12:16)*s],d?p.dark.base:p.tip));ell(c,48,hy,9,8,p.body);
    if(back){[-7,0,7].forEach(d=>{tri(c,[44,by+8],[52,by+8],[48+d+o.walk*3,by+22],d?p.dark.base:p.body.base);px(c,47+d+o.walk*3,by+20,3,2,p.tip);});return;}
    [-6,4].forEach(d=>{px(c,48+d,hy-3,3,o.sleep?1:3,o.sleep?'#140c18':p.tip);px(c,49+d,hy-2,1,2,'#140c18');});
    if(o.atk)px(c,44,hy+4,9,6,'#4a1424');tri(c,[43,hy],[54,hy],[48.5,hy+(o.atk?6:10)],p.gold.base);px(c,48,hy+2,1,5,p.gold.hi);}
  global.CUSTOM_CREATURE_MODELS=global.CUSTOM_CREATURE_MODELS||{};
  global.CUSTOM_CREATURE_MODELS.roc={id:'roc',name:'Quái Điểu Khổng Lồ Roc',version:'2.5D-HD-v2',frameW:W,frameH:H,displayW:DW,displayH:DH,weightClass:'heavy',limbCount:2,isFly:true,touchRadius:62,headOverlayRatio:0.46,tailOverlayRatio:0.36,isAquatic:false,headAnchor:set(70,22,21,18),spineAnchor:set(45,37,37,40),saddleAnchor:set(45,37,37,40),mouthAnchor:set(84,23,31,12),muzzleAnchor:set(84,23,31,12),ensureLiveBuffers,drawFrame};
})(typeof window!=='undefined'?window:globalThis);
