import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101d25);
scene.fog = new THREE.FogExp2(0x101d25, 0.00165);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 900);
camera.position.set(0, 7, 13);
const clock = new THREE.Clock();
const hemi = new THREE.HemisphereLight(0x9bbbe0, 0x18202a, 1.7); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xb9d4ff, 2.2); moon.position.set(-90, 150, 70); scene.add(moon);
const cityGlow = new THREE.PointLight(0x55a7ff, 55, 260); cityGlow.position.set(-16, 42, -18); scene.add(cityGlow);
const limeGlow = new THREE.PointLight(0xc9ff45, 28, 110); limeGlow.position.set(23, 16, -24); scene.add(limeGlow);

const mats = {};
const mat = (name, color, roughness=.8, metalness=0) => mats[name] ||= new THREE.MeshStandardMaterial({ color, roughness, metalness });
const boxGeo = new THREE.BoxGeometry(1,1,1);
function box(parent, name, x,y,z, sx,sy,sz, material, cast=false) {
  const mesh = new THREE.Mesh(boxGeo, material); mesh.name=name; mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function cylinder(parent, x,y,z, radius, height, material, segments=12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,segments),material); mesh.position.set(x,y,z); parent.add(mesh); return mesh;
}
function makeLabel(text, color='#d7ff45', bg='#101b1d', width=512, height=128) {
  const c=document.createElement('canvas'); c.width=width;c.height=height; const ctx=c.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);ctx.fillStyle=color;ctx.font='800 52px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.toUpperCase(),width/2,height/2);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map:tex, side:THREE.DoubleSide});
}
function plane(parent,x,y,z,sx,sz,material,rotation=-Math.PI/2){const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),material);m.rotation.x=rotation;m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}

// A compact but walkable-feeling downtown: wide avenues, lit shopfront blocks, a hotel and an open-air mall.
function buildCity(){
  const ground=mat('ground',0x27343a), asphalt=mat('asphalt',0x20282b), sidewalk=mat('sidewalk',0x727c79), curb=mat('curb',0xb3b4a5);
  const line=mat('roadline',0xe8e5d7), dark=mat('dark',0x12191b), trunk=mat('trunk',0x55463a), leaf=mat('leaf',0x294a3e);
  plane(scene,0,-.55,0,650,650,ground);
  for(let n=-3;n<=3;n++){
    const p=n*100; plane(scene,p,-.48,0,24,620,asphalt); plane(scene,0,-.48,p,620,24,asphalt);
    // dashed centre lines and edge reflectors
    for(let d=-290;d<=290;d+=17){
      box(scene,'lane dash',p,-.455,d,.16,.025,7,line);
      box(scene,'lane dash',d,-.455,p,7,.025,.16,line);
    }
    for(let side of [-1,1]){
      box(scene,'curb',p+side*12.7,-.31,0,.7,.32,620,curb);
      box(scene,'curb',0,-.31,p+side*12.7,620,.32,.7,curb);
      box(scene,'pavement',p+side*17,-.37,0,7,.15,620,sidewalk);
      box(scene,'pavement',0,-.37,p+side*17,620,.15,7,sidewalk);
    }
  }
  // Crosswalks at each junction, with tactile golden markers.
  const crossMat=mat('cross',0xd7d8ca,.92);
  for(let x=-300;x<=300;x+=100) for(let z=-300;z<=300;z+=100){
    for(let k=-2;k<=2;k++){
      box(scene,'crosswalk',x+k*3.2,-.443,z-15,1.65,.025,5.4,crossMat);
      box(scene,'crosswalk',x+k*3.2,-.443,z+15,1.65,.025,5.4,crossMat);
      box(scene,'crosswalk',x-15,-.443,z+k*3.2,5.4,.025,1.65,crossMat);
      box(scene,'crosswalk',x+15,-.443,z+k*3.2,5.4,.025,1.65,crossMat);
    }
  }
  const buildingColors=[0x39464c,0x465152,0x4d4b48,0x343e45,0x56514a,0x39484c];
  const windowMats=[mat('glassA',0x182b35,.27,.25),mat('glassB',0x31535a,.25,.3),mat('glassLit',0xffca74,.38),mat('glassBlue',0x376b83,.2,.4)];
  const shopSigns=['NIGHT MARKET','KART & CO.','LUNA HOTEL','NOODLE CLUB','ARCADE 88','CITRUS','CITY MALL','ROOFTOP INN','MOTEL NOVA','VINYL ROOM','SUGAR RUSH','EASTSIDE'];
  let signIndex=0;
  for(let bx=-250;bx<=250;bx+=100) for(let bz=-250;bz<=250;bz+=100){
    if((bx===-150&&bz===-50)||(bx===150&&bz===150)) continue;
    const width=72+Math.random()*7, depth=72+Math.random()*7;
    const h=21+Math.random()*55;
    const bmat=mat('building'+buildingColors[Math.floor(Math.random()*buildingColors.length)],buildingColors[Math.floor(Math.random()*buildingColors.length)],.83);
    const g=new THREE.Group();g.position.set(bx,0,bz);scene.add(g);
    box(g,'building',0,h/2,0,width,h,depth,bmat,true);
    box(g,'roof cap',0,h+.25,0,width+1,.5,depth+1,mat('roof',0x232e31),true);
    // regular windows on the two street-facing sides
    for(let floor=1;floor<h/4;floor+=2){
      for(let col=-3;col<=3;col+=2){
        const wm=windowMats[(Math.random()<.13)?2:(Math.random()<.24?3:Math.floor(Math.random()*2))];
        const y=2+floor*3.2;
        box(g,'window',col*9,y,depth/2+.03,5.7,1.7,.1,wm);
        box(g,'window',-width/2-.03,y,col*9,.1,1.7,5.7,wm);
      }
    }
    // ground floor storefronts, awning stripe and luminous hand-painted sign
    const shopName=shopSigns[signIndex++%shopSigns.length];
    box(g,'storefront',0,2.1,depth/2+.08,width*.88,4.2,.22,mat('shopglass',0x172b30,.3,.2));
    for(let col=-3;col<=3;col++) box(g,'shop mullion',col*9,2.05,depth/2+.22,.22,3.8,.18,mat('metal',0x9ba59a,.35,.55));
    box(g,'shop sign backing',0,5.1,depth/2+.45,width*.82,1.9,.45,mat('signback',0x17201f,.55));
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(width*.77,1.45),makeLabel(shopName,signIndex%3===0?'#ffbf6a':'#d7ff45'));sign.position.set(0,5.1,depth/2+.7);g.add(sign);
    // lamps along the facade
    for(let side of [-1,1]){
      const lampX=side*(width/2+1);
      cylinder(g,lampX,4,depth/2+4,.12,3,mat('lampPole',0x394347,.45,.6));
      box(g,'lamp head',lampX,5.6,depth/2+4,.7,.2,.6,mat('lampGlow',0xffd68c,.3));
    }
    // upper facade trim and roof equipment
    box(g,'facade stripe',0,h*.72,depth/2+.04,width+.2,.35,.25,mat('trim',0x798985,.5,.3));
    for(let i=0;i<3;i++) box(g,'roof plant',-width*.28+i*width*.28,h+.9,-depth*.14,7,1.3,5,mat('rooftop',0x303a39));
    // side alley details
    if(Math.random()<.6){box(g,'service door',width/2+.08,1.5,-depth*.18,.12,3,3.8,mat('door',0x252a29));}
  }
  // A distinct 12-storey hotel anchors the west boulevard.
  makeLandmark(-150,-50,'LUNA HOTEL',0x594a4c,54,67);
  makeLandmark(150,150,'CITY MALL',0x394c4d,35,78);
  function makeLandmark(x,z,label,color,h,width){
    const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const dm=mat('landmark'+label,color,.7);
    box(g,'landmark',0,h/2,0,width,h,width,dm,true);box(g,'podium',0,4,0,width+6,8,width+6,mat('podium',0x4b5957));
    for(let y=9;y<h-2;y+=5) for(let a=-2;a<=2;a++){
      box(g,'lit windows',a*9,y,width/2+.06,5,2,.14,windowMats[(y+a)%4===0?2:1]);
      box(g,'lit windows',-width/2-.06,y,a*9,.14,2,5,windowMats[(y-a)%5===0?2:0]);
    }
    const board=box(g,'landmark sign',0,h+1,width/2+.5,width*.9,4,.7,mat('board',0x142222));
    const txt=new THREE.Mesh(new THREE.PlaneGeometry(width*.84,3.2),makeLabel(label,'#e1ff66'));txt.position.set(0,h+1,width/2+.9);g.add(txt);
    if(label==='CITY MALL'){
      // glass arcade doors and covered entrance canopy
      box(g,'mall canopy',0,8,width/2+9,width*.86,1,14,mat('canopy',0x9aa99d,.3,.4));
      for(let i=-2;i<=2;i++) box(g,'mall glass door',i*6,4,width/2+7,5.2,7,.25,mat('glassB',0x56a5a9,.2,.3));
      box(g,'mall glow',0,1.3,width/2+12,width*.8,.25,20,mat('glowfloor',0xcaff68,.3));
    }
  }
  // Roundabout sculpture, fountains, planted pockets, trees and warm street lamps.
  cylinder(scene,0,-.28,0,13,.4,mat('roundabout',0x687571),48);
  cylinder(scene,0,.1,0,8,.35,mat('fountainrim',0xc2c3ad),40);
  cylinder(scene,0,.3,0,6,.12,mat('water',0x3c9baa,.22,.5),40);
  cylinder(scene,0,1.1,0,.6,1.8,mat('sculpture',0xcfff56,.28,.45),12);
  for(let i=0;i<12;i++){const a=i*Math.PI/6; const x=Math.cos(a)*10,z=Math.sin(a)*10;box(scene,'plaza lights',x,1.5,z,.35,3,.35,mat('plazaLamp',0xffd889,.3));}
  for(let x=-290;x<=290;x+=50) for(let z=-290;z<=290;z+=50){
    if(Math.abs(x%100)<23||Math.abs(z%100)<23||Math.abs(x)<20&&Math.abs(z)<20)continue;
    const side=(Math.abs(x)+Math.abs(z))%2;
    if(side===0){cylinder(scene,x,-.1,z,.8,4,trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2,1),leaf);crown.position.set(x,2.6,z);scene.add(crown);}
  }
  const lampMat=mat('streetlamp',0x65706b,.4,.6);
  for(let road=-300;road<=300;road+=50) for(let side of [-1,1]){
    for(let axis=0;axis<2;axis++){
      let x=axis===0?road+side*14:road,z=axis===0?road:road+side*14;
      if(Math.abs(x)<18&&Math.abs(z)<18)continue;
      cylinder(scene,x,2.5,z,.13,5,lampMat,8);box(scene,'streetlight',x,5.1,z,.7,.2,.7,mat('streetbulb',0xffdca1,.26));
      if((road/50)%2===0){const glow=new THREE.PointLight(0xffc777,6,17);glow.position.set(x,4.8,z);scene.add(glow);}
    }
  }
}
buildCity();

const kartTypes=[
  {name:'VOLT',color:0xc9f63c,accent:0x263513,top:48,accel:24,handling:2.6},
  {name:'EMBER',color:0xff6047,accent:0x4a1f1b,top:52,accel:23,handling:2.35},
  {name:'NOVA',color:0x45c8ff,accent:0x16384a,top:46,accel:28,handling:2.8},
  {name:'VIOLET',color:0xb480ff,accent:0x30224c,top:55,accel:21,handling:2.15},
];
let selectedKart=0, kart, kartBody, wheels=[], headlights=[], exhaust, paused=true, started=false;
const player={x:0,z:13,yaw:0,vx:0,vz:0,speed:0,drift:0,score:0,combo:1,comboTimer:0,shardCount:0};
const keys={};
const menu=document.querySelector('#menu'), hud=document.querySelector('#hud'), pauseLayer=document.querySelector('#pause-layer');
const options=document.querySelector('#kart-options');

function createKart(typeIndex){
  if(kart)scene.remove(kart);
  wheels=[];headlights=[];const spec=kartTypes[typeIndex];
  kart=new THREE.Group();kart.position.set(player.x,-.43,player.z);kart.rotation.y=player.yaw;scene.add(kart);
  const shell=new THREE.MeshStandardMaterial({color:spec.color,roughness:.32,metalness:.28});
  const accent=new THREE.MeshStandardMaterial({color:spec.accent,roughness:.45,metalness:.2});
  const rubber=mat('rubber',0x101416,.95), rim=mat('rim',0xaab5a9,.3,.75);
  box(kart,'lower frame',0,.19,0,1.52,.25,2.4,mat('frame',0x252a29,.45,.5),true);
  kartBody=new THREE.Group();kart.add(kartBody);
  box(kartBody,'kart body',0,.42,-.08,1.62,.39,2.65,shell,true);
  box(kartBody,'front cowl',0,.53,-.92,1.39,.24,.8,shell,true);
  box(kartBody,'nose',0,.44,-1.47,.72,.2,.6,shell,true);
  box(kartBody,'side accent left',-.81,.39,-.08,.12,.19,1.46,accent,true);
  box(kartBody,'side accent right',.81,.39,-.08,.12,.19,1.46,accent,true);
  box(kartBody,'floor',0,.31,.05,1.15,.12,1.5,accent);
  // molded seat, steering column, wheel and a little helmeted driver silhouette
  box(kartBody,'seat base',0,.53,.44,.66,.2,.8,mat('seat',0x1d2424));
  box(kartBody,'seat back',0,.88,.79,.69,.76,.22,mat('seatback',0x303a39));
  cylinder(kartBody,0,.91,.36,.19,.28,mat('helmet',0xf3d16f),12);
  box(kartBody,'helmet visor',0,.93,.205,.28,.1,.07,mat('visor',0x243b43,.15,.65));
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.58,8),mat('column',0x5c6460,.35,.7));col.rotation.x=-.48;col.position.set(0,.58,-.38);kartBody.add(col);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,8,18),mat('steering',0x171d1e,.4,.45));steering.position.set(0,.8,-.56);steering.rotation.x=.45;kartBody.add(steering);
  // protective roll bars and seat harness
  for(let side of [-1,1]){const bar=new THREE.Mesh(new THREE.TorusGeometry(.42,.055,7,18,Math.PI),mat('rollbar',0x9ca49a,.36,.75));bar.rotation.z=side*Math.PI;bar.position.set(side*.38,.87,.52);kartBody.add(bar);}
  for(const x of [-.58,.58]) for(const z of [-.83,.79]){
    const pivot=new THREE.Group();pivot.position.set(x,.28,z);kart.add(pivot);
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.22,16),rubber);tire.rotation.z=Math.PI/2;pivot.add(tire);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.235,12),rim);cap.rotation.z=Math.PI/2;pivot.add(cap);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.245,10),mat('hub',0x343b3b,.3,.7));hub.rotation.z=Math.PI/2;pivot.add(hub);
    wheels.push({pivot,tire,front:z<0});
  }
  for(const x of [-.48,.48]){
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(.32,.16,.08),new THREE.MeshBasicMaterial({color:0xfff0bf}));lamp.position.set(x,.55,-1.33);kart.add(lamp);headlights.push(lamp);
    const beam=new THREE.SpotLight(0xffe6ad,22,32,.48,.55,1);beam.position.set(x,.6,-1.35);beam.target.position.set(x*1.6,.2,-12);kart.add(beam,beam.target);
  }
  box(kart,'rear light',0,.46,1.24,.75,.13,.08,mat('rear',0xff4738));
  // front lip and subtle glowing underglow
  box(kart,'front bumper',0,.25,-1.6,1.25,.12,.15,mat('bumper',0x222a29,.4,.7));
  const under=new THREE.PointLight(spec.color,2.4,5);under.position.set(0,.08,0);kart.add(under);
}
function renderKartOptions(){
  options.innerHTML='';
  kartTypes.forEach((type,i)=>{
    const button=document.createElement('button');button.className='kart-choice'+(i===selectedKart?' selected':'');button.setAttribute('aria-label',`${type.name} kart`);
    button.innerHTML=`<span class="kart-swatch" style="background:#${type.color.toString(16).padStart(6,'0')}"></span><small>${type.name}</small>`;
    button.addEventListener('click',()=>{selectedKart=i;renderKartOptions();if(kart)createKart(i);});options.appendChild(button);
  });
}
renderKartOptions();createKart(selectedKart);

// Collectible neon shards encourage a route through the mall, hotel district and long boulevards.
const shards=[];
const shardPositions=[[-49,0],[-100,-48],[50,-100],[150,-50],[-150,50],[100,150],[-200,-150],[200,100],[0,200],[-100,200],[250,-200],[-250,150],[50,250],[250,0],[-200,0],[0,-200]];
const shardGeo=new THREE.OctahedronGeometry(.78,0);
const shardMat=new THREE.MeshStandardMaterial({color:0xd9ff49,emissive:0x85ae16,emissiveIntensity:1.9,metalness:.3,roughness:.25});
for(const [x,z] of shardPositions){
  const g=new THREE.Group();g.position.set(x,.9,z);scene.add(g);
  const gem=new THREE.Mesh(shardGeo,shardMat);gem.scale.set(.7,1.25,.7);g.add(gem);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(1.05,.035,6,24),new THREE.MeshBasicMaterial({color:0xd9ff49,transparent:true,opacity:.8}));halo.rotation.x=Math.PI/2;g.add(halo);
  const light=new THREE.PointLight(0xcfff47,1.5,10);g.add(light);shards.push({group:g,baseY:.9,active:true,x,z});
}

const speedEl=document.querySelector('#speed'),speedFill=document.querySelector('#speed-fill');
const scoreEl=document.querySelector('#score'),scoreSub=document.querySelector('#score-sub');
const driftCallout=document.querySelector('#drift-callout'),driftText=document.querySelector('#drift-text'),driftPoints=document.querySelector('#drift-points');
const minimap=document.querySelector('#minimap'),mctx=minimap.getContext('2d');
const toast=document.querySelector('#toast');
let toastTimer,driftShowTimer=0,lastDriftAward=0,smokeClock=0,ambientTime=0,audioEnabled=true,audioContext;
function notify(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2100);}
function playChime(){if(!audioEnabled)return;try{audioContext??=new AudioContext();const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(620,audioContext.currentTime);o.frequency.exponentialRampToValueAtTime(1040,audioContext.currentTime+.12);g.gain.setValueAtTime(.08,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.25);o.connect(g).connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+.25);}catch{}}
function setPaused(value){paused=value;pauseLayer.classList.toggle('hidden',!value||!started);}
function startGame(){
  started=true;paused=false;menu.classList.add('hidden');hud.classList.remove('hidden');pauseLayer.classList.add('hidden');
  document.querySelector('.loading').classList.add('done');
  player.x=0;player.z=14;player.yaw=Math.PI/2;player.vx=player.vz=player.speed=0;player.drift=0;player.combo=1;player.comboTimer=0;
  kart.position.set(player.x,-.43,player.z);kart.rotation.y=player.yaw;
  notify('NIGHT RUN STARTED — FIND YOUR LINE');
  if(audioEnabled){try{audioContext??=new AudioContext();audioContext.resume();}catch{}}
}
function togglePause(){if(!started)return;setPaused(!paused);}

document.querySelector('#start-button').addEventListener('click',startGame);
document.querySelector('#pause-button').addEventListener('click',togglePause);
document.querySelector('#resume-button').addEventListener('click',()=>setPaused(false));
document.querySelector('#garage-button').addEventListener('click',()=>{pauseLayer.classList.add('hidden');hud.classList.add('hidden');menu.classList.remove('hidden');started=false;paused=true;player.speed=0;player.vx=player.vz=0;});
document.querySelector('#sound-toggle').addEventListener('click',e=>{audioEnabled=!audioEnabled;e.currentTarget.querySelector('span:last-child').textContent=audioEnabled?'SOUND ON':'SOUND OFF';if(audioEnabled)playChime();});

const controls={ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'handbrake',ShiftLeft:'handbrake'};
addEventListener('keydown',e=>{if(controls[e.code]){keys[controls[e.code]]=true;e.preventDefault();}if(e.code==='Escape'||e.code==='KeyP'){if(started)togglePause();}});
addEventListener('keyup',e=>{if(controls[e.code])keys[controls[e.code]]=false;});
for(const button of document.querySelectorAll('[data-control]')){
  const control=button.dataset.control;
  const down=e=>{e.preventDefault();keys[control]=true;button.setPointerCapture?.(e.pointerId);};
  const up=e=>{e.preventDefault();keys[control]=false;};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
}

const smokeParticles=[];
function puffSmoke(){
  const material=new THREE.MeshBasicMaterial({color:0xd6d9ce,transparent:true,opacity:.28,depthWrite:false});
  const puff=new THREE.Mesh(new THREE.SphereGeometry(.24+Math.random()*.17,7,6),material);
  const side=Math.random()<.5?-.65:.65;puff.position.set(player.x-Math.sin(player.yaw)*1.3+Math.cos(player.yaw)*side,-.23,player.z+Math.cos(player.yaw)*1.3+Math.sin(player.yaw)*side);
  scene.add(puff);smokeParticles.push({mesh:puff,life:.75});
}
function isOnRoad(x,z){return Math.min(Math.abs(x-Math.round(x/100)*100),Math.abs(z-Math.round(z/100)*100))<14;}
function avoidBuildings(){
  // Building footprints follow the city blocks; gently bump the kart back to the nearest street.
  const bx=Math.round((player.x-50)/100)*100+50,bz=Math.round((player.z-50)/100)*100+50;
  const dx=player.x-bx,dz=player.z-bz;
  if(Math.abs(dx)<37&&Math.abs(dz)<37){
    if(Math.abs(dx)>Math.abs(dz)){player.x=bx+Math.sign(dx||1)*38;player.vx*=.25;}
    else{player.z=bz+Math.sign(dz||1)*38;player.vz*=.25;}
  }
  player.x=THREE.MathUtils.clamp(player.x,-310,310);player.z=THREE.MathUtils.clamp(player.z,-310,310);
}
function drawMap(){
  const w=minimap.width,h=minimap.height;mctx.clearRect(0,0,w,h);mctx.fillStyle='#101b1d';mctx.fillRect(0,0,w,h);
  const pad=11,scale=(w-pad*2)/600;
  mctx.strokeStyle='rgba(198,211,197,.24)';mctx.lineWidth=5;
  for(let n=-3;n<=3;n++){let p=w/2+n*100*scale;mctx.beginPath();mctx.moveTo(p,pad);mctx.lineTo(p,h-pad);mctx.stroke();mctx.beginPath();mctx.moveTo(pad,p);mctx.lineTo(w-pad,p);mctx.stroke();}
  mctx.fillStyle='rgba(255,255,255,.18)';mctx.fillRect(w/2-2,h/2-2,4,4);
  for(const s of shards)if(s.active){mctx.fillStyle='#dcff48';mctx.beginPath();mctx.arc(w/2+s.x*scale,h/2+s.z*scale,2.4,0,Math.PI*2);mctx.fill();}
  const px=w/2+player.x*scale,pz=h/2+player.z*scale;
  mctx.save();mctx.translate(px,pz);mctx.rotate(player.yaw);mctx.fillStyle='#d9ff43';mctx.shadowColor='#d9ff43';mctx.shadowBlur=9;mctx.beginPath();mctx.moveTo(0,-7);mctx.lineTo(5,5);mctx.lineTo(0,3);mctx.lineTo(-5,5);mctx.closePath();mctx.fill();mctx.restore();
  document.querySelector('#coords').textContent=`${Math.abs(player.x)<40&&Math.abs(player.z)<40?'CENTRE':player.z<0?'NORTHSIDE':'EASTSIDE'} · ${String(player.shardCount).padStart(2,'0')} SHARDS`;
}

function update(dt,time){
  ambientTime=time;
  for(const s of shards){s.group.rotation.y+=dt*.85;s.group.position.y=s.baseY+Math.sin(time*2.2+s.x*.02)*.18;}
  for(let i=smokeParticles.length-1;i>=0;i--){const p=smokeParticles[i];p.life-=dt;p.mesh.position.y+=dt*.8;p.mesh.scale.multiplyScalar(1+dt*.75);p.mesh.material.opacity=Math.max(0,p.life*.35);if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();smokeParticles.splice(i,1);}}
  if(!paused){
    const spec=kartTypes[selectedKart],maxSpeed=spec.top/3.6;
    const steer=(keys.right?1:0)-(keys.left?1:0),throttle=keys.accelerate,brake=keys.brake,handbrake=keys.handbrake;
    const forward=new THREE.Vector2(Math.sin(player.yaw),-Math.cos(player.yaw));
    const right=new THREE.Vector2(Math.cos(player.yaw),Math.sin(player.yaw));
    let forwardSpeed=player.vx*forward.x+player.vz*forward.y;
    let sideSpeed=player.vx*right.x+player.vz*right.y;
    if(throttle)forwardSpeed+=spec.accel*.43*dt;
    else if(brake){if(forwardSpeed>1)forwardSpeed-=spec.accel*.8*dt;else forwardSpeed-=spec.accel*.28*dt;}
    else forwardSpeed*=Math.exp(-.32*dt);
    forwardSpeed=THREE.MathUtils.clamp(forwardSpeed,-5,maxSpeed);
    sideSpeed*=Math.exp(-(handbrake?.22:4.7)*dt);
    const speedFactor=THREE.MathUtils.clamp(Math.abs(forwardSpeed)/5,0,1.3);
    player.yaw+=steer*spec.handling*dt*(.2+speedFactor*.8)*(handbrake?1.26:1)*(forwardSpeed<-.5?-1:1);
    const f2=new THREE.Vector2(Math.sin(player.yaw),-Math.cos(player.yaw));
    const r2=new THREE.Vector2(Math.cos(player.yaw),Math.sin(player.yaw));
    player.vx=f2.x*forwardSpeed+r2.x*sideSpeed;player.vz=f2.y*forwardSpeed+r2.y*sideSpeed;
    player.x+=player.vx*dt;player.z+=player.vz*dt;
    avoidBuildings();
    const road=isOnRoad(player.x,player.z);
    if(!road){player.vx*=Math.exp(-.34*dt);player.vz*=Math.exp(-.34*dt);}
    const speed=Math.hypot(player.vx,player.vz),slip=Math.abs(sideSpeed),drifting=speed>4.5&&slip>1.3&&(handbrake||Math.abs(steer)>.2);
    player.drift=drifting?THREE.MathUtils.clamp(slip/4+Math.abs(steer)*.45,0,1):Math.max(0,player.drift-dt*2);
    if(drifting){
      player.comboTimer=Math.min(3,player.comboTimer+dt);
      if(player.comboTimer>1.2)player.combo=Math.min(8,1+Math.floor((player.comboTimer-1.2)/1.4));
      const earn=Math.floor((slip*15+speed*3)*player.combo*dt);
      player.score+=earn;lastDriftAward=earn;
      driftText.textContent=player.combo>=4?'UNREAL SLIDE':player.combo>=2?'NICE DRIFT':'GOOD SLIDE';
      driftPoints.textContent=`+${earn}  ×${player.combo}`;
      driftCallout.classList.add('active');driftShowTimer=1.1;
      scoreSub.textContent=`${player.combo}× COMBO · KEEP IT ALIVE`;
      smokeClock-=dt;if(smokeClock<=0){puffSmoke();smokeClock=.085;}
    }else{
      if(player.comboTimer>1.2){const bonus=Math.floor(player.combo*170);player.score+=bonus;notify(`DRIFT BANKED  +${bonus.toLocaleString()}`);}
      player.comboTimer=Math.max(0,player.comboTimer-dt*2.1);if(player.comboTimer===0)player.combo=1;
      scoreSub.textContent=player.shardCount?`${player.shardCount} SHARDS COLLECTED`:'DRIFT TO EARN POINTS';
      if(driftShowTimer>0){driftShowTimer-=dt;if(driftShowTimer<=0)driftCallout.classList.remove('active');}
    }
    player.speed=speed;
    kart.position.set(player.x,-.43+Math.min(speed*.002,.04),player.z);kart.rotation.y=player.yaw;
    kartBody.rotation.z=THREE.MathUtils.damp(kartBody.rotation.z,-steer*(.03+player.drift*.1),7,dt);
    kartBody.rotation.x=THREE.MathUtils.damp(kartBody.rotation.x,throttle?-.025:0,5,dt);
    for(const w of wheels){if(w.front)w.pivot.rotation.y=THREE.MathUtils.damp(w.pivot.rotation.y,steer*.38,9,dt);w.tire.rotation.x-=speed*dt*2.3;}
    for(const shard of shards){if(!shard.active)continue;if(Math.hypot(player.x-shard.x,player.z-shard.z)<2.7){
      shard.active=false;shard.group.visible=false;shard.respawn=performance.now()/1000+17;player.shardCount++;player.score+=750;
      player.combo=Math.min(8,player.combo+1);notify(`SHARD ACQUIRED  +750 · ${player.shardCount}/16`);playChime();
    }}
    const now=time;for(const shard of shards)if(!shard.active&&now>shard.respawn){shard.active=true;shard.group.visible=true;}
    const kmh=Math.round(speed*3.6);speedEl.textContent=String(kmh).padStart(3,'0');speedFill.style.width=`${Math.min(100,speed/maxSpeed*100)}%`;
    scoreEl.textContent=String(player.score).padStart(6,'0');drawMap();
  }else if(driftShowTimer>0){driftShowTimer-=dt;if(driftShowTimer<=0)driftCallout.classList.remove('active');}
  // Smooth chase camera: it leans into the turn and looks ahead of the front bumper.
  const behind=started?10:12,camHeight=started?5.3:7.6;
  const desired=new THREE.Vector3(player.x-Math.sin(player.yaw)*behind,-.1+camHeight,player.z+Math.cos(player.yaw)*behind);
  if(!started){desired.set(11,8.5,23);}
  camera.position.lerp(desired,1-Math.exp(-dt*(started?3.3:1.6)));
  const look=new THREE.Vector3(player.x+Math.sin(player.yaw)*(started?4:0),.55,player.z-Math.cos(player.yaw)*(started?4:0));
  if(!started)look.set(0,.1,4);
  camera.lookAt(look);
  if(started&&paused){/* keep the vehicle frozen while the world remains alive */}
}

function resize(){renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);
function frame(){requestAnimationFrame(frame);const dt=Math.min(.05,clock.getDelta()),time=clock.elapsedTime;update(dt,time);renderer.render(scene,camera);}
frame();
setTimeout(()=>document.querySelector('.loading').classList.add('done'),450);
