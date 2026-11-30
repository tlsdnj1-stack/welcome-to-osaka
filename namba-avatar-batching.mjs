import * as THREE from './assets/vendor/three/build/three.module.js';
export function batchAvatarParts(group){
  for(const child of [...group.children])if(child.isGroup)batchAvatarParts(child);
  const byMaterial=new Map();for(const child of group.children)if(child.isMesh){if(!byMaterial.has(child.material))byMaterial.set(child.material,[]);byMaterial.get(child.material).push(child);}
  for(const [material,list]of byMaterial){if(list.length<2)continue;const positions=[],normals=[],parts=[];
   for(const m of list){m.updateMatrix();const copy=m.geometry.clone().applyMatrix4(m.matrix),g=copy.index?copy.toNonIndexed():copy;parts.push({name:m.name,start:positions.length/3,count:g.attributes.position.count});positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);if(g!==copy)g.dispose();copy.dispose();m.geometry.dispose();group.remove(m);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.userData.parts=parts;const merged=new THREE.Mesh(g,material);merged.castShadow=merged.receiveShadow=true;group.add(merged);
  }
 }
