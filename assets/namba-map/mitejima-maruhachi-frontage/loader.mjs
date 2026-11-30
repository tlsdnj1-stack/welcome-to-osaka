export async function loadDistrictMaruhachiFrontage({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const prefix='assets/namba-map/mitejima-maruhachi-frontage/',path=prefix+'definitions.json',textures=new Map();
 try{
  if(!['index.mjs','definitions.json'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('마루하치 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('마루하치 대응표 HTTP '+response.status);
  const definitions=await response.json();if(!Array.isArray(definitions.textures))throw Error('마루하치 대응표 오류');
  for(const t of definitions.textures){
   const file=release.files.find(f=>f.path===t.path);if(!file||file.sha256!==t.sha256)throw Error('마루하치 사진 manifest 불일치');
   const response=await fetcher(file.path+'?v='+file.sha256);if(!response.ok)throw Error('마루하치 사진 HTTP '+response.status);
   const bytes=await response.arrayBuffer(),sha=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==file.sha256)throw Error('마루하치 사진 실제 바이트 SHA 불일치');
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));try{const texture=await loader.loadAsync(url);texture.userData.sha256=sha;textures.set(t.path,texture);}finally{URL.revokeObjectURL(url);}
  }
  const {createMitejimaMaruhachiFrontage}=await import('./index.mjs');
  const g=createMitejimaMaruhachiFrontage({buildings:data.buildings,definitions,textures});if(!g.children.length)for(const t of textures.values())t.dispose();return g;
 }catch(error){for(const t of textures.values())t.dispose();failures.push({path,error:String(error)});return null;}
}
