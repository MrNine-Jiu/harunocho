import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mesh, metricUvs, type V } from "./kit";

// A stuffed cushion is thicker in the middle. Small gathered creases terminate
// at the welt instead of continuing through the entire block of upholstery.
export function cushion(parent:T.Object3D,at:V,size:V,cloth:T.Material,welt:T.Material){
  const [w,h,d]=size,round=Math.min(h*.43,w*.16,d*.24);
  const geo=new RoundedBoxGeometry(w,h,d,4,round);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const u=x/(w*.5),v=z/(d*.5),crown=Math.max(0,1-u*u)*Math.max(0,1-v*v);
    const crease=(.5+.5*Math.cos(u*20+v*2))**5*Math.abs(v)**4;
    pos.setY(i,y+Math.sign(y)*h*(.19*crown-.065*crease)*Math.min(1,Math.abs(y)*4/h));
  }
  geo.computeVertexNormals();metricUvs(geo,cloth.userData.tileMeters??.7);
  const pad=mesh(parent,geo,cloth,at),outline:T.Vector3[]=[];
  for(const [cx,cz,start] of [[w/2-round,d/2-round,0],[-w/2+round,d/2-round,90],[-w/2+round,-d/2+round,180],[w/2-round,-d/2+round,270]]){
    for(let j=0;j<=5;j++){const a=(start+j*18)*Math.PI/180;outline.push(new T.Vector3(cx+round*Math.cos(a),.055*h,cz+round*Math.sin(a)));}
  }
  const curve=new T.CurvePath<T.Vector3>();
  outline.forEach((v,i)=>curve.add(new T.LineCurve3(v,outline[(i+1)%outline.length])));
  mesh(pad,new T.TubeGeometry(curve,90,.012,5,true),welt,[0,0,0]);
  return pad;
}

// Overhanging quilt with a stitched channel pattern, a turned hem and soft side folds.
export function quilt(room:T.Object3D,cloth:T.Material,edge:T.Material){
  const positions:number[]=[],uv:number[]=[],index:number[]=[];
  const nx=52,nz=36,centerX=-1.42,centerZ=1.79;
  function surface(u:number,v:number):V{
    const x=(u-.5)*2.56,over=Math.max(0,Math.abs(v-.5)*2-.79)/.21;
    const channel=.036*Math.pow(Math.abs(Math.sin(u*Math.PI*8)),.57);
    const fold=.023*Math.sin(v*11+u*7)+.022*Math.cos(u*18+v*4);
    return [centerX+x+.022*Math.sin(6*v+u*4),1.108+channel+fold-.32*over**1.45,
      centerZ+(v-.5)*2.53-Math.sign(v-.5)*.13*over*over+.035*over*Math.sin(u*20)];
  }
  for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++){
    const u=x/nx,v=z/nz;positions.push(...surface(u,v));uv.push(u*3.4,v*3.4);
    if(x<nx&&z<nz){const a=z*(nx+1)+x;index.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
  }
  // Turn both cut ends down over the mattress, including the edge nearest the eye.
  for(const side of [0,1]){
    const start=positions.length/3;
    for(let z=0;z<=nz;z++){
      const v=z/nz,[x,y,zz]=surface(side,v);
      positions.push(x,y,zz,x+(side-.5)*.065,y-.18,zz);
      uv.push(side*3.4,v*3.4,(side-.5)*.32+side*3.4,v*3.4);
      if(z<nz){const i=start+z*2;index.push(i,i+2,i+1,i+1,i+2,i+3);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
  mesh(room,geo,cloth,[0,0,0]);
  for(const side of [0,1]){
    const path=Array.from({length:27},(_,i)=>new T.Vector3(...surface(i/26,side)));
    mesh(room,new T.TubeGeometry(new T.CatmullRomCurve3(path),40,.017,5,false),edge,[0,0,0]);
  }
}
