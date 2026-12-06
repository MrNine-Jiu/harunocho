import * as T from "three";
import { CROSSING, HALF, random } from "./kit";

// Project the actual sloping roofs once. Snow on the ground under an eave and
// precipitation seen through an upstairs window use the same shelter heights.
export function roofHeights(roofs:T.Object3D[]) {
  const size=256, step=2*HALF/size, grid=new Uint8Array(size*size);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const roof of roofs){
    roof.updateWorldMatrix(true,true);
    roof.traverse(o=>{
      if(!(o instanceof T.Mesh) || !o.material.visible)return;
      const pos=o.geometry.attributes.position,idx=o.geometry.index;
      const count=idx?idx.count:pos.count;
      for(let i=0;i<count;i+=3){
        a.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
        const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
        if(Math.abs(det)<.001)continue;
        const x0=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)+HALF)/step-.5)),x1=Math.min(size-1,Math.floor((Math.max(a.x,b.x,c.x)+HALF)/step-.5));
        const z0=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)+HALF)/step-.5)),z1=Math.min(size-1,Math.floor((Math.max(a.z,b.z,c.z)+HALF)/step-.5));
        for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
          const dx=(x+.5)*step-HALF-a.x,dz=(z+.5)*step-HALF-a.z;
          const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
          if(u>=0 && v>=0 && u+v<=1){
            const key=z*size+x;
            grid[key]=Math.max(grid[key],Math.round((a.y+u*(b.y-a.y)+v*(c.y-a.y))*12));
          }
        }
      }
    });
  }
  const texture=new T.DataTexture(grid,size,size,T.RedFormat);
  texture.needsUpdate=true;
  return {texture, at(x:number,z:number){
    const ix=Math.floor((x+HALF)/step),iz=Math.floor((z+HALF)/step);
    return ix>=0&&iz>=0&&ix<size&&iz<size?grid[iz*size+ix]/12:0;
  }};
}

export function winterSurfaces(outdoors:T.Object3D[],height:ReturnType<typeof roofHeights>) {
  const cover={value:0},shelter={value:height.texture},seen=new Set<T.Material>();
  for(const root of outdoors) root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const m=o.material;
    if(!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || seen.has(m) || m.transparent)return;
    seen.add(m);
    const previous=m.onBeforeCompile, key=m.customProgramCacheKey(), foliage=!!m.alphaTest;
    m.customProgramCacheKey=()=>key+(foliage?"/snow-spray":"/snow-surface");
    m.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.uniforms.snowDepth=cover;shader.uniforms.roofMap=shelter;
      shader.vertexShader="varying vec3 snowWorld; varying float upward;\n"+shader.vertexShader.replace("#include <project_vertex>",`
        #include <project_vertex>
        vec4 snowVertex=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          snowVertex=instanceMatrix*snowVertex;
        #endif
        snowWorld=(modelMatrix*snowVertex).xyz;
        upward=inverseTransformDirection(transformedNormal,viewMatrix).y;`);
      shader.fragmentShader=`varying vec3 snowWorld; varying float upward;
        uniform float snowDepth; uniform sampler2D roofMap;
        float powderHash(vec2 p){return fract(sin(dot(p,vec2(37.31,91.17)))*4358.92);}
        float powderNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(powderHash(i),powderHash(i+vec2(1.,0.)),f.x),mix(powderHash(i+vec2(0.,1.)),powderHash(i+1.),f.x),f.y);}
        `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        if(snowDepth>.002){
          float roof=texture2D(roofMap,snowWorld.xz/64.+.5).r*21.25;
          float exposed=smoothstep(roof-.42,roof-.05,snowWorld.y);
          float grain=powderNoise(snowWorld.xz*1.18+snowWorld.y*.23)*.67+powderNoise(snowWorld.xz*4.9)*.33;
          float slope=${foliage?"clamp(.65+abs(upward)*.32,0.,1.)":"smoothstep(.09,.85,upward)"};
          float track=(1.-smoothstep(.20,.68,abs(abs(snowWorld.x)-2.05)))*float(snowWorld.y<.22);
          float dust=smoothstep(.12,.46,snowDepth*1.48-(1.-slope)*.96-grain*.83-track*.53)*exposed;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.74,.82,.91),vec3(.96,.98,1.),grain),dust*.97);
        }`);
    };
  });
  return cover;
}

// Roadside snow banks stay low at crossings and thicken along the curb.
function curbSnow(scene:T.Scene) {
  const rng=random(74127),poses=new T.Object3D(),shape=new T.SphereGeometry(1,12,7);
  const banks=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color:"#e7eff5",roughness:.94}),112);
  let index=0;
  for(const side of [-1,1])for(let i=0;i<56;i++){
    const z=-30.9+61.8*i/55+(rng()-.5)*.55;
    if(Math.abs(z-CROSSING)<2.3 || Math.abs(z)<1.6 || rng()<.17)continue;
    poses.position.set(side*(4.40+rng()*.16),-.02,z);
    poses.rotation.y=(rng()-.5)*.15;
    poses.scale.set(.20+rng()*.24,.12+rng()*.21,.48+rng()*.89);
    poses.updateMatrix();banks.setMatrixAt(index++,poses.matrix);
  }
  banks.count=index;banks.position.y=.066;banks.receiveShadow=true;scene.add(banks);
  return (cover:number)=>{banks.visible=cover>.28;banks.scale.y=T.MathUtils.smoothstep(cover,.25,.98);};
}

export function snowfall(scene:T.Scene,height:ReturnType<typeof roofHeights>) {
  const rng=random(7113),count=1500,points=new Float32Array(count*3),seeds=new Float32Array(count);
  for(let i=0;i<count;i++){
    points[i*3]=(rng()-.5)*64;points[i*3+1]=rng()*23;points[i*3+2]=(rng()-.5)*64;seeds[i]=rng();
  }
  const geo=new T.BufferGeometry(),positions=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position",positions);geo.setAttribute("seed",new T.BufferAttribute(seeds,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{viewport:{value:600},strength:{value:0},night:{value:0}},
    vertexShader:`attribute float seed; varying float brightness; uniform float viewport;
    void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp((.05+.135*seed)*viewport*projectionMatrix[1][1]/(2.*gl_Position.w),1.4,10.);
      brightness=.48+.52*seed;}`,
    fragmentShader:`varying float brightness; uniform float strength,night;
    void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;
      gl_FragColor=vec4(mix(vec3(.95,.97,1.),vec3(.70,.82,.98),night*.48),strength*brightness*(1.-smoothstep(.42,1.,r)));
      #include <colorspace_fragment>
    }`});
  const flakes=new T.Points(geo,m),size=new T.Vector2();
  flakes.frustumCulled=false;flakes.visible=false;flakes.renderOrder=4;
  flakes.onBeforeRender=r=>{m.uniforms.viewport.value=r.getDrawingBufferSize(size).y;};scene.add(flakes);
  const banks=curbSnow(scene);
  return {update(dt:number,time:number,strength:number,night:number,cover:number){
    banks(cover);
    flakes.visible=strength>.015;if(!flakes.visible)return;
    m.uniforms.strength.value=strength;m.uniforms.night.value=night;
    const n=Math.floor(count*Math.min(strength*1.8,1));geo.setDrawRange(0,n);
    for(let i=0;i<n;i++){
      const k=i*3,seed=seeds[i];
      points[k]+=dt*(.55+.46*Math.sin(time*.72+seed*92));
      points[k+1]-=dt*(.72+seed*1.24);
      points[k+2]+=dt*(.12+.36*Math.cos(time*.53+seed*45));
      if(points[k+1]<=height.at(points[k],points[k+2])+.07 || Math.abs(points[k])>32 || Math.abs(points[k+2])>32){
        points[k]=(rng()-.5)*63.9;points[k+2]=(rng()-.5)*63.9;points[k+1]=18+rng()*6;
      }
    }
    positions.needsUpdate=true;
  },dispose(){geo.dispose();m.dispose();scene.remove(flakes);}};
}
