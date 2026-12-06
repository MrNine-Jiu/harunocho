import { Vector3 } from "three";
import { filmSet } from "./set";
import { buildings } from "../src/town/settings";

const facades=[
  ["home","玄关铰链门",0,1],["ground-window","正立面一楼窗",0,1],["window","正立面二楼窗",0,1],
  ["side-lower","东侧一楼窗",1,0],["side-window","东侧二楼窗",1,0],["north-window","北窗",0,-1],["west-window","西窗",-1,0],
] as const;
const views:{id:string;name:string;dx:number;dz:number;tree?:boolean}[]=[];
for(let i=0;i<3;i++)for(const [key,label,dx,dz] of facades)
  views.push({id:key+"-"+i,name:buildings[i].name+" · "+label,dx,dz});
views.push({id:"shop-door",name:"春樱便利店 · 双扇自动门",dx:1,dz:0},
  {id:"shrine-door",name:"神社正殿 · 木格移门",dx:0,dz:1},
  {id:"sakura-0",name:"公园 · 西侧樱花树",dx:-.7,dz:.71,tree:true},
  {id:"sakura-1",name:"公园 · 长椅旁的樱花树",dx:.43,dz:.90,tree:true},
  {id:"sakura-2",name:"公园 · 东侧樱花树",dx:.78,dz:.62,tree:true});
const seconds=3.2;
export const duration=views.length*seconds;
export async function createFilm(stage:HTMLElement){
  const set=await filmSet(stage),rig=set.town.film!,canvas=stage.querySelector("canvas")!;
  const plate=document.createElement("canvas");
  plate.width=canvas.width;plate.height=canvas.height;
  const g=plate.getContext("2d")!;
  if(rig.spots.length!==views.length || rig.spots.some(s=>!views.some(v=>v.id===s.id)))throw Error("Update the interaction atlas for changed targets");
  rig.finishAssembly();
  set.town.configure({season:"spring",hour:11,weather:"clear"});
  let last=-1,step=0;
  return (t:number)=>{
    const index=Math.min(views.length-1,Math.floor(t/seconds)),local=t-index*seconds,view=views[index];
    if(index!==last){rig.hover();last=index;step=0;}
    const spot=rig.spots.find(s=>s.id===view.id);
    if(!spot)throw Error("Missing interactive object "+view.id);
    if(local>=.22 && step===0){rig.hover(view.id);step++;}
    if(local>=.90 && step===1){rig.hover();if(view.tree || !rig.isOpen(view.id))rig.use(view.id);step++;}
    if(local>=2.17 && step===2){if(!view.tree && rig.isOpen(view.id))rig.use(view.id);step++;}
    const distance=view.tree?10.5:view.id.includes("door")?5.2:3.7;
    const normal=new Vector3(view.dx,0,view.dz).normalize(), sweep=(local/seconds-.5)*(view.tree?2.7:.66);
    set.camera.position.copy(spot.point).addScaledVector(normal,distance);
    set.camera.position.x+=normal.z*sweep;set.camera.position.z-=normal.x*sweep;
    set.camera.position.y+=view.tree?.55:.18;
    set.camera.lookAt(spot.point);set.camera.fov=view.tree?49:57;set.camera.updateProjectionMatrix();
    rig.draw(1000+t*1000);
    g.drawImage(canvas,0,0);const size=plate.height/25,x=plate.width*.035,y=plate.height*.94;
    g.font="500 "+size+"px 'Microsoft YaHei',sans-serif";g.textBaseline="alphabetic";
    const label=view.name+"   /   "+(local<.90?"悬停":view.tree?"落樱":local<2.17?"开启":"关闭");
    g.fillStyle="rgba(17,31,35,.82)";g.fillRect(x-10,y-size-5,g.measureText(label).width+20,size+16);
    g.fillStyle="#fff6df";g.fillText(label,x,y);
    return plate.toDataURL("image/jpeg",.92).split(",")[1];
  };
}
