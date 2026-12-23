/* eslint-disable */
// @ts-nocheck
/* The hero: four giant words that hold, get drawn on and walk past while you scroll, ending in the lockup.
   Ported from the typographic site; the markup lives in components/home/hero.tsx. */
import D from "./data.json";
import { Ink, mkSk, curly, clamp, win, lerp, eo, ei, eio } from "./ink";

export function startHero(root) {
const $=(s)=>root.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fam=getComputedStyle(document.documentElement).getPropertyValue('--font-archivo').trim()||'Archivo';
const FONT='800 semi-expanded 100px Geneva, '+fam;
const ctx=document.createElement('canvas').getContext('2d');
let capR=.73,fa=1.2,fd=.35;
function metrics(){
  ctx.font=FONT;const H=ctx.measureText('H');
  if(H.actualBoundingBoxAscent)capR=H.actualBoundingBoxAscent/100;
  if(H.fontBoundingBoxAscent){fa=H.fontBoundingBoxAscent/100;fd=H.fontBoundingBoxDescent/100}
}
class Word{
  constructor(text,parent){
    this.text=text;ctx.font=FONT;
    this.adv=[...text].map(c=>ctx.measureText(c).width/100);
    this.em=this.adv.reduce((a,b)=>a+b,0);
    this.el=document.createElement('div');this.el.className='word';
    this.row=document.createElement('div');this.row.className='row';
    this.ls=[...text].map(c=>{const s=document.createElement('span');s.className='ltr';s.textContent=c;this.row.appendChild(s);return s});
    this.el.appendChild(this.row);parent.appendChild(this.el);
    {const sp=this.ls;sp.forEach(s=>{s.style.position='static';s.style.display='inline-block';s.style.fontSize='100px'});
     const ws=sp.map(s=>s.getBoundingClientRect().width/100);
     sp.forEach(s=>{s.style.position='';s.style.display='';s.style.fontSize=''});
     if(ws.every(w=>w>0)){this.adv=ws;this.em=ws.reduce((a,b)=>a+b,0)}}
    this.sk=[];this.pos={cx:0,cy:0,rot:0,dx:0};
  }
  layout(size){
    this.size=size;const cap=capR*size,pad=cap*.05;this.cap=cap;this.pad=pad;
    this.W=this.em*size;this.H=cap+pad*2;
    for(const e of [this.el,this.row]){e.style.width=this.W+'px';e.style.height=this.H+'px'}
    let x=0;this.lx=[];this.lw=[];
    this.ls.forEach((s,k)=>{const w=this.adv[k]*size;s.style.left=x+'px';s.style.top=(pad+cap-fa*size)+'px';s.style.lineHeight=((fa+fd)*size)+'px';s.style.fontSize=size+'px';this.lx.push(x);this.lw.push(w);x+=w});
  }
  place(cx,cy,rot){this.pos.cx=cx;this.pos.cy=cy;this.pos.rot=rot||0;this.apply()}
  apply(){const p=this.pos;this.el.style.transform=`translate(${p.cx}px,${p.cy}px) rotate(${p.rot}deg) translate(${-this.W/2+p.dx}px,${-this.H/2}px)`}
  letters(u,uo,step,dur){
    const n=this.ls.length,off=this.cap*1.15;
    this.ls.forEach((s,k)=>{
      const qi=eo(win(u-k*step,0,dur)),qo=ei(win(uo-k*step*.8,0,dur*.8));
      s.style.transform=`translateY(${((1-qi)*off-qo*off).toFixed(1)}px)`;
    });
  }
  cx(k){return this.lx[k]+this.lw[k]/2}
  show(v){this.el.style.display=v?'':'none'}
}

/* ---------- hero ---------- */
const scenes=$('.wph-scenes'),hero=root,lockinfo=$('.wph-info');
const WORDS=['WORLD','PEACE','GOES','PUBLIC'];
const CAPS=['(1) one planet, no spare','(2) a bird with opinions, not a logo','(3) a verb. keep moving','(4) arms up. we agree on that much'];
const L=2.2,LS=4*L,TOTAL=LS+2.0,SPEED=TOTAL/9.5; /* plays by itself, about 9.5 seconds */
let VW=0,VH=0,port=false,S=[],LK=null,tau=0,tauT=0,t0=performance.now(),lastScene=-9;

function build(){
  scenes.innerHTML='';S=[];
  VW=innerWidth;VH=innerHeight;port=VW/VH<.8;
  
  WORDS.forEach((t,i)=>{
    const w=new Word(t,scenes);
    const target=port?VH*.9:VW*.92;
    let size=target/w.em;
    const capMax=[.64,.5,.5,.5][i];
    if(!port){size=Math.min(size,VH*capMax/capR);if(i<2)size=Math.min(size,VW*.6/w.em)}else size=Math.min(size,VW*[.56,.46,.54,.46][i]/capR);
    w.layout(size);
    const sc={w,i,sk:[]};
    const rot=port?-90:0;
    w.place(port?VW*[.5,.64,.46,.64][i]:(i===0?VW*2/3:i===1?VW/3:i===2?VW/2:VW-w.W/2-VW*.04),port?VH/2:VH*[.52,.63,.45,.63][i],rot);
    const top=w.pad,bot=w.pad+w.cap,b=Math.max(w.cap,w.W*(port?.2:.19));
    if(i===0){const s=mkSk(D.globe,w.el,b*1.0);s.put(w.cx(1),top+w.cap*.5);s.kind='globe';sc.sk.push(s)}
    if(i===1){const s=mkSk(D.t_dove,w.el,b*.95);s.put(w.cx(2),top+w.cap*.02,'b');s.kind='dove';sc.sk.push(s)}
    if(i===2){
      const R=Math.max(10,b*.085),len=w.W*1.16;
      const s=mkSk(curly(9,R,len),w.el,len+R*2.6,false,3.4);
      s.put(w.W*.5+R*0,bot+R*1.9+w.cap*.03);s.kind='line';sc.sk.push(s);
    }
    if(i===3){
      const hh=b*.62;
      const a=mkSk(D.duoA,w.el,hh*D.duoA.w/D.duoA.h);a.put(w.cx(2),top+w.cap*.02,'b');a.kind='pup';a.ph=0;
      const c2=mkSk(D.duoB,w.el,hh*D.duoB.w/D.duoB.h);c2.put(w.cx(5),top+w.cap*.02,'b');c2.kind='pup';c2.ph=1.6;
      sc.sk.push(a,c2);
    }
    S.push(sc);
  });
  /* lockup */
  const LKw=WORDS.map(t=>new Word(t,scenes));
  const maxEm=Math.max(...LKw.map(w=>w.em));
  let size,gap,left0,colX,topY;
  if(!port){
    size=Math.min(VH*.185/capR,VW*.43/maxEm);
  }else{
    size=Math.min(VW*.62/maxEm,VH*.1/capR);
  }
  LKw.forEach(w=>w.layout(size));
  const cap=LKw[0].cap,rowH=LKw[0].H;
  gap=cap*(port?.42:.2);
  const totalH=4*cap+3*gap;
  left0=port?VW*.07:VW*.055;
  topY=port?(VH*.5-totalH/2-VH*.14):(VH-totalH)/2+VH*.02;
  LKw.forEach((w,r)=>w.place(left0+w.W/2,topY+r*(cap+gap)+cap/2+w.pad,0));
  const maxW=Math.max(...LKw.map(w=>w.W));
  colX=left0+maxW+(port?VW*.04:VW*.035);
  const sw=port?VW-colX-VW*.05:Math.min(cap*1.5,VW*.16);
  const sk=[];
  const cy=r=>topY+r*(cap+gap)+cap/2+LKw[0].pad;
  const sGlobe=mkSk(D.globe,scenes,Math.min(sw,cap*1.15));sGlobe.put(colX+Math.min(sw,cap*1.15)/2,cy(0));sGlobe.kind='globe';
  const sDove=mkSk(D.t_dove,scenes,Math.min(sw,cap*1.25));sDove.put(colX+Math.min(sw,cap*1.25)/2,cy(1));sDove.kind='dove';
  const sLine=mkSk(curly(3,cap*.13,Math.min(sw,cap*1.5)-cap*.4),scenes,Math.min(sw,cap*1.5),false,3.2);sLine.put(colX+Math.min(sw,cap*1.5)/2,cy(2));sLine.kind='line';
  const pw=Math.min(sw,cap*.95);const sPup=mkSk(D.duo,scenes,pw);sPup.put(colX+pw/2,cy(3));sPup.kind='pup2';
  LK={words:LKw,sk:[sGlobe,sDove,sLine,sPup],cap};
  /* info text */
  const li=lockinfo;
  if(!port){const lx=colX+Math.min(sw,cap*1.6)+VW*.045;li.style.left=lx+'px';li.classList.add('fl');const fpx=parseFloat(getComputedStyle(li.querySelector('.lead')).fontSize);const cap0=topY+LKw[0].pad;li.style.top=(cap0-fpx*.2)+'px';li.style.height=(totalH+fpx*.47)+'px';li.style.width=Math.max(220,VW-lx-VW*.05)+'px';li.style.right='auto';li.style.bottom='auto'}
  else{li.classList.remove('fl');li.style.height='auto';li.style.left=left0+'px';li.style.top=(topY+totalH+VH*.05)+'px';li.style.width=(VW-left0*2)+'px'}
  hero.style.height='100vh';
}

function updHero(el,T){
  /* word scenes */
  S.forEach((sc,i)=>{
    const u=T-i*L,w=sc.w;
    const vis=u>-.05&&u<L+.9;
    w.show(vis&&true);
    if(!vis)return;
    const hold=win(u,.4,2.0);
    w.pos.dx=lerp(1,-1,eio(hold))*(port?VH:VW)*.03;w.apply();
    w.letters(u,u-1.9,.075,.5);
    const din=eo(win(u,.55,1.35)),dout=win(u,1.85,2.35),e=win(u,1.9,2.6);
    sc.sk.forEach(s=>{
      let p=Math.min(din,1-dout),tr='',op=1;
      if(s.kind==='globe'){tr=`rotate(${(Math.sin(el*1.3)*7).toFixed(2)}deg) scale(${(1+Math.sin(el*.9)*.015).toFixed(3)})`}
      if(s.kind==='dove'){p=din;const ee=ei(e);tr=`translate(${(Math.sin(el*1.1)*6+ee*VW*.38).toFixed(1)}px,${(Math.sin(el*2.1)*8-ee*VH*.5).toFixed(1)}px) rotate(${(Math.sin(el*1.7)*3-ee*14).toFixed(2)}deg)`;op=1-clamp(e*1.3)}
      if(s.kind==='pup'){const k=Math.sin(el*3.2+s.ph);tr=`translateY(${(-Math.abs(k)*s.h*.07).toFixed(1)}px) rotate(${(k*4).toFixed(2)}deg)`}
      s.set(p);s.el.style.transform=tr;s.el.style.opacity=op;
    });
  });
  /* lockup */
  const u=T-LS,lv=u>-.05;
  LK.words.forEach((w,r)=>{w.show(lv);if(lv)w.letters(u-r*.16,-9,.06,.5)});
  LK.sk.forEach((s,r)=>{
    const p=eo(win(u,.9+r*.14,1.6+r*.14));s.el.style.display=lv?'':'none';s.set(p);
    let tr='';
    if(s.kind==='globe')tr=`rotate(${(Math.sin(el*1.3)*7).toFixed(2)}deg)`;
    if(s.kind==='dove')tr=`translate(${(Math.sin(el*1.1)*5).toFixed(1)}px,${(Math.sin(el*2.1)*7).toFixed(1)}px) rotate(${(Math.sin(el*1.7)*3).toFixed(2)}deg)`;
    if(s.kind==='pup2')tr=`translateY(${(-Math.abs(Math.sin(el*3.2))*s.h*.05).toFixed(1)}px)`;
    s.el.style.transform=tr;
  });
  lockinfo.style.opacity=eo(win(u,1.1,1.8)).toFixed(2);
  /* hud */
  let si=Math.floor((T+.55)/L);si=Math.min(si,4);
  const nu=T-si*L;
  const capEl=$('.wph-cap');
  if(si!==lastScene){lastScene=si;$('.wph-n').textContent='(0'+(si+1)+')';capEl.textContent=si<4?CAPS[si]:'World peace goes public'}
  const co=si<4?win(nu,.7,1.1)*(1-win(nu,1.7,2.0)):win(nu,.4,.8);
  capEl.style.opacity=co.toFixed(2);
  $('.wph-hint').style.opacity=(1-win(T,1.6,2.4)).toFixed(2);
}

let el=0,running=false,inView=true,alive=true;
function frame(now){
  if(!alive)return;
  el=(now-t0)/1000;
  {const e=Math.max(0,el-.6),tf=4.5,FAST=LS/tf,SLOW=TOTAL/13;tauT=reduce?TOTAL:Math.min(TOTAL,e<=tf?e*FAST:LS+(e-tf)*SLOW);}
  if(tauT>=TOTAL-1e-6)hero.classList.add('done');
  tau+=(tauT-tau)*(reduce?1:.12);if(Math.abs(tauT-tau)<5e-4)tau=tauT;
  const intro=0;
  const T=reduce?TOTAL:Math.max(tau,intro);
  const r=hero.getBoundingClientRect();inView=r.bottom>0&&r.top<innerHeight;
  if(inView&&S.length)updHero(el,T);
  requestAnimationFrame(frame);
}
function onScroll(){}
const skipBtn=hero.querySelector('.wph-skip');
const onSkip=()=>{t0=performance.now()-1e6;tau=TOTAL;tauT=TOTAL};
if(skipBtn)skipBtn.addEventListener('click',onSkip);
let rt;
const onResize=()=>{clearTimeout(rt);rt=setTimeout(()=>{lastScene=-9;build();onScroll()},150)};
function init(){
  if(!alive)return;
  metrics();build();onScroll();
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onResize);
  requestAnimationFrame(frame);
}
const fontsReady=document.fonts&&document.fonts.load?Promise.all([document.fonts.load(FONT),document.fonts.ready]):Promise.resolve();
fontsReady.then(()=>{t0=performance.now();init()},()=>{t0=performance.now();init()});
return()=>{if(skipBtn)skipBtn.removeEventListener('click',onSkip);alive=false;clearTimeout(rt);removeEventListener('scroll',onScroll);removeEventListener('resize',onResize);scenes.innerHTML=''};

}
