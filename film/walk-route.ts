import { Vector3 } from "three";
import { eyeHeight, supportedHeight, type WalkSpace } from "../src/town/room-walk";

// Search only on the active floor. The staircase is traversed separately on its centreline.
export function floorPlanner(space:WalkSpace, feet:number) {
  const b=space.bounds, grid=.26, cols=Math.ceil((b.right-b.left)/grid)+1, rows=Math.ceil((b.back-b.front)/grid)+1;
  const point=(id:number)=>new Vector3(b.left+(id%cols)*grid,feet+eyeHeight,b.front+Math.floor(id/cols)*grid);
  const clear=(x:number,z:number)=>Math.abs((supportedHeight(space,x,z,feet)??Infinity)-feet)<.012;
  const free=Array.from({length:cols*rows},(_,i)=>{const p=point(i);return clear(p.x,p.z);});
  function straight(a:Vector3,c:Vector3){
    const steps=Math.max(1,Math.ceil(a.distanceTo(c)/.07));
    for(let n=0;n<=steps;n++){const v=n/steps;if(!clear(a.x+(c.x-a.x)*v,a.z+(c.z-a.z)*v))return false;}
    return true;
  }
  function nearest(p:Vector3){
    let best=-1,min=Infinity;
    free.forEach((open,i)=>{if(open){const d=point(i).distanceToSquared(p);if(d<min){best=i;min=d;}}});
    if(best<0)throw Error("No walkable floor");return best;
  }
  return { start(x:number,z:number){const p=new Vector3(x,feet+eyeHeight,z);return clear(x,z)?p:point(nearest(p));},
    route(start:Vector3,desired:Vector3){
      if(straight(start,desired))return [start,desired];
      const origin=nearest(start),parent=new Int32Array(free.length).fill(-1),queue=[origin];
      parent[origin]=origin;
      let best=origin,min=Infinity;
      for(let k=0;k<queue.length;k++){
        const id=queue[k],p=point(id),d=p.distanceToSquared(desired);
        if(d<min){best=id;min=d;}
        for(const offset of [-cols,cols,-1,1]){
          const sibling=id+offset;
          if(!free[sibling] || parent[sibling]!==-1 || !straight(p,point(sibling)))continue;
          parent[sibling]=id;queue.push(sibling);
        }
      }
      const reverse=[point(best)];
      for(let id=best;id!==origin;){id=parent[id];reverse.push(point(id));}
      const raw=[start,...reverse.reverse()];
      if(straight(raw.at(-1)!,desired))raw.push(desired);
      const path=[start];
      for(let i=0;i<raw.length-1;){
        let j=raw.length-1;while(j>i+1 && !straight(raw[i],raw[j]))j--;
        path.push(raw[j]);i=j;
      }
      return path;
    }};
}
