import * as T from "three";
import type { Spot } from "./kit";
import type { Building } from "./interiors";

export type Target = Spot | Building;
export function scenePicker(canvas:HTMLCanvasElement,spots:Spot[],buildings:Building[],barriers:T.Object3D[]) {
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  const small=new Map(spots.map(s=>[s.hit,s]));
  function surfaces(nodes:T.Object3D[]) {
    const meshes:T.Mesh[]=[];
    for(const node of nodes)node.traverse(o=>{
      if(o instanceof T.Mesh && !Array.isArray(o.material) && o.material.visible && !o.material.transparent) {
        o.geometry.computeBoundingBox();meshes.push(o);
      }
    });
    return meshes;
  }
  const facades=buildings.map(building=>({building,meshes:surfaces([building.roof,...building.shell]),
    bounds:new T.Box3().setFromObject(building.roof).expandByScalar(1)}));
  for(const entry of facades)entry.bounds.min.y=-.5;
  const fixed=surfaces(barriers);
  function visible(node:T.Object3D|null):boolean {
    while(node){if(!node.visible)return false;node=node.parent;}return true;
  }
  const owners=new Map(spots.map(s=>[s.hit,buildings.find(b=>b.parts.some(p=>p.getObjectById(s.hit.id)))]));
  return (x:number,y:number,camera:T.Camera,inside:Building|null):Target|undefined=>{
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
    ray.setFromCamera(pointer,camera);ray.near=inside ? .05 : .3;ray.far=Infinity;
    const hit=ray.intersectObjects([...small.keys()],false).find(h=>visible(h.object) &&
      (!inside || owners.get(h.object)===inside));
    ray.far=hit?hit.distance+.35:Infinity;
    let wall:T.Intersection|undefined, owner:Building|undefined;
    for(const entry of facades){
      if(!ray.ray.intersectsBox(entry.bounds))continue;
      const result=ray.intersectObjects(entry.meshes,false).find(h=>visible(h.object));
      if(result && (!wall || result.distance<wall.distance)){wall=result;owner=entry.building;}
    }
    const useSpot=hit && (!wall || hit.distance<=wall.distance+.35);
    const nearest=useSpot?hit:wall;
    if(!nearest)return;
    ray.far=Math.max(.01,nearest.distance-.35);
    if(ray.intersectObjects(fixed,false).length)return;
    return useSpot?small.get(hit.object):inside?undefined:owner;
  };
}

export function hoverFeedback() {
  let active:Target|undefined, want:Target|undefined, strength=0, applied=0;
  let roots:T.Object3D[]=[];
  function mask(enabled:boolean) {
    for(const node of roots)node.traverse(o=>{
      if(o instanceof T.Mesh && o.material.visible) {
        if(enabled)o.layers.enable(1);else o.layers.disable(1);
      }
    });
  }
  // Remove last frame's offset before a sliding door writes its new pose.
  function unlift(){for(const node of roots)node.position.y-=applied;applied=0;}
  return { aim(target?:Target){want=target;}, unlift, paint(dt:number,reduced:boolean) {
    if(want!==active && (want || strength<.025)){
      mask(false);active=want;roots=active?("parts" in active?active.parts:active.visuals):[];
      strength=0;mask(true);
    }
    strength=reduced?Number(!!want):T.MathUtils.damp(strength,want?1:0,15,dt);
    applied=reduced?0:strength*(active && "parts" in active ? .18 : .10);
    for(const node of roots)node.position.y+=applied;
    return strength;
  }};
}
