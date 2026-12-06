import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { between, random, type V } from "./kit";

export type WeatherAnchors = {
  eaves: V[];
  glassPanes: { center: V; width: number; height: number; yaw: number }[];
  shopPoint: T.Vector3;
};

// The road and the shop apron share one planar reflection pass. Rain rings and
// broken patches of reflected light use world coordinates, so they stay put when orbiting.
export function wetPavement(scene: T.Scene) {
  const shader = {
    name: "Rainwater film",
    uniforms: { color: { value: new T.Color() }, textureMatrix: { value: new T.Matrix4() },
      tDiffuse: { value: null }, tick: { value: 0 }, saturation: { value: 0 }, flood: { value: 0 }, rainfall: { value: 0 } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 projection; varying vec2 town;
      void main() {
        town = (modelMatrix * vec4(position,1.)).xz;
        projection = textureMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec4 projection; varying vec2 town;
      uniform sampler2D tDiffuse; uniform float tick, saturation, rainfall, flood;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(87.71,193.17))) * 7861.351); }
      float noise2(vec2 p) {
        vec2 id = floor(p), u = fract(p); u = u*u*(3.-2.*u);
        return mix(mix(hash(id),hash(id+vec2(1.,0.)),u.x),mix(hash(id+vec2(0.,1.)),hash(id+vec2(1.)),u.x),u.y);
      }
      void main() {
        float street = 1.-smoothstep(4.44,4.50,abs(town.x));
        float apron = smoothstep(-30.8,-30.6,town.x)*(1.-smoothstep(-4.6,-4.5,town.x))*
          smoothstep(14.6,14.9,town.y)*(1.-smoothstep(31.1,31.3,town.y));
        if (max(street,apron)<.01) discard;
        float pool = noise2(town*vec2(.49,.73))*.57 + noise2(town*vec2(1.9,2.3))*.26 + noise2(town*.125)*.17;
        float water = smoothstep(.63-.25*saturation-.12*flood,.72-.22*saturation-.09*flood,pool);
        vec2 dropUv = town*1.35, id = floor(dropUv), cell = fract(dropUv)-.5;
        cell -= .3*vec2(hash(id+2.8)-.5,hash(id+9.2)-.5);
        float age = fract(tick*.89+hash(id));
        float dist = length(cell);
        float envelope = (1.-smoothstep(.25,.48,dist))*(1.-age)*rainfall;
        float ring = (1.-smoothstep(.008,.034,abs(dist-age*.49)))*envelope;
        vec2 wav = vec2(noise2(town*vec2(2.7,8.6)+vec2(0.,tick*.88))-.5,
          noise2(town*vec2(4.6,12.5)+vec2(0.,-tick*.57))-.5);
        vec2 uv = projection.xy/projection.w + .0038*wav + cell*ring*.005;
        float blur = mix(.0058,.0014,water);
        vec3 light = .52*texture2D(tDiffuse,uv).rgb;
        light += .24*texture2D(tDiffuse,uv+vec2(blur,blur*.46)).rgb;
        light += .24*texture2D(tDiffuse,uv-vec2(blur,blur*.46)).rgb;
        light *= vec3(.72,.80,.90);
        light += vec3(.10,.15,.19)*ring + vec3(.009,.017,.023)*water*flood;
        float opacity = saturation*(.075+(.55+.07*flood)*water)*max(street,.75*apron);
        gl_FragColor = vec4(light,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const reflection = new Reflector(new T.PlaneGeometry(36.0, 63.84), {
    shader, color: 0xc9d5e6, clipBias: .0002, textureWidth: 640, textureHeight: 640, multisample: 0,
  });
  reflection.name = "积水街面";
  reflection.rotation.x = -Math.PI / 2;
  reflection.position.set(-13.50,.096,0);
  const material = reflection.material as T.ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  reflection.renderOrder = 1;
  reflection.visible = false;
  scene.add(reflection);
  // The reflection is low-pass filtered by the wet asphalt. It may be refreshed
  // less often while the camera rests; refresh immediately whenever the view moves.
  const drawReflection = reflection.onBeforeRender;
  const lastView = new T.Matrix4(), lastProjection = new T.Matrix4();
  let lastDraw = -10;
  reflection.onBeforeRender = function(renderer, world, camera, ...args) {
    const now = performance.now();
    if (now-lastDraw < 100 && camera.matrixWorld.equals(lastView) && camera.projectionMatrix.equals(lastProjection)) return;
    lastView.copy(camera.matrixWorld); lastProjection.copy(camera.projectionMatrix); lastDraw = now;
    drawReflection.call(this, renderer, world, camera, ...args);
  };
  return {
    update(time: number, wet: number, rain: number, flood: number) {
      reflection.visible = wet > .03;
      material.uniforms.tick.value = time;
      material.uniforms.saturation.value = wet;
      material.uniforms.rainfall.value = rain;
      material.uniforms.flood.value = flood;
    },
    dispose() { reflection.dispose(); },
  };
}

export function rainStreams(scene: T.Scene, anchors: WeatherAnchors, landingHeight:(x:number,z:number)=>number) {
  const rng = random(4813320);
  const drops = Array.from({length: 2300}, () => ({ x: between(rng,-31.8,31.8), z: between(rng,-31.8,31.8),
    y: between(rng,.1,22), speed: between(rng,9.6,16.8) }));
  const eaves = (anchors?.eaves ?? []).flatMap(point => [0,1].map(() => ({ point, phase: rng(), interval: between(rng,1.05,1.92) })));
  const trails = (anchors?.glassPanes ?? []).flatMap(pane => Array.from({length: Math.ceil(pane.width*2.0)}, () => ({
    pane, u: between(rng,-.46,.46)*pane.width, pace: between(rng,.085,.27), phase:rng(), length:between(rng,.055,.25),
    cosine:Math.cos(pane.yaw), sine:Math.sin(pane.yaw),
  })));
  const geometry = new T.BufferGeometry();
  const buffer = new Float32Array((drops.length + eaves.length + trails.length)*6);
  const attrib = new T.BufferAttribute(buffer,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position",attrib);
  const material = new T.LineBasicMaterial({color: "#c8daee",transparent:true,opacity:0,depthWrite:false});
  const lines = new T.LineSegments(geometry,material);
  lines.name = "屋檐滴水与窗上雨痕";
  lines.frustumCulled = false;
  lines.renderOrder = 4;
  scene.add(lines);
  return (dt: number, time: number, rain: number, wind: number, dark: number, storm: number) => {
    lines.visible = rain > .045;
    if (!lines.visible) return;
    material.opacity = rain*(.19 + .08*dark);
    let at = 0;
    function segment(x:number,y:number,z:number,x2:number,y2:number,z2:number) {
      buffer[at++] = x; buffer[at++] = y; buffer[at++] = z;
      buffer[at++] = x2; buffer[at++] = y2; buffer[at++] = z2;
    }
    const count = Math.round(780 + (drops.length-780)*storm);
    for (let i=0;i<count;i++) {
      const d=drops[i];
      d.y -= d.speed*dt*(1+.48*storm);
      d.x += wind*dt*2.8;
      if (d.y < landingHeight(d.x,d.z) || d.x > 31.8) {
        d.x = between(rng,-31.8,31.8); d.z = between(rng,-31.8,31.8); d.y = between(rng,16,22);
      }
      segment(d.x,d.y,d.z,d.x-(.11+.21*storm)*wind,d.y+.46+.31*storm,d.z-.025);
    }
    for (const eave of eaves) {
      const [x,h,z] = eave.point;
      const elapsed = (time + eave.phase*eave.interval)%eave.interval;
      const y = Math.max(.10,h-6.8*elapsed*elapsed);
      segment(x,y,z,x,Math.min(h,y+(y>.12 ? .04+.21*elapsed : 0)),z);
    }
    for (const trail of trails) {
      const {center,height} = trail.pane;
      const phase = (time*trail.pace+trail.phase)%1;
      const along = trail.u+Math.sin(phase*15+trail.phase*7)*.016;
      const x = center[0]+trail.cosine*along+trail.sine*.04;
      const z = center[2]-trail.sine*along+trail.cosine*.04;
      const y = center[1]+(.46-phase*.92)*height;
      segment(x,y,z,x+.008*trail.cosine,y+trail.length*Math.sin(phase*Math.PI),z-.008*trail.sine);
    }
    geometry.setDrawRange(0,at/3);
    attrib.needsUpdate = true;
  };
}
