import * as T from './assets/vendor/three/build/three.module.js';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// shortcut: 4/8m/s를 보존한 제자리 스타일이야. 경사·계단/완전 월드접지는 지면 IK가 필요해.
export function createCompactLocomotion(joints){
 for(const n of ['body','head',...['left','right'].flatMap(s=>['Hip','Knee','Ankle','Arm','Elbow'].map(n=>s+n))])if(!joints[n]?.isObject3D)throw new TypeError('Missing joint: '+n);
 const {body,head}=joints,base=body.position.clone(),hipY=joints.leftHip.position.y,upper=-joints.leftKnee.position.y,lower=-joints.leftAnkle.position.y,ankleY=hipY-upper-lower,reach=upper+lower;
 if(![upper,lower,ankleY].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('잘못된 짧은 다리 리그');
 const feet=['left','right'].map((s,i)=>({hip:joints[s+'Hip'],knee:joints[s+'Knee'],ankle:joints[s+'Ankle'],arm:joints[s+'Arm'],elbow:joints[s+'Elbow'],offset:i*.5,y:0,z:0}));let weight=0,run=0;
 return function animate(phase,speed,time=0,context={}){
  if(context.reset){weight=0;run=0;}
  if(Object.hasOwn(context,'dt')&&(!Number.isFinite(context.dt)||context.dt<=0))return;
  phase=Number.isFinite(phase)?phase:0;speed=Number.isFinite(speed)?Math.max(0,speed):0;time=Number.isFinite(time)?time:0;
  const target=speed>0?1:0,r=clamp((speed-4)/4,0,1),dt=Object.hasOwn(context,'dt')?Math.min(.05,context.dt):null;
  if(dt===null){weight=target;run=r;}else{weight+=(target-weight)*(1-Math.exp(-16*dt));run+=(r-run)*(1-Math.exp(-11*dt));}
  if(weight<1e-6){body.position.copy(base);body.rotation.set(0,0,0);head.rotation.set(0,0,0);for(const f of feet)for(const j of [f.hip,f.knee,f.ankle,f.arm,f.elbow])j.rotation.x=0;return;}
  const duty=.64-.28*run,span=.15+.15*run,lift=.022+.083*run,lean=(.015+.205*run)*weight,c=Math.cos(lean),s=Math.sin(lean);let pelvis=Infinity;
  for(const f of feet){const u=((phase/TAU+f.offset)%1+1)%1;if(u<=duty){f.z=span*(.5-u/duty)*weight;f.y=ankleY;}else{const t=(u-duty)/(1-duty),smooth=t*t*(3-2*t);f.z=span*(smooth-.5)*weight;f.y=ankleY+lift*Math.sin(Math.PI*t)**2*weight;}pelvis=Math.min(pelvis,f.y+Math.sqrt(Math.max(0,reach*reach-f.z*f.z))-1e-7*weight);}
  body.rotation.set(lean,0,0);body.position.set(base.x,base.y+pelvis-hipY*c,base.z-hipY*s);
  for(const f of feet){const dy=f.y-(pelvis-hipY*c),dz=f.z+hipY*s,localY=c*dy+s*dz,z=-s*dy+c*dz,down=hipY-localY,distance=clamp(Math.hypot(down,z),Math.abs(upper-lower)+1e-9,reach),knee=Math.acos(clamp((distance*distance-upper*upper-lower*lower)/(2*upper*lower),-1,1)),hip=Math.atan2(-z,down)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee));f.hip.rotation.x=hip;f.knee.rotation.x=knee;f.ankle.rotation.x=-lean-hip-knee;const swing=Math.cos(phase+f.offset*TAU);f.arm.rotation.x=swing*(.19+.51*run)*weight;f.elbow.rotation.x=-(.09+.96*run+Math.max(0,-swing)*.12*run)*weight;}
  head.rotation.x=-lean*.35;head.rotation.y=Math.sin(time*.43)*.015*weight;
 };
}
