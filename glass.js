// Real lens for .glass elements: the edge bends what is behind it and the middle magnifies it slightly.
// Only Chromium can use an SVG filter on a backdrop. Other browsers keep the plain glass from glass.css.
(()=>{
"use strict";
if(!/Chrome\/\d/.test(navigator.userAgent)||matchMedia("(prefers-reduced-transparency: reduce)").matches)return;
const NS="http://www.w3.org/2000/svg",LITE="gms-glass-lite";
let lite=false,count=0;try{lite=sessionStorage.getItem(LITE)==="1"}catch(e){}
const svg=document.createElementNS(NS,"svg");svg.setAttribute("style","position:absolute;width:0;height:0");svg.setAttribute("aria-hidden","true");document.body.append(svg);
const make=(tag,attrs)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e};
const isBar=el=>el.classList.contains("bar-float");
// Red and green store how far left/right and up/down each point looks. 128 means straight through.
function lensMap(w,h,radius,bezel,push,zoom,scale){
 const W=Math.ceil(w/2),H=Math.ceil(h/2),c=document.createElement("canvas");c.width=W;c.height=H;
 const g=c.getContext("2d"),img=g.createImageData(W,H),d=img.data,hw=w/2,hh=h/2,r=Math.min(radius,hw,hh);
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i+=4){
  const x=(k+.5)*w/W-hw,y=(j+.5)*h/H-hh,qx=Math.abs(x)-hw+r,qy=Math.abs(y)-hh+r;
  const inside=-(Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r);
  let nx=0,ny=0;if(qx>0&&qy>0){const l=Math.hypot(qx,qy);nx=qx/l;ny=qy/l}else if(qx>qy)nx=1;else ny=1;
  // Slope of a rounded glass edge: steep at the rim, flat where the bezel ends.
  const t=Math.min(Math.max(inside/bezel,0),1),bend=push*(1-t)*(1-t);
  const dx=-Math.sign(x)*nx*bend-x*zoom,dy=-Math.sign(y)*ny*bend-y*zoom;
  d[i]=128+dx/scale*255;d[i+1]=128+dy/scale*255;d[i+2]=128;d[i+3]=255}
 g.putImageData(img,0,0);return c.toDataURL()}
function fit(el){
 const w=el.offsetWidth,h=el.offsetHeight,bar=isBar(el),old=el._lens;
 if(old&&old.w===w&&old.h===h&&!(lite&&!bar))return;
 // Very tall panels, and all panels on slow phones, keep the plain glass.
 if(!w||!h||h>innerHeight*1.4||(lite&&!bar)){if(old&&w){old.node.remove();el._lens=null;el.classList.remove("lens")}return}
 const radius=parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,bezel=Math.min(bar?28:32,h/2),push=bar?40:30,zoom=bar?.05:.03;
 const scale=2*(push+Math.max(w,h)/2*zoom),id="lens-"+ ++count;
 const f=make("filter",{id,filterUnits:"userSpaceOnUse",primitiveUnits:"userSpaceOnUse",x:0,y:0,width:w,height:h,"color-interpolation-filters":"sRGB"});
 const map=make("feImage",{href:lensMap(w,h,radius,bezel,push,zoom,scale),x:0,y:0,width:w,height:h,preserveAspectRatio:"none",result:"map"});
 f.append(make("feGaussianBlur",{in:"SourceGraphic",stdDeviation:bar?2.6:.6,result:"soft"}),map,make("feDisplacementMap",{in:"soft",in2:"map",scale,xChannelSelector:"R",yChannelSelector:"G"}));
 svg.append(f);el.style.setProperty("--lens",`url(#${id})`);el.classList.add("lens");if(old)old.node.remove();el._lens={w,h,node:f}}
const sizes=new ResizeObserver(list=>list.forEach(e=>fit(e.target)));
const watch=root=>{if(root.matches?.(".glass"))sizes.observe(root);root.querySelectorAll?.(".glass").forEach(e=>sizes.observe(e))};
watch(document.body);
new MutationObserver(list=>list.forEach(m=>m.addedNodes.forEach(watch))).observe(document.body,{childList:true,subtree:true});
// If scrolling is slow on this phone, keep the lens on the bars only.
let last=0,times=[],running=false;
function tick(t){if(last)times.push(t-last);last=t;if(times.length<45){requestAnimationFrame(tick);return}
 running=false;last=0;times.sort((a,b)=>a-b);if(times[22]>30){lite=true;try{sessionStorage.setItem(LITE,"1")}catch(e){}document.querySelectorAll(".glass").forEach(fit)}times=[]}
addEventListener("scroll",()=>{if(!running&&!lite){running=true;requestAnimationFrame(tick)}},{passive:true});
})();
