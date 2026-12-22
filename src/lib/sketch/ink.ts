/* eslint-disable */
// @ts-nocheck
/* Pen-ink sketches: a stroke-path drawing that is "drawn" by animating stroke-dashoffset.
   Ported unchanged from the typographic site so the sketches keep their exact behaviour. */
export const NS = "http://www.w3.org/2000/svg";
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const win = (v, a, b) => clamp((v - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const eo = (t) => 1 - Math.pow(1 - t, 3);
export const ei = (t) => t * t;
export const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);


/* ---------- pen ink ---------- */
export class Ink{
  constructor(def,host){
    this.def=def;const pad=Math.max(def.w,def.h)*.03;
    this.vbW=def.w+pad*2;this.vbH=def.h+pad*2;
    const s=document.createElementNS(NS,'svg');
    s.setAttribute('viewBox',`${def.x-pad} ${def.y-pad} ${this.vbW} ${this.vbH}`);
    s.setAttribute('preserveAspectRatio','xMidYMid meet');
    this.hg=document.createElementNS(NS,'g');this.hg.setAttribute('class','h');
    this.ig=document.createElementNS(NS,'g');this.ig.setAttribute('class','i');
    this.hp=[];this.ip=[];
    def.d.forEach(d=>{[[this.hg,this.hp],[this.ig,this.ip]].forEach(([g,a])=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);g.appendChild(p);a.push(p)})});
    s.append(this.hg,this.ig);host.appendChild(s);this.svg=s;
    this.len=this.ip.map(p=>p.getTotalLength());
    let t=0;this.st=this.len.map(l=>{const s0=t;t+=l;return s0});this.tot=t||1;
    this.p=-1;this.set(0);
  }
  scale(sc,px){
    const sw=px||clamp(2.3+sc*this.vbW*.0042,2.7,4.6);
    this.ip.forEach(p=>p.style.strokeWidth=(sw/sc).toFixed(3));
    this.hp.forEach(p=>p.style.strokeWidth=((sw+9)/sc).toFixed(3));
  }
  set(p){
    p=clamp(p);if(Math.abs(p-this.p)<1e-4)return;this.p=p;
    for(let i=0;i<this.ip.length;i++){
      const L=this.len[i],q=clamp((p*this.tot-this.st[i])/L);
      for(const a of [this.ip[i],this.hp[i]]){
        if(q<=0){a.style.visibility='hidden';continue}
        a.style.visibility='visible';a.style.strokeDasharray=L+' '+(L+2);a.style.strokeDashoffset=(L*(1-q)).toFixed(2);
      }
    }
  }
}
export function mkSk(def,parent,px,rel,sw){
  const el=document.createElement('span');el.className='skw';if(rel)el.style.position='relative';
  parent.appendChild(el);
  const ink=new Ink(def,el);
  const h=px*ink.vbH/ink.vbW;
  el.style.width=px+'px';el.style.height=h+'px';ink.scale(px/ink.vbW,sw);
  return {el,ink,w:px,h,set:p=>ink.set(p),put(x,y,a){el.style.left=(x-px/2)+'px';el.style.top=((a==='b')?y-h:y-h/2)+'px';el.style.transformOrigin=(a==='b')?'50% 100%':'50% 50%'}};
}
export function curly(loops,R,len){
  const pts=[],N=Math.max(80,loops*34),th=Math.PI*2*loops;
  for(let i=0;i<=N;i++){const t=i/N,a=th*t;
    const x=t*len-R*Math.sin(a)*1.0, y=-R*Math.cos(a)*(1+.18*Math.sin(a*.37))+R*.5*Math.sin(t*9);
    pts.push([x,y]);}
  const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');
  const e=pts[N],ah=R*.9;
  const arrow=`M${(e[0]-ah).toFixed(1)} ${(e[1]-ah*.7).toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${(e[0]-ah).toFixed(1)} ${(e[1]+ah*.7).toFixed(1)}`;
  return {x:-R,y:-R*1.7,w:len+R*2.6,h:R*3.4,d:[d,arrow]};
}

/* ---------- type metrics ---------- */
