// Vocabulary marathon and 7-day plan. Same rules as the phone app 1.2.0: change both together.
// Uses state, save, speak, go and esc from index.html.
(()=>{
"use strict";
const $=id=>document.getElementById(id),STEP_DAYS=[0,1,3,7,14,30],TIMES=[5,10,20,30,60],PER_DAY=[20,40,80,120],EXTRA=300;
const ico=n=>`<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const MODES={speed:["zap","حفظ سریع","معنی همان لحظه دیده می‌شود و هر واژه یک بار می‌آید."],deep:["brain","یادگیری عمیق","اول خودت حدس بزن؛ واژه‌ای که خوب بلد نباشی دوباره می‌آید."],srs:["review","مرور هوشمند","واژه‌هایی که وقت مرورشان رسیده، اول می‌آیند."]};
const DAYS=[["words","listen"],["words","quiz"],["words","review"],["words","quiz"],["words","listen"],["review"],["test"]];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clock=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,p=n=>String(n).padStart(2,"0");return(h?h+":":"")+p(m)+":"+p(s%60)};

// While answering on a phone, the bars are hidden so the answer buttons stay in reach.
const focus=(on,top=true)=>{document.body.classList.toggle("focus",on);if(top)scrollTo(0,0)};

// Each word keeps [step 0-5, day it is due]. Days are counted from 1970-01-01 in local time.
const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};
const wordKey=w=>w.id||w.word;
function progress(w){return(state.steps||{})[wordKey(w)]||(state.learned.includes(w.word)?[1,0]:null)}
function record(w,answer){
 const old=progress(w)?.[0]??0,step=answer==="yes"?Math.min(old+1,5):answer==="half"?Math.min(old,1):0;
 (state.steps=state.steps||{})[wordKey(w)]=[step,today()+STEP_DAYS[step]];
 const known=state.learned.includes(w.word);
 if(step&&!known)state.learned.push(w.word);else if(!step&&known)state.learned=state.learned.filter(x=>x!==w.word);
 state.reviews++;save()}
function ordered(words,mode){
 const t=today(),group=p=>mode==="srs"?(!p?1:p[1]<=t?0:2):p?1:0;
 return words.map(w=>({w,p:progress(w)})).sort((a,b)=>group(a.p)-group(b.p)||(a.p?.[0]??0)-(b.p?.[0]??0)).map(x=>x.w)}

// ---------- Marathon ----------
let count=50,minutes=10,mode="speed",run=null,timer=0,last=0;
const box=$("marathonBox");
const total=()=>state.words.length;
function setup(){
 focus(false,false);const n=total();count=Math.max(Math.min(count,n),Math.min(10,n));
 const chip=(kind,v,on,label)=>`<button class="chip" data-${kind}="${v}" aria-pressed="${on}">${label}</button>`;
 box.innerHTML=`<h2>ماراتون لغات</h2><p class="muted">یادگیری فشردهٔ تعداد زیادی لغت در کمترین زمان</p>
<h3>تعداد واژه‌ها</h3><div class="stepper glass-card"><button data-add="-10" aria-label="ده تا کمتر" ${count<=10?"disabled":""}>${ico("minus")}</button><b aria-live="polite">${count}</b><button data-add="10" aria-label="ده تا بیشتر" ${count>=n?"disabled":""}>${ico("plus")}</button></div>
<div class="row chips">${[20,50,100,200].filter(x=>x<n).map(x=>chip("count",x,x===count,x)).join("")}${chip("count",n,count===n,"همه ("+n+")")}</div>
<h3>زمان هدف</h3><div class="row chips">${TIMES.map(x=>chip("minutes",x,x===minutes,x+" دقیقه")).join("")}</div>
<h3>روش آموزش</h3><div class="modes">${Object.entries(MODES).map(([k,[i,name,text]])=>`<button class="mode glass-card" data-mode="${k}" aria-pressed="${k===mode}">${ico(i)}<span><b>${name}</b><small>${text}</small></span></button>`).join("")}</div>
<button class="main wide" data-do="start">${ico("play")} شروع ماراتون</button>`}
function start(words,opts){
 run={queue:[...words],size:words.length,left:opts.minutes*60,goal:opts.minutes*60,used:0,done:0,missed:new Set(),paused:false,open:false,over:false,...opts};
 focus(true);drawRun();if(!timer){last=Date.now();timer=setInterval(tick,200)}}
function stop(){clearInterval(timer);timer=0}
function tick(){
 const now=Date.now(),d=(now-last)/1000;last=now;
 if(!run||run.paused||run.over)return;
 // A long gap means the phone slept: that time does not count.
 if(d<2){run.left-=d;run.used+=d}
 if(run.left<=0){run.left=0;finish(false)}else drawClock()}
function pause(on){if(!run||run.over||run.paused===on)return;run.paused=on;drawRun()}
function drawRun(){
 const w=run.queue[0],hidden=run.mode!=="speed"&&!run.open;
 box.innerHTML=`<div class="between"><button class="ghost" data-do="quit">${ico("back")} خروج</button><span class="tag">${esc(run.title||MODES[run.mode][1])}</span></div>
<div class="clock-row"><button class="round" data-do="less" aria-label="ده ثانیه کمتر">−10</button>
<button class="clock" data-do="pause" aria-label="${run.paused?"ادامه":"توقف"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/><circle id="ring" cx="60" cy="60" r="55" pathLength="100"/></svg><b id="clock" dir="ltr"></b>${ico(run.paused?"play":"pause")}</button>
<button class="round" data-do="more" aria-label="ده ثانیه بیشتر">+10</button></div>
<div class="stats three"><div class="stat glass-card">کل واژه‌ها<b>${run.size}</b></div><div class="stat glass-card">واژه در دقیقه<b id="speed"></b></div><div class="stat glass-card">باقی‌مانده<b>${run.queue.length}</b></div></div>
<div class="progress"><span style="width:${run.done/run.size*100}%"></span></div>
${run.paused?`<div class="run-word glass-card"><p>ماراتون متوقف است.</p><button class="main" data-do="pause">${ico("play")} ادامه</button></div>`:
`<div class="run-word glass-card"><bdi class="word" lang="de" dir="ltr">${esc(w.word)}</bdi><button class="round" data-do="speak" aria-label="تلفظ">${ico("speak")}</button>${hidden?`<button class="ghost" data-do="open">نمایش معنی</button>`:`<div class="meaning">${esc(w.meaning)}</div>`}</div>
<div class="answers3"><button class="yes" data-answer="yes">${ico("check")}بلدم</button><button class="half" data-answer="half">${ico("equal")}نسبتاً بلدم</button><button class="no" data-answer="no">${ico("x")}بلد نیستم</button></div>`}`;
 drawClock()}
function drawClock(){$("clock").textContent=clock(run.left);$("ring").style.strokeDashoffset=100-Math.min(100,run.left/run.goal*100);$("speed").textContent=run.used>=1?Math.round(run.done*60/run.used):0}
function answer(a){
 const w=run.queue.shift();record(w,a);if(a!=="yes")run.missed.add(wordKey(w));
 if(run.mode==="deep"&&a!=="yes")run.queue.splice(4,0,w);else run.done++;
 run.open=false;if(run.queue.length)drawRun();else finish(true)}
function finish(all){
 run.over=true;focus(false);const plan=run.part;if(all&&plan)tickPart(plan);
 const known=Math.max(0,run.done-[...run.missed].filter(k=>!run.queue.some(w=>wordKey(w)===k)).length);
 box.innerHTML=`<h2>${all?"آفرین! همهٔ واژه‌ها تمام شد":"زمان تمام شد"}</h2>
<div class="stats three"><div class="stat glass-card">بلد بودی<b>${known}</b></div><div class="stat glass-card">تمام‌شده<b dir="ltr">${run.done} / ${run.size}</b></div><div class="stat glass-card">واژه در دقیقه<b>${run.used>=1?Math.round(run.done*60/run.used):0}</b></div></div>
${!all&&plan?`<p class="muted">این بخش وقتی تیک می‌خورد که همهٔ واژه‌ها را جواب بدهی.</p>`:""}
<div class="row">${all?"":`<button class="main" data-do="extra">پنج دقیقهٔ دیگر</button>`}<button class="${all?"main":"ghost"}" data-do="close">${plan?"برگشت به برنامه":"ماراتون تازه"}</button></div>`}
function close(){const plan=run?.part;run=null;stop();if(plan)go("plan");else setup()}
box.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.answer)return answer(d.answer);
 if(d.count||d.add||d.minutes||d.mode){
  if(d.count)count=+d.count;if(d.add)count=Math.max(10,Math.min(total(),count===total()&&d.add<0?Math.ceil(count/10)*10-10:count+ +d.add));
  if(d.minutes)minutes=+d.minutes;if(d.mode)mode=d.mode;
  const sel=d.add?`[data-add="${d.add}"]`:d.count?`[data-count="${d.count}"]`:d.minutes?`[data-minutes="${d.minutes}"]`:`[data-mode="${d.mode}"]`;
  setup();box.querySelector(sel)?.focus({preventScroll:true});return}
 if(d.do==="start")start(ordered(state.words,mode).slice(0,count),{mode,minutes});
 if(d.do==="quit"){if(!run.done&&!run.missed.size||confirm("از این ماراتون خارج می‌شوی؟ واژه‌هایی که جواب داده‌ای ذخیره شده‌اند."))close()}
 if(d.do==="pause")pause(!run.paused);
 if(d.do==="less"){run.left=Math.max(0,run.left-10);drawClock()}
 if(d.do==="more"){run.left+=10;run.goal=Math.max(run.goal,run.left);drawClock()}
 if(d.do==="speak")speak(run.queue[0].word);
 if(d.do==="open"){run.open=true;drawRun()}
 if(d.do==="extra"){run.over=false;run.left=run.goal=EXTRA;focus(true);drawRun()}
 if(d.do==="close")close()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause(true)});

// ---------- 7-day plan ----------
const planBox=$("planBox");let quiz=null;
const plan=()=>state.plan=state.plan||{per_day:40,done:[]};
const planWords=()=>{const own=state.words.filter(w=>w.id);return own.length?own:state.words};
const block=day=>planWords().slice(day*plan().per_day,(day+1)*plan().per_day);
const isDone=(day,part)=>plan().done.includes(day+"-"+part);
const nextPart=()=>{for(let d=0;d<7;d++)for(const p of DAYS[d])if(!isDone(d,p))return[d,p];return null};
function tickPart([day,part]){if(!isDone(day,part)){plan().done.push(day+"-"+part);save()}}
const partName=(day,part)=>({words:plan().per_day+" واژه",listen:"شنیداری",quiz:"تمرین",review:"مرور "+plan().per_day*(day===5?3:1)+" واژه",test:"آزمون پایانی"})[part];
const partIcon={words:"words",listen:"headphones",quiz:"quiz",review:"review",test:"telc"};
function drawPlan(){
 quiz=null;focus(false,false);const next=nextPart(),n=planWords().length;
 if(n<PER_DAY[0]*5){planBox.innerHTML=`<h2>برنامهٔ ۷ روزه</h2><p class="muted">واژه‌ها هنوز بارگیری نشده‌اند. اینترنت را بررسی کن و صفحه را تازه کن.</p>`;return}
 planBox.innerHTML=`<h2>برنامهٔ ۷ روزه</h2><p class="muted">هر روز چند واژهٔ تازه، با تمرین، شنیداری و مرور. روزها به تقویم وابسته نیستند؛ با سرعت خودت جلو برو.</p>
<h3>چند واژه در روز؟</h3><div class="row chips">${PER_DAY.filter(x=>x*5<=n).map(x=>`<button class="chip" data-per="${x}" aria-pressed="${x===plan().per_day}">${x}</button>`).join("")}</div>
<div class="list days">${DAYS.map((parts,d)=>{const ok=parts.every(p=>isDone(d,p));return`<div class="day glass-card${next&&next[0]===d?" now":""}"><span class="dot${ok?" ok":""}">${ok?ico("check"):""}</span><b>روز ${d+1}</b><div class="row">${parts.map(p=>`<button data-part="${d}-${p}" aria-label="روز ${d+1}، ${partName(d,p)}${isDone(d,p)?"، انجام شده":""}">${ico(isDone(d,p)?"check":partIcon[p])} ${partName(d,p)}</button>`).join("")}</div></div>`}).join("")}</div>
${next?`<button class="main wide" data-do="next">${ico("play")} ${plan().done.length?"ادامهٔ":"شروع"} روز ${next[0]+1}</button>`:`<p class="meaning">آفرین! برنامهٔ ۷ روزه تمام شد.</p>`}
${plan().done.length?`<button class="ghost wide" data-do="restart">شروع دوبارهٔ برنامه</button>`:""}`}
function open(day,part){
 const size=plan().per_day,past=planWords().slice(0,Math.min(day+1,5)*size);
 if(part==="words"||part==="review"){
  if(run&&!run.over&&run.done&&!confirm("یک ماراتون نیمه‌کاره داری. رها شود؟"))return;
  const words=part==="words"?block(day):past.map(w=>({w,s:progress(w)?.[0]??0})).sort((a,b)=>a.s-b.s).map(x=>x.w).slice(0,size*(day===5?3:1));
  start(words,{mode:part==="words"?"speed":"srs",minutes:Math.ceil(words.length/4),part:[day,part],title:`روز ${day+1} · ${partName(day,part)}`});go("marathon");return}
 quiz={day,part,items:shuffle(part==="test"?past:block(day)).slice(0,part==="test"?30:20),i:0,good:0,chosen:null};
 if(part==="listen")quiz.mute=!germanVoice();
 question()}
function germanVoice(){if(!("speechSynthesis"in window))return false;const v=speechSynthesis.getVoices();return!v.length||v.some(x=>/^de/i.test(x.lang))}
function question(){
 const w=quiz.items[quiz.i],seen=new Set([w.meaning]),wrong=[];
 for(const x of shuffle(planWords())){if(!seen.has(x.meaning)){seen.add(x.meaning);wrong.push(x)}if(wrong.length===3)break}
 quiz.options=shuffle([w,...wrong]);quiz.chosen=null;focus(true);drawQuiz();if(quiz.part==="listen"&&!quiz.mute)speak(w.word)}
function drawQuiz(){
 const w=quiz.items[quiz.i],done=quiz.chosen!=null,heard=quiz.part==="listen"&&!quiz.mute,right=quiz.options.indexOf(w);
 planBox.innerHTML=`<div class="between"><button class="ghost" data-do="back">${ico("back")} برنامه</button><span class="tag">روز ${quiz.day+1} · ${partName(quiz.day,quiz.part)} · ${quiz.i+1} از ${quiz.items.length}</span></div>
<div class="progress"><span style="width:${(quiz.i+done)/quiz.items.length*100}%"></span></div>
${quiz.part==="listen"&&quiz.mute?`<p class="muted">صدای آلمانی روی این دستگاه نیست، پس واژه را می‌بینی.</p>`:""}
<div class="run-word glass-card">${heard&&!done?`<p>چه شنیدی؟ معنی آن را انتخاب کن.</p>`:`<bdi class="word" lang="de" dir="ltr">${esc(w.word)}</bdi>`}<button class="round" data-do="say" aria-label="${heard?"پخش دوباره":"تلفظ"}">${ico("speak")}</button></div>
<div class="options">${quiz.options.map((o,i)=>`<button data-pick="${i}" class="${done&&i===right?"correct":done&&i===quiz.chosen?"wrong":""}" ${done?"disabled":""}>${esc(o.meaning)}</button>`).join("")}</div>
<p class="muted" aria-live="polite">${done?(quiz.chosen===right?"آفرین! درست است.":"پاسخ درست: "+esc(w.meaning)):""}</p>
${done?`<button class="main wide" data-do="on">${quiz.i+1<quiz.items.length?"سؤال بعدی":"دیدن نتیجه"}</button>`:""}`}
function quizEnd(){
 tickPart([quiz.day,quiz.part]);focus(false);
 planBox.innerHTML=`<h2>${partName(quiz.day,quiz.part)} تمام شد</h2><p class="meaning">${quiz.good} از ${quiz.items.length} پاسخ درست</p><button class="main wide" data-do="back">برگشت به برنامه</button>`}
planBox.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.part){const[day,part]=d.part.split("-");return open(+day,part)}
 if(d.pick!=null){quiz.chosen=+d.pick;if(quiz.options[quiz.chosen]===quiz.items[quiz.i])quiz.good++;drawQuiz();planBox.querySelector("[data-do=on]").focus({preventScroll:true});return}
 if(d.per){const v=+d.per;if(v===plan().per_day)return;if(plan().done.length&&!confirm("با عوض کردن تعداد، تیک روزهای برنامه پاک می‌شود. واژه‌های یادگرفته‌شده می‌مانند."))return;state.plan={per_day:v,done:[]};save();drawPlan()}
 if(d.do==="next")open(...nextPart());
 if(d.do==="restart"&&confirm("تیک روزهای برنامه پاک می‌شود. واژه‌های یادگرفته‌شده می‌مانند.")){plan().done=[];save();drawPlan()}
 if(d.do==="say")speak(quiz.items[quiz.i].word);
 if(d.do==="on"){quiz.i++;if(quiz.i<quiz.items.length)question();else quizEnd()}
 if(d.do==="back")drawPlan()});

// go() in index.html calls this on every page change.
window.pageChanged=page=>{
 if(page==="marathon"){if(run)focus(!run.over);else setup();return}
 pause(true);if(page==="plan"&&!quiz)drawPlan();else focus(page==="plan",false)};
if("speechSynthesis"in window)speechSynthesis.getVoices();
})();
