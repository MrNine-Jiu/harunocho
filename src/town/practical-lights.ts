import * as T from "three";
import {RectAreaLightUniformsLib} from "three/addons/lights/RectAreaLightUniformsLib.js";
import {group,mesh,beam} from "./kit";
import type {paintedFinishes} from "./painted-surfaces";

export function practicalLights(scene:T.Scene){
  RectAreaLightUniformsLib.init();
  type Fixture={owner:T.Object3D;point:T.Vector3;building:string;floor:number;color:T.Color;power:number};
  const lamps:Fixture[]=[],store:T.RectAreaLight[]=[],shrine:T.PointLight[]=[];
  // The room viewer only occupies one floor. Share its shadow map across all six pendants.
  const home=new T.SpotLight(0xffffff,0,13,1.22,.74,2);
  home.castShadow=true;home.shadow.radius=2.4;home.shadow.mapSize.set(512,512);
  home.shadow.bias=-.0007;home.shadow.normalBias=.018;
  home.visible=false;scene.add(home,home.target);
  function pendant(owner:T.Object3D,source:T.Vector3,id:string,floor:number,color:string,power:number){
    lamps.push({owner,point:owner.worldToLocal(source.clone()),building:id,floor,color:new T.Color(color),power});
  }
  const reading=new T.PointLight("#ffe4b8",0,3,2);
  function readingLight(owner:T.Object3D,source:T.Vector3){
    reading.position.copy(owner.worldToLocal(source.clone()));owner.add(reading);
  }
  function lantern(owner:T.Object3D,source:T.Vector3){
    const lamp=new T.PointLight("#ffbf75",0,12,2);lamp.position.copy(owner.worldToLocal(source.clone()));
    owner.add(lamp);shrine.push(lamp);
  }
  function tube(owner:T.Object3D,source:T.Vector3,long:number){
    const lamp=new T.RectAreaLight("#fff3da",0,long,.28);
    lamp.position.copy(owner.worldToLocal(source.clone()));lamp.rotation.x=-Math.PI/2;
    owner.add(lamp);store.push(lamp);
  }
  return {pendant,readingLight,lantern,tube,update(night:number,building:string|undefined,floor:number){
    const active=lamps.find(l=>l.building===building&&l.floor===floor);
    home.visible=Boolean(active);
    if(active){
      active.owner.localToWorld(home.position.copy(active.point));home.target.position.copy(home.position);home.target.position.y-=2;
      home.color.copy(active.color);home.intensity=active.power*(.76+.25*night);
    }
    reading.visible=building==="house-0";reading.intensity=floor===2?1.30+night:0;
    for(const l of shrine){l.visible=building==="shrine";l.intensity=15+18*night;}
    for(const l of store){l.visible=building==="store";l.intensity=18+5*night;}
  },dispose(){home.dispose();}};
}

export function hangingLamp(ceiling:T.Object3D,x:number,z:number,height:number,kind:number,s:ReturnType<typeof paintedFinishes>){
  const root=group(ceiling,[x,height,z]);
  const enamel=new T.MeshStandardMaterial({color:["#49938c","#e79b69","#ab6650"][kind],roughness:.39,side:T.DoubleSide});
  const opal=new T.MeshStandardMaterial({color:"#fff2d2",emissive:"#ffe9ac",emissiveIntensity:2.0,roughness:.27});
  const ring=(r:number,y:number,m:T.Material,wire:number)=>{mesh(root,new T.TorusGeometry(r,wire,6,38),m,[0,y,0]).rotation.x=Math.PI/2;};
  mesh(root,new T.CylinderGeometry(.12,.15,.07,24),s.walnut,[0,-.04,0]);
  beam(root,[0,-.06,0],[0,-.68,0],.013,s.walnut,.012,8);
  const heightAt=-.89;
  const profile=kind===2?[[.06,.23],[.26,.21],[.43,.12],[.49,0],[.47,-.12],[.32,-.17]]:kind===1?[[.075,.22],[.13,.19],[.22,.08],[.44,-.09],[.48,-.13],[.46,-.16]]:[[.07,.20],[.19,.16],[.34,.05],[.44,-.08],[.45,-.14]];
  const shade=kind===2?s.washi:enamel;
  mesh(root,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),shade,[0,heightAt,0]);
  if(kind!==2){
    const liner=new T.MeshStandardMaterial({color:"#fff0ca",roughness:.49,emissive:"#ffd79a",emissiveIntensity:.20,side:T.DoubleSide});
    mesh(root,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.97,y-.008)),48),liner,[0,heightAt,0]);
  }
  mesh(root,new T.CylinderGeometry(.086,.063,.13,24),s.walnut,[0,heightAt+.22,0]);
  beam(root,[.20,heightAt+.02,0],[.20,heightAt-.37,0],.006,s.walnut,.005,6);
  mesh(root,new T.SphereGeometry(.026,12,8),s.wood,[.20,heightAt-.39,0]);
  ring(kind===2?.32:kind===1?.46:.45,heightAt+(kind===2?-.17:kind===1?-.16:-.14),s.walnut,.014);
  if(kind===2)for(const [r,y] of profile.slice(1,-1))ring(r,heightAt+y,s.walnut,.008);
  mesh(root,new T.CylinderGeometry(.058,.065,.10,18),s.walnut,[0,heightAt+.06,0]);
  const bulb=mesh(root,new T.SphereGeometry(.147,24,18),opal,[0,heightAt-.105,0],false);bulb.scale.y=1.12;
  return bulb.getWorldPosition(new T.Vector3());
}
