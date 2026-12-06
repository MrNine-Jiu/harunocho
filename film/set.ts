import { DefaultLoadingManager, PerspectiveCamera } from "three";
import { mountTown } from "../src/town/runtime";

export async function filmSet(stage:HTMLElement){
  let loaded!:()=>void;
  const textures=new Promise<void>(resolve=>{loaded=resolve;});
  const previous=DefaultLoadingManager.onLoad;
  DefaultLoadingManager.onLoad=loaded;
  const camera=new PerspectiveCamera(48,stage.clientWidth/stage.clientHeight,.045,300);
  const noop=()=>{};
  const town=mountTown(stage,new URLSearchParams("season=spring&weather=clear&time=day"),
    ()=>{throw Error("WebGL context lost");},{pointer:noop,ready:noop,interior:noop,environment:noop},camera);
  await textures;
  DefaultLoadingManager.onLoad=previous;
  const canvas=stage.querySelector("canvas")!;
  function capture(seconds:number){
    town.film!.draw(1000+seconds*1000);
    return canvas.toDataURL("image/jpeg",.94).split(",")[1];
  }
  return {camera,town,capture};
}
