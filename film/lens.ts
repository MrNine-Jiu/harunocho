import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";

// time, dolly xyz, gaze xyz, vertical FOV, horizon roll in degrees
export type Key = [number,number,number,number,number,number,number,number,number];
export function lensTrack(keys: Key[]) {
  const curve = (i:number)=>new CatmullRomCurve3(keys.map(k=>new Vector3(k[i],k[i+1],k[i+2])),false,"centripetal");
  const path=curve(1), gaze=curve(4);
  return (t:number,camera:PerspectiveCamera)=>{
    const next=keys.findIndex(k=>k[0]>t);
    const i=next<0?keys.length-2:Math.max(0,next-1);
    const a=keys[i], b=keys[i+1];
    const u=MathUtils.clamp((t-a[0])/(b[0]-a[0]),0,1), param=(i+u)/(keys.length-1);
    camera.position.copy(path.getPoint(param));camera.lookAt(gaze.getPoint(param));
    camera.rotateZ(MathUtils.degToRad(MathUtils.lerp(a[8],b[8],u*u*(3-2*u))));
    camera.fov=MathUtils.lerp(a[7],b[7],u);camera.updateProjectionMatrix();
  };
}
