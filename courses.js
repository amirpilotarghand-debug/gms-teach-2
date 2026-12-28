// Courses, levels, lessons and skills from Supabase, laid out like the phone app, plus search, progress and profile.
// Uses state, save, speak, go, esc, setTitle and TOOLS from index.html.
(()=>{
"use strict";
const API="https://cjthxjtmqufvqkoxulox.supabase.co/rest/v1/",KEY="sb_publishable_mepSg2Agg-L0A9QYfAxQKg_7zxZ5-gn",CACHE="gms-teach-content-v1";
const LEVELS={A1:"مبتدی",A2:"مقدماتی",B1:"متوسط",B2:"فوق متوسط",C1:"پیشرفته",C2:"تسلط کامل"};
const SKILLS={lesen:["Lesen","خواندن","متن و درک مطلب","book"],hoeren:["Hören","شنیدن","فایل صوتی و تمرین","headphones"],schreiben:["Schreiben","نوشتن","تمرین نوشتاری","pencil"],sprechen:["Sprechen","صحبت کردن","مکالمه و تمرین گفتاری","chat"]};
const ART={gate:"letters",cathedral:"cap",castle:"cards"};
const $=id=>document.getElementById(id),t=i18n.pick,ico=n=>`<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const img=(n,big)=>`<img class="i3" src="/icons-3d/${n}.webp?2" alt="" width="400" height="400"${big?"":' loading="lazy"'}>`;
// Off until it is decided who pays for the talk time. true shows the smart teacher on speaking exercises.
const SPEAKING_TALK=false;
let data={languages:[],courses:[],lessons:[],exercises:[]},failed=false,language="",quiz=null,left=null;
try{data=JSON.parse(localStorage.getItem(CACHE))||data}catch(e){}

async function rows(path){const all=[];for(;;){const r=await fetch(API+path+"&limit=1000&offset="+all.length,{headers:{apikey:KEY},cache:"no-store",signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error("HTTP "+r.status);const page=await r.json();all.push(...page);if(page.length<1000)return all}}
async function load(){
 try{const[languages,courses,lessons,exercises]=await Promise.all(["learning_languages?select=code,name,is_available&order=sort_order","courses?select=id,target_language,title,subtitle,levels,is_available,art&order=sort_order,id","lessons?select=id,course_id,level,title,german,translation,video_url,duration_minutes&order=sort_order,id","exercises?select=id,lesson_id,skill,prompt,german,options,answer_index,audio_url&order=sort_order,id"].map(rows));
  data={languages,courses,lessons,exercises};failed=false;try{localStorage.setItem(CACHE,JSON.stringify(data))}catch(e){}}
 catch(e){console.error("Courses failed",e);failed=!data.courses.length}
 drawHome();if(!quiz)refresh()}

const scores=()=>state.lessons||{},done=l=>scores()[l.id]!=null,share=list=>list.length?Math.round(list.filter(done).length/list.length*100):0;
const inLevel=(course,level)=>data.lessons.filter(l=>l.course_id===course&&l.level===level),bar=p=>`<div class="progress"><span style="width:${p}%"></span></div>`;
const next=list=>list.find(l=>!done(l))||list[0];
const empty=text=>`<div class="panel glass empty">${text}</div>`,offline=()=>empty("درس‌ها بارگیری نشدند. اینترنت را بررسی کن و صفحه را تازه کن.");

function drawHome(){
 $("carousel").innerHTML=data.courses.map(c=>`<article class="slide glass${c.is_available?"":" locked"}"><div><h2>${esc(t(c.title))}</h2><p>${esc(t(c.subtitle))}</p>${c.is_available?`<button class="main" data-go="course" data-arg="${esc(c.id)}">ادامه یادگیری ${ico("left")}</button>`:`<span class="tag">به‌زودی</span>`}</div>${img(ART[c.art]||"letters",true)}</article>`).join("")||(failed?offline():`<div class="slide glass"><p>در حال بارگیری درس‌ها…</p></div>`);
 $("dots").innerHTML=data.courses.map((c,i)=>`<i${i?"":' class="on"'}></i>`).join("");
 $("skills").innerHTML=Object.entries(SKILLS).map(([k,[de,fa,,icon]])=>`<button class="skill glass" data-go="skill" data-arg="${k}">${img(icon)}<span><b class="shine" lang="de" dir="ltr">${de}</b><small>${fa}</small></span></button>`).join("")}
$("carousel").addEventListener("scroll",e=>{const box=e.currentTarget,mid=box.getBoundingClientRect(),x=mid.left+mid.width/2;let best=0,gap=1e9;[...box.children].forEach((s,i)=>{const r=s.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-x);if(d<gap){gap=d;best=i}});[...$("dots").children].forEach((d,i)=>d.classList.toggle("on",i===best))},{passive:true});

function courses(){
 const known=data.languages.filter(l=>data.courses.some(c=>c.target_language===l.code)||!l.is_available);
 $("courses").innerHTML=`<div class="chips scroll">${[["","همه"],...known.map(l=>[l.code,t(l.name)])].map(([c,n])=>`<button class="chip" data-lang="${esc(c)}" aria-pressed="${c===language}">${esc(n)}</button>`).join("")}</div><div class="rows">${data.courses.filter(c=>!language||c.target_language===language).map(c=>{const levels=c.levels||[],p=share(data.lessons.filter(l=>l.course_id===c.id));return`<button class="line glass${c.is_available?"":" locked"}" ${c.is_available?`data-go="course" data-arg="${esc(c.id)}"`:"disabled"}>${img(ART[c.art]||"letters")}<span><b class="shine">${esc(t(c.title))}</b><small><bdi dir="ltr">${esc(levels.length>1?levels[0]+" – "+levels.at(-1):levels[0]||"")}</bdi>${c.is_available?"":` <i class="tag">به‌زودی</i>`}</small>${c.is_available?bar(p):""}</span><span class="round">${ico(c.is_available?"left":"lock")}</span></button>`}).join("")||(failed?offline():empty("برای این زبان هنوز دوره‌ای نیست."))}</div>`}
function course(id){
 const c=data.courses.find(x=>x.id===id);if(!c)return void($("course").innerHTML=offline());setTitle(t(c.title));
 $("course").innerHTML=`<h2 class="lead">سطح خود را انتخاب کنید</h2><p class="lead">${esc(t(c.subtitle))}</p><div class="levels">${(c.levels||[]).map(l=>{const list=inLevel(id,l);return`<button class="level-card glass${list.length?"":" locked"}" ${list.length?`data-go="level" data-arg="${esc(id+"/"+l)}"`:"disabled"}><span class="between"><b class="shine" dir="ltr">${esc(l)}</b>${ico(list.length?"play":"lock")}</span><span>${LEVELS[l]||""}</span><small>${list.length?list.length+" درس":"به‌زودی"}</small>${bar(share(list))}</button>`}).join("")}</div>`}
function level(arg){
 const[id,l]=arg.split("/"),c=data.courses.find(x=>x.id===id),list=inLevel(id,l),n=next(list);if(!c||!n)return void($("level").innerHTML=offline());setTitle(t(c.title)+" – "+l);
 $("level").innerHTML=`<button class="lektion glass" data-go="lesson" data-arg="${esc(n.id)}">${img("letters",true)}<span class="between" dir="ltr"><span class="round">${ico("play")}</span><span><small>Lektion ${list.indexOf(n)+1}</small><b class="shine" lang="de">${esc(n.german)}</b></span></span></button>
<div class="rows">${Object.entries(SKILLS).map(([k,[de,,sub,icon]])=>`<button class="line glass" data-go="skill" data-arg="${k}/${esc(l)}">${img(icon)}<span><b class="shine" lang="de" dir="ltr">${de}</b><small>${sub}</small></span>${ico("left")}</button>`).join("")}</div>
<h2 class="lead">درس‌های دوره</h2><div class="rows">${list.map((x,i)=>`<button class="line small glass" data-go="lesson" data-arg="${esc(x.id)}"><span class="round">${done(x)?ico("check"):i+1}</span><span><b>${esc(t(x.title))}</b><small lang="de" dir="ltr">${esc(x.german)}</small></span>${done(x)?`<i class="tag">${scores()[x.id]}٪</i>`:ico("play")}</button>`).join("")}</div>
<div class="cta"><button class="main" data-go="lesson" data-arg="${esc(n.id)}">${done(n)?"مرور درس":"شروع درس"} ${ico("left")}</button></div>`}

function video(url){
 let u;try{u=new URL(url)}catch(e){return""}if(u.protocol!=="https:")return"";
 const yt=/(^|\.)youtube\.com$/.test(u.hostname)?u.searchParams.get("v")||u.pathname.split("/").pop():u.hostname==="youtu.be"?u.pathname.slice(1):"";
 return yt&&/^[\w-]{6,20}$/.test(yt)?`<iframe class="video" src="https://www.youtube-nocookie.com/embed/${yt}" title="ویدیوی درس" allowfullscreen loading="lazy"></iframe>`:`<video class="video" src="${esc(u.href)}" controls playsinline preload="metadata"></video>`}
function lesson(id){
 const l=data.lessons.find(x=>x.id===id);if(!l)return void($("lesson").innerHTML=offline());setTitle(t(l.title));
 quiz={box:"lesson",lesson:l,items:data.exercises.filter(e=>e.lesson_id===id),i:-1,good:0,picked:null};drawLesson()}
function drawLesson(){
 const l=quiz.lesson,list=inLevel(l.course_id,l.level);
 $("lesson").innerHTML=(l.video_url?video(l.video_url):"")+`<div class="panel glass talk"><small>Lektion ${list.indexOf(l)+1} · ${l.duration_minutes||5} دقیقه</small><bdi class="word" lang="de" dir="ltr">${esc(l.german)}</bdi><p class="meaning">${esc(t(l.translation))}</p><button class="round big" data-do="say" aria-label="پخش صدا">${ico("speak")}</button></div><div class="cta"><button class="main" data-do="${quiz.items.length?"next":"finish"}">${quiz.items.length?`شروع تمرین · ${quiz.items.length} سؤال`:"درس تمام شد"} ${ico("left")}</button></div>`}
function skill(arg){
 const[k,l]=arg.split("/"),s=SKILLS[k];if(!s)return;const ids=new Set(data.lessons.filter(x=>!l||x.level===l).map(x=>x.id));setTitle(s[1]+(l?" – "+l:""));
 quiz={box:"skill",items:data.exercises.filter(e=>e.skill===k&&ids.has(e.lesson_id)),i:-1,good:0,picked:null};
 $("skill").innerHTML=`<div class="panel glass talk">${img(s[3],true)}<h2 lang="de" dir="ltr">${s[0]}</h2><p>${s[2]}</p><p class="muted">${quiz.items.length?quiz.items.length+" تمرین آماده است.":failed?"درس‌ها بارگیری نشدند. اینترنت را بررسی کن.":"تمرین‌های این بخش به‌زودی اضافه می‌شوند."}</p></div>${quiz.items.length?`<div class="cta"><button class="main" data-do="next">شروع تمرین ${ico("left")}</button></div>`:""}`}
function ask(){
 const e=quiz.items[quiz.i],answered=quiz.picked!=null;
 $(quiz.box).innerHTML=`<div class="panel glass"><div class="between"><span class="tag">سؤال ${quiz.i+1} از ${quiz.items.length}</span><button class="round" data-do="say" aria-label="پخش صدا">${ico("speak")}</button></div>${bar((quiz.i+answered)/quiz.items.length*100)}
<bdi class="word" lang="de" dir="ltr">${esc(e.german||"")}</bdi><p class="meaning">${esc(t(e.prompt))}</p>${e.audio_url&&/^https:/.test(e.audio_url)?`<audio controls src="${esc(e.audio_url)}"></audio>`:""}
<div class="options">${quiz.order.map(i=>`<button data-pick="${i}" dir="auto" class="${answered&&i===e.answer_index?"correct":answered&&i===quiz.picked?"wrong":""}" ${answered?"disabled":""}>${esc(t(e.options[i]))}</button>`).join("")}</div><p class="meaning small" aria-live="polite">${answered?quiz.picked===e.answer_index?"آفرین! درست است.":"پاسخ درست: "+esc(t(e.options[e.answer_index])):""}</p>${SPEAKING_TALK&&e.skill==="sprechen"?`<button class="secondary wide" data-do="talk">${ico("mic")} تمرین با معلم هوشمند</button>`:""}</div>${answered?`<div class="cta"><button class="main" data-do="next">${quiz.i+1<quiz.items.length?"سؤال بعدی":"دیدن نتیجه"}</button></div>`:""}`}
function step(){
 quiz.i++;quiz.picked=null;if(quiz.i>=quiz.items.length)return finish();
 quiz.order=quiz.items[quiz.i].options.map((o,i)=>i);for(let i=quiz.order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[quiz.order[i],quiz.order[j]]=[quiz.order[j],quiz.order[i]]}
 ask();scrollTo(0,0)}
function finish(){
 const n=quiz.items.length,score=n?Math.round(quiz.good/n*100):100,l=quiz.lesson;let more=null;
 if(l){(state.lessons=state.lessons||{})[l.id]=Math.max(score,state.lessons[l.id]??0);save();const list=inLevel(l.course_id,l.level);more=list.slice(list.indexOf(l)+1).find(x=>!done(x))}
 $(quiz.box).innerHTML=`<div class="panel glass talk">${img("target",true)}<h2>${l?"درس تمام شد":"تمرین تمام شد"}</h2>${n?`<p class="meaning">${quiz.good} از ${n} پاسخ درست</p>`:""}</div><div class="cta">${more?`<button class="main" data-go="lesson" data-arg="${esc(more.id)}">درس بعدی ${ico("left")}</button>`:`<button class="main" data-do="back">برگشت</button>`}</div>`}

function progress(){
 const open=data.lessons,ok=open.filter(done),avg=ok.length?Math.round(ok.reduce((s,l)=>s+scores()[l.id],0)/ok.length):0,p=share(open);
 $("lessonProgress").innerHTML=`<div class="panel glass overall"><div><h2>پیشرفت کلی</h2><p>${ok.length} از ${open.length} درس</p></div><div class="ring" style="--p:${p}"><b>${p}٪</b></div></div>
<div class="stats three"><div class="stat glass"><b>${ok.length}</b>درس کامل‌شده</div><div class="stat glass"><b>${state.score||0}</b>پاسخ درست آزمون</div><div class="stat glass"><b>${avg}٪</b>میانگین نمره</div></div>
<h2 class="lead">پیشرفت در هر سطح</h2><div class="panel glass bars">${Object.keys(LEVELS).map(l=>{const list=open.filter(x=>x.level===l);return`<div><b dir="ltr">${l}</b>${bar(share(list))}<small>${list.length?`<bdi dir="ltr">${list.filter(done).length} / ${list.length}</bdi>`:"به‌زودی"}</small></div>`}).join("")}</div>`}
function profile(){
 const row=(name,on)=>`<div class="pick${on?"":" locked"}"><span>${esc(name)}</span>${on?`<span class="dot ok">${ico("check")}</span>`:`<i class="tag">به‌زودی</i>`}</div>`;
 $("uiLanguages").innerHTML=[["fa","فارسی"],["en","English"],["tr","Türkçe"]].map(([c,n])=>`<button class="pick" data-ui="${c}" lang="${c}" aria-pressed="${c===i18n.lang}"><span>${n}</span><span class="dot${c===i18n.lang?" ok":""}">${c===i18n.lang?ico("check"):""}</span></button>`).join("");
 $("learnLanguages").innerHTML=data.languages.map(l=>row(t(l.name),l.is_available)).join("")||row("آلمانی",true)}

const pages={courses,course,level,lesson,skill,progress,profile};
let here="home",arg="";
window.coursePage=(page,a)=>{
 quiz=null;here=page;arg=a||"";pages[page]?.(arg);
 // Coming back from the smart teacher: go on with the same question.
 if(left&&left.page===page&&left.arg===arg){quiz=left.quiz;ask()}
 if(page!=="teacher")left=null};
// A speaking exercise the live talk can stay on.
window.speakingExercise=id=>{const e=data.exercises.find(x=>x.id===id&&x.skill==="sprechen"),l=e&&data.lessons.find(x=>x.id===e.lesson_id);return l?{id,german:e.german||l.german,level:l.level}:null};
const refresh=()=>pages[here]?.(arg);
document.querySelector("main").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go)return go(d.go,b,d.arg);
 if(d.ui)return account.language(d.ui);
 if(d.lang!=null){language=d.lang;return courses()}
 if(!quiz||!b.closest("#lesson,#skill"))return;
 if(d.pick!=null){quiz.picked=+d.pick;if(quiz.picked===quiz.items[quiz.i].answer_index)quiz.good++;ask()}
 if(d.do==="say")speak(quiz.i<0?quiz.lesson.german:quiz.items[quiz.i].german);
 if(d.do==="talk"){left={page:here,arg,quiz};return go("teacher",b,quiz.items[quiz.i].id)}
 if(d.do==="next")step();if(d.do==="finish")finish();if(d.do==="back")history.back()});

// Search over lessons, courses, tools and words.
$("find").addEventListener("input",()=>{
 const q=$("find").value.trim().toLowerCase(),out=$("found");$("homeBody").classList.toggle("hide",!!q);out.classList.toggle("hide",!q);if(!q)return;
 const has=(...x)=>x.some(s=>String(s||"").toLowerCase().includes(q)),line=(page,a,title,sub)=>`<button class="line small glass" data-go="${page}" data-arg="${esc(a)}"><span><b dir="auto">${esc(title)}</b><small dir="auto">${esc(sub)}</small></span>${ico("left")}</button>`;
 const list=[...data.lessons.filter(l=>has(t(l.title),l.german,t(l.translation),l.level)).map(l=>line("lesson",l.id,t(l.title),l.german)),...data.courses.filter(c=>c.is_available&&has(t(c.title),t(c.subtitle))).map(c=>line("course",c.id,t(c.title),t(c.subtitle))),...TOOLS.filter(x=>has(x[1],x[2])).map(x=>line(x[0],"",x[1],x[2]))];
 const words=state.words.filter(w=>has(w.word,w.meaning)).slice(0,20).map(w=>`<div class="line small glass"><span><b lang="de" dir="ltr">${esc(w.word)}</b><small>${esc(w.meaning)}</small></span><button class="round" data-say="${esc(w.word)}" aria-label="تلفظ">${ico("speak")}</button></div>`);
 out.innerHTML=[...list,...words].join("")||empty("چیزی پیدا نشد.")});
$("found").addEventListener("click",e=>{const b=e.target.closest("[data-say]");if(b)speak(b.dataset.say)});
drawHome();load();
})();
