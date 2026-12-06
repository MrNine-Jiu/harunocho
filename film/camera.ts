import { CatmullRomCurve3, DefaultLoadingManager, PerspectiveCamera, Vector3 } from "three";
import { mountTown } from "../src/town/runtime";
import type { Settings } from "../src/town/settings";

// World metres. Separate splines let the lens linger as the dolly moves on.
const track = [
  // seconds, camera XYZ, point of interest XYZ, vertical field of view
  [0,   34,82,99,     0,2,0,       41],
  [2.8, 31,76,97,     0,2,0,       40],
  [5.4, 19,62,89,     0,3,0,       38],
  [7.4, -6,40,74,    -4,4,5,       38],
  [9.6,-15,18,51,   -12,4,16,      43],
  [12,  -2,7.5,35,  -15,3.6,19,    49],
  [14,  .5,4.7,24,  -12,3.4,17,    51],
  [16,  .3,5.2,12,   -7,3.8,3,     51],
  [18,  .4,6.6,2,     7,3.7,-10,   47],
  [20,  4.8,6.8,-2,  19,4.7,-21,   44],
  [22, 11,7,2,       21,5.8,-22,   42],
  [24, 24,15,10,     19,5,-19,     43],
  [26, 45,35,35,      7,4,-6,      42],
  [28, 39,63,79,      0,3,0,       41],
  [30, 34,76,96,      0,2,0,       40],
];
const path = (start:number) => new CatmullRomCurve3(track.map(row =>
  new Vector3(row[start],row[start+1],row[start+2])),false,"centripetal");
const dolly=path(1), gaze=path(4);
export const duration=30;
function exposure(t:number):Settings {
  const phases: [number,number][]=[[0,9],[7,14],[11,18.4],[14,21],[17,8],[20,16.3],[22,17.6],[25,21],[28,6.6],[30,9.2]];
  const end=phases.findIndex(p=>p[0]>t);
  const a=phases[end<0?phases.length-1:Math.max(0,end-1)], b=end<0?a:phases[end];
  const k=(t-a[0])/(b[0]-a[0] || 1), blend=k*k*(3-2*k);
  const hour=(a[1]+(((b[1]-a[1]+24)%24)*blend))%24;
  const [season,weather] = t<8.8 ? ["spring","clear"] as const : t<15.2 ? ["summer","downpour"] as const :
    t<20.9 ? ["autumn","gale"] as const : t<28.2 ? ["winter","snow"] as const : ["spring","clear"] as const;
  return {season,weather,hour};
}
export async function createFilm(stage:HTMLElement) {
  let loaded!:()=>void;
  const textures=new Promise<void>(resolve=>{loaded=resolve;});
  DefaultLoadingManager.onLoad=loaded;
  const camera=new PerspectiveCamera(41,stage.clientWidth/stage.clientHeight,.25,280);
  const noop=()=>{};
  const town=mountTown(stage,new URLSearchParams("season=spring&weather=clear&time=day"),()=>{throw Error("WebGL context lost");},
    {pointer:noop,ready:noop,interior:noop,environment:noop},camera);
  await textures;
  return (t:number)=>{
    let i=track.findIndex(row=>row[0]>=t);
    if(i===-1)i=track.length-1;
    const a=track[Math.max(0,i-1)], b=track[i], u=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0] || 1)));
    const v=(Math.max(0,i-1)+u)/(track.length-1);
    camera.position.copy(dolly.getPoint(v));camera.lookAt(gaze.getPoint(v));
    camera.fov=a[7]+(b[7]-a[7])*u;camera.updateProjectionMatrix();
    town.configure(exposure(t));
    // Fixed sim clock makes a dropped capture frame independent of PC speed.
    town.renderFilmFrame!(1000+t*2100);
    return stage.querySelector("canvas")!.toDataURL("image/jpeg",.95).split(",")[1];
  };
}
