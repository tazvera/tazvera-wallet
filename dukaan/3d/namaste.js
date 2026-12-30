// Namaste: bends both arms after the animation has moved them.
import * as THREE from './three.module.min.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const pos=o=>o.getWorldPosition(V());
function setWorld(bone,delta){
 const w=delta.multiply(bone.getWorldQuaternion(Q()));
 bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(w));
 bone.updateMatrixWorld(true);
}
function aim(bone,child,target){
 const a=pos(child).sub(pos(bone)).normalize(),b=target.clone().sub(pos(bone)).normalize();
 setWorld(bone,Q().setFromUnitVectors(a,b));
}
function frame(f,s){
 const x=f.clone().normalize(),y=s.clone().addScaledVector(x,-s.dot(x)).normalize();
 return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
}
export function namaste(man){
 const find=n=>{let r;man.traverse(o=>{if(!r&&o.isBone&&new RegExp(n+'$','i').test(o.name))r=o});return r};
 const arms=['L','R'].map(s=>({s:s==='L'?1:-1,bones:['UpperArm','Forearm','Hand','Finger2','Finger1','Finger4'].map(n=>find(s+'.?'+n))}));
 const spine=find('Neck');
 if(!spine||arms.some(a=>a.bones.some(b=>!b)))return ()=>{};
 return weight=>{
  if(weight<=0)return;
  man.updateMatrixWorld(true);
  const chest=pos(spine).add(new THREE.Vector3(0,-.26,.24));
  for(const {s,bones} of arms){
   const [up,fore,hand,mid,index,little]=bones,saved=[up,fore,hand].map(b=>b.quaternion.clone());
   const S=pos(up),a=pos(fore).distanceTo(S),b=pos(hand).distanceTo(pos(fore));
   const T=chest.clone().add(new THREE.Vector3(s*.031,0,0)),dir=T.clone().sub(S);
   const d=Math.min(dir.length(),a+b-.001);dir.normalize();
   const along=(a*a-b*b+d*d)/(2*d),out=Math.sqrt(Math.max(a*a-along*along,0));
   const pole=new THREE.Vector3(s,-.8,0);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   const E=S.clone().addScaledVector(dir,along).addScaledVector(pole,out);
   aim(up,fore,E);aim(fore,hand,T);
   const now=frame(pos(mid).sub(pos(hand)),pos(little).sub(pos(index)));
   const want=frame(new THREE.Vector3(-s*.04,1,.35),new THREE.Vector3(0,-.35,1));
   setWorld(hand,want.multiply(now.invert()));
   
   [up,fore,hand].forEach((x,i)=>x.quaternion.slerpQuaternions(saved[i],x.quaternion.clone(),weight));
  }
 };
}
