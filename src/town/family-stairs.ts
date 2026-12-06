import * as T from "three";
import {box,group,mesh} from "./kit";
import type {paintedFinishes} from "./painted-surfaces";

import {furnitureBounds,stairLayout,storeyRise,levelHeight} from "./room-walk";

type Finishes=ReturnType<typeof paintedFinishes>;

// All coordinates below are in the house frame. The same flight locates its opening and landing.
export function familyStair(lower:T.Group,upper:T.Group,w:number,d:number,style:number,s:Finishes){
  const {width,run,x,z}=stairLayout(w,d,style);
  const rise=storeyRise,count=18,half=run/2;
  const yaw=style===1?Math.PI/2:0,inner=style===2?-1:style===1?-1:1;
  const hx=(style===1?run:width)/2+.05,hz=(style===1?width:run)/2+.05;
  const edgeX=w/2-.13,edgeZ=d/2-.12, floor=s.floors[style===2?1:0];
  function slab(x0:number,x1:number,z0:number,z1:number){
    if(x1-x0<.01||z1-z0<.01)return;
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    box(upper,[cx,4.85,cz],[x1-x0,.23,z1-z0],floor);
    box(upper,[cx,4.725,cz],[x1-x0,.023,z1-z0],s.walls[style]);
  }
  slab(-edgeX,x-hx,-edgeZ,edgeZ);slab(x+hx,edgeX,-edgeZ,edgeZ);
  slab(x-hx,x+hx,-edgeZ,z-hz);slab(x-hx,x+hx,z+hz,edgeZ);
  const root=group(lower,[x,levelHeight,z],yaw), guard=group(upper,[x,levelHeight+rise,z],yaw);
  const step=run/count,dy=rise/count;
  // Closed sawtooth carcass. Its side is a continuous joinery panel down to the floor.
  const side=new T.Shape().moveTo(half,0).lineTo(half,dy);
  for(let i=0;i<count;i++){const zz=half-step*(i+1);side.lineTo(zz,dy*(i+1));if(i<count-1)side.lineTo(zz,dy*(i+2));}
  side.lineTo(-half,0);side.closePath();
  const carcass=new T.ExtrudeGeometry(side,{depth:width-.08,bevelEnabled:false});carcass.rotateY(-Math.PI/2);
  mesh(root,carcass,s.wood,[(width-.08)/2,0,0]);
  for(let i=0;i<count;i++){
    const zz=half-(i+.5)*step,y=(i+1)*dy;
    box(root,[0,y-.028,zz+.015],[width,.056,step+.036],s.walnut,.017);
    box(root,[0,y-dy*.53,zz+step*.5+.004],[width-.07,dy-.057,.017],s.wood);
  }
  for(const side of [-1,1]){
    const cheek=box(root,[side*(width/2-.005),rise/2-.010,0],[.082,.20,Math.hypot(run,rise)-.04],s.walnut,.018);
    cheek.rotation.x=Math.atan2(rise,run);
  }
  const rail=inner*(width/2-.045),usable=run-step,low=.97+dy,high=.97+rise;
  for(let i=0;i<=9;i++){
    const j=Math.min(i*2,count-1),zz=half-(j+.5)*step;
    box(root,[rail,(j+1)*dy+.47,zz],[i===0||i===9?.103:.059,.94,.084],s.walnut,.012);
  }
  const hand=box(root,[rail,(low+high)/2,0],[.116,.115,Math.hypot(usable,high-low)+.17],s.walnut,.033);
  hand.rotation.x=Math.atan2(high-low,usable);
  // Land the guard on the slab outside the opening, independently of the flight handrail.
  const landingRail=inner*(width/2+.13), endRail=half+.14;
  const span=endRail+half,mid=(endRail-half)/2;
  for(let i=0;i<=8;i++)box(guard,[landingRail,.49,-half+span*i/8],[.075,.98,.085],s.wood,.013);
  box(guard,[landingRail,1,mid],[.125,.11,span+.10],s.walnut,.026);
  box(guard,[landingRail,.044,mid],[.13,.088,span+.10],s.walnut,.014);
  const outer=-inner*(width/2-.06);
  box(guard,[(landingRail+outer)/2,1,endRail],[Math.abs(landingRail-outer),.11,.11],s.walnut,.023);
  box(guard,[outer,.49,endRail],[.083,.98,.083],s.wood,.012);
  // Sliding under-stair storage occupies the tall end, below the sloping handrail.
  for(let i=0;i<3;i++){
    const zz=-half+.51+i*.79,h=1.71-i*.17;
    box(root,[inner*(width/2-.024),h/2+.09,zz],[.057,h,.74],s.walnut,.016);
    box(root,[inner*(width/2+.011),h/2+.09,zz],[.023,h-.12,.64],s.wood,.012);
    box(root,[inner*(width/2+.036),h*.65,zz+.21],[.047,.16,.032],s.walnut,.009);
  }
  return furnitureBounds(guard,levelHeight+rise);
}
