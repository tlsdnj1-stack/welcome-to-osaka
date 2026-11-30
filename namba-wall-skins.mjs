import * as THREE from './assets/vendor/three/build/three.module.js';
const metalMaps=new Map();
function metalTextures(ribbed){
 if(metalMaps.has(ribbed))return metalMaps.get(ribbed);
 const width=256,height=64,color=new Uint8Array(width*height*4),normal=new Uint8Array(color.length),rough=new Uint8Array(color.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,grain=Math.sin(y*17.31+x*.13)*2+Math.sin(y*3.17)*2,ridge=ribbed?Math.sin(x*Math.PI/16):0;
  const value=Math.round(226+grain+ridge*5),nx=ribbed?Math.cos(x*Math.PI/16)*.45:Math.sin(y*17.31+x*.13)*.025,nz=Math.sqrt(1-nx*nx),r=Math.round((ribbed?155:125)+grain*2);
  color.set([value,value+1,Math.min(255,value+3),255],i);normal.set([Math.round((nx+1)*127.5),128,Math.round((nz+1)*127.5),255],i);rough.set([r,r,r,255],i);
 }
 const make=(pixels,srgb=false)=>{const t=new THREE.DataTexture(pixels,width,height);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 const maps={map:make(color,true),normalMap:make(normal),roughnessMap:make(rough)};metalMaps.set(ribbed,maps);return maps;
}
export function createWallSkin(kind,color,surfaceMaterials={}){
 const settings={tile:['rectangular_facade_tiles',[1.2,1.2],.36,.78,.03],stone:['concrete_tile_facade',[2,2],.28,.82,.02],plaster:['plastered_wall',[2.4,2.4],.23,.91,.01],metal:[null,[1.2,1.2],.35,.5,.78],ribbed:[null,[.48,1.5],.65,.6,.66]}[kind];
 if(!settings)throw Error('지원하지 않는 벽면 스킨: '+kind);
 const [source,meters,bump,roughness,metalness]=settings,maps=source?(surfaceMaterials[source]??{}):metalTextures(kind==='ribbed');
 const material=new THREE.MeshStandardMaterial({...maps,color,normalScale:new THREE.Vector2(bump,bump),roughness,metalness});
 material.userData.wallSkin={kind,meters,source:source?'기존 CC0 재질 사진: '+source:'직접 계산한 금속 재질',actualFacadeVerified:false,notice:'표면 재질 스킨이며 실제 건물별 사진 입면이나 현행 점포 고증을 뜻하지 않습니다.'};
 return material;
}
