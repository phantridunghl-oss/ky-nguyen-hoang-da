/** data/models/model_griffin.js — Điểu Sư Griffin (bản thay thế) */
(function(global){
  'use strict';
  const W=80,H=60,DW=120,DH=90;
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
  const colors=(o,pal)=>({lion:tone(pal.base||'#b9853f'),far:tone(shade(pal.base||'#b9853f',0.68)),head:tone('#f1ead8'),wing:tone('#6e4a2c'),tip:o.glow||pal.accent||'#f4e6c0',beak:tone('#f0b02c')});
  // cánh: cánh tay + lông bay rẽ quạt
  function wing(c,sx,sy,ex,ey,tips,p,far){const t=far?tone(shade(p.wing.base,0.7)):p.wing;tips.forEach(([x,y],i)=>{tri(c,[sx-i*4,sy+2],[ex,ey],[x,y],i%2?t.lo:t.base);limb(c,(x+ex)/2,(y+ey)/2,x,y,3,1,i<2&&!far?tone(p.tip):t);});limb(c,sx,sy,ex,ey,6,4,far?t:tone('#8d6238'));}
  function paw(c,x,y,fx,fy,t){ell(c,x,y,6,7,t);limb(c,x,y+3,fx,fy,7,4,t);ell(c,fx+1,fy+1,4,2,t);}
  function talon(c,x,y,fx,fy,p){limb(c,x,y,(x+fx)/2,(y+fy)/2,8,5,p.lion);limb(c,(x+fx)/2,(y+fy)/2,fx,fy,4,4,p.beak);px(c,fx-2,fy,7,2,p.beak.base);[-3,2,5].forEach(d=>px(c,fx+d,fy+1,1,2,'#2a1c10'));}
  function tuck(c, x, y, thigh, shin) {
    ell(c, x, y + 2, 5, 4, thigh); limb(c, x, y + 3, x - 4, y + 12, 6, 3, shin);
    px(c, x - 6, y + 12, 5, 2, shin.lo || shin.deep); [-6, -3].forEach(d => px(c, x + d, y + 14, 1, 2, '#2a1c10'));
  }
  function side(c,o,pal){const p=colors(o,pal),fly=typeof pal.landed==='boolean'?!pal.landed:pal.isFly===true,by=(o.sleep?46:fly?32:37)+o.br,w=o.walk,s=o.baby?0.6:1;
    const tips=(dx,dy)=>fly?[0,1,2,3].map(i=>[dx+8+i*8,w>0?dy+4+i*2:dy+44-i*2]):[0,1,2,3].map(i=>[dx+6+i*5,by-9+i*5]);
    if(fly)wing(c,50,by-4,40,w>0?by-20:by+4,tips(8,-2),p,true);
    if(fly){tuck(c,37,by+4,p.far,p.far);tuck(c,56,by+5,p.far,tone('#a8731c'));}
    else if(!o.sleep){paw(c,34,by+4,40-o.walk*5,55-(o.walk<0?3:0),p.far);talon(c,54,by+3,60-o.walk*5,55-(o.walk>0?3:0),p);}
    limb(c,26,by,13,by-6,4,3,p.lion);limb(c,13,by-6,11,by-14,3,3,p.lion);ell(c,11,by-16,3,4,p.wing);
    ell(c,33,by,12,9,p.lion);ell(c,44,by,12,9,p.lion);ell(c,52,by-1,10,11*(o.baby?0.85:1),p.head);
    if(fly){tuck(c,31,by+4,p.lion,p.lion);tuck(c,50,by+6,p.lion,p.beak);}
    else if(!o.sleep){paw(c,29,by+3,33+o.walk*5,56-(o.walk>0?4:0),p.lion);talon(c,49,by+4,53+o.walk*5,55-(o.walk<0?4:0),p);}else{ell(c,34,55,8,3,p.lion);ell(c,56,55,8,3,p.beak);}
    const hx=o.atk?64:o.sleep?63:60,hy=o.sleep?by+3:by-(o.atk?11:17);
    limb(c,52,by-4,hx,hy+2,12,9,p.head);
    tri(c,[hx-4,hy-3],[hx+1,hy-5],[hx-10*s,hy-11*s],p.head.lo);ell(c,hx,hy,7,6,p.head);
    const j=o.atk?4:0;if(j)px(c,hx+5,hy+1,7,j,'#5a1c1c');
    tri(c,[hx+4,hy-3],[hx+14,hy+1],[hx+4,hy+2],p.beak.base);px(c,hx+12,hy,2,4,p.beak.lo);tri(c,[hx+4,hy+1+j],[hx+10,hy+2+j],[hx+4,hy+4+j],p.beak.lo);
    if(o.sleep)px(c,hx+1,hy-1,3,1,'#2a1c10');else{px(c,hx+1,hy-2,3,3,'#f8c020');px(c,hx+2,hy-1,1,2,'#140c06');px(c,hx,hy-3,5,1,'#6e4a2c');}
    wing(c,47,by-3,o.sleep?36:fly?34:38,fly?(w>0?by-22:by+2):by-(o.sleep?6:13),tips(0,0),p,false);}
  function front(c,o,pal,back){const p=colors(o,pal),fly=typeof pal.landed==='boolean'?!pal.landed:pal.isFly===true,by=(o.sleep?44:fly?32:37)+o.br,s=o.baby?0.75:1;
    [-1,1].forEach(d=>{const X=v=>40+d*v*s;wing(c,X(8),by-4,X(fly?20:19),fly?(o.walk>0?by-22:by+2):by-14,
      [0,1,2,3].map(i=>fly?[X(38-i*6),o.walk>0?by-20+i*6:by+14+i*3]:[X(25-i*3),by-2+i*6]),p,false);});
    if(!o.sleep)[-1,1].forEach(d=>talon(c,40+d*8,by+4,40+d*9,fly?by+17:55-(o.walk===d?4:0),p));
    ell(c,40,by,12*s,11*s,back?p.lion:p.head);
    const hy=by-(back?16:13)+(o.atk?3:0);limb(c,40,by-4,40,hy,11,9,p.head);
    [-1,1].forEach(d=>tri(c,[40+d*3,hy-4],[40+d*7,hy-1],[40+d*10*s,hy-10*s],p.head.lo));ell(c,40,hy,8,7,p.head);
    if(back){limb(c,40,by+6,40+o.walk*5,by+17,4,3,p.lion);ell(c,40+o.walk*5,by+18,3,3,p.wing);return;}
    [-5,3].forEach(d=>{px(c,40+d,hy-3,3,o.sleep?1:3,o.sleep?'#2a1c10':'#f8c020');px(c,41+d,hy-2,1,2,'#140c06');});
    if(o.atk)px(c,37,hy+4,7,5,'#5a1c1c');tri(c,[36,hy],[45,hy],[40.5,hy+(o.atk?6:9)],p.beak.base);px(c,40,hy+2,1,5,p.beak.hi);}
  global.CUSTOM_CREATURE_MODELS=global.CUSTOM_CREATURE_MODELS||{};
  global.CUSTOM_CREATURE_MODELS.griffin={id:'griffin',name:'Điểu Sư Griffin',version:'2.5D-HD-v2',frameW:W,frameH:H,displayW:DW,displayH:DH,weightClass:'medium',limbCount:4,isFly:true,touchRadius:52,headOverlayRatio:0.44,tailOverlayRatio:0.34,isAquatic:false,headAnchor:set(61,20,19,17),spineAnchor:set(39,30,30,33),saddleAnchor:set(39,30,30,33),mouthAnchor:set(72,21,26,12),muzzleAnchor:set(72,21,26,12),ensureLiveBuffers,drawFrame};
})(typeof window!=='undefined'?window:globalThis);
