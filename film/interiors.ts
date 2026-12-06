import { MathUtils, Object3D, Quaternion, Vector3 } from "three";
import { eyeHeight, storeyRise } from "../src/town/room-walk";
import type { Building } from "../src/town/interiors";
import { filmSet } from "./set";
import { floorPlanner } from "./walk-route";

// End time, local eye XZ, local subject XYZ (height above this floor).
type Visit=[number,number,number,number,number,number];
const interiors:Record<string,{ground:Visit[];upper?:Visit[]}> = {
  "house-0":{ground:[[4,2.5,3.4,-1.7,1.4,-1.6],[7,1.7,1.9,5.6,1.6,-1.5],[10,-1.4,3,-1.7,1.45,-2.5]],
    upper:[[20,-3.7,-3.65,-.72,1.48,-1.7],[23,-3.7,1.2,-.9,1.5,-1.8],[26,.8,2.8,5.2,1.45,-.8],[29,1.4,.8,2.6,1.5,-4.15]]},
  "house-1":{ground:[[4,2.6,3.7,-1.84,1.5,-.7],[7,.1,2.6,-1.84,1.1,-.7],[10,.1,.8,4.9,1.5,-1.34]],
    upper:[[20,-3.64,-2.64,-3.9,.9,-1.68],[23,-2.5,-2.65,-1.56,.65,.47],[26,0,2.9,-1.6,.8,-.1],[29,1.8,2.95,3.24,1.3,2.38]]},
  "house-2":{ground:[[4,2.56,3.25,-1.5,.96,-.53],[7,.52,2.5,-3.8,1.75,-3.85],[10,1.8,1.18,1.09,1.3,-3.92]],
    upper:[[20,3.75,-3.45,-.24,1.66,-3.8],[23,1.1,-1.3,-.24,1.32,-3.8],[26,.32,1.6,-3.46,.5,.47],[29,.5,2.55,1.8,1.32,2.5]]},
  store:{ground:[[4,6.28,.4,-1.6,1.45,-1.8],[7,6.3,2.9,4.8,1.35,4.7],
    [10,.5,3.9,1.1,1.1,4.8],[13,-.75,1.1,-2.7,1.8,-1.7],[16,-.6,-4.85,-2.95,1.5,-3],
    [19,-4.6,-5.5,-7.1,1.53,-3.4],[22,-4.9,-2.55,-6.8,2.0,-.65],[25,-1.6,3.6,5.1,1.45,4.35]]},
  shrine:{ground:[[4,-1.55,2.86,0,2.15,-2.27],[7,-3.1,1.45,-5,2.05,-.4],
    [10,-2.5,.3,-1.45,2.2,-2.27],[13,-.32,.3,0,2.45,-2.32],[16,1.4,.18,1.45,2.18,-2.27],
    [19,3.45,1.21,5.7,2.15,-.2],[22,1.85,2,0,3.7,-1.5],[25,0,2.95,0,2,-2.27]]}
};
export const duration=(id:string)=>interiors[id]?.upper?39:25;

export function indoorSequence(b:Building){
  const {ground,upper}=interiors[b.id], c=b.center, space=b.walk;
  const planners=[floorPlanner(space,space.base)];
  if(upper)planners.push(floorPlanner(space,space.base+storeyRise));
  const rotation=new Object3D();
  const samples:{t:number;position:Vector3;orientation:Quaternion;path:Vector3[];lengths:number[]}[]=[];
  let floor=0;
  function record(t:number,path:Vector3[],subject:Vector3){
    const position=path.at(-1)!;
    rotation.position.copy(position);rotation.lookAt(subject);
    // Object3D faces +Z; the camera faces -Z.
    rotation.rotateY(Math.PI);
    const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));
    samples.push({t,position,orientation:rotation.quaternion.clone(),path,lengths});
  }
  function visit([t,x,z,tx,ty,tz]:Visit){
    const y=space.base+floor*storeyRise;
    const desired=new Vector3(c.x+x,y+eyeHeight,c.z+z);
    const route=samples.length?planners[floor].route(samples.at(-1)!.position,desired):[planners[floor].start(desired.x,desired.z)];
    record(t,route,new Vector3(c.x+tx,y+ty,c.z+tz));
  }
  ground.forEach(visit);
  if(upper){
    const s=space.stair!,axis=new Vector3(s.horizontal?1:0,0,s.horizontal?0:1);
    function landing(level:number){return new Vector3(s.x,space.base+level*storeyRise+eyeHeight,s.z)
      .addScaledVector(axis,(level?-1:1)*(s.run/2+.36));}
    function stair(t:number,to:number){
      const a=landing(floor),end=landing(to), dir=to?-1:1;
      const approach=planners[floor].route(samples.at(-1)!.position,a);
      if(approach.at(-1)!.distanceTo(a)>.34)throw Error(b.id+" stair entrance unreachable");
      record(t,approach,a.clone().addScaledVector(axis,dir*4).add(new Vector3(0,to?2.3:-2,0)));
      const mouth=a.clone().addScaledVector(axis,dir*.36),lip=end.clone().addScaledVector(axis,-dir*.36);
      const mid=mouth.clone().lerp(lip,.62);
      record(t+2.6,[a,mouth,mid],lip.clone().add(new Vector3(0,to?.18:-.44,0)));
      const subject=to?upper![0]:ground[0];
      record(t+4.2,[mid,lip,end],new Vector3(c.x+subject[3],space.base+storeyRise*to+subject[4],c.z+subject[5]));
      floor=to;
    }
    stair(13,1);upper.forEach(visit);stair(32,0);
    visit([39,ground[0][1],ground[0][2],ground[0][3],ground[0][4],ground[0][5]]);
  }
  return (t:number)=>{
    const i=samples.findIndex(v=>v.t>t),n=i<0?samples.length-1:Math.max(1,i);
    const a=samples[n-1],b=samples[n];
    const u=MathUtils.smoothstep(t,a.t,b.t), distance=b.lengths.at(-1)!*u;
    const j=b.lengths.findIndex(v=>v>=distance),k=Math.max(1,j<0?b.lengths.length-1:j);
    const p=b.path.length===1?b.path[0].clone():b.path[k-1].clone().lerp(b.path[k],
      (distance-b.lengths[k-1])/(b.lengths[k]-b.lengths[k-1]||1));
    const q=a.orientation.clone().slerp(b.orientation,u);
    return {p,q,motion:Math.sin(Math.PI*u)};
  };
}

export async function createFilm(stage:HTMLElement,id:string){
  const set=await filmSet(stage), rig=set.town.film!,b=rig.buildings.find(b=>b.id===id);
  if(!b || !interiors[id])throw Error("Unknown interior: "+id);
  const poses=indoorSequence(b);
  const door=rig.spots.find(s=>s.id===(id==="shrine"?"shrine-door":id==="store"?"shop-door":id.replace("house","home")))!;
  const normal=new Vector3(id==="store"?1:0,0,id==="store"?0:1);
  rig.finishAssembly();set.town.configure({season:id==="shrine"?"winter":"spring",weather:"clear",hour:id==="shrine"?18.3:12.5});
  let opened=false;
  return (t:number)=>{
    if(t<4){
      rig.room(undefined,1);
      const u=MathUtils.smoothstep(t,0,4),at=door.point;
      set.camera.position.copy(at).addScaledVector(normal,8-6*u);
      set.camera.position.x+=normal.z*(1-u)*2.4;
      set.camera.position.z-=normal.x*(1-u)*2.4;
      set.camera.position.y+=1.6-1.5*u;
      set.camera.lookAt(at);set.camera.rotateZ(.032*Math.sin(u*Math.PI*2));
      if(t>1.3 && !opened){rig.use(door.id);opened=true;}
      set.camera.fov=52+6*u;
    }else{
      const {p,q,motion}=poses(t);
      rig.room(b,p.y>b.walk.base+eyeHeight+storeyRise*.5?2:1);
      set.camera.position.copy(p);set.camera.quaternion.copy(q);
      set.camera.position.y+=.018*motion*Math.sin(t*5);
      set.camera.rotateZ(.010*motion*Math.sin(t*2.3));
      set.camera.fov=66+motion*2;
    }
    set.camera.updateProjectionMatrix();
    return set.capture(t);
  };
}
