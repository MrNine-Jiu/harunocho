import * as T from "three";
import { beam, box, group, mesh, paint, random, surface } from "./kit";

// One tile represents 3.6 x 2.7 metres. The wall builder projects it in facade
// coordinates, so grain and joints continue across lintels and window openings.
export function exteriorFinish(style:number) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=384;
  const g=canvas.getContext("2d")!,rnd=random(8107+style);
  g.fillStyle=["#e1d5c0","#9aaeb9","#decaab"][style];g.fillRect(0,0,512,384);
  for(let i=0;i<12000;i++){
    g.fillStyle=i%3?"rgba(94,79,59,.07)":"rgba(255,249,223,.19)";
    g.fillRect(rnd()*512,rnd()*384,1+rnd()*2,1+rnd()*2);
  }
  const rows=[4,8,3][style],rise=384/rows;
  for(let row=0;row<rows;row++){
    const y=row*rise;
    const wash=g.createLinearGradient(0,y,0,y+rise);
    wash.addColorStop(0,"rgba(255,252,233,.11)");wash.addColorStop(.30,"rgba(255,248,225,0)");
    wash.addColorStop(1,"rgba(87,77,63,.08)");g.fillStyle=wash;g.fillRect(0,y,512,rise);
    g.fillStyle="rgba(77,73,64,.32)";g.fillRect(0,y,512,style===1?2.6:1.6);
    g.fillStyle="rgba(255,247,222,.34)";g.fillRect(0,y+2,512,1.3);
    if(style!==1){
      const x=(row%2)*128+56;
      for(let j=x;j<512;j+=256){g.fillStyle="rgba(91,84,70,.24)";g.fillRect(j,y,1.7,rise);}
    }
  }
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.018,roughness:.88});
  m.userData.panelWidth=style===0?2.45:3.6;m.userData.panelHeight=style===0?1.65:2.55;return m;
}

// Brushed, painted sheet metal with grime collecting in the lower hem.
// The grain is painted into the sheet rather than scattered on top of the roof.
export function roofSheet(){
  const c=document.createElement("canvas");c.width=384;c.height=256;
  const g=c.getContext("2d")!,rng=random(73191);
  g.fillStyle="#646b7c";g.fillRect(0,0,384,256);
  for(let i=0;i<1800;i++){
    g.fillStyle=i%3?"rgba(47,48,53,.095)":"rgba(209,208,186,.14)";
    g.fillRect(rng()*384,rng()*256,.6+rng()*7,.6+rng()*1.35);
  }
  for(let i=0;i<95;i++){
    const y=rng()*256,x=rng()*384;
    g.fillStyle="rgba(169,147,115,.10)";g.fillRect(x,y,7+rng()*23,.65+rng()*1.5);
  }
  const fall=g.createLinearGradient(0,0,0,256);fall.addColorStop(0,"rgba(64,64,67,.17)");
  fall.addColorStop(.28,"rgba(75,73,67,0)");fall.addColorStop(.85,"rgba(113,98,83,.04)");
  fall.addColorStop(1,"rgba(147,127,98,.22)");g.fillStyle=fall;g.fillRect(0,0,384,256);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.014,roughness:.68,metalness:.16});
}

export function houseMetalwork() {
  const metal=surface("#778486","gravel",2);metal.bumpScale=.006;metal.metalness=.27;metal.roughness=.62;
  const zinc=paint("#a2a598",.58,.43), bronze=paint("#8c745a",.74,.25),dark=paint("#5c5c58",.68);
  const soffit=surface("#a38f77","wood",3);soffit.bumpScale=.015;
  const tile=document.createElement("canvas");tile.width=192;tile.height=96;
  const g=tile.getContext("2d")!,rng=random(5148);
  for(let i=0;i<115;i++){
    const x=rng()*192, length=7+rng()*62*(.32+.68*Math.abs(x-96)/96);
    const trail=g.createLinearGradient(0,0,0,length);
    trail.addColorStop(0,"rgba(93,84,63,.38)");trail.addColorStop(1,"rgba(98,89,70,0)");
    g.fillStyle=trail;g.fillRect(x,0,2+rng()*5,length);
  }
  const stain=new T.CanvasTexture(tile);stain.colorSpace=T.SRGBColorSpace;
  const runoff=new T.MeshBasicMaterial({map:stain,transparent:true,opacity:.30,depthWrite:false});
  return {metal,zinc,bronze,dark,soffit,runoff};
}

export function finishExterior(trim:T.Group,roof:T.Group,w:number,d:number,h:number,style:number,m:ReturnType<typeof houseMetalwork>){
  const flatRoof=style===1,span=w/2+(flatRoof?.32:.58),over=d/2+(flatRoof?.37:.58);
  for(const side of [-1,1]){
    const x=side*span, y=flatRoof?.12:-.07;
    box(roof,[x-side*.16,y-.10,0],[.43,.24,2*over],m.soffit,.025);
    // The open half-round trough, end caps and straps sit beyond the fascia.
    const channel=new T.Shape().moveTo(-.145,0);
    channel.absarc(0,0,.145,Math.PI,2*Math.PI,false);
    channel.lineTo(.117,0);channel.absarc(0,0,.117,2*Math.PI,Math.PI,true);channel.closePath();
    mesh(roof,new T.ExtrudeGeometry(channel,{depth:2*over,bevelEnabled:false,curveSegments:8}),m.metal,[x+side*.16,y,-over]);
    for(const z of [-over,over])box(roof,[x+side*.16,y-.066,z],[.29,.14,.035],m.zinc,.012);
    for(let z=-over+.32;z<over;z+=1.15){
      box(roof,[x+side*.10,y-.14,z],[.40,.042,.075],m.bronze,.008);
      box(roof,[x-side*.31,y-.22,z],[.57,.10,.14],m.soffit,.018);
    }
    if(side<0)for(const z of [-d*.42,d*.42]){
      beam(roof,[x+side*.16,y-.10,z],[-w/2-.13,-.40,z],.105,m.metal,.084,10);
      for(let yy=.9;yy<h;yy+=2.6)box(trim,[-w/2-.13,yy,z],[.215,.075,.215],m.zinc,.02);
    }
  }
  // Utility meter and hood on the service wall, clear of both west windows.
  const utility=group(trim,[-w/2-.13,0,-d*.27],-Math.PI/2);
  box(utility,[0,1.54,.092],[.59,.89,.195],m.zinc,.045);
  box(utility,[0,1.69,.204],[.37,.22,.052],m.dark,.024);
  for(const dx of [-.16,.16])beam(utility,[dx,.28,.11],[dx,1.11,.11],.038,m.metal,.038,8);
  box(utility,[.80,3.04,.08],[.64,.52,.14],m.dark,.035);
  for(let j=0;j<4;j++)box(utility,[.80,2.88+j*.099,.18],[.57,.045,.18],m.zinc,.008).rotation.x=.24;
}
