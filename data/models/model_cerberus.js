/** data/models/model_cerberus.js — Chó Địa Ngục Ba Đầu Cerberus (bản thay thế) */
(function(global){
  'use strict';
  const W=86,H=60,DW=138,DH=96;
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
  const colors=(o,pal)=>({fur:tone(pal.base||'#4a2830'),far:tone(shade(pal.base||'#4a2830',0.65)),fire:o.glow||pal.accent||'#ff6a24'});
  function leg(c,x,y,dx,up,t){limb(c,x,y,x+dx,55-up,11,7,t);ell(c,x+dx+2,56-up,5,2,t);[1,4,6].forEach(d=>px(c,x+dx+d,57-up,1,2,'#f0e0c8'));}
  function flame(c,x,y,h,f){tri(c,[x-3,y],[x+3,y],[x-3,y-h],f);tri(c,[x-1,y],[x+2,y],[x-1,y-h/2],'#ffe070');}
  function headSide(c,x,y,o,t,f){const s=o.baby?0.75:1,j=o.atk?4:0;
    tri(c,[x-5*s,y-3],[x-1,y-5],[x-6*s,y-12*s],t.lo);ell(c,x,y,7*s,6*s,t);
    px(c,x+3,y-2,9*s,4,t.base);px(c,x+3,y-3,7*s,1,t.hi);px(c,x+11*s,y-2,2,2,'#140a0c');
    if(j){px(c,x+3,y+2,9*s,j,f);px(c,x+9*s,y+2,1,2,'#fff');}
    limb(c,x+1,y+3+j,x+9*s,y+3+j,3,2,t);px(c,x+7*s,y+2,1,2,'#fff');
    tri(c,[x-2,y-4],[x+3,y-4],[x-1,y-11*s],t.base);
    if(o.sleep)px(c,x+1,y-2,3,1,'#140a0c');else{px(c,x+1,y-3,3,2,f);px(c,x+3,y-3,1,2,'#fff2a0');}}
  function side(c,o,pal){const {fur,far,fire}=colors(o,pal),d=o.sleep?11:0,by=34+d+o.br,up=v=>o.walk===v?3:0,w=o.walk*3,s=o.baby?0.85:1;
    if(!o.sleep){leg(c,32,by+4,w+3,up(1),far);leg(c,54,by+4,-w+4,up(-1),far);}
    headSide(c,60,by-17,o,far,fire);
    limb(c,26,by-2,14,by-8+w,6,4,fur);flame(c,13,by-8+w,10*s,fire);
    ell(c,35,by+1,13*s,9*s,fur);ell(c,49,by,14*s,12*s,fur);
    [0,1,2,3].forEach(i=>flame(c,30+i*7,by-8-(i>1?2:0),(o.male?8:5)*s,fire));
    headSide(c,70,by+3,o,far,fire);
    limb(c,54,by-2,65,by-9,13,9,fur);
    if(!o.sleep){leg(c,28,by+4,-w,up(-1),fur);leg(c,50,by+4,w,up(1),fur);}else{ell(c,30,55,8,3,fur);ell(c,60,55,9,3,fur);}
    headSide(c,68,by-9,o,fur,fire);
    limb(c,58,by-4,62,by+2,4,4,tone('#2a2a34'));px(c,59,by-1,2,2,'#d8c070');}
  function front(c,o,pal,back){const {fur,far,fire}=colors(o,pal),by=(o.sleep?44:35)+o.br,s=o.baby?0.8:1;
    const head=(x,y,t)=>{[-1,1].forEach(d=>tri(c,[x+d*2,y-4],[x+d*7*s,y-3],[x+d*7*s,y-11*s],t.lo));ell(c,x,y,7*s,6*s,t);if(back)return;
      [-4,2].forEach(d=>px(c,x+d,y-2,3,o.sleep?1:2,o.sleep?'#140a0c':fire));ell(c,x,y+3,4*s,3*s,t);px(c,x-1,y+1,3,2,'#140a0c');
      if(o.atk){px(c,x-3,y+4,7,4,fire);px(c,x-3,y+4,1,2,'#fff');px(c,x+3,y+4,1,2,'#fff');}};
    const legs=()=>[-1,1].forEach(d=>{const u=o.walk===d?3:0;limb(c,43+d*10,by+2,43+d*11,55-u,9,6,fur);ell(c,43+d*11,56-u,5,2,fur);[-3,0,3].forEach(k=>px(c,43+d*11+k,57-u,1,2,'#f0e0c8'));});
    const heads=()=>{head(43-16*s,by-9,far);head(43+16*s,by-9,far);limb(c,43,by-4,43,by-16,13,10,fur);head(43,by-17+(o.atk?3:0),fur);};
    if(back){heads();legs();ell(c,43,by,15*s,13*s,fur);[0,7,13].forEach((d,i)=>flame(c,43,by-6+d,(9-i)*s,fire));flame(c,43+o.walk*5,57,11,fire);}
    else{legs();ell(c,43,by,14*s,12*s,fur);ell(c,43,by+4,7*s,7*s,far);heads();}}
  global.CUSTOM_CREATURE_MODELS=global.CUSTOM_CREATURE_MODELS||{};
  global.CUSTOM_CREATURE_MODELS.cerberus={id:'cerberus',name:'Chó Địa Ngục Ba Đầu Cerberus',version:'2.5D-HD-v2',frameW:W,frameH:H,displayW:DW,displayH:DH,weightClass:'heavy',limbCount:4,isFly:false,touchRadius:54,headOverlayRatio:0.48,tailOverlayRatio:0.34,isAquatic:false,headAnchor:set(69,24,18,15),spineAnchor:set(41,28,28,33),saddleAnchor:set(41,28,28,33),mouthAnchor:set(80,27,34,11),muzzleAnchor:set(80,27,34,11),ensureLiveBuffers,drawFrame};
})(typeof window!=='undefined'?window:globalThis);
