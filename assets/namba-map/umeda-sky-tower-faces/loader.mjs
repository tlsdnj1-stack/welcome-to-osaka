export async function loadDistrictUmedaSkyTowerFaces({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='umeda')return null;
 const prefix='assets/namba-map/umeda-sky-tower-faces/',path=prefix+'definitions.json',textures=new Map();
 try{
  if(!['index.mjs','definitions.json'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('스카이타워 북·남면 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('스카이타워 북·남면 대응표 HTTP '+response.status);
  const definitions=await response.json();if(definitions.schema!=='umeda-sky-tower-faces-v1'||definitions.version!==1||definitions.region!=='umeda'||!Array.isArray(definitions.faces))throw Error('스카이타워 북·남면 대응표 형식 오류');
  for(const face of definitions.faces){
   const t=face?.texture;if(!t?.file||!/^[0-9a-f]{64}$/.test(t.sha256??''))throw Error('스카이타워 사진 기록 오류');
   const file=release.files.find(f=>f.path===prefix+t.file);if(!file||file.sha256!==t.sha256)throw Error('스카이타워 사진 manifest 불일치');
   const response=await fetcher(file.path+'?v='+file.sha256);if(!response.ok)throw Error('스카이타워 사진 HTTP '+response.status);
   const bytes=await response.arrayBuffer(),sha=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==file.sha256)throw Error('스카이타워 사진 실제 바이트 SHA 불일치');
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));try{const texture=await loader.loadAsync(url);texture.userData.sha256=sha;textures.set(t.file,texture);}finally{URL.revokeObjectURL(url);}
  }
  const {createUmedaSkyTowerFaces}=await import('./index.mjs');
  const group=createUmedaSkyTowerFaces({buildings:data.buildings,definitions,textures});
  if(!group.children.length)for(const texture of textures.values())texture.dispose();
  return group;
 }catch(error){for(const texture of textures.values())texture.dispose();failures.push({path,error:String(error)});return null;}
}
