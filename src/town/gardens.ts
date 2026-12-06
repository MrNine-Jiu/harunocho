import * as T from "three";
import { batch, between, group, mesh, paint, random, surface, type V } from "./kit";
import { BENCH, CARPORT, frontWalk, HOUSES, SIDEWALK_EDGE, TREES } from "./plots";
import { seasons, type Season } from "./settings";

type Botanical = "cherry" | "maple" | "azalea" | "fern";
type Sample = {x:number; y:number; z:number; size:number; yaw:number; tilt:number; roll:number; tint:number};

// A spray contains branches, leaves and blossoms, so a silhouette still has
// individual petals when the visitor moves close enough to see the bench.
function botanical(kind: Botanical,season:Season) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!, rng = random(5493 + kind.charCodeAt(0));
  const cherry = kind === "cherry", flowering = season==="spring" && (cherry || kind==="azalea");
  const leaves = season==="autumn" ? (kind==="maple"?["#b14832","#db6639","#dc8742","#e0ad55"]:["#9d703d","#d29450","#ab5940","#ceaa63"]) :
    season==="summer" ? ["#46845b","#61935a","#72994b","#9bb860","#567b4c"] :
    season==="winter" ? ["#9a977b","#b0ab8d","#a6a491"] : cherry ? ["#a5ac73","#90955e","#bec093"] :
    kind === "maple" ? ["#7c9150","#92a252","#b4bb68","#9fb66b","#687d49"] :
    ["#54714f","#758a50","#91a966","#a6b568","#698558"];
  const blossoms = cherry ? ["#ef9cb5","#ffccd5","#fff0e8","#db8da7","#ffd3e2"] : ["#d98d9f","#fff1d8","#c67886","#ffd4c8"];
  function leaf(x:number,y:number,s:number,dir:number) {
    g.save(); g.translate(x,y); g.rotate(dir);
    g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(s*.23,-s*.55,s,0); g.quadraticCurveTo(s*.62,s*.37,0,0);
    g.fillStyle = leaves[Math.floor(rng()*leaves.length)]; g.fill();
    if(s>8) { g.strokeStyle="#d2cc882f";g.lineWidth=.8;g.beginPath();g.moveTo(0,0);g.lineTo(s*.84,-.2);g.stroke(); }
    g.restore();
  }
  function flower(x:number,y:number,s:number) {
    const turn = rng()*6.28;
    for(let n=0;n<5;n++) {
      const angle = turn + n*Math.PI*2/5;
      g.save();g.translate(x,y);g.rotate(angle);
      g.fillStyle = blossoms[Math.floor(rng()*blossoms.length)];
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-s*.65,-s*.35,-s*.66,-s*1.04,-s*.17,-s*.97);
      g.lineTo(0,-s*.81);g.bezierCurveTo(s*.38,-s*1.13,s*.74,-s*.53,0,0);g.fill();g.restore();
    }
    g.fillStyle="#e4a66c";g.beginPath();g.arc(x,y,s*.19,0,Math.PI*2);g.fill();
  }
  function shoot(x:number,y:number,angle:number,length:number,depth:number) {
    const endX=x+Math.cos(angle)*length,endY=y+Math.sin(angle)*length;
    g.strokeStyle= season==="winter" ? (depth===0?"#b9aea0":"#82766e") : cherry ? (depth===2?"#785447":"#946a62") : "#68734b";
    g.lineWidth=depth*1.14+.69;g.lineCap="round";g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo((x+endX)*.5+3,(y+endY)*.5+5,endX,endY);g.stroke();
    if(depth>0) {
      for(let k=0;k<4;k++) {
        const p=.32+k*.2;
        shoot(x+(endX-x)*p,y+(endY-y)*p,angle + (k%2?1:-1)*between(rng,.43,1.03),length*between(rng,.36,.61),depth-1);
      }
    } else {
      for(let k=0;k<7;k++) {
        const p=.13+k*.13, xx=x+(endX-x)*p, yy=y+(endY-y)*p;
        if(season!=="winter" || (kind==="fern" || kind==="azalea" ? k%2===0 : k===0 && depth===0 && xx%5<1))
          leaf(xx,yy,between(rng,6,15),angle+(k%2?1:-1)*.68);
        if(flowering && rng()<(cherry?.96:.64)) flower(xx+between(rng,-6,6),yy+between(rng,-8,2),between(rng,3.8,7.2));
      }
    }
  }
  for(let i=0;i<5;i++) shoot(127+between(rng,-5,5),228+between(rng,-5,5),-Math.PI*.5+(i-2)*.255,between(rng,95,125),2);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function seasonalSpray(kind:Botanical) {
  const cache=new Map<Season,T.Texture>();
  function texture(s:Season) {
    if(!cache.has(s))cache.set(s,botanical(kind,s));
    return cache.get(s)!;
  }
  const material=new T.MeshLambertMaterial({map:texture("spring"),side:T.DoubleSide,alphaTest:.38,
    emissive:kind==="cherry"?"#654a48":"#2e422c",emissiveIntensity:.13});
  const target={value:material.map}, blend={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.nextSpray=target;shader.uniforms.seasonBlend=blend;
    // Overhanging crowns can brush the eaves but their leaf cards must not enter a room.
    const indoors=HOUSES.map(h=>"all(lessThan(abs(leafWorld.xz-vec2("+h.x+","+h.z+")),vec2("+h.width/2+","+h.depth/2+")))").join(" || ");
    shader.vertexShader="varying vec3 leafWorld;\n"+shader.vertexShader.replace("#include <project_vertex>",
      "#include <project_vertex>\nleafWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader="varying vec3 leafWorld;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",
      "#include <clipping_planes_fragment>\nif(leafWorld.y<9.2 && ("+indoors+")) discard;");
    shader.fragmentShader="uniform sampler2D nextSpray; uniform float seasonBlend;\n"+shader.fragmentShader.replace("#include <map_fragment>",
      "vec4 a=texture2D(map,vMapUv), b=texture2D(nextSpray,vMapUv); float alpha=mix(a.a,b.a,seasonBlend); diffuseColor*=vec4(mix(a.rgb*a.a,b.rgb*b.a,seasonBlend)/max(.001,alpha),alpha);");
  };
  return {material, apply(from:Season,to:Season,t:number){material.map=texture(from);target.value=texture(to);blend.value=t;},
    dispose(){cache.forEach(map=>map.dispose());}};
}

function scatter(parent:T.Object3D, geometry:T.BufferGeometry, material:T.Material, samples:Sample[], shadows:boolean) {
  if(!samples.length) return;
  const inst=new T.InstancedMesh(geometry,material,samples.length);
  const o=new T.Object3D(),color=new T.Color();
  samples.forEach((s,i)=>{
    o.position.set(s.x,s.y,s.z);
    o.rotation.set(s.tilt,s.yaw,s.roll,"YXZ");o.scale.setScalar(s.size);o.updateMatrix();
    inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,color.setRGB(s.tint,s.tint*.998,s.tint*.981));
  });
  inst.castShadow=shadows;inst.receiveShadow=true;parent.add(inst);
  return inst;
}

// One opaque tuft contains bent, tapered blades. The lighter tips catch the
// light even when seen nearly from above; the dark bases sit against the sod.
function grassTuft() {
  const rng=random(1462), vertices:number[]=[], colors:number[]=[], faces:number[]=[];
  const base=new T.Color("#607947"), middle=new T.Color("#93ac61"), tip=new T.Color("#bed282");
  for(let i=0;i<12;i++){
    const a=i*2.40+rng()*.55, ca=Math.cos(a),sa=Math.sin(a), radius=rng()*.25;
    const x=ca*radius,z=sa*radius,h=.24+rng()*.36,w=.025+rng()*.03,lean=.12+rng()*.25;
    const k=vertices.length/3;
    vertices.push(x-sa*w,0,z+ca*w,x+sa*w,0,z-ca*w,
      x+ca*lean*.31-sa*w*.67,h*.68,z+sa*lean*.31+ca*w*.67,
      x+ca*lean*.31+sa*w*.67,h*.68,z+sa*lean*.31-ca*w*.67,
      x+ca*lean,h,z+sa*lean);
    for(const color of [base,base,middle,middle,tip]) colors.push(color.r,color.g,color.b);
    faces.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);geo.computeVertexNormals();
  return geo;
}

function barkFinish() {
  const rng=random(7219), canvas=document.createElement("canvas");
  canvas.width=256;canvas.height=512;
  const g=canvas.getContext("2d")!;
  g.fillStyle="#796855";g.fillRect(0,0,256,512);
  // Broken lengthwise fissures and short lenticels remain readable at window distance.
  for(let i=0;i<1350;i++){
    const x=rng()*266-5,y=rng()*540-22,len=4+38*rng(),bend=4*rng()-2;
    g.strokeStyle=i%3?"rgba(61,45,42,.31)":"rgba(211,185,144,.32)";
    g.lineWidth=.45+rng()*1.45;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+bend*2,y+len*.58,x+bend,y+len);g.stroke();
    if(i%4===0) {
      g.fillStyle="rgba(189,174,143,.49)";g.fillRect(x+2,y+.8,2+rng()*5,.9);
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.034,roughness:.94});
}

// Sweep an irregular cross-section along the centreline; radii are measured at
// the control points. The buttress at the foot flows into the trunk surface.
function woodyLimb(parent:T.Group,material:T.Material,points:V[],radii:number[],phase:number,roots?:number[]) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const sides=roots?22:11, rows=(points.length-1)*3;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const u=new T.Vector3(),v=new T.Vector3();
  for(let j=0;j<=rows;j++){
    const t=j/rows, p=path.getPoint(t),axis=path.getTangent(t);
    u.set(0,0,1).cross(axis).normalize();v.crossVectors(axis,u);
    const k=t*(radii.length-1),n=Math.min(Math.floor(k),radii.length-2);
    const radius=T.MathUtils.lerp(radii[n],radii[n+1],k-n);
    for(let i=0;i<=sides;i++){
      const a=i/sides*Math.PI*2, ridge=Math.cos(a*5+phase+.48*t);
      const root=roots?Math.max(...roots.map(angle=>Math.pow(Math.max(0,Math.cos(a-angle)),14)))*Math.exp(-t*19)*1.08:0;
      const r=radius*(1+.041*ridge+.036*Math.sin(3*a+phase-t)+root);
      positions.push(...p.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray());
      uv.push(i/sides,t*(roots?2:1));
      if(j<rows && i<sides){
        const a0=j*(sides+1)+i,b=a0+sides+1;
        indices.push(a0,a0+1,b,b,a0+1,b+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();mesh(parent,geo,material,[0,0,0]);
}

export function buildGardens(scene:T.Scene, _terrain:T.Group, parkCurve:T.CatmullRomCurve3,pick:T.Material) {
  const rng=random(30691), range=(a:number,b:number)=>between(rng,a,b);
  const treeSpots:[T.Vector3,T.Object3D,T.Object3D[]][]=[];
  const crowns:{mesh:T.Group;root:T.Group;phase:number}[]=[];
  const beds=group(scene,[0,0,0]), trees=group(scene,[0,0,0]);
  const bark=barkFinish();
  const sprays={cherry:seasonalSpray("cherry"),maple:seasonalSpray("maple"),azalea:seasonalSpray("azalea"),fern:seasonalSpray("fern")};
  const card=new T.PlaneGeometry(1,1).translate(0,.38,0);
  function tree(x:number,z:number,height:number,spread:number,cherry:boolean,interactive=false) {
    const trunk=group(trees,[0,0,0]);
    const r=height*.039;
    const center:V=[x+range(-.24,.24),height*.33,z+range(-.21,.21)];
    const roots=Array.from({length:5},()=>range(0,6.28));
    const twist=x*.64+z*.41, leanX=Math.cos(twist)*r,leanZ=Math.sin(twist)*r;
    const spine:V[]=[[x,-.075,z],[x+leanX*.19,.40,z+leanZ*.15],
      [x+leanX*.56,height*.19,z+leanZ*.37],center,
      [center[0]-leanX*.7,height*.48,center[2]+leanZ*.6],
      [center[0]-leanX*1.8,height*.69,center[2]+leanZ*1.1]];
    woodyLimb(trunk,bark,spine,[r*1.52,r*1.19,r,r*.84,r*.55,r*.075],twist,roots);
    const canopy=group(trees,[x,height*.5,z]);
    const samples:Sample[]=[];
    const spin=rng()*6.28;
    for(let b=0;b<9;b++) {
      const az=spin+b*2.40+range(-.28,.28);
      // Lower limbs spread horizontally, central limbs rise to the crown.
      const fraction=b/9, span=spread*(.92-fraction*.65);
      const elbow:V=[center[0]+Math.cos(az)*span*.52,height*(.43+.26*fraction),center[2]+Math.sin(az)*span*.52];
      const rise=height*(.265+.20*fraction);
      const joint:V=[center[0]-.53*leanX*fraction,rise,center[2]+.45*leanZ*fraction];
      woodyLimb(trunk,bark,[joint,[joint[0]+Math.cos(az+.20)*span*.26,rise+(elbow[1]-rise)*.35,joint[2]+Math.sin(az+.20)*span*.26],elbow],
        [r*(.66-.21*fraction),r*(.49-.11*fraction),r*.29],az);
      for(let f=0;f<3;f++) {
        const a=az+(f-1)*.55;
        const tip:V=[elbow[0]+Math.cos(a)*span*.58,height*(.58+.29*fraction)+range(-.23,.29),elbow[2]+Math.sin(a)*span*.58];
        woodyLimb(trunk,bark,[elbow,[(elbow[0]+tip[0])/2+.17*Math.cos(a+.9),(elbow[1]+tip[1])/2-.14,(elbow[2]+tip[2])/2],tip],
          [r*.30,r*.20,r*.044],a);
        const cloud=spread*(.23+.05*rng());
        for(let k=0;k<(cherry?14:17);k++){
          const turn=range(0,6.28),rad=Math.sqrt(rng())*cloud,up=range(-.3,.94)*cloud;
          samples.push({x:tip[0]-x+Math.cos(turn)*rad,y:tip[1]-height*.5+up,z:tip[2]-z+Math.sin(turn)*rad,
            size:range(.30,.53)*spread,yaw:turn,tilt:range(-.95,.37),roll:range(-.72,.72),tint:range(.67,1.12)+.05*up});
        }
      }
    }
    scatter(canopy,card,cherry?sprays.cherry.material:sprays.maple.material,samples,true);
    batch(trunk);
    const root=group(trees,[x,0,z]);
    root.attach(trunk);root.attach(canopy);
    crowns.push({mesh:canopy,root,phase:rng()*6.28});
    if(interactive) {
      const center=new T.Vector3(x,height*.71,z);
      const hit=mesh(trees,new T.SphereGeometry(1,12,8),pick,center.toArray(),false);hit.scale.set(spread*1.13,height*.32,spread*1.13);
      treeSpots.push([center,hit,[root]]);
    }
  }
  tree(TREES[0][0],TREES[0][1],8.5,4.0,true,true);
  tree(TREES[1][0],TREES[1][1],7.8,3.8,true,true);
  const backTrees=[[-28.9,-26.5,11.0,3.0,1],[-24,-28.8,11.8,3.1,1],[-16.8,-30.87,8.7,1.75,0],[-7.9,-30.2,7.5,1.5,0],
    [-29.15,10.8,6.5,1.92,0],[-29.0,-7.5,8.3,2.5,0],[-29.1,-18.0,8.9,2.4,0],
    [10.4,-25,8.8,2.7,0],[12,-28.8,10.8,3.1,1],[28.4,-29.7,12.2,2.85,1],
    [30.15,-21.0,8.2,1.63,0],[29.8,-17,5.0,1.48,0],[-29.3,17,5.8,2.0,0]];
  backTrees.forEach(([x,z,h,s,pink])=>tree(x,z,h,s,Boolean(pink)));
  // Layer small deciduous trees in the gaps between houses and along the
  // shrine perimeter. Keep tall canopies off the middle of the park.
  for(const [x,z,h,s] of [
    [-28.7,-12.5,5.7,1.82],[-26.8,-3.45,5.4,1.68],[-22.8,-18.3,6.7,2.13],
    [-13.7,11.85,4.6,1.50],[-20.9,-29.5,5.8,1.82],
    [17.1,-30.0,6.1,1.61],[23.4,-30.3,5.1,1.38],[9.3,-19.6,5.6,1.82],
    [14.2,3.3,5.9,2.45],[10.7,27.2,4.7,1.94],[28.4,1.6,4.2,1.64],
  ]) tree(x,z,h,s,false);
  tree(28.45,16.8,6.6,2.47,true,true);

  const leafSamples:Sample[]=[], flowerSamples:Sample[]=[], stones:Sample[]=[], petals:Sample[]=[];
  const broadLeaves:Sample[]=[];
  const flowers:Sample[][]=[[],[],[]];
  const curveSamples=parkCurve.getSpacedPoints(56);
  const walks=HOUSES.map(frontWalk);
  const avoidWalk=(x:number,z:number)=>curveSamples.some(p=>(p.x-x)**2+(p.z-z)**2<1.85**2)
    || (x>11.48 && x<23.6 && Math.abs(z-23.30)<1.43);
  function plantingGround(x:number,z:number,margin:number) {
    const inside=(left:number,right:number,back:number,front:number)=>
      x>left-margin && x<right+margin && z>back-margin && z<front+margin;
    if(Math.abs(x)>31.68-margin || Math.abs(z)>31.68-margin || (x>SIDEWALK_EDGE-margin && x<6.65+margin)) return false;
    if(x<0){
      if(inside(-31.41,-6.79,14.26,31.63) || inside(-7.54,-6.85,-30.75,13.62)
        || inside(CARPORT.x-CARPORT.depth/2,SIDEWALK_EDGE,CARPORT.z-CARPORT.width/2,CARPORT.z+CARPORT.width/2))return false;
      if(walks.some(w=>inside(w.left,w.right,w.centerZ-w.halfWidth,w.centerZ+w.halfWidth)))return false;
      return !HOUSES.some((h,i)=>{
        const facade=h.z+h.depth/2;
        return inside(h.x-h.width/2-.19,h.x+h.width/2+.19,h.z-h.depth/2-.23,facade+.23)
          || inside(h.x-h.width/2-1.2,walks[i].left,facade+.94,facade+1.28);
      });
    }
    return !inside(6.35,29.85,-17.27,-6.03) && !inside(13.13,29.07,-28.56,-16.82)
      && !inside(BENCH.x-1.55,BENCH.x+1.55,BENCH.z-.55,BENCH.z+.55) && !avoidWalk(x,z);
  }
  function bed(x:number,z:number,rx:number,rz:number,hasFlowers:boolean,rocks:boolean) {
    for(let i=0;i<Math.ceil(rx*rz*20);i++){
      const angle=rng()*6.28, dist=Math.sqrt(rng());
      const px=x+Math.cos(angle)*dist*rx,pz=z+Math.sin(angle)*dist*rz;
      if(!plantingGround(px,pz,.47))continue;
      const rise=.045+(1-dist)*.26;
      const flowering=hasFlowers && rng()<.49;
      (flowering?flowerSamples:leafSamples).push({x:px,y:rise,z:pz,size:range(.49,1.13)*(1.25-dist*.25),yaw:angle,
        tilt:range(-.7,.38),roll:range(-.4,.4),tint:range(.74,1.13)});
      for(let n=0;n<4;n++){
        const a=range(0,6.28),r=range(.06,.3);
        broadLeaves.push({x:px+Math.sin(a)*r,y:rise+range(.05,.27),z:pz+Math.cos(a)*r,
          size:range(.22,.5),yaw:a,tilt:range(-1.06,-.23),roll:range(-.48,.46),tint:range(.58,1.26)});
      }
      if(flowering){
        const patch= Math.sin(px*2.8)+Math.cos(pz*1.9);
        const palette=patch<-.69?0:patch>.51?2:1;
        for(let n=0;n<3;n++) flowers[palette].push({x:px+range(-.15,.15),y:rise+range(.35,.73),z:pz+range(-.15,.15),
          size:range(.095,.18),yaw:range(0,6.28),tilt:range(-1.4,-.48),roll:range(-.44,.44),tint:range(.77,1.1)});
      }
    }
    if(rocks) for(let i=0;i<Math.ceil(rx+rz)*2;i++){
      const angle=rng()*6.28;
      const px=x+Math.cos(angle)*rx, pz=z+Math.sin(angle)*rz;
      if(plantingGround(px,pz,.62))stones.push({x:px,y:.09,z:pz,size:range(.29,.64),yaw:angle,tilt:range(-.3,.3),roll:range(-.4,.4),tint:range(.7,1.2)});
    }
  }
  const border=[
    [8.6,29.1,1.55,1.9],[14,30.0,3.9,1.07],[29.4,28.8,1.6,2.6],[29.5,22.4,1.6,2.3],[28.6,6.8,1.6,2.2],
    [29.65,-3.9,1.48,2.4],[27.5,-5.8,2.15,1.08],[16,-4.4,3.4,1.52],[10.2,-3.8,2.16,1.14],
    [7.9,.1,1.0,3.3],[8.1,9.1,1.03,4.1],[7.9,20.6,.93,2.75],[27.9,11.6,1.22,2.35],
    [9.4,-20.5,2.0,2.6],[29.6,-9,1.15,2.15],[30.2,15.9,.79,3.1],
    [9.2,-16.8,1.65,1.2],[15,-15.8,1.35,1.03],[26.9,-16.9,2.1,1.1],[28.5,-28.7,1.5,1.55],
    [-29.9,19.6,.92,2.75],[-27.5,13.4,2.2,.8],[-30.1,8.7,.7,1.48],[-26.3,9.7,1.43,.79],
    [-16.7,6.9,.68,1.2],[-11.4,5.2,1.48,.85],[-15.5,-1.4,.84,1.1],[-14.3,-6.15,.9,.56],
    [-12.6,-14.7,.84,2.05],[-9,-15,.85,1.27],[-8.6,-11.3,.85,2.05],
    [-26.6,-15.6,1.6,1.0],[-23,-22.8,1.74,2.58]];
  border.forEach(([x,z,rx,rz],i)=>bed(x,z,rx,rz,i%6!==1,i%3!==0));
  // Interlocking sweeps of underplanting: shade foliage behind the houses
  // and shrine, flowering drifts in the sunnier corners of the pocket park.
  for(const [x,z,rx,rz,flower] of [
    [-29.8,-11.5,1.5,5.1,0],[-27.1,-15.9,2.9,2.1,1],[-28.1,-3.6,2.6,1.3,0],
    [-22.8,-19.0,2.7,2.2,0],[-25.7,-23.1,2.7,2.6,1],[-24.4,-29.4,4.8,1.4,0],
    [-21.8,-1.95,3.1,1.32,1],[-14.7,10.9,2.4,1.65,0],[-11.2,-9.35,1.63,3.1,0],
    [-30.84,3.5,.46,3.63,0],
    [11.2,-23.6,1.6,4.2,0],[16.2,-30.15,3.7,1.12,0],[22.0,-30.05,3.25,1.28,1],
    [27.2,-30.0,2.6,1.17,0],[30.23,-24.3,.77,3.35,0],[8.7,-28.6,1.6,2.05,0],
    [12.2,3.75,2.75,2.15,0],[15.3,1.75,2.45,1.55,1],[16.8,3.7,1.7,1.55,0],
    [28.7,17.1,2,2.9,0],[28.0,20.2,1.7,1.52,1],[10.2,26.85,1.95,2.25,0],
    [13.6,28.4,1.84,1.35,1],[12.4,13.65,1.80,1.4,0],[17.4,17.95,1.58,1.35,0],
  ]) bed(x,z,rx,rz,Boolean(flower),false);

  // Jitter within cells, then follow broad patches of taller and shorter
  // growth. All blades share one instanced draw and receive existing shadows.
  const turf:Sample[]=[], grassRng=random(9813);
  for(let ix=-32;ix<32;ix+=.56)for(let iz=-32;iz<32;iz+=.56){
    const x=ix+grassRng()*.56,z=iz+grassRng()*.56;
    if(!plantingGround(x,z,.34))continue;
    const swale=(Math.sin(x*.66+Math.cos(z*.40))+Math.sin(z*.48-x*.31)+2)*.25;
    if(grassRng()>.46+.52*swale)continue;
    turf.push({x,y:.036,z,size:(.26+.58*swale)*(.77+.43*grassRng()),yaw:grassRng()*Math.PI*2,
      tilt:0,roll:0,tint:.78+.27*grassRng()});
  }
  const blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  scatter(beds,grassTuft(),blades,turf,false);
  scatter(beds,card,sprays.fern.material,leafSamples,false);
  scatter(beds,card,sprays.azalea.material,flowerSamples,false);
  const foldedLeaf=new T.BufferGeometry();
  foldedLeaf.setAttribute("position",new T.Float32BufferAttribute([0,0,0, -.30,.49,-.12, 0,.56,.044, .30,.49,-.12, 0,1,-.08],3));
  foldedLeaf.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);foldedLeaf.computeVertexNormals();
  scatter(beds,foldedLeaf,new T.MeshLambertMaterial({color:"#758e58",side:T.DoubleSide}),broadLeaves,false);
  const petalsFront=new T.Shape();
  for(let i=0;i<25;i++){
    const a=i*Math.PI*2/25,r=.67+.30*Math.cos(a*5);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(i===0)petalsFront.moveTo(x,y);else petalsFront.lineTo(x,y);
  }
  petalsFront.closePath();
  const daisy=new T.ShapeGeometry(petalsFront);
  const blooms=["#ecbac9","#e79bb1","#f9e9c8"].map((color,i)=>{
    const m=new T.MeshLambertMaterial({color,side:T.DoubleSide,emissive:"#76484a",emissiveIntensity:.12});
    return scatter(beds,daisy,m,flowers[i],false);
  });
  const granite=new T.IcosahedronGeometry(1,0).scale(1,.73,.83);
  scatter(beds,granite,surface("#a4a08b","gravel"),stones,true);

  for(let i=0;i<355*treeSpots.length;i++){
    const [center]=treeSpots[i%treeSpots.length],angle=range(0,6.28),len=Math.sqrt(rng())*range(4,11);
    const x=center.x+Math.cos(angle)*len,z=center.z+Math.sin(angle)*len;
    if(x<4.8 || x>31.4 || z>31.4 || avoidWalk(x,z))continue;
    petals.push({x,y:.065,z,size:range(.039,.127),yaw:angle,tilt:-Math.PI/2+.05,roll:0,tint:range(.68,1.15)});
  }
  const petalGeometry=new T.CircleGeometry(1,6).scale(.6,.95,1);
  const litterMaterial=paint("#f3c6cd"), litter=scatter(beds,petalGeometry,litterMaterial,petals,false);
  const groundTones=["#ffffff","#c4f3b2","#efb77e","#e1e2d4"].map(c=>new T.Color(c));
  const fallenTones=["#f3c6cd","#7b994b","#dc914e","#e6e6dd"].map(c=>new T.Color(c));
  const lawnTints=[new T.Color(1,1,1),new T.Color(.78,1.08,.75),new T.Color(1.38,.88,.62),new T.Color(1.92,1.59,1.92)];
  function applySeason(from:Season,to:Season,t:number,lawn:T.MeshStandardMaterial,original:T.Color) {
    const a=seasons.indexOf(from), b=seasons.indexOf(to);
    Object.values(sprays).forEach(spray=>spray.apply(from,to,t));
    lawn.color.lerpColors(lawnTints[a],lawnTints[b],t).multiply(original);
    blades.color.lerpColors(groundTones[a],groundTones[b],t);
    litterMaterial.color.lerpColors(fallenTones[a],fallenTones[b],t);
    const amount=(levels:number[])=>T.MathUtils.lerp(levels[a],levels[b],t);
    if(litter)litter.count=Math.floor(petals.length*amount([1,.10,1,.23]));
    blooms.forEach((mesh,i)=>{if(mesh)mesh.count=Math.floor(flowers[i].length*amount([1,.50,.11,0]));});
  }
  return {treeSpots,crowns,applySeason,disposeSeasons:()=>Object.values(sprays).forEach(s=>s.dispose()),
    layers:[{node:beds,delay:.83,lift:0},{node:trees,delay:1.68,lift:0}]};
}
