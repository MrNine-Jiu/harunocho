import * as T from "three";
import { between, random } from "./kit";

export function airborneLeaves(scene:T.Scene,crowns:T.Vector3[],surface:(x:number,z:number)=>number) {
  const rng=random(4936),capacity=290;
  const rim=[[0,-.48],[-.20,-.36],[-.52,-.28],[-.39,-.15],[-.63,.02],[-.30,.03],[-.47,.40],[-.18,.24],
    [0,.83],[.14,.26],[.45,.42],[.30,.04],[.62,.02],[.40,-.17],[.52,-.27],[.21,-.37]];
  const verts:number[]=[0,0,.13],colors:number[]=[1,.84,.62],faces:number[]=[];
  rim.forEach(([x,y],i)=>{verts.push(x,y,-.035*Math.abs(x));colors.push(1,.90+.10*(i%2),.80);faces.push(0,i+1,(i+1)%rim.length+1);});
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);geo.computeVertexNormals();
  const leaves=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),capacity);
  leaves.count=0;leaves.frustumCulled=false;scene.add(leaves);
  const palette=["#c04e27","#e08231","#e8ae45","#a03f30","#c7883b"].map(c=>new T.Color(c));
  const flyers:{p:T.Vector3;s:number;spin:number;age:number;rate:number}[]=[];
  const dummy=new T.Object3D();let carry=0;
  return (dt:number,time:number,gale:number)=>{
    carry+=dt*42*gale;
    while(carry>=1 && flyers.length<capacity && crowns.length){
      carry--;const p=crowns[Math.floor(rng()*crowns.length)].clone();
      p.x+=between(rng,-1.6,1.6);p.y+=between(rng,.28,1.9);p.z+=between(rng,-1.3,1.3);
      flyers.push({p,s:between(rng,.19,.42),spin:rng()*30,age:0,rate:between(rng,.75,1.45)});
    }
    carry=Math.min(carry,1);
    for(let i=flyers.length-1;i>=0;i--){
      const l=flyers[i];l.age+=dt;
      const eddy=time*1.7+l.spin,wind=(3.7+2.7*gale)*l.rate;
      l.p.x+=dt*(wind+.75*Math.sin(eddy));l.p.z+=dt*(1.35+1.45*Math.cos(eddy*.71));
      l.p.y+=dt*(-1+.94*gale*Math.sin(eddy)+.35*Math.cos(l.age*2.4));
      if(l.p.y<=surface(l.p.x,l.p.z)+.12 || Math.abs(l.p.x)>31.9 || Math.abs(l.p.z)>31.9)flyers.splice(i,1);
    }
    flyers.forEach((l,i)=>{
      dummy.position.copy(l.p);dummy.rotation.set(l.age*2.7+l.spin,l.spin+l.age*1.35,l.spin+l.age*3.1);
      dummy.scale.setScalar(l.s);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
      leaves.setColorAt(i,palette[Math.floor(l.spin)%palette.length]);
    });
    leaves.count=flyers.length;leaves.visible=leaves.count>0;
    if(leaves.visible){leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;}
    return leaves.count;
  };
}
