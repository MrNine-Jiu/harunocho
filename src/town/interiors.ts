import * as T from "three";
import {eyeHeight,moveInside,walkFloor,type WalkSpace} from "./room-walk";

export type Building = { id:string; center:T.Vector3; width:number; floors:number; roof:T.Object3D;
  shell:T.Object3D[]; parts:T.Object3D[]; walk:WalkSpace };
export type RoomPointer="free"|"requesting"|"locked"|"drag"|"touch";
const walkKeys=new Set<string>(["KeyW","KeyA","KeyS","KeyD"]);
const defaultFov=67, touchFov=62;
const touchTurnDegreesPerScreenHeight=80;

export function roomView(canvas:HTMLCanvasElement,signal:AbortSignal,onPointer:(mode:RoomPointer)=>void) {
  const camera=new T.PerspectiveCamera(defaultFov,1,.045,145);
  const contacts=new Map<number,T.Vector2>(),keys=new Set<string>(),stick=new T.Vector2();
  let building:Building|null=null,mode:RoomPointer="free",yaw=0,pitch=0,request=0;
  let retryOnClick=false;
  const pendingLook=new T.Vector2();
  let firstLockedSample=true;
  let touch=matchMedia("(pointer: coarse)").matches;
  function state(next:RoomPointer){if(mode!==next){mode=next;onPointer(next);}}
  function stop(){keys.clear();stick.set(0,0);contacts.clear();pendingLook.set(0,0);firstLockedSample=true;}
  function release(){
    ++request;stop();state(touch?"touch":"free");
    if(document.pointerLockElement===canvas)document.exitPointerLock();
  }
  function capture(onEntry=false){
    if(!building||touch||mode==="locked"||mode==="requesting")return;
    canvas.focus({preventScroll:true});
    const attempt=++request;retryOnClick=onEntry && typeof canvas.requestPointerLock==="function";
    state("requesting");
    const denied=()=>{if(attempt===request && building && document.pointerLockElement!==canvas)state(retryOnClick?"free":"drag");};
    try{
      if(typeof canvas.requestPointerLock!=="function"){denied();return;}
      void canvas.requestPointerLock()?.catch(denied);
    }catch{denied();}
  }
  document.addEventListener("pointerlockchange",()=>{
    if(document.pointerLockElement===canvas){
      if(!building||mode!=="requesting"){if(mode!=="locked")document.exitPointerLock();return;}
      stop();state("locked");
    }else if(mode==="locked"){stop();state("free");}
  },{signal});
  document.addEventListener("pointerlockerror",()=>{if(mode==="requesting")state(retryOnClick?"free":"drag");},{signal});
  document.addEventListener("pointerdown",e=>{
    touch=e.pointerType==="touch";
    if(touch && building && mode!=="touch"){release();lens(touchFov);}
    if(!touch && building && mode==="touch"){stop();state("free");}
  },{signal,capture:true});
  function orient(){camera.rotation.set(pitch,yaw,0,"YXZ");camera.updateMatrixWorld();}
  function lens(fov:number){camera.fov=T.MathUtils.clamp(fov,40,78);camera.updateProjectionMatrix();}
  function turn(dx:number,dy:number){
    yaw-=dx;pitch=T.MathUtils.clamp(pitch-dy,-1.23,1.23);orient();
  }
  document.addEventListener("mousemove",e=>{
    if(!building || document.pointerLockElement!==canvas || mode!=="locked")return;
    const dx=e.movementX,dy=e.movementY;
    if(!dx && !dy)return;
    // Lock/relock may report the cursor's displacement to the capture point.
    if(firstLockedSample){firstLockedSample=false;return;}
    const warpThreshold=Math.max(160,Math.min(320,Math.min(canvas.clientWidth,canvas.clientHeight)*.5));
    if(Math.hypot(dx,dy)>warpThreshold)return;
    pendingLook.x+=dx;pendingLook.y+=dy;
  },{signal});
  canvas.addEventListener("pointerdown",e=>{
    if(!building||e.button!==0||(mode!=="touch"&&mode!=="drag"))return;
    contacts.set(e.pointerId,new T.Vector2(e.clientX,e.clientY));canvas.setPointerCapture(e.pointerId);
  },{signal});
  canvas.addEventListener("pointermove",e=>{
    const p=contacts.get(e.pointerId);if(!p||!building)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.set(e.clientX,e.clientY);
    if(contacts.size!==1)return;
    const degrees=mode==="touch"?touchTurnDegreesPerScreenHeight:camera.fov;
    const scale=T.MathUtils.degToRad(degrees)/Math.max(240,canvas.clientHeight);
    turn(dx*scale,dy*scale);
  },{signal});
  for(const type of ["lostpointercapture","pointerup","pointercancel"] as const)
    canvas.addEventListener(type,e=>contacts.delete(e.pointerId),{signal});
  canvas.addEventListener("wheel",e=>{
    if(!building)return;
    e.preventDefault();
    if(mode!=="touch")lens(camera.fov+Math.sign(e.deltaY)*3);
  },{signal,passive:false});
  window.addEventListener("keydown",e=>{
    if(!building || document.activeElement!==canvas || e.ctrlKey || e.metaKey)return;
    if(e.key==="Alt"){
      e.preventDefault();
      if(!e.repeat){if(mode==="free")capture();else release();}
    }else if(!e.altKey && walkKeys.has(e.code) && (mode==="locked"||mode==="drag"||mode==="touch")){
      e.preventDefault();keys.add(e.code);
    }
  },{signal});
  window.addEventListener("keyup",e=>{keys.delete(e.code);},{signal});
  window.addEventListener("blur",release,{signal});
  canvas.addEventListener("blur",()=>keys.clear(),{signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)release();},{signal});
  return {camera,release,capture,get moving(){return keys.size>0||stick.lengthSq()>0;},get mode(){return mode;},
    enter(next:Building) {
      stop();building=next;lens(touch?touchFov:defaultFov);
      const c=next.center;
      let tx:number,tz:number,ty:number;
      if(next.id==="store"){
        camera.position.set(-9.72,next.walk.base+eyeHeight,21.40);tx=-17.87;tz=19.16;ty=next.walk.base+1.27;
      }else if(next.id==="shrine"){
        camera.position.set(c.x-1.55,next.walk.base+eyeHeight,c.z+2.86);tx=c.x;tz=c.z-2.25;ty=3.88;
      }else{
        const views:Record<string,number[]>={
          "house-0":[2.52,3.41,-1.75,-1.59],"house-1":[2.60,3.72,-1.88,-.73],"house-2":[2.56,3.25,-1.55,-.60],
        };
        const [x,z,lookX,lookZ]=views[next.id];
        camera.position.set(c.x+x,next.walk.base+eyeHeight,c.z+z);
        tx=c.x+lookX;tz=c.z+lookZ;ty=camera.position.y-.24;
      }
      camera.lookAt(tx,ty,tz);
      const a=new T.Euler().setFromQuaternion(camera.quaternion,"YXZ");yaw=a.y;pitch=a.x;orient();
      canvas.focus({preventScroll:true});
      if(touch)state("touch");else capture(true);
    },
    leave(){building=null;release();},
    steer(right:number,forward:number){
      if(building && mode==="touch")stick.set(right,forward).clampLength(0,1);
    },
    step(dt:number){
      if(!building)return 1;
      if(pendingLook.lengthSq()){
        // Consume each frame once. A delayed frame must not replay an input backlog.
        pendingLook.clampLength(0,Math.min(165,Math.max(42,dt*4300)));
        turn(pendingLook.x*.0023,pendingLook.y*.0023);pendingLook.set(0,0);
      }
      const forward=Number(keys.has("KeyW"))-Number(keys.has("KeyS"))+stick.y;
      const right=Number(keys.has("KeyD"))-Number(keys.has("KeyA"))+stick.x;
      if(forward||right){
        const distance=3.35*Math.min(dt,.23)/Math.max(1,Math.hypot(forward,right));
        moveInside(building.walk,camera.position,(right*Math.cos(yaw)-forward*Math.sin(yaw))*distance,
          (-right*Math.sin(yaw)-forward*Math.cos(yaw))*distance);
      }
      return walkFloor(building.walk,camera.position.y-eyeHeight);
    },
    arrow(key:string){
      switch(key){case "ArrowLeft":turn(-.13,0);break;case "ArrowRight":turn(.13,0);break;
        case "ArrowUp":turn(0,-.13);break;case "ArrowDown":turn(0,.13);break;default:return false;}
      return true;
    }};
}
