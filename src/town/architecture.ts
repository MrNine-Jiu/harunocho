import * as T from "three";
import {bounds,furnitureBounds,stairLayout,levelHeight,storeyRise} from "./room-walk";
import { ball, batch, beam, box, group, line, mesh, metricUvs, paint, surface, type Spot, type V } from "./kit";
import { DRIP_POINTS, makeStore, printed } from "./rain-store";
import { SHRINE } from "./site";
import { CARPORT, DOOR_OFFSET, frontWalk, HOUSES } from "./plots";
import { exteriorFinish, finishExterior, houseMetalwork, roofSheet } from "./house-finish";
import {familyStair} from "./family-stairs";
import {artPrints,familyHomes} from "./family-homes";
import {paintedFinishes} from "./painted-surfaces";
import {hangingLamp,practicalLights} from "./practical-lights";
import {shrinePaper,shojiPanel,shrineCraft} from "./shrine-craft";
import { makeKeiVan } from "./vehicle";
import { interiorSurfaces } from "./interior-surfaces";
import { homeTrim, roomPlant, shrineJoinery } from "./joinery";
import { placeAltarVases } from "./altar-vases";
import type { Building } from "./interiors";

type Motion = { open: boolean; value: number; apply: (value:number)=>void };
type Opening = { x:number; y:number; w:number; h:number };

// Keep physical holes in the facade. Open windows reveal furnished rooms from both sides.
function wall(parent:T.Object3D, width:number, height:number, openings:Opening[], material:T.Material,lining?:T.Material) {
  const ys = [...new Set([0, height, ...openings.flatMap(o=>[o.y,o.y+o.h])])].sort((a,b)=>a-b);
  for(let row=0;row<ys.length-1;row++) {
    const lo=ys[row], hi=ys[row+1];
    const cuts=openings.filter(o=>o.y < hi-.001 && o.y+o.h > lo+.001).sort((a,b)=>a.x-b.x);
    let left=-width/2;
    const block=(right:number)=>{
      if(right-left<=.001)return;
      const block=box(parent,[(left+right)/2,(lo+hi)/2,0],[right-left,hi-lo,.23],material);
      if(lining){
        const {position,uv}=block.geometry.attributes;
        if(material.userData.panelWidth)for(let j=0;j<uv.count;j++)uv.setXY(j,(position.getX(j)+block.position.x)/material.userData.panelWidth,(position.getY(j)+block.position.y)/material.userData.panelHeight);
        const inner=mesh(parent,new T.PlaneGeometry(right-left,hi-lo),lining,[block.position.x,block.position.y,-.12],false);
        inner.rotation.y=Math.PI;
        if(lining.userData.tileMeters)metricUvs(inner.geometry,lining.userData.tileMeters,[-block.position.x,block.position.y,0]);
      }
    };
    for(const cut of cuts){block(cut.x-cut.w/2);left=cut.x+cut.w/2;}
    block(width/2);
  }
}

export function makeArchitecture(scene:T.Scene) {
  const layer=()=>group(scene,[0,0,0]);
  const layers={base:layer(),interiors:layer(),upperRooms:layer(),walls:layer(),roofs:layer(),details:layer()};
  const moving=layer();
  const buildings:Building[]=[];
  const spots:Spot[]=[], eaves:V[]=[];
  const motions=new Map<string,Motion>();
  const glassPanes:{center:V;width:number;height:number;yaw:number}[]=[];
  const rig=practicalLights(scene);
  const pick=new T.MeshBasicMaterial({visible:false});
  const ivory=surface("#e9d8ba","plaster"), ink=paint("#43444a",.65), slate=paint("#555768",.58,.16);
  const cap=paint("#737788",.53,.14), cedar=surface("#9b704e","wood"), darkWood=surface("#635045","wood");
  const cypress=surface("#c79c72","wood"), oak=surface("#bb9775","wood"), travertine=surface("#b7ac9a","gravel");
  const brass=paint("#b6a172",.42,.38), moss=paint("#738665");
  const scans=interiorSurfaces(), ceramic=scans.porcelain, paintwork=paintedFinishes(), print=artPrints();
  scans.natural.side=T.DoubleSide;
  const glass=new T.MeshStandardMaterial({color:"#b8d5d7",opacity:.14,transparent:true,depthWrite:false,metalness:.12,roughness:.19,side:T.DoubleSide});
  const bulb=new T.MeshStandardMaterial({color:"#ffe3ab",emissive:"#ffad66",emissiveIntensity:.75});
  const screens=shrinePaper();
  const cloth=[paint("#d5cdbd"),paint("#aaaebc"),paint("#d9c5b6")];
  function register(id:string,label:string,hit:T.Object3D,visuals:T.Object3D[],apply:(amount:number)=>void){
    hit.updateWorldMatrix(true,false);
    const state:Motion={open:false,value:0,apply};
    motions.set(id,state);
    spots.push({id,label,hit,visuals,point:hit.getWorldPosition(new T.Vector3()),use:()=>{
      state.open=!state.open;
      return label+(state.open?"已打开":"已关闭");
    }});
  }
  function frame(face:T.Object3D,w:number,h:number){
    for(const x of [-w/2,w/2]) box(face,[x,h/2,0],[.12,h+.14,.21],darkWood,.018);
    for(const y of [0,h]) box(face,[0,y,0],[w+.14,.13,.22],darkWood,.02);
  }
  const plant=roomPlant(ceramic,moss);
  const furnish=familyHomes(paintwork,scans,print,plant,source=>rig.readingLight(layers.upperRooms,source)),metalwork=houseMetalwork();
  function domesticRoom(node:T.Group,storey:number,style:number,w:number,d:number,ceilingY:number,ceilingOwner:T.Group){
    const y=levelHeight+storey*storeyRise,room=group(node,[0,y,0]);
    homeTrim(room,w,d,!!storey,paintwork);
    const furniture=group(room,[0,0,0]);
    furnish(furniture,w,d,!!storey,style);
    const positions=[[[-1.20,-.49],[-.30,.05]],[[-1.79,-.60],[-1.82,.66]],[[-1.48,-.49],[.49,-1.76]]];
    const [x,z]=positions[style][storey],owner=group(room,[0,0,0]);
    const light=hangingLamp(owner,x,z,ceilingY-y,style,paintwork);
    ceilingOwner.attach(owner);
    rig.pendant(storey?layers.roofs:layers.upperRooms,light,"house-"+style,storey+1,["#ffe1af","#ffe9c4","#ffdb9e"][style],27);
    return furnitureBounds(furniture,y);
  }
  const homeColors=[ivory,surface("#94a4af","plaster"),surface("#d5c4a3","plaster")];
  const cladding=[0,1,2].map(exteriorFinish),sheet=roofSheet();
  HOUSES.forEach((house,index)=>{
    const {x,z,width:w,depth:d}=house,h=[8.98,9.60,8.68][index];
    const y0=.49,front=z+d/2,material=homeColors[index];
    const basement=group(layers.base,[x,0,z]),inside=group(layers.interiors,[x,0,z]),shell=group(layers.walls,[x,y0,z]);
    const roof=group(layers.roofs,[x,y0+h,z]),trim=group(layers.details,[x,0,z]);
    const fittings=group(layers.details,[0,0,0]), sliding=group(moving,[0,0,0]);
    box(basement,[0,.29,0],[w+.34,.56,d+.43],travertine,.07);
    const upstairs=group(layers.upperRooms,[x,0,z]);
    const paperWall=paintwork.walls[index];
    box(inside,[0,.51,0],[w-.19,.15,d-.14],index===1?paintwork.tiles[2]:paintwork.floors[index===2?1:0],.025);
    if(index===1){
      const nx=12,nz=10,dx=(w-.29)/nx,dz=(d-.27)/nz;
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)box(inside,[(i+.5-nx/2)*dx,.587,(j+.5-nz/2)*dz],[dx-.014,.016,dz-.014],paintwork.tiles[(i===1||j===1)?2:(i+j)%2],.007,false);
    }
    const upperGuard=familyStair(inside,upstairs,w,d,index,paintwork);
    const obstacles=[domesticRoom(inside,0,index,w,d,4.815,upstairs),domesticRoom(upstairs,1,index,w,d,y0+h-.07,roof)];
    obstacles[1].push(...upperGuard);
    const stair=stairLayout(w,d,index);
    box(roof,[0,-.02,0],[w-.12,.10,d-.12],paperWall);
    finishExterior(trim,roof,w,d,h,index,metalwork);
    const entry:Opening={x:DOOR_OFFSET,y:0,w:1.74,h:3.07};
    const south:Opening[]=[entry,{x:-2.38,y:1.04,w:3.48,h:2.30},{x:-2.14,y:5.11,w:3.88,h:2.14}];
    const east:Opening[]=[{x:-1.24,y:1.10,w:3.03,h:1.89},{x:.18,y:5.22,w:index===0?5.26:3.41,h:2.05}];
    wall(group(shell,[0,0,d/2]),w,h,south,cladding[index],paperWall);wall(group(shell,[w/2,0,0],Math.PI/2),d,h,east,cladding[index],paperWall);
    const north:Opening={x:-1.85,y:1.12,w:2.75,h:1.77},west:Opening={x:1.1,y:5.2,w:2.79,h:1.95};
    wall(group(shell,[0,0,-d/2],Math.PI),w,h,[north],cladding[index],paperWall);
    wall(group(shell,[-w/2,0,0],-Math.PI/2),d,h,[west],cladding[index],paperWall);
    for(const side of [-1,1]){
      box(shell,[side*w/2,h/2,d/2],[.18,h,.20],material,.025);
      box(shell,[side*w/2,h/2,-d/2],[.18,h,.20],material,.025);
    }
    const window=(o:Opening,yaw:number,id:string)=>{
      const nx=Math.sin(yaw), nz=Math.cos(yaw);
      const wx=x+o.x*nz+nx*(w/2+.13), wz=z-o.x*nx+nz*(d/2+.13);
      const fixed=group(fittings,[wx,y0+o.y,wz],yaw);
      const runner=group(sliding,[wx,y0+o.y,wz],yaw);
      frame(fixed,o.w,o.h);
      box(fixed,[0,-.13,.03],[o.w+.38,.15,.47],travertine,.023);
      mesh(fixed,new T.PlaneGeometry(o.w+.24,.38),metalwork.runoff,[0,-.389,.012],false);
      box(fixed,[0,-.20,.255],[o.w+.31,.035,.05],metalwork.metal,.008);
      for(const sign of [-1,1]){
        const own=sign===-1?runner:fixed;
        const leaf=group(own,[sign*o.w*.25,0,sign*.049]);
        box(leaf,[0,o.h/2,0],[o.w*.49,o.h-.11,.031],glass,0,false);
        for(const dx of [-o.w*.25,o.w*.25])box(leaf,[dx,o.h/2,0],[.066,o.h,.085],ink,.015);
        for(const y of [.055,o.h-.055])box(leaf,[0,y,0],[o.w*.49,.11,.094],ink,.015);
        const curtain=group(fixed,[sign*o.w*.42,.09,-.21]);
        for(let j=0;j<4;j++)box(curtain,[j*.053*sign,o.h*.48,.043*Math.sin(j*1.7)],[.081,o.h*.93,.04],cloth[index],.02);
      }
      if(o.y<2){
        const byKitchen=index===2?o===north:o===east[0];
        box(fixed,[0,-.09,-.24],[o.w+.06,.08,.37],paintwork.wood,.014);
        plant(fixed,byKitchen?-o.w*.34:o.w*.29,-.05,-.30,byKitchen?.57:.65);
      }
      const hit=box(fixed,[0,o.h/2,.12],[o.w+.05,o.h,.16],pick,0,false);
      const from=runner.position.clone(), offset=new T.Vector3(o.w*.45,0,0).applyAxisAngle(new T.Vector3(0,1,0),yaw);
      sliding.attach(hit); batch(fixed); batch(runner);
      register(id,'住宅'+(index+1)+'窗户',hit,[fixed,runner],a=>runner.position.copy(from).addScaledVector(offset,a));
      glassPanes.push({center:[wx+nx*.10,y0+o.y+o.h/2,wz+nz*.10],width:o.w*.83,height:o.h*.89,yaw});
    };
    window(south[1],0,'ground-window-'+index);window(south[2],0,'window-'+index);
    window(east[0],Math.PI/2,'side-lower-'+index);window(east[1],Math.PI/2,'side-window-'+index);
    window(north,Math.PI,'north-window-'+index);window(west,-Math.PI/2,'west-window-'+index);
    const door=group(sliding,[x+entry.x-entry.w/2,y0,front+.13]);
    const panel=group(door,[entry.w/2,0,0]);
    box(panel,[0,1.53,0],[entry.w-.05,3.06,.12],darkWood,.045);
    for(const dx of [-.55,-.18,.18,.55])box(panel,[dx,1.49,.075],[.30,2.73,.035],cedar,.023);
    box(panel,[.39,2.15,.106],[.42,.89,.025],glass);
    box(panel,[.66,1.39,.15],[.078,.55,.087],brass,.025);
    const jamb=group(fittings,[x+entry.x,y0,front+.14]);frame(jamb,entry.w,entry.h);
    const doorHit=box(jamb,[0,1.52,.21],[entry.w,3.05,.20],pick,0,false);
    sliding.attach(doorHit); batch(jamb); batch(panel);
    register('home-'+index,'住宅'+(index+1)+'入口',doorHit,[jamb,door],a=>door.rotation.y=a*1.46);
    box(trim,[entry.x,.20,d/2+.62],[2.52,.39,1.14],travertine,.045);
    box(trim,[entry.x,3.88,d/2+.39],[2.67,.19,1.25],slate,.041);
    box(trim,[entry.x-1.21,2.43,d/2+.16],[.20,.44,.20],bulb,.045);
    box(trim,[entry.x+1.26,1.65,d/2+.17],[.41,.59,.17],ink,.033);
    for(const sz of [-1,1]){
      const gx=-w/2-.13;
      beam(trim,[gx,.22,d*.42*sz],[gx,h+.56,d*.42*sz],.083,slate);
      line(trim,[[gx,.42,d*.42*sz],[gx-.15,.25,d*.42*sz],[gx-.3,.23,d*.42*sz]],.083,slate);
    }
    const walkLeft=frontWalk(house).left;
    for(let i=0;i<7;i++) {
      const wx=i*(w+1)/7-(w+1)/2;
      // The paved route turns towards the street along this facade.
      // Keep even the cap of the last garden block outside its full width.
      if(x+wx+1.39/2>walkLeft-.20) continue;
      box(basement,[wx,.40,d/2+1.11],[1.32,.70,.25],travertine,.038);
      box(basement,[wx,.82,d/2+1.11],[1.39,.14,.33],ivory,.027);
    }
    if(index===1){
      box(roof,[0,.14,0],[w+.64,.32,d+.69],sheet,.075);
      for(let i=0;i<=12;i++)box(roof,[-w/2+(w/12)*i,.33,0],[.074,.12,d+.64],cap,.02);
      for(const side of [-1,1]){
        box(roof,[side*w*.51,.26,0],[.15,.25,d+.76],cap,.021);
        box(roof,[0,.26,side*d*.52],[w+.74,.25,.17],cap,.021);
      }
    }else{
      const span=w/2+.58,rise=index===0?2.86:2.29,slope=Math.atan2(rise,span),len=Math.hypot(span,rise);
      for(const side of [-1,1]){
        const plane=group(roof,[side*span/2,rise/2,0]);plane.rotation.z=-side*slope;
        box(plane,[0,0,0],[len+.11,.24,d+1.16],sheet,.038);
        for(let i=0;i<=13;i++){
          const rz=-(d+.99)/2+(d+.99)*i/13;
          box(plane,[0,.153,rz],[len,.105,.066],cap,.021);
        }
        for(const sz of [-1,1]) box(plane,[0,-.058,sz*(d/2+.58)],[len+.15,.20,.15],ink,.025);
      }
      for(const side of [-1,1]){
        const triangle=new T.Shape().moveTo(-w/2,0).lineTo(w/2,0).lineTo(0,rise-.08).closePath();
        const gable=mesh(roof,new T.ShapeGeometry(triangle),material,[0,0,side*d/2]);if(side===-1)gable.rotation.y=Math.PI;
        box(roof,[0,.79,side*(d/2+.018)],[.39,.58,.052],ink,.025);
      }
      beam(roof,[0,rise+.12,-d/2-.62],[0,rise+.12,d/2+.62],.13,ink,.13,12);
    }
    if(index===0){
      const side=group(trim,[w/2,4.91,-.18],Math.PI/2);
      box(side,[0,0,.70],[5.76,.37,1.55],material,.07);
      box(side,[0,.76,1.41],[5.68,1.25,.047],glass);
      for(const dx of [-2.8,-.94,.94,2.8])box(side,[dx,.77,1.43],[.105,1.43,.11],ink,.021);
      for(const y of [.19,1.49]) box(side,[0,y,1.43],[5.78,.09,.12],ink,.021);
      for(const dx of [-2.81,2.81])box(side,[dx,1.49,.76],[.10,.09,1.40],ink,.014);
      plant(side,1.89,.24,.71,1.02);
    }
    eaves.push([x-w/2,h+.48,z+d/2+.51],[x+w/2,h+.48,z+d/2+.51]);
    for(const part of [basement,inside,upstairs,shell,trim,roof]) batch(part);
    buildings.push({id:"house-"+index,center:new T.Vector3(x,0,z),width:w,floors:2,roof,
      walk:{bounds:bounds(x,z,w-.36,d-.36),base:levelHeight,obstacles,stair:{...stair,x:x+stair.x,z:z+stair.z}},
      shell:[shell,trim,fittings,sliding],parts:[basement,inside,upstairs,shell,roof,trim,fittings,sliding]});
  });
  // The curved temple roof is built from continuous ridged tiles on a swept profile.
  const hx=SHRINE.x,hz=-22.6;
  const fore=group(layers.base,[hx,0,hz]), shrine=group(layers.walls,[hx,0,hz]);
  const chamber=group(layers.interiors,[hx,0,hz]), crown=group(layers.roofs,[hx,0,hz]);
  const veranda=group(layers.details,[hx,0,hz]);
  const shrineStone=[travertine,surface("#ab9d8d","gravel"),surface("#c3b8a7","gravel")];
  box(fore,[0,.73,-.15],[15.87,1.44,11.58],shrineStone[1],.104);
  for(let row=0;row<2;row++)for(let i=0;i<11;i++){
    const x=-7.15+i*1.42;
    box(fore,[x,.39+.68*row,5.66],[1.37,.61,.22],shrineStone[(i*7+row)%3],.067);
  }
  for(let i=0;i<7;i++) {
    const h=(i+1)*.205;
    box(fore,[0,h/2,8.44-i*.48],[6.5,h,.65],shrineStone[i%3],.043);
    box(fore,[0,h+.021,8.72-i*.48],[6.54,.06,.088],shrineStone[(i+2)%3],.02);
  }
  box(fore,[0,1.53,.15],[15.36,.31,11.23],cedar,.04);
  for(let i=0;i<28;i++)box(fore,[-7.36+i*.548,1.70,.15],[.525,.068,11.13],i%3===0?cypress:cedar,.008);
  const sw=13.38,sd=8.44,sy=1.73,sh=4.61;
  box(shrine,[0,sy+sh/2,-sd/2],[sw,sh,.21],darkWood);
  for(const side of [-1,1]){
    const flank=group(shrine,[side*sw/2,sy,0],side*Math.PI/2);
    wall(flank,sd,sh,[{x:0,y:1.22,w:4.64,h:2.29}],cedar);
    for(const dx of [-1.16,1.16])shojiPanel(flank,dx,1.22,0,2.32,2.29,0,screens,paintwork);
    for(let i=0;i<7;i++) box(shrine,[side*(sw/2+.13),sy+sh/2,-sd/2+i*sd/6],[.22,sh+.19,.16],darkWood,.025);
  }
  const shrineFace=group(shrine,[0,sy,sd/2]);
  wall(shrineFace,sw,sh,[{x:0,y:0,w:3.39,h:3.65},{x:-4.55,y:1.07,w:2.55,h:2.22},{x:4.55,y:1.07,w:2.55,h:2.22}],cedar,paintwork.walls[0]);
  for(const x of [-4.55,4.55]){
    shojiPanel(shrineFace,x,1.07,.03,2.55,2.22,0,screens,paintwork);
  }
  for(const x of [-6.73,-2.20,2.20,6.73]){
    beam(shrine,[x,1.65,4.37],[x,6.75,4.37],.21,darkWood,.20,12);
    box(shrine,[x,6.23,4.37],[.69,.29,.70],cypress,.057);
  }
  const shrineEntry=group(moving,[hx,sy,hz+sd/2+.12]);
  const shrinePanels=[-1,1].map(side=>{
    const panel=group(shrineEntry,[side*.84,0,0]);
    box(panel,[0,1.79,0],[1.65,3.55,.12],darkWood,.041);
    for(let i=0;i<5;i++)box(panel,[-.66+i*.33,1.75,.089],[.246,3.20,.063],cedar,.016);
    box(panel,[side*.58,1.44,.16],[.09,.39,.085],brass,.024);
    for(const xx of [-.74,.74])box(panel,[xx,1.77,-.088],[.103,3.42,.07],paintwork.walnut,.012);
    for(const yy of [.28,1.16,2.81,3.40])box(panel,[0,yy,-.092],[1.55,.09,.071],paintwork.wood,.013);
    return {panel,side};
  });
  register('shrine-door','社殿格门',box(shrineEntry,[0,1.78,.23],[3.37,3.53,.17],pick,0,false),shrinePanels.map(p=>p.panel),a=>{
    shrinePanels.forEach(({panel,side})=>{panel.position.x=side*(.84+a*1.50);});
  });
  box(chamber,[0,1.88,-.3],[8.82,.22,5.51],oak,.04);
  for(let i=0;i<6;i++)box(chamber,[-3.43+i*1.40,2.01,-.12],[1.34,.055,3.33],scans.rush,.014);
  box(chamber,[0,2.75,-2.27],[4.39,1.52,1.11],darkWood,.052);
  box(chamber,[0,3.56,-2.27],[4.65,.17,1.27],cypress,.047);
  for(const x of [-3.43,-2.03,-.63,.77,2.17,3.57])for(const s of [-1,1])
    box(chamber,[x+s*.644,2.043,-.12],[.039,.009,3.31],darkWood,0,false);
  const altar=group(chamber,[0,3.56+.17/2,-2.27]);
  box(altar,[0,.085,-.28],[.95,.17,.60],cedar,.034);
  box(altar,[0,.37,-.30],[.20,.44,.19],brass,.035);
  mesh(altar,new T.CylinderGeometry(.40,.40,.062,36).rotateX(Math.PI/2),metalwork.zinc,[0,.76,-.29]);
  mesh(altar,new T.TorusGeometry(.40,.025,8,36),brass,[0,.76,-.248]);
  shrineCraft(chamber,altar,paintwork,scans,print);
  placeAltarVases(altar,scans);
  for(const x of [-2.46,2.46]){
    beam(veranda,[x,5.89,4.73],[x,5.38,4.73],.031,brass);
    box(veranda,[x,5.14,4.73],[.33,.56,.32],bulb,.044);
    for(const y of [4.86,5.41])box(veranda,[x,y,4.73],[.47,.096,.43],darkWood,.032);
    for(const dx of [-.16,.16])for(const dz of [-.15,.15])box(veranda,[x+dx,5.14,4.73+dz],[.042,.52,.042],brass,.008);
  }
  for(const side of [-1,1]) {
    for(const z of [-4.6,-1.5,1.5,4.7]) box(veranda,[side*7.40,2.43,z],[.19,1.52,.23],cedar,.029);
    for(const y of [2.20,2.99]) box(veranda,[side*7.40,y,.04],[.16,.14,9.62],cypress,.03);
    for(const x of [4.01,5.64,7.40])box(veranda,[side*x,2.38,5.42],[.21,1.43,.20],cedar,.033);
    for(const y of [2.20,2.99])box(veranda,[side*5.69,y,5.42],[3.66,.14,.19],cypress,.025);
  }
  const roofTop=(x:number,z:number,w:number,d:number,eave:number,rise:number)=>{
    const t=Math.abs(x)/w;
    return eave+rise*(1-Math.pow(t,.79))+.72*Math.pow(t,4)+.47*Math.pow(t,2.3)*Math.pow(Math.abs(z)/d,3);
  };
  // Roof brick courses follow the concave profile and lift gently at the four corner hips.
  function templeRoof(w:number,d:number,eave:number,rise:number,zMid:number,small:boolean) {
    const pos:number[]=[],uv:number[]=[];
    for(const side of [-1,1]){
      const point=(u:number,v:number):V=>[side*w*u,roofTop(w*u,d*v,w,d,eave,rise),d*v+zMid];
      for(let i=0;i<16;i++)for(let j=0;j<8;j++) {
        const u=i/16,v=-1+j/4;
        const corners=[[u,v],[u+1/16,v],[u,v+.25],[u+1/16,v],[u+1/16,v+.25],[u,v+.25]];
        // Mirroring the roof slope also reverses its triangle winding.
        for(const [a,b] of side<0?corners:corners.reverse()){
          pos.push(...point(a,b));uv.push(a,b);
        }
      }
      const levels=small?5:10;
      for(let i=1;i<=levels;i++){
        const x=i/levels;
        const path=Array.from({length:7},(_,j)=>point(x,-1+j/3));
        line(crown,path,small?.047:.066,i%3===0?cap:slate);
      }
      for(let i=0;i<=(small?12:28);i++){
        const z=-1+i*2/(small?12:28);
        const nodes=Array.from({length:7},(_,n)=>point(n/6,z));
        line(crown,nodes,small?.051:.073,i%4===0?cap:slate);
      }
      for(const z of [-1,1]){
        const edge=Array.from({length:11},(_,j)=>point(j/10,z));
        for(const [drop,radius,tone] of [[-.31,.16,darkWood],[-.14,.12,cypress],[.02,.103,slate]] as const){
          line(crown,edge.map(([x,y,z]):V=>[x,y+drop,z]),small?radius*.67:radius,tone);
        }
      }
      for(let k=0;k<12;k++) {
        const z=-d+k*2*d/11+zMid,y=roofTop(w,z-zMid,w,d,eave,rise);
        box(crown,[side*(w-.40),y-.27,z],[.87,.20,.19],cypress,.028);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    const tile=paint(small?"#57565d":"#575966",.68,.09);tile.side=T.DoubleSide;
    mesh(crown,geo,tile,[0,0,0]);
    beam(crown,[0,eave+rise+.13,zMid-d-.09],[0,eave+rise+.13,zMid+d+.09],small?.17:.25,cap,small?.17:.25,16);
    for(const s of [-1,1]){
      const z=zMid+s*d;
      const radius=small?.21:.37;
      mesh(crown,new T.TorusGeometry(radius,.076,8,20),slate,[0,eave+rise+.29,z]);
      ball(crown,[0,eave+rise+.30,z],[radius*.53,radius*.53,.12],cap);
    }
    const frontZ=zMid+d-.23;
    const face=new T.Shape().moveTo(-w+.51,eave+.43);
    for(let i=1;i<=20;i++){
      const x=(-w+.51)+(w-.51)*2*i/20;
      face.lineTo(x,roofTop(x,d*.86,w,d,eave,rise)-.19);
    }
    face.closePath();
    const fascia=mesh(crown,new T.ShapeGeometry(face),cedar,[0,0,frontZ]);
    fascia.material.side=T.DoubleSide;
    for(const x of [-w*.56,0,w*.56]){
      const y=roofTop(x,d*.83,w,d,eave,rise)-.27;
      if(y>eave+.45)box(crown,[x,(y+eave+.40)/2,frontZ+.04],[.16,y-eave-.40,.14],cypress,.023);
    }
  }
  templeRoof(8.24,5.27,6.12,3.93,-.17,false);
  templeRoof(3.93,1.03,5.88,1.50,4.80,true);
  // Close the attic on the actual rear wall line. The eaves project past it.
  const rearZ=-sd/2, wallTop=sy+sh;
  const underside=(x:number,z:number)=>roofTop(x,z+.17,8.24,5.27,6.12,3.93)-.04;
  const gable=new T.Shape().moveTo(-sw/2,wallTop-.025).lineTo(sw/2,wallTop-.025);
  for(let i=0;i<=32;i++){
    const x=sw*(.5-i/32);
    gable.lineTo(x,underside(x,rearZ));
  }
  gable.closePath();
  mesh(crown,new T.ExtrudeGeometry(gable,{depth:.16,bevelEnabled:false}),cedar,[0,0,rearZ-.10]);
  box(crown,[0,wallTop+.09,rearZ-.16],[sw+.12,.20,.15],darkWood);
  for(const x of [-4.7,-2.4,0,2.4,4.7]){
    const h=underside(x,rearZ)-wallTop;
    box(crown,[x,wallTop+h/2,rearZ-.14],[.135,h,.12],darkWood);
  }
  for(const side of [-1,1]){
    const x=side*sw/2;
    for(let j=0;j<8;j++) {
      const z=-sd/2+(j+.5)*sd/8;
      const h=underside(x,z)-wallTop+.045;
      box(crown,[x,wallTop+h/2-.025,z],[.17,h,sd/8],cedar);
    }
  }
  shrineJoinery(chamber,crown,scans,screens,source=>rig.lantern(layers.interiors,source));
  const offering=group(veranda,[0,1.74,4.92]);
  box(offering,[0,.53,0],[2.85,1.06,.91],darkWood,.065);
  for(let i=0;i<11;i++)box(offering,[-1.31+i*.26,1.10,0],[.14,.095,.91],cypress,.022);
  for(let i=0;i<7;i++)box(offering,[-1.17+i*.391,.54,.49],[.24,.79,.08],cedar,.025);
  line(veranda,[[-1.60,5.89,4.74],[0,5.43,4.86],[1.60,5.89,4.74]],.105,brass);
  for(const x of [-.96,-.31,.34,1.01]){
    const streamer=group(veranda,[x,5.41+Math.abs(x)*.19,4.87]);
    box(streamer,[0,-.20,0],[.15,.38,.036],ceramic).rotation.z=.32;
    box(streamer,[.05,-.42,0],[.15,.26,.036],ceramic).rotation.z=-.29;
  }
  for(const sign of [-1,1])eaves.push([hx+sign*8.24,7.12,hz+4.85]);

  const port=group(layers.details,[CARPORT.x,.03,CARPORT.z],Math.PI/2);
  box(port,[0,.11,.02],[5.14,.17,6.64],travertine,.052);
  for(const x of [-2.37,2.37])for(const z of [-3.05,3.03])box(port,[x,1.70,z],[.12,3.32,.13],slate,.03);
  const poly=new T.MeshStandardMaterial({color:"#abc7cf",opacity:.24,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.28});
  const canopyY=(x:number)=>3.52+.40*(1-(x/2.59)**2);
  for(let i=0;i<6;i++){
    const x=-2.59+(i+.5)*5.18/6, panel=box(port,[x,canopyY(x),0],[.89,.053,6.66],poly,0,false);
    panel.rotation.z=Math.atan(-.8*x/(2.59**2));
  }
  for(let j=0;j<5;j++){
    const z=-3.30+j*1.65;
    line(port,[-2.58,-1.29,0,1.29,2.58].map((x):V=>[x,canopyY(x)+.04,z]),.062,slate);
  }
  for(const x of [-2.58,0,2.58]) beam(port,[x,canopyY(x),-3.30],[x,canopyY(x),3.30],.068,slate);
  makeKeiVan(port);

  // Store contents are authored at shop scale then placed as independent assembly layers.
  const shrineObstacles=furnitureBounds(chamber,2.04);
  for(const part of [fore,shrine,chamber,crown,veranda,port]) batch(part);
  buildings.push({id:"shrine",center:new T.Vector3(hx,1.7,hz),width:16,floors:1,roof:crown,
    walk:{bounds:bounds(hx,hz,sw-.49,sd-.42),base:2.04,obstacles:[shrineObstacles]},
    shell:[shrine,veranda,shrineEntry],parts:[fore,shrine,chamber,crown,veranda,shrineEntry]});
  const shopSpace=new T.Object3D();
  shopSpace.scale.set(1.22,1.54,2.12);shopSpace.rotation.y=Math.PI/2;shopSpace.position.set(-8.45,-.29,16.93);
  shopSpace.updateMatrixWorld();
  const store=makeStore(scene,scans,paintwork,print,shopSpace.scale.y);
  function placeStore(node:T.Object3D,layer:T.Object3D){
    node.applyMatrix4(shopSpace.matrixWorld);layer.add(node);
  }
  placeStore(store.foundation,layers.base);placeStore(store.interior,layers.interiors);
  placeStore(store.facade,layers.walls);placeStore(store.dynamic,moving);
  placeStore(store.roof,layers.roofs);placeStore(store.street,layers.details);
  const world=(p:V):V=>new T.Vector3(...p).applyMatrix4(shopSpace.matrixWorld).toArray();
  eaves.push(...DRIP_POINTS.map(world));
  for(const x of [-7.96,-5.87,-1.23,1.03]){
    glassPanes.push({center:world([x,2.31,.695]),width:2.02*1.22,height:3.10*1.54,yaw:Math.PI/2});
  }
  for(const z of [-6.60,-4.97,-3.30,-1.63,-.46]){
    glassPanes.push({center:world([-9.27,2.37,z]),width:1.36*2.12,height:2.24*1.54,yaw:0});
  }
  function shopRect(left:number,right:number,front:number,back:number){
    const a=world([left,0,front]),b=world([right,0,back]);
    return bounds((a[0]+b[0])/2,(a[2]+b[2])/2,Math.abs(a[0]-b[0]),Math.abs(a[2]-b[2]));
  }
  const storeBounds=shopRect(-9.12,2.20,-7.45,.60);
  const storeObstacles=store.furniture.map(r=>shopRect(r.left,r.right,r.front,r.back));
  buildings.push({id:"store",center:new T.Vector3(-16,.7,21),width:19,floors:1,roof:store.roof,
    walk:{bounds:storeBounds,base:.67,obstacles:[storeObstacles]},
    shell:[store.facade,store.dynamic],parts:[store.foundation,store.interior,store.facade,store.dynamic,store.roof]});
  register('shop-door','便利店自动门',store.hit,store.doors.map(d=>d.panel),a=>{
    for(const {panel,side,origin} of store.doors)panel.position.x=origin+side*1.05*a;
  });
  const shopPoint=store.hit.getWorldPosition(new T.Vector3());
  // Doors and hit volumes follow their wall stage so they never appear in empty space during assembly.
  layers.walls.add(moving);
  for(const pos of store.lightCenters)rig.tube(layers.roofs,new T.Vector3(...world(pos)),6.62*2.12);
  let autoAt=19, autoClose=0, lastTime=0, manualUntil=0;
  const doorSpot=spots.find(s=>s.id==='shop-door')!;
  const toggle=doorSpot.use;
  doorSpot.use=()=>{manualUntil=lastTime+34; autoClose=0; return toggle();};
  function update(dt:number,time:number,night:number,wet:number,building:string|undefined,floor:number){
    lastTime=time;
    const shop=motions.get('shop-door')!;
    if(time>=autoAt && !shop.open && time> manualUntil){shop.open=true;autoClose=time+2.8;autoAt=time+20+5*Math.sin(time);}
    if(autoClose && time>=autoClose){shop.open=false;autoClose=0;}
    for(const m of motions.values()) {
      m.value=T.MathUtils.damp(m.value,m.open?1:0,9,dt);m.apply(m.value);
    }
    rig.update(night,building,floor);
    bulb.emissiveIntensity=.55+night*1.03;
    screens.emissiveIntensity=.16*(1-night)+.025;
    store.label.color.setScalar(1+night*(.28+.019*Math.sin(time*9.73)*Math.sin(time*.47)));
    slate.roughness=.63-wet*.19;sheet.roughness=.68-wet*.25;
  }
  return {layers,spots,buildings,eaves,glassPanes,carport:port,shopPoint,update,dispose:rig.dispose,isOpen:(id:string)=>Boolean(motions.get(id)?.open)};
}
