import * as T from "three";
import { random } from "./kit";

function painted(size:number, draw:(g:CanvasRenderingContext2D,rng:()=>number)=>void){
  const c=document.createElement("canvas");c.width=c.height=size;
  draw(c.getContext("2d")!,random(7069));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}

export function paintedFinishes(){
  const grain=painted(512,(g,rng)=>{
    g.fillStyle="#edd4a5";g.fillRect(0,0,512,512);
    for(let n=0;n<450;n++){
      const y=rng()*512,x=rng()*580-50;
      g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+21,y-2.8,x+48,y+2.2,x+61+rng()*80,y);
      g.lineWidth=.35+rng()*.72;g.strokeStyle=rng()>.34?"rgba(136,88,42,.15)":"rgba(255,243,208,.55)";g.stroke();
    }
  });
  const boards=painted(512,(g,rng)=>{
    g.fillStyle="#edc990";g.fillRect(0,0,512,512);
    for(let i=0;i<8;i++){
      const y=i*64;g.fillStyle=["#dfb984","#edca95","#e6c08c","#ecc899"][i%4];g.fillRect(0,y,512,64);
      g.fillStyle="#b99061";g.fillRect(0,y,512,1.4);const joint=(i*163+59)%512;g.fillRect(joint,y,1,64);
      for(let k=0;k<55;k++){const sy=y+3+rng()*58,x=rng()*560-45;g.beginPath();g.moveTo(x,sy);g.bezierCurveTo(x+19,sy-2,x+78,sy+3,x+118,sy);
        g.lineWidth=.65;g.strokeStyle=k%4?"rgba(158,109,53,.16)":"rgba(255,245,210,.57)";g.stroke();}
    }
  });
  const paper=painted(256,(g,rng)=>{
    g.fillStyle="#fff7e4";g.fillRect(0,0,256,256);
    for(let i=0;i<2300;i++){const x=rng()*256,y=rng()*256;g.strokeStyle=i%3?"rgba(149,111,67,.09)":"rgba(255,255,248,.85)";
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+3,y-.8,x+1+rng()*7,y+2-rng()*5);g.lineWidth=.47;g.stroke();}
  });
  const tileMap=painted(256,(g,rng)=>{
    g.fillStyle="#f2efdb";g.fillRect(0,0,256,256);
    for(let i=0;i<1200;i++){g.fillStyle=i%2?"rgba(184,178,153,.12)":"rgba(255,255,254,.47)";g.fillRect(rng()*256,rng()*256,1.1,1.4);}
  });
  function finish(map:T.Texture,color:string,meters:number,roughness:number){
    const m=new T.MeshStandardMaterial({map,color,roughness});m.userData.tileMeters=meters;return m;
  }
  const wood=finish(grain,"#fff8ea",1.6,.66),walnut=finish(grain,"#c0936d",1.35,.71);
  const floors=[finish(boards,"#fff4d9",3.6,.60),finish(boards,"#ffe6bc",3.2,.66)];
  const walls=["#fff5df","#fff3e9","#f4f6df"].map(color=>finish(paper,color,1.18,.95));
  const washi=finish(paper,"#fff1cc",.55,.93);washi.side=T.DoubleSide;
  const tiles=["#fffcf1","#fff3dc","#e2eee0","#f5d7ba"].map(c=>finish(tileMap,c,.62,.34));
  return {wood,walnut,floors,walls,washi,tiles};
}
