import {createJapaneseStreets} from './namba-japanese-streets.mjs';

const bladeCopy=[['다방','喫茶'],['식사','食事処'],['잡화','雑貨'],['수리','修理']];

export async function createPublicFrontages(data,heightAt,options){
 const root=await createJapaneseStreets(data,heightAt,{...options,detailedSignboards:true,blenderDetails:true});
 const bladeLabels=[];
 for(const [i,front] of root.userData.frontages.entries()){
  const label=root.userData.labels[i];
  label.originalLettering=true;
  if(front.compact){
   const [nx,,nz]=label.normal;
   label.point=[label.point[0]+nx*.055,label.point[1],label.point[2]+nz*.055];
   label.quad=label.quad.map(([x,y,z])=>[x+nx*.055,y,z+nz*.055]);
   continue;
  }
  const [nx,,nz]=label.normal,[x,y,z]=label.point,width=front.width-.22,height=.38;
  const point=[x+nx*.025,y,z+nz*.025];
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]+nz*u*width/2,y+v*height/2,point[2]-nx*u*width/2]);
  Object.assign(label,{point,quad,width,height,size:.29,facingThreshold:.22});
  if(front.height>6)for(const side of [-1,1]){
    const x=front.width*.42+side*.116, y=front.position.y+4.45;
   const point=[front.position.x+nz*x+nx*.4,y,front.position.z-nx*x+nz*.4];
   const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]-nx*side*u*.24,y+v*.68,point[2]-nz*side*u*.24]);
    const [ko,ja]=bladeCopy[label.retroFamily];
    bladeLabels.push({id:label.id+'-blade-'+side,buildingId:label.buildingId,ko,ja,point,normal:[nz*side,0,-nx*side],quad,width:.48,height:1.36,vertical:true,originalLettering:true,size:.26,maxDistance:28,facingThreshold:.25,fictional:true,placementEstimated:true});
  }
 }
 root.userData.labels.push(...bladeLabels);
 root.name='public-fictional-frontages';
 return root;
}
