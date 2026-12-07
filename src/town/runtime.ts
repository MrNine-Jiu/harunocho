import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { flat, clearSurfaceCache, type Spot } from "./kit";
import { blossomSpots, makeSite } from "./site";
import { makeArchitecture } from "./architecture";
import { roofHeights, winterSurfaces } from "./snow";
import { atmosphere } from "./weather";
import { miniatureFinish } from "./finish";
import { buildings,initialSettings,type Settings,type Season,type Weather,type Interior } from "./settings";
import { roomView,type Building,type RoomPointer } from "./interiors";
import { scenePicker,hoverFeedback,type Target } from "./picking";

function groundShadow(scene: T.Scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const dx = Math.max(0, Math.abs(x-64)-43), dy = Math.max(0, Math.abs(y-64)-43);
    const offset = (y*128+x)*4;
    pixels.data.set([28,34,49, Math.round(100*Math.exp(-(dx*dx+dy*dy)/48))],offset);
  }
  context.putImageData(pixels,0,0);
  return flat(scene, [.45,-2.17,-.6], 90, 90, new T.MeshBasicMaterial({ map:new T.CanvasTexture(canvas), transparent:true, depthWrite:false }));
}

export function mountTown(stage: HTMLElement, query: URLSearchParams, onLost: () => void,
  notify:{pointer:(mode:RoomPointer)=>void;interior:(view:Interior|null)=>void;preview?:(label:string|null)=>void;environment:(season:Season,weather:Weather,hour:number,choice:Settings["weather"])=>void;ready:(ready:boolean)=>void},
  filmCamera?: T.PerspectiveCamera) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference:"high-performance" });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-42,42,32,-32,.3,255);
  const origin = new T.Vector3(0,3.7,0);
  const homeOffset = new T.Vector3(22,64,99);
  camera.position.copy(homeOffset).add(origin);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("role","application");
  canvas.setAttribute("aria-label","春野町立体小镇。拖动旋转，滚轮缩放。点建筑看内部，点门窗开合，点树冠摇落花叶。方括号选对象，回车操作，Home 返回全景，R 重播组装。");
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  stage.append(canvas);
  const finish = miniatureFinish(renderer);
  const controls = new OrbitControls(camera,canvas);
  controls.target.copy(origin);
  controls.enableDamping = !reduced;
  controls.dampingFactor = .105;
  controls.minPolarAngle=.20; controls.maxPolarAngle=1.44;
  controls.minZoom=1; controls.maxZoom=9;
  controls.maxTargetRadius=37;
  controls.rotateSpeed=.65;
  controls.update();
  const site = makeSite(scene);
  const arch = makeArchitecture(scene);
  const roofs=[...arch.buildings.map(b=>b.roof),arch.carport];
  const heights=roofHeights(roofs);
  const coat=winterSurfaces([...site.layers.map(layer=>layer.node),...roofs],heights);
  const climate = atmosphere(scene,true,arch,heights,site.crowns.map(c=>c.mesh.getWorldPosition(new T.Vector3())),finish.refraction);
  let filmRoom:Building|undefined, filmFloor=1;
  let elapsed=0;
  const settings=initialSettings(query);
  if(settings.season!=="auto")climate.setSeason(settings.season,0);
  if(settings.weather!=="auto")climate.setWeather(settings.weather,0);
  climate.setTime(settings.hour);
  const lawnColor=site.grass.color.clone();
  blossomSpots(site,(point)=>climate.addPetals(point,85));
  const trees = site.treeSpots.map(([point])=>point);
  const spots = [...arch.spots,...site.spots];
  const abort=new AbortController(), options={signal:abort.signal};
  const room=roomView(canvas,abort.signal,mode=>{stage.dataset.pointer=mode;notify.pointer(mode);}),hover=hoverFeedback();
  const pick=scenePicker(canvas,spots,arch.buildings,[site.fixed]);
  scene.traverse(o=>{if(o instanceof T.Light){o.layers.enable(1);o.layers.enable(2);}});
  const targets:Target[]=[...spots,...arch.buildings];
  let inspecting:Building|null=null,mouse:{x:number;y:number}|null=null,hoverDirty=false;
  function targetAt(x:number,y:number){
    if(inspecting && room.mode==="locked"){
      const rect=canvas.getBoundingClientRect();x=rect.left+rect.width/2;y=rect.top+rect.height/2;
    }
    return pick(x,y,inspecting?room.camera:camera,inspecting);
  }
  let preview:Target|undefined;
  function clearHover(){
    if(preview){preview=undefined;notify.preview?.(null);}
    mouse=null;hover.aim();canvas.style.cursor="";delete stage.dataset.hovered;
  }
  function previewTouch(target:Target){
    mouse=null;preview=target;hover.aim(target);stage.dataset.hovered=target.id;
    const label="label" in target?target.label:buildings.find(b=>b.id===target.id)?.name;
    notify.preview?.(label??"建筑");
  }
  const shade=groundShadow(scene);
  const stages = [...site.layers.map(s=>({...s,delay:s.delay*2.5,duration:1.65})),
    {node:arch.layers.base,delay:.75,lift:1.6,duration:1.55},
    {node:arch.layers.interiors,delay:1.75,lift:1.7,duration:1.55},
    {node:arch.layers.upperRooms,delay:3.35,lift:2.3,duration:1.60},
    {node:arch.layers.walls,delay:4.85,lift:2.7,duration:1.85},
    {node:arch.layers.details,delay:5.6,lift:1.8,duration:1.65},
    {node:arch.layers.roofs,delay:6.65,lift:4.2,duration:1.85},
  ].map(stage=>({...stage, restY:stage.node.position.y}));
  const end=Math.max(...stages.map(stage=>stage.delay+stage.duration));
  let assembly = reduced ? end : 0;
  let wasReady:boolean|undefined;
  function assemble() {
    for(const part of stages) {
      const t=T.MathUtils.clamp((assembly-part.delay)/part.duration,0,1);
      part.node.visible=t>0;
      // Each tier arrives just above its seat and settles while the next tier appears.
      const spring=1-t*t*(3-2*t);
      part.node.position.y=part.restY+part.lift*spring;
      part.node.scale.y=1-(part.lift===0?.68:.28)*spring;
    }
    shade.visible=assembly>.2;
    const ready=assembly>=end;
    if(wasReady!==ready){wasReady=ready;stage.dataset.assembled=String(ready);notify.ready(ready);}
  }
  let focus: {point:T.Vector3; offset:T.Vector3; zoom:number}|null=null;
  let returnRequested=false;
  let steering=false;
  let observedZoom=camera.zoom;
  function finishDrag() {
    const damp=controls.enableDamping;
    controls.enableDamping=false;controls.update();controls.enableDamping=damp;
  }
  const viewDirection=new T.Vector3();
  function publishCamera(){
    stage.dataset.camera=controls.getAzimuthalAngle().toFixed(3)+","+camera.zoom.toFixed(2);
    stage.dataset.projection=inspecting?"perspective":"orthographic";
    const pose=inspecting?[...room.camera.position.toArray(),...room.camera.getWorldDirection(viewDirection).toArray(),room.camera.fov]:
      [...camera.position.toArray(),...controls.target.toArray(),camera.zoom];
    stage.dataset.pose=pose.map(value=>value.toFixed(4)).join(",");
  }
  const home = ()=>{
    if(inspecting){room.leave();controls.enabled=true;inspecting=null;notify.interior(null);delete stage.dataset.building;delete stage.dataset.floor;canvas.style.cursor="grab";}
    clearHover();
    returnRequested=false;
    finishDrag();
    if(reduced){
      focus=null;steering=true;
      controls.target.copy(origin);camera.position.copy(origin).add(homeOffset);camera.zoom=1;
      camera.updateProjectionMatrix();controls.update();steering=false;observedZoom=1;
    }else focus={point:origin,offset:homeOffset,zoom:1};
    publishCamera();
  };
  function inspect(id:string){
    if(assembly<end)return;
    const building=arch.buildings.find(b=>b.id===id);
    if(!building)return;
    clearHover();finishDrag();controls.enabled=false;focus=null;returnRequested=false;
    inspecting=building;
    const view={building:id,floor:1};
    room.enter(building);notify.interior(view);canvas.focus({preventScroll:true});
    if(!reduced)canvas.animate([{opacity:.45},{opacity:1}],{duration:240,easing:"ease-out"});
    stage.dataset.building=id;stage.dataset.floor="1";publishCamera();
  }
  function look(spot:Spot) {
    finishDrag();
    const offset=camera.position.clone().sub(controls.target);
    if(!spot.id.startsWith("sakura")) {
      if(spot.id==="shop-door") offset.set(1,.32,.22);
      else if(spot.id.startsWith("home-")) offset.set(.94,.58,.55);
      else if(spot.id.startsWith("side-")) offset.set(1,.28,.52);
      else if(spot.id.startsWith("north-")) offset.set(-.21,.26,-1);
      else if(spot.id.startsWith("west-")) offset.set(-1,.26,.24);
      else offset.set(offset.x*.25,offset.length()*.29,offset.length());
      offset.normalize().multiplyScalar(homeOffset.length());
    }
    focus={point:spot.point.clone(),offset,zoom:Math.max(camera.zoom,spot.id.startsWith("sakura")?2.45:4.0)};
  }
  function activate(spot:Target) {
    if(assembly<end) return;
    if("parts" in spot){inspect(spot.id);return;}
    clearHover();
    spot.use(); if(!inspecting)look(spot);
    stage.dataset.interacted=spot.id;
    stage.dataset.motion=spot.id.startsWith("sakura")?"petals":arch.isOpen(spot.id)?"open":"closed";
  }
  let press: {x:number;y:number;id:number}|null=null;
  let multiTouch=false;
  // OrbitControls emits another "start" when the first finger of a pinch
  // lifts. Only a real new gesture should interrupt the return animation.
  canvas.addEventListener("pointerdown",e=>{
    focus=null;returnRequested=false;
    if(e.pointerType!=="touch" || !preview || !e.isPrimary) clearHover();
  },{...options,capture:true});
  canvas.addEventListener("wheel",()=>{focus=null;returnRequested=false;clearHover();},{...options,capture:true,passive:true});
  controls.addEventListener("change",()=>{
    hoverDirty=true;
    if(!steering && !focus && observedZoom>1 && camera.zoom===1) returnRequested=true;
    observedZoom=camera.zoom;
  });
  canvas.addEventListener("wheel",e=>{
    if(!inspecting && e.deltaY>0 && camera.zoom===1) returnRequested=true;
  },options);
  // At the zoom stop the controls cannot emit a further zoom change. Recognise
  // a closing pinch there as well, including after a full-scale orbit or pan.
  const fingers=new Map<number,T.Vector2>();
  canvas.addEventListener("pointerdown",e=>{
    if(e.pointerType==="touch") fingers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY));
  },options);
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerType!=="touch" && !e.buttons){if(preview)clearHover();mouse={x:e.clientX,y:e.clientY};hoverDirty=true;}
    const finger=fingers.get(e.pointerId);
    if(!finger) return;
    if(press?.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>9){
      press=null;clearHover();
    }
    const other=[...fingers.values()].find(p=>p!==finger);
    const previousSpan=other?finger.distanceTo(other):0;
    finger.set(e.clientX,e.clientY);
    if(!inspecting && other && fingers.size===2 && finger.distanceTo(other)<previousSpan && camera.zoom===1) returnRequested=true;
  },options);
  canvas.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch")clearHover();},options);
  for(const type of ["pointerup","pointercancel"] as const) canvas.addEventListener(type,e=>fingers.delete(e.pointerId),options);
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary) {multiTouch=true;press=null;return;}
    multiTouch=false;
    if(inspecting && e.button===0 && room.mode==="free"){
      press=null;room.capture();return;
    }
    press=e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  },options);
  canvas.addEventListener("pointercancel",()=>{press=null;clearHover();},options);
  canvas.addEventListener("pointerup",e=>{
    const start=press;press=null;
    const touch=e.pointerType==="touch";
    if(multiTouch || !start || e.pointerId!==start.id || assembly<end) return;
    if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>(touch?9:5)){clearHover();return;}
    const spot=targetAt(e.clientX,e.clientY);
    if(!spot){clearHover();return;}
    if(touch && spot!==preview)previewTouch(spot);
    else activate(spot);
  },options);
  let selected=0;
  window.addEventListener("keydown",e=>{
    if(e.altKey || e.metaKey || e.ctrlKey) return;
    if(e.target instanceof Element && e.target.closest("button,input,select,summary,textarea"))return;
    if(inspecting && room.arrow(e.key)){clearHover();e.preventDefault();return;}
    if(e.repeat)return;
    if(e.key==="Home") home();
    else if(e.key==="Escape" && inspecting)home();
    else if(e.key.toLowerCase()==="r") {assembly=0;home();}
    else if(!inspecting && (e.code==="BracketLeft" || e.code==="BracketRight")) {
      selected=(selected+targets.length+(e.code==="BracketLeft"?-1:1))%targets.length;
      const target=targets[selected];
      if("hit" in target){look(target);canvas.setAttribute("aria-description",target.label);}
      else {home();canvas.setAttribute("aria-description","查看建筑内部");}
      if(assembly>=end)hover.aim(target);
    } else if(!inspecting && e.key==="Enter") activate(targets[selected]); else return;
    e.preventDefault();
  },options);
  let lastWidth=0,lastHeight=0,lastRatio=0;
  const size=()=>{
    const w=Math.max(1,stage.clientWidth), h=Math.max(1,stage.clientHeight);
    const ratio=Math.min(devicePixelRatio,1.5);
    if (w===lastWidth && h===lastHeight && ratio===lastRatio) return;
    lastWidth=w;lastHeight=h;lastRatio=ratio;
    if(preview)clearHover();
    press=null;
    const aspect=w/h, half=Math.max(27.4,38.35/aspect);
    camera.left=-half*aspect; camera.right=half*aspect; camera.top=half; camera.bottom=-half;
    camera.updateProjectionMatrix();
    room.camera.aspect=aspect;room.camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(w,h,ratio); finish.resize();
  };
  let frame=0, previous=0, sample=0, running=true,lastBlend=-1,lastSeason="",nextPick=0,lastStatus="";
  let initialView = query.get("view");
  const orbit=new T.Spherical(), goalOrbit=new T.Spherical(), offset=new T.Vector3();
  const observer=new ResizeObserver(size);
  observer.observe(stage);size();assemble();
  function draw(now:number) {
    if(!running || (!filmCamera && document.hidden)) return;
    const dt=previous?Math.min((now-previous)/1000,2):0;
    previous=now; elapsed+=dt;
    hover.unlift();
    if(assembly<end) {assembly=Math.min(end,assembly+dt);assemble();}
    if(initialView && assembly>=end) {
      const target=spots.find(spot=>spot.id===initialView);
      if(target) look(target);
      initialView=null;
    }
    const inside=inspecting ?? filmRoom;
    climate.update(dt,elapsed,trees,assembly/end,Boolean(inside));
    const state=climate.status();
    coat.value=assembly>=end ? state.cover : 0;
    if(lastSeason!==state.season || lastBlend!==state.blend){
      site.applySeason(state.prior,state.season,state.blend,site.grass,lawnColor);
      lastBlend=state.blend;lastSeason=state.season;
    }
    if(inspecting){
      const floor=room.step(dt);
      if(room.mode==="locked" && room.moving){mouse??={x:0,y:0};hoverDirty=true;}
      if(String(floor)!==stage.dataset.floor){
        stage.dataset.floor=String(floor);notify.interior({building:inspecting.id,floor});publishCamera();
      }
    }
    arch.update(dt,elapsed,climate.night,climate.wet,inside?.id,filmRoom?filmFloor:Number(stage.dataset.floor??1));
    site.lamp.emissiveIntensity=.17+climate.night*1.5;
    site.gray.roughness=.91-climate.wet*.55;
    for(const crown of site.crowns) {
      const wave=elapsed*1.62+crown.root.position.x*.08+crown.phase*.17;
      const gust=state.gale*(.63+.37*Math.sin(wave*.72));
      crown.root.rotation.z=reduced?0:-gust*(.038+.025*Math.sin(wave*1.81));
      crown.mesh.rotation.z=reduced?0:Math.sin(elapsed*1.5+crown.phase)*(.008+.028*climate.wind)-gust*(.095+.075*Math.sin(wave*1.81));
      crown.mesh.rotation.x=reduced?0:gust*.065*Math.cos(wave);
    }
    if(returnRequested) home();
    steering=focus!==null;
    if(focus) {
      const a=reduced?1:1-Math.exp(-dt*6.7);
      orbit.setFromVector3(offset.copy(camera.position).sub(controls.target));
      goalOrbit.setFromVector3(focus.offset);
      const turn=goalOrbit.theta-orbit.theta;
      orbit.theta+=Math.atan2(Math.sin(turn),Math.cos(turn))*a;
      orbit.phi=T.MathUtils.lerp(orbit.phi,goalOrbit.phi,a);
      orbit.radius=T.MathUtils.lerp(orbit.radius,goalOrbit.radius,a);
      controls.target.lerp(focus.point,a);
      camera.position.setFromSpherical(orbit).add(controls.target);
      camera.zoom=T.MathUtils.lerp(camera.zoom,focus.zoom,a);
      if(controls.target.distanceTo(focus.point)<.004 && Math.abs(camera.zoom-focus.zoom)<.001 &&
        camera.position.distanceTo(offset.copy(focus.offset).add(focus.point))<.04) {
        controls.target.copy(focus.point);
        camera.position.copy(focus.offset).add(focus.point);
        camera.zoom=focus.zoom;
        focus=null;
      }
      camera.updateProjectionMatrix();
    }
    if(!inspecting)controls.update(Math.min(dt,.15));
    steering=false;
    if(assembly>=end && mouse && hoverDirty && elapsed>=nextPick) {
      const target=targetAt(mouse.x,mouse.y);
      hover.aim(target);canvas.style.cursor=target?"pointer":"grab";
      stage.dataset.hovered=target?.id??"";nextPick=elapsed+.065;hoverDirty=false;
    }
    const activeCamera=filmCamera ?? (inspecting?room.camera:camera);
    finish.render(scene,activeCamera,climate.night,hover.paint(dt,reduced),assembly>=end && state.flood>.055, Boolean(inside));
    if(elapsed>=sample) {
      publishCamera();
      stage.dataset.weather=state.weather;stage.dataset.hours=state.hours.toFixed(3);
      stage.dataset.season=state.season;stage.dataset.seasonBlend=state.blend.toFixed(2);
      const statusKey=[state.season,state.weather,state.weatherChoice,Math.floor(state.hours*60)].join("/");
      if(statusKey!==lastStatus){
        settings.weather=state.weatherChoice;
        notify.environment(state.season,state.weather,state.hours,state.weatherChoice);lastStatus=statusKey;
      }
      stage.dataset.wet=climate.wet.toFixed(2);stage.dataset.petals=String(state.petals);
      stage.dataset.snowCover=state.cover.toFixed(2);stage.dataset.runoff=state.flood.toFixed(2);
      stage.dataset.gust=state.gale.toFixed(2);stage.dataset.airborneLeaves=String(state.leafCount);
      sample=elapsed+.18;
    }
    if(!filmCamera) frame=requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange",()=>{
    cancelAnimationFrame(frame); previous=0;
    if(document.hidden){press=null;fingers.clear();clearHover();}
    if(!filmCamera && !document.hidden && running) frame=requestAnimationFrame(draw);
  },options);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();running=false;room.leave();cancelAnimationFrame(frame);onLost();},options);
  if(!filmCamera) frame=requestAnimationFrame(draw);
  const film=filmCamera ? {
    draw, buildings:arch.buildings, spots, isOpen:arch.isOpen,
    room(building:Building|undefined,floor:number){filmRoom=building;filmFloor=floor;},
    hover(id?:string){hover.aim(targets.find(target=>target.id===id));},
    use(id:string){const spot=spots.find(target=>target.id===id);if(!spot)throw Error("Unknown film target: "+id);spot.use();},
    finishAssembly(){assembly=end;assemble();}
  } : undefined;
  window.addEventListener("blur",()=>{press=null;fingers.clear();clearHover();},options);
  return {film,inspect,home,releasePointer(){clearHover();room.release();},touchMove(right:number,forward:number){
    if(preview && (right || forward))clearHover();
    room.steer(right,forward);
  },configure(next:Settings){
    if(next.season!==settings.season)climate.setSeason(next.season,elapsed);
    if(next.weather!==settings.weather)climate.setWeather(next.weather,elapsed);
    if(next.hour!==settings.hour)climate.setTime(next.hour);
    Object.assign(settings,next);
  },dispose(){
    room.leave();site.disposeSeasons();
    for(const key of ["assembled","interacted","motion","hovered","building","floor","pose","seasonBlend"])delete stage.dataset[key];
    running=false;cancelAnimationFrame(frame);abort.abort();observer.disconnect();controls.dispose();finish.dispose();arch.dispose();climate.dispose();heights.texture.dispose();
    const geometries=new Set<T.BufferGeometry>(), materials=new Set<T.Material>(), textures=new Set<T.Texture>();
    scene.traverse(obj=>{
      if(!(obj instanceof T.Mesh || obj instanceof T.LineSegments)) return;
      geometries.add(obj.geometry);
      for(const material of Array.isArray(obj.material)?obj.material:[obj.material]) {
        materials.add(material);
        for(const value of Object.values(material)) if(value instanceof T.Texture) textures.add(value);
      }
      if(obj instanceof T.InstancedMesh) obj.dispose();
    });
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());clearSurfaceCache();
    renderer.dispose();canvas.remove();
  }};
}
