"use strict";
/* Reads a finished lesson from pasted text or a file (xlsx, docx, csv, txt) for teacher.html.
   Everything happens in the browser; nothing is uploaded. */
const LessonImport=(()=>{
 const MAX_FILE=5*1024*1024,MAX_WORDS=500;
 const fail=text=>{throw Object.assign(new Error(text),{shown:true})};
 const clean=t=>String(t??"").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,"").replace(/\u00a0/g," ").trim();
 // One spelling for names that people type in several ways.
 const norm=t=>clean(t).toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\s]+/g,"").replace(/[ءٔ]/g,"");
 const persian=t=>/[\u0600-\u06ff]/.test(t),latin=t=>/[a-zäöüß]/i.test(t);

 /* Text: headings are optional, and lines before any heading are words. */
 const FIELD={__proto__:null,عنوان:"title",عنواندرس:"title",موضوع:"topic",سطح:"level",ویدیو:"video_url",ویدئو:"video_url",لینکویدیو:"video_url",لینکویدئو:"video_url"};
 const SECTION={__proto__:null,لغتها:"words",لغات:"words",لغت:"words",واژهها:"words",واژگان:"words",کلمات:"words",کلمهها:"words",wortschatz:"words",wörter:"words",vokabeln:"words",گرامر:"grammar",دستورزبان:"grammar",grammatik:"grammar",مثالها:"examples",مثال:"examples",beispiele:"examples"};
 function parseText(text){
  const out={title:"",topic:"",level:"",video_url:"",grammar:{title:"",explanation:"",examples:""},words:[]},rows=[],explanation=[],examples=[];let part="words";
  for(const raw of String(text).split(/\r\n?|\n/)){
   const line=clean(raw);if(!line){if(part==="grammar")explanation.push("");continue}
   const m=line.match(/^([^:：]{2,20})[:：]\s*(.*)$/),name=norm(m?m[1]:line),value=m?m[2].trim():"";
   if(m&&FIELD[name]){out[FIELD[name]]=value;continue}
   const next=SECTION[name];
   if(next&&!(part==="words"&&latin(name)&&value)){part=next;if(value){if(next==="grammar")out.grammar.title=value;else(next==="words"?rows:examples).push(next==="words"?splitLine(value):value)}continue}
   if(part==="words")rows.push(splitLine(raw));else(part==="grammar"?explanation:examples).push(line)}
  out.grammar.explanation=explanation.join("\n").replace(/\n{3,}/g,"\n\n").trim();out.grammar.examples=examples.join("\n");
  out.level=(out.level.match(/[ABC][12]/i)||[""])[0].toUpperCase();
  return{...out,...toWords(rows)}}
 function splitLine(raw){
  if(raw.includes("\t"))return raw.split("\t");
  const line=clean(raw).replace(/^(\d{1,3}\s*[.)\-]|[•*\-–])\s+/,"");
  for(const sep of [/\s*\|\s*/,/\s*[;؛]\s*/,/\s*=\s*/,/\s+[-–—]\s+/,/\s*[:：]\s+/])if(sep.test(line))return line.replace(/^\|/,"").split(sep);
  const comma=line.match(/^([^,،]+)[,،]\s*([^,،]+)(?:[,،]\s*(.+))?$/);if(comma)return comma.slice(1).map(x=>x||"");
  const mixed=line.match(/^([^\u0600-\u06ff]+?)\s+([\u0600-\u06ff].*)$/);return mixed?mixed.slice(1):[line]}

 /* Rows of cells to words. A heading row decides the columns; without one the order is German, meaning, example. */
 const COLUMN={article:/^(artikel|article|آرتیکل|حرفتعریف)$/,de:/^(deutsch|german|almanca|wort|wörter|word|آلمانی|(کلمه|لغت|واژه)(آلمانی)?)$/,meaning:/^(bedeutung|übersetzung|meaning|translation|anlam|anlamı|persisch|farsi|persian|englisch|english|türkisch|türkçe|معنی|معنا|ترجمه|فارسی|انگلیسی|ترکی)$/,example:/^(beispiel|beispielsatz|satz|example|sentence|örnek|مثال|نمونه|جمله|جملهنمونه)$/};
 function toWords(rows){
  rows=rows.map(r=>r.map(clean)).filter(r=>r.some(Boolean));let map=null;
  if(rows.length){const found={};rows[0].forEach((c,i)=>{for(const k in COLUMN)if(!(k in found)&&COLUMN[k].test(norm(c)))found[k]=i});if("de"in found&&"meaning"in found){map=found;rows=rows.slice(1)}}
  let shortened=0;const cut=(t,n)=>{if(t.length>n){shortened++;return t.slice(0,n)}return t};
  const all=rows.map(r=>{let w;
   if(map)w=Object.fromEntries(Object.keys(COLUMN).map(k=>[k,map[k]===undefined?"":r[map[k]]||""]));
   else{const lead=()=>{r=r.slice(r.findIndex(Boolean))};lead();if(r.length>1&&/^\d+[.)]?$/.test(r[0])&&r.slice(1).some(Boolean)){r=r.slice(1);lead()}
    const article=r.length>1&&/^(der|die|das)$/i.test(r[0])?r[0]:"";if(article)r=r.slice(1);
    if(r.length>1&&persian(r[0])&&!latin(r[0])&&latin(r[1])&&!persian(r[1]))r=[r[1],r[0],...r.slice(2)];
    w={article,de:r[0]||"",meaning:r[1]||"",example:r.slice(2).filter(Boolean).join(" ")}}
   const m=w.de.match(/^(der|die|das)\s+(.+)$/i);if(m&&(!w.article||w.article.toLowerCase()===m[1].toLowerCase()))[,w.article,w.de]=m;
   w.article=w.article.toLowerCase();if(!/^(der|die|das)$/.test(w.article))w.article="";
   return{article:w.article,de:cut(w.de,120),meaning:cut(w.meaning,200),example:cut(w.example,300)}}).filter(w=>w.de||w.meaning);
  return{words:all.slice(0,MAX_WORDS),left:Math.max(0,all.length-MAX_WORDS),shortened}}

 function parseCsv(text){
  text=text.replace(/^\ufeff/,"");const first=text.split(/\r?\n/,1)[0],sep=["\t",";",","].map(s=>[first.split(s).length,s]).sort((a,b)=>b[0]-a[0])[0][1];
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=c}
   else if(c==='"'&&!cell)quoted=true;else if(c===sep){row.push(cell);cell=""}
   else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell=""}else if(c!=="\r")cell+=c}
  row.push(cell);rows.push(row);return rows}

 /* Word and Excel files are zip files with XML inside. */
 async function unzip(buffer){
  const v=new DataView(buffer),bytes=new Uint8Array(buffer),files={};let end=buffer.byteLength-22;
  while(end>=0&&v.getUint32(end,true)!==0x06054b50)end--;
  if(end<0)fail("این فایل باز نشد. شاید خراب است یا رمز دارد.");
  let at=v.getUint32(end+16,true);
  for(let n=v.getUint16(end+10,true);n>0;n--){const nameLength=v.getUint16(at+28,true),local=v.getUint32(at+42,true);
   files[new TextDecoder().decode(bytes.subarray(at+46,at+46+nameLength))]={method:v.getUint16(at+10,true),start:local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true),size:v.getUint32(at+20,true)};
   at+=46+nameLength+v.getUint16(at+30,true)+v.getUint16(at+32,true)}
  return async name=>{const f=files[name];if(!f)return null;let data=bytes.subarray(f.start,f.start+f.size);
   if(f.method===8)data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
   return new DOMParser().parseFromString(new TextDecoder().decode(data),"application/xml")}}
 const tags=(node,name)=>[...node.getElementsByTagNameNS("*",name)];
 async function readXlsx(buffer){
  const open=await unzip(buffer),book=await open("xl/workbook.xml"),links=await open("xl/_rels/workbook.xml.rels");if(!book||!links)fail("این فایل Excel باز نشد.");
  const sheet=tags(book,"sheet").find(s=>!/hidden/i.test(s.getAttribute("state")||"")),id=sheet&&[...sheet.attributes].find(a=>a.localName==="id"&&a.prefix).value;
  const target=(tags(links,"Relationship").find(r=>r.getAttribute("Id")===id)||fail("این فایل Excel باز نشد.")).getAttribute("Target");
  const page=await open(target.startsWith("/")?target.slice(1):"xl/"+target),strings=await open("xl/sharedStrings.xml");if(!page)fail("این فایل Excel باز نشد.");
  const text=n=>tags(n,"t").filter(t=>t.parentNode.localName!=="rPh").map(t=>t.textContent).join(""),shared=strings?tags(strings,"si").map(text):[];
  return tags(page,"row").map(row=>{const cells=[];for(const c of tags(row,"c")){const letters=(c.getAttribute("r")||"").replace(/\d+/g,""),i=letters?[...letters].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1:cells.length,type=c.getAttribute("t"),value=(tags(c,"v")[0]||{}).textContent||"";
    cells[i]=type==="s"?shared[value]:type==="inlineStr"?text(c):value}
   return Array.from(cells,x=>x||"")})}
 async function readDocx(buffer){
  const doc=await(await unzip(buffer))("word/document.xml");if(!doc)fail("این فایل Word باز نشد.");const lines=[];
  const text=node=>{let s="";for(const n of node.childNodes){if(n.localName==="t")s+=n.textContent;else if(n.localName==="tab")s+="\t";else if(n.localName==="br")s+="\n";else if(n.localName!=="pPr"&&n.localName!=="del")s+=text(n)}return s};
  const walk=node=>{for(const n of node.children){if(n.localName==="p")lines.push(text(n));else if(n.localName==="tr")lines.push([...n.children].filter(c=>c.localName==="tc").map(c=>tags(c,"p").map(text).join(" ").replace(/[\t\n]+/g," ")).join("\t"));else walk(n)}};
  walk(doc.documentElement);return lines.join("\n")}
 function decode(buffer){const b=new Uint8Array(buffer);
  if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder("utf-16le").decode(b);
  try{return new TextDecoder("utf-8",{fatal:true}).decode(b)}catch{fail("نوشته‌های این فایل درست خوانده نمی‌شود. آن را به شکل Excel ‏(xlsx) ذخیره کن، یا متنش را کپی کن.")}}
 async function readFile(file){
  if(file.size>MAX_FILE)fail("فایل بزرگ‌تر از ۵ مگابایت است.");
  const type=file.name.split(".").pop().toLowerCase(),buffer=await file.arrayBuffer();
  if((type==="xlsx"||type==="docx")&&typeof DecompressionStream==="undefined")fail("مرورگرت قدیمی است و این فایل را باز نمی‌کند. متن را کپی کن.");
  if(type==="xlsx")return{...parseText(""),...toWords(await readXlsx(buffer))};
  if(type==="docx")return parseText(await readDocx(buffer));
  if(type==="csv"||type==="tsv")return{...parseText(""),...toWords(parseCsv(decode(buffer)))};
  if(type==="txt")return parseText(decode(buffer));
  fail(type==="pdf"?"PDF را نمی‌توانیم بخوانیم. متنش را کپی کن و در کادر بگذار.":type==="xls"||type==="doc"?"این فایل نوع قدیمی است. آن را به شکل xlsx یا docx ذخیره کن.":"این نوع فایل خوانده نمی‌شود. فایل Excel، ‏Word، ‏CSV یا متن انتخاب کن.")}
 return{parseText,readFile}})();
