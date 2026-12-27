/** data/models/model_therizinosaurus.js — Therizinosaurus (bản thay thế) */
(function(global){
  'use strict';
  const W=76,H=64,DW=114,DH=96;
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
  function drawFrame(c,dir,pose,pal){if(!c)return;pal=pal||{};const o={baby:!!(pal.isCuteForm||pal.formKey==='juv'),male:pal.gender!=='F',walk:pose==='walk_a'?1:pose==='walk_b'?-1:0,atk:pose==='attack',sleep:pose==='sleep'||pose==='ko_down',br:pose==='idle_b'?1:0,glow:{ice:'#8ceeff',lightning:'#fff066',poison:'#66f285',shadow:'#bf73ff'}[pal.elemId]};c.save();c.imageSmoothingEnabled=false;if(dir==='left'){c.translate(W,0);c.scale(-1,1);}if(dir==='left'||dir==='right')side(c,o,pal);else front(c,o,pal,dir==='up');c.restore();}
  const colors=(o,pal)=>({down:tone(pal.base||pal.body||'#6b5138'),far:tone(shade(pal.base||pal.body||'#6b5138',0.65)),skin:tone('#8f9a6a'),cream:tone('#d9c9a0'),claw:o.glow||'#f2ead6'});
  function claws(c,x,y,dx,p){[0,1,2].forEach(i=>{limb(c,x,y+i*2,x+dx,y+i*4-1,3,2,tone(p.claw));limb(c,x+dx,y+i*4-1,x+dx+3,y+i*4+5,2,1,tone(p.claw));});}
  function leg(c,x,y,fx,up,t){ell(c,x,y,7,8,t);limb(c,x,y+3,fx,60-up,9,5,t);px(c,fx-2,60-up,9,3,t.lo);[2,5].forEach(d=>px(c,fx+d,62-up,2,1,'#2a2014'));}
  function side(c,o,pal){const p=colors(o,pal),by=(o.sleep?52:38)+o.br,w=o.walk,s=o.baby?0.6:1;
    if(!o.sleep){leg(c,37,by+4,39-w*6,w<0?3:0,p.far);limb(c,44,by-4,52,by+3,6,4,p.far);claws(c,52,by+2,6*s,p);}
    limb(c,26,by,8,by+7+w,13*s,3,p.down);ell(c,33,by,14,12*s,p.down);ell(c,43,by-3,10,11*s,p.down);ell(c,41,by+5,9,6*s,p.cream);
    [14,20,26,32,38].forEach((x,i)=>tri(c,[x,by-6+(i<2?5:0)],[x+6,by-8+(i<2?4:0)],[x-2,by-13+(i<2?7:0)],p.down.lo));
    if(!o.sleep)leg(c,30,by+4,30+w*6,w>0?3:0,p.down);
    const hx=o.atk?58:54,hy=o.sleep?by-3:by-(o.atk?20:25);
    limb(c,47,by-7,hx-1,hy+1,10*s,5,p.down);limb(c,50,by-4,hx,hy+3,4,2,p.cream);
    ell(c,hx+1,hy,5,4,p.skin);const j=o.atk?3:0;if(j)px(c,hx+4,hy+1,7,j,'#5a1c1c');px(c,hx+4,hy-1,7,3,p.skin.base);tri(c,[hx+10,hy-1],[hx+14,hy+1],[hx+10,hy+3],p.cream.base);px(c,hx+2,hy+2+j,9,2,p.skin.lo);
    [0,3,6].forEach(d=>tri(c,[hx-2+d/2,hy-3],[hx+1+d/2,hy-4],[hx-7+d,hy-9*s],p.down.lo));
    if(o.sleep)px(c,hx+2,hy-1,3,1,'#140c06');else{px(c,hx+2,hy-2,2,2,'#ffd23a');px(c,hx+3,hy-2,1,2,'#140c06');}
    const ex=o.atk?59:52,ey=o.atk?by-12:by+1;limb(c,44,by-3,ex,ey,7,5,p.down);claws(c,ex,ey,(o.atk?9:7)*s,p);}
  function front(c,o,pal,back){const p=colors(o,pal),by=(o.sleep?50:37)+o.br,s=o.baby?0.65:1,hy=by-(back?26:23)+(o.atk?4:0);
    const arms=()=>[-1,1].forEach(d=>{const x=38+d*(o.atk?21:17)*s,y=o.atk?by-9:by+5;limb(c,38+d*9,by-7,x,y,7,5,p.down);[-3,0,3].forEach(k=>limb(c,x+k,y+1,x+k*1.6+d*2,y+12*s,2,1,tone(p.claw)));});
    if(!o.sleep)[-1,1].forEach(d=>leg(c,38+d*8,by+4,38+d*9-2,o.walk===d?3:0,p.down));
    if(back)arms();ell(c,38,by,13*s,13*s,p.down);if(!back)ell(c,38,by+3,8*s,9*s,p.cream);
    limb(c,38,by-7,38,hy,9*s,6,p.down);[-1,0,1].forEach(d=>tri(c,[36+d*3,hy-3],[40+d*3,hy-3],[38+d*8,hy-10*s],p.down.lo));ell(c,38,hy,6,5,p.skin);
    if(back){limb(c,38,by+4,38+o.walk*5,by+20,10,3,p.down);[-6,0,6].forEach(d=>tri(c,[36,by+d],[40,by+d],[38,by+d-7],p.down.lo));return;}
    [-4,3].forEach(d=>px(c,38+d,hy-2,2,o.sleep?1:2,o.sleep?'#140c06':'#ffd23a'));tri(c,[35,hy+1],[42,hy+1],[38.5,hy+(o.atk?9:6)],p.cream.base);if(o.atk)px(c,37,hy+3,3,3,'#5a1c1c');arms();}
  // Therizinosaurus được game gọi theo frameName và drawLive
  function drawLive(ctx,tf,pal,_s,_m,flash){tf=tf||{};const b=ensureLiveBuffers(W,H);if(!b)return;const c=b.cell.getContext('2d'),m=b.mask.getContext('2d'),out=b.out.getContext('2d');
    const g=(tf.organic&&tf.organic.gait)||{},l=(g.limbs||tf.limbs||[])[0],ly=(l&&l.y)||0;
    const f=(tf.isKO||tf.isCorpse)?'ko_down':tf.isAttacking?'attack':Math.abs(ly)>0.3?(ly>0?'walk_a':'walk_b'):'idle_a';
    c.clearRect(0,0,W,H);drawFrame(c,tf.dir||'right',f,Object.assign({},pal,tf.isBaby?{isCuteForm:true}:null));
    const tint=col=>{m.globalCompositeOperation='source-over';m.clearRect(0,0,W,H);m.drawImage(b.cell,0,0);m.globalCompositeOperation='source-in';m.fillStyle=col;m.fillRect(0,0,W,H);};
    out.clearRect(0,0,W,H);tint((pal&&pal.outline)||'#17120c');[[-1,0],[1,0],[0,-1],[0,1]].forEach(([x,y])=>out.drawImage(b.mask,x,y));out.drawImage(b.cell,0,0);
    const a=typeof flash==='number'?flash:tf.hitFlashAlpha||0;if(a>0.01){tint('rgba(255,255,255,'+Math.min(1,a)+')');out.drawImage(b.mask,0,0);}
    const w=tf.drawW||DW,h=tf.drawH||DH;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(b.out,tf.drawX!=null?tf.drawX:-w/2,tf.drawY!=null?tf.drawY:-h+12,w,h);ctx.restore();}
  global.CUSTOM_CREATURE_MODELS=global.CUSTOM_CREATURE_MODELS||{};
  global.CUSTOM_CREATURE_MODELS.therizinosaurus={id:'therizinosaurus',name:'Therizinosaurus',version:'2.5D-HD-v2',frameW:W,frameH:H,displayW:DW,displayH:DH,habitat:'land',weightClass:'heavy',limbCount:2,touchRadius:52,headOverlayRatio:0.46,tailOverlayRatio:0.34,frames:['idle_a','idle_b','walk_a','walk_b','attack','ko_down'],drawLive,isAquatic:false,headAnchor:set(56,13,18,14),spineAnchor:set(33,31,30,34),saddleAnchor:set(33,31,30,34),mouthAnchor:set(64,15,23,10),muzzleAnchor:set(64,15,23,10),ensureLiveBuffers,drawFrame};
})(typeof window!=='undefined'?window:globalThis);
