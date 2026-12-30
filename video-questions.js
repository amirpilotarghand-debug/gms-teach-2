// A lesson film (YouTube or a video file) that stops at questions, and the form for writing them.
// Used by courses.js, teacher.html and admin.html. The format is described on lessons.video_questions in Supabase.
// YouTube's rules: nothing in front of the player, at least 200 by 200 pixels, and the film may always go on without an answer.
window.videoQuestions=(()=>{
"use strict";
const site=typeof i18n!=="undefined",lang=site?i18n.lang:"fa",pick=site?i18n.pick:x=>typeof x==="string"?x:x?x.fa||x.en||x.tr||"":"";
const T={
 fa:{q:"سؤال",start:"فیلم را پخش کن",startText:"فیلم وسط کار می‌ایستد و سؤال همین‌جا می‌آید.",skip:"بدون جواب ادامه بده",right:"آفرین، درست است",wrong:"نزدیک بود!",again:"دوباره ببین",retry:"دوباره جواب بده",on:"ادامهٔ فیلم",end:"آفرین، تمام شد",score:(a,b)=>`${a} جواب درست از ${b}`,bad:"ویدیو باز نشد",badText:"این فیلم اینجا پخش نمی‌شود.",open:"باز کردن در یوتیوب",film:"ویدیوی درس"},
 en:{q:"Question",start:"Play the film",startText:"The film stops on its way and the question appears here.",skip:"Go on without answering",right:"Well done, that's right",wrong:"Almost!",again:"Watch again",retry:"Answer again",on:"Go on",end:"Well done, finished",score:(a,b)=>`${a} of ${b} correct`,bad:"The video did not open",badText:"This film can't be played here.",open:"Open on YouTube",film:"Lesson video"},
 tr:{q:"Soru",start:"Filmi başlat",startText:"Film arada durur ve soru burada çıkar.",skip:"Cevaplamadan devam et",right:"Aferin, doğru",wrong:"Az kaldı!",again:"Tekrar izle",retry:"Tekrar cevapla",on:"Filme devam",end:"Aferin, bitti",score:(a,b)=>`${b} sorudan ${a} doğru`,bad:"Video açılmadı",badText:"Bu film burada oynatılamıyor.",open:"YouTube'da aç",film:"Ders videosu"}}[lang];
const num=n=>lang==="fa"?String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]):String(n);
const clock=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s%60).padStart(2,"0")};
function el(tag,props={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(props)){if(v==null)continue;if(k==="class")e.className=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(k in e&&k!=="list")e[k]=v;else e.setAttribute(k,v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
document.head.append(el("style",{},`
.vq [hidden]{display:none!important}.vq{display:grid;gap:12px;margin-bottom:14px}.vq>*{min-width:0}.vq h2{font-size:19px;margin:0}.vq h2:focus{outline:0}.vq p{margin:4px 0 0}
.vq-film{position:sticky;top:0;z-index:13;background:#000;padding-bottom:6px}.vq-film>*{display:block;width:100%;aspect-ratio:16/9;min-height:200px;border:0;background:#111}
.vq-edit .vq-film{position:static;max-width:480px}
.vq-stops{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:3px}.vq-stops button{flex:1 0 auto;min-width:84px;padding:6px 8px;font-size:14px;display:block;line-height:1.5}.vq-stops small{display:block}.vq-stops .now{outline:2px solid var(--cream)}.vq-stops .good{color:var(--ok);border-color:var(--ok)}.vq-stops .bad{color:var(--bad);border-color:var(--bad)}
.vq-box{display:grid;gap:12px}.vq-box .glass{padding:16px 20px}.vq-german{font-size:20px;font-weight:500;text-align:center}
button.vq-option{width:100%;min-height:54px;padding:10px 22px;font-size:18px;text-align:start;justify-content:start;opacity:1}button.vq-option.good{outline:2px solid var(--ok);color:var(--ok)}button.vq-option.bad{outline:2px solid var(--bad);color:var(--bad)}
.vq-options{display:grid;gap:12px}.vq-options.two{grid-template-columns:1fr 1fr}.vq-options.two .vq-option{justify-content:center;text-align:center}
.vq-row{display:flex;flex-wrap:wrap;gap:10px}.vq-row button{flex:1}
.vq-q{border:1px solid var(--line);border-radius:22px;padding:14px;display:grid;gap:10px}.vq-q label{display:grid;gap:4px;min-width:0}.vq-q label>span{font-weight:500}.vq-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
.vq-two{display:grid;align-items:end;grid-template-columns:1fr 1fr;gap:10px}.vq-opt{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center}.vq-opt input[type=radio]{width:22px;height:22px;min-height:0}.vq-ltr{direction:ltr;text-align:left}`));

function youtubeId(url){let u;try{u=new URL(url)}catch(e){return""}
 const id=/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)?u.searchParams.get("v")||u.pathname.split("/").pop():u.hostname==="youtu.be"?u.pathname.slice(1):"";return/^[\w-]{6,20}$/.test(id)?id:""}
let api;function youtube(){return api=api||new Promise((ok,no)=>{if(window.YT&&YT.Player)return ok();const before=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{before&&before();ok()};const s=el("script",{src:"https://www.youtube.com/iframe_api"});s.onerror=()=>{api=null;s.remove();no(new Error("YouTube is not reachable"))};document.head.append(s)})}
// One small interface for both kinds of film. onFail is called when it cannot be played.
function film(holder,url,onReady,onFail){
 const id=youtubeId(url);let p=null,ready=false,dead=false;
 if(!id){let ok=false;try{ok=new URL(url).protocol==="https:"}catch(e){}if(!ok){onFail();return null}
  const v=el("video",{src:url,controls:true,playsInline:true,preload:"metadata",onloadedmetadata:()=>{ready=true;onReady()},onerror:onFail});holder.replaceChildren(v);
  return{now:()=>v.currentTime,play:()=>v.play().catch(()=>{}),pause:()=>v.pause(),seek:t=>v.currentTime=t,ready:()=>ready,stop(){v.pause()}}}
 const spot=el("div");holder.replaceChildren(spot);const slow=setTimeout(()=>{if(!ready)onFail()},15000);
 youtube().then(()=>{if(dead)return;p=new YT.Player(spot,{videoId:id,playerVars:{playsinline:1,rel:0,hl:lang,origin:location.origin},events:{onReady(){ready=true;clearTimeout(slow);onReady()},onError(){clearTimeout(slow);onFail()}}})},()=>{clearTimeout(slow);if(!dead)onFail()});
 return{now:()=>ready?p.getCurrentTime()||0:0,play:()=>ready&&p.playVideo(),pause:()=>ready&&p.pauseVideo(),seek:t=>ready&&p.seekTo(t,true),ready:()=>ready,stop(){dead=true;clearTimeout(slow);try{p&&p.destroy()}catch(e){}}}}

function play(root,url,questions){
 const Q=(Array.isArray(questions)?questions:[]).filter(q=>q&&q.at>0&&Array.isArray(q.options)).sort((a,b)=>a.at-b.at),given=Q.map(()=>null),holder=el("div",{class:"vq-film"}),stops=el("div",{class:"vq-stops",hidden:!Q.length}),box=el("div",{class:"vq-box"});
 let last=0,open=-1,failed=false;root.classList.add("vq");root.replaceChildren(holder,stops,box);
 const from=i=>Q[i].from??(i?Q[i-1].at:0);
 function draw(){if(failed)return;
  stops.replaceChildren(...Q.map((q,i)=>el("button",{type:"button",class:(i===open?"now ":"")+(given[i]==null?"":given[i]===q.answer_index?"good":"bad"),onclick:()=>part(i)},`${T.q} ${num(i+1)}${given[i]==null?"":given[i]===q.answer_index?" ✓":" ✕"}`,el("small",{},num(clock(q.at))))));
  if(!Q.length)return box.replaceChildren();
  if(open<0){const done=given.every(g=>g!=null);return box.replaceChildren(el("section",{class:"panel glass"},el("h2",{},done?T.end:T.start),el("p",{},done?T.score(num(given.filter((g,i)=>g===Q[i].answer_index).length),num(Q.length)):T.startText)))}
  const q=Q[open],g=given[open],done=g!=null,right=done&&g===q.answer_index,why=pick(q.why),short=q.options.every(o=>pick(o).length<=14);
  // After a wrong answer the teacher explains and the same question can be answered again, so the right option is not marked.
  box.replaceChildren(el("h2",{tabIndex:-1,dir:"auto"},pick(q.prompt)),...(q.german?[el("section",{class:"panel glass vq-german"},el("bdi",{dir:"ltr",lang:"de"},q.german))]:[]),
   el("div",{class:"vq-options"+(short?" two":"")},q.options.map((o,i)=>el("button",{type:"button",dir:"auto",class:"vq-option glass"+(done&&i===g?right?" good":" bad":""),disabled:done,onclick:()=>{given[open]=i;draw();box.lastElementChild.scrollIntoView({block:"nearest",behavior:"smooth"})}},pick(o)+(done&&i===g?right?" ✓":" ✕":"")))),
   el("div",{role:"status"},done&&el("section",{class:"panel glass"},el("h2",{},right?T.right:T.wrong),why&&el("p",{dir:"auto"},why))),
   el("div",{class:"vq-row"},done&&el("button",{type:"button",onclick:()=>part(open)},T.again),done&&!right&&el("button",{type:"button",class:"main",onclick:()=>{given[open]=null;draw();box.querySelector("h2").focus()}},T.retry),el("button",{type:"button",class:right?"main":"",onclick:goOn},done?T.on:T.skip)))}
 function goOn(){last=f.now()||last;open=-1;f.play();draw();holder.scrollIntoView({block:"nearest",behavior:"smooth"})}
 function part(i){if(!f||!f.ready())return;given[i]=null;open=-1;last=from(i);f.seek(last);f.play();draw()}
 // Only a stop that the film really plays through counts; jumping ahead asks nothing.
 function tick(){if(!root.isConnected){clearInterval(timer);f&&f.stop();return}if(failed||!f||!f.ready())return;
  const now=f.now(),i=Q.findIndex((q,n)=>given[n]==null&&n!==open&&last<q.at&&now>=q.at&&now-last<2);last=now;
  if(i>=0){open=i;f.pause();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});draw();box.querySelector("h2").focus({preventScroll:true})}}
 function fail(){failed=true;const id=youtubeId(url);stops.hidden=true;box.replaceChildren(el("section",{class:"panel glass"},el("h2",{},T.bad),el("p",{},T.badText,id&&" ",id&&el("a",{href:"https://www.youtube.com/watch?v="+id,target:"_blank",rel:"noopener",style:"color:inherit"},T.open))))}
 const f=film(holder,url,draw,fail);draw();if(!f)return;const timer=setInterval(tick,200)}

/* The form. Panels are in Persian only. get() gives the list or throws a Persian sentence. */
const LANGS={fa:"فارسی",en:"انگلیسی",tr:"ترکی"},latin=s=>String(s).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫",".");
function seconds(text){const s=latin(text).trim();if(!s)return null;const m=/^(?:(?:(\d+):)?(\d+):)?(\d+(?:\.\d+)?)$/.exec(s);return m?(+m[1]||0)*3600+(+m[2]||0)*60+ +m[3]:NaN}
const show=s=>s==null?"":clock(s)+(s%1?String(Math.round(s%1*10)/10).slice(1):"");
// o: lang (language of question and explanation), choose (show a language menu), url() for the film, change()
function editor(value,o){
 let language=o.lang||"fa",f=null,seq=0;const changed=()=>o.change&&o.change(),name="vq"+Math.random().toString(36).slice(2);
 let list=(value||[]).map(q=>"answer"in q?q:({at:show(q.at),from:show(q.from),prompt:{...q.prompt},german:q.german||"",options:q.options.map(x=>typeof x==="object"?{...x}:x),answer:q.answer_index,why:{...q.why}}));
 const rows=el("div",{class:"vq"}),holder=el("div",{class:"vq-film",hidden:true}),note=el("p",{class:"muted",hidden:true}),here=el("button",{type:"button",hidden:true,onclick:()=>{const t=Math.round(f.now()*10)/10;f.pause();add(show(Math.max(1,t)))}},"سؤال در همین لحظهٔ فیلم");
 const opt=x=>typeof x==="object"?x[language]||"":x;
 function input(label,v,set,p={}){const{area,...rest}=p;return el("label",{},el("span",{},label),el(area?"textarea":"input",{value:v,dir:"auto",maxLength:500,oninput:e=>{set(e.target.value);changed()},...rest}))}
 function draw(){rows.replaceChildren(...list.map((q,i)=>el("div",{class:"vq-q"},
  el("div",{class:"vq-head"},el("b",{},`سؤال ${num(i+1)}`),el("button",{type:"button",class:"bad danger",onclick:()=>{list.splice(i,1);changed();draw()}},"حذف سؤال")),
  el("div",{class:"vq-two"},input("فیلم کجا بایستد؟",q.at,v=>q.at=v,{class:"ltr vq-ltr",dir:"ltr",placeholder:"1:25",maxLength:12}),input("دوباره دیدن از (اختیاری)",q.from,v=>q.from=v,{class:"ltr vq-ltr",dir:"ltr",placeholder:"1:05",maxLength:12})),
  input("سؤال",q.prompt[language]||"",v=>q.prompt[language]=v,{placeholder:"با چه می‌روند؟"}),input("جملهٔ آلمانی (اختیاری)",q.german,v=>q.german=v,{class:"ltr vq-ltr",dir:"ltr",lang:"de",placeholder:"Wir fahren mit ___ U-Bahn."}),
  el("div",{class:"vq-box"},el("b",{},"جواب‌ها؛ دایرهٔ کنار جواب درست را بزن"),q.options.map((x,n)=>el("div",{class:"vq-opt"},el("input",{type:"radio",name:name+i,checked:q.answer===n,"aria-label":`جواب ${num(n+1)} درست است`,onchange:()=>{q.answer=n;changed()}}),el("input",{value:opt(x),dir:"auto",maxLength:200,"aria-label":`جواب ${num(n+1)}`,oninput:e=>{if(typeof x==="object")x[language]=e.target.value;else q.options[n]=x=e.target.value;changed()}}),el("button",{type:"button","aria-label":`حذف جواب ${num(n+1)}`,disabled:q.options.length<3,onclick:()=>{q.options.splice(n,1);if(q.answer===n)q.answer=-1;else if(q.answer>n)q.answer--;changed();draw()}},"✕"))),
   q.options.length<6&&el("div",{},el("button",{type:"button",onclick:()=>{q.options.push("");changed();draw()}},"یک جواب دیگر"))),
  input("توضیح بعد از جواب (اختیاری)",q.why[language]||"",v=>q.why[language]=v,{area:true,maxLength:1500,placeholder:"بعد از mit همیشه Dativ می‌آید."}))))}
 function add(at=""){list.push({at,from:"",prompt:{},german:"",options:["","",""],answer:-1,why:{}});changed();draw();const r=rows.lastElementChild;r.scrollIntoView({block:"nearest"});r.querySelectorAll("input")[at?2:0].focus({preventScroll:true})}
 function load(){if(f){f.stop();f=null}here.hidden=true;note.hidden=true;const url=o.url();if(!url){note.textContent="اول لینک فیلم را بنویس.";note.hidden=false;return}holder.hidden=false;const mine=++seq;
  f=film(holder,url,()=>{if(mine===seq)here.hidden=false},()=>{if(mine!==seq)return;holder.hidden=true;note.textContent="فیلم اینجا باز نشد. زمان را از روی فیلم در یوتیوب ببین و با دست بنویس.";note.hidden=false})}
 draw();
 const tools=el("div",{class:"vq-row"},o.url&&el("button",{type:"button",onclick:load},"باز کردن فیلم اینجا"),here,el("button",{type:"button",onclick:()=>add()},"اضافه کردن سؤال"));
 const menu=o.choose&&el("label",{},el("span",{},"زبان سؤال و توضیح"),el("select",{onchange:e=>{language=e.target.value;draw()}},Object.entries(LANGS).map(([k,n])=>el("option",{value:k,selected:k===language},n))));
 return{el:el("div",{class:"vq vq-edit"},menu,holder,note,rows,tools),
  raw:()=>list,setLang(l){if(l===language)return;for(const q of list)for(const k of["prompt","why"])if(q[k][language]&&!q[k][l]){q[k][l]=q[k][language];delete q[k][language]}language=l},
  get(){
   const clean=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.trim()]).filter(([,v])=>v));
   const out=list.map((q,i)=>{const n=`سؤال ${num(i+1)}: `,at=seconds(q.at),from=seconds(q.from),prompt=clean(q.prompt),why=clean(q.why),options=q.options.map(x=>typeof x==="object"?clean(x):x.trim());
    if(at==null)throw n+"بنویس فیلم کجا بایستد.";if(Number.isNaN(at)||Number.isNaN(from))throw n+"زمان را مثل 1:25 بنویس.";if(at<1)throw n+"زمان باید دست‌کم یک ثانیه بعد از شروع باشد.";if(at>43200)throw n+"این زمان خیلی دیر است.";if(from!=null&&from>=at)throw n+"«دوباره دیدن از» باید قبل از ایستادن فیلم باشد.";
    if(!Object.keys(prompt).length)throw n+"متن سؤال را بنویس.";if(options.some(x=>typeof x==="object"?!Object.keys(x).length:!x))throw n+"همهٔ جواب‌ها را بنویس یا جواب خالی را حذف کن.";if(!(q.answer>=0))throw n+"جواب درست را انتخاب کن.";
    const r={at,prompt,options,answer_index:q.answer};if(from!=null)r.from=from;if(q.german.trim())r.german=q.german.trim();if(Object.keys(why).length)r.why=why;return r}).sort((a,b)=>a.at-b.at);
   if(out.length>40)throw"بیشتر از ۴۰ سؤال نمی‌شود.";for(let i=1;i<out.length;i++)if(out[i].at===out[i-1].at)throw`دو سؤال در زمان ${clock(out[i].at)} هستند. زمان یکی را عوض کن.`;return out}}}
return{play,editor,youtubeId}})();
