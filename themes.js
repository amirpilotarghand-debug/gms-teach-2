// Colors and background pictures a learner can choose on the profile page. Kept on this device.
// Loaded in the head, before the first paint. The first of each list is the approved GMS TEACH look: do not change it.
const themes=(()=>{
"use strict";
const STORE="gms-teach-theme",
COLORS=[["smoke","دودی","#171718","#242425","#f1eee7"],["navy","سرمه‌ای","#10161f","#1b2431","#dfe9f5"],["forest","جنگلی","#101813","#1b2720","#e0efe2"],["plum","آلویی","#19131d","#271f2d","#eee2f3"],["clay","سفالی","#1b1411","#2a211d","#f6e4d9"],["paper","کاغذی","#e9e7e2","#fbfaf7","#2c2b29"]],
PICTURES=[["cloth","پارچه"],["waves","موج"],["hills","کوه"],["leaves","برگ"],["stars","ستاره"],["plain","ساده"]];
let now={color:"smoke",picture:"cloth"};
try{const s=JSON.parse(localStorage.getItem(STORE))||{};if(COLORS.some(c=>c[0]===s.color))now.color=s.color;if(PICTURES.some(p=>p[0]===s.picture))now.picture=s.picture}catch(e){}
function show(){
 const r=document.documentElement;r.dataset.color=now.color;r.dataset.picture=now.picture;
 const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=COLORS.find(c=>c[0]===now.color)[2]}
const dot=on=>on?' aria-pressed="true"':' aria-pressed="false"';
function draw(){
 const c=document.getElementById("themeColors"),p=document.getElementById("themePictures");if(!c||!p)return;
 c.innerHTML=COLORS.map(([k,n,base,card,ink])=>`<button class="swatch" data-color-pick="${k}"${dot(k===now.color)}><i style="background:${base}"><u style="background:${card}"><s style="background:${ink}"></s></u></i>${n}</button>`).join("");
 p.innerHTML=PICTURES.map(([k,n])=>`<button class="swatch" data-picture-pick="${k}"${dot(k===now.picture)}><i class="pic ${k}"></i>${n}</button>`).join("")}
function choose(next,from){
 now={...now,...next};try{localStorage.setItem(STORE,JSON.stringify(now))}catch(e){}
 show();draw();document.querySelector(from)?.focus({preventScroll:true})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-color-pick],[data-picture-pick]");if(!b)return;
 const c=b.dataset.colorPick,p=b.dataset.picturePick;choose(c?{color:c}:{picture:p},c?`[data-color-pick="${c}"]`:`[data-picture-pick="${p}"]`)});
show();document.addEventListener("DOMContentLoaded",draw);
return{COLORS,PICTURES}})();
