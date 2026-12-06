import * as T from "three";
import {ball,box,beam,group,mesh,paint} from "./kit";
import type {IndoorSurfaces} from "./interior-surfaces";
import type {paintedFinishes} from "./painted-surfaces";

export function wovenPattern(base:string,ink:string,pattern:"waves"|"checks"){
  const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;
  g.fillStyle=base;g.fillRect(0,0,256,256);g.strokeStyle=ink;
  if(pattern==="waves"){
    for(let y=-16;y<300;y+=16)for(let x=-32;x<300;x+=32){
      g.fillStyle=base;g.beginPath();g.arc(x+(y%32===0?0:16),y,16,Math.PI,2*Math.PI);g.fill();
      for(const r of [5,10,15]){g.lineWidth=1.55;g.beginPath();g.arc(x+(y%32===0?0:16),y,r,Math.PI,2*Math.PI);g.stroke();}
    }
  }else{
    g.globalAlpha=.26;g.fillStyle=ink;
    for(let i=0;i<256;i+=32){g.fillRect(i,0,11,256);g.fillRect(0,i,256,11);}
    g.globalAlpha=.74;for(let i=0;i<256;i+=32){g.fillRect(i+14,0,1,256);g.fillRect(0,i+14,256,1);}
  }
  for(let i=0;i<256;i+=2){g.fillStyle="rgba(255,249,221,.08)";g.fillRect(0,i,256,1);}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=new T.MeshStandardMaterial({map,roughness:.95,side:T.DoubleSide});m.userData.tileMeters=1.12;return m;
}

// The quilt falls off the tabletop, flaring at all four corners and pooling on the tatami.
export function kotatsuCover(parent:T.Group,cloth:T.Material,seam:T.Material){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  function surface(a:number,t:number){
    const ca=Math.cos(a),sa=Math.sin(a),r=1/Math.max(Math.abs(ca),Math.abs(sa));
    const wrinkle=Math.sin(a*25+.9*t)*.052+Math.sin(a*13-t)*.045;
    return new T.Vector3(ca*r*(1.115+.37*t+wrinkle*t),.67-.58*t+.053*t**4*(1+Math.sin(a*15)),sa*r*(.75+.38*t+wrinkle*t));
  }
  for(let j=0;j<=12;j++)for(let i=0;i<=104;i++){
    const t=j/12,a=(i/104)*Math.PI*2;const v=surface(a,t);pos.push(v.x,v.y,v.z);uv.push(i/104*5.6,1-t*.78);
    if(j<12&&i<104){const k=j*105+i;idx.push(k,k+1,k+105,k+1,k+106,k+105);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  mesh(parent,g,cloth,[0,0,0]);
  const edge=Array.from({length:104},(_,i)=>surface(i/104*Math.PI*2,1));
  mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),120,.012,5,true),seam,[0,0,0]);
}
export function decorations(s:ReturnType<typeof paintedFinishes>,scan:IndoorSurfaces){
  const gold=paint("#ecb95e"),rose=paint("#e3937d"),blue=paint("#628e9b"),leaf=paint("#86a87b"),white=paint("#fff1cb");
  const palette=[gold,rose,blue,leaf,white];
  function flags(parent:T.Group,x:number,y:number,z:number,w:number){
    const g=group(parent,[x,y,z]),pts=Array.from({length:11},(_,n)=>new T.Vector3(w*(n/10-.5),-.22*Math.sin(n*Math.PI/10),.01));
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.012,5,false),s.walnut,[0,0,0]);
    for(let i=1;i<10;i++){const sh=new T.Shape().moveTo(-.12,0).lineTo(.12,0).lineTo(.024,-.28).closePath();
      const flag=mesh(g,new T.ExtrudeGeometry(sh,{bevelEnabled:false,depth:.006}),palette[i%5],pts[i].toArray());flag.rotation.z=.09*Math.sin(i);}
  }
  function clock(root:T.Group,x:number,y:number,z:number){
    mesh(root,new T.CylinderGeometry(.35,.37,.071,48).rotateX(Math.PI/2),s.walnut,[x,y,z]);
    mesh(root,new T.CircleGeometry(.318,48),white,[x,y,z+.041]);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;box(root,[x+.273*Math.sin(a),y+.273*Math.cos(a),z+.048],[.014,i%3?.029:.052,.01],s.walnut).rotation.z=-a;}
    beam(root,[x,y,z+.07],[x-.101,y+.125,z+.07],.015,s.walnut,.012,8);
    beam(root,[x,y,z+.078],[x+.161,y+.089,z+.078],.010,s.walnut,.007,8);
    ball(root,[x,y,z+.086],[.023,.023,.012],gold,10);
  }
  function basket(parent:T.Group,x:number,z:number){
    const g=group(parent,[x,.02,z]);
    const fiber=paint("#bb8750");const lathe=(r:number,h:number)=>new T.Vector2(r,h);
    mesh(g,new T.LatheGeometry([lathe(.26,0),lathe(.32,.055),lathe(.39,.36),lathe(.38,.38),lathe(.35,.36),lathe(.27,.07)],32),s.wood,[0,0,0]);
    for(let i=0;i<8;i++){
      const h=.064+i*.043;mesh(g,new T.TorusGeometry(.321+i*.0091,.013,5,32),fiber,[0,h,0]).rotation.x=Math.PI/2;
    }
    for(let i=0;i<17;i++){const a=i/17*Math.PI*2;beam(g,[.317*Math.sin(a),.055,.317*Math.cos(a)],[.377*Math.sin(a),.373,.377*Math.cos(a)],.011,fiber);}
    for(let i=0;i<3;i++)ball(g,[(i-1)*.14,.32+(i%2)*.08,.01],[.12,.12,.13],palette[i],16);
  }
  function tokonoma(p:T.Group,left:number,right:number,z:number){
    const width=right-left,mid=-width/2,g=group(p,[right,0,z]);
    // The left end is scribed to the wall. Only the exposed end has an overhang.
    box(g,[mid-.02,.20,0],[width-.04,.36,1.10],s.walnut,.025);
    box(g,[mid,.40,0],[width,.07,1.16],s.wood,.022);
    box(g,[mid,1.99,-.46],[width-.10,3.15,.10],s.washi);
    for(const x of [-width+.055,-.07])box(g,[x,1.90,-.40],[.11,3.78,.14],s.walnut,.012);
    box(g,[mid-.01,3.56,-.32],[width-.02,.15,.28],s.wood,.014);
    const vase=mesh(g,new T.LatheGeometry([[.12,0],[.19,.03],[.25,.20],[.20,.31],[.09,.47],[.093,.51],[.071,.50]].map(([r,h])=>new T.Vector2(r,h)),28),scan.porcelain,[-.76,.44,0]);
    for(let i=0;i<3;i++){
      const dx=(i-1)*.16,h=.68+(i%2)*.13;
      beam(vase,[0,.46,0],[dx,.46+h,.02*i],.009,leaf,.004);
      for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ball(vase,[dx+.044*Math.cos(a),.46+h+.038*Math.sin(a),.025*i],[.047,.041,.026],i%2?rose:white,14);}
    }
    return g;
  }
  return {flags,clock,basket,tokonoma};
}
