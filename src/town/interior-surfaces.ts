import * as T from "three";

const assets=import.meta.glob<string>("./materials/indoor/*.webp",{eager:true,query:"?url",import:"default"});
type Surface="linen"|"rush"|"veneer";

// One set of scans per scene. Furniture dyes share the underlying weave and relief.
export function interiorSurfaces(){
  const loader=new T.TextureLoader(),maps=new Map<string,T.Texture>();
  function layer(kind:Surface,channel:"color"|"normal"|"rough"){
    const key=kind+"-"+channel;
    if(!maps.has(key)){
      const texture=loader.load(assets["./materials/indoor/"+key+".webp"]);
      texture.colorSpace=channel==="color"?T.SRGBColorSpace:T.NoColorSpace;
      texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;maps.set(key,texture);
    }
    return maps.get(key)!;
  }
  function finish(kind:Surface,color:string,meters:number,relief:number,roughness=1){
    const m=new T.MeshStandardMaterial({color,map:layer(kind,"color"),normalMap:layer(kind,"normal"),
      roughnessMap:layer(kind,"rough"),roughness,normalScale:new T.Vector2(relief,relief)});
    m.userData.tileMeters=meters;
    return m;
  }
  const upholstery=["#799798","#bd8b7b","#8d9a79"].map(c=>finish("linen",c,.64,.69));
  const print=loader.load(assets["./materials/indoor/quilt-print.webp"]);
  print.colorSpace=T.SRGBColorSpace;print.wrapS=print.wrapT=T.RepeatWrapping;print.anisotropy=4;
  const quilts=upholstery.map(cloth=>{const m=cloth.clone();m.map=print;m.side=T.DoubleSide;return m;});
  return { oak:finish("veneer","#e6c7a0",1.4,.36,.88), darkOak:finish("veneer","#a17a60",1.35,.45,.9),
    rush:finish("rush","#d4cb9d",1.25,.78),
    upholstery,quilts,
    natural:finish("linen","#efddbf",.72,.48), indigo:finish("linen","#344f67",.64,.67),
    brass:new T.MeshStandardMaterial({color:"#bb945b",metalness:.78,roughness:.40}),
    porcelain:new T.MeshPhysicalMaterial({color:"#eae3d0",roughness:.30,clearcoat:.32,clearcoatRoughness:.23}) };
}
export type IndoorSurfaces=ReturnType<typeof interiorSurfaces>;
