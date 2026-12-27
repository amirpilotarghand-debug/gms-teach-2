// The gold coin that turns slowly behind the glass on every page: a real 3D coin with GMS TEACH on the front and
// the Earth over the moon on the back. If it cannot be drawn, glass.css shows a still picture of the front.
(()=>{
"use strict";
const c=document.createElement("canvas");c.className="coin-bg";c.setAttribute("aria-hidden","true");document.body.prepend(c);
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
const g=c.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:"low-power"});if(!g)return;
const SECONDS=16,HALF=.135,N=96,BRIGHT=.8;
// x, y, z, then the kind of surface: 1 front, -1 back, 0 the ribbed edge.
const v=[],put=(a,r,z,k)=>v.push(Math.cos(a)*r,Math.sin(a)*r,z,k);
for(let i=0;i<N;i++){const a=i/N*2*Math.PI,b=(i+1)/N*2*Math.PI;
 for(const k of [1,-1]){put(0,0,HALF*k,k);put(k>0?a:b,1,HALF*k,k);put(k>0?b:a,1,HALF*k,k)}
 put(a,1,-HALF,0);put(b,1,-HALF,0);put(b,1,HALF,0);put(a,1,-HALF,0);put(b,1,HALF,0);put(a,1,HALF,0)}
const VS=`attribute vec4 p;uniform vec2 t;varying vec3 o;varying float k;
void main(){o=p.xyz;k=p.w;vec3 q=vec3(p.x*t.y+p.z*t.x,p.y,p.z*t.y-p.x*t.x);gl_Position=vec4(q.xy*.92*7.,-q.z*.5,7.-q.z);}`;
const FS=`precision highp float;uniform sampler2D front,back;uniform vec2 t;varying vec3 o;varying float k;
vec3 turn(vec3 n){return vec3(n.x*t.y+n.z*t.x,n.y,n.z*t.y-n.x*t.x);}
void main(){vec3 L=normalize(vec3(-.45,.55,.8)),c;
if(abs(k)>.5){vec3 n=turn(vec3(0.,0.,k));vec2 u=vec2(o.x*sign(k),-o.y)*.497+.5;
 c=k>0.?texture2D(front,u).rgb*vec3(1.05,.95,.78):texture2D(back,u).rgb;
 float x=o.x*k*.8+o.y*.45,s=n.x*sign(n.z)*1.9; // a band of light glides over the face while it turns
 c*=.42+.68*max(dot(n,L),0.)/.75;c+=c*vec3(1.,.9,.7)*.75*exp(-pow((x-s*1.1+.55)/.3,2.));}
else{float a=atan(o.y,o.x),r=cos(a*130.),z=abs(o.z)/${HALF};vec3 n=turn(vec3(cos(a),sin(a),0.));
 float rib=mix(.55+.45*smoothstep(-.9,.9,r),1.05,smoothstep(.8,.88,z));
 c=vec3(.86,.58,.22)*rib*(.22+.95*max(dot(n,L),0.)+.35*pow(max(n.z,0.),6.));}
gl_FragColor=vec4(c*${BRIGHT.toFixed(2)},1.);}`;
let turnAt,ok=false;
function setup(){
 const pr=g.createProgram();for(const [type,src] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);g.attachShader(pr,s)}
 g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS)){console.warn("coin",g.getProgramInfoLog(pr));return false}
 g.useProgram(pr);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
 const p=g.getAttribLocation(pr,"p");g.enableVertexAttribArray(p);g.vertexAttribPointer(p,4,g.FLOAT,false,0,0);
 pics.forEach((im,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)});
 g.uniform1i(g.getUniformLocation(pr,"front"),0);g.uniform1i(g.getUniformLocation(pr,"back"),1);turnAt=g.getUniformLocation(pr,"t");
 g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);return true}
// 0: full. 1: no blur on the panels. 2: also a smaller picture, 15 times a second.
let level=document.documentElement.classList.contains("lite")?1:0,phase=0,last=0,drawn=0,times=[],frame=0;
function size(){const n=Math.min(1100,Math.round(c.clientWidth*Math.min(devicePixelRatio||1,2)*(level>1?.5:1)));if(n&&c.width!==n){c.width=c.height=n;g.viewport(0,0,n,n)}}
function draw(){const a=phase-.38*Math.sin(2*phase);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform2f(turnAt,Math.sin(a),Math.cos(a));g.drawArrays(g.TRIANGLES,0,v.length/4)}
function measure(d){times.push(d);if(times.length<60)return;times.sort((a,b)=>a-b);const slow=times[30]>30;times=[];
 if(!slow||level>1)return;level++;if(level===1){document.documentElement.classList.add("lite");dispatchEvent(new Event("glass-lite"))}else size()}
function loop(t){frame=requestAnimationFrame(loop);const d=last?t-last:0;last=t;if(d>0&&d<400)measure(d);
 if(t-drawn<(level>1?62:30))return;
 phase=(phase+Math.min(t-drawn,100)/1000*2*Math.PI/SECONDS)%(2*Math.PI);drawn=t;draw()}
function run(){cancelAnimationFrame(frame);last=0;times=[];if(ok&&!document.hidden){drawn=performance.now();frame=requestAnimationFrame(loop)}}
const pics=["/coin-front.webp","/coin-back.webp"].map(src=>{const im=new Image;im.src=src;return im});
function start(){ok=setup();if(!ok)return;size();draw();c.classList.add("on");run()}
Promise.all(pics.map(im=>im.decode())).then(()=>{start();addEventListener("resize",()=>{if(ok){size();draw()}});document.addEventListener("visibilitychange",run)}).catch(()=>{});
c.addEventListener("webglcontextlost",e=>{e.preventDefault();ok=false;cancelAnimationFrame(frame);c.classList.remove("on")});
c.addEventListener("webglcontextrestored",()=>{c.width=0;start()});
})();
