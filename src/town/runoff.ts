import * as T from "three";
import { between, random } from "./kit";

type Outlet={center:number;width:number;edge:number;phase:number;reach:number;speed:number};

function bankPoint(edge:number,side:number,out:number,y:number):[number,number,number]{
  switch(edge){case 0:return [side,y,out];case 1:return [out,y,-side];case 2:return [-side,y,-out];default:return [-out,y,side];}
}

// A shallow feed curves over the coping and becomes a gravity-driven sheet.
// Side faces and a thin reverse skin give it thickness when seen along the edge.
function sheetGeometry(outlets:Outlet[]){
  const pos:number[]=[],uv:number[]=[],data:number[]=[],axis:number[]=[],faces:number[]=[];
  const columns=24,rows=27;
  for(const o of outlets){
    const start=pos.length/3,grid=(columns+1)*(rows+1);
    for(let skin=0;skin<2;skin++)for(let j=0;j<=rows;j++)for(let k=0;k<=columns;k++){
      const t=j/rows,u=k/columns;
      const approach=Math.min(1,t/.31),drop=Math.max(0,(t-.31)/.69);
      const out=30.48+1.55*approach+o.reach*drop;
      const height=.105+.018*Math.sin(approach*Math.PI)-.035*approach**4-2.48*drop*drop;
      const width=o.width*(1.30-.27*approach-.22*drop);
      const edgeNoise=1+.09*Math.sin(t*10+o.phase)+.049*Math.sin(t*16+o.phase*1.6);
      const side=o.center+(u-.5)*width*edgeNoise+.06*Math.sin(6*t+o.phase)*drop;
      const thickness=.015+.055*Math.sin(Math.PI*u)*Math.exp(-((t-.38)**2)/.075);
      pos.push(...bankPoint(o.edge,side,out-skin*thickness*approach,height-skin*thickness*(1-drop)));
      uv.push(u,t);data.push(o.phase,o.speed,width);
      axis.push(...bankPoint(o.edge,1,0,0),...bankPoint(o.edge,0,1,0));
    }
    // Build both sides with opposite winding. The top skin faces out/up.
    function patch(a:number,b:number,c:number,d:number){faces.push(a,b,c,b,d,c);}
    for(let j=0;j<rows;j++)for(let k=0;k<columns;k++){
      const a=start+j*(columns+1)+k,b=a+1,c=a+columns+1,d=c+1;
      patch(a,c,b,d);patch(a+grid,b+grid,c+grid,d+grid);
      if(k===0)patch(a,a+grid,c,c+grid);
      if(k===columns-1)patch(b,d,b+grid,d+grid);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setAttribute("flowData",new T.Float32BufferAttribute(data,3));
  const axes=new T.InterleavedBuffer(new Float32Array(axis),6);
  g.setAttribute("alongBank",new T.InterleavedBufferAttribute(axes,3,0));g.setAttribute("outward",new T.InterleavedBufferAttribute(axes,3,3));
  g.setIndex(faces);g.computeVertexNormals();return g;
}

export type RefractionSource={color:T.Texture;pixel:T.Vector2};
export function edgeRunoff(scene:T.Scene,source:RefractionSource){
  const rng=random(37125),outlets:Outlet[]=[];
  for(let edge=0;edge<4;edge++){
    for(const [at,width] of [[-23,.80],[-13,1.55],[-3.1,2.85],[3.4,1.65],[15,.95],[25,1.35]]){
      outlets.push({edge,center:at+between(rng,-1.3,1.3),width:width*between(rng,.72,1.23),phase:rng()*31,
        reach:between(rng,.48,.84),speed:between(rng,.77,1.21)});
    }
  }
  const tick={value:0},amount={value:0},daylight={value:1};
  const material=new T.MeshPhysicalMaterial({color:"#c1d4d1",roughness:.12,metalness:0,ior:1.333,
    clearcoat:.42,clearcoatRoughness:.16,side:T.FrontSide,depthWrite:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.spillTime=tick;shader.uniforms.spillAmount=amount;
    shader.uniforms.behind={value:source.color};shader.uniforms.texel={value:source.pixel};
    shader.uniforms.spillSky={value:scene.environment};shader.uniforms.daylight=daylight;
    shader.vertexShader=`uniform float spillTime,spillAmount;
      attribute vec3 flowData,alongBank,outward;
      varying vec2 waterUv;varying vec3 run;
      `+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        waterUv=uv;run=flowData;
        float flight=smoothstep(.24,1.,uv.y);
        float phase=flowData.x+spillTime*flowData.y;
        float packet=sin(uv.y*16.-phase*5.+.65*sin(uv.x*11.+phase));
        float braid=sin(uv.x*15.+1.9*sin(uv.y*9.-phase*2.));
        transformed+=outward*(.044*packet+.030*braid)*flight;
        transformed+=alongBank*((uv.x-.5)*flowData.z*(spillAmount-1.)*.86+.080*sin(uv.y*8.-phase*2.3)*flight);
        transformed.y+=.011*packet+.042*braid*flight;`);
    shader.fragmentShader=`uniform float spillTime,spillAmount,daylight;uniform sampler2D behind,spillSky;uniform vec2 texel;
      varying vec2 waterUv;varying vec3 run;
      float wHash(vec2 p){return fract(sin(dot(p,vec2(73.71,191.17)))*8715.31);}
      float wNoise(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(wHash(k),wHash(k+vec2(1,0)),f.x),mix(wHash(k+vec2(0,1)),wHash(k+1.),f.x),f.y);}
      `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 q=waterUv;float fall=smoothstep(.28,1.,q.y);
        float transit=spillTime*run.y;
        vec2 adv=vec2(q.x*run.z*5.+run.x, q.y*4.8-transit*3.);
        float meander=wNoise(adv*vec2(.36,.82));
        float ropes=wNoise(vec2(adv.x*1.75+meander*1.8,adv.y*.56));
        float beads=wNoise(vec2(adv.x*2.45+meander*.7,adv.y*1.45));
        float border=min(q.x,1.-q.x);
        float threshold=.012+.045*(1.-spillAmount)+.034*fall*meander;
        float tail=smoothstep(.74,.99,q.y);
        if(border<threshold || ropes+beads*.28<fall*fall*.56+tail*.36+.25*(1.-spillAmount))discard;
        float foam=smoothstep(.67,.94,beads)*smoothstep(.45,.78,ropes)*(.20+.8*fall);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.96,.95),foam*.56);
        `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float ribs=sin(q.x*run.z*23.+meander*6.+sin(adv.y*.41));
        float ripple=(meander*.28+ropes*.64+beads*.24+ribs*.11)*(.048+.093*fall);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
        vec3 r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1);
        normal=normalize(max(abs(det),1.e-9)*normal-sign(det)*(dFdx(ripple)*r1+dFdy(ripple)*r2));`)
      .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor+=foam*.29;`)
      .replace("#include <transmission_fragment>",`#include <transmission_fragment>
        vec3 V=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
        float fresnel=.0204+.9796*pow(1.-clamp(abs(dot(normal,V)),0.,1.),5.);
        float thickness=.28+.72*(1.-pow(abs(q.x*2.-1.),2.));
        vec2 delta=(normal.xy*.7+vec2(ropes-.5,meander-.5)*.45)*(.003+.011*fall)*thickness;
        vec3 backdrop=texture2D(behind,clamp(gl_FragCoord.xy*texel+delta,.001,.999)).rgb;
        float flash=smoothstep(.50,.96,ribs)*smoothstep(.46,.87,beads+.16*meander)*(.10+.49*fall);
        vec3 ray=normalize((vec4(reflect(-V,normal),0.)*viewMatrix).xyz);
        vec2 skyUv=vec2(atan(ray.z,ray.x)*.15915494+.5,asin(clamp(ray.y,-1.,1.))*.31830989+.5);
        vec3 sky=texture2D(spillSky,skyUv).rgb*mix(vec3(.07,.13,.24),vec3(.88,.96,1.),daylight);
        sky*=mix(.23,1.14,smoothstep(-.4,.3,ray.y));
        vec3 skyLight=reflectedLight.indirectDiffuse+.40*reflectedLight.directDiffuse;
        totalDiffuse=mix(backdrop*mix(vec3(1.),vec3(.83,.94,.97),thickness*.56),sky,fresnel);
        totalDiffuse+=skyLight*(flash*.72+foam*.31);
        `);
  };
  const root=new T.Group();scene.add(root);
  const sheet=new T.Mesh(sheetGeometry(outlets),material);sheet.layers.set(2);sheet.receiveShadow=true;root.add(sheet);
  // Detached rivulets continue on ballistic paths and break into accelerating drops.
  const beadMat=new T.MeshPhysicalMaterial({color:"#adcbd0",roughness:.085,clearcoat:1,transparent:true,opacity:.62,depthWrite:false});
  const samples=outlets.flatMap(o=>Array.from({length:11},()=>({o,u:between(rng,-.42,.42),offset:rng(),radius:between(rng,.016,.041)})));
  const dropProfile=[[0,-1],[.66,-.84],[.95,-.48],[1,-.12],[.79,.37],[.38,.70],[0,1.05]];
  const drops=new T.InstancedMesh(new T.LatheGeometry(dropProfile.map(([r,y])=>new T.Vector2(r,y)),10),beadMat,samples.length);
  drops.layers.set(2);drops.frustumCulled=false;root.add(drops);const dummy=new T.Object3D();
  return (time:number,flow:number,sun:number)=>{
    root.visible=flow>.055;if(!root.visible)return;
    tick.value=time;amount.value=flow;daylight.value=sun;
    let n=0;
    for(const s of samples){
      if(Math.abs(s.u)>.1+.34*flow)continue;
      const o=s.o,t=(time*(1.36+.33*o.speed)+s.offset)%1;
      const y=-.16-2.16*t*t;
      dummy.position.set(...bankPoint(o.edge,o.center+s.u*o.width+.053*Math.sin(o.phase+5*t),32.13+(.28+o.reach)*t,y));
      dummy.scale.set(s.radius,s.radius*(1.8+3.1*t),s.radius);dummy.updateMatrix();drops.setMatrixAt(n++,dummy.matrix);
    }
    drops.count=n;drops.instanceMatrix.needsUpdate=true;
  };
}
