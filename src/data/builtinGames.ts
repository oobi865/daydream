import { MEDIA } from '../assets/media';
import type { GameItem } from '../types';

const CLOUD_DRIFT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cloud Drift</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#050b18;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}
  canvas{display:block;width:100%;height:100%}
  .hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.72);border:1px solid rgba(147,197,253,0.22);padding:6px 10px}
  .overlay{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(5,11,24,0.68);backdrop-filter:blur(4px);text-align:center;padding:24px}
  .overlay h1{font-size:32px;letter-spacing:-0.03em}
  .overlay p{font-size:14px;color:#bfdbfe;max-width:340px;line-height:1.5}
  .btn{pointer-events:auto;cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:11px 26px;font-size:14px;font-weight:600;transition:background .15s}
  .btn:hover{background:#3b82f6}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div class="hud"><span id="scoreEl">Score 0</span><span id="coinEl">Coins 0</span><span id="bestEl">Best 0</span></div>
<div class="overlay" id="ui">
  <h1>Cloud Drift</h1>
  <p>Glide through sapphire sky arches and collect Dreams Cash coins. Hold Space, Up, W, or click/touch to lift.</p>
  <button class="btn" id="startBtn">Play</button>
</div>
<script>
(() => {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  const ui = document.getElementById('ui');
  const scoreEl = document.getElementById('scoreEl');
  const coinEl = document.getElementById('coinEl');
  const bestEl = document.getElementById('bestEl');
  let w=0,h=0,dpr=1;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  resize(); addEventListener('resize',resize);

  let best=0; try{best=Number(localStorage.getItem('dd_cloud_best')||0)}catch{}
  bestEl.textContent='Best '+best;

  let state='menu', t=0, score=0, coins=0, speed=260, hold=false;
  const player={x:140,y:200,vy:0,r:14,tilt:0};
  let pillars=[], orbs=[], parts=[], clouds=[];
  for(let i=0;i<16;i++) clouds.push({x:Math.random()*1400,y:Math.random()*700,s:40+Math.random()*90,v:18+Math.random()*32,a:0.06+Math.random()*0.1});

  let audioCtx;
  function beep(f,d=0.09,type='sine',g=0.06){
    try{
      if(!audioCtx) audioCtx=new (AudioContext||webkitAudioContext)();
      const o=audioCtx.createOscillator(), gn=audioCtx.createGain();
      o.type=type; o.frequency.value=f; gn.gain.value=g;
      o.connect(gn); gn.connect(audioCtx.destination);
      o.start(); gn.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+d); o.stop(audioCtx.currentTime+d);
    }catch{}
  }

  function reset(){
    score=0; coins=0; speed=260; player.x=Math.min(w*0.24,190); player.y=h*0.48; player.vy=0;
    pillars=[]; orbs=[]; parts=[];
    let x=w+120;
    for(let i=0;i<4;i++){spawnGate(x); x+=320;}
    state='play'; ui.style.display='none'; updateHud();
  }
  function spawnGate(x){
    const gap=Math.max(155, Math.min(220, h*0.34));
    const mid=gap*0.65+Math.random()*(h-gap*1.3);
    pillars.push({x,mid,gap,w:54,passed:false});
    orbs.push({x:x+160,y:Math.max(60,Math.min(h-60,mid+(Math.random()-0.5)*150)),got:false,p:Math.random()*6});
  }
  function updateHud(){
    scoreEl.textContent='Score '+Math.floor(score);
    coinEl.textContent='Coins '+coins;
    bestEl.textContent='Best '+best;
  }
  function burst(x,y,col,n=10){
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2, sp=60+Math.random()*180;
      parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:0.35+Math.random()*0.25,m:0.6,col});
    }
  }
  function die(){
    state='over'; beep(150,0.28,'sawtooth',0.07); burst(player.x,player.y,'#60a5fa',24);
    const s=Math.floor(score);
    if(s>best){best=s; try{localStorage.setItem('dd_cloud_best',String(best))}catch{}}
    updateHud();
    ui.innerHTML='<h1>Run Ended</h1><p>Score '+s+' · '+coins+' Cash coins collected · Best '+best+'</p><button class="btn" id="startBtn">Play Again</button>';
    ui.style.display='flex';
    document.getElementById('startBtn').onclick=reset;
  }

  document.getElementById('startBtn').onclick=reset;
  const down=()=>{hold=true; if(state!=='play' && event && event.type==='keydown' && (event.code==='Space'||event.code==='Enter')) reset();};
  const up=()=>{hold=false;};
  addEventListener('keydown',e=>{
    if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault(); if(state==='play') hold=true; else reset();}
  });
  addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW') hold=false;});
  c.addEventListener('pointerdown',()=>{if(state==='play') hold=true;});
  addEventListener('pointerup',up);

  let last=performance.now();
  function loop(now){
    const dt=Math.min((now-last)/1000,0.05); last=now; t+=dt;
    // sky
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#040b1a'); g.addColorStop(0.55,'#0b214d'); g.addColorStop(1,'#1e40af');
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);

    // stars
    ctx.fillStyle='rgba(224,242,254,0.45)';
    for(let i=0;i<36;i++){
      const sx=((i*173-t*12)%w+w)%w, sy=(i*97)%(h*0.6);
      ctx.fillRect(sx,sy,1.5,1.5);
    }

    // clouds
    clouds.forEach(cl=>{
      cl.x-=cl.v*dt*(state==='play'?1.6:0.7);
      if(cl.x<-cl.s*2) cl.x=w+cl.s;
      ctx.fillStyle='rgba(147,197,253,'+cl.a+')';
      ctx.fillRect(cl.x,cl.y,cl.s*1.8,cl.s*0.32);
      ctx.fillRect(cl.x+cl.s*0.3,cl.y-cl.s*0.18,cl.s*1.1,cl.s*0.2);
    });

    if(state==='play'){
      speed=Math.min(460,260+score*1.6);
      player.vy+=(hold?-940:780)*dt;
      player.vy=Math.max(-380,Math.min(420,player.vy));
      player.y+=player.vy*dt;
      player.tilt=player.vy*0.0012;
      if(hold && Math.random()<0.6) parts.push({x:player.x-16,y:player.y+2,vx:-140,vy:(Math.random()-0.5)*30,l:0.25,m:0.25,col:'#93c5fd'});
      if(player.y<12||player.y>h-12) die();

      pillars.forEach(p=>{
        p.x-=speed*dt;
        if(!p.passed && p.x+p.w<player.x){p.passed=true; score+=10; beep(520,0.07,'triangle',0.04); updateHud();}
        const topH=p.mid-p.gap/2, botY=p.mid+p.gap/2;
        if(player.x+10>p.x && player.x-10<p.x+p.w && (player.y-9<topH || player.y+9>botY)) die();
      });
      if(pillars.length && pillars[0].x<-90){pillars.shift(); spawnGate(pillars[pillars.length-1].x+320);}

      orbs.forEach(o=>{
        o.x-=speed*dt; o.p+=dt*4;
        const oy=o.y+Math.sin(o.p)*8;
        if(!o.got && Math.hypot(player.x-o.x,player.y-oy)<26){
          o.got=true; coins++; score+=5; beep(860,0.11,'sine',0.06); burst(o.x,oy,'#e0f2fe',14); updateHud();
        }
      });
      orbs=orbs.filter(o=>o.x>-40 && !o.got);
      score+=dt*1.8;
      if(Math.floor(t*60)%6===0) updateHud();
    }

    // draw pillars (floating voxel sapphire spires)
    pillars.forEach(p=>{
      const topH=p.mid-p.gap/2, botY=p.mid+p.gap/2;
      const drawSpire=(y,height,flip)=>{
        const pg=ctx.createLinearGradient(p.x,y,p.x+p.w,y);
        pg.addColorStop(0,'#172554'); pg.addColorStop(0.55,'#1d4ed8'); pg.addColorStop(1,'#60a5fa');
        ctx.fillStyle=pg; ctx.fillRect(p.x,y,p.w,height);
        ctx.strokeStyle='rgba(224,242,254,0.4)'; ctx.lineWidth=1; ctx.strokeRect(p.x,y,p.w,height);
        // glowing arch cap
        const capY=flip?y:height-10;
        ctx.fillStyle='#bae6fd'; ctx.fillRect(p.x-4,capY,p.w+8,10);
      };
      drawSpire(0,topH,false);
      drawSpire(botY,h-botY,true);
    });

    // draw coins
    orbs.forEach(o=>{
      const oy=o.y+Math.sin(o.p)*8;
      ctx.save();
      ctx.translate(o.x,oy);
      ctx.shadowColor='#60a5fa'; ctx.shadowBlur=16;
      ctx.fillStyle='#1d4ed8'; ctx.strokeStyle='#e0f2fe'; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.arc(0,0,12,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur=0; ctx.fillStyle='#f8fafc';
      ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(5,0); ctx.lineTo(0,6); ctx.lineTo(-5,0); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // draw glider
    ctx.save();
    ctx.translate(player.x, state==='menu'?h*0.48+Math.sin(t*2.4)*18:player.y);
    ctx.rotate(state==='menu'?Math.sin(t*2.4)*0.08:player.tilt);
    ctx.shadowColor='#38bdf8'; ctx.shadowBlur=18;
    ctx.fillStyle='#f8fafc';
    ctx.beginPath(); ctx.moveTo(22,0); ctx.lineTo(-16,-11); ctx.lineTo(-9,0); ctx.lineTo(-16,11); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#2563eb';
    ctx.beginPath(); ctx.moveTo(8,0); ctx.lineTo(-14,-6); ctx.lineTo(-10,0); ctx.lineTo(-14,6); ctx.closePath(); ctx.fill();
    ctx.restore();

    // particles
    parts.forEach(pt=>{
      pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.l-=dt;
      ctx.globalAlpha=Math.max(0,pt.l/pt.m);
      ctx.fillStyle=pt.col; ctx.fillRect(pt.x-2,pt.y-2,4,4);
    });
    ctx.globalAlpha=1;
    parts=parts.filter(pt=>pt.l>0);

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const AETHER_BLADE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Aether Blade</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#040914;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}
  canvas{display:block;width:100%;height:100%;cursor:crosshair}
  .hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.75);border:1px solid rgba(147,197,253,0.22);padding:6px 10px}
  .overlay{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(4,9,20,0.72);backdrop-filter:blur(4px);text-align:center;padding:24px}
  .overlay h1{font-size:32px;letter-spacing:-0.03em}
  .overlay p{font-size:14px;color:#bfdbfe;max-width:360px;line-height:1.5}
  .btn{cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:11px 26px;font-size:14px;font-weight:600}
  .btn:hover{background:#3b82f6}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div class="hud"><span id="scoreEl">Score 0</span><span id="waveEl">Wave 1</span><span id="hpEl">Integrity 100</span></div>
<div class="overlay" id="ui">
  <h1>Aether Blade</h1>
  <p>Move with WASD or Arrow keys. Click or press Space to unleash an azure arc slash through incoming wraith shards.</p>
  <button class="btn" id="startBtn">Enter Arena</button>
</div>
<script>
(() => {
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  const ui=document.getElementById('ui');
  const scoreEl=document.getElementById('scoreEl'),waveEl=document.getElementById('waveEl'),hpEl=document.getElementById('hpEl');
  let w=0,h=0,dpr=1;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  resize(); addEventListener('resize',resize);

  const keys={};
  let mx=w/2,my=h/2,state='menu',score=0,wave=1,hp=100,spawnT=0,slashT=0,slashA=0,shake=0;
  const p={x:w/2,y:h/2,r:14};
  let enemies=[],parts=[],slashes=[];
  function hud(){scoreEl.textContent='Score '+score;waveEl.textContent='Wave '+wave;hpEl.textContent='Integrity '+Math.max(0,hp);}

  function reset(){
    p.x=w/2;p.y=h/2;score=0;wave=1;hp=100;enemies=[];parts=[];slashes=[];spawnT=0;shake=0;
    state='play';ui.style.display='none';hud();
  }
  function burst(x,y,col,n=12){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=70+Math.random()*210;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:0.35,m:0.35,col})}}
  function slash(){
    if(state!=='play'||slashT>0) return;
    slashT=0.22; slashA=Math.atan2(my-p.y,mx-p.x);
    slashes.push({x:p.x,y:p.y,a:slashA,l:0.22,m:0.22,r:96});
    enemies.forEach(e=>{
      const d=Math.hypot(e.x-p.x,e.y-p.y);
      if(d<102){
        let diff=Math.atan2(e.y-p.y,e.x-p.x)-slashA;
        while(diff>Math.PI)diff-=Math.PI*2; while(diff<-Math.PI)diff+=Math.PI*2;
        if(Math.abs(diff)<1.05){e.dead=true;score+=15;shake=4;burst(e.x,e.y,'#60a5fa',14);}
      }
    });
    enemies=enemies.filter(e=>!e.dead);
    wave=1+Math.floor(score/150);
    hud();
  }

  document.getElementById('startBtn').onclick=reset;
  addEventListener('keydown',e=>{keys[e.code]=true; if(e.code==='Space'){e.preventDefault(); if(state==='play') slash(); else reset();}});
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
  c.addEventListener('pointerdown',e=>{mx=e.clientX;my=e.clientY;if(state==='play')slash();});

  let last=performance.now();
  function loop(now){
    const dt=Math.min((now-last)/1000,0.05); last=now;
    ctx.save();
    if(shake>0){ctx.translate((Math.random()-0.5)*shake*2,(Math.random()-0.5)*shake*2);shake=Math.max(0,shake-dt*24);}
    ctx.fillStyle='#050b18'; ctx.fillRect(0,0,w,h);
    // sanctum grid
    ctx.strokeStyle='rgba(59,130,246,0.09)'; ctx.lineWidth=1;
    for(let x=0;x<w;x+=56){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<h;y+=56){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    // radial floor light
    const rg=ctx.createRadialGradient(p.x,p.y,10,p.x,p.y,260);
    rg.addColorStop(0,'rgba(37,99,235,0.22)'); rg.addColorStop(1,'transparent');
    ctx.fillStyle=rg; ctx.fillRect(0,0,w,h);

    if(state==='play'){
      let dx=0,dy=0;
      if(keys.KeyW||keys.ArrowUp)dy--; if(keys.KeyS||keys.ArrowDown)dy++;
      if(keys.KeyA||keys.ArrowLeft)dx--; if(keys.KeyD||keys.ArrowRight)dx++;
      const l=Math.hypot(dx,dy)||1;
      p.x=Math.max(20,Math.min(w-20,p.x+(dx/l)*260*dt));
      p.y=Math.max(20,Math.min(h-20,p.y+(dy/l)*260*dt));
      slashT=Math.max(0,slashT-dt);

      spawnT-=dt;
      if(spawnT<=0){
        spawnT=Math.max(0.32,1.05-wave*0.08);
        const side=Math.floor(Math.random()*4);
        const ex=side===0?-20:side===1?w+20:Math.random()*w;
        const ey=side===2?-20:side===3?h+20:Math.random()*h;
        enemies.push({x:ex,y:ey,r:13,sp:78+wave*14+Math.random()*28});
      }
      enemies.forEach(e=>{
        const a=Math.atan2(p.y-e.y,p.x-e.x);
        e.x+=Math.cos(a)*e.sp*dt; e.y+=Math.sin(a)*e.sp*dt;
        if(Math.hypot(e.x-p.x,e.y-p.y)<e.r+p.r){
          e.dead=true; hp-=18; shake=8; burst(p.x,p.y,'#93c5fd',18); hud();
          if(hp<=0){
            state='over';
            ui.innerHTML='<h1>Sanctum Fallen</h1><p>Final Score '+score+' · Reached Wave '+wave+'</p><button class="btn" id="startBtn">Play Again</button>';
            ui.style.display='flex'; document.getElementById('startBtn').onclick=reset;
          }
        }
      });
      enemies=enemies.filter(e=>!e.dead);
    }

    // slashes
    slashes.forEach(s=>{
      s.l-=dt;
      ctx.save(); ctx.globalAlpha=Math.max(0,s.l/s.m);
      ctx.strokeStyle='#bae6fd'; ctx.shadowColor='#3b82f6'; ctx.shadowBlur=22; ctx.lineWidth=14*(s.l/s.m);
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r,s.a-1.0,s.a+1.0); ctx.stroke();
      ctx.restore();
    });
    slashes=slashes.filter(s=>s.l>0);

    // enemies
    enemies.forEach(e=>{
      ctx.save(); ctx.translate(e.x,e.y);
      ctx.shadowColor='#1d4ed8'; ctx.shadowBlur=12;
      ctx.fillStyle='#1e3a8a'; ctx.strokeStyle='#93c5fd'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(0,-14); ctx.lineTo(12,0); ctx.lineTo(0,14); ctx.lineTo(-12,0); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    });

    // player
    ctx.save(); ctx.translate(p.x,p.y);
    ctx.shadowColor='#60a5fa'; ctx.shadowBlur=18;
    ctx.fillStyle='#f8fafc'; ctx.beginPath(); ctx.arc(0,0,p.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#2563eb'; ctx.lineWidth=3; ctx.stroke();
    ctx.restore();

    parts.forEach(pt=>{pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.l-=dt;ctx.globalAlpha=Math.max(0,pt.l/pt.m);ctx.fillStyle=pt.col;ctx.fillRect(pt.x-2,pt.y-2,4,4);});
    ctx.globalAlpha=1; parts=parts.filter(pt=>pt.l>0);
    ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const RIFT_RACER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Rift Racer</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#040914;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}
  canvas{display:block;width:100%;height:100%}
  .hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.75);border:1px solid rgba(147,197,253,0.22);padding:6px 10px}
  .overlay{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(4,9,20,0.72);backdrop-filter:blur(4px);text-align:center;padding:24px}
  .overlay h1{font-size:32px;letter-spacing:-0.03em}
  .overlay p{font-size:14px;color:#bfdbfe;max-width:360px;line-height:1.5}
  .btn{cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:11px 26px;font-size:14px;font-weight:600}
  .btn:hover{background:#3b82f6}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div class="hud"><span id="scoreEl">Distance 0m</span><span id="spdEl">180 km/h</span><span id="coinEl">Coins 0</span></div>
<div class="overlay" id="ui">
  <h1>Rift Racer</h1>
  <p>Steer with Left/Right, A/D, or drag/tap sides. Weave through traffic and grab glowing Cash coins across the twilight glass highway.</p>
  <button class="btn" id="startBtn">Launch Run</button>
</div>
<script>
(() => {
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  const ui=document.getElementById('ui');
  const scoreEl=document.getElementById('scoreEl'),spdEl=document.getElementById('spdEl'),coinEl=document.getElementById('coinEl');
  let w=0,h=0,dpr=1;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  resize(); addEventListener('resize',resize);

  const lanes=4;
  let state='menu',lane=1,carX=0,speed=340,dist=0,coins=0,roadOff=0,spawnT=0;
  let cars=[],pickups=[],keys={};
  function roadDims(){const rw=Math.min(w*0.78,420);return{rw,rx:(w-rw)/2,lw:rw/lanes};}
  function reset(){
    const {rx,lw}=roadDims(); lane=1; carX=rx+lw*1.5; speed=360; dist=0; coins=0; cars=[]; pickups=[]; spawnT=0;
    state='play'; ui.style.display='none';
  }
  document.getElementById('startBtn').onclick=reset;
  addEventListener('keydown',e=>{
    keys[e.code]=true;
    if(state==='play'){
      if(e.code==='ArrowLeft'||e.code==='KeyA') lane=Math.max(0,lane-1);
      if(e.code==='ArrowRight'||e.code==='KeyD') lane=Math.min(lanes-1,lane+1);
    } else if(e.code==='Space'||e.code==='Enter') reset();
  });
  addEventListener('keyup',e=>keys[e.code]=false);
  c.addEventListener('pointerdown',e=>{
    if(state!=='play') return;
    if(e.clientX<w/2) lane=Math.max(0,lane-1); else lane=Math.min(lanes-1,lane+1);
  });

  let last=performance.now();
  function loop(now){
    const dt=Math.min((now-last)/1000,0.05); last=now;
    const {rw,rx,lw}=roadDims();
    ctx.fillStyle='#040914'; ctx.fillRect(0,0,w,h);
    // ocean horizon tint
    const bg=ctx.createLinearGradient(0,0,w,0);
    bg.addColorStop(0,'#06132d'); bg.addColorStop(0.5,'#0b1b3a'); bg.addColorStop(1,'#06132d');
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
    // highway deck
    ctx.fillStyle='#0b172e'; ctx.fillRect(rx,0,rw,h);
    ctx.strokeStyle='#38bdf8'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(rx,0); ctx.lineTo(rx,h); ctx.moveTo(rx+rw,0); ctx.lineTo(rx+rw,h); ctx.stroke();

    roadOff=(roadOff+speed*dt)%64;
    ctx.strokeStyle='rgba(147,197,253,0.28)'; ctx.lineWidth=2;
    for(let i=1;i<lanes;i++){
      const lx=rx+lw*i;
      for(let y=roadOff-64;y<h;y+=64){ctx.beginPath();ctx.moveTo(lx,y);ctx.lineTo(lx,y+30);ctx.stroke();}
    }

    const tx=rx+lw*(lane+0.5);
    carX+=(tx-carX)*Math.min(1,dt*14);
    const carY=h-110;

    if(state==='play'){
      dist+=speed*dt*0.08;
      speed=Math.min(720,360+dist*0.42);
      spawnT-=dt;
      if(spawnT<=0){
        spawnT=Math.max(0.42,0.92-dist*0.0005);
        const l=Math.floor(Math.random()*lanes);
        if(Math.random()<0.36) pickups.push({l,y:-40});
        else cars.push({l,y:-90,sp:speed*0.45+Math.random()*80});
      }
      cars.forEach(o=>{
        o.y+=(speed-o.sp*0.35)*dt;
        const ox=rx+lw*(o.l+0.5);
        if(Math.abs(ox-carX)<lw*0.42 && Math.abs(o.y-carY)<60){
          state='over';
          ui.innerHTML='<h1>Impact</h1><p>Distance '+Math.floor(dist)+'m · '+coins+' Cash coins</p><button class="btn" id="startBtn">Race Again</button>';
          ui.style.display='flex'; document.getElementById('startBtn').onclick=reset;
        }
      });
      pickups.forEach(pk=>{
        pk.y+=speed*0.85*dt;
        const px=rx+lw*(pk.l+0.5);
        if(!pk.got && Math.abs(px-carX)<lw*0.48 && Math.abs(pk.y-carY)<44){pk.got=true;coins++;}
      });
      cars=cars.filter(o=>o.y<h+120);
      pickups=pickups.filter(pk=>pk.y<h+60 && !pk.got);
      scoreEl.textContent='Distance '+Math.floor(dist)+'m';
      spdEl.textContent=Math.floor(speed*0.5)+' km/h';
      coinEl.textContent='Coins '+coins;
    }

    // draw pickups
    pickups.forEach(pk=>{
      const px=rx+lw*(pk.l+0.5);
      ctx.save(); ctx.shadowColor='#60a5fa'; ctx.shadowBlur=14;
      ctx.fillStyle='#1d4ed8'; ctx.strokeStyle='#e0f2fe'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(px,pk.y,11,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.restore();
    });

    // draw traffic cars
    cars.forEach(o=>{
      const ox=rx+lw*(o.l+0.5);
      ctx.fillStyle='#1e293b'; ctx.strokeStyle='#60a5fa'; ctx.lineWidth=1.5;
      ctx.fillRect(ox-18,o.y-32,36,64); ctx.strokeRect(ox-18,o.y-32,36,64);
      ctx.fillStyle='#38bdf8'; ctx.fillRect(ox-13,o.y+22,8,4); ctx.fillRect(ox+5,o.y+22,8,4);
    });

    // player coupe
    ctx.save(); ctx.translate(carX,carY);
    ctx.shadowColor='#3b82f6'; ctx.shadowBlur=20;
    ctx.fillStyle='#f8fafc'; ctx.fillRect(-19,-34,38,68);
    ctx.fillStyle='#2563eb'; ctx.fillRect(-13,-18,26,30);
    ctx.fillStyle='#93c5fd'; ctx.fillRect(-14,-32,8,4); ctx.fillRect(6,-32,8,4);
    ctx.restore();

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const ORBIT_VAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Orbit Vault</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#040914;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}
  canvas{display:block;width:100%;height:100%;cursor:pointer}
  .hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.75);border:1px solid rgba(147,197,253,0.22);padding:6px 10px}
  .overlay{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(4,9,20,0.72);backdrop-filter:blur(4px);text-align:center;padding:24px}
  .overlay h1{font-size:32px;letter-spacing:-0.03em}
  .overlay p{font-size:14px;color:#bfdbfe;max-width:340px;line-height:1.5}
  .btn{cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:11px 26px;font-size:14px;font-weight:600}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div class="hud"><span id="scoreEl">Vault 0</span><span id="bestEl">Best 0</span></div>
<div class="overlay" id="ui">
  <h1>Orbit Vault</h1>
  <p>Tap or press Space to snap between inner and outer sapphire orbits. Collect glowing Cash nodes while dodging pulse barriers.</p>
  <button class="btn" id="startBtn">Play</button>
</div>
<script>
(() => {
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  const ui=document.getElementById('ui'),scoreEl=document.getElementById('scoreEl'),bestEl=document.getElementById('bestEl');
  let w=0,h=0,dpr=1;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  resize(); addEventListener('resize',resize);

  let best=0; try{best=Number(localStorage.getItem('dd_orbit_best')||0)}catch{}
  bestEl.textContent='Best '+best;
  let state='menu',ang=0,ring=1,score=0,items=[];
  function spawn(){items=[{a:ang+1.9,r:0,type:'coin'},{a:ang+3.1,r:1,type:'haz'},{a:ang+4.4,r:1,type:'coin'}];}
  function reset(){score=0;ang=0;ring=1;spawn();state='play';ui.style.display='none';scoreEl.textContent='Vault 0';}
  function flip(){if(state==='play') ring=ring===0?1:0; else reset();}
  document.getElementById('startBtn').onclick=reset;
  c.addEventListener('pointerdown',()=>{if(state==='play')flip();});
  addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();flip();}});

  let last=performance.now();
  function loop(now){
    const dt=Math.min((now-last)/1000,0.05); last=now;
    ctx.fillStyle='#050b18'; ctx.fillRect(0,0,w,h);
    const cx=w/2,cy=h/2,r0=Math.min(w,h)*0.19,r1=Math.min(w,h)*0.31;
    // rings
    [r0,r1].forEach(r=>{ctx.strokeStyle='rgba(96,165,250,0.28)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();});
    // core planet
    const cg=ctx.createRadialGradient(cx-10,cy-10,6,cx,cy,44);
    cg.addColorStop(0,'#93c5fd');cg.addColorStop(0.55,'#2563eb');cg.addColorStop(1,'#0f172a');
    ctx.fillStyle=cg;ctx.beginPath();ctx.arc(cx,cy,42,0,Math.PI*2);ctx.fill();

    if(state==='play'){
      ang+=(1.85+Math.min(1.8,score*0.04))*dt;
      items.forEach(it=>{
        const diff=Math.abs(Math.atan2(Math.sin(ang-it.a),Math.cos(ang-it.a)));
        if(it.r===ring && diff<0.16){
          if(it.type==='coin'){
            score+=5; scoreEl.textContent='Vault '+score;
            if(score>best){best=score;bestEl.textContent='Best '+best;try{localStorage.setItem('dd_orbit_best',String(best))}catch{}}
            it.a=ang+2.2+Math.random()*2.6; it.r=Math.random()<0.5?0:1;
          } else {
            state='over';
            ui.innerHTML='<h1>Orbit Broken</h1><p>Score '+score+' · Best '+best+'</p><button class="btn" id="startBtn">Play Again</button>';
            ui.style.display='flex'; document.getElementById('startBtn').onclick=reset;
          }
        }
      });
    } else ang+=dt*0.7;

    items.forEach(it=>{
      const r=it.r===0?r0:r1, x=cx+Math.cos(it.a)*r, y=cy+Math.sin(it.a)*r;
      if(it.type==='coin'){
        ctx.save(); ctx.shadowColor='#60a5fa'; ctx.shadowBlur=14;
        ctx.fillStyle='#e0f2fe'; ctx.beginPath(); ctx.arc(x,y,8,0,Math.PI*2); ctx.fill(); ctx.restore();
      } else {
        ctx.fillStyle='#1e3a8a'; ctx.strokeStyle='#93c5fd'; ctx.lineWidth=2;
        ctx.fillRect(x-9,y-9,18,18); ctx.strokeRect(x-9,y-9,18,18);
      }
    });

    const pr=ring===0?r0:r1, px=cx+Math.cos(ang)*pr, py=cy+Math.sin(ang)*pr;
    ctx.save(); ctx.shadowColor='#38bdf8'; ctx.shadowBlur=18;
    ctx.fillStyle='#f8fafc'; ctx.beginPath(); ctx.arc(px,py,11,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#2563eb'; ctx.lineWidth=3; ctx.stroke(); ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const GLASS_TETRIS_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Glass Tetris</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#040914;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc;display:flex;align-items:center;justify-content:center}
  canvas{border:1px solid rgba(147,197,253,0.28);background:#071126;box-shadow:0 20px 50px rgba(0,0,0,0.55)}
  .hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.75);border:1px solid rgba(147,197,253,0.22);padding:6px 10px}
  .overlay{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(4,9,20,0.72);backdrop-filter:blur(4px);text-align:center;padding:24px}
  .overlay h1{font-size:32px;letter-spacing:-0.03em}
  .overlay p{font-size:14px;color:#bfdbfe;max-width:340px;line-height:1.5}
  .btn{cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:11px 26px;font-size:14px;font-weight:600}
</style>
</head>
<body>
<div class="hud"><span id="scoreEl">Score 0</span><span id="linesEl">Lines 0</span></div>
<canvas id="c" width="300" height="540"></canvas>
<div class="overlay" id="ui">
  <h1>Glass Tetris</h1>
  <p>Arrow keys to move &amp; drop frosted sapphire blocks. Up or W rotates. Space performs a crisp hard drop.</p>
  <button class="btn" id="startBtn">Play</button>
</div>
<script>
(() => {
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  const ui=document.getElementById('ui'),scoreEl=document.getElementById('scoreEl'),linesEl=document.getElementById('linesEl');
  const cols=10,rows=18,s=30;
  const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
  const palette=['#38bdf8','#60a5fa','#2563eb','#1d4ed8','#818cf8','#7dd3fc','#93c5fd'];
  let grid,piece,px,py,col,state='menu',score=0,lines=0,dropT=0;

  function fit(){const sc=Math.min((innerWidth-40)/300,(innerHeight-80)/540,1);c.style.width=(300*sc)+'px';c.style.height=(540*sc)+'px';}
  fit(); addEventListener('resize',fit);

  function spawn(){
    const idx=Math.floor(Math.random()*shapes.length);
    piece=shapes[idx].map(r=>[...r]); col=palette[idx]; px=Math.floor((cols-piece[0].length)/2); py=0;
    if(hit(px,py,piece)){
      state='over';
      ui.innerHTML='<h1>Stack Complete</h1><p>Score '+score+' · '+lines+' lines cleared</p><button class="btn" id="startBtn">Play Again</button>';
      ui.style.display='flex'; document.getElementById('startBtn').onclick=reset;
    }
  }
  function hit(nx,ny,sh){
    for(let y=0;y<sh.length;y++) for(let x=0;x<sh[y].length;x++){
      if(!sh[y][x]) continue;
      const gx=nx+x,gy=ny+y;
      if(gx<0||gx>=cols||gy>=rows||(gy>=0 && grid[gy][gx])) return true;
    }
    return false;
  }
  function merge(){
    piece.forEach((r,y)=>r.forEach((v,x)=>{if(v && py+y>=0) grid[py+y][px+x]=col;}));
    let cl=0;
    for(let y=rows-1;y>=0;y--){
      if(grid[y].every(Boolean)){grid.splice(y,1);grid.unshift(Array(cols).fill(null));cl++;y++;}
    }
    if(cl){lines+=cl;score+=cl*100*cl;scoreEl.textContent='Score '+score;linesEl.textContent='Lines '+lines;}
    spawn();
  }
  function rot(){
    const r=piece[0].map((_,i)=>piece.map(row=>row[i]).reverse());
    if(!hit(px,py,r)) piece=r;
  }
  function reset(){
    grid=Array.from({length:rows},()=>Array(cols).fill(null));
    score=0;lines=0;dropT=0;scoreEl.textContent='Score 0';linesEl.textContent='Lines 0';
    state='play';ui.style.display='none';spawn();
  }
  document.getElementById('startBtn').onclick=reset;
  addEventListener('keydown',e=>{
    if(state!=='play'){if(e.code==='Space'||e.code==='Enter')reset();return;}
    if(e.code==='ArrowLeft'||e.code==='KeyA'){if(!hit(px-1,py,piece))px--;}
    if(e.code==='ArrowRight'||e.code==='KeyD'){if(!hit(px+1,py,piece))px++;}
    if(e.code==='ArrowDown'||e.code==='KeyS'){if(!hit(px,py+1,piece))py++;else merge();}
    if(e.code==='ArrowUp'||e.code==='KeyW')rot();
    if(e.code==='Space'){e.preventDefault();while(!hit(px,py+1,piece))py++;merge();}
  });
  let last=performance.now();
  function drawBlock(x,y,c1){
    ctx.fillStyle=c1; ctx.fillRect(x*s+1,y*s+1,s-2,s-2);
    ctx.fillStyle='rgba(255,255,255,0.22)'; ctx.fillRect(x*s+3,y*s+3,s-6,5);
    ctx.strokeStyle='rgba(224,242,254,0.45)'; ctx.strokeRect(x*s+1.5,y*s+1.5,s-3,s-3);
  }
  function loop(now){
    const dt=Math.min((now-last)/1000,0.05); last=now;
    ctx.fillStyle='#061024'; ctx.fillRect(0,0,300,540);
    ctx.strokeStyle='rgba(96,165,250,0.08)';
    for(let x=0;x<cols;x++) for(let y=0;y<rows;y++) ctx.strokeRect(x*s,y*s,s,s);
    if(state==='play'){
      dropT+=dt;
      if(dropT>Math.max(0.18,0.68-lines*0.025)){dropT=0;if(!hit(px,py+1,piece))py++;else merge();}
      grid.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawBlock(x,y,v);}));
      piece.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawBlock(px+x,py+y,col);}));
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const PRISM_TACTICS_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Prism Tactics</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;overflow:hidden;background:#040914;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}
  canvas{cursor:pointer}
  .hud{display:flex;gap:16px;font-variant-numeric:tabular-nums;font-size:13px;font-weight:600}
  .hud span{background:rgba(7,16,34,0.85);border:1px solid rgba(147,197,253,0.28);padding:6px 12px}
  .btn{cursor:pointer;background:#2563eb;color:#fff;border:1px solid rgba(191,219,254,0.45);padding:8px 18px;font-size:13px;font-weight:600}
</style>
</head>
<body>
<div class="hud"><span id="pScore">You 0</span><span id="aiScore">Dreams AI 0</span><span id="turn">Your Turn</span></div>
<canvas id="c" width="420" height="420"></canvas>
<button class="btn" id="resetBtn">New Match</button>
<script>
(() => {
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  const pScore=document.getElementById('pScore'),aiScore=document.getElementById('aiScore'),turnEl=document.getElementById('turn');
  const N=6, sz=70;
  let board,busy=false;
  function init(){
    board=Array.from({length:N},()=>Array(N).fill(0));
    board[0][0]=1; board[N-1][N-1]=2; busy=false; draw(); stats();
  }
  function stats(){
    let a=0,b=0; board.forEach(r=>r.forEach(v=>{if(v===1)a++;if(v===2)b++;}));
    pScore.textContent='You '+a; aiScore.textContent='AI '+b;
    if(a+b===N*N) turnEl.textContent=a>=b?'Victory':'AI Wins';
  }
  function claim(x,y,who){
    board[y][x]=who;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{
      const nx=x+dx,ny=y+dy;
      if(nx>=0&&nx<N&&ny>=0&&ny<N&&board[ny][nx]=== (who===1?2:1)) board[ny][nx]=who;
    });
  }
  function draw(){
    ctx.clearRect(0,0,420,420);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){
      const v=board[y][x];
      ctx.fillStyle=v===1?'#2563eb':v===2?'#1e293b':'#081329';
      ctx.fillRect(x*sz+4,y*sz+4,sz-8,sz-8);
      ctx.strokeStyle=v===1?'#93c5fd':v===2?'#64748b':'rgba(96,165,250,0.22)';
      ctx.lineWidth=v?2:1;
      ctx.strokeRect(x*sz+4,y*sz+4,sz-8,sz-8);
      if(v){
        ctx.fillStyle=v===1?'#e0f2fe':'#94a3b8';
        ctx.beginPath(); ctx.moveTo(x*sz+35,y*sz+20); ctx.lineTo(x*sz+50,y*sz+35); ctx.lineTo(x*sz+35,y*sz+50); ctx.lineTo(x*sz+20,y*sz+35); ctx.closePath(); ctx.fill();
      }
    }
  }
  c.addEventListener('pointerdown',e=>{
    if(busy) return;
    const r=c.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*(420/r.width)/sz);
    const y=Math.floor((e.clientY-r.top)*(420/r.height)/sz);
    if(x<0||x>=N||y<0||y>=N||board[y][x]!==0) return;
    claim(x,y,1); draw(); stats(); busy=true; turnEl.textContent='AI Thinking';
    setTimeout(()=>{
      let best=null,bestScore=-1;
      for(let yy=0;yy<N;yy++) for(let xx=0;xx<N;xx++){
        if(board[yy][xx]!==0) continue;
        let sc=0; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=xx+dx,ny=yy+dy;if(nx>=0&&nx<N&&ny>=0&&ny<N&&board[ny][nx]===1)sc+=3;});
        sc+=Math.random();
        if(sc>bestScore){bestScore=sc;best=[xx,yy];}
      }
      if(best) claim(best[0],best[1],2);
      busy=false; turnEl.textContent='Your Turn'; draw(); stats();
    },260);
  });
  document.getElementById('resetBtn').onclick=init;
  init();
})();
</script>
</body>
</html>`;

export const BUILTIN_GAMES: GameItem[] = [
  {
    id: 'cloud-drift',
    title: 'Cloud Drift',
    tagline: 'Pilot a cobalt glider between floating voxel spires and sweep up Cash coins.',
    genre: 'Mashups',
    author: 'Dreams Studio',
    plays: 14820,
    likes: 2340,
    controls: 'Space / Up / W / Click to lift',
    howToPlay: 'Thread between sapphire sky arches without clipping the pillars. Collect drifting coins to climb the high-score ladder.',
    paletteAccent: '#3B82F6',
    coverImage: MEDIA.gameCloudDrift,
    mashupSources: ['Sky Flight', 'Voxel Builder'],
    versionLabel: 'v2',
    createdAt: '2026-11-12',
    playReward: 10,
    html: CLOUD_DRIFT_HTML,
  },
  {
    id: 'aether-blade',
    title: 'Aether Blade',
    tagline: 'Flooded sapphire sanctum combat fused with crisp directional arc parries.',
    genre: 'Action',
    author: 'Dreams Studio',
    plays: 11240,
    likes: 1890,
    controls: 'WASD / Arrows to move · Click or Space to slash',
    howToPlay: 'Face your blade toward incoming wraith shards and unleash sweeping azure arcs to survive escalating sanctum waves.',
    paletteAccent: '#60A5FA',
    coverImage: MEDIA.gameAetherBlade,
    mashupSources: ['Dungeon Slash', 'Rhythm Parry'],
    versionLabel: 'v3',
    createdAt: '2026-11-28',
    playReward: 10,
    html: AETHER_BLADE_HTML,
  },
  {
    id: 'rift-racer',
    title: 'Rift Racer',
    tagline: 'Weave a cobalt drift coupe along an elevated glass ocean highway at blue hour.',
    genre: 'Arcade',
    author: 'Dreams Studio',
    plays: 9630,
    likes: 1510,
    controls: 'Left / Right · A / D · Tap sides',
    howToPlay: 'Switch lanes crisply to dodge twilight traffic and scoop glowing Cash coins as your highway velocity climbs.',
    paletteAccent: '#38BDF8',
    coverImage: MEDIA.gameRiftRacer,
    versionLabel: 'v1',
    createdAt: '2026-12-03',
    playReward: 8,
    html: RIFT_RACER_HTML,
  },
  {
    id: 'orbit-vault',
    title: 'Orbit Vault',
    tagline: 'One-button orbital runner across twin sapphire rings around a glowing core.',
    genre: 'Arcade',
    author: 'Dreams Studio',
    plays: 7420,
    likes: 1120,
    controls: 'Space / Tap to swap orbit ring',
    howToPlay: 'Jump instantly between the inner and outer rings to collect blue Cash nodes while avoiding rotating pulse barriers.',
    paletteAccent: '#2563EB',
    proceduralCover: 'orbit',
    versionLabel: 'v2',
    createdAt: '2026-12-08',
    playReward: 8,
    html: ORBIT_VAULT_HTML,
  },
  {
    id: 'glass-tetris',
    title: 'Glass Tetris',
    tagline: 'Stack translucent sapphire crystal tetrominoes in a crisp speed-scaling board.',
    genre: 'Puzzle',
    author: 'Dreams Studio',
    plays: 8890,
    likes: 1405,
    controls: 'Arrows / WASD · Up rotates · Space hard drops',
    howToPlay: 'Clear multi-line cascades with frosted cobalt blocks for exponential score multipliers as fall speed increases.',
    paletteAccent: '#7DD3FC',
    proceduralCover: 'glass',
    mashupSources: ['Block Stack', 'Crystal Lab'],
    versionLabel: 'v1',
    createdAt: '2026-12-11',
    playReward: 8,
    html: GLASS_TETRIS_HTML,
  },
  {
    id: 'prism-tactics',
    title: 'Prism Tactics',
    tagline: 'Capture adjacent tiles and outmaneuver the Dreams AI on a 6x6 sapphire grid.',
    genre: 'Strategy',
    author: 'Dreams Studio',
    plays: 5310,
    likes: 880,
    controls: 'Click any open tile to claim',
    howToPlay: 'Placing a tile flips neighboring rival prisms to your color. Hold the majority of the grid when all 36 squares fill.',
    paletteAccent: '#6366F1',
    proceduralCover: 'prism',
    versionLabel: 'v1',
    createdAt: '2026-12-15',
    playReward: 12,
    html: PRISM_TACTICS_HTML,
  },
];
