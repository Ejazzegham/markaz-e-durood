import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import A from './hoo.json'
const C=['#0f3d29','#162450','#4d2f17','#0c3a36','#46160f','#2b1c47','#1c3552','#471126'];
export async function createBookScene(box,books,onChange){
// 12 places on the table; with fewer books, some appear twice to fill it
const real=books;while(books.length<12)books=books.concat(real);
const N=books.length,SL=12,R=8.2,V=THREE.Vector3,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone=box.clientWidth<700,name=i=>books[i].title,FONT="'Jameel Noori Nastaleeq'";
await document.fonts.load('48px '+FONT,name(0)).catch(()=>{});
const ren=new THREE.WebGLRenderer({antialias:true,alpha:true});
ren.setPixelRatio(Math.min(devicePixelRatio,phone?1.5:2));ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.domElement.style.cssText='display:block;touch-action:pan-y;cursor:grab';box.appendChild(ren.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,2,120);
// studio reflections for the metals
const env=new THREE.Scene();env.add(new THREE.Mesh(new THREE.BoxGeometry(40,40,40),new THREE.MeshBasicMaterial({color:0x1d160c,side:THREE.BackSide})));
[[-19,10,5,3,14,'#fff1d0',5],[19,6,-4,3,18,'#ffd58a',3],[0,19,0,16,3,'#ffffff',4],[0,5,19,18,2.5,'#fff0cf',2.4]].forEach(([x,y,z,w,h,c,k])=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);env.add(p)});
scene.environment=new THREE.PMREMGenerator(ren).fromScene(env,.03).texture;
scene.add(new THREE.HemisphereLight(0xfff2d8,0x08150e,.35));
const key=new THREE.DirectionalLight(0xfff0d2,1.3);key.position.set(-8,18,12);key.castShadow=true;key.shadow.mapSize.setScalar(phone?1024:2048);
Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13});key.shadow.bias=-.0004;scene.add(key);
const gold=new THREE.MeshStandardMaterial({color:0xd9ab45,metalness:1,roughness:.24});
const add=(g,m,p=scene,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const tex=(c,color=true)=>{const t=new THREE.CanvasTexture(c);if(color)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
// floor: polished wood over a true mirror
const wc=document.createElement('canvas');wc.width=wc.height=1024;{const g=wc.getContext('2d');g.fillStyle='#2a1307';g.fillRect(0,0,1024,1024);
for(let i=0;i<900;i++){const y=Math.random()*1024;g.strokeStyle=['#0d050255','#6b371640','#3d1c0a66'][i%3];g.lineWidth=1+Math.random()*3;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(340,y+Math.random()*30-15,680,y+Math.random()*30-15,1024,y);g.stroke()}
for(let x=0;x<1024;x+=128){g.fillStyle='#00000070';g.fillRect(x,0,2,1024)}}
const lay=(o,y)=>{o.rotation.x=-Math.PI/2;o.position.y=y;scene.add(o);return o};
// the mirror needs the same colour conversion as the rest when drawn directly
const mirror={...Reflector.ReflectorShader};mirror.fragmentShader=mirror.fragmentShader.replace(/}\s*$/,'gl_FragColor=linearToOutputTexel(gl_FragColor);}');
if(!phone)lay(new Reflector(new THREE.CircleGeometry(R+1.6,128),{textureWidth:1024,textureHeight:1024,color:0x888888,clipBias:.003,shader:mirror}),-.02);
lay(new THREE.Mesh(new THREE.CircleGeometry(R+1.6,128),new THREE.MeshStandardMaterial({map:tex(wc),roughness:.35,envMapIntensity:.25,transparent:true,opacity:phone?1:.9})),0).receiveShadow=true;
const rimGold=new THREE.MeshStandardMaterial({color:0xffd36a,metalness:1,roughness:.13,emissive:0x4a3000,envMapIntensity:1.5});
add(new THREE.LatheGeometry([[1.85,-.54],[1.99,-.5],[1.97,-.39],[1.74,-.31],[1.72,-.25],[1.86,-.16],[1.88,-.08],[1.8,-.01],[1.6,.015]].map(([r,y])=>new THREE.Vector2(R+r,y)),160),rimGold);
[[1.99,-.5],[1.62,.02]].forEach(([r,y])=>add(new THREE.TorusGeometry(R+r,.05,12,200),rimGold,scene,0,y,0).rotation.x=Math.PI/2);
[R+1.45,R-1.3,3.2].forEach(r=>add(new THREE.TorusGeometry(r,.035,8,160),gold,scene,0,.01,0).rotation.x=Math.PI/2);
// leather covers with gold foil: one pass for colour, one for metal/roughness
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,256,256);
for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'#00000055':'#ffffff44';g.beginPath();g.arc(Math.random()*256,Math.random()*256,.6+Math.random()*1.6,0,7);g.fill()}
const t=tex(c,false);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const leaf=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#e9dcb8';g.fillRect(0,0,128,128);g.fillStyle='#a8946a';for(let i=0;i<128;i+=3)g.fillRect(0,i,128,1);return new THREE.MeshStandardMaterial({map:tex(c),roughness:.9})})();
function board(w,h){const r=.05,x=-w/2,q=new THREE.Shape();q.moveTo(x+r,0);q.lineTo(-x-r,0);q.quadraticCurveTo(-x,0,-x,r);q.lineTo(-x,h-r);q.quadraticCurveTo(-x,h,-x-r,h);q.lineTo(x+r,h);q.quadraticCurveTo(x,h,x,h-r);q.lineTo(x,r);q.quadraticCurveTo(x,0,x+r,0);
const g=new THREE.ExtrudeGeometry(q,{depth:.05,bevelThickness:.018,bevelSize:.018,bevelOffset:-.018,bevelSegments:4});g.translate(0,0,-.025);return g}
function skin(w,h,color,draw){const out=[0,1].map(mask=>{const c=document.createElement('canvas');const q=phone?.75:1.25;c.width=w*q;c.height=h*q;const g=c.getContext('2d');g.scale(q,q);
g.fillStyle=mask?'rgb(0,170,0)':color;g.fillRect(0,0,w,h);
if(!mask)for(let i=0;i<w*h/28;i++){g.fillStyle=Math.random()<.5?'#00000030':'#ffffff0c';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
g.fillStyle=g.strokeStyle=mask?'rgb(0,75,255)':'#e2bd5c';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';draw(g,mask);return tex(c,!mask)});
return new THREE.MeshStandardMaterial({map:out[0],roughnessMap:out[1],metalnessMap:out[1],roughness:1,metalness:1,bumpMap:grain,bumpScale:.008,envMapIntensity:.9})}
const lines=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#e9dcb8';g.fillRect(0,0,128,128);g.fillStyle='#a8946a';for(let i=0;i<128;i+=3)g.fillRect(i,0,1,128);return new THREE.MeshStandardMaterial({map:tex(c),roughness:.9})})();
const ring=new THREE.Group();scene.add(ring);
let dead=false;const slots=[];
const local=u=>/^https?:/i.test(u)&&!u.startsWith(location.origin)?'/_next/image?url='+encodeURIComponent(u)+'&w=640&q=85':u;
function loadCover(mat,url){if(!url||url.startsWith('data:'))return;const i=new Image();i.onload=()=>{if(dead||mat.userData.gone)return;
const c=document.createElement('canvas');c.width=512;c.height=768;const k=Math.max(512/i.width,768/i.height);c.getContext('2d').drawImage(i,(512-i.width*k)/2,(768-i.height*k)/2,i.width*k,i.height*k);
mat.map.dispose();mat.metalnessMap.dispose();mat.map=tex(c);mat.metalnessMap=mat.roughnessMap=null;mat.metalness=0;mat.roughness=.5;mat.needsUpdate=true};i.src=local(url)}
function makeBook(k){const i=k%real.length,col=C[i%8],h=2.25+(i*37%27)/100,d=.42+(i*23%18)/100,W=1.5;
const front=skin(384,576,col,(g)=>{
g.lineWidth=7;g.strokeRect(20,20,344,536);g.lineWidth=2;g.strokeRect(34,34,316,508);
for(const [x,y] of [[34,34],[350,34],[34,542],[350,542],[192,120],[192,456]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-10,-10,20,20);g.restore()}
const words=name(k).split(' '),rows=[];words.forEach(w=>{const l=rows[rows.length-1];if(l&&(l+w).length<12)rows[rows.length-1]=l+' '+w;else rows.push(w)});
g.font='60px '+FONT;rows.forEach((r,i)=>g.fillText(r,192,288+(i-(rows.length-1)/2)*96,300))});
const back=skin(384,576,col,g=>{g.lineWidth=4;g.strokeRect(30,30,324,516);g.beginPath();g.arc(192,288,60,0,7);g.stroke()});
const spine=skin(96,576,col,g=>{for(const y of [34,62,506,534])g.fillRect(0,y,96,9);g.translate(48,288);g.rotate(Math.PI/2);g.font='38px '+FONT;g.fillText(name(k),0,0,400)});
loadCover(front,books[k].coverUrl);
const b=new THREE.Group(),hide=new THREE.MeshStandardMaterial({color:new THREE.Color(col).convertSRGBToLinear(),roughness:.48,bumpMap:grain,bumpScale:.01});
const cover=board(W,h);add(cover,hide,b,0,0,d/2);add(cover,hide,b,0,0,-d/2);
add(new THREE.PlaneGeometry(W-.07,h-.07),front,b,0,h/2,d/2+.056);add(new THREE.PlaneGeometry(W-.07,h-.07),back,b,0,h/2,-d/2-.056).rotation.y=Math.PI;
[[.02,0],[h-.02,-Math.PI/2]].forEach(([y,rz])=>{const q=new THREE.Shape();q.moveTo(0,0);q.lineTo(.2,0);q.lineTo(0,.2);add(new THREE.ExtrudeGeometry(q,{depth:.012,bevelThickness:.006,bevelSize:.006,bevelSegments:2}),gold,b,-W/2+.01,y,d/2+.055).rotation.z=rz});
add(new THREE.CylinderGeometry(.028,.028,d-.08,12),new THREE.MeshStandardMaterial({color:0x6d0f10,roughness:.6}),b,W/2-.1,h-.06,0).rotation.x=Math.PI/2;
add(new THREE.CylinderGeometry(d/2+.03,d/2+.03,h,24,1,true,0,Math.PI),spine,b,W/2-.02,h/2,0).scale.x=.4;
add(new THREE.BoxGeometry(W-.1,h-.12,d-.05),[lines,lines,leaf,leaf,lines,lines],b,-.01,h/2,0);
const slot=new THREE.Group();slot.add(b);scene.add(slot);b.scale.setScalar(1.55);b.userData.k=k;
slot.userData={b,own:[front,back,spine,hide]};return slot}
function drop(slot){scene.remove(slot);slot.userData.own.forEach(m=>{m.userData.gone=true;m.map&&m.map.dispose();m.metalnessMap&&m.metalnessMap.dispose();m.dispose()});slot.traverse(o=>o.geometry&&o.geometry.dispose())}
const spot=new THREE.SpotLight(0xfff0d8,.75,40,.2,.8);spot.position.set(-4,9,22);spot.target.position.set(0,1.5,10);scene.add(spot,spot.target);
// globe on a turned brass stand
const tl=new THREE.TextureLoader(),load=(s,c)=>{const t=tl.load(s);if(c)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
const goldMap=load('/book-scene/gold.jpg',1),mask=load('/book-scene/mask.jpg');
const antique=new THREE.MeshPhysicalMaterial({map:goldMap,metalnessMap:mask,roughnessMap:mask,metalness:1,roughness:1,bumpMap:load('/book-scene/bump.jpg'),bumpScale:.09,clearcoat:.6,clearcoatRoughness:.12});
let sat=null;
const GY=4.3,axis=new THREE.Group();axis.position.y=GY;axis.rotation.z=-.4;scene.add(axis);
const globe=add(new THREE.SphereGeometry(2.3,128,96),antique,axis);globe.rotation.y=-2.8;
add(new THREE.TorusGeometry(2.52,.075,16,128,Math.PI*1.12),gold,axis).rotation.z=Math.PI*.46;
[-2.45,2.45].forEach(y=>add(new THREE.SphereGeometry(.14,24,16),gold,axis,0,y,0));
const prof=[[0,0],[1.7,0],[1.75,.14],[1.5,.22],[1.55,.34],[.8,.5],[.3,.72],[.22,1.05],[.4,1.25],[.2,1.45],[.14,1.95],[0,2]].map(p=>new THREE.Vector2(...p));
add(new THREE.LatheGeometry(prof,96),gold);
// solid bevelled Hoo
const sp=new THREE.ShapePath();A.hoo.forEach(([t,...n])=>t=='m'?sp.moveTo(...n):t=='l'?sp.lineTo(...n):t=='q'?sp.quadraticCurveTo(...n):t=='c'?sp.bezierCurveTo(...n):0);
const [cx,cy,H]=A.box,xs=A.hoo.flatMap(c=>c.slice(1).filter((v,i)=>i%2===0)),s=Math.min(1.38/H,1.3/(Math.max(...xs)-Math.min(...xs))),med=new THREE.Group();med.position.y=8.1;scene.add(med);
add(new THREE.CylinderGeometry(.09,.2,.55,32),gold,scene,0,6.82,0);
const enamel=new THREE.MeshPhysicalMaterial({color:0x010f09,roughness:.25,clearcoat:1,envMapIntensity:.25}),bright=new THREE.MeshStandardMaterial({color:0xffdc85,metalness:1,roughness:.22,emissive:0x3a2200});
add(new THREE.CylinderGeometry(1,1,.16,96),[gold,enamel,enamel],med).rotation.x=Math.PI/2;
add(new THREE.TorusGeometry(1.02,.09,24,128),gold,med);[.095,-.095].forEach(z=>add(new THREE.TorusGeometry(.87,.016,12,128),gold,med,0,0,z));
const lg=new THREE.ExtrudeGeometry(A.letters.map(([o,...hs])=>{const v=l=>l.map(p=>new THREE.Vector2(...p)),h=new THREE.Shape(v(o));h.holes=hs.map(q=>new THREE.Path(v(q)));return h}),{depth:.05/s,bevelThickness:.03/s,bevelSize:.006/s,bevelSegments:4,curveSegments:24});lg.translate(-cx,-cy,0);lg.scale(s,s,s);
add(lg,bright,med,0,0,.11);add(lg,bright,med,0,0,-.11).rotation.y=Math.PI;
const lamp=new THREE.PointLight(0xffc75a,.5,8,2);lamp.position.set(0,6.6,2.5);scene.add(lamp);
// controls
let turn=0,target=0,open=-1,auto=!calm,last=0,down=null;const step=Math.PI*2/SL,cur=()=>((Math.round(-target/step)%N)+N)%N;
let shown=-1;const label=()=>{const k=cur();if(k!==shown){shown=k;onChange(k%real.length)}};
const go=t=>{target=t;auto=false;open=-1;label()};
const el=ren.domElement,ray=new THREE.Raycaster();
el.onpointerdown=e=>{down={x:e.clientX,t:target,moved:false};el.setPointerCapture(e.pointerId)};el.onpointercancel=()=>{down=null};
el.onpointermove=e=>{if(!down)return;const dx=e.clientX-down.x;if(Math.abs(dx)>6){down.moved=true;go(down.t+dx*.004)}};
el.onpointerup=e=>{if(!down)return;const d=down;down=null;if(d.moved){go(Math.round(target/step)*step);return}
ray.setFromCamera({x:(e.clientX-el.getBoundingClientRect().left)/el.clientWidth*2-1,y:1-(e.clientY-el.getBoundingClientRect().top)/el.clientHeight*2},cam);const hit=ray.intersectObjects(scene.children.filter(o=>o.visible),true).find(h=>h.object.isMesh&&h.object.type==='Mesh');
let o=hit&&hit.object;while(o&&o.userData.k===undefined)o=o.parent;if(!o)return;const k=o.userData.k;
if(k===cur()){auto=false;open=open===k?-1:k}else{let diff=k-cur();diff-=Math.round(diff/N)*N;go((Math.round(target/step)-diff)*step)}};
let seen=true;
const size_=()=>{const w=box.clientWidth,h=Math.round(Math.max(360,Math.min(760,w*.64)));ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
const f=Math.min(1.3,Math.max(1,1.55/cam.aspect));cam.position.set(0,3+9*f,31*f);cam.lookAt(0,2.4,0)};
const ro=new ResizeObserver(size_);ro.observe(box);size_();label();
const io=new IntersectionObserver(([e])=>{seen=e.isIntersecting});io.observe(box);
let clock=0;ren.setAnimationLoop(ms=>{const dt=Math.min(.05,(ms-last)/1000);last=ms;if(!seen)return;
if(auto&&(clock+=dt)>4){clock=0;target-=step;label()}
turn+=(target-turn)*(calm?1:Math.min(1,dt*4));ring.rotation.y=turn;
const pos=-turn/step;
for(let k=0;k<N;k++){const d=(((k-pos+N/2)%N)+N)%N-N/2,vis=N<=SL||(d>=-SL/2&&d<SL/2);
if(!vis){if(slots[k]){drop(slots[k]);slots[k]=null}continue}
const slot=slots[k]||(slots[k]=makeBook(k)),b=slot.userData.b,a=d*step;slot.position.set(Math.sin(a)*R,0,Math.cos(a)*R);slot.rotation.y=a;
const f=k===cur(),ease=Math.min(1,dt*5),base=1.55;b.position.z+=((f?1.05:0)-b.position.z)*ease;
const sway=f?(open===k?Math.PI:-.52+(calm?0:Math.sin(ms/1900)*.07)):0;b.rotation.y+=(sway-b.rotation.y)*ease;b.scale.setScalar(b.scale.x+((f?base*1.13:base)-b.scale.x)*ease)}
if(!calm){globe.rotation.y+=dt*.12;med.rotation.y=Math.sin(ms/2600)*.16}
ren.render(scene,cam)});
return{next:()=>go(target-step),prev:()=>go(target+step),
toggleGlobe(){if(!sat)sat=new THREE.MeshPhysicalMaterial({map:load('/book-scene/sat.jpg',1),roughness:.45,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:.45});const g=globe.material===antique;globe.material=g?sat:antique;return g},
dispose(){dead=true;ren.setAnimationLoop(null);ro.disconnect();io.disconnect();slots.forEach(s=>s&&drop(s));
scene.traverse(o=>{o.geometry&&o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{Object.values(m).forEach(v=>v&&v.isTexture&&v.dispose());m.dispose()})});ren.dispose();ren.forceContextLoss();ren.domElement.remove()}}}
