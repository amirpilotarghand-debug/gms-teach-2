// Optional sign-in with Google, and the learner's progress kept in their account.
// Uses state, seed, STORE, wordsReady and the render functions from index.html, which calls account.changed() after each save.
// The browser copy is what the pages use. state.sync holds what the server had last time, so only
// real changes are sent and two devices never erase each other's progress.
const account=(()=>{
"use strict";
const URL_="https://cjthxjtmqufvqkoxulox.supabase.co",KEY="sb_publishable_mepSg2Agg-L0A9QYfAxQKg_7zxZ5-gn";
const BACK=new URLSearchParams(location.search+"&"+(location.hash.includes("error=")?location.hash.slice(1):""));
const IN_APP=/FBAN|FBAV|Instagram|; wv\)/.test(navigator.userAgent);
const $=id=>document.getElementById(id),EMPTY="[0,null,null,null]",PAGE=1000,MAX_OWN=2000,DAY=864e5;
let db=null,user=null,points=null,note="",status="",timer=0,running=null,again=false;

function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e}
function client(){return client.p=client.p||new Promise((ok,no)=>{const s=el("script",{src:"/vendor/supabase-js-2.121.0.js",onload:()=>ok(db=supabase.createClient(URL_,KEY,{auth:{flowType:"pkce"}})),onerror:()=>{client.p=null;s.remove();no(new Error("offline"))}});document.head.append(s)})}
async function q(request){const{data,error}=await request;if(error)throw error;return data}

// ---- One value per word: [known, last quiz answer "c" or "w", marathon step, day it is due]
const isOwn=w=>!w.id&&!seed.some(s=>s.word===w.word)&&w.word.length<=200&&w.meaning;
function read(){
 const known=new Set(state.learned),results=state.results||{},steps=state.steps||{},cards={},own={};
 const value=(w,key)=>JSON.stringify([known.has(w.word)?1:0,results[w.word]||null,...(steps[key]||[null,null])]);
 for(const w of state.words)if(w.id)cards[w.id]=value(w,w.id);else if(isOwn(w)&&Object.keys(own).length<MAX_OWN)own[w.word]=value(w,w.word);
 return{cards,own}}
function write(kind,values){
 const known=new Set(state.learned),results=state.results=state.results||{},byWord=new Map();
 for(const w of state.words){const key=kind==="cards"?w.id:!w.id&&w.word;if(!key||!(key in values))continue;
  const[k,r,step,due]=JSON.parse(values[key]),seen=byWord.get(w.word)||[0,null];
  byWord.set(w.word,[k||seen[0],r||seen[1]]);
  if(step===null){if(state.steps)delete state.steps[key]}else(state.steps=state.steps||{})[key]=[step,due]}
 for(const[word,[k,r]]of byWord){k?known.add(word):known.delete(word);r?results[word]=r:delete results[word]}
 state.learned=[...known]}
// Field by field: what changed here since the last sync wins, everything else comes from the server.
function merge(here,base,there){
 const h=JSON.parse(here),b=JSON.parse(base||EMPTY),t=JSON.parse(there||EMPTY),pick=i=>h[i]!==b[i]?h[i]:t[i];
 let from=h[2]!==b[2]||h[3]!==b[3]?h:t;
 if(!base&&h[2]!==null&&t[2]!==null)from=h[2]>=t[2]?h:t;
 return JSON.stringify([pick(0),pick(1),from[2],from[3]])}
const toRow=v=>{const[k,r,step,due]=JSON.parse(v);return{known:!!k,last_quiz:r&&(r==="c"?"right":"wrong"),step,due_on:due===null?null:new Date(due*DAY).toISOString().slice(0,10)}};
const toValue=r=>JSON.stringify([r.known?1:0,r.last_quiz&&(r.last_quiz==="right"?"c":"w"),r.step,r.due_on&&Date.parse(r.due_on)/DAY]);
const keep=()=>localStorage.setItem(STORE,JSON.stringify(state));
const freshSync=id=>({user:id,cards:{},own:{},lessons:{},score:0,reviews:0,plan:null});

async function rows(table,columns,key){const all=[];for(let from=0;;from+=PAGE){const page=await q(db.from(table).select(columns).order(key).range(from,from+PAGE-1));all.push(...page);if(page.length<PAGE)return all}}
async function download(){
 const[cards,own,lessons,stats]=await Promise.all([rows("flashcard_progress","flashcard_id,known,last_quiz,step,due_on","flashcard_id"),rows("user_words","word,meaning,emoji,known,last_quiz,step,due_on","word"),rows("lesson_progress","lesson_id,completed,score","lesson_id"),q(db.from("learner_stats").select("quiz_score,reviews,plan").maybeSingle())]);
 return{cards:Object.fromEntries(cards.map(r=>[r.flashcard_id,toValue(r)])),own:Object.fromEntries(own.map(r=>[r.word,toValue(r)])),words:own,lessons:Object.fromEntries(lessons.filter(r=>r.completed).map(r=>[r.lesson_id,r.score??0])),stats:stats||{quiz_score:0,reviews:0,plan:null}}}

// Takes the account's part out of this browser, so the next person does not get it.
function takeOut(){
 const s=state.sync;if(!s)return;const now=read();
 for(const kind of["cards","own"]){const left={};for(const k in now[kind])if(s[kind][k]===now[kind][k])left[k]=EMPTY;write(kind,left)}
 state.words=state.words.filter(w=>w.id||!isOwn(w)||!(w.word in s.own));
 for(const id in s.lessons)if(state.lessons?.[id]===s.lessons[id])delete state.lessons[id];
 state.score=Math.max(0,state.score-s.score);state.reviews=Math.max(0,state.reviews-s.reviews);
 if(JSON.stringify(state.plan||null)===JSON.stringify(s.plan))delete state.plan;
 delete state.sync;keep()}

async function pull(){
 const uid=user.id,there=await download();if(!user||user.id!==uid)return;
 if(state.sync&&state.sync.user!==uid)takeOut();
 const s=state.sync||freshSync(uid);
 // A word this browser had synced and the account no longer has was removed on another device.
 state.words=state.words.filter(w=>w.id||!(w.word in s.own)||w.word in there.own);
 const have=new Set(state.words.filter(w=>!w.id).map(w=>w.word));
 for(const w of there.words)if(!have.has(w.word))state.words.push({word:w.word,meaning:w.meaning,emoji:w.emoji||"💡",level:"A2"});
 const now=read();
 for(const kind of["cards","own"]){const merged={};for(const k in now[kind])merged[k]=merge(now[kind][k],s[kind][k],there[kind][k]);write(kind,merged)}
 for(const id in there.lessons)(state.lessons=state.lessons||{})[id]=Math.max(state.lessons[id]??0,there.lessons[id]);
 state.score+=there.stats.quiz_score-s.score;state.reviews+=there.stats.reviews-s.reviews;
 if(there.stats.plan&&JSON.stringify(state.plan||null)===JSON.stringify(s.plan))state.plan=there.stats.plan;
 state.sync={user:uid,cards:there.cards,own:there.own,lessons:there.lessons,score:there.stats.quiz_score,reviews:there.stats.reviews,plan:there.stats.plan};
 keep();redraw()}

async function push(){
 const s=state.sync,now=read();if(!s||!user||s.user!==user.id)return;
 const changed=kind=>Object.keys(now[kind]).filter(k=>now[kind][k]!==(s[kind][k]||(kind==="cards"?EMPTY:"")));
 const cards=changed("cards"),own=changed("own"),words=new Map(state.words.filter(w=>!w.id).map(w=>[w.word,w]));
 const done=(kind,keys)=>{for(const k of keys)s[kind][k]=now[kind][k];keep()};
 if(cards.length){await q(db.from("flashcard_progress").upsert(cards.map(k=>({user_id:s.user,flashcard_id:k,...toRow(now.cards[k])})),{onConflict:"user_id,flashcard_id"}));done("cards",cards)}
 if(own.length){await q(db.from("user_words").upsert(own.map(k=>({user_id:s.user,word:k,meaning:words.get(k).meaning.slice(0,300),emoji:[...(words.get(k).emoji||"")].slice(0,8).join("").slice(0,16),...toRow(now.own[k])})),{onConflict:"user_id,word"}));done("own",own)}
 const lessons=Object.keys(state.lessons||{}).filter(id=>state.lessons[id]>(s.lessons[id]??-1));
 if(lessons.length){const sent=Object.fromEntries(lessons.map(id=>[id,state.lessons[id]]));await q(db.from("lesson_progress").upsert(lessons.map(id=>({user_id:s.user,lesson_id:id,completed:true,score:sent[id]})),{onConflict:"user_id,lesson_id"}));Object.assign(s.lessons,sent);keep()}
 const score=state.score-s.score,reviews=state.reviews-s.reviews;
 if(score>0||reviews>0){const r=await q(db.rpc("add_learner_stats",{add_score:Math.max(0,score),add_reviews:Math.max(0,reviews)})),row=Array.isArray(r)?r[0]:r;
  state.score+=row.quiz_score-s.score-score;state.reviews+=row.reviews-s.reviews-reviews;s.score=row.quiz_score;s.reviews=row.reviews;keep();renderStats()}
 const plan=JSON.stringify(state.plan||null);
 if(plan!==JSON.stringify(s.plan)){await q(db.from("learner_stats").upsert({user_id:s.user,plan:JSON.parse(plan)},{onConflict:"user_id"}));s.plan=JSON.parse(plan);keep()}}

// One run at a time. Returns true when everything is saved.
function run(full){
 if(running){again=again||(full?"full":"push");return running}
 running=(async()=>{let job=full?"full":"push";
  try{while(job){again=false;say("در حال ذخیره…");await wordsReady;if(!user)return false;if(job==="full"||!state.sync||state.sync.user!==user.id)await pull();await push();job=again}
   say("پیشرفتت در حسابت ذخیره است.");return true}
  catch(e){console.error("Progress sync failed",e);say("ذخیره در حساب انجام نشد. پیشرفتت روی این دستگاه مانده و دوباره امتحان می‌کنم.");clearTimeout(timer);timer=setTimeout(()=>run(true),60000);return false}
  finally{running=null;again=false}})();
 return running}
function changed(){if(!user||!state.sync)return;clearTimeout(timer);timer=setTimeout(()=>run(false),1500)}
document.addEventListener("visibilitychange",()=>{if(!user)return;clearTimeout(timer);run(document.visibilityState==="visible")});
addEventListener("online",()=>user&&run(true));

// ---- Pages
const visible=id=>!$(id).classList.contains("hide");
function redraw(){renderStats();renderCard();if(visible("words"))renderWords();if(visible("review"))renderReview();if(visible("progress")){renderProgress();window.coursePage?.("progress")}}
function say(text){status=text;const p=$("syncStatus");if(p)p.textContent=text}
const name=()=>user.user_metadata?.full_name||user.user_metadata?.name||user.email||"";
async function login(){note="";try{await client();const{error}=await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+"/",queryParams:{prompt:"select_account"}}});if(error)throw error}catch(e){console.error(e);note="ورود با Google باز نشد. اینترنتت را بررسی کن و دوباره بزن.";draw()}}
async function logout(){
 clearTimeout(timer);if(!await run(false)&&!confirm(i18n.tr("آخرین تغییرها هنوز در حسابت ذخیره نشده‌اند و با خروج از بین می‌روند. خارج می‌شوی؟")))return;
 const id=user.id;await db.auth.signOut({scope:"local"});user=null;points=null;if(state.sync&&state.sync.user===id)takeOut();redraw();draw()}
async function remove(){
 if(!confirm(i18n.tr("حسابت برای همیشه پاک شود؟ پیشرفت ذخیره‌شده، امتیازها، خریدها و اگر معلم هستی درخواست معلمی‌ات هم پاک می‌شوند. این کار برگشت ندارد.")))return;
 try{clearTimeout(timer);if(running)await running;await q(db.rpc("delete_my_account"))}catch(e){console.error(e);note=e.code==="42501"?"حساب مدیر از اینجا پاک نمی‌شود.":"پاک کردن حساب انجام نشد. دوباره امتحان کن.";return draw()}
 user=null;points=null;delete state.sync;keep();await db.auth.signOut({scope:"local"}).catch(()=>{});note="حسابت پاک شد. پیشرفتت فقط روی همین دستگاه مانده است.";draw()}
// Clears the account first, so the old progress does not come back with the next sync.
async function reset(){
 if(!user)return true;clearTimeout(timer);if(running)await running;
 try{for(const t of["flashcard_progress","user_words","lesson_progress","learner_stats"])await q(db.from(t).delete().eq("user_id",user.id));return true}
 catch(e){console.error(e);alert(i18n.tr("پیشرفت حسابت پاک نشد. اینترنتت را بررسی کن و دوباره امتحان کن."));return false}}

function draw(){
 $("accountButton").classList.toggle("hide",!!user);$("hello").textContent="سلام، "+(user?name():"کاربر مهمان");$("avatar").replaceChildren(user?[...name()][0]||"":Object.assign(document.createElement("template"),{innerHTML:'<svg class="ico" aria-hidden="true"><use href="#i-user"/></svg>'}).content);
 $("storageNote").textContent=user?"پیشرفتت در حسابت ذخیره می‌شود.":"پیشرفتت روی همین دستگاه ذخیره می‌شود. با ورود، در حسابت می‌ماند.";
 const warn=note&&el("p",{className:"account-note",role:"alert",textContent:note});
 $("accountBox").replaceChildren(...(user?[
  el("h2",{textContent:name(),dir:"auto"}),el("p",{className:"muted",dir:"ltr",style:"text-align:right",textContent:user.email||""}),warn,
  el("p",{id:"syncStatus",ariaLive:"polite",textContent:status}),
  points!==null&&el("p",{},"امتیاز حساب: ",el("b",{textContent:points})),
  el("p",{className:"muted",textContent:"واژه‌های یادگرفته، درس‌ها، نتیجهٔ آزمون‌ها و واژه‌هایی که خودت وارد کرده‌ای، روی هر گوشی یا کامپیوتری که وارد شوی همراهت هستند."}),
  el("div",{className:"row"},el("button",{className:"secondary",textContent:"خروج از حساب",onclick:logout}),el("button",{className:"ghost danger",textContent:"پاک کردن حساب",onclick:remove}))
 ]:[
  el("h2",{textContent:"خوش آمدید"}),el("p",{className:"muted",textContent:"با ورود، پیشرفتت در حسابت می‌ماند و روی هر گوشی یا کامپیوتری ادامه می‌دهی. بدون ورود هم می‌توانی از سایت استفاده کنی."}),warn,
  IN_APP&&el("p",{className:"account-note",textContent:"Google داخل این برنامه باز نمی‌شود. این صفحه را در Chrome یا Safari باز کن."}),
  el("button",{className:"main",textContent:"ورود با Google",onclick:login}),
  el("p",{className:"muted",style:"margin-top:14px;font-size:13px",textContent:"از Google فقط نام، ایمیل و عکس نمایه‌ات را می‌گیریم. رمزت را نمی‌بینیم. هر وقت بخواهی می‌توانی حسابت را پاک کنی. اگر اولین بار است، حسابت خودش ساخته می‌شود."})
 ]).filter(Boolean))}

async function signedIn(session){
 user=session.user;draw();run(true);
 try{points=await q(db.rpc("claim_login_points"));
  await q(db.from("profiles").upsert({user_id:user.id,display_name:[...name()].slice(0,60).join(""),ui_language:i18n.lang},{onConflict:"user_id",ignoreDuplicates:true}));
  if(!i18n.chosen()){const p=await q(db.from("profiles").select("ui_language").maybeSingle());if(p?.ui_language&&p.ui_language!==i18n.lang&&visible("profile")){await running;i18n.set(p.ui_language)}}}
 catch(e){console.error("Profile or points failed",e)}draw()}
async function start(){
 draw();$("accountButton").onclick=()=>{go("profile");draw()};
 const returning=BACK.has("code")||BACK.has("error");
 // The library is large, so visitors who never signed in do not load it.
 if(!returning&&!localStorage.getItem("sb-cjthxjtmqufvqkoxulox-auth-token"))return;
 try{await client();const{data:{session}}=await db.auth.getSession();
  if(BACK.has("error"))history.replaceState(null,"",location.pathname);
  if(session)signedIn(session);
  else if(returning)note=BACK.get("error")==="access_denied"?"ورود با Google لغو شد.":"ورود با Google انجام نشد. دوباره امتحان کن.";
  if(returning){go("profile");draw()}
  // Signing in or out in another tab, or a sign-in that has expired.
  db.auth.onAuthStateChange((event,s)=>{const id=s?s.user.id:null;if(event==="INITIAL_SESSION"||id===(user&&user.id))return;setTimeout(()=>{if(s)signedIn(s);else{user=null;points=null;draw()}})})}
 catch(e){console.error("Sign-in failed",e);if(returning){note="اتصال برقرار نشد. اینترنتت را بررسی کن و دوباره امتحان کن.";go("profile");draw()}}}
start();
// The interface language. A signed-in learner takes it along to other devices.
async function language(code){if(user)try{await q(db.from("profiles").update({ui_language:code}).eq("user_id",user.id))}catch(e){console.error("Language not saved in the account",e)}i18n.set(code)}
// The access token for the smart teacher, renewed when it is old. Null for a visitor.
async function token(){if(!user)return null;try{const{data}=await db.auth.getSession();return data.session?.access_token||null}catch(e){console.error(e);return null}}
return{changed,reset,language,token}})();
