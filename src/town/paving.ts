import * as T from "three";
import { paint, random, surface, type V } from "./kit";

export function groundFinish(kind: "lawn" | "road") {
  if(kind==="lawn"){
    const lawn=surface("#889576","grass",7);
    lawn.bumpScale=.012;
    // Retain the hand-painted grass detail without giant clouds on the turf.
    lawn.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",
        "diffuseColor.rgb *= mix(vec3(.49,.59,.29), texture2D(map,vMapUv).rgb, .48);");
    };
    return lawn;
  }
  const rng=random(726),c=document.createElement("canvas");
  c.width=c.height=512;
  const ctx=c.getContext("2d")!,data=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const offset=(y*512+x)*4;
    const grain=(rng()-.5)*22+(rng()<.015?-23:0);
    const fleck=grain+1.7*Math.cos(x*Math.PI/128)*Math.sin(y*Math.PI/256);
    data.data[offset]=109+fleck;data.data[offset+1]=111+fleck;
    data.data[offset+2]=117+fleck;data.data[offset+3]=255;
  }
  ctx.putImageData(data,0,0);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.wrapS=map.wrapT=T.RepeatWrapping; map.repeat.set(1.3,9.4);
  const asphalt=paint("#eeedf0",.94);asphalt.map=map;asphalt.bumpMap=map;asphalt.bumpScale=.009;
  return asphalt;
}

// Neighbouring stones share a slightly irregular network of joints. Keeping the
// cross-sections perpendicular to the curve preserves a consistent walking width.
export function layGardenPath(parent: T.Object3D, park: T.CatmullRomCurve3, materials: T.Material[]) {
  const rng = random(893);
  function pave(curve: T.CatmullRomCurve3, width: number, rows: number, start = 0, end = 1) {
    const sides = [-.5, -.065, .5];
    let previous: T.Vector3[] = [];
    for (let i = 0; i <= rows; i++) {
      const u = T.MathUtils.lerp(start, end, i / rows);
      const center = curve.getPointAt(u), tangent = curve.getTangentAt(u);
      const right = new T.Vector3(tangent.z, 0, -tangent.x);
      const section = sides.map((edge, index) => {
        const stagger = i === 0 || i === rows ? 0 : (rng() - .5) * .48;
        const breadth = edge * width + (index === 1 ? (rng() - .5) * .54 : (rng() - .5) * .19);
        return center.clone().addScaledVector(right, breadth).addScaledVector(tangent, stagger);
      });
      if (i > 0) for (let j = 0; j < 2; j++) {
        const corners = [previous[j], previous[j+1], section[j+1], section[j]];
        const middle = corners.reduce((a,b) => a.add(b),new T.Vector3()).multiplyScalar(.25);
        const top = .123 + rng() * .033;
        const shape = new T.Shape();
        const contour: T.Vector3[] = [];
        for (let k=0; k<4; k++) {
          const a = corners[k].clone().lerp(middle,.039);
          contour.push(a.clone().lerp(corners[(k+3)%4], .13+rng()*.08), a.clone().lerp(corners[(k+1)%4], .12+rng()*.09));
        }
        contour.forEach((p,k) => k ? shape.lineTo(p.x-middle.x,middle.z-p.z) : shape.moveTo(p.x-middle.x,middle.z-p.z));
        shape.closePath();
        const geo = new T.ExtrudeGeometry(shape,{depth: .07, bevelEnabled: true, bevelSize:.016,bevelThickness:.014,bevelSegments:1});
        geo.rotateX(-Math.PI/2);
        const stone = new T.Mesh(geo, materials[Math.floor(rng()*materials.length)]);
        stone.position.set(middle.x,top-.07,middle.z);
        stone.receiveShadow = true;
        parent.add(stone);
      }
      previous = section;
    }
  }
  pave(park,2.36,35,0,.948);
  const branch: V[] = [[12.3,.08,23.35],[15.3,.08,23.65],[18.8,.08,23.4],[22.9,.08,22.6]];
  pave(new T.CatmullRomCurve3(branch.map(p=>new T.Vector3(...p))),1.48,10);
}
