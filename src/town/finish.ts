import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Fine contours come from real scene depth, so they follow an open sash or a moving branch.
export function miniatureFinish(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has("EXT_color_buffer_float") ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1), samples: Math.min(2, renderer.capabilities.maxSamples),
  });
  const pixel = new T.Vector2();
  const underWater=new T.WebGLRenderTarget(1,1,{type:target.texture.type,depthBuffer:false});
  const copyMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{src:{value:target.texture}},
    vertexShader:"varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:"varying vec2 p;uniform sampler2D src;void main(){gl_FragColor=texture2D(src,p);}"});
  const copy=new FullScreenQuad(copyMaterial);
  const mask = new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
  const empty = new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  empty.needsUpdate=true;
  const material = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { plate: {value: target.texture}, depth: {value: target.depthTexture}, pixel: {value: pixel}, night: {value: 0},
      selectedDepth:{value:empty as T.Texture}, selected:{value:0}, outlineWidth:{value:2},
      indoor:{value:false}, unproject:{value:new T.Matrix4()} },
    vertexShader: `varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 coord;
      uniform sampler2D plate, depth, selectedDepth; uniform vec2 pixel; uniform float night,selected,outlineWidth;
      float z(vec2 p){return texture2D(depth,p).r;}
      uniform bool indoor;
      uniform mat4 unproject;
      vec3 eyeAt(vec2 uv,float d){
        vec4 p=unproject*vec4(uv*2.-1.,d*2.-1.,1.);
        return p.xyz/p.w;
      }
      void main(){
        vec3 rgb=texture2D(plate,coord).rgb;
        float surface=z(coord);
        float occupied=1.-step(.9998,surface);
        float boundary=0., contact=0.;
        vec3 glow=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*.78539816;
          vec2 dir=vec2(cos(a),sin(a))*pixel;
          float d=(surface-z(coord+dir*1.1))*254.;
          boundary+=smoothstep(.26,1.6,d);
          float nearDepth=(surface-z(coord+dir*4.))*254.;
          contact+=smoothstep(.32,1.5,nearDepth)*(1.-smoothstep(2.,6.,nearDepth));
          vec3 neighbor=texture2D(plate,coord+dir*5.).rgb;
          glow+=max(neighbor-vec3(.85,.83,.8),vec3(0.));
        }
        rgb*=1.-occupied*(.039*boundary+.030*contact);
        if(indoor && occupied>.5){
          vec3 center=eyeAt(coord,surface);
          vec3 face=normalize(cross(dFdx(center),dFdy(center)));
          float radius=clamp(.072/max(-center.z,.2),.003,.09);
          float occlusion=0.;
          for(int i=0;i<12;i++){
            float k=float(i),angle=k*2.39996;
            vec2 uv=coord+radius*vec2(cos(angle)*pixel.x/pixel.y,sin(angle))*sqrt((k+.5)/12.);
            vec3 ray=eyeAt(uv,z(uv))-center;
            float len=length(ray);
            occlusion+=max(dot(face,ray/max(len,.001))-.08,0.)*(1.-smoothstep(.06,.46,len));
          }
          rgb*=1.-min(.32,occlusion*.084);
          float contour=0.;
          for(int i=0;i<4;i++){
            float a=float(i)*.785398;
            vec2 d=pixel*vec2(cos(a),sin(a))*1.20;
            float left=eyeAt(coord+d,z(coord+d)).z, right=eyeAt(coord-d,z(coord-d)).z;
            contour=max(contour,smoothstep(.007,.049,abs(left+right-2.*center.z)/max(.20,-center.z)));
          }
          rgb=mix(rgb,rgb*vec3(.40,.33,.32),contour*.48);
          float luma=max(dot(rgb,vec3(.2126,.7152,.0722)),.002);
          float level=log2(luma)*4.;
          float softBand=(floor(level)+smoothstep(.26,.74,fract(level)))*.25;
          rgb*=mix(1.,exp2(softBand)/luma,.34);
        }
        rgb+=glow*(.003+.011*night);
        float vignette=dot(coord-.5,coord-.5);
        rgb*=1.045-.28*vignette;
        if(occupied<.5) rgb*=1.+.05*(coord.y-.5);
        if(selected>.001){
          float hi=0.,lo=1.,nearest=1.;
          for(int i=0;i<8;i++){
            float a=float(i)*.78539816;
            float d=texture2D(selectedDepth,coord+pixel*outlineWidth*vec2(cos(a),sin(a))).r;
            float m=1.-step(.9998,d);
            nearest=min(nearest,d);
            hi=max(hi,m);lo=min(lo,m);
          }
          rgb=mix(rgb,vec3(3.2),selected*(hi-lo)*step(nearest,surface+.0005)*.94);
        }
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quad = new FullScreenQuad(material);
  return {
    refraction:{color:underWater.texture,pixel},
    resize() {
      renderer.getDrawingBufferSize(pixel); target.setSize(pixel.x, pixel.y);
      underWater.setSize(pixel.x,pixel.y);
      mask.setSize(pixel.x,pixel.y); material.uniforms.outlineWidth.value=1.35*renderer.getPixelRatio();
      pixel.set(1 / pixel.x, 1 / pixel.y);
    },
    render(scene: T.Scene, camera: T.Camera, night: number, highlight:number, spilling:boolean, indoor:boolean) {
      material.uniforms.night.value = night;
      material.uniforms.indoor.value=indoor;
      material.uniforms.unproject.value.copy(camera.projectionMatrixInverse);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      if(spilling){
        // Sample the resolved street, masonry and sky underneath the sheet.
        // Keep the original depth buffer, so foreground objects still occlude the water.
        renderer.setRenderTarget(underWater);copy.render(renderer);
        const layers=camera.layers.mask,bg=scene.background,clear=renderer.autoClear;
        renderer.setRenderTarget(target);renderer.autoClear=false;scene.background=null;camera.layers.set(2);
        renderer.render(scene,camera);
        camera.layers.mask=layers;scene.background=bg;renderer.autoClear=clear;
      }
      material.uniforms.selected.value=highlight;
      if(highlight>.001) {
        const layers=camera.layers.mask,background=scene.background;
        scene.background=null;camera.layers.set(1);
        renderer.setRenderTarget(mask);renderer.render(scene,camera);
        camera.layers.mask=layers;scene.background=background;
        material.uniforms.selectedDepth.value=mask.depthTexture!;
      }
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() { copy.dispose();copyMaterial.dispose();underWater.dispose();quad.dispose(); material.dispose(); empty.dispose(); mask.dispose(); target.depthTexture?.dispose(); target.dispose(); },
  };
}
