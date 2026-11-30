const digest=/^[0-9a-f]{64}$/;
export function versionedImports({files}){
 if(!Array.isArray(files))throw Error('공개 파일 목록이 없습니다');
 const imports={};
 for(const {path,sha256} of files){
  if(typeof path!=='string'||path.startsWith('/')||/[\\?#:]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..')||!digest.test(sha256))throw Error('잘못된 공개 파일 버전');
  if(!/\.(mjs|js)$/.test(path))continue;
  const key='./'+path,value=key+'?v='+sha256;imports[key]=value;
  const addons='assets/vendor/three/examples/jsm/';if(path.startsWith(addons))imports['three/addons/'+path.slice(addons.length)]=value;
 }
 imports.three=imports['./assets/vendor/three/build/three.module.js'];
 if(!imports.three||!imports['./namba-public.js'])throw Error('공개 실행 모듈이 없습니다');
 return imports;
}
export function createLiveUpdate({revision,key,read,capture,storage,reload,notify=()=>{}}){
 let checking=false,applying=false,done=false,pending=null,baseline=digest.test(revision)?revision:null;
 const discard=()=>{if(pending){pending=null;notify(null);}};
 const check=async()=>{
  if(checking||applying||done)return false;checking=true;
  try{
   const manifest=await read(),next=manifest?.liveRevision;if(applying||done)return false;
   if(!digest.test(next)){discard();return false;}
   if(next===baseline){discard();return false;}
   versionedImports(manifest);
   if(!baseline){baseline=next;return false;}
   if(pending?.liveRevision===next)return false;
   notify(manifest);pending=manifest;return true;
  }catch{if(!applying&&!done)discard();return false;}finally{checking=false;}
 };
 check.applyPending=async()=>{
  if(!pending||done||applying)return false;applying=true;
  try{
   let manifest;
   try{manifest=await read();if(!digest.test(manifest?.liveRevision)||manifest.liveRevision===baseline){discard();return false;}versionedImports(manifest);}
   catch{discard();return false;}
   pending=manifest;
   try{storage.setItem(key,JSON.stringify(capture()));done=true;reload();return true;}
   catch{done=false;return false;}
  }finally{applying=false;}
 };
 return check;
}
