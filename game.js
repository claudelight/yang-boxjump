// 라임양 박스점프 — 판정(P0 그대로) + 3D 라임양 동작과 효과
{
const STAGES=[
  {name:'1 몸풀기',from:30,to:45,T:1.2,Z:30,P:6,start:'zero',shake:0},
  {name:'2 본게임',from:50,to:65,T:1.12,Z:27,P:6,start:'rand',shake:0},
  {name:'3 지침',from:70,to:85,T:.9,Z:18,P:4,start:'rand',shake:1},
  {name:'4 마지막',from:90,to:100,T:.7,Z:12,P:3,start:'rand',shake:1.6}];
const HEIGHTS=[];for(let h=30;h<=100;h+=5)HEIGHTS.push(h);
const stageOf=h=>STAGES.findIndex(s=>h>=s.from&&h<=s.to);
const CM_PER=1.3,MIN_HOLD=150;

// ── 효과음 (WebAudio로 직접 합성 · 파일 없음 · 8비트 느낌의 오리지널 소리)
const SND=(()=>{let ac=null,on=true;try{on=localStorage.getItem('ly_snd')!=='0'}catch(_){}
 const ctx=()=>{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}if(ac.state==='suspended')ac.resume();return ac};
 function tone(type,f0,f1,dur,vol=.18,at=0){const c=ctx();if(!c||!on)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+dur);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=type==='sine'?6000:2200;lp.Q.value=.3;o.connect(lp).connect(g).connect(master());o.start(t);o.stop(t+dur+.02)}
 function noise(dur,vol=.2,at=0,lp=900){const c=ctx();if(!c||!on)return;const t=c.currentTime+at,n=Math.floor(c.sampleRate*dur),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=b;f.type='lowpass';f.frequency.value=lp;g.gain.value=vol;src.connect(f).connect(g).connect(master());src.start(t)}
 let mg=null;function master(){if(!mg){mg=ac.createGain();mg.gain.value=.9;const cp=ac.createDynamicsCompressor();mg.connect(cp).connect(ac.destination)}return mg}
 const N=m=>440*Math.pow(2,(m-69)/12);
 return{unlock:ctx,get on(){return on},toggle(){on=!on;try{localStorage.setItem('ly_snd',on?'1':'0')}catch(_){}if(on)this.ui();return on},
  ui(){tone('triangle',N(76),N(76),.1,.14)},
  jump(){tone('sine',N(60),N(79),.18,.26);tone('triangle',N(72),N(91),.12,.06)},                                   // 뾰옹
  perfect(){noise(.08,.14,0,500);[N(79),N(84),N(88),N(91)].forEach((f,i)=>{tone('triangle',f,f,.16,.17,i*.065);tone('sine',f*2,f*2,.12,.04,i*.065)});tone('sine',N(96),N(96),.5,.12,.26)}, // 띠리링!
  good(){noise(.08,.16,0,450);tone('triangle',N(72),N(72),.12,.16,.02);tone('triangle',N(79),N(79),.16,.16,.1)},
  bonk(){tone('sine',520,180,.12,.3);tone('triangle',260,120,.1,.12);noise(.04,.14,0,1800)},              // 딱!
  thud(){tone('triangle',150,60,.2,.3);noise(.12,.25,0,400)},                     // 쿵
  whistle(at){tone('sine',N(86),N(62),.36,.16,at)},                             // 휘이잉↓
  fail(){[N(67),N(66),N(65)].forEach((f,i)=>tone('triangle',f,f,.2,.16,.25+i*.18));tone('triangle',N(64),N(55),.55,.16,.25+3*.18)}, // 빠밤밤바~
  up(){tone('sine',N(84),N(84),.08,.1);tone('sine',N(88),N(88),.12,.1,.06)},
  clear(){[72,76,79,84,79,84,88].forEach((m,i)=>{tone('triangle',N(m),N(m),i==6?.7:.16,.16,i*.11);tone('sine',N(m+12),N(m+12),i==6?.5:.1,.04,i*.11)})}}})();

const T_JUMP=620,T_POSE=420,T_FADE=260,T_FAIL=2200;
const $=id=>document.getElementById(id);
const store={get(){try{return JSON.parse(localStorage.getItem('lyp1')||'null')}catch(e){return null}},set(v){try{localStorage.setItem('lyp1',JSON.stringify(v))}catch(e){}}};
let DB=store.get()||{runs:[],best:0};
let S=null,F=null,hintedShort=false;
let hz=60;{let n=0,t0=0;const f=t=>{if(!t0)t0=t;n++;if(t-t0<1000)requestAnimationFrame(f);else hz=Math.round(n*1000/(t-t0))};requestAnimationFrame(f)}

// ---------- 판정 ----------
function zoneFor(h,stage,breather){const st=STAGES[stage];const c=(h+10)/130*100;const Z=st.Z*(breather?1.5:1);return{c,lo:c-Z/2,hi:c+Z/2,pl:c-st.P/2,ph:c+st.P/2,Z,P:st.P}}
function gaugeAt(ms){const T=STAGES[S.stage].T*1000;const t=(ms+S.g0/100*(T/2))%T;return(t<T/2?t/(T/2):2-t/(T/2))*100}
function judge(g){const z=S.zone,err=g*CM_PER-(S.h+10),Pc=z.P*CM_PER,Zc=z.Z*CM_PER;
 if(Math.abs(err)<=Pc/2)return{r:'perfect',err};if(Math.abs(err)<=Zc/2)return{r:'good',err};
 if(err>Zc/2)return{r:'over',err};if(err>=-(Zc/2+8))return{r:'weak',err};return{r:'tooweak',err}}

function newRun(){crowdOut();$('gaugeWrap').style.opacity=1;S={i:0,h:HEIGHTS[0],phase:'ready',t0:performance.now(),perfStreak:0,breather:false,jumps:[]};
 prepJump();$('clearLayer').hidden=true;['startCard','endCard','statsCard'].forEach(id=>$(id).hidden=true);$('hint').textContent='초록 구간에서 놓기 · 가운데는 PERFECT';$('hint').style.opacity=1}
function prepJump(){S.stage=stageOf(S.h);S.zone=zoneFor(S.h,S.stage,S.breather);const st=STAGES[S.stage];
 {const lead=300/(st.T*500)*100;S.g0=st.start==='zero'?0:Math.random()*Math.max(0,S.zone.lo-lead)}S.phase='ready';S.gauge=S.g0;S.anim=null;
 F.buildBox(S.h);$('gnum').textContent=S.h;drawGauge();fadeTo(0);
 // 숨 고르기 보너스: 배지 표시 + 초록 구간이 0.2초 동안 부드럽게 넓어짐 (판정은 처음부터 넓은 구간 기준)
 $('bonusBadge').hidden=!S.breather;
 if(S.breather){const zn=zoneFor(S.h,S.stage,false),ze=$('zone');ze.classList.remove('grow');ze.style.left=zn.lo+'%';ze.style.width=(zn.hi-zn.lo)+'%';void ze.offsetWidth;
  ze.classList.add('grow');ze.style.left=S.zone.lo+'%';ze.style.width=(S.zone.hi-S.zone.lo)+'%';clearTimeout(prepJump.t);prepJump.t=setTimeout(()=>ze.classList.remove('grow'),260)}}
function bonusMsg(){const m=$('bonusMsg');m.classList.remove('show');void m.offsetWidth;m.classList.add('show')}

// ---------- 입력 (게임 영역만) ----------
const area=$('stage');
function pressDown(ts){if(!S||S.phase!=='ready')return false;S.phase='hold';S.holdStart=ts;$('hint').style.opacity=0;return true}
function pressUp(ts){if(!S||S.phase!=='hold')return;const held=ts-S.holdStart;
 if(held<MIN_HOLD){S.phase='ready';S.gauge=S.g0;drawGauge();if(!hintedShort&&S.i===0){hintedShort=true;$('hint').textContent='조금 더 길게 눌러요'}$('hint').style.opacity=1;return}
 let g=gaugeAt(held);const J=judge(g);   // 손을 뗀 입력 시각으로 판정
 S.jumps.push({h:S.h,stage:S.stage,g:+g.toFixed(2),err:+J.err.toFixed(1),r:J.r});
 S.perfStreak=J.r==='perfect'?S.perfStreak+1:0;S.nextBreather=S.perfStreak>=3;if(S.nextBreather){S.perfStreak=0;if(S.i<HEIGHTS.length-1)bonusMsg()}
 S.phase='anim';S.anim={t:performance.now(),J,g};flash(J.r);SND.jump();if(J.r==='over')SND.whistle(.36)}
// 누르는 중에 화면을 벗어나면(탭 전환·앱 전환·창 포커스 잃음·터치 취소) 판정 없이 다시 누르기 상태로
function cancelHold(){if(S&&S.phase==='hold'){S.phase='ready';S.gauge=S.g0;drawGauge();$('hint').style.opacity=1}keyHeld=false}
area.addEventListener('pointerdown',e=>{SND.unlock();if(e.target.closest('.card,button'))return;if(!S||S.phase!=='ready')return;e.preventDefault();
 try{area.setPointerCapture(e.pointerId)}catch(_){};pressDown(e.timeStamp)},{passive:false});
area.addEventListener('pointerup',e=>{if(!S||S.phase!=='hold'||keyHeld)return;e.preventDefault();pressUp(e.timeStamp)},{passive:false});
area.addEventListener('pointercancel',()=>{if(!keyHeld)cancelHold()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHold()});
window.addEventListener('blur',cancelHold);window.addEventListener('pagehide',cancelHold);
// 스페이스바: 누르고 있다가 떼기 = 터치와 같음. 시작·완주·실패 화면에서는 START / REPLAY
let keyHeld=false;
window.addEventListener('keydown',e=>{if(e.code!=='Space'&&e.key!==' ')return;e.preventDefault();if(e.repeat)return;SND.unlock();
 if(!$('startCard').hidden||!$('endCard').hidden||$('clearLayer').classList.contains('go')){newRun();return}
 if(pressDown(e.timeStamp))keyHeld=true});
window.addEventListener('keyup',e=>{if(e.code!=='Space'&&e.key!==' ')return;e.preventDefault();if(!keyHeld)return;keyHeld=false;pressUp(e.timeStamp)});
area.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(e.target.closest('#stage'))e.preventDefault()},{passive:false});
const LABEL={perfect:['PERFECT','#3f6f00'],good:['GOOD','#2f6f22'],weak:['NO REP','#d6493e'],tooweak:['NO REP','#d6493e'],over:['NO REP','#d6493e']};
const WHY={weak:'발굽이 박스에 걸렸어요',tooweak:'힘이 모자랐어요',over:'박스를 넘어갔어요'};
function flash(r){const f=$('flash');f.textContent=LABEL[r][0];f.style.color=LABEL[r][1];f.style.opacity=1;setTimeout(()=>f.style.opacity=0,560)}
function fadeTo(v){$('fade').style.opacity=v}

function finish(clear,why){const dur=(performance.now()-S.t0)/1000,reached=clear?100:(S.i?HEIGHTS[S.i-1]:0);
 clear?SND.clear():SND.fail();S.phase='over';$('bonusBadge').hidden=true;const run={at:Date.now(),clear,why:why||null,reached,failAt:clear?null:S.h,dur:+dur.toFixed(1),hz,jumps:S.jumps};
 DB.runs.push(run);DB.best=Math.max(DB.best,reached);store.set(DB);($('best')||{}).textContent='BEST '+DB.best+'cm';
 $('endTitle').textContent=clear?'100 CLEAR':'NO REP';$('endWhy').textContent=clear?'':WHY[why];$('endWhy').hidden=clear;
 $('endBig').textContent=reached+'cm';
 $('gaugeWrap').style.opacity=clear?0:1;if(clear){$('clearLayer').hidden=false;$('clearLayer').classList.remove('go');setTimeout(()=>$('clearLayer').classList.add('go'),2400)}else setTimeout(()=>$('endCard').hidden=false,250)}

// 진행선이 중앙 PERFECT 선을 새로 통과하는 순간에만 짧은 반짝 (안내용 · 판정과 무관)
function perfPass(a,b){const c=S.zone.c;if(a===b||(a-c)*(b-c)>0)return;if(a===c)return;
 const p=$('perf');p.classList.remove('hit');void p.offsetWidth;p.classList.add('hit');
 const fx=$('gfx'),rail=$('rail');fx.style.left=(4+rail.clientWidth*c/100)+'px';
 const add=(cls,st)=>{const e=document.createElement('i');e.className=cls;if(st)Object.assign(e.style,st);e.addEventListener('animationend',()=>e.remove());fx.appendChild(e)};
 add('ring');[[-17,-22],[18,-20],[2,-30]].forEach(([dx,dy])=>add('spk',{'--dx':dx+'px','--dy':dy+'px'}))}
function drawGauge(){if(!S)return;const z=S.zone,sh=STAGES[S.stage].shake;
 $('zone').style.left=z.lo+'%';$('zone').style.width=(z.hi-z.lo)+'%';$('perf').style.left=((z.pl+z.ph)/2)+'%';
 const j=sh&&S.phase==='hold'?Math.sin(performance.now()/23)*sh:0;$('needle').style.left=Math.max(0,Math.min(100,S.gauge+j))+'%'}

// ---------- 라임양 리그 ----------
const RIG={};
function splitX(geo){const g=geo.index?geo.toNonIndexed():geo,out=[[],[]],attrs=Object.keys(g.attributes),pos=g.attributes.position;
 for(let i=0;i<pos.count;i+=3){const cx=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3;out[cx<0?0:1].push(i)}
 return out.map(list=>{const ng=new THREE.BufferGeometry();attrs.forEach(k=>{const a=g.attributes[k],arr=new a.array.constructor(list.length*3*a.itemSize);list.forEach((v,j)=>{for(let q=0;q<3;q++)for(let c=0;c<a.itemSize;c++)arr[(j*3+q)*a.itemSize+c]=a.array[(v+q)*a.itemSize+c]});ng.setAttribute(k,new THREE.BufferAttribute(arr,a.itemSize,a.normalized))});return ng})}
function buildRig(){const sheep=F.sheep;const root=new THREE.Group(),squash=new THREE.Group();
 root.position.copy(sheep.position);root.rotation.y=sheep.rotation.y;F.S.add(root);root.add(squash);
 sheep.position.set(0,0,0);sheep.rotation.set(0,0,0);sheep.scale.setScalar(F.U);squash.add(sheep);
 // 팔: 어깨 피벗
 RIG.arm={};for(const t of ['L','R']){const sd=t==='L'?-1:1;const g=new THREE.Group();g.position.set(sd*.235,.45,0);sheep.add(g);
  for(const n of ['arm_'+t,'hands_'+t]){const o=sheep.getObjectByName(n);if(o){o.position.x-=sd*.235;o.position.y-=.45;g.add(o)}}RIG.arm[t]=g}
 // 눈: 가운데 기준으로 눈을 감거나 크게 뜸
 const eg=new THREE.Group();const ctr=new THREE.Vector3(0,.668,.17);eg.position.copy(ctr);sheep.add(eg);
 for(const n of ['eyes','eyehl']){const o=sheep.getObjectByName(n);if(o){o.position.sub(ctr);eg.add(o)}}RIG.eyes=eg;
 // 다리: 엉덩이 피벗 (다리+발굽)
 const lg=new THREE.Group();lg.position.set(0,.2,0);sheep.add(lg);RIG.legs=lg;
 // 왼다리·오른다리 분리: 다리/발굽 메쉬를 삼각형 중심 x 부호로 나눠 각각의 엉덩이 피벗에 붙임
 const hip={L:new THREE.Group(),R:new THREE.Group()};lg.add(hip.L,hip.R);
 for(const n of ['limbs','hooves']){const o=sheep.getObjectByName(n);if(!o)continue;o.updateMatrix();
  const parts=splitX(o.geometry);['L','R'].forEach((t,i)=>{const m=new THREE.Mesh(parts[i],o.material);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.position.y-=.2;m.userData.t=t;hip[t].add(m)});o.parent.remove(o)}
 for(const t of ['L','R']){const bb=new THREE.Box3();hip[t].children.forEach(m=>{m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix))});const cx=(bb.min.x+bb.max.x)/2;hip[t].position.x=cx;hip[t].children.forEach(m=>m.position.x-=cx)}
 RIG.leg=hip;
 // 놀람 입: 동그란 입
 const mo=new THREE.Mesh(new THREE.SphereGeometry(.032,24,16),new THREE.MeshStandardMaterial({color:F.LC('#7a2730'),roughness:.6}));mo.scale.set(1,1.15,.35);mo.position.set(0,.578,.214);mo.visible=false;sheep.add(mo);
 const mi=new THREE.Mesh(new THREE.SphereGeometry(.033,24,16),new THREE.MeshStandardMaterial({color:F.LC('#f2cdb4'),roughness:.7}));mi.scale.set(1.5,1.05,.3);mi.position.set(0,.58,.206);mi.visible=false;sheep.add(mi);RIG.mouth=[mo,mi];
 const mc=new THREE.Mesh(new THREE.SphereGeometry(.03,20,12),new THREE.MeshStandardMaterial({color:F.LC('#6b2a2e'),roughness:.6}));mc.scale.set(1.05,.2,.3);mc.position.set(0,.582,.213);mc.visible=false;sheep.add(mc);RIG.mouthC=mc;// 다문 입 (힘 모으기)
 ['tongue'].forEach(n=>{RIG[n]=sheep.getObjectByName(n)});
 Object.assign(RIG,{root,squash,sheep});RIG.home=root.position.clone()}

// ---------- 효과 (스프라이트) ----------
function spriteTex(draw){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');draw(x);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const TEX={};
function makeTex(){TEX.dust=spriteTex(x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(250,246,236,1)');g.addColorStop(.6,'rgba(244,236,220,.75)');g.addColorStop(1,'rgba(244,236,220,0)');x.fillStyle=g;x.fillRect(0,0,128,128)});
 const star=(fill,stroke)=>spriteTex(x=>{x.translate(64,64);x.beginPath();for(let i=0;i<10;i++){const r=i%2?22:56,a=i*Math.PI/5-Math.PI/2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fillStyle=fill;x.fill();x.lineWidth=7;x.strokeStyle=stroke;x.stroke()});
 TEX.star=star('#d4f04a','#8db21f');TEX.bonk=star('#ffd45a','#e0952a');
 TEX.conf=['#c8f031','#78B84A','#ffffff','#ffb3c1','#ffd45a','#8cc8f0'].map(c=>spriteTex(x=>{x.fillStyle=c;x.fillRect(34,46,60,36)}));
 TEX.drop=spriteTex(x=>{x.fillStyle='#8cc8f0';x.beginPath();x.moveTo(64,10);x.quadraticCurveTo(110,80,64,116);x.quadraticCurveTo(18,80,64,10);x.fill();x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.ellipse(52,74,9,16,-.4,0,7);x.fill()})}
const FX=[];
function emit(tex,pos,vel,size,life,grav,grow,spin){const m=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false});const s=new THREE.Sprite(m);s.position.copy(pos);s.scale.setScalar(size);F.S.add(s);
 FX.push({s,v:vel.clone(),life,t:0,grav:grav||0,grow:grow||0,size,spin:spin||0})}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function dust(p,n,spd){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2;emit(TEX.dust,p.clone().add(V(0,.04,0)),V(Math.cos(a)*spd*(.6+Math.random()*.6),.15+Math.random()*.25,Math.sin(a)*spd*.6),.13+Math.random()*.06,.5,-.2,1.2)}}
function stars(p,n){for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2.6;const s=1.6+Math.random()*1.4;emit(TEX.star,p.clone(),V(Math.cos(a+Math.PI/2)*s*.7,1.2+Math.random()*1.6,(Math.random()-.5)*.6),.16+Math.random()*.1,.85,-3.2,0,3)}}
function bonk(p){for(let i=0;i<5;i++){const a=i/5*Math.PI*2;emit(TEX.bonk,p.clone(),V(Math.cos(a)*.9,Math.sin(a)*.9+.3,.2),.16,.5,0,0,5)}}
// 축하하러 뛰어오는 양들
let CROWD=[];
function crowdIn(){crowdOut();const H=RIG.home,BX=F.BX,BZ=F.BZ;
 const spots=[[H.x-.35,H.z+.25],[H.x+.45,BZ-1.0],[BX-.45,BZ-1.85],[H.x-.75,BZ-1.55],[H.x+.7,BZ+.95],[BX+.7,BZ-2.6],[H.x+.15,BZ-2.6]];
 spots.forEach(([tx,tz],i)=>{const fromL=i%2===0,sx=fromL?H.x-3.6:BX+3.4,sz=tz+(Math.random()-.5)*.6;const g=F.farSheep(sx,F.hillY(sx,sz),sz,.58+Math.random()*.1,0,true);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});CROWD.push({g,sx,sz,tx,tz,delay:120*i+Math.random()*200,dur:1500+Math.random()*500,ph:Math.random()*6})})}
function crowdOut(){CROWD.forEach(c=>F.S.remove(c.g));CROWD=[]}
function stepCrowd(now){if(!S||!S.cel){F.FARS.forEach(g=>g.position.y=g.userData.base.y);return}
 const k=now-S.cel.t;
 CROWD.forEach(c=>{const t=k-c.delay;let x=c.sx,z=c.sz,hop;
  if(t<c.dur){const u=Math.max(0,t)/c.dur,e=1-(1-u)*(1-u);x=lerp(c.sx,c.tx,e);z=lerp(c.sz,c.tz,e);hop=.12*Math.abs(Math.sin(t/95));c.g.rotation.y=Math.atan2(-(c.tz-c.sz),c.tx-c.sx)}
  else{const t2=t-c.dur;x=c.tx;z=c.tz;hop=.2*Math.abs(Math.sin(t2/170+c.ph));const ty=Math.atan2(-(F.BZ-z),F.BX-x);c.g.rotation.y+=(ty-c.g.rotation.y)*.15}
  c.g.position.set(x,F.hillY(x,z)+hop,z)});
 F.FARS.forEach((g,i)=>{g.position.y=g.userData.base.y+.12*Math.abs(Math.sin(k/180+i*1.3))})}// 먼 언덕의 양들도 제자리에서 폴짝
function confetti(n){const X=F.BX,Z=F.BZ,top=(S?S.h:100)*F.CM;for(let i=0;i<n;i++){const t=TEX.conf[i%TEX.conf.length];
 emit(t,V(X+(Math.random()-.5)*5,top+1.6+Math.random()*2.2,Z+(Math.random()-.3)*1.6),V((Math.random()-.5)*.5,-(.5+Math.random()*.6),0),.12+Math.random()*.08,2.8+Math.random(),-.15,0,(Math.random()-.5)*10)}}
function sweat(p){for(let i=0;i<3;i++)emit(TEX.drop,p.clone().add(V((i-1)*.12,0,.1)),V((i-1)*.6,1.1+Math.random()*.4,0),.13,.7,-3.5,0)}
function stepFX(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;const u=f.t/f.life;if(u>=1){F.S.remove(f.s);f.s.material.dispose();FX.splice(i,1);continue}
 f.v.y+=f.grav*dt;f.s.position.addScaledVector(f.v,dt);f.s.scale.setScalar(f.size*(1+f.grow*u));f.s.material.opacity=1-u*u;f.s.material.rotation+=f.spin*dt}}

// ---------- 동작 ----------
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const spring=(t,a,d,f)=>a*Math.exp(-t/d)*Math.cos(t/f);
const lerp=(a,b,u)=>a+(b-a)*u;
let shakeT=-1;
function pose(now){const H=RIG.home,CHH=F.U,BWH=F.BW/2,topY=(S?S.h:30)*F.CM+.04,BX=F.BX,BZ=F.BZ;
 const P={x:H.x,y:0,z:H.z,ry:Math.PI/4,tilt:0,piv:0,sx:1,sy:1,fwd:.15,side:.08,leg:0,eye:1,eyeW:1,mouthO:0,boxDx:0,fade:0};
 if(S&&S.cel){// 100 CLEAR 축하: 팔·다리를 각각 따로 움직임
  const k=now-S.cel.t,C=2300,c=k%C,n=Math.floor(k/C);P.x=S.cel.x;P.z=BZ;P.y=topY;P.eye=.2;P.side=.5;P.fwd=-2.95;
  const hopY=(u,h)=>h*Math.sin(Math.PI*u),sq=u=>u<.1||u>.92;
  if(c<520){const w=Math.sin(c/520*Math.PI*2);P.ry=0;                                      // 정면 제자리 발 구르기: 한 발은 박스에 붙이고 다른 발만 번갈아 들기
   P.y+=.035*Math.abs(w);P.legL=-.6*Math.max(0,w);P.legR=-.6*Math.max(0,-w);P.tilt=-.06*w;
   P.fwdR=-2.5-.7*Math.abs(Math.sin(c/70));P.sideR=.35;P.fwdL=-1.7+.3*w;P.sideL=1.05+.25*w}
  else if(c<1040){const u=(c-520)/520,sw=Math.sin(Math.PI*2*u);P.y+=hopY(u,.24);P.ry=.55*sw;P.tilt=.22*sw;  // 좌우 흔들기: 기우는 쪽 팔은 내리고 반대 팔은 번쩍, 다리는 반대로 차기
   P.fwdL=-2.95+.9*Math.max(0,sw);P.sideL=.4+.7*Math.max(0,sw);P.fwdR=-2.95+.9*Math.max(0,-sw);P.sideR=.4+.7*Math.max(0,-sw);if(sq(u))P.sy=.88}// 공중에서는 두 다리 함께
  else if(c<1160){const u=(c-1040)/120;P.sy=1-.25*ease(u);P.fwd=-1.2;P.side=.3;P.ry=0}     // 크게 웅크리기
  else if(c<1940){const u=(c-1160)/780,sp=Math.sin(Math.PI*u);P.y+=hopY(u,.62);P.ry=Math.PI*2*ease(u);P.sy=1.12-.2*sp;  // 360° 회전: 팔 번쩍, 한쪽 무릎만 접기
   P.fwdL=-3.05;P.fwdR=-2.7-.35*sp;P.sideL=.3;P.sideR=.55;P.leg=-.5*sp;
   if(u>.97&&S.cel.n!==n){S.cel.n=n;stars(V(P.x,topY+CHH*1.05,BZ),10);confetti(25);if(n<6)SND.up()}}
  else{const s2=spring(c-1940,.22,90,30);P.sy=1-s2;P.ry=.15;P.fwdR=-3.0;P.sideR=.35;P.fwdL=-1.5;P.sideL=1.25;P.legL=.3}// 오른발은 디딘 채 왼발 뒤로 살짝  // 착지 포즈: 오른팔 번쩍, 왼팔 옆으로, 왼발 뒤로 살짝
  P.sx=1/Math.sqrt(P.sy);return P}
 if(!S||S.phase==='ready'||(S.phase==='over'&&!S.anim)){P.sy=1+.015*Math.sin(now/420);P.sx=1/Math.sqrt(P.sy);
  if(Math.floor(now/2600)%3===2){const u=(now%2600)/2600;P.eye=u>.45&&u<.5?.15:1}return P}
 if(S.phase==='hold'){const g=S.gauge/100,sh=STAGES[S.stage].shake,k=g<.5?g*.6:.3+(g-.5)*1.5;// 후반으로 갈수록 크게 낮아짐
  P.sy=1-.33*k;P.sx=1+.14*k;P.tilt=-.26*k;P.y=-.03*CHH*k;P.fwd=.3+1.6*k;P.side=.12;P.leg=.12*k;P.eye=g>.6?lerp(.75,.5,(g-.6)/.4):1;P.mouthC=g>.6?1:0;
  if(sh){P.x+=Math.sin(now/21)*.008*sh;P.tilt+=Math.sin(now/37)*.02*sh}return P}
 const a=S.anim,el=now-a.t,J=a.J,edge=BX-BWH,T0=90;
 // 착지 지점: [x, y, z]
 const land={perfect:[BX,topY,BZ],good:[edge+.16,topY,BZ],weak:[edge-.05,topY,BZ],tooweak:[edge-.19,Math.max(.06,S.h*F.CM*.35),BZ],over:[BX-.42-F.BW*.1,0,BZ-.7]}[J.r];
 const peakY={perfect:Math.max(a.g*CM_PER*F.CM,topY+.3),good:Math.max(a.g*CM_PER*F.CM,topY+.25),weak:topY+.1,tooweak:land[1]+.12,over:topY+.75}[J.r];
 // 1) 도약
 if(el<T0){const u=ease(el/T0);P.sy=.72+.48*u;P.sx=1/Math.sqrt(P.sy);P.fwd=1.3-3.9*u;P.side=.2;return P}
 // 2) 공중: 다리를 엉덩이에서 앞으로 당기고 몸을 살짝 말기
 if(el<T_JUMP){const u=(el-T0)/(T_JUMP-T0);P.x=lerp(H.x,land[0],u);P.z=lerp(H.z,land[2],u);
  const y1=land[1],m=peakY,A=2*y1-4*m,B=4*m-y1;P.y=A*u*u+B*u;
  if(J.r==='over'){const k=.6;if(u<k){const v=u/k;P.x=lerp(H.x,BX,v);P.z=lerp(H.z,BZ,v);P.y=m*(1-(1-v)*(1-v))}else{const v=(u-k)/(1-k);P.x=lerp(BX,land[0],v*v);P.z=lerp(BZ,land[2],1-(1-v)*(1-v));P.y=m*(1-Math.pow(v,2.6))}}// 박스 뒤로 먼저 떨어진 뒤 마지막에 옆으로
  const tuck=Math.sin(Math.PI*u);P.sy=1.1-.22*tuck;P.sx=1/Math.sqrt(P.sy);P.ry=Math.PI/4+.35*tuck;P.fwd=-2.6+1.2*tuck;P.side=.35;P.tilt=-.14*tuck;P.leg=-.9*tuck;
  if(J.r==='weak'&&u>.75){P.leg=-.2;P.eyeW=1.2}return P}
 const t=el-T_JUMP;P.x=land[0];P.z=land[2];P.y=land[1];
 if(J.r==='perfect'){// 정중앙 쿵 → 눈에 띄게 납작 (잠깐 유지) → 높게 통 튀어 오름 → 만세
  if(t<170){const k=t<50?ease(t/50):1;P.sy=1-.36*k;P.sx=1+.28*k;P.fwd=-.3;P.side=.7;P.leg=-.25*k}
  else if(t<500){const u=(t-170)/330;P.y=topY+.34*Math.sin(Math.PI*u);P.sy=1.14-.14*u;P.sx=1/Math.sqrt(P.sy);P.fwd=-2.95;P.side=.45;P.eye=.2;P.leg=-.15*Math.sin(Math.PI*u)}
  else{const s2=spring(t-500,.14,80,30);P.sy=1-s2;P.sx=1+s2*.7;P.fwd=-2.95;P.side=.45;P.eye=.2}
  P.ry=Math.PI/5;
  if(!a.fx){a.fx=1;dust(V(P.x,topY,P.z),8,.7);shakeT=now;SND.perfect()}
  if(t>170&&!a.fx2){a.fx2=1;stars(V(P.x,topY+CHH*1.05,P.z),16)}
  if(t>T_POSE+120&&S.i<HEIGHTS.length-1)P.fade=ease((t-T_POSE-120)/T_FADE);return P}
 if(J.r==='good'){// 앞쪽에 겨우 닿음 → 팔을 휘저으며 앞뒤로 흔들 → 안정
  const s=spring(t,.12,80,34);P.sy=1-s;P.sx=1+s*.7;const w=Math.exp(-t/300);
  P.tilt=.38*w*Math.sin(t/70);P.side=1.4+1.2*w*Math.sin(t/36);P.fwd=-.9+.9*w*Math.cos(t/36);P.x=land[0]-.05*Math.sin(t/70)*w;P.eyeW=t<300?1.25:1;P.mouthO=t<300?1:0;
  if(!a.fx){a.fx=1;dust(V(P.x,topY,P.z),4,.45);SND.good()}
  if(t>T_POSE+120&&S.i<HEIGHTS.length-1)P.fade=ease((t-T_POSE-120)/T_FADE);return P}
 if(J.r==='weak'){// 발굽이 앞 모서리에 걸림 → 그 발을 축으로 뒤로 기울며 팔이 확 벌어짐 → 엉덩방아
  const s=t*.6;P.mouthO=1;P.eyeW=1.3;P.piv=.22;// 앞발(박스 쪽)을 축으로 회전
  if(!a.fx){a.fx=1;bonk(V(edge-.04,topY+.12,BZ+.3));SND.bonk()}// 별은 발굽보다 살짝 위·앞에서 터져 발굽을 가리지 않게
  if(s<120){P.y=topY-.07*CHH;P.x=edge-.16;P.tilt=.07;P.side=lerp(.35,2.0,ease(s/50));P.fwd=-1.3;P.sy=.93;P.sx=1.04;P.legR=-.62;P.legL=.3;P.mouthO=2;P.eyeW=1.3;return P}// 발끝이 앞면·윗면 경계에 걸림// 앞발굽을 모서리에 걸친 채 멈칫// 발굽이 모서리에 걸린 채 멈칫
  if(s<400){const w=(s-120)/280;P.y=topY-.07*CHH*(1-w);P.x=edge-.16+.09*w;P.legR=-.62*(1-w);P.legL=.3*(1-w);P.tilt=.08+.32*ease(w)+.06*Math.sin(s/30);P.side=1.9+.5*Math.sin(s/26);P.fwd=-1.8;return P}
  const u=Math.min(1,(s-400)/240);P.piv=.22*(1-u);P.x=land[0]-.45*ease(u);P.y=lerp(topY,0,u*u);P.tilt=.4+.8*ease(u);P.fwd=-2.5;P.side=1.4;P.leg=-.6*ease(u);
  if(u>=1){const t2=s-640;P.tilt=.32+spring(t2,.2,90,40);P.sy=.95;P.sx=1.02;P.eye=.25;P.fwd=.1;P.side=.6;P.leg=-.5;
   if(!a.fx2){a.fx2=1;sweat(V(P.x,CHH*.95,BZ));SND.thud()}}return P}
 if(J.r==='tooweak'){// 정강이가 박스 앞면에 쿵 (접촉 순간 별) → 몸통이 짧게 눌림 → 박스가 밀림 → 미끄러져 앉음
  P.mouthO=1;P.eyeW=1.3;P.boxDx=t<280?.07*Math.sin(t/280*Math.PI):0;
  if(!a.fx){a.fx=1;bonk(V(edge-.02,land[1]+.12,BZ+.25));shakeT=now;SND.bonk();SND.thud()}
  if(t<280){const k=t<60?ease(t/60):1;P.sx=1-.28*k;P.sy=1+.1*k;P.x=land[0]+.03*k;P.fwd=-2.0;P.side=1.0;P.leg=-.35;P.mouthO=2;return P}// 박스 앞면에 눌린 채 잠깐 유지
  const u=Math.min(1,(t-280)/320);P.y=lerp(land[1],-.15*CHH,u*u);P.x=land[0]+.03-.15*u;P.sx=lerp(.8,1.02,u);P.tilt=.12*u;P.fwd=lerp(-2.0,.35,u);P.side=lerp(1.0,.95,u);P.leg=lerp(-.35,-1.3,u);P.mouthO=2;// 박스 앞면을 따라 미끄러져 내려와 엉덩방아
  if(u>=1){const t2=t-600;P.sy=.95+spring(t2,.05,80,30);P.sx=1.02;P.tilt=.12;P.eye=.25;P.mouthO=0;P.leg=-1.3;P.fwd=.35;P.side=.95;
   if(!a.fx2){a.fx2=1;sweat(V(P.x,CHH*.85,BZ))}}return P}
 if(J.r==='over'){// 박스 윗면보다 높이 넘어감 → 박스 뒤 풀밭에 쿵 → 털썩 주저앉음 (박스 위로 머리)
  P.ry=Math.PI/2.6;P.mouthO=1;P.eyeW=1.3;
  if(!a.fx){a.fx=1;SND.thud()}if(t<150){const s=spring(t,.28,70,30);P.sy=1-s;P.sx=1+s*.8;P.fwd=-2.2;P.side=1.1;return P}
  const u=Math.min(1,(t-150)/260);P.tilt=-.3*Math.sin(Math.PI*Math.min(1,u*1.4))+.1*u;P.side=1.4;P.fwd=-1.4;P.leg=-1.3*ease(u);P.y=-.15*CHH*ease(u);
  if(u>=1){const t3=t-410;P.sy=.95+spring(t3,.05,80,30);P.sx=1.02;P.tilt=.1;P.eye=.25;P.side=1.0;P.fwd=.35;P.leg=-1.3;P.y=-.15*CHH;P.mouthO=0;
   if(!a.fx2){a.fx2=1;sweat(V(P.x,CHH*.9,P.z))}}return P}
 return P}

function apply(P,now){const r=RIG;r.root.position.set(P.x,P.y,P.z);r.root.rotation.set(0,P.ry,0);
 r.squash.rotation.set(0,0,0);r.root.rotation.z=0;
 // 화면 기준 기울기: 월드 z축 회전
 r.root.quaternion.setFromEuler(new THREE.Euler(0,P.ry,0));r.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),P.tilt));
 // 축 이동: 앞발(화면 오른쪽)을 축으로 기울기
 if(P.piv){r.root.position.x+=P.piv-P.piv*Math.cos(P.tilt);r.root.position.y+=-P.piv*Math.sin(P.tilt)*-1*0+Math.max(0,P.piv*Math.sin(P.tilt))}
 r.squash.scale.set(P.sx,P.sy,P.sx);
 r.legs.rotation.x=P.leg;if(r.leg){r.leg.L.rotation.x=P.legL||0;r.leg.R.rotation.x=P.legR||0}
 r.mouth[0].visible=P.mouthO>0;r.mouth[1].visible=P.mouthO>0||P.mouthC>0;r.mouthC.visible=P.mouthC>0&&!(P.mouthO>0);if(r.tongue)r.tongue.visible=!(P.mouthO>0||P.mouthC>0);
 r.mouth[0].scale.set(P.mouthO>1?1.25:1,(P.mouthO>1?1.25:1)*1.15,.35);
 r.arm.L.rotation.set(P.fwdL??P.fwd+(P.armD||0),0,-(P.sideL??P.side));r.arm.R.rotation.set(P.fwdR??P.fwd-(P.armD||0),0,P.sideR??P.side);
 r.eyes.scale.set(P.eyeW,P.eye*P.eyeW,1);
 F.box.position.x=F.BX+P.boxDx;
 // 발밑 그림자
 const onBox=Math.abs(P.y-(S?S.h*F.CM+.04:0))<.02&&Math.abs(P.x-F.BX)<F.BW*.6;const gy=onBox?P.y:0;
 F.sheepBlob.position.set(P.x+.02,gy+.006,P.z+.02);const k=Math.max(.35,1-(P.y-gy)/1.2);F.sheepBlob.scale.set(.95*F.U*.7*k,.55*F.U*.7*k,1);F.sheepBlob.material.opacity=k;
 fadeTo(P.fade);
 if(shakeT>0&&now-shakeT<230){const q=1-(now-shakeT)/230;F.cam.position.x+=(Math.random()-.5)*.06*q;F.cam.position.y+=(Math.random()-.5)*.06*q}}

window.onFrame=(now,dt)=>{if(!RIG.root)return;
 const FZ=false;
 if(S&&S.phase==='hold'){const pg=S.gauge;S.gauge=gaugeAt(Math.max(0,now-S.holdStart));drawGauge();perfPass(pg,S.gauge)}
 if(S&&S.phase==='anim'&&!FZ){const el=now-S.anim.t,ok=S.anim.J.r==='perfect'||S.anim.J.r==='good';
  if(ok&&el>(S.i>=HEIGHTS.length-1?T_JUMP+T_POSE+60:T_JUMP+T_POSE+T_FADE)){S.i++;S.breather=S.nextBreather;if(S.i>=HEIGHTS.length){S.cel={t:now,n:0,x:S.anim.J.r==='perfect'?F.BX:F.BX-F.BW/2+.16};S.anim=null;confetti(90);crowdIn();finish(true);}else{S.h=HEIGHTS[S.i];prepJump();SND.up()}}
  else if(!ok&&el>T_FAIL){finish(false,S.anim.J.r)}}
 if(S&&S.phase!=='over')$('time').textContent=((now-S.t0)/1000).toFixed(1)+'s';
 if(S&&S.cel&&now-S.cel.t<5000)S.cel.acc=(S.cel.acc||0)+dt*40,confetti(Math.floor(S.cel.acc)),S.cel.acc%=1;
 stepCrowd(now);apply(pose(now),now);stepFX(dt)};

window.onFarmReady=f=>{F=f;buildRig();makeTex();$('load').hidden=true;($('best')||{}).textContent='BEST '+DB.best+'cm'};

// ---------- 기록 ----------
function statsHTML(){const R=DB.runs;if(!R.length)return'<h2>기록</h2><p>아직 플레이 기록이 없어요.</p><div class="row"><button class="primary" id="closeStats">닫기</button></div>';
 const st=STAGES.map(()=>({a:0,s:0,p:0}));const why={weak:0,tooweak:0,over:0};let perf=0,tot=0;
 R.forEach(r=>{r.jumps.forEach(j=>{st[j.stage].a++;if(j.r==='perfect'||j.r==='good')st[j.stage].s++;if(j.r==='perfect'){st[j.stage].p++;perf++}tot++});if(r.why)why[r.why]++});
 const cl=R.filter(r=>r.clear),avg=(R.reduce((a,r)=>a+r.reached,0)/R.length).toFixed(1),hzs=[...new Set(R.map(r=>r.hz))].join(', ');
 return`<h2>기록</h2><p><b>${R.length}판</b> · 평균 도달 <b>${avg}cm</b> · 클리어 ${cl.length}판${cl.length?` (평균 ${(cl.reduce((a,r)=>a+r.dur,0)/cl.length).toFixed(1)}초)`:''}</p>
 <table><tr><th>단계</th><th>시도</th><th>성공률</th><th>퍼펙트</th></tr>${st.map((s,i)=>`<tr><td>${STAGES[i].name}</td><td>${s.a}</td><td>${s.a?Math.round(s.s/s.a*100)+'%':'-'}</td><td>${s.a?Math.round(s.p/s.a*100)+'%':'-'}</td></tr>`).join('')}</table>
 <table><tr><th>실패 이유</th><th>횟수</th></tr><tr><td>발굽 걸림 (조금 약함)</td><td>${why.weak}</td></tr><tr><td>정강이 걸림 (너무 약함)</td><td>${why.tooweak}</td></tr><tr><td>넘어감 (너무 셈)</td><td>${why.over}</td></tr></table>
 <p><small>전체 퍼펙트 ${tot?Math.round(perf/tot*100):0}% · 화면 주사율 ${hzs}Hz · 최근 실패 높이 ${R.slice(-5).map(r=>r.clear?'클리어':r.failAt+'cm').join(', ')}</small></p>
 <div class="row"><button id="copyStats">기록 복사</button><button id="resetStats">기록 지우기</button><button class="primary" id="closeStats">닫기</button></div>`}
function openStats(){const b=$('statsBox');b.innerHTML=statsHTML();$('statsCard').hidden=false;b.querySelector('#closeStats').onclick=()=>$('statsCard').hidden=true;
 const c=b.querySelector('#copyStats');if(c)c.onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(DB.runs.map(r=>({clear:r.clear,why:r.why,reached:r.reached,dur:r.dur,hz:r.hz,jumps:r.jumps.map(j=>`${j.h}:${j.r}:${j.err}`).join(' ')}))));c.textContent='복사했어요'}catch(e){c.textContent='복사 안 됨'}};
 const r=b.querySelector('#resetStats');if(r)r.onclick=()=>{if(r.dataset.sure){DB={runs:[],best:0};store.set(DB);($('best')||{}).textContent='BEST 0cm';openStats()}else{r.dataset.sure=1;r.textContent='한 번 더 누르면 지워요'}}}
const sb=$('snd');const sl=()=>{sb.innerHTML=SND.on?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';sb.setAttribute('aria-label',SND.on?'소리 끄기':'소리 켜기');sb.classList.toggle('off',!SND.on)};sl();sb.onclick=()=>{SND.unlock();SND.toggle();sl()};
$('startBtn').onclick=newRun;$('againBtn').onclick=newRun;$('againBtn2').onclick=newRun;

}
