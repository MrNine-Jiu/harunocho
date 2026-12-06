import { MathUtils } from "three";
import { lensTrack, type Key } from "./lens";
import { filmSet } from "./set";
import { indoorSequence } from "./interiors";
import { eyeHeight, storeyRise } from "../src/town/room-walk";
import type { Season, Weather } from "../src/town/settings";

export const duration=125;
// Each take has its own tangent at a cut. A hard edit never interpolates through a wall.
const takes:Key[][]=[
  [ // Lift from the assembly table into a clockwise, descending orbit.
    [0,30,88,94, 0,1,0, 42,0],[4,25,82,96, 0,2,0, 40,0],[8,0,63,87, 0,3,0, 39,3],
    [11,-30,46,66, -2,3,2, 40,6],[14,-44,31,42, -5,4,6, 43,2],
  ],[ // Reverse angle in the park. Curve around the blossom and counter-bank on the exit.
    [14,27,9.4,32, 16.7,5,19, 51,-3],[16,22,7.0,28, 16.5,5.2,19, 55,-7],
    [19,14.8,8.8,31, 16.8,5,19, 54,1],[21,6.3,10,26, 14,4.4,14, 49,7],
    [24,3.6,10.5,12, -10,4.8,19, 47,0],
  ],[ // S-shaped descent along the opposite shop windows.
    [24,8.3,12,36, -14,4,20, 46,1],[26,1.1,6.8,31, -14,3.4,21, 49,-6],
    [29,-3.3,3.15,25.8, -11.5,3,21, 55,-3],[32,-1.3,2.5,20, -10,3.4,20.8, 57,7],
    [35,1.3,5.2,14, -13,3.5,18, 49,0],
  ],[ // Waterline insert: parallax between the sill, the cascade and the shop.
    [35,-8,4.0,42, -2,.1,31.4, 49,-3],[38,-4,1.1,38, -.6,-.25,32, 54,4],
    [41,3,2,39, -1,.15,31.8, 47,0],
  ],[ // Follow the street, counterpan at the crossing, then thread the approach.
    [41,-1,4.8,22, -8,3,5, 52,0],[44,1.1,3.0,14, -13,3,-1, 55,-7],
    [47,-2.3,3.4,4, 3,4,-9, 58,8],[50,1,4.8,-5.8, 17,4,-13, 50,4],
    [53,8.5,4.6,-5, 21,5,-17, 46,-4],[56,17,3.8,-3.8, 21.1,5.1,-22.6, 44,0],
  ],[ // An arc around the shrine lanterns as autumn fog gives way to snow.
    [56,28,5.1,-5.2, 21.1,4.4,-22.2, 49,-3],[59,23.2,3.4,-7.6, 21.1,4.9,-22, 56,-5],
    [62,21.0,3.8,-11.5, 21.1,5.8,-22.6, 53,2],[65,20.9,8.3,-14.0, 21.4,5.2,-22, 48,6],
    [68,11.5,16,-8, 21.1,5,-20, 45,0],
  ],[ // Return over the tiled roofline, revealing the whole square at dawn.
    [68,-31,15,-36, -11,7,-19, 48,-4],[71,-32,21,-11, -12,5,-7, 48,-7],
    [74,-25,32,28, -4,4,-4, 45,2],[77,3,54,69, 1,3.7,0, 42,4],
    [79,22,66,86, 0,3,0, 40,0],[80,22.5,66.5,86.5, 0,3,0, 40,0],
  ]
];

type Outside = { start:number; keys:Key[] };
type Inside = { start:number; house:string; visit:number };
const street:(Outside|Inside)[] = [
  {start:0, keys:takes[0]}, {start:14, keys:takes[1]},
  {start:24, keys:[ // Swing past the balcony and lower the gaze to the genkan.
    [0,-5,13,13,-23.5,5.4,4,47,-3], [2,-11,9,13.6,-23,5.2,5,52,-6],
    [4.5,-16.8,5.9,13.7,-23,4.5,6.8,54,3], [7,-20.9,3.2,11.5,-22.2,2.9,7.7,55,1]
  ]}, {start:31,house:"house-0",visit:4.1},
  {start:37, keys:takes[2]}, {start:48,keys:takes[3]},
  {start:54,keys:[ // Roadside arc follows the curved canopy down to the kei van.
    [0,1.8,8.4,9,-10.7,2.3,.85,49,2], [2.8,-2.7,5.5,5.6,-10.6,2.4,1,49,-6],
    [6,-5.1,2.75,2.7,-10.5,1.7,.65,54,2], [9,-5.5,2.1,-2.7,-10.8,2.0,.75,50,5]
  ]}, {start:63,keys:[
    [0,-2.6,5.2,-1.9,-18,4.2,-9,48,5], [2.8,-6.8,7.2,-2.4,-19,4.3,-10.2,50,-4],
    [4.6,-11.2,5.8,-2.1,-18.8,4.7,-7.2,54,-5], [7,-15.4,3,-3.15,-17.7,2.5,-5.8,54,0]
  ]}, {start:70,house:"house-1",visit:4.8},
  {start:74,keys:takes[4]}, {start:89,keys:[
    [0,-1,11.3,-11,-13.7,5.4,-24.5,49,-4], [2,-4,8.5,-14.7,-13.8,5.1,-24,53,-5],
    [4,-6.9,5.7,-16.3,-13.2,4,-22,54,4], [6,-10.6,3.5,-17.2,-12.4,2.8,-20.1,51,1]
  ]}, {start:95,house:"house-2",visit:20.2},
  {start:101,keys:takes[5]}, {start:113,keys:takes[6]}
];
const climate:[number,Season,Weather][]=[
  [0,"spring","clear"],[11,"spring","wind"],[36,"summer","clouds"],[39,"summer","rain"],
  [43,"summer","downpour"],[61,"summer","rain"],[63,"autumn","wind"],[72,"autumn","gale"],
  [86,"autumn","fog"],[88.5,"winter","snow"],[114,"winter","clear"],[119,"spring","clear"]
];
// Hours continue forward across midnight. Parked vehicles catch the light at first dawn.
const daylight=[[0,7],[9,10],[22,13],[34,16],[39,18.1],[46,21],[50,23],
  [54,29.5],[62,32],[70,36],[77,38],[86,40.2],[91,40.6],[100,41.4],
  [106,43],[113,47],[119,54.8],[125,57.3]];
export async function createFilm(stage:HTMLElement){
  const set=await filmSet(stage),rig=set.town.film!;
  const shots=street.map(shot=>{
    if("keys" in shot){
      const pose=lensTrack(shot.keys);
      return {start:shot.start, run(elapsed:number){
        rig.room(undefined,1);
        pose(shot.keys[0][0]+elapsed,set.camera);
      }};
    }
    const building=rig.buildings.find(b=>b.id===shot.house)!;
    const visit=indoorSequence(building);
    return {start:shot.start,run(elapsed:number){
      const {p,q,motion}=visit(shot.visit+elapsed);
      rig.room(building,p.y>building.walk.base+eyeHeight+storeyRise*.5?2:1);
      set.camera.position.copy(p);set.camera.quaternion.copy(q);
      set.camera.rotateZ(.026*motion*Math.sin(elapsed*1.2));
      set.camera.fov=65;set.camera.updateProjectionMatrix();
    }};
  });
  const actions:[number,string][]=[[16.8,"sakura-1"],[29,"home-0"],[68,"home-1"],[93,"home-2"]];
  let nextAction=0;
  return (t:number)=>{
    const shot=shots.filter(s=>s.start<=t).at(-1)!;
    shot.run(t-shot.start);
    const [,season,weather]=climate.filter(key=>key[0]<=t).at(-1)!;
    const next=daylight.findIndex(key=>key[0]>t),i=next<0?daylight.length-2:Math.max(0,next-1);
    const [start,h0]=daylight[i],[end,h1]=daylight[i+1];
    set.town.configure({season,weather,hour:MathUtils.lerp(h0,h1,MathUtils.smoothstep(t,start,end))%24});
    while(nextAction<actions.length && t>=actions[nextAction][0])rig.use(actions[nextAction++][1]);
    return set.capture(t*1.65);
  };
}
