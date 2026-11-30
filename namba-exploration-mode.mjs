import * as THREE from './assets/vendor/three/build/three.module.js';
import {createExplorerController} from './namba-explorer.mjs';
import {createExplorerCamera} from './namba-exploration-camera.mjs';
import {createExplorationUI} from './namba-exploration-ui.mjs';
import {createRoundAvatar} from './namba-neutral-avatar.mjs';
 export function createExplorationMode({data,terrainHeight,walkableHeight,bridgeDecks,arcadeIds,scene,camera,controls,collisionObjects,onWalk,onInspect,onMap}){
  const controller=createExplorerController(data,terrainHeight,{bridgeDecks,arcadeIds,walkableHeight,createAvatar:createRoundAvatar}),cameraRig=createExplorerCamera({camera,controls,collisionObjects,heightAt:controller.heightAt,avatarHeight:controller.avatar.userData.standingHeight,headHeight:controller.avatar.userData.headHeight}),forward=new THREE.Vector3(),right=new THREE.Vector3();let walking=false;
 scene.add(controller.avatar);controller.avatar.visible=false;
 const ui=createExplorationUI({onWalk,onInspect,onMap,onAvatarChange:setAvatarGender});
 function setAvatarGender(gender){if(!controller.setAvatarGender(gender))return false;ui.input.reset();ui.setAvatarGender(gender);controller.avatar.visible=walking&&!cameraRig.nearAvatar;return true;}
 function setWalking(value){walking=Boolean(value);ui.setWalking(walking);controller.avatar.visible=walking;if(walking)cameraRig.activate(controller.state.position);else cameraRig.deactivate();}
 function travelTo(x,z,target=null){if(target!==null&&(!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite)))return false;if(!controller.teleport(x,z))return false;ui.input.reset();controller.step(0,0,0);setWalking(true);if(target){const facing=new THREE.Vector3(target[0]-x,0,target[2]-z);if(facing.lengthSq()>1e-8){facing.normalize();controller.state.yaw=Math.atan2(facing.x,facing.z);controller.avatar.rotation.y=controller.state.yaw;controls.target.copy(controller.state.position).add(new THREE.Vector3(0,target[1]-controller.state.position.y>15?3.8:2,0));camera.position.copy(controller.state.position).addScaledVector(facing,-6.8);camera.position.y+=.7;}}controls.update();cameraRig.constrain(controller.state.position);controller.avatar.visible=!cameraRig.nearAvatar;return true;}
 function step(dt){if(!walking)return;const axes=ui.paused?{right:0,forward:0,running:false}:ui.input.read();forward.copy(controls.target).sub(camera.position).setY(0);if(forward.lengthSq()<1e-8)forward.set(0,0,1);forward.normalize();right.set(-forward.z,0,forward.x);const delta=controller.step(dt,forward.x*axes.forward+right.x*axes.right,forward.z*axes.forward+right.z*axes.right,{running:axes.running});cameraRig.move(delta);controls.update();cameraRig.constrain(controller.state.position);controller.avatar.visible=!cameraRig.nearAvatar;}
 return {controller,cameraRig,ui,setWalking,setAvatarGender,travelTo,step,get walking(){return walking;}};
}
