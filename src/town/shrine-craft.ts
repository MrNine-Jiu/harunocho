import * as T from "three";
import {ball,box,beam,group,mesh,paint,random} from "./kit";
import type {IndoorSurfaces} from "./interior-surfaces";
import type {paintedFinishes} from "./painted-surfaces";
import type {artPrints} from "./family-homes";

export function shrinePaper(){
  const c=document.createElement("canvas");c.width=512;c.height=384;const g=c.getContext("2d")!,rng=random(117);
  const sky=g.createLinearGradient(0,0,100,384);sky.addColorStop(0,"#fff1c9");sky.addColorStop(.58,"#fff8e0");sky.addColorStop(1,"#ebd5ae");
  g.fillStyle=sky;g.fillRect(0,0,512,384);
  for(let i=0;i<6800;i++){
    const x=rng()*512,y=rng()*384;g.lineWidth=.25+rng()*.75;g.strokeStyle=i%3?"rgba(157,125,73,.12)":"rgba(255,254,229,.84)";
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+2,y-2,x+5,y+2,x+2+rng()*9,y-2+rng()*6);g.stroke();
  }
  // Leaf shadows at the edge of the sheet leave the center translucent.
  g.filter="blur(3px)";g.fillStyle="rgba(144,153,111,.13)";
  for(let i=0;i<43;i++){const x=rng()*180-24,y=335-x*.71+rng()*96;g.beginPath();g.ellipse(x,y,15,4,.3-rng()*1.5,0,Math.PI*2);g.fill();}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:"#ffde96",emissiveIntensity:.16,roughness:.97});
}
export function shojiPanel(parent:T.Group,x:number,y:number,z:number,w:number,h:number,yaw:number,paper:T.Material,s:ReturnType<typeof paintedFinishes>){
  const p=group(parent,[x,y,z],yaw);
  box(p,[0,h/2,0],[w,h,.032],paper);
  for(const face of [-1,1]){
    const zz=face*.041;
    for(const side of [-1,1])box(p,[side*w/2,h/2,zz],[.088,h+.10,.067],s.walnut,.009);
    for(let i=0;i<=6;i++)box(p,[0,h*i/6,zz],[w,.037,.051],s.wood,.005);
    for(let i=1;i<6;i++)box(p,[w*(i/6-.5),h/2,zz+face*.009],[.029,h,.039],s.wood,.005);
  }
}
export function shrineCraft(room:T.Group,altar:T.Group,s:ReturnType<typeof paintedFinishes>,scan:IndoorSurfaces,print:ReturnType<typeof artPrints>){
  const vermilion=paint("#a84c3d",.48),lacquer=paint("#693e32",.32),rice=paint("#fff7df"),peel=paint("#ed942d",.61),green=paint("#688655");
  const turned=(p:number[][])=>new T.LatheGeometry(p.map(([r,h])=>new T.Vector2(r,h)),32);
  // Framed gold-leaf panels fold shallowly around the mirror, behind the offerings.
  const goldWall=group(room,[0,4.54,-4.06]);
  for(let i=0;i<4;i++){
    const panel=group(goldWall,[(i-1.5)*1.16,0,0],i%2?.11:-.11);
    box(panel,[0,0,0],[1.17,2.71,.09],s.walnut,.014);
    const image=print(panel,[0,0,.050],1.098,2.60,3),uv=image.geometry.attributes.uv;
    const min=.018/3,span=.964/3;
    for(let j=0;j<uv.count;j++)uv.setX(j,min+span*(i+(uv.getX(j)-min)/span)/4);
    box(panel,[0,-1.18,.061],[1.09,.044,.021],scan.brass);
  }
  for(const side of [-1,1]){
    const rear=group(room,[side*4.55,1.79,-4.05]);
    box(rear,[0,2.22,0],[3.4,4.40,.067],s.walls[0]);
    for(const x of [-1.64,0,1.64])box(rear,[x,2.23,.076],[.12,4.45,.13],s.walnut,.012);
    for(const y of [.61,1.02,3.98])box(rear,[0,y,.085],[3.38,.10,.15],s.wood,.012);
    const sideWall=group(room,[side*6.53,1.76,0],side<0?Math.PI/2:-Math.PI/2);
    for(const z of [-3.21,3.21]){box(sideWall,[z,2.08,0],[1.60,4.11,.052],s.walls[0]);
      for(const j of [-.71,.71])box(sideWall,[z+j,2.09,.05],[.085,4.15,.10],s.walnut);}
    for(let k=0;k<17;k++)box(sideWall,[-3.82+k*.47,.55,.06],[.435,1.03,.09],k%2?s.wood:s.walnut,.009);
    box(sideWall,[0,1.12,.10],[8.17,.12,.18],s.wood,.014);
  }
  function stand(x:number){
    const g=group(altar,[x,0,.13]);
    box(g,[0,.15,0],[.66,.27,.57],s.wood,.018);
    for(const y of [.0235,.293])box(g,[0,y,0],[.76,.047,.67],s.walnut,.019);
    for(const k of [-1,1])box(g,[k*.354,.33,0],[.034,.062,.62],s.wood,.009);
    for(const k of [-1,1])box(g,[0,.33,k*.30],[.72,.062,.033],s.wood,.009);
    box(g,[0,.329,0],[.60,.009,.49],rice).rotation.y=.14;
    const rim=mesh(g,new T.TorusGeometry(.061,.010,6,20),scan.brass,[0,.161,.29]);rim.scale.y=.77;
    return g;
  }
  const fruit=stand(-.90),cereal=stand(.88),rng=random(316);
  for(const [x,y,z] of [[-.14,.455,.03],[.13,.455,.08],[-.01,.455,-.14],[0,.64,-.006]]){
    ball(fruit,[x,y,z],[.147,.123,.14],peel,22);
    for(let j=0;j<5;j++){const k=j*1.257;const l=ball(fruit,[x+.019*Math.cos(k),y+.116,z+.019*Math.sin(k)],[.022,.007,.011],green,9);l.rotation.y=-k;}
    beam(fruit,[x,y+.117,z],[x+.008,y+.146,z],.008,s.walnut);
  }
  mesh(cereal,turned([[.09,0],[.104,.025],[.16,.055],[.258,.16],[.262,.178],[.242,.175],[.19,.10]]),scan.porcelain,[0,.3335,0]);
  ball(cereal,[0,.495,0],[.237,.113,.231],rice,28);
  const grain=new T.SphereGeometry(1,8,6);
  for(let i=0;i<70;i++){const a=rng()*Math.PI*2,r=.23*Math.sqrt(rng()),y=.493+.111*Math.sqrt(1-(r/.237)**2);
    const one=mesh(cereal,grain,rice,[r*Math.cos(a),y,r*Math.sin(a)],false);one.scale.set(.032,.015,.012);one.rotation.y=rng()*Math.PI;}
  for(const side of [-1,1]){
    const bottle=group(altar,[side*.32,0,.34]);
    mesh(bottle,turned([[.069,0],[.12,.03],[.146,.16],[.105,.27],[.059,.30],[.055,.40],[.075,.417],[.075,.442],[.055,.443]]),scan.porcelain,[0,0,0]);
    mesh(bottle,new T.CylinderGeometry(.064,.058,.029,24),vermilion,[0,.371,0]);
    mesh(bottle,new T.TorusGeometry(.105,.011,6,30),lacquer,[0,.061,0]).rotation.x=Math.PI/2;
  }
}
