const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const keys={}, WORLD=1800;
let player={x:900,y:900,r:15,angle:0,speed:170,logs:0,coins:320,axe:1,bag:10,level:1,xp:0};
let camera={x:0,y:0},trees=[],logs=[],particles=[],puffs=[],floating=[],sawDust=[],shopOpen=false;
const mill={x:900,y:290,w:180,h:120};

function rand(a,b){return a+Math.random()*(b-a)}
function seededTree(i){const x=(i*239%WORLDDummy()) }
function WORLDDummy(){return WORLD}
for(let i=0;i<110;i++){let x,y,ok=false;for(let t=0;t<20&&!ok;t++){x=rand(55,WORLD-55);y=rand(55,WORLD-55);ok=Math.hypot(x-mill.x,y-mill.y)>210&&(!trees.length||trees.every(t=>Math.hypot(t.x-x,t.y-y)>45))}if(ok)trees.push({x,y,r:rand(24,32),health:rand(3,6),max:6,hit:0,shake:0,kind:Math.floor(rand(0,3)),fallen:0})}

addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '||e.key==='Enter')chop();if(e.key.toLowerCase()==='e')tryInteract()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('pointerdown',e=>{const p=screenToWorld(e.clientX,e.clientY);aimChop(p.x,p.y)});

const joy=document.getElementById('joystick'),stick=joy?.querySelector('i');let joyVec={x:0,y:0};
if(joy){joy.addEventListener('pointerdown',joyMove);joy.addEventListener('pointermove',e=>e.buttons&&joyMove(e));joy.addEventListener('pointerup',()=>{joyVec={x:0,y:0};stick.style.transform=''})}
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),m=Math.min(l,38);joyVec={x:dx/(l||1),y:dy/(l||1)};if(l>38){joyVec.x=dx/l;joyVec.y=dy/l}stick.style.transform=`translate(${joyVec.x*m}px,${joyVec.y*m}px)`}
document.getElementById('chopBtn')?.addEventListener('pointerdown',()=>chop());

function screenToWorld(sx,sy){return{x:sx+camera.x-W/2,y:sy+camera.y-H/2}}
function tryInteract(){if(Math.hypot(player.x-mill.x,player.y-mill.y)<150)toggleShop()}
let chopCooldown=0;
function aimChop(wx,wy){let nearest=null,dist=90;for(const t of trees){if(t.fallen)continue;const d=Math.hypot(t.x-wx,t.y-wy);if(d<dist){dist=d;nearest=t}}if(nearest)chop(nearest)}
function chop(target){if(chopCooldown>0||shopOpen)return;if(!target){let nearest=null,dist=78;for(const t of trees){if(t.fallen)continue;const d=Math.hypot(t.x-player.x,t.y-player.y);if(d<dist){dist=d;nearest=t}}target=nearest}if(!target)return;const dmg=player.axe;target.health-=dmg;target.hit=.18;target.shake=7;player.angle=Math.atan2(target.y-player.y,target.x-player.x);chopCooldown=.28;puffs.push({x:target.x,y:target.y,r:4,a:1});if(target.health<=0){target.fallen=1;for(let i=0;i<3;i++){if(player.logs<player.bag){logs.push({x:target.x+rand(-18,18),y:target.y+rand(-18,18),r:8,a:0})}}gainXp(18);setTimeout(()=>{target.fallen=0;target.health=target.max=rand(3,6)},35000)}}

function gainXp(n){player.xp+=n;if(player.xp>=100){player.xp-=100;player.level++;player.coins+=40;toast('Level up! +40 coins')}}
function toggleShop(force){if(force!==undefined){shopOpen=force}else shopOpen=!shopOpen;document.getElementById('shop').classList.toggle('hidden',!shopOpen)}
document.getElementById('closeShop').onclick=()=>toggleShop(false);
for(const b of document.querySelectorAll('.upgrade'))b.onclick=()=>buy(b.dataset.upgrade,b);
const prices={axe:180,speed:150,bag:220};
function buy(type,b){const p=prices[type];if(player.coins<p){toast('Not enough coins');return}player.coins-=p;prices[type]=Math.round(p*1.65);if(type==='axe')player.axe++;if(type==='speed')player.speed+=35;if(type==='bag')player.bag+=5;toast(type==='bag'?'Log cart expanded':'Upgrade installed');updateHUD();document.getElementById(type+'Price').textContent=prices[type]+' $'}

function toast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1800)}let toastTimer;

let last=performance.now();
function loop(now){const dt=Math.min((now-last)/1000,.033);last=now;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
function update(dt){if(!shopOpen){let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyVec.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joyVec.y,l=Math.hypot(dx,dy);if(l){dx/=l;dy/=l;player.x+=dx*player.speed*dt;player.y+=dy*player.speed*dt;player.angle=Math.atan2(dy,dx)}}player.x=Math.max(30,Math.min(WORLD-30,player.x));player.y=Math.max(30,Math.min(WORLD-30,player.y));chopCooldown-=dt;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*5);camera.y+=(player.y-camera.y)*Math.min(1,dt*5);camera.x=Math.max(W/2,Math.min(WORLD-W/2,camera.x));camera.y=Math.max(H/2,Math.min(WORLD-H/2,camera.y));
  for(let i=logs.length-1;i>=0;i--){const l=logs[i];l.a+=dt*.8;if(Math.hypot(l.x-player.x,l.y-player.y)<32){if(player.logs<player.bag){logs.splice(i,1);player.logs++;gainXp(5);floating.push({x:l.x,y:l.y,text:'+1 log',a:1})}}}
  if(Math.hypot(player.x-mill.x,player.y-mill.y)<150){document.getElementById('interact').classList.remove('hidden');document.getElementById('interactText').textContent=player.logs?'SELL '+player.logs+' LOGS':'SAWMILL';if(keys.e){} }else document.getElementById('interact').classList.add('hidden');
  for(const t of trees){t.hit=Math.max(0,t.hit-dt);t.shake=Math.max(0,t.shake-dt*20)}for(const p of puffs)p.a-=dt*1.8;for(let i=puffs.length-1;i>=0;i--)if(puffs[i].a<=0)puffs.splice(i,1);for(const f of floating){f.y-=dt*25;f.a-=dt}updateHUD()
}

let nearMillLast=false;
canvas.addEventListener('contextmenu',e=>e.preventKey);canvas.addEventListener('dblclick',e=>{const p=screenToWorld(e.clientX,e.clientY);aimChop(p.x,p.y)});
function updateHUD(){document.getElementById('logs').textContent=player.logs+'/'+player.bag;document.getElementById('coins').textContent=player.coins;document.getElementById('level').textContent=player.level;document.getElementById('xpBar').style.width=player.xp+'%';document.getElementById('missionText').textContent='Deliver '+Math.max(8,player.level*8)+' logs';const missionTarget=Math.max(8,player.level*8);document.getElementById('missionBar').style.width=Math.min(100,player.logs/missionTarget*100)+'%'}

function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function line(x1,y1,x2,y2,c,w){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()}
function render(){ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2-camera.x,H/2-camera.y);
  // world ground
  ctx.fillStyle='#78ad50';ctx.fillRect(0,0,WORLD,WORLD);for(let y=0;y<WORLD;y+=64){for(let x=(y/64%2)*32;x<WORLD;x+=64){ctx.fillStyle=(x+y)%128?'rgba(100,154,72,.20)':'rgba(143,181,91,.18)';ctx.fillRect(x,y,64,64)}}
  // road and sawmill clearing
  ctx.fillStyle='#759b52';ctx.beginPath();ctx.ellipse(mill.x,mill.y+40,260,150,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d5c17a';ctx.beginPath();ctx.moveTo(900,350);ctx.lineTo(900,650);ctx.lineTo(790,650);ctx.lineTo(790,350);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(117,95,51,.18)';ctx.lineWidth=3;for(let y=380;y<650;y+=40)line(790,y,900,y,'rgba(117,95,51,.12)',2);
  drawMill();
  const entities=[...trees.map(t=>({type:'tree',y:t.y,v:t})),{type:'player',y:player.y,v:player},...logs.map(l=>({type:'log',y:l.y,v:l}))].sort((a,b)=>a.y-b.y);
  for(const e of entities){if(e.type==='tree')drawTree(e.v);if(e.type==='log')drawLog(e.v);if(e.type==='player')drawPlayer()}
  for(const f of floating){ctx.globalAlpha=Math.max(0,f.a);ctx.fillStyle='#fff';ctx.font='900 13px Trebuchet MS';ctx.textAlign='center';ctx.fillText(f.text,f.x,f.y);ctx.globalAlpha=1}
  ctx.restore();drawMinimap();
}
function drawTree(t){if(t.fallen)return;ctx.save();ctx.translate(t.x,t.y);const s=t.shake?Math.sin(performance.now()/18)*t.shake*.35:0;ctx.translate(s,0);
ellipse(0,18,t.r*.85,12,'rgba(42,74,35,.28)');ctx.fillStyle=['#76583d','#80543a','#694936'][t.kind];ctx.fillRect(-t.r*.23,-t.r*.2,t.r*.46,t.r*1.05);ctx.fillStyle='#94704c';ctx.fillRect(-t.r*.23,-t.r*.15,t.r*.12,t.r*.8);ctx.fillStyle=t.hit?'#d6cf8a':'#2f8748';ctx.beginPath();ctx.moveTo(0,-t.r*2.1);ctx.lineTo(-t.r*1.15,-t.r*.35);ctx.lineTo(-t.r*.75,-t.r*.1);ctx.lineTo(-t.r*1.25,t.r*.25);ctx.lineTo(0,t.r*.6);ctx.lineTo(t.r*1.25,t.r*.25);ctx.lineTo(t.r*.75,-t.r*.1);ctx.lineTo(t.r*1.15,-t.r*.35);ctx.closePath();ctx.fill();ctx.fillStyle=t.hit?'#e3df9f':'#46a85b';ctx.beginPath();ctx.moveTo(0,-t.r*2.1);ctx.lineTo(-t.r*.75,-t.r*.55);ctx.lineTo(0,-t.r*.75);ctx.lineTo(t.r*.75,-t.r*.55);ctx.closePath();ctx.fill();ctx.restore();}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ellipse(0,14,20,8,'rgba(38,70,35,.32)');ctx.rotate(player.angle);ctx.fillStyle='#253d55';ctx.beginPath();ctx.roundRect(-10,-14,20,28,7);ctx.fill();ctx.fillStyle='#d6a164';ctx.beginPath();ctx.arc(0,-16,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#bc5238';ctx.fillRect(-10,-10,20,10);ctx.fillStyle='#e8d4a4';ctx.beginPath();ctx.arc(8,-8,4,0,Math.PI*2);ctx.fill();const swinging=chopCooldown>.12;ctx.save();ctx.translate(10,0);ctx.rotate(swinging?-.9:.1);ctx.fillStyle='#86542f';ctx.fillRect(0,-2,18,4);ctx.fillStyle='#bfcbd0';ctx.beginPath();ctx.moveTo(16,-8);ctx.lineTo(30,-5);ctx.lineTo(30,5);ctx.lineTo(16,8);ctx.closePath();ctx.fill();ctx.restore();ctx.restore()}
function drawLog(l){ctx.save();ctx.translate(l.x,l.y);ctx.rotate(.5);ellipse(0,5,12,5,'rgba(46,70,35,.25)');ctx.fillStyle='#965e35';ctx.fillRect(-10,-5,20,10);ctx.beginPath();ctx.arc(10,0,5,0,Math.PI*2);ctx.fillStyle='#bd8060';ctx.fill();ctx.restore()}
function drawMill(){ctx.save();ctx.translate(mill.x,mill.y);ellipse(0,76,108,28,'rgba(44,62,38,.28)');ctx.fillStyle='#65412a';ctx.fillRect(-90,-45,180,100);ctx.fillStyle='#8a5a38';ctx.fillRect(-82,-38,164,85);ctx.fillStyle='#b07a43';ctx.beginPath();ctx.moveTo(-105,-42);ctx.lineTo(0,-95);ctx.lineTo(105,-42);ctx.closePath();ctx.fill();ctx.fillStyle='#5a3928';ctx.fillRect(-58,-32,116,72);ctx.fillStyle='#d4af76';ctx.fillRect(-48,-23,96,58);ctx.strokeStyle='#9b774e';ctx.lineWidth=5;for(let x=-40;x<=40;x+=20)line(x,-23,x,35,'#9b774e',4);ctx.fillStyle='#d9c187';ctx.fillRect(-70,35,140,24);ctx.fillStyle='#7ac05b';ctx.beginPath();ctx.arc(-38,47,12,0,Math.PI*2);ctx.arc(38,47,12,0,Math.PI*2);ctx.fill();ctx.restore()}
function drawMinimap(){const mw=150,mh=150,x=W-mw-18,y=H-mh-18;if(W<700)return;ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(28,60,36,.78)';ctx.beginPath();ctx.roundRect(0,0,mw,mh,12);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.28)';ctx.strokeRect(0,0,mw,mh);ctx.fillStyle='#72a84b';ctx.fillRect(2,2,146,146);ctx.fillStyle='#d3c98b';ctx.beginPath();ctx.arc(mill.x/WORLD*146+2,mill.y/WORLD*146+2,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(player.x/WORLD*146+2,player.y/WORLD*146+2,4,0,Math.PI*2);ctx.fill();ctx.restore()}

canvas.addEventListener('pointerdown',e=>{const p=screenToWorld(e.clientX,e.clientY);if(Math.hypot(p.x-mill.x,p.y-mill.y)<150&&player.logs>0){const sold=player.logs;player.coins+=sold*12;player.logs=0;gainXp(sold*2);floating.push({x:mill.x,y:mill.y-70,text:'+'+sold*12+' coins',a:1});toast(sold+' logs sold');updateHUD()}else aimChop(p.x,p.y)});

setInterval(()=>{if(!shopOpen&&Math.hypot(player.x-mill.x,player.y-mill.y)<150&&player.logs>0){if(keys.e){const sold=player.logs;player.coins+=sold*12;player.logs=0;gainXp(sold*2);toast(sold+' logs sold');updateHUD()} }},100);
updateHUD();
