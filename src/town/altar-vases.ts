import * as T from "three";
import {beam,group,mesh} from "./kit";
import type {IndoorSurfaces} from "./interior-surfaces";

const lipHeight=.438;

function cobaltGlaze(){
  const canvas=document.createElement("canvas");
  canvas.width=1024;canvas.height=384;
  const g=canvas.getContext("2d")!;
  const wash=g.createLinearGradient(0,0,0,384);
  wash.addColorStop(0,"#e9efe7");wash.addColorStop(.42,"#faf5e6");
  wash.addColorStop(.77,"#f0eddf");wash.addColorStop(1,"#d5ddd8");
  g.fillStyle=wash;g.fillRect(0,0,1024,384);
  g.strokeStyle="#526e82";g.lineCap="round";
  for(const [y,thickness] of [[14,2.5],[76,2],[81,1],[329,2],[336,4]]){
    g.lineWidth=thickness;g.beginPath();
    for(let x=0;x<=1024;x+=4){
      const yy=y+.6*Math.sin(x*Math.PI/128);
      if(x===0)g.moveTo(x,yy);else g.lineTo(x,yy);
    }
    g.stroke();
  }
  // Three small brushed sprigs leave most of the glazed body in reserve.
  for(const x of [68,410,751]){
    g.save();g.translate(x,269);g.rotate(-.20);g.lineWidth=2.7;
    g.beginPath();g.moveTo(-24,20);g.quadraticCurveTo(34,2,93,-70);g.stroke();
    for(let i=0;i<6;i++){
      const side=i%2?1:-1;
      g.save();g.translate(i*14,8-i*8-i*i*.72);g.rotate(side<0?-1.32:-.12);
      g.fillStyle=i%3?"#738b98":"#506d81";
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(12,-10,32,-6);
      g.quadraticCurveTo(15,4,0,0);g.fill();g.restore();
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshPhysicalMaterial({map,roughness:.36,clearcoat:.28,clearcoatRoughness:.26});
}

function porcelainBody(){
  // Revolve a continuous cross-section through the foot, shoulder, rolled rim and inner well.
  const p=new T.Path();
  p.moveTo(.065,0);p.lineTo(.093,0);p.quadraticCurveTo(.098,.002,.098,.013);
  p.quadraticCurveTo(.098,.020,.090,.024);
  p.bezierCurveTo(.103,.041,.181,.065,.183,.156);
  p.bezierCurveTo(.185,.228,.137,.263,.094,.304);
  p.bezierCurveTo(.071,.329,.058,.355,.059,.390);
  p.quadraticCurveTo(.060,.412,.071,.419);
  p.bezierCurveTo(.081,.425,.079,lipHeight,.070,lipHeight);
  p.quadraticCurveTo(.061,lipHeight,.056,.429);
  p.bezierCurveTo(.049,.413,.049,.385,.050,.361);
  p.quadraticCurveTo(.053,.347,.046,.343);p.lineTo(0,.343);
  const profile=p.getPoints(8),shell=new T.LatheGeometry(profile,64);
  const uv=shell.attributes.uv,rim=profile.findIndex(q=>q.y>=lipHeight-.00001);
  for(let row=0;row<uv.count;row++){
    const i=row%profile.length;
    uv.setY(row,i>rim ? .9 : profile[i].y/lipHeight);
  }
  return shell;
}

function sakakiBlade(){
  // Fold a pointed oval along its midrib, with an arched back and a gently turned tip.
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  const rows=14,cols=6;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const t=j/rows,u=2*i/cols-1,arch=Math.sin(Math.PI*t);
    const span=.0011+.052*Math.pow(arch,.88)*(.83+.30*t);
    pos.push(u*span+.010*t*t,.212*t,.025*arch+.010*(1-Math.abs(u))*arch-.026*t*t+u*.012*t*arch);
    uv.push(i/cols,t);
    if(i<cols&&j<rows){
      const k=j*(cols+1)+i;
      indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
    }
  }
  const blade=new T.BufferGeometry();
  blade.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  blade.setAttribute("uv",new T.Float32BufferAttribute(uv,2));blade.setIndex(indices);blade.computeVertexNormals();
  const c=document.createElement("canvas");c.width=96;c.height=192;
  const g=c.getContext("2d")!,wash=g.createLinearGradient(0,0,93,12);
  wash.addColorStop(0,"#486e58");wash.addColorStop(.46,"#698653");wash.addColorStop(.52,"#526f47");wash.addColorStop(1,"#79915d");
  g.fillStyle=wash;g.fillRect(0,0,96,192);g.strokeStyle="#92a57a";g.lineWidth=1.2;
  for(let i=0;i<10;i++)for(const side of [-1,1]){
    const y=26+i*16;g.beginPath();g.moveTo(48,y+9);
    g.quadraticCurveTo(48+side*22,y+5,48+side*44,y-12);g.stroke();
  }
  g.strokeStyle="#b4ba80";g.lineWidth=2;g.beginPath();g.moveTo(48,191);g.lineTo(48,2);g.stroke();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const finish=new T.MeshPhysicalMaterial({map,color:"#a2b5a0",roughness:.68,specularIntensity:.18,side:T.DoubleSide});
  return {blade,finish};
}

export function placeAltarVases(altar:T.Group,scans:IndoorSurfaces){
  const shell=porcelainBody(),glaze=cobaltGlaze(),{blade,finish}=sakakiBlade();
  const bud=new T.LatheGeometry([[.001,0],[.009,.014],[.007,.031],[0,.054]].map(([r,y])=>new T.Vector2(r,y)),12);
  const budFinish=new T.MeshStandardMaterial({color:"#976c4a",roughness:.74});
  const up=new T.Vector3(0,1,0);
  for(const side of [-1,1]){
    const vase=group(altar,[side*1.65,0,-.24],side*.18);
    mesh(vase,shell,glaze,[0,0,0]);
    for(const [index,spread] of [-.16,.04,.18].entries()){
      const height=[.93,1.11,.85][index]+(side<0?.015:0),depth=[.06,-.08,.065][index];
      const stem=new T.CubicBezierCurve3(new T.Vector3(side*spread*.10,.35,depth*.15),
        new T.Vector3(side*spread*.13,.57,-.03),new T.Vector3(side*spread*.77,height-.20,depth),new T.Vector3(side*spread,height,depth));
      const points=stem.getPoints(8);
      for(let j=1;j<points.length;j++){
        beam(vase,points[j-1].toArray(),points[j].toArray(),.010-(j-1)*.0009,scans.darkOak,.010-j*.0009,9);
      }
      const terminal=mesh(vase,bud,budFinish,points[points.length-1].toArray());
      terminal.quaternion.setFromUnitVectors(up,stem.getTangent(1).normalize());
      for(let j=0;j<6;j++){
        const t=.32+j*.125,origin=stem.getPoint(t);
        const bearing=(j%2?-.94:1.04)+index*.74+j*.24+side*.17;
        const dx=side*Math.sin(bearing),dz=Math.cos(bearing);
        const tip=origin.clone().add(new T.Vector3(dx*.037,.022,dz*.037));
        beam(vase,origin.toArray(),tip.toArray(),.0045,scans.darkOak,.0026,7);
        const leaf=mesh(vase,blade,finish,tip.toArray());
        leaf.quaternion.setFromUnitVectors(up,new T.Vector3(dx,.28+.90*t,dz*.78).normalize());
        leaf.rotateY(side*(j%2?.37:-.53)+index*.19);
        leaf.scale.setScalar(1.13-.52*t+.07*Math.sin(j*2+index));
      }
    }
  }
}
