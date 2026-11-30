import {createJapaneseStreets} from './namba-japanese-streets.mjs';

export async function createPublicFrontages(data,heightAt,options){
 const root=await createJapaneseStreets(data,heightAt,{...options,detailedSignboards:true,blenderDetails:true});
 const bladeLabels=[];
 for(const [i,front] of root.userData.frontages.entries()){
  const label=root.userData.labels[i];
  if(front.compact)continue;
  const [nx,,nz]=label.normal,[x,y,z]=label.point,width=front.width-.22,height=.38;
  const point=[x+nx*.025,y,z+nz*.025];
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]+nz*u*width/2,y+v*height/2,point[2]-nx*u*width/2]);
  Object.assign(label,{point,quad,width,height,size:.29,facingThreshold:.22});
  if(front.height>6)for(const side of [-1,1]){
   const x=front.width*.42+side*.10, y=front.position.y+4.45;
   const point=[front.position.x+nz*x+nx*.4,y,front.position.z-nx*x+nz*.4];
   const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]-nx*side*u*.24,y+v*.68,point[2]-nz*side*u*.24]);
   bladeLabels.push({id:label.id+'-blade-'+side,buildingId:label.buildingId,ko:'매장안내',ja:'店内案内',point,normal:[nz*side,0,-nx*side],quad,width:.48,height:1.36,vertical:true,size:.26,maxDistance:28,facingThreshold:.25,fictional:true,placementEstimated:true});
  }
 }
 root.userData.labels.push(...bladeLabels);
 root.name='public-fictional-frontages';
 return root;
}
