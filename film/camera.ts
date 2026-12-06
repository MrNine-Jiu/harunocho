import { MathUtils } from "three";
import { lensTrack, type Key } from "./lens";
import { filmSet } from "./set";
import type { Season, Weather } from "../src/town/settings";

export const duration=80;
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
const shots=takes.map(keys=>({start:keys[0][0],pose:lensTrack(keys)}));
const climate:[number,Season,Weather][]=[
  [0,"spring","clear"],[11,"spring","wind"],[21,"summer","clouds"],[25,"summer","rain"],
  [30,"summer","downpour"],[41,"autumn","wind"],[44,"autumn","gale"],[54,"autumn","fog"],
  [59,"winter","snow"],[69,"winter","clear"],[74,"spring","clear"],
];
// Unwrapped hours preserve forward passage through midnight, including winter dawn.
const daylight=[[0,7],[9,10],[16,14],[22,16],[27,18.4],[32,21],[36,23],[41,29.7],
  [45,33],[51,40.4],[56,42],[60,43],[65,46],[69,49],[74,54.8],[80,57.3]];
export async function createFilm(stage:HTMLElement){
  const set=await filmSet(stage);
  let burst=false;
  return (t:number)=>{
    shots.filter(shot=>shot.start<=t).at(-1)!.pose(t,set.camera);
    const [,season,weather]=climate.filter(key=>key[0]<=t).at(-1)!;
    const next=daylight.findIndex(key=>key[0]>t),i=next<0?daylight.length-2:Math.max(0,next-1);
    const [start,h0]=daylight[i],[end,h1]=daylight[i+1];
    const u=MathUtils.smoothstep(t,start,end);
    set.town.configure({season,weather,hour:MathUtils.lerp(h0,h1,u)%24});
    if(!burst && t>=16.8){set.town.film!.use("sakura-1");burst=true;}
    return set.capture(t*1.65);
  };
}
