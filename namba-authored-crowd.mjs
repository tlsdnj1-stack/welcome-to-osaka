import * as THREE from './assets/vendor/three/build/three.module.js';
import {createAuthoredCharacter} from './namba-authored-character.mjs';
export function createAuthoredCrowd(agents){
 const root=new THREE.Group();root.name='approved-three-head-crowd';const avatars=agents.map((a,i)=>{const role=['tourist','shopkeeper','resident'][Math.floor(i%6/2)],gender=i%2?'female':'male',avatar=createAuthoredCharacter({role,gender,detail:'crowd'});if(!avatar)throw Error('군중 GLB를 먼저 로드해야 해');Object.assign(a,{role,gender,standingHeight:avatar.userData.standingHeight,headHeight:avatar.userData.headHeight});avatar.getObjectByName('authored-skin').name='crowd-authored-skin';root.add(avatar);return avatar;});
 function place(i){const a=agents[i],avatar=avatars[i];avatar.position.copy(a.position);avatar.rotation.set(0,a.yaw,0);}
 function update(time,dt){if(!Number.isFinite(dt)||dt<=0)return;for(let i=0;i<agents.length;i++){const a=agents[i];place(i);avatars[i].userData.animate(a.phase,a.moving?a.speed:0,time,{dt,worldPosition:a.position,yaw:a.yaw,stride:Math.PI*2/7});}}
 avatars.forEach((_,i)=>place(i));root.userData={agents,avatars,concept:'three-head-japan-v6',source:'authored-blender-v7',update};return root;
}
