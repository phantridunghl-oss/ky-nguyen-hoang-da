/** data/models/model_kirin.js — Kỳ Lân Lôi Hỏa Kirin (bản thay thế) */
(function(global){
  'use strict';
  const W=76,H=60,DW=114,DH=90;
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
  const colors=(o,pal)=>({hide:tone(pal.base||'#1f8f84'),far:tone(shade(pal.base||'#1f8f84',0.66)),belly:tone('#efe2b4'),gold:tone('#f4c542'),mane:tone(pal.accent||'#f0602c'),spark:o.glow||'#fff27a'});
  function flame(c,x,y,tx,ty,w,p){tri(c,[x-w,y],[x+w,y+w],[tx,ty],p.mane.base);tri(c,[x-w/2,y+1],[x+w/2,y+w/2],[(x+tx)/2,(y+ty)/2],p.gold.base);}
  function leg(c,x,y,dx,up,t,p){limb(c,x,y,x+dx,55-up,8,4,t);px(c,x+dx-2,55-up,6,3,p.gold.base);px(c,x+dx-2,57-up,6,1,p.gold.lo);flame(c,x+dx-2,52-up,x+dx-8,48-up,2,p);}
  function antler(c,x,y,d,s,p){limb(c,x,y,x+d*5*s,y-9*s,3,2,p.gold);limb(c,x+d*3*s,y-5*s,x+d*10*s,y-7*s,2,1,p.gold);limb(c,x+d*5*s,y-9*s,x+d*3*s,y-14*s,2,1,p.gold);}
  function side(c,o,pal){const p=colors(o,pal),by=(o.sleep?48:36)+o.br,up=v=>o.walk===v?4:0,w=o.walk*3,s=o.baby?0.5:o.male?1:0.75;
    if(!o.sleep){leg(c,27,by+3,w+2,up(1),p.far,p);leg(c,45,by+3,-w+3,up(-1),p.far,p);}
    [[4,by-14],[3,by-4],[7,by+7]].forEach(([x,y],i)=>flame(c,21,by-4+i*2,x,y+w,4,p));
    ell(c,29,by,11,8,p.hide);ell(c,42,by,11,9,p.hide);ell(c,37,by+5,11,3,p.belly);
    [27,32,37,42].forEach((x,i)=>{px(c,x,by-3+(i%2)*2,3,1,p.gold.base);px(c,x+1,by-2+(i%2)*2,1,1,p.gold.base);});
    if(!o.sleep){leg(c,25,by+3,-w,up(-1),p.hide,p);leg(c,44,by+3,w,up(1),p.hide,p);}else{ell(c,27,55,8,3,p.hide);ell(c,50,55,9,3,p.hide);}
    const hx=o.atk?61:57,hy=o.sleep?by-2:by-(o.atk?12:18);
    [0,1,2,3].forEach(i=>{const u=i/4,x=46+(hx-50)*u,y=by-7+(hy-by+6)*u;flame(c,x,y,x-11,y-3+w/2,3,p);});
    limb(c,46,by-2,hx-1,hy+2,11,7,p.hide);limb(c,50,by,hx+1,hy+4,4,3,p.belly);
    antler(c,hx+1,hy-4,-0.4,s,{gold:tone('#b8892a')});ell(c,hx,hy,6,5,p.hide);
    const j=o.atk?4:0;if(j)px(c,hx+4,hy+1,8,j,'#5a1220');px(c,hx+3,hy-2,10,4,p.hide.base);px(c,hx+3,hy-2,9,1,p.hide.hi);limb(c,hx+2,hy+3+j,hx+10,hy+3+j,3,2,p.belly);
    limb(c,hx+11,hy,hx+13,hy+7,1,1,p.gold);antler(c,hx-2,hy-4,-1,s,p);
    if(o.sleep)px(c,hx+1,hy-1,3,1,'#0c2420');else{px(c,hx+1,hy-2,3,2,p.spark);px(c,hx+3,hy-2,1,2,'#0c2420');}
    if(o.atk){ell(c,69,hy+3,3,3,tone(p.spark));px(c,68,hy-3,1,4,p.spark);px(c,72,hy+5,1,4,p.spark);}}
  function front(c,o,pal,back){const p=colors(o,pal),by=(o.sleep?46:36)+o.br,s=o.baby?0.6:1;
    if(!o.sleep)[-1,1].forEach(d=>leg(c,38+d*7,by+3,d,o.walk===d?4:0,p.hide,p));
    ell(c,38,by,12*s,11*s,p.hide);const hy=by-(back?19:14)+(o.atk?3:0);
    [-1,1].forEach(d=>[0,1,2].forEach(i=>flame(c,38+d*4,hy+i*5,38+d*(15-i)*s,hy-2+i*6,3,p)));
    limb(c,38,by-4,38,hy,9,8,p.hide);if(!back)ell(c,38,by+2,5,7,p.belly);
    [-1,1].forEach(d=>antler(c,38+d*4,hy-4,d,o.male?s:s*0.75,p));ell(c,38,hy,7,6,p.hide);
    if(back){[0,6,12].forEach(d=>px(c,37,by-6+d,3,3,p.gold.base));[-6,0,6].forEach(d=>flame(c,38,by+7,38+d+o.walk*4,by+20,3,p));return;}
    [-5,3].forEach(d=>{px(c,38+d,hy-2,3,o.sleep?1:2,o.sleep?'#0c2420':p.spark);});ell(c,38,hy+4,4,3,p.belly);px(c,36,hy+3,1,1,'#0c2420');px(c,40,hy+3,1,1,'#0c2420');
    [-1,1].forEach(d=>limb(c,38+d*3,hy+3,38+d*9,hy+8,1,1,p.gold));if(o.atk){ell(c,38,hy+10,4,4,tone(p.spark));}}
  global.CUSTOM_CREATURE_MODELS=global.CUSTOM_CREATURE_MODELS||{};
  global.CUSTOM_CREATURE_MODELS.kirin={id:'kirin',name:'Kỳ Lân Lôi Hỏa Kirin',version:'2.5D-HD-v2',frameW:W,frameH:H,displayW:DW,displayH:DH,weightClass:'medium',limbCount:4,isFly:false,touchRadius:48,headOverlayRatio:0.46,tailOverlayRatio:0.35,isAquatic:false,headAnchor:set(57,18,18,18),spineAnchor:set(36,32,32,34),saddleAnchor:set(36,32,32,34),mouthAnchor:set(70,21,27,13),muzzleAnchor:set(70,21,27,13),ensureLiveBuffers,drawFrame};
})(typeof window!=='undefined'?window:globalThis);
