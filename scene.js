// 라임양 목장 배경 (Three.js r128) — 말랑한 점토 미니어처 스타일
(function(){
const Q=new URLSearchParams(location.search);
const cv=document.getElementById('c');
// 로딩·오류 안내
const LD=document.getElementById('load');
function loadMsg(t,fail){if(!LD)return;LD.hidden=false;LD.classList.toggle('fail',!!fail);LD.innerHTML='<div>'+t+'</div>'+(fail?'<button id="reloadBtn" type="button">새로고침</button>':'');
 const b=document.getElementById('reloadBtn');if(b)b.onclick=()=>location.reload()}
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true});if(!R.getContext())throw new Error('no gl')}
catch(e){loadMsg('이 브라우저에서는 3D 화면을 열 수 없어요.<br><small>최신 Chrome이나 Safari로 열어 주세요.</small>',true);return}
R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.VSMShadowMap;
const S=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(32,9/16,.1,200);
const LC=c=>new THREE.Color(c).convertSRGBToLinear();
const U=1.45;                      // 라임양 크기 배율 (모델 키 1 → 1.45)
const CM=U/110;                    // 라임양 키 ≈ 110cm 기준, 1cm 길이

// ---------- 조명: 밝고 부드러운 낮 한 가지 (마지막 단계에만 아주 약한 따뜻한 빛 선택) ----------
const DAY={top:'#9fcbec',mid:'#c4dff2',bot:'#e7f1f7',sunCol:'#ffffff',glow:.75,key:'#fffaf2',keyI:.82,hemiSky:'#eef5fb',hemiG:'#b4c79f',hemiI:.68,fog:'#e3eef5',cloud:'#ffffff'};
const WARM={key:'#ffe9d2',keyI:.95,hemiSky:'#f8ece2',fog:'#efe6dc',cloud:'#fff4ea',bot:'#f4ebe0'};
// ---------- 하늘 ----------
const skyC=document.createElement('canvas');skyC.width=4;skyC.height=512;const skyX=skyC.getContext('2d');
const skyT=new THREE.CanvasTexture(skyC);skyT.encoding=THREE.sRGBEncoding;S.background=skyT;
function paintSky(t){const g=skyX.createLinearGradient(0,0,0,512);g.addColorStop(0,t.top);g.addColorStop(.5,t.mid);g.addColorStop(.75,t.bot);g.addColorStop(1,t.bot);skyX.fillStyle=g;skyX.fillRect(0,0,4,512);skyT.needsUpdate=true}
function radTex(stops,size=256){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');const g=x.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);stops.forEach(([o,col])=>g.addColorStop(o,col));x.fillStyle=g;x.fillRect(0,0,size,size);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:radTex([[0,'rgba(255,255,255,1)'],[.18,'rgba(255,255,255,.85)'],[.45,'rgba(255,255,255,.25)'],[1,'rgba(255,255,255,0)']]),transparent:true,depthWrite:false,fog:false}));sun.scale.set(14,14,1);

// ---------- 빛 (왼쪽 위 고정) ----------
const hemi=new THREE.HemisphereLight(0xffffff,0xaacc88,.95);S.add(hemi);
const key=new THREE.DirectionalLight(0xffffff,1);key.position.set(-3.5,12,4.5);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-5,near:1,far:40});
key.shadow.radius=14;key.shadow.blurSamples=20;key.shadow.bias=-.0008;S.add(key);
S.fog=new THREE.Fog(0xe3eef5,13,70);

// ---------- 재질 ----------
const M=(c,r=1)=>new THREE.MeshStandardMaterial({color:LC(c),roughness:r,metalness:0});
// 잔디: 렌더링 결과가 밝은 #BDD659 · 중간 #AFC74E · 그늘 #9AB93F가 되도록 (조명 배율 약 1.36 보정)
const GRASS_BRIGHT='#9fb445';
function grassTex(){const N=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
 const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 const f=(a,b)=>lin(a)/lin(b);// 밝은색 대비 비율 (선형)
 const mid=[f(152,165),f(174,187),f(67,77)],shade=[f(134,165),f(161,187),f(54,77)];
 const toByte=v=>Math.round(Math.max(0,Math.min(1,v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))*255);
 const col=a=>`rgb(${toByte(a[0])},${toByte(a[1])},${toByte(a[2])})`;
 x.fillStyle=col(mid);x.fillRect(0,0,N,N);
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(let i=0;i<26;i++){const px=rnd()*N,py=rnd()*N,r=140+rnd()*160,b=rnd()<.5;const tgt=b?[1,1,1]:shade;
  for(const [ox,oy] of [[0,0],[N,0],[-N,0],[0,N],[0,-N]]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,r);const cc=col(tgt);
   g.addColorStop(0,cc.replace('rgb','rgba').replace(')',',.6)'));g.addColorStop(1,cc.replace('rgb','rgba').replace(')',',0)'));x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,2*r,2*r)}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2.2,2.2);return t}
const grassM=new THREE.MeshStandardMaterial({color:LC(GRASS_BRIGHT),map:grassTex(),roughness:1,metalness:0});
// 언덕: 같은 잔디 계열, 먼 쪽은 안개로 한 단계 옅게
const hill1=M('#97ac43'),hill2=M('#9cb146'),hill3=M('#9aab64');
const woodM=M('#e6cfaa'),woodFar=M('#ebdcc4'),barnM=M('#e8a68f'),roofM=M('#f0bfa8'),creamM=M('#f7eddc'),trunkM=M('#b8936f'),leafM=M('#a2c784'),leafM2=M('#94bb77'),bushM=M('#8ea53c'),woolM=M('#f6f2ea'),faceM=M('#d6b796');
const cloudM=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,emissive:'#ffffff',emissiveIntensity:.3});
const cast=o=>{o.castShadow=true;return o};

// 둥근 모서리 상자 (점토 느낌)
function rbox(w0,h0,d,r0,m){const b0=Math.min(r0,d/2,w0/2,h0/2)*.9;const w=w0-2*b0,h=h0-2*b0;const s=new THREE.Shape();const x=-w/2,y=-h/2;const r=Math.max(.001,Math.min(r0-b0,w/2,h/2));
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const b=b0;const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:5,curveSegments:8});g.translate(0,0,-(d-2*b)/2);
 return new THREE.Mesh(g,m)}

// ---------- 땅과 언덕 ----------
const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,140),grassM);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
let hill=function(x,z,sx,sy,sz,m){const h=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),m);h.scale.set(sx,sy,sz);h.position.set(x,0,z);h.receiveShadow=true;S.add(h);return h}
const HILLS=[];const _hill=hill;hill=function(x,z,sx,sy,sz,m){HILLS.push([x,z,sx,sy,sz]);return _hill(x,z,sx,sy,sz,m)};
hill(-4.5,-13,7.5,1.5,4,hill1);hill(4.8,-13.5,8,1.7,4,hill1);hill(.5,-19,8,2.3,4,hill3);hill(-8,-20,7,2,4,hill3);hill(9,-20,7,2,4,hill3);hill(0,-8.5,12,.45,3.5,hill2);

// 흙자리: 가장자리가 잔디와 부드럽게 섞이도록 그라데이션
const dirtTex=radTex([[0,'rgba(226,182,128,1)'],[.62,'rgba(224,180,126,1)'],[.82,'rgba(206,186,120,.55)'],[1,'rgba(180,200,120,0)']]);
const dirt=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:dirtTex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1}));
dirt.rotation.x=-Math.PI/2;dirt.scale.set(2.0,1.15,1);dirt.position.set(-.62,.003,.4);dirt.receiveShadow=true;S.add(dirt);
[[-1.35,.6,.06],[-1.25,.68,.045],[-.05,.3,.05]].forEach(([x,z,r])=>{const p=cast(new THREE.Mesh(new THREE.SphereGeometry(r,16,10),M('#ead0a3')));p.scale.y=.45;p.position.set(x,.01,z);S.add(p)});

// 접촉 그림자 (발·박스 밑)
const blobTex=radTex([[0,'rgba(40,60,30,.55)'],[.5,'rgba(40,60,30,.28)'],[1,'rgba(40,60,30,0)']]);
function blob(w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.y=.006;S.add(m);return m}

// ---------- 울타리 (앞: 가늘고 넓은 간격 / 먼 쪽: 흐린 색) ----------
function post(x,z,h,rad,m){const g=new THREE.Group();const c=cast(new THREE.Mesh(new THREE.CylinderGeometry(rad,rad*1.08,h,16),m));c.position.y=h/2;g.add(c);const t=cast(new THREE.Mesh(new THREE.SphereGeometry(rad,16,8,0,Math.PI*2,0,Math.PI/2),m));t.position.y=h;g.add(t);g.position.set(x,0,z);return g}
function rail(a,b,y,rad,m){const d=new THREE.Vector3().subVectors(b,a);const L=d.length();const g=cast(new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,L,12),m));g.position.copy(a).add(b).multiplyScalar(.5);g.position.y=y;g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return g}
const FZ=-3.0,FS=1.6;for(let x=-6.4;x<=6.41;x+=FS){S.add(post(x,FZ,.55,.055,woodM));if(x<6.4)[.24,.42].forEach(y=>S.add(rail(new THREE.Vector3(x,0,FZ),new THREE.Vector3(x+FS,0,FZ),y,.028,woodM)))}
for(let x=-6.4;x<=6.4;x+=FS){const b=new THREE.Mesh(new THREE.SphereGeometry(.13,16,10),bushM);b.scale.set(1.5,.55,1);b.position.set(x+.1,.02,FZ+.06);S.add(b)}
{const cx=1.4,cz=-8.6,r=1.0,n=12,pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push(new THREE.Vector3(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r*.62))}
 const pen=new THREE.Group();pts.forEach((p,i)=>{pen.add(post(p.x,p.z,.5,.06,woodFar));const q=pts[(i+1)%n];[.2,.38].forEach(y=>pen.add(rail(p,q,y,.03,woodFar)))});pen.position.y=.38;S.add(pen)}

// ---------- 헛간 (둥근 모서리) ----------
function barn(){const g=new THREE.Group();
 const body=cast(rbox(1.6,1.1,1.2,.12,barnM));body.position.y=.55;g.add(body);
 const rs=new THREE.Shape();rs.moveTo(-.95,0);rs.lineTo(-.95,.15);rs.quadraticCurveTo(-.6,.75,0,.82);rs.quadraticCurveTo(.6,.75,.95,.15);rs.lineTo(.95,0);rs.lineTo(-.95,0);
 const roof=cast(new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:1.25,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:6,curveSegments:16}),roofM));roof.position.set(0,1.08,-.62);g.add(roof);
 const trim=new THREE.Mesh(new THREE.TorusGeometry(.62,.05,10,28,Math.PI),creamM);trim.position.set(0,1.1,.63);g.add(trim);
 const door=rbox(.66,.74,.06,.05,creamM);door.position.set(0,.37,.62);g.add(door);
 const doorIn=rbox(.52,.6,.06,.04,barnM);doorIn.position.set(0,.37,.645);g.add(doorIn);
 [1,-1].forEach(sg=>{const xb=rbox(.075,.78,.05,.03,creamM);xb.position.set(0,.37,.68);xb.rotation.z=sg*.69;g.add(xb)});
 const win=new THREE.Mesh(new THREE.CircleGeometry(.13,24),creamM);win.position.set(0,1.32,.66);g.add(win);return g}
function hillY(x,z){let y=0;HILLS.forEach(([hx,hz,sx,sy,sz])=>{const q=1-((x-hx)/sx)**2-((z-hz)/sz)**2;if(q>0)y=Math.max(y,sy*Math.sqrt(q))});return y}
// 헛간: 언덕 위 평평한 작은 터에 세우고, 접지 그림자와 문 앞 흙길
const BXp=-2.3,BZp=-12.0,BY=Math.min(...[[-.5,.37],[.5,.37],[-.5,-.37],[.5,-.37]].map(([dx,dz])=>hillY(BXp+dx,BZp+dz)))-.01;

const B=barn();B.position.set(BXp,BY,BZp);B.scale.setScalar(.62);B.rotation.y=.25;S.add(B);
{const sb=blob(1.15,.55);const fx=BXp+Math.sin(.25)*.3,fz=BZp+Math.cos(.25)*.3;sb.position.set(fx,Math.max(hillY(fx,fz),BY)+.01,fz);sb.rotation.z=.25;sb.rotation.x=-Math.PI/2-.1;sb.material.opacity=.5}
{const pathM=new THREE.MeshStandardMaterial({color:LC('#dcc39c'),roughness:1});const dx=Math.sin(.25),dz=Math.cos(.25);
 // 문 앞 짧은 흙길: 평평한 터 위에만 둠
 const p=new THREE.Mesh(new THREE.CylinderGeometry(.2,.22,.03,32),pathM);p.scale.set(1,1,1.9);{const px=BXp+dx*.6,pz=BZp+dz*.6;p.position.set(px,Math.max(hillY(px,pz),BY)+.02,pz);p.rotation.x=.18}p.rotation.y=.25;p.receiveShadow=true;S.add(p)}

// ---------- 나무 (크기와 간격이 다른 덩어리) ----------
function tree(){const g=new THREE.Group();const t=cast(new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,1.1,14),trunkM));t.position.y=.55;g.add(t);
 [[0,1.5,0,.6],[-.48,1.22,.08,.4],[.5,1.3,.05,.46],[-.1,1.2,.36,.36],[.22,1.92,-.05,.4],[-.32,1.78,.1,.32],[.45,1.7,.25,.3]].forEach(([a,b,c,r],i)=>{const l=cast(new THREE.Mesh(new THREE.SphereGeometry(r,28,18),i%2?leafM2:leafM));l.position.set(a,b,c);l.scale.y=.92;g.add(l)});return g}
const T=tree();T.position.set(2.45,hillY(2.45,-12)-.05,-12);T.scale.setScalar(.75);S.add(T);
[[-1.6,-11.9,.24],[-1.35,-11.8,.18],[2.05,-11.6,.2]].forEach(([x,z,r])=>{const b=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),bushM);b.scale.y=.75;b.position.set(x,hillY(x,z)-.02,z);S.add(b)});

// ---------- 구름 (덩어리 크기와 간격을 다르게) ----------
const clouds=[];function cloud(x,y,z,s,seed){const g=new THREE.Group();const L=[[0,0,0,1],[-1.0,-.28,0,.62],[1.05,-.22,0,.7],[-.45,.36,.05,.74],[.5,.28,0,.6],[0,-.38,.15,.78],[1.55,-.38,0,.4],[-1.5,-.42,0,.36]];
 L.forEach(([a,b,c,r],i)=>{const k=1+((seed*7+i*13)%5-2)*.06;const m=new THREE.Mesh(new THREE.SphereGeometry(r*k,28,18),cloudM);m.position.set(a,b,c);g.add(m)});g.scale.set(s*1.25,s,s*.8);g.position.set(x,y,z);S.add(g);clouds.push(g)}
cloud(-3.2,7.3,-26,.7,1);cloud(3.6,6.2,-26,.6,2);cloud(-3.8,5.2,-26,.4,3);

// ---------- 먼 언덕의 양 (작고 흐리게, 실루엣은 또렷하게) ----------
const FARS=[];function farSheep(x,y,z,s,ry,keep){const g=new THREE.Group();const legM=M('#8b7765');
 [[0,.4,0,.25],[-.17,.39,0,.2],[.15,.41,0,.2],[0,.5,0,.18]].forEach(([a,b,c,r])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),woolM);m.position.set(a,b,c);g.add(m)});
 const h=new THREE.Mesh(new THREE.SphereGeometry(.105,14,10),legM);h.scale.set(1.3,1,.9);h.position.set(.4,.47,0);g.add(h);
 [1,-1].forEach(sg=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),legM);e.scale.set(1.5,.55,.8);e.position.set(.36,.53,sg*.1);g.add(e)});
 [[-.14,.1],[.14,.1],[-.14,-.1],[.14,-.1]].forEach(([a,c])=>{const l=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.26,8),legM);l.position.set(a,.13,c);g.add(l)});
 g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=ry;S.add(g);if(!keep)FARS.push(g);g.userData.base=g.position.clone();return g}
farSheep(-1.0,1.3,-14,.5,.15);farSheep(.6,2.1,-18.5,.46,-.25);farSheep(-.1,1.22,-13,.46,3.0);farSheep(1.6,1.42,-14.2,.5,-2.9);

// ---------- 점프 박스 ----------
const BW=.62*U*.95,BX=.62,BZ=.35;
const box=new THREE.Group();box.position.set(BX,0,BZ);box.rotation.y=-.22;S.add(box);
const boxBlob=blob(BW*1.7,BW*1.5);boxBlob.position.set(BX+.04,.006,BZ+.03);
const plyM=M('#e2c49b',.95),plyEdge=M('#cfae82',.95),limeM=M('#c3e64a',.85),holeM=M('#7d5631');
function buildBox(hcm){// 이전 박스의 geometry 해제 (공유 geometry는 한 번만, 재질은 공유라 해제하지 않음)
 const geos=new Set();box.traverse(o=>{if(o.isMesh&&o.geometry)geos.add(o.geometry)});
 while(box.children.length)box.remove(box.children[0]);geos.forEach(g=>g.dispose());const h=hcm*CM;
 const body=cast(rbox(BW,h,BW,.075,plyM));body.position.y=h/2;box.add(body);
 // 아래 가장자리를 조금 진하게: 두께감
 const base=rbox(BW*1.004,.035,BW*1.004,.02,plyEdge);base.position.y=.018;box.add(base);
 const top=cast(rbox(BW*1.03,.055,BW*1.03,.03,limeM));top.position.y=h+.012;box.add(top);
 // 손잡이 구멍 (앞면·옆면)
 const hs=new THREE.Shape();const hw=.11,hh=.035;hs.absarc(-hw/2,0,hh,Math.PI/2,Math.PI*1.5,false);hs.absarc(hw/2,0,hh,-Math.PI/2,Math.PI/2,false);
 const hg=new THREE.ExtrudeGeometry(hs,{depth:.01,bevelEnabled:false,curveSegments:12});
 const hy=Math.max(.1,h-.12);
 const h1=new THREE.Mesh(hg,holeM);h1.position.set(0,hy,BW/2+.001);box.add(h1);
 const h2=new THREE.Mesh(hg,holeM);h2.rotation.y=Math.PI/2;h2.position.set(BW/2+.001,hy,0);box.add(h2);
 // 옆 눈금자: 10cm마다 눈금, 지금 높이는 라임
 warmTo=0;if(still){warm=warmTo;applyLight(warm)}
 document.querySelectorAll('[data-b]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.b===hcm));
 }

// ---------- 라임양 ----------
let sheep=null;const sheepMats=[];
const sheepBlob=blob(.95*U*.7,.55*U*.7);
new THREE.GLTFLoader().load(window.SHEEP_URL||'limeyang.glb',g=>{sheep=g.scene;
 sheep.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();o.castShadow=true;o.receiveShadow=false;const n=o.name;
  let p={vertexColors:true,roughness:.72,metalness:0};
  if(/wool/.test(n))p.roughness=1;if(/horn/.test(n))p.roughness=.5;if(/band|shorts|stripes/.test(n))p.roughness=1;if(/hands|hooves/.test(n))p.roughness=.48;if(/eyes/.test(n))p.roughness=.18;
  if(/eyehl/.test(n)){p={color:0xffffff,emissive:0xffffff,emissiveIntensity:.65,roughness:.3};o.castShadow=false}
  o.material=new THREE.MeshStandardMaterial(p);if(p.vertexColors)sheepMats.push(o.material)});
 sheep.scale.setScalar(U);sheep.position.set(-.62,0,.4);sheep.rotation.y=Math.PI/4;S.add(sheep);
 sheepBlob.position.set(-.6,.006,.42);done()},
 e=>{if(e.lengthComputable&&e.total)loadMsg('라임양 불러오는 중… '+Math.min(99,Math.round(e.loaded/e.total*100))+'%');else loadMsg('라임양 불러오는 중… '+(e.loaded/1048576).toFixed(1)+'MB')},
 err=>{console.error(err);loadMsg('라임양을 불러오지 못했어요.<br><small>인터넷 연결을 확인하고 새로고침해 주세요.</small>',true)});

// ---------- 조명 적용 ----------
function lightSum(t){return LC(t.key).multiplyScalar(t.keyI).add(LC(t.hemiSky).multiplyScalar(DAY.hemiI*.6))}
const ref=lightSum(DAY);
function applyLight(w){// w: 0 = 기본 낮, 1 = 마지막 단계의 아주 약한 따뜻한 빛
 const mix=(a,b)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),w*.6).getHexString();
 const t={...DAY,key:mix(DAY.key,WARM.key),hemiSky:mix(DAY.hemiSky,WARM.hemiSky),fog:mix(DAY.fog,WARM.fog),cloud:mix(DAY.cloud,WARM.cloud),bot:mix(DAY.bot,WARM.bot)};
 paintSky(t);sun.position.set(-7,9,-30);sun.material.color.set(t.sunCol);sun.material.opacity=t.glow;
 key.color.copy(LC(t.key));key.intensity=t.keyI;hemi.color.copy(LC(t.hemiSky));hemi.groundColor.copy(LC(t.hemiG));hemi.intensity=t.hemiI;
 S.fog.color.copy(LC(t.fog));cloudM.color.copy(LC(t.cloud));cloudM.emissive.copy(LC(t.cloud));
 const cur=lightSum(t);const comp=new THREE.Color(ref.r/cur.r,ref.g/cur.g,ref.b/cur.b).lerp(new THREE.Color(1,1,1),.5);sheepMats.forEach(m=>m.color.copy(comp));
 }
let warm=0,warmTo=0;window.setBox=buildBox;

// ---------- 카메라 ----------
function frame(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;
 const portrait=h>=w;const base=9/16;cam.fov=portrait?(cam.aspect<base?2*Math.atan(Math.tan(16*Math.PI/180)*base/cam.aspect)*180/Math.PI:32):28;cam.position.set(0,2.7,portrait?10.5:8.5);cam.lookAt(0,portrait?(cam.aspect<base?.4:1.05):1.55,-4);cam.updateProjectionMatrix()}
window.addEventListener('resize',()=>{frame();draw()});
let t0=performance.now();const still=Q.has('still');
function draw(){R.render(S,cam)}
function loop(now){const dt=(now-t0)/1000;t0=now;clouds.forEach((c,i)=>{c.position.x+=dt*.12*(i%2?1:.7);if(c.position.x>12)c.position.x=-12});
 if(Math.abs(warm-warmTo)>.001){warm+=Math.sign(warmTo-warm)*Math.min(Math.abs(warmTo-warm),dt/1.5);applyLight(warm)}
 const C0=cam.position.clone();if(window.onFrame)window.onFrame(now,dt);draw();cam.position.copy(C0);if(!still)requestAnimationFrame(loop)}
function done(){window.__ready=true;frame();applyLight(0);buildBox(+(Q.get('b')||30));
 window.FARM={farSheep,FARS,hillY,S,cam,R,sheep,box,buildBox,BX,BZ,BW,CM,U,sheepBlob,boxBlob,LC,radTex,get warm(){return warm}};if(window.onFarmReady)window.onFarmReady(window.FARM);if(still){draw();document.title='done'}else requestAnimationFrame(loop)}

document.querySelectorAll('[data-b]').forEach(b=>b.addEventListener('click',()=>buildBox(+b.dataset.b)));
})();
