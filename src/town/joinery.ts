import * as T from "three";
import { beam,box,group,line,mesh,random } from "./kit";
import type {paintedFinishes} from "./painted-surfaces";
import type { IndoorSurfaces } from "./interior-surfaces";

// One shared leaf mesh has a raised midrib, rolled margins and a drooping tip.
export function roomPlant(glaze:T.Material,stem:T.Material){
  const c=document.createElement("canvas");c.width=128;c.height=256;
  const ctx=c.getContext("2d")!,wash=ctx.createLinearGradient(0,0,125,230);
  wash.addColorStop(0,"#547755");wash.addColorStop(.48,"#83915d");wash.addColorStop(.75,"#607c4f");wash.addColorStop(1,"#a18f63");
  ctx.fillStyle=wash;ctx.fillRect(0,0,128,256);
  for(let i=0;i<12;i++)for(const sign of [-1,1]){
    const y=18+i*19;ctx.beginPath();ctx.moveTo(64,y+25);ctx.quadraticCurveTo(64+sign*26,y+21,64+sign*63,y-8);
    ctx.strokeStyle=i%2?"#778e61":"#899568";ctx.lineWidth=1.35;ctx.stroke();
  }
  ctx.strokeStyle="#a4ad78";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(64,256);ctx.lineTo(64,2);ctx.stroke();
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const blade=new T.MeshStandardMaterial({map:tex,roughness:.66,side:T.DoubleSide});
  const soil=new T.MeshStandardMaterial({color:"#57483b",roughness:.98});
  const pos:number[]=[],uv:number[]=[],tri:number[]=[];
  for(let j=0;j<=10;j++)for(let i=0;i<=4;i++){
    const t=j/10,u=(i-2)/2,span=.005+.089*Math.sin(Math.PI*t)**.80;
    pos.push(u*span,.47*t-.33*t*t+.042*(1-Math.abs(u))*Math.sin(t*Math.PI),.43*t);
    uv.push((u+1)/2,t);
    if(j<10&&i<4){const a=j*5+i;tri.push(a,a+5,a+1,a+1,a+5,a+6);}
  }
  const leaf=new T.BufferGeometry();leaf.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  leaf.setAttribute("uv",new T.Float32BufferAttribute(uv,2));leaf.setIndex(tri);leaf.computeVertexNormals();
  const profile=[[.14,.015],[.17,.017],[.18,.056],[.195,.088],[.24,.31],[.245,.374],[.26,.38],[.259,.403],[.228,.409],[.217,.375]];
  const pot=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28);
  return (parent:T.Object3D,x:number,y:number,z:number,size:number)=>{
    const root=group(parent,[x,y,z]);root.scale.setScalar(size);
    mesh(root,pot,glaze,[0,0,0]);mesh(root,new T.CylinderGeometry(.223,.22,.015,24),soil,[0,.377,0]);
    const rng=random(804+Math.round((x+z+size)*19));
    // A petiole grows from a node on a shoot and tapers into the midrib.
    function shoot(points:T.Vector3[],r0:number,r1:number){
      const curve=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(curve,10,1,6,false);
      const vertices=g.attributes.position,v=new T.Vector3();
      for(let j=0;j<=10;j++){
        const t=j/10,c=curve.getPointAt(t),r=r1+(r0-r1)*(1-t)**.7;
        for(let k=0;k<=6;k++){
          const n=j*7+k;v.fromBufferAttribute(vertices,n).sub(c).multiplyScalar(r).add(c);vertices.setXYZ(n,v.x,v.y,v.z);
        }
      }
      g.computeVertexNormals();mesh(root,g,stem,[0,0,0]);return curve;
    }
    for(let branch=0;branch<3;branch++){
      const a=branch*2.39+rng()*.39,dx=Math.sin(a),dz=Math.cos(a);
      const path=shoot([new T.Vector3(.021*dx,.38,.021*dz),new T.Vector3(.083*dx,.56,.066*dz),
        new T.Vector3(.12*dx,.72+.07*branch,.15*dz),new T.Vector3(.226*dx,.87+.065*branch,.25*dz)],.019,.004);
      for(let j=0;j<4;j++){
        const t=.28+j*.205,base=path.getPoint(t),bearing=a+(j%2?1:-1)*(.58+rng()*.78);
        const span=.067+rng()*.053,tip=base.clone().add(new T.Vector3(Math.sin(bearing)*span,.047,Math.cos(bearing)*span));
        shoot([base,base.clone().lerp(tip,.53).add(new T.Vector3(0,.019,0)),tip],.009,.0034);
        const frond=mesh(root,leaf,blade,tip.toArray());frond.rotation.set(.20-t*.47,bearing,(rng()-.5)*.39,"YXZ");
        frond.scale.setScalar(.94-t*.44+rng()*.14);
      }
    }
  };
}

export function teaService(parent:T.Group,x:number,y:number,z:number,s:IndoorSurfaces,dining:boolean){
  const tray=group(parent,[x,y,z],-.12),tea=new T.MeshStandardMaterial({color:"#69522d",roughness:.21});
  const lathe=(points:number[][])=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),24);
  box(tray,[0,.024,0],[dining?1.35:1.03,.048,.56],s.darkOak,.021);
  const pot=group(tray,[-.18,.051,-.02]);
  mesh(pot,lathe([[.11,0],[.16,.03],[.206,.13],[.198,.21],[.145,.275],[.12,.28]]),s.porcelain,[0,0,0]);
  mesh(pot,lathe([[.14,.002],[.115,.045],[.038,.062],[.031,.09],[0,.096]]),s.oak,[0,.275,0]);
  const spout=mesh(pot,new T.CylinderGeometry(.043,.088,.205,16,1,true),s.porcelain,[.184,.177,.046]);spout.rotation.z=-.87;
  line(pot,[[-.16,.22,0],[-.276,.238,0],[-.296,.13,0],[-.172,.075,0]],.027,s.darkOak);
  const cup=lathe([[.048,0],[.070,.016],[.09,.09],[.086,.14],[.069,.139],[.064,.035]]);
  for(const zz of dining?[-.15,.15]:[.12]){
    mesh(tray,new T.CylinderGeometry(.129,.087,.018,20),s.indigo,[.23,.059,zz]);
    mesh(tray,cup,s.porcelain,[.23,.070,zz]);
    mesh(tray,new T.CircleGeometry(.071,20),tea,[.23,.182,zz]).rotation.x=-Math.PI/2;
  }
}

function pleatedCurtain(root:T.Group,side:number,cloth:T.Material){
  const vertices:number[]=[],uv:number[]=[],faces:number[]=[];
  const nx=22,ny=12;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny,tie=Math.exp(-((v-.39)**2)/.014);
    const x=side*(1.69+(.47-.22*tie)*(u-.5)+.12*tie);
    const z=.20+(.10+.035*v)*Math.cos(u*23+.4*Math.sin(v*3));
    vertices.push(x,.10+2.46*v+.06*Math.cos(u*22)*(1-v)**4,z);uv.push(u*.78,v*4);
    if(i<nx&&j<ny){const a=j*(nx+1)+i;faces.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();
  mesh(root,geo,cloth,[0,0,0]);
}

export function homeTrim(room:T.Group,w:number,d:number,upper:boolean,s:ReturnType<typeof paintedFinishes>){
  for(const side of [-1,1])box(room,[side*(w/2-.17),.082,0],[.07,.164,d-.28],s.wood,.013);
  box(room,[0,.082,-d/2+.18],[w-.28,.164,.072],s.wood,.012);

  const window=group(room,[upper?-2.14:-2.38,upper?.47:.78,d/2-.30],Math.PI);
  beam(window,[-2.1,2.64,.20],[2.1,2.64,.20],.038,s.walnut,.038,12);
  for(const side of [-1,1]){
    pleatedCurtain(window,side,s.washi);
    for(let i=0;i<4;i++)mesh(window,new T.TorusGeometry(.063,.013,6,14),s.walnut,[side*(1.49+i*.12),2.61,.20]);
    box(window,[side*1.81,1.06,.26],[.37,.065,.085],s.walnut,.025);
  }
}
export function shrineJoinery(room:T.Group,roof:T.Group,s:IndoorSurfaces,paper:T.MeshStandardMaterial,light:(point:T.Vector3)=>void){
  const gold=s.brass,wood=s.darkOak,cedar=s.oak;
  // Inset altar panels with metal corner straps and six-petal pierced bosses.
  for(let p=-1;p<=1;p++){
    const x=p*1.36;
    box(room,[x,2.83,-1.694],[1.28,1.13,.055],cedar,.018);
    box(room,[x,2.83,-1.65],[1.07,.92,.046],wood,.018);
    for(const side of [-1,1]){
      box(room,[x+side*.54,2.83,-1.607],[.04,.95,.034],gold,.009);
      box(room,[x,2.83+side*.46,-1.606],[1.11,.036,.033],gold,.009);
    }
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const petal=mesh(room,new T.TorusGeometry(.071,.015,6,16),gold,[x+.07*Math.cos(a),2.83+.07*Math.sin(a),-1.599]);petal.scale.y=.72;petal.rotation.z=a;}
  }
  // A timber screen frames the mirror, leaving the actual offering table clear.

  for(const x of [-2.35,2.35]){
    box(room,[x,4.68,-3.65],[.22,3.48,.29],wood,.022);
    for(const y of [3.18,5.95])box(room,[x,y,-3.63],[.256,.14,.33],gold,.016);
    const lamp=group(room,[x,0,-2.48]);
    box(lamp,[0,2.15,0],[.74,.23,.66],wood,.05);
    beam(lamp,[0,2.24,0],[0,3.91,0],.096,cedar,.068,14);
    box(lamp,[0,3.99,0],[.71,.12,.65],wood,.026);
    const shade=paper.clone();shade.emissive.set("#ffbe74");shade.emissiveIntensity=1.8;
    const diffuser=box(lamp,[0,4.33,0],[.52,.61,.49],shade,.036,false);
    light(diffuser.getWorldPosition(new T.Vector3()));
    for(const sign of [-1,1])for(let i=0;i<3;i++)box(lamp,[sign*.268,4.13+i*.19,0],[.026,.024,.5],wood);
    for(const dx of [-.26,.26])for(const dz of [-.25,.25])box(lamp,[dx,4.33,dz],[.038,.66,.038],wood);
    for(const y of [4.1,4.38,4.60])box(lamp,[0,y,.252],[.56,.027,.026],wood);
    box(lamp,[0,4.71,0],[.73,.13,.68],wood,.026);
    mesh(lamp,new T.CylinderGeometry(.065,.21,.15,8),gold,[0,4.83,0]);
  }
  for(const [y,w] of [[6.14,5.28],[6.31,5.61]])box(room,[0,y,-3.65],[w,.15,.49],wood,.025);
  box(roof,[0,6.51,0],[13.20,.11,8.28],cedar);
  for(let i=-4;i<=4;i++)box(roof,[i*1.43,6.36,0],[.094,.20,8.2],wood,.014);
  for(let i=-3;i<=3;i++)box(roof,[0,6.31,i*1.25],[13.12,.12,.11],wood,.014);
  for(const side of [-1,1])for(let i=0;i<4;i++)
    box(room,[side*6.52,4.22,-3.53+i*2.23],[.13,4.51,.13],wood,.012);
}
