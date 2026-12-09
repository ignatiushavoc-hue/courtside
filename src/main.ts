import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const statusEl = document.querySelector<HTMLElement>('#status')!;
const pointsEl = document.querySelector<HTMLElement>('#points')!;
const meter = document.querySelector<HTMLElement>('#shot-meter')!;
const meterFill = document.querySelector<HTMLElement>('#meter-fill')!;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ca6a5);
scene.fog = new THREE.Fog(0x9ca6a5, 25, 60);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f0f4, 0x4a4034, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 2.1);
sun.position.set(-5, 12, 7); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); scene.add(sun);

const material = (color:number, roughness=0.8) => new THREE.MeshStandardMaterial({color, roughness});
const court = new THREE.Mesh(new THREE.BoxGeometry(15, .25, 28), material(0xb87942));
court.position.y = -.13; court.receiveShadow = true; scene.add(court);
const lineMaterial = new THREE.MeshBasicMaterial({color:0xf2e7d2});
function courtLine(x1:number,z1:number,x2:number,z2:number,width=.055){
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,.012,len),lineMaterial);
  mesh.position.set((x1+x2)/2,.002,(z1+z2)/2); mesh.rotation.y=Math.atan2(dx,dz); scene.add(mesh);
}
courtLine(-7.1,-13.8,7.1,-13.8); courtLine(-7.1,13.8,7.1,13.8);
courtLine(-7.1,-13.8,-7.1,13.8); courtLine(7.1,-13.8,7.1,13.8);
courtLine(-2.45,-13.8,-2.45,-8.3); courtLine(2.45,-13.8,2.45,-8.3); courtLine(-2.45,-8.3,2.45,-8.3);
const centerCircle=new THREE.Mesh(new THREE.TorusGeometry(1.8,.035,8,64),lineMaterial);
centerCircle.rotation.x=Math.PI/2; centerCircle.position.y=.01; scene.add(centerCircle);
const arc=new THREE.Mesh(new THREE.TorusGeometry(6.2,.035,8,80,Math.PI),lineMaterial);
arc.rotation.x=Math.PI/2; arc.position.set(0,.01,-10.4); scene.add(arc);

// Hoop assembly
const backboard=new THREE.Mesh(new THREE.BoxGeometry(1.9,1.15,.12),material(0xe8e8e2,.35));
backboard.position.set(0,3.65,-12.65); backboard.castShadow=true; scene.add(backboard);
const targetMark=new THREE.Mesh(new THREE.BoxGeometry(.58,.42,.015),new THREE.MeshBasicMaterial({color:0xd75a35}));
targetMark.position.set(0,3.45,-12.575); scene.add(targetMark);
const rim=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,12,48),material(0xe45d32,.4));
rim.rotation.x=Math.PI/2; rim.position.set(0,3.05,-11.75); rim.castShadow=true; scene.add(rim);
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,3.1,12),material(0x33383b));
pole.position.set(0,1.4,-13.2); scene.add(pole);
const arm=new THREE.Mesh(new THREE.BoxGeometry(.15,.15,1.2),material(0x33383b));
arm.position.set(0,3.5,-12.95); scene.add(arm);

// Player placeholder, deliberately separated from game logic for later model replacement.
const player=new THREE.Group(); scene.add(player);
const skin=material(0x8b5c43), jersey=material(0x20252a), shorts=material(0x171b20), shoes=material(0xe8e5da);
const torso=new THREE.Mesh(new THREE.CylinderGeometry(.31,.38,.85,10),jersey); torso.position.y=1.35; torso.castShadow=true; player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),skin); head.position.y=2.03; head.castShadow=true; player.add(head);
const shortMesh=new THREE.Mesh(new THREE.BoxGeometry(.68,.35,.38),shorts); shortMesh.position.y=.82; player.add(shortMesh);
const legs:THREE.Mesh[]=[];
for(const x of [-.19,.19]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.55,4,8),skin); leg.position.set(x,.42,0); player.add(leg); legs.push(leg);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(.2,.12,.34),shoes); foot.position.set(x,.12,-.08); player.add(foot);
}
const arms:THREE.Mesh[]=[];
for(const x of [-.43,.43]){
  const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.55,4,8),skin);
  limb.position.set(x,1.42,0); limb.rotation.z=x<0?-.25:.25; player.add(limb); arms.push(limb);
}
player.position.set(0,0,5.5);

await RAPIER.init();
const physics=new RAPIER.World({x:0,y:-9.81,z:0});
const ground=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,-.15,0));
physics.createCollider(RAPIER.ColliderDesc.cuboid(7.5,.125,14),ground);
const ballBody=physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(1,.4,1).setLinearDamping(.45).setAngularDamping(.5));
physics.createCollider(RAPIER.ColliderDesc.ball(.24).setRestitution(.72).setFriction(.7).setDensity(1),ballBody);
const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(.24,20,16),material(0xc87532,.65));
ballMesh.castShadow=true; scene.add(ballMesh);
for(let i=0;i<3;i++){
  const seam=new THREE.Mesh(new THREE.TorusGeometry(.242,.008,5,48),new THREE.MeshBasicMaterial({color:0x39251a}));
  seam.rotation.set(i*.8,i*1.1,i*.55); ballMesh.add(seam);
}

const keys=new Set<string>();
const joystick=new THREE.Vector2();
const move=new THREE.Vector2();
let ballHeld=false, charging=false, charge=0, score=0, shotCooldown=0, previousBallY=0;
const clock=new THREE.Clock();
const cameraOffset=new THREE.Vector3(0,5.3,8.5);
const setStatus=(message:string)=>{statusEl.textContent=message;};

function pickUpBall(){
  if(ballHeld)return;
  const p=player.position, b=ballBody.translation();
  if(Math.hypot(p.x-b.x,p.z-b.z)<1.65 && Math.abs(1-b.y)<2){
    ballHeld=true;
    ballBody.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    ballBody.setLinvel({x:0,y:0,z:0},true);
    setStatus('Ball secured · hold to shoot');
  }else setStatus('Move closer to the ball');
}
function shoot(){
  if(!ballHeld)return;
  ballHeld=false;
  ballBody.setBodyType(RAPIER.RigidBodyType.Dynamic,true);
  const power=.55+charge*.95;
  const origin=new THREE.Vector3(player.position.x,1.55,player.position.z-.35);
  const target=new THREE.Vector3(0,3.25,-11.75);
  const direction=target.sub(origin).normalize();
  ballBody.setTranslation({x:origin.x,y:origin.y,z:origin.z},true);
  ballBody.setLinvel({x:direction.x*power*10,y:Math.max(5.2,direction.y*power*10+2),z:direction.z*power*10},true);
  ballBody.setAngvel({x:8,y:0,z:0},true);
  shotCooldown=1.1; charge=0; meter.classList.add('hidden'); setStatus('Shot released');
}
function startCharge(){if(ballHeld&&!charging){charging=true;charge=0;meter.classList.remove('hidden');}}
function stopCharge(){if(charging){charging=false;shoot();}}

window.addEventListener('keydown',event=>{
  keys.add(event.code);
  if(event.code==='KeyE')pickUpBall();
  if(event.code==='Space'){event.preventDefault();startCharge();}
});
window.addEventListener('keyup',event=>{keys.delete(event.code);if(event.code==='Space')stopCharge();});

document.querySelector<HTMLButtonElement>('#pickup')!.addEventListener('pointerdown',event=>{event.preventDefault();pickUpBall();});
const shootButton=document.querySelector<HTMLButtonElement>('#shoot')!;
shootButton.addEventListener('pointerdown',event=>{event.preventDefault();startCharge();});
shootButton.addEventListener('pointerup',event=>{event.preventDefault();stopCharge();});
shootButton.addEventListener('pointercancel',stopCharge);

const stickArea=document.querySelector<HTMLElement>('#stick-area')!;
const stick=document.querySelector<HTMLElement>('#stick')!;
let stickPointer:number|null=null;
stickArea.addEventListener('pointerdown',event=>{stickPointer=event.pointerId;stickArea.setPointerCapture(event.pointerId);});
stickArea.addEventListener('pointermove',event=>{
  if(stickPointer!==event.pointerId)return;
  const rect=stickArea.getBoundingClientRect();
  const dx=event.clientX-(rect.left+rect.width/2),dy=event.clientY-(rect.top+rect.height/2);
  const length=Math.min(38,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
  stick.style.transform=`translate(${Math.cos(angle)*length}px,${Math.sin(angle)*length}px)`;
  joystick.set(Math.cos(angle)*length/38,-Math.sin(angle)*length/38);
});
function resetStick(){stickPointer=null;stick.style.transform='';joystick.set(0,0);}
stickArea.addEventListener('pointerup',resetStick); stickArea.addEventListener('pointercancel',resetStick);

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  physics.timestep=dt;
  const keyboardX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
  const keyboardZ=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
  move.set(keyboardX+joystick.x,keyboardZ+joystick.y);
  if(move.length()>1)move.normalize();
  const speed=4.5;
  player.position.x=THREE.MathUtils.clamp(player.position.x+move.x*speed*dt,-6.6,6.6);
  player.position.z=THREE.MathUtils.clamp(player.position.z+move.y*speed*dt,-12.8,12.8);
  const moving=Math.min(1,move.length()), gait=performance.now()*.012;
  legs[0].rotation.x=Math.sin(gait)*moving*.65; legs[1].rotation.x=-legs[0].rotation.x;
  arms[0].rotation.x=-legs[0].rotation.x*.35; arms[1].rotation.x=-legs[1].rotation.x*.35;
  if(moving>.1)player.rotation.y=Math.atan2(move.x,move.y);
  if(ballHeld){
    const bounce=Math.abs(Math.sin(performance.now()*.008))*.2;
    ballBody.setNextKinematicTranslation({x:player.position.x+.38,y:1.08-bounce,z:player.position.z-.45});
  }
  physics.step();
  const ballPosition=ballBody.translation();
  ballMesh.position.set(ballPosition.x,ballPosition.y,ballPosition.z);
  const velocity=ballBody.linvel();
  ballMesh.rotation.x+=velocity.z*dt; ballMesh.rotation.z-=velocity.x*dt;
  if(!ballHeld&&ballPosition.y<.3&&Math.hypot(player.position.x-ballPosition.x,player.position.z-ballPosition.z)<1.5)
    setStatus('Press E / PICK UP to collect the ball');
  if(shotCooldown>0)shotCooldown-=dt;
  if(previousBallY>3.08&&ballPosition.y<=3.08&&Math.hypot(ballPosition.x,ballPosition.z+11.75)<.43&&ballPosition.z<-11.2){
    score+=2; pointsEl.textContent=String(score); setStatus('BUCKET · +2'); shotCooldown=2;
  }
  previousBallY=ballPosition.y;
  if(ballPosition.y<-.5||Math.abs(ballPosition.x)>9||Math.abs(ballPosition.z)>17){
    ballBody.setTranslation({x:player.position.x+1,y:1,z:player.position.z-1},true);
    ballBody.setLinvel({x:0,y:0,z:0},true); setStatus('Ball reset · go get it');
  }
  if(charging){charge=Math.min(1,charge+dt*.48);meterFill.style.width=`${charge*100}%`;}
  const desired=player.position.clone().add(cameraOffset);
  camera.position.lerp(desired,1-Math.pow(.001,dt));
  camera.lookAt(player.position.x,1.1,player.position.z-2.5);
  renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
});
setStatus('Find the ball · E to pick up');
animate();
