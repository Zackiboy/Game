const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const preview = document.getElementById('preview');
const pctx = preview.getContext('2d');

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const palettes = ['#f23d55', '#ffb703', '#58d68d', '#4facfe', '#9b6cff', '#f4f4f4'];
let selectedColor = localStorage.getItem('hh-color') || palettes[0];
let selectedModel = localStorage.getItem('hh-model') || 'sport';
let selectedHandling = Number(localStorage.getItem('hh-handling') || 260);

const colorsBox = document.getElementById('colors');
palettes.forEach(color => {
  const button = document.createElement('button');
  button.className = 'color' + (color === selectedColor ? ' active' : '');
  button.style.background = color;
  button.style.color = color;
  button.addEventListener('click', () => {
    selectedColor = color;
    document.querySelectorAll('.color').forEach(el => el.classList.remove('active'));
    button.classList.add('active');
    localStorage.setItem('hh-color', color);
    drawPreview();
  });
  colorsBox.appendChild(button);
});

document.getElementById('model').value = selectedModel;
document.getElementById('speed').value = String(selectedHandling);
document.getElementById('model').addEventListener('change', e => {
  selectedModel = e.target.value;
  localStorage.setItem('hh-model', selectedModel);
  drawPreview();
});
document.getElementById('speed').addEventListener('change', e => {
  selectedHandling = Number(e.target.value);
  localStorage.setItem('hh-handling', selectedHandling);
});

const keys = {};
window.addEventListener('keydown', e => {
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

const maps = ['SNOW', 'DESSERT', 'CITY', 'FOREST', 'BEACH'];
const mapColors = {
  SNOW: { ground:'#dcebf2', roadside:'#eef8fb', road:'#656d76', line:'#f7fbff', detail:'#aabec8' },
  DESSERT: { ground:'#d99b54', roadside:'#edbd75', road:'#69625b', line:'#ffe2a1', detail:'#b47a43' },
  CITY: { ground:'#242a31', roadside:'#343d48', road:'#555d66', line:'#f2c94c', detail:'#1b2026' },
  FOREST: { ground:'#1c5b35', roadside:'#2f743f', road:'#66645d', line:'#e5e4c8', detail:'#123f27' },
  BEACH: { ground:'#e9cd86', roadside:'#dce58a', road:'#62666a', line:'#fff0a6', detail:'#55baca' },
  SPACE: { ground:'#090b20', roadside:'#14162f', road:'#383c52', line:'#c7d0ff', detail:'#6e5ac7' }
};

let running = false;
let score = 0;
let roadScroll = 0;
let autoSpeed = 180;
let laneOffset = 0;
let enemies = [];
let particles = [];
let player;
let lastTime = 0;
let spawnTimer = 0;

function getWorld() {
  if (score >= 100000) return 'SPACE';
  const stage = Math.floor(score / 1000) % maps.length;
  return maps[stage];
}

function drawCar(context, x, y, width, height, color, model = 'sport', angle = 0) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.shadowColor = 'rgba(0,0,0,.45)';
  context.shadowBlur = 10;
  context.shadowOffsetY = 5;

  context.fillStyle = '#11131a';
  context.fillRect(-width * .62, -height * .28, width * .18, height * .38);
  context.fillRect(width * .44, -height * .28, width * .18, height * .38);
  context.fillRect(-width * .62, height * .20, width * .18, height * .38);
  context.fillRect(width * .44, height * .20, width * .18, height * .38);

  context.fillStyle = color;
  context.beginPath();
  if (model === 'classic') {
    context.roundRect(-width/2, -height/2, width, height, width*.16);
  } else if (model === 'muscle') {
    context.roundRect(-width/2, -height/2, width, height, width*.08);
  } else {
    context.moveTo(-width*.42,-height*.5); context.quadraticCurveTo(0,-height*.58,width*.42,-height*.5);
    context.lineTo(width*.5,-height*.28); context.lineTo(width*.48,height*.38);
    context.quadraticCurveTo(0,height*.52,-width*.48,height*.38); context.lineTo(-width*.5,-height*.28); context.closePath();
  }
  context.fill();

  context.fillStyle = '#1a2638';
  context.beginPath();
  context.roundRect(-width*.34, -height*.27, width*.68, height*.34, width*.12);
  context.fill();
  context.fillStyle = 'rgba(180,220,255,.22)';
  context.fillRect(-width*.28, -height*.24, width*.56, height*.08);

  context.fillStyle = '#fff5bd';
  context.fillRect(-width*.38, -height*.46, width*.19, height*.07);
  context.fillRect(width*.19, -height*.46, width*.19, height*.07);
  context.fillStyle = '#c52b3d';
  context.fillRect(-width*.38, height*.40, width*.19, height*.06);
  context.fillRect(width*.19, height*.40, width*.19, height*.06);
  context.restore();
}

function drawPreview() {
  pctx.clearRect(0, 0, preview.width, preview.height);
  pctx.fillStyle = '#11151f';
  pctx.fillRect(0, 0, preview.width, preview.height);
  pctx.strokeStyle = 'rgba(255,255,255,.035)';
  for (let i = 0; i < 12; i++) pctx.strokeRect(i*22, i*22, preview.width-i*44, preview.height-i*44);
  drawCar(pctx, 130, 170, 96, 170, selectedColor, selectedModel, -.08);
}
drawPreview();

function resetGame() {
  score = 0;
  roadScroll = 0;
  laneOffset = 0;
  enemies = [];
  particles = [];
  autoSpeed = 180;
  spawnTimer = 0;
  player = { x: W/2, y: H*.76, w: 48, h: 88, handling: selectedHandling };
  lastTime = performance.now();
}

function spawnEnemy() {
  const laneWidth = Math.min(W*.58, 640) / 4;
  const lane = Math.floor(Math.random()*4);
  const roadCenter = W/2 + laneOffset;
  const roadWidth = Math.min(W*.58, 640);
  const x = roadCenter - roadWidth/2 + laneWidth*(lane+.5);
  const colors = ['#ec5b53','#4bc0c8','#8a7cff','#d7dce8','#ff9f43'];
  enemies.push({
    x, y: -120,
    w: 44, h: 82,
    speed: 100 + Math.random()*130,
    color: colors[Math.floor(Math.random()*colors.length)],
    model: ['sport','classic','muscle'][Math.floor(Math.random()*3)]
  });
}

function startGame() {
  resetGame();
  running = true;
  document.getElementById('lobby').classList.add('hidden');
  document.getElementById('crash').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('controls').style.display = 'block';
  requestAnimationFrame(loop);
}

document.getElementById('play').addEventListener('click', startGame);
document.getElementById('retry').addEventListener('click', startGame);
document.getElementById('garage').addEventListener('click', () => {
  document.getElementById('crash').classList.add('hidden');
  document.getElementById('hud').classList.add('hidden');
  document.getElementByById('lobby').classList.remove('hidden');
  document.getElementById('controls').style.display = 'none';
  running = false;
});

function drawWorld(world) {
  const c = mapColors[world];
  ctx.fillStyle = c.ground;
  ctx.fillRect(0,0,W,H);

  if (world === 'SPACE') drawSpace(c);
  else if (world === 'SNOW') drawSnow(c);
  else if (world === 'DESSERT') drawDesert(c);
  else if (world === 'CITY') drawCity(c);
  else if (world === 'FOREST') drawForest(c);
  else drawBeach(c);

  const roadWidth = Math.min(W*.58, 640);
  const roadLeft = W/2 - roadWidth/2 + laneOffset;
  ctx.fillStyle = c.roadside;
  ctx.fillRect(roadLeft-18, 0, roadWidth+36, H);
  ctx.fillStyle = c.road;
  ctx.fillRect(roadLeft, 0, roadWidth, H);

  ctx.fillStyle = '#fff';
  ctx.fillRect(roadLeft-5, 0, 5, H);
  ctx.fillRect(roadLeft+roadWidth, 0, 5, H);

  ctx.fillStyle = c.line;
  for (let lane=1; lane<4; lane++) {
    const x = roadLeft + roadWidth*lane/4;
    for (let y = -(roadScroll%80); y < H+80; y += 80) ctx.fillRect(x-3, y, 6, 40);
  }
}

function drawSnow(c) {
  ctx.fillStyle = c.detail;
  for (let i=0;i<18;i++) {
    const x=(i*127+roadScroll*.12)% (W+120)-60;
    const y=(i*83+roadScroll*.4)%H;
    ctx.beginPath(); ctx.moveTo(x,y);ctx.lineTo(x-18,y+32);ctx.lineTo(x+18,y+32);ctx.fill();
  }
}
function drawDesert(c) {
  ctx.fillStyle=c.detail;
  for(let i=0;i<14;i++) { const x=(i*173)%W; const y=(i*97+roadScroll*.5)%H; ctx.fillRect(x,y,28,7); ctx.fillRect(x+8,y-16,5,16); }
}
function drawCity(c) {
  ctx.fillStyle=c.detail;
  for(let i=0;i<10;i++) { const side=i%2?W-86:20; const y=(i*160+roadScroll*.7)% (H+200)-100; ctx.fillRect(side,y,66,110); ctx.fillStyle='#7a8997'; for(let row=0;row<3;row++)for(let col=0;col<3;col++)ctx.fillRect(side+10+col*16,y+12+row*25,7,8);ctx.fillStyle=c.detail; }
}
function drawForest(c) {
  ctx.fillStyle=c.detail;
  for(let i=0;i<24;i++){const x=(i*89+(i%2)*35)%W;const y=(i*67+roadScroll*.55)%H;ctx.beginPath();ctx.moveTo(x,y-28);ctx.lineTo(x-20,y+18);ctx.lineTo(x+20,y+18);ctx.fill();}
}
function drawBeach(c) {
  ctx.fillStyle=c.detail;
  ctx.globalAlpha=.55;
  ctx.fillRect(0,H*.7,W,H*.3);
  ctx.globalAlpha=1;
  for(let i=0;i<10;i++){const x=(i*137+roadScroll*.2)%W;const y=(i*89+roadScroll*.35)%H;ctx.fillStyle='#4a9c49';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();}
}
function drawSpace(c) {
  ctx.fillStyle='#060819';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#fff';
  for(let i=0;i<100;i++){const x=(i*97)%W;const y=(i*i*13+roadScroll*(1+i%3)*.35)%H;ctx.globalAlpha=.3+(i%5)*.14;ctx.fillRect(x,y, i%7===0?3:1,i%7===0?3:1);}ctx.globalAlpha=1;
}

function loop(time) {
  if (!running) return;
  const dt = Math.min((time-lastTime)/1000, .033);
  lastTime = time;
  update(dt);
  render();
  if (running) requestAnimationFrame(loop);
}

function update(dt) {
  const left = keys['arrowleft'] || keys['a'];
  const right = keys['arrowright'] || keys['d'];
  if (left) laneOffset -= player.handling*dt;
  if (right) laneOffset += player.handling*dt;

  const roadWidth = Math.min(W*.58, 640);
  const maxOffset = Math.max(0, W/2-roadWidth/2-28);
  laneOffset = Math.max(-maxOffset, Math.min(maxOffset, laneOffset));
  player.x = W/2 + laneOffset;

  autoSpeed = 180 + Math.min(100, score/1800);
  roadScroll += autoSpeed*dt;
  score += autoSpeed*dt*.24;

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(.38, 1.15-score/180000);
  }

  for (let i=enemies.length-1;i>=0;i--) {
    const enemy=enemies[i];
    enemy.y += (autoSpeed-enemy.speed)*dt*1.9;
    enemy.x += laneOffset*.0001;
    if (enemy.y>H+130) enemies.splice(i,1);
    if (enemy.y<-140) continue;
    if (Math.abs(player.x-enemy.x)<(player.w+enemy.w)*.42 && Math.abs(player.y-enemy.y)<(player.h+enemy.h)*.38) {
      crash();
    }
  }

  document.getElementById('score').textContent = Math.floor(score).toLocaleString();
  document.getElementById('world').textContent = getWorld();
  document.getElementById('speedHud').textContent = Math.round(autoSpeed);
}

function crash() {
  running=false;
  document.getElementById('finalScore').textContent='Score: '+Math.floor(score).toLocaleString();
  document.getElementById('crash').classList.remove('hidden');
  document.getElementById('controls').style.display='none';
  for(let i=0;i<24;i++)particles.push({x:player.x+(Math.random()-0.5)*60,y:player.y+(Math.random()-0.5)*70,vx:(Math.random()-0.5)*260,vy:(Math.random()-0.5)*260,a:1});
}

function render() {
  drawWorld(getWorld());
  enemies.forEach(enemy => drawCar(ctx, enemy.x, enemy.y, enemy.w, enemy.h, enemy.color, enemy.model));
  drawCar(ctx, player.x, player.y, player.w, player.h, selectedColor, selectedModel);
}

// Lobby background
(function lobbyLoop(){
  if(running)return;
  roadScroll += .25;
  laneOffset += (Math.sin(performance.now()/1800)*.15);
  drawWorld(getWorld());
  drawCar(ctx,W/2,H*.72,48,88,selectedColor,selectedModel);
  requestAnimationFrame(lobbyLoop);
})();
