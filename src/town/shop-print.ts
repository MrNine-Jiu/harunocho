import * as T from "three";
import {random} from "./kit";

// Flat artwork wraps all the way around each bottle; the back carries a barcode
// and the front a two-colour botanical illustration with its own paper grain.
export function bottleLabels(){
  return [["煎茶","宇治茶園","#415d4c","#b5ba7d"],["焙茶","京都焙煎","#754837","#d5a064"],["天然水","山の湧水","#36576d","#9fc8ca"]].map(([name,subtitle,ink,tone],i)=>{
    const c=document.createElement("canvas");c.width=512;c.height=192;
    const g=c.getContext("2d")!,rng=random(i+141);
    g.fillStyle="#f1ead6";g.fillRect(0,0,512,192);
    g.fillStyle=tone;g.fillRect(0,0,512,18);g.fillRect(0,158,512,34);
    for(let n=0;n<3000;n++){g.fillStyle=rng()<.5?"rgba(94,75,43,.065)":"rgba(255,250,230,.27)";g.fillRect(rng()*512,rng()*192,1+rng()*2,1);}
    for(const x of [48,284]){
      g.fillStyle=ink;g.textAlign="center";g.font="bold 51px serif";g.fillText(name,x+31,97);
      g.font="bold 15px serif";g.fillText(subtitle,x+31,127);
      g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(x+90,141);g.quadraticCurveTo(x+131,103,x+116,41);g.stroke();
      for(let j=0;j<6;j++){g.save();g.translate(x+105+(j%2)*11,119-j*13);g.rotate(j%2?-.66:.68);g.beginPath();g.ellipse(0,0,5,12,0,0,7);g.fill();g.restore();}
    }
    g.fillStyle=ink;for(let k=0;k<20;k++)g.fillRect(209+k*2.3,66,rng()*1.6+.5,41);
    g.font="12px Arial";g.fillText("350 ml",232,134);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshStandardMaterial({map,roughness:.49,metalness:.025});
  });
}

export function acousticTile(){
  const c=document.createElement("canvas");c.width=c.height=256;
  const g=c.getContext("2d")!,rng=random(745);
  g.fillStyle="#dcd7c5";g.fillRect(0,0,256,256);
  for(let i=0;i<4500;i++){const x=rng()*256,y=rng()*256;g.fillStyle=i%6?"#ccc8b8":"#aaa899";g.fillRect(x,y,1+.8*rng(),1+1.4*rng());}
  g.strokeStyle="#aba896";g.lineWidth=2;g.strokeRect(0,0,256,256);
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,roughness:.91});m.userData.tileMeters=.67;return m;
}
