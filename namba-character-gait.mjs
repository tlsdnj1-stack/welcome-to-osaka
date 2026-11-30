import * as THREE from './assets/vendor/three/build/three.module.js';

const TAU=Math.PI*2;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

// phase: 래핑하지 않는 누적 rad, stride: 입력 phase 한 바퀴당 이동 m. 생략하면 보정한 보행 phase야.
// 기존 1.4/2.1Hz + stride=4/1.4,8/2.1도 내부에서 .44/.64m 주기로 재표본화해.
// .44/.64m는 같은 발의 한 바퀴 동안 루트 이동량이야. dt가 없으면 phase를 그대로 샘플링해.
// shortcut: 평평한 바닥·직립 루트 전용이야. 경사/계단은 지면 샘플을 받는 IK가 필요해.
export function createCharacterGait(joints,{upper=.17,lower=.18,hipY=.45,ankleY=.10}={}){
 for(const [name,value] of Object.entries({upper,lower,hipY,ankleY})){
  if(!Number.isFinite(value)||value<=0)throw new RangeError(`${name} must be a positive finite length`);
 }
 for(const name of ['body','head',...['left','right'].flatMap(side=>['Hip','Knee','Ankle','Arm','Elbow'].map(joint=>side+joint))]){
  if(!joints[name]?.isObject3D)throw new TypeError(`Missing joint: ${name}`);
 }
 const {body,head}=joints,baseY=body.position.y,reach=upper+lower;
 const feet=['left','right'].map((side,i)=>({
  hip:joints[side+'Hip'],knee:joints[side+'Knee'],ankle:joints[side+'Ankle'],
  arm:joints[side+'Arm'],elbow:joints[side+'Elbow'],offset:i*.5,
  target:new THREE.Vector3(),anchor:new THREE.Vector3(),locked:false,heading:null,yawOffset:0,
 }));
 const previousPosition=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),yawCorrection=new THREE.Quaternion();
 let active=false,hasPosition=false,lastPhase=0,lastYaw=0,cycle=0,weight=0,run=0;
 function reset(){active=false;hasPosition=false;weight=0;run=0;for(const foot of feet){foot.locked=false;foot.heading=null;}}
 function neutral(){
  body.position.y=baseY;head.rotation.y=0;
  for(const foot of feet){foot.hip.rotation.set(0,0,0);foot.knee.rotation.set(0,0,0);foot.ankle.rotation.set(0,0,0);foot.arm.rotation.x=0;foot.elbow.rotation.x=0;}
 }
 return function animate(phase,speed,time=0,context={}){
  phase=Number.isFinite(phase)?phase:0;
  speed=Number.isFinite(speed)?Math.max(0,speed):0;
  time=Number.isFinite(time)?time:0;
  const timed=Object.hasOwn(context,'dt');
  if(context.reset)reset();
  if(timed&&(!Number.isFinite(context.dt)||context.dt<=0))return;
  const dt=timed?Math.min(context.dt,.05):0,position=context.worldPosition;
  const world=timed&&position&&[position.x,position.y,position.z,context.yaw].every(Number.isFinite);
  const yaw=world?context.yaw:0,c=Math.cos(yaw),s=Math.sin(yaw),targetRun=clamp((speed-4)/4,0,1);
  if(!timed){reset();weight=speed>0?1:0;run=targetRun;cycle=phase;}
  else{
   const turned=world&&hasPosition&&Math.abs(Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw)))>.65;
   const teleported=world&&hasPosition&&(position.distanceTo(previousPosition)>Math.max(.30,speed*dt*2.5+.05)||Math.abs(position.y-previousPosition.y)>.05);
   if(turned||teleported||context.dt>.1)reset();
   weight+=(Number(speed>0)-weight)*(1-Math.exp(-14*dt));
   run+=(targetRun-run)*(1-Math.exp(-10*dt));
   const stride=.44+.20*run,inputStride=Number.isFinite(context.stride)&&context.stride>0?context.stride:stride;
   // 증분만 변환해서 걷기↔달리기의 stride 변경 때 누적 phase가 튀지 않아.
   cycle=active?cycle+(phase-lastPhase)*inputStride/stride:phase*inputStride/stride;
   active=true;lastPhase=phase;
  }
  if(weight<1e-6){neutral();for(const foot of feet){foot.locked=false;foot.heading=null;}}
  else{
   const stride=.44+.20*run,duty=.56-.14*run,sweep=stride*duty;
   for(const foot of feet){
    let u=((cycle/TAU+foot.offset)%1+1)%1;
    if(1-u<1e-10)u=0;
    const stance=u<=duty+1e-10;
    let z,lift=0,swingBlend=0;
    if(stance)z=sweep*(.5-u/duty);
    else{
     const t=(u-duty)/(1-duty),smooth=t*t*(3-2*t);swingBlend=1-smooth;
     z=-sweep/2+sweep*smooth-stride*(1-duty)*(2*t*t*t-3*t*t+t);
     lift=(.028+.022*run)*Math.sin(Math.PI*t)**2;
    }
    foot.target.set(foot.hip.position.x,ankleY+lift*weight,z*weight);
    const lockable=context.lockFeet!==false&&world&&stance&&speed>0&&weight>.995;
    if(!lockable)foot.locked=false;
    else{
     if(!foot.locked){
      foot.anchor.set(position.x+c*foot.target.x+s*foot.target.z,position.y+ankleY,position.z-s*foot.target.x+c*foot.target.z);
      foot.locked=true;foot.heading=yaw;
     }
     const dx=foot.anchor.x-position.x,dz=foot.anchor.z-position.z;
     const x=c*dx-s*dz,z=s*dx+c*dz;
     // shortcut: 도달 불가/회전 중 접지는 해제해. 이 구간은 진짜 stance lock이 아니야.
     if(Math.hypot(x-foot.hip.position.x,z)>reach*.65||Math.abs(x-foot.hip.position.x)>.12)foot.locked=false;
     else foot.target.set(x,Math.max(ankleY,foot.anchor.y-position.y),z);
    }
    foot.yawOffset=world&&foot.heading!==null?Math.atan2(Math.sin(foot.heading-yaw),Math.cos(foot.heading-yaw))*(foot.locked?1:swingBlend):0;
   }
   // 두 발을 모두 닿는 길이 안에 둬. 메시를 늘리는 대신 골반만 필요한 만큼 내려.
   let bodyY=0;
   for(const foot of feet){
    const horizontal2=(foot.target.x-foot.hip.position.x)**2+foot.target.z**2;
    bodyY=Math.min(bodyY,foot.target.y-hipY+Math.sqrt(Math.max(0,reach*reach-horizontal2))-1e-6*weight);
   }
   body.position.y=baseY+bodyY;
   for(const foot of feet){
    const dx=foot.target.x-foot.hip.position.x,down=hipY+bodyY-foot.target.y,z=foot.target.z;
    const vertical=Math.hypot(dx,down),distance=clamp(Math.hypot(vertical,z),Math.abs(upper-lower)+1e-9,reach);
    const knee=Math.acos(clamp((distance*distance-upper*upper-lower*lower)/(2*upper*lower),-1,1));
    const hip=Math.atan2(-z,vertical)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee));
    foot.hip.rotation.set(hip,0,Math.atan2(dx,down),'ZXY');
    foot.knee.rotation.set(knee,0,0);
    foot.ankle.quaternion.copy(foot.hip.quaternion).multiply(foot.knee.quaternion).invert().multiply(yawCorrection.setFromAxisAngle(up,foot.yawOffset));
    const swing=Math.sin(cycle+foot.offset*TAU);
    foot.arm.rotation.x=swing*(.22+.12*run)*weight;
    foot.elbow.rotation.x=-(.10+.35*run+Math.abs(swing)*.08)*weight;
   }
   head.rotation.y=Math.sin(time*.43)*.025*weight;
  }
  hasPosition=Boolean(world);
  if(world){previousPosition.copy(position);lastYaw=yaw;}
 };
}
