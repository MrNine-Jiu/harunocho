import * as T from "three";
import {ball,beam,box,group,line,mesh,metricUvs,paint} from "./kit";

import type { IndoorSurfaces } from "./interior-surfaces";

import type {paintedFinishes} from "./painted-surfaces";

export function roomFinishes(s:ReturnType<typeof paintedFinishes>,scans:IndoorSurfaces){
  const cabinet=["#bad6b6","#9bc9bd","#e5b78d"].map(color=>{
    const m=s.wood.clone();m.color.set(color);return m;
  });
  return {wood:s.wood,paper:s.walls[0],stone:s.tiles[0],cabinet,cloth:scans.upholstery[0],
    blue:paint("#576c79"),iron:paint("#434c4d",.53,.22),steel:paint("#a5aaa3",.43,.43),terracotta:paint("#b27c65"),
    shade:new T.MeshStandardMaterial({color:"#fff2cf",emissive:"#ffd696",emissiveIntensity:1.2,roughness:.44})};
}
type Finishes=ReturnType<typeof roomFinishes>;

export function writingDesk(desk:T.Group,m:Finishes){
    const fabric=m.cloth;
    box(desk,[0,1.17,0],[2.54,.14,1.06],m.wood,.042);
    for(const x of [-1.08,1.08])for(const z of [-.38,.38])box(desk,[x,.59,z],[.11,1.16,.11],m.iron);
    box(desk,[.81,.91,.02],[.63,.34,.88],m.wood,.023);
    box(desk,[.81,.92,.48],[.23,.05,.05],m.iron,.012);
    // An open notebook, a pencil cup and an articulated reading lamp face the chair.
    for(const side of [-1,1])box(desk,[side*.185,1.27,.14],[.36,.042,.46],m.paper,.012).rotation.y=-.12;
    beam(desk,[-.06,1.302,.21],[.28,1.302,.30],.016,m.terracotta,.011,7);
    mesh(desk,new T.CylinderGeometry(.10,.077,.22,12),m.blue,[.65,1.35,-.26]);
    for(let i=0;i<3;i++)box(desk,[.91,1.27+i*.079,.13],[.46,.072,.31],i===1?m.paper:m.terracotta,.014).rotation.y=i*.06;
    for(let i=0;i<3;i++)beam(desk,[.61+.04*i,1.42,-.26],[.57+i*.076,1.63,-.24],.013,m.wood,.01,6);
    mesh(desk,new T.CylinderGeometry(.21,.25,.065,18),m.iron,[-.88,1.27,-.22]);
    beam(desk,[-.88,1.29,-.22],[-.99,1.91,-.27],.039,m.iron);
    beam(desk,[-.99,1.91,-.27],[-.57,2.12,-.10],.037,m.iron);
    mesh(desk,new T.ConeGeometry(.22,.28,18,1,true),fabric,[-.56,1.99,-.08]).rotation.z=.19;
    const bulb=ball(desk,[-.54,1.91,-.07],[.11,.094,.11],m.shade);
    box(desk,[0,.67,.94],[.79,.14,.69],fabric,.052);
    for(const x of [-.28,.28])for(const z of [.69,1.20])box(desk,[x,.34,z],[.07,.66,.07],m.wood);
    box(desk,[0,1.09,1.24],[.77,.75,.097],m.wood,.045);
    return bulb.getWorldPosition(new T.Vector3());
}

export function fittedKitchen(room:T.Group,style:number,m:Finishes){
    const kitchen=room;
    box(kitchen,[0,.53,0],[3.60,.91,.98],m.cabinet[style],.036);
    for(const x of [-1.77,1.77])box(kitchen,[x,1.08,0],[.07,.36,1.0],m.cabinet[style],.012);
    const counter=new T.Shape();
    counter.moveTo(-1.845,-.555);counter.lineTo(1.845,-.555);counter.lineTo(1.845,.555);counter.lineTo(-1.845,.555);counter.closePath();
    const opening=new T.Path();opening.absellipse(-.75,0,.50,.315,0,Math.PI*2,true,0);counter.holes.push(opening);
    const slab=new T.ExtrudeGeometry(counter,{depth:.11,bevelEnabled:true,bevelSize:.011,bevelThickness:.012,bevelSegments:2,curveSegments:24});
    slab.rotateX(-Math.PI/2);metricUvs(slab,2.1);mesh(kitchen,slab,m.stone,[0,1.235,0]);
    for(let i=0;i<4;i++){
      const x=-1.34+i*.89;
      box(kitchen,[x,.68,.518],[.84,1.02,.044],m.cabinet[style],.019);
      box(kitchen,[x,1.08,.551],[.31,.043,.05],m.steel,.009);
    }
    const bowl=new T.LatheGeometry([[1.03,.002],[1,.012],[.96,.003],[.87,-.19],[.76,-.22],[.12,-.24]].map(([r,h])=>new T.Vector2(r,h)),40);
    mesh(kitchen,bowl,m.steel,[-.75,1.36,0]).scale.set(.50,1,.315);
    mesh(kitchen,new T.CylinderGeometry(.060,.060,.015,20),m.iron,[-.75,1.115,0]);
    for(let i=-1;i<=1;i++)box(kitchen,[-.75+i*.027,1.128,0],[.006,.006,.077],m.steel);
    line(kitchen,[[-.89,1.36,-.41],[-.89,1.61,-.41],[-.89,1.72,-.34],[-.89,1.73,-.17],[-.89,1.66,-.12]],.026,m.steel);
    box(kitchen,[.98,1.382,0],[1.04,.029,.76],m.iron,.03);
    for(const x of [.73,1.21])mesh(kitchen,new T.TorusGeometry(.145,.014,5,18),m.steel,[x,1.406,0]).rotation.x=-Math.PI/2;
    mesh(kitchen,new T.LatheGeometry([[.13,0],[.16,.055],[.13,.24],[.09,.28]].map(([x,y])=>new T.Vector2(x,y)),14),m.steel,[.73,1.41,0]);
    beam(kitchen,[.64,1.64,0],[.82,1.66,0],.022,m.iron,.022,8);
    const fridge=group(room,[-2.54,0,-.02]);
    box(fridge,[0,1.21,0],[1.16,2.40,1.12],m.paper,.065);
    for(const [height,y] of [[1.34,1.67],[.78,.51]])box(fridge,[0,y,.577],[1.07,height,.075],m.steel,.034);
    box(fridge,[-.40,1.47,.64],[.046,.47,.058],m.iron,.014);
    box(fridge,[.20,1.79,.621],[.26,.30,.014],m.paper,0,false);
    ball(fridge,[.19,1.91,.632],[.029,.029,.014],m.terracotta);
    for(let i=0;i<4;i++)box(fridge,[.185,1.85-.038*i,.632],[.16-i*.016,.007,.004],m.iron);
    for(let i=0;i<4;i++)box(fridge,[0,.094+.019*i,.566],[.70,.006,.009],m.iron);
}
