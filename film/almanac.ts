import { filmSet } from "./set";
import type { Settings } from "../src/town/settings";

export const duration=36;
export async function createFilm(stage:HTMLElement){
  const set=await filmSet(stage);
  set.town.film!.finishAssembly();
  set.camera.position.set(25,41,68);set.camera.lookAt(0,3,0);set.camera.fov=46;set.camera.updateProjectionMatrix();
  const settings:Settings[]=[{season:"spring",weather:"clear",hour:14},{season:"summer",weather:"downpour",hour:14},
    {season:"autumn",weather:"gale",hour:14},{season:"winter",weather:"snow",hour:14}];
  return (t:number)=>{
    set.town.configure(t<12?{season:"spring",weather:"clear",hour:(5+t*2)%24}:settings[Math.min(3,Math.floor((t-12)/6))]);
    return set.capture(t*3.5);
  };
}
