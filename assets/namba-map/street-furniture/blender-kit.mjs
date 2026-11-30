import * as THREE from '../../vendor/three/build/three.module.js';
import * as kit from './blender-kit-data.mjs';

const meshes=new Map();
export function blenderKitGeometry(name){
 if(!meshes.has(name)){
  const [positions,indices]=kit[name],geometry=new THREE.BufferGeometry();
  geometry.name=`blender-${name}`;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  if(['quayStone','crabCarapace','crabClaw','crabLeg','kinryuCanopy'].includes(name)){
   const uv=new Float32Array(positions.length/3*2);
   for(let i=0;i<positions.length/3;i++){uv[2*i]=positions[3*i]+.5;uv[2*i+1]=positions[3*i+(name==='quayStone'?2:1)]+.5;}
   geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  }
  meshes.set(name,geometry);
 }
 return meshes.get(name);
}

function tile(data,format){
 const pixels=Uint8Array.from(atob(data),character=>character.charCodeAt(0));
 const texture=new THREE.DataTexture(pixels,kit.tileSize,kit.tileSize,format);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.generateMipmaps=true;
 texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.magFilter=THREE.LinearFilter;
 texture.needsUpdate=true;
 return texture;
}

export function createRiverRippleTexture(){
 const texture=tile(kit.riverNormal,THREE.RGBAFormat);
 texture.name='blender-dotonbori-ripple-normals';
 return texture;
}

export function attachBlenderLamps(group,lamps,{utility=false}={}){
 const shell=new THREE.MeshStandardMaterial({color:'#4c5859',metalness:.56,roughness:.46});
 const diffuser=new THREE.MeshStandardMaterial({color:'#eee6cf',emissive:'#ffdeb0',emissiveIntensity:.04,roughness:.3});
 diffuser.userData.nightDriven=true;
 const label=utility?'utility-lamp':'lamp',base=new THREE.Matrix4(),transform=new THREE.Matrix4();
 const parts=[
  ['arms','lampArm',shell,0,0],['housings','lampHousing',shell,4.04,.83],
  ['diffusers','lampLens',diffuser,3.96,.86],
 ];
 if(!utility)parts.unshift(['posts','lampPost',shell,0,0]);
 for(const [suffix,geometry,material,y,z] of parts){
  if(!lamps.length)break;
  const mesh=new THREE.InstancedMesh(blenderKitGeometry(geometry),material,lamps.length);
  mesh.name=`${label}-${suffix}`;
  lamps.forEach(({position,yaw},i)=>{
   base.makeRotationY(yaw).setPosition(position);
   mesh.setMatrixAt(i,transform.makeTranslation(0,y,z).premultiply(base));
  });
  mesh.receiveShadow=true;
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();
  group.add(mesh);
 }
 return diffuser;
}

let roadMask;
export function applyBlenderRoadFinish(material,{paint=false,shadeFill}={}){
 roadMask??=tile(kit.asphaltMask,THREE.RedFormat);
 material.userData.blenderFinish=paint?'road-paint-wear':'asphalt-grain';
 material.onBeforeCompile=shader=>{
  shader.uniforms.osakaAsphaltMask={value:roadMask};
  shader.vertexShader='varying vec2 osakaRoadXZ;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nosakaRoadXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
  shader.fragmentShader='uniform sampler2D osakaAsphaltMask;\nvarying vec2 osakaRoadXZ;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float osakaAggregate=texture2D(osakaAsphaltMask,osakaRoadXZ*.50).r;
    float osakaResurfacing=texture2D(osakaAsphaltMask,osakaRoadXZ*.064).r;
    diffuseColor.rgb *= ${paint?'mix(0.68,1.02,smoothstep(.16,.74,osakaAggregate))':'mix(.78,1.24,osakaResurfacing)*mix(.87,1.12,osakaAggregate)'};`);
  if(!paint)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.28*(osakaResurfacing-.38),.35,1.0);');
  if(shadeFill){
   shader.uniforms.osakaRoadNight=shadeFill;
   shader.fragmentShader='uniform float osakaRoadNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.024,.027,.029)*mix(1.,.23,osakaRoadNight)*mix(.80,1.18,osakaResurfacing);');
  }
 };
 material.customProgramCacheKey=()=>paint?'osaka-blender-marking-v1':shadeFill?'osaka-blender-asphalt-shade-fill':'osaka-blender-asphalt-v1';
 return material;
}
