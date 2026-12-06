import * as T from "three";
import {ball,beam,box,flat,group,line,mesh,paint,type V} from "./kit";

// A cab-forward kei van: the lower pressing wraps around the wheels; the
// glazed greenhouse has actual pillars and seats visible from either side.
export function makeKeiVan(parent:T.Group){
  const car=group(parent,[0,.195,0],.04);
  const enamel=paint("#bfd0bf",.36,.27),ivory=paint("#eee4cf",.40,.19);
  const rubber=paint("#383c3c",.89),seal=paint("#424c50",.59),alloy=paint("#a7aaa1",.43,.46);
  const seat=paint("#938e7e",.93),headlight=paint("#e4e7d5",.23,.33),amber=paint("#c28a52",.41);
  const red=paint("#a95149",.37,.12),plate=paint("#dec37e",.61);
  const c=document.createElement("canvas");c.width=256;c.height=126;
  const g=c.getContext("2d")!;g.fillStyle="#edcf85";g.fillRect(0,0,256,126);
  g.fillStyle="#424b47";g.textAlign="center";g.font="23px Meiryo, sans-serif";g.fillText("さくら 580",128,36);
  g.font="bold 64px monospace";g.fillText("12-06",128,102);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const numberPlate=new T.MeshStandardMaterial({map,roughness:.62});
  const shadowMap=document.createElement("canvas");shadowMap.width=shadowMap.height=96;
  const sg=shadowMap.getContext("2d")!,fade=sg.createRadialGradient(48,48,4,48,48,47);
  fade.addColorStop(0,"rgba(45,44,44,.36)");fade.addColorStop(.66,"rgba(45,44,44,.23)");fade.addColorStop(1,"rgba(45,44,44,0)");
  sg.fillStyle=fade;sg.fillRect(0,0,96,96);
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowMap),transparent:true,depthWrite:false});
  flat(car,[0,.008,0],2.14,3.84,contact);
  for(const side of [-1,1])for(const z of [-1.22,1.21])flat(car,[side*.89,.012,z],.45,.69,contact);
  const glass=new T.MeshStandardMaterial({color:"#9fbfc3",roughness:.24,metalness:.11,
    transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
  const body=new T.Shape().moveTo(-1.96,.40).lineTo(-1.64,.40);
  for(const z of [-1.22,1.21]){
    body.lineTo(z-.43,.40);body.bezierCurveTo(z-.42,.97,z+.42,.97,z+.43,.40);
  }
  body.lineTo(1.98,.40).quadraticCurveTo(2.04,.70,1.96,1.00).lineTo(1.53,1.13)
    .lineTo(-1.87,1.13).quadraticCurveTo(-2.01,1.10,-1.99,.94).closePath();
  const casting=new T.ExtrudeGeometry(body,{depth:1.82,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:3,curveSegments:12});
  casting.rotateY(-Math.PI/2);mesh(car,casting,enamel,[.91,0,0]);
  box(car,[0,.37,0],[1.48,.15,3.63],rubber,.08);
  box(car,[0,1.95,-.19],[1.76,.15,3.14],ivory,.072);
  function window(corners:V[]){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(corners.flat(),3));
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();mesh(car,geo,glass,[0,0,0],false);
    for(let i=0;i<4;i++)beam(car,corners[i],corners[(i+1)%4],.034,seal,.034,10);
  }
  window([[-.86,1.16,1.58],[.86,1.16,1.58],[.78,1.88,1.31],[-.78,1.88,1.31]]);
  window([[.86,1.17,-1.90],[-.86,1.17,-1.90],[-.80,1.87,-1.74],[.80,1.87,-1.74]]);
  for(const s of [-1,1]){
    const x=(n:number)=>s*n;
    for(const [a,b,aa,bb] of [[-1.89,-.93,-1.74,-.93],[-.84,.16,-.84,.15],[.24,1.56,.24,1.30]]){
      window([[x(.89),1.16,a],[x(.89),1.16,b],[x(.81),1.87,bb],[x(.81),1.87,aa]]);
      beam(car,[x(.90),1.145,a],[x(.82),1.90,aa],.057,ivory,.051,10);
    }
    beam(car,[x(.90),1.14,1.58],[x(.81),1.90,1.31],.061,ivory,.052,10);
    for(const z of [-.85,.21])line(car,[[x(.958),1.12,z],[x(.959),.93,z],[x(.959),.54,z-.015]],.012,seal);
    box(car,[x(.964),.98,-1.03],[.022,.050,1.01],alloy,.009);
    box(car,[x(.963),.50,-.03],[.045,.064,1.31],ivory,.017);
    for(const z of [-.57,.43])box(car,[x(.982),1.055,z],[.054,.064,.25],seal,.024);
    beam(car,[x(.90),1.20,1.10],[x(1.067),1.32,1.17],.043,seal);
    box(car,[x(1.11),1.36,1.16],[.17,.16,.24],ivory,.052);
    box(car,[x(1.11),1.36,1.033],[.12,.11,.014],alloy,.014);
    for(const z of [-1.22,1.21]){
      const wheel=group(car,[x(.89),.36,z],s*Math.PI/2);
      mesh(wheel,new T.TorusGeometry(.263,.096,10,32),rubber,[0,0,0]);
      mesh(wheel,new T.CylinderGeometry(.215,.215,.13,24).rotateX(Math.PI/2),alloy,[0,0,.042]);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        ball(wheel,[.145*Math.cos(a),.145*Math.sin(a),.113],[.044,.028,.013],seal,8).rotation.z=a;
      }
      ball(wheel,[0,0,.117],[.078,.078,.030],ivory,12);
    }
    box(car,[x(.66),.905,2.022],[.455,.248,.079],seal,.040);
    box(car,[x(.64),.925,2.070],[.322,.169,.036],headlight,.029);
    box(car,[x(.842),.922,2.062],[.061,.146,.043],amber,.013);
    for(let i=0;i<3;i++)box(car,[x(.53+i*.091),.928,2.090],[.012,.123,.008],alloy);
    box(car,[x(.80),.90,-1.984],[.17,.37,.052],red,.028);
    box(car,[x(.80),.93,-2.014],[.13,.085,.012],amber,.012);
    const chair=group(car,[x(.45),1.12,.43]);
    box(chair,[0,.014,0],[.61,.18,.61],seat,.076);
    box(chair,[0,.25,-.27],[.61,.57,.15],seat,.067).rotation.x=-.11;
    box(chair,[0,.61,-.32],[.34,.19,.13],seat,.055);
    box(car,[x(.41),1.39,-.98],[.70,.48,.17],seat,.075);
  }
  box(car,[0,1.17,1.24],[1.61,.16,.44],seal,.064);
  const wheel=mesh(car,new T.TorusGeometry(.17,.026,8,22),rubber,[-.45,1.40,.95]);wheel.rotation.x=-.39;
  beam(car,[-.45,1.37,.97],[-.45,1.17,1.19],.035,seal);
  for(const x of [-.64,.12])beam(car,[x,1.18,1.601],[x+.43,1.25,1.576],.014,rubber,.014,6);
  for(const z of [2.04,-2.015]){
    box(car,[0,.54,z],[1.84,.16,.10],ivory,.041);
    const sign=Math.sign(z);
    box(car,[0,.597,z+sign*.064],[.43,.194,.028],plate,.012);
    mesh(car,new T.PlaneGeometry(.405,.177),numberPlate,[0,.597,z+sign*.081],false).rotation.y=sign<0?Math.PI:0;
  }
  box(car,[0,.856,2.052],[.78,.189,.057],seal,.042);
  for(let i=0;i<2;i++)box(car,[0,.818+i*.073,2.086],[.70,.020,.014],alloy,.005);
  ball(car,[0,.913,2.100],[.069,.041,.014],ivory,12);
  for(const x of [-.60,-.29,0,.29,.60])box(car,[x,2.034,-.20],[.04,.028,2.51],ivory,.012);
}
