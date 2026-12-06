import * as T from "three";

export const eyeHeight=1.62;
export const levelHeight=.585;
export const storeyRise=4.38;
const radius=.24;

type Rect={left:number;right:number;front:number;back:number};
export function bounds(x:number,z:number,width:number,depth:number):Rect {
  return {left:x-width/2,right:x+width/2,front:z-depth/2,back:z+depth/2};
}
export function stairLayout(width:number,depth:number,style:number){
  return {width:1.55,run:5.68,x:style===0?-width/2+1.01:style===2?width/2-1.01:0,
    z:style===1?-depth/2+1.04:-.12,horizontal:style===1};
}
export type WalkSpace={bounds:Rect;base:number;obstacles:Rect[][];stair?:ReturnType<typeof stairLayout>};

// Record the occupied body-height slices before scenery is merged by material.
export function furnitureBounds(parent:T.Object3D,feet:number,heightScale=1):Rect[]{
  parent.updateWorldMatrix(true,true);
  const boxes:Rect[]=[];
  const box=new T.Box3();
  parent.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if(box.max.y<=feet+.24/heightScale || box.min.y>feet+(eyeHeight+.08)/heightScale)return;
    if(box.max.x-box.min.x<.09 && box.max.z-box.min.z<.09)return;
    boxes.push({left:box.min.x,right:box.max.x,front:box.min.z,back:box.max.z});
  });
  const area=(r:Rect)=>(r.right-r.left)*(r.back-r.front);
  boxes.sort((a,b)=>area(b)-area(a));
  const result:Rect[]=[];
  for(const r of boxes){
    if(!result.some(b=>b.left<=r.left&&b.right>=r.right&&b.front<=r.front&&b.back>=r.back))result.push(r);
  }
  return result;
}

export function walkFloor(space:WalkSpace,feet:number){
  return space.stair && feet>=space.base+storeyRise*.5?2:1;
}
export function supportedHeight(space:WalkSpace,x:number,z:number,feet:number){
  const b=space.bounds;
  if(x<b.left+radius||x>b.right-radius||z<b.front+radius||z>b.back-radius)return;
  const floor=walkFloor(space,feet);
  let y=space.base+(floor-1)*storeyRise;
  const s=space.stair;
  if(s){
    const forward=s.run/2-(s.horizontal?x-s.x:z-s.z);
    const lateral=Math.abs(s.horizontal?z-s.z:x-s.x);
    if(forward>=0 && forward<=s.run && lateral<s.width/2+radius){
      if(lateral>s.width/2-radius)return;
      y=space.base+storeyRise*forward/s.run;
    }
    // A landing can be entered from the mouth of the stairs. Sideways jumps
    // through a banister or across the upper-floor opening have no support.
    if(Math.abs(y-feet)>.18)return;
  }
  for(const r of space.obstacles[floor-1]){
    const dx=Math.max(r.left-x,0,x-r.right),dz=Math.max(r.front-z,0,z-r.back);
    if(dx*dx+dz*dz<radius*radius)return;
  }
  return y;
}

export function moveInside(space:WalkSpace,position:T.Vector3,dx:number,dz:number){
  const steps=Math.ceil(Math.hypot(dx,dz)/.075);
  for(let i=0;i<steps;i++){
    const x=position.x+dx/steps,z=position.z+dz/steps;
    const nextX=supportedHeight(space,x,position.z,position.y-eyeHeight);
    if(nextX!==undefined){position.x=x;position.y=nextX+eyeHeight;}
    const nextZ=supportedHeight(space,position.x,z,position.y-eyeHeight);
    if(nextZ!==undefined){position.z=z;position.y=nextZ+eyeHeight;}
  }
}
