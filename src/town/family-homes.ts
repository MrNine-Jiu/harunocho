import {decorations,kotatsuCover,wovenPattern} from "./household-details";
import * as T from "three";
import {ball,box,beam,group,line,mesh,paint,type V} from "./kit";
import {cushion,quilt} from "./upholstery";
import {fittedKitchen,roomFinishes,writingDesk} from "./rooms";
import {teaService} from "./joinery";
import type {IndoorSurfaces} from "./interior-surfaces";
import type {paintedFinishes} from "./painted-surfaces";
import atlasUrl from "./materials/family-prints.webp?url";

export function artPrints(){
  const map=new T.TextureLoader().load(atlasUrl);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=new T.MeshStandardMaterial({map,roughness:.93});
  return (parent:T.Object3D,at:V,width:number,height:number,index:number)=>{
    const g=new T.PlaneGeometry(width,height),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,((index%3)+.018+uv.getX(i)*.964)/3,(1-Math.floor(index/3)+.018+uv.getY(i)*.964)/2);
    }
    return mesh(parent,g,m,at,false);
  };
}

export function familyHomes(s:ReturnType<typeof paintedFinishes>,scan:IndoorSurfaces,print:ReturnType<typeof artPrints>,
  plant:(p:T.Object3D,x:number,y:number,z:number,size:number)=>void,readingLight:(source:T.Vector3)=>void){
  const m=roomFinishes(s,scan);
  const deco=decorations(s,scan),waves=wovenPattern("#496a78","#e7d7b3","waves"),picnic=wovenPattern("#b96659","#f4dec0","checks");
  const clay=paint("#db8568"),honey=paint("#e9b257"),mint=paint("#9bc2ad"),aqua=paint("#558e91"),ink=paint("#464953"),rose=paint("#e9a6a4"),milk=paint("#fff1cf");
  function frame(root:T.Object3D,x:number,y:number,z:number,w:number,h:number,id:number,yaw=0){
    const r=group(root,[x,y,z],yaw);box(r,[0,0,0],[w+.10,h+.10,.085],s.walnut,.02);
    box(r,[0,0,.05],[w,h,.020],milk);print(r,[0,0,.063],w-.083,h-.083,id);
  }
  function table(root:T.Object3D,at:V,width:number,depth:number,height:number,top:T.Material){
    const g=group(root,at);
    box(g,[0,height-.055,0],[width,.11,depth],top,.045);
    for(const a of [-1,1])for(const b of [-1,1])box(g,[a*(width/2-.14),height*.5,b*(depth/2-.13)],[.096,height-.10,.105],s.walnut,.014);
    return g;
  }
  function shelves(root:T.Object3D,at:V,w:number,yaw=0){
    const g=group(root,at,yaw);
    for(const y of [.28,.92,1.56])box(g,[0,y,0],[w,.075,.48],s.wood,.014);
    for(const sign of [-1,1])box(g,[sign*(w/2-.032),.82,0],[.065,1.62,.48],s.walnut,.014);
    return g;
  }
  function books(g:T.Object3D,x:number,y:number,n:number){
    for(let i=0;i<n;i++){
      const h=.34+(i*3%5)*.04,ww=.075+(i%3)*.026;
      const b=group(g,[x+i*.13,y+h/2+.003,.04]);b.rotation.z=i===n-1?-.10:0;
      box(b,[0,0,0],[ww,h,.31],[aqua,rose,honey,mint,clay][i%5],.009);
      box(b,[0,h*.18,.158],[ww*.86,.019,.009],milk);
      box(b,[0,-h*.30,.158],[ww*.86,.014,.009],milk);
    }
  }
  function divider(p:T.Object3D,at:V,w:number,h:number,yaw=0){
    const g=group(p,at,yaw);box(g,[0,h/2,0],[w,h,.10],s.washi,.009);
    for(const sign of [-1,1])box(g,[sign*w/2,h/2,0],[.085,h+.08,.16],s.walnut,.01);
    for(let i=0;i<=4;i++)box(g,[0,i*h/4,0],[w,.049,.14],s.wood,.008);
    for(let i=1;i<7;i++)box(g,[w*(i/7-.5),h/2,0],[.027,h,.135],s.wood);
    return g;
  }
  function futon(p:T.Object3D,x:number,z:number,color:number,angle:number){
    const g=group(p,[x,0,z],angle);
    const bed=group(g,[1.98,-.53,-1.8]);
    box(g,[0,.14,0],[3.74,.25,2.13],s.walnut,.065);
    cushion(g,[0,.34,0],[3.63,.28,2.02],scan.natural,scan.natural);
    quilt(bed,scan.quilts[color],scan.natural);
    cushion(g,[-1.32,.56,0],[.69,.19,1.42],scan.natural,scan.upholstery[color]);
  }
  function kitchen(p:T.Object3D,index:number,x:number,z:number,yaw:number){
    const g=group(p,[x,0,z],yaw);
    const cabinets=group(g,[0,0,0]);
    cabinets.scale.y=.68;
    fittedKitchen(cabinets,index,m);
    // Only the solid pier beside the window carries tile and the cup shelf.
    const left=-1.82,right=index===2?-.86:.79,width=right-left,center=(left+right)/2;
    const tiles=group(g,[center,.93,-.57]);
    box(tiles,[0,.32,0],[width,.64,.055],s.tiles[index],.015);
    const columns=Math.ceil(width/.46);
    for(let i=1;i<columns;i++)box(tiles,[(i/columns-.5)*width,.32,.034],[.012,.63,.012],milk);
    box(tiles,[0,.32,.035],[width-.02,.012,.012],milk);
    const shelf=group(g,[center,1.77,-.37]);
    box(shelf,[0,0,0],[width,.075,.42],s.wood,.022);
    const cups=index===2?3:4;
    for(let i=0;i<cups;i++){
      const x=((i+.5)/cups-.5)*(width-.06)-.025;
      mesh(shelf,new T.CylinderGeometry(.108,.125,.19,20),i%2?mint:milk,[x,.133,.025]);
      mesh(shelf,new T.TorusGeometry(.067,.018,6,15),s.walnut,[x+.113,.15,.025]);
    }
  }
  // Glazed plates standing on a shallow rail, with raised rims, brushed cobalt bands and plum blossoms.
  function diningShelf(p:T.Group,x:number,z:number){
    const g=group(p,[x,1.89,z],Math.PI/2);
    box(g,[0,0,.11],[2.45,.076,.34],s.wood,.020);
    for(const k of [-1,1])beam(g,[k*.86,-.19,.025],[k*.86,-.035,.25],.029,s.walnut,.031,8);
    const china=paint("#ffeed2",.28),blue=paint("#466f87",.35);
    for(let i=0;i<3;i++){
      const dish=group(g,[(i-1)*.71,.34,.143]);dish.rotation.x=-.13;
      const shell=new T.LatheGeometry([[0,-.04],[.19,-.035],[.292,-.008],[.311,.029],[.30,.044],[.26,.013],[.18,-.008],[0,-.011]].map(([r,h])=>new T.Vector2(r,h)),40);
      mesh(dish,shell,china,[0,0,0]).rotation.x=Math.PI/2;
      for(const r of [.261,.289])mesh(dish,new T.TorusGeometry(r,.006,5,36),blue,[0,0,.032]);
      for(let flower=0;flower<3;flower++){
        const fx=-.095+flower*.070,fy=-.036+flower*.046;
        for(let n=0;n<5;n++){const a=n*2*Math.PI/5;
          ball(dish,[fx+.030*Math.cos(a),fy+.030*Math.sin(a),.006],[.026,.025,.005],i===1?clay:blue,10);}
        ball(dish,[fx,fy,.013],[.017,.016,.005],honey,9);
      }
    }
  }
  function rug(p:T.Object3D,at:V,w:number,d:number,cloth:T.Material){
    box(p,at,[w,.045,d],cloth,.022,false);
    for(const side of [-1,1])box(p,[at[0]+side*(w/2-.13),at[1]+.026,at[2]],[.036,.005,d-.11],scan.natural,0,false);
  }
  function teaTable(p:T.Object3D,at:V,w:number,d:number,h:number){
    const t=table(p,at,w,d,h,s.wood);teaService(t,0,h,0,scan,false);return t;
  }
  function familySofa(p:T.Object3D){
    const g=group(p,[-1.75,0,-1.59]);
    box(g,[0,.39,0],[3.18,.21,1.42],s.walnut,.05);
    for(const x of [-1.36,1.36])for(const z of [-.51,.51])beam(g,[x,.05,z],[x*.97,.36,z*.92],.064,s.walnut,.09,12);
    for(const x of [-.69,.69]){cushion(g,[x,.64,.07],[1.33,.33,1.20],scan.upholstery[0],scan.natural);
      cushion(g,[x,1.08,-.52],[1.34,.34,.88],scan.upholstery[0],scan.natural).rotation.x=1.32;}
    for(const x of [-1.52,1.52])box(g,[x,.82,.02],[.23,.60,1.36],scan.upholstery[0],.105);
    cushion(g,[-1.04,.97,-.18],[.57,.19,.56],scan.quilts[1],scan.natural).rotation.x=1.03;
    cushion(g,[1.01,.97,-.18],[.52,.19,.55],scan.quilts[2],scan.natural).rotation.x=1.18;
  }
  function teddy(p:T.Object3D,at:V,size:number){
    const g=group(p,at);g.scale.setScalar(size);
    ball(g,[0,.20,0],[.19,.22,.15],honey,18);ball(g,[0,.47,.022],[.177,.164,.15],honey,20);
    for(const k of [-1,1]){ball(g,[k*.14,.59,0],[.075,.075,.048],honey,14);ball(g,[k*.155,.094,.11],[.08,.081,.11],honey,14);
      ball(g,[k*.067,.49,.155],[.016,.019,.012],ink,10);ball(g,[k*.20,.23,.018],[.072,.12,.065],honey,14);}
    ball(g,[0,.416,.145],[.077,.061,.04],milk,14);ball(g,[0,.443,.183],[.024,.02,.011],ink,10);
    box(g,[0,.33,.148],[.19,.04,.035],clay,.017);
  }
  function bunk(p:T.Object3D){
    const g=group(p,[-.72,0,-1.70]);
    for(const x of [-1.86,1.86])for(const z of [-.80,.80]){
      box(g,[x,1.28,z],[.135,2.56,.135],s.wood,.025);
      ball(g,[x,2.57,z],[.079,.065,.079],s.wood,12);}
    for(const [y,tint] of [[.35,1],[1.70,0]]){
      box(g,[0,y,0],[3.80,.17,1.69],s.wood,.033);
      cushion(g,[0,y+.17,0],[3.63,.24,1.59],scan.natural,scan.natural);
      cushion(g,[.54,y+.33,.02],[2.22,.17,1.62],tint?picnic:waves,scan.natural);
      cushion(g,[-1.33,y+.35,0],[.71,.19,1.03],scan.natural,scan.upholstery[tint]);
    }
    for(const y of [2.0,2.35]){box(g,[-.24,y,-.81],[3.28,.078,.071],s.wood,.015);box(g,[-.63,y,.81],[2.50,.078,.071],s.wood,.015);}
    for(const x of [1.00,1.65])beam(g,[x,.01,1.16],[x,2.39,.83],.052,s.walnut,.052,14);
    for(let i=1;i<7;i++)beam(g,[1,i*.32,1.16-.044*i],[1.65,i*.32,1.16-.044*i],.048,s.wood,.048,14);
    teddy(g,[-.83,.65,.36],.68);
  }
  function atelier(p:T.Object3D){
    const g=group(p,[-1.84,0,-.70],.17);
    const t=table(g,[0,0,.72],2.30,1.12,1.06,s.wood);
    print(t,[-.35,1.067,.02],.76,.70,5).rotation.x=-Math.PI/2;
    for(let i=0;i<6;i++){const x=.17+(i%3)*.18,z=.56+Math.floor(i/3)*.19;
      mesh(t,new T.CylinderGeometry(.083,.066,.092,16),[clay,aqua,honey,rose,mint,milk][i],[x,1.113,z-.56]);}
    const e=group(g,[0,0,-.46]);for(const side of [-1,1])beam(e,[side*.72,0,.30],[side*.33,2.89,-.25],.045,s.walnut,.042,10);
    beam(e,[0,0,-.88],[0,2.55,-.17],.043,s.walnut,.04,10);
    const panel=group(e,[0,1.81,.071]);panel.rotation.x=-Math.atan2(.55,2.89);
    frame(panel,0,0,0,1.55,1.53,5);box(panel,[0,-.852,.004],[1.91,.074,.28],s.wood,.022);
    const stools=[[-1.45,.99],[1.37,.55]];
    for(const [x,z] of stools){mesh(g,new T.CylinderGeometry(.34,.31,.10,24),mint,[x,.61,z]);
      for(let j=0;j<3;j++){const a=j*Math.PI*2/3;beam(g,[x+.29*Math.sin(a),0,z+.29*Math.cos(a)],[x+.19*Math.sin(a),.60,z+.19*Math.cos(a)],.039,s.walnut);}}
  }
  function tatami(p:T.Object3D,x:number,z:number,w:number,d:number,y:number){
    const g=group(p,[x,y,z]);box(g,[0,.076,0],[w,.15,d],s.walnut,.025);
    for(let i=0;i<4;i++){const xx=-w/2+(i+.5)*w/4;box(g,[xx,.17,0],[w/4-.015,.046,d-.065],scan.rush,.014);
      box(g,[xx-w/8+.041,.196,0],[.064,.006,d-.067],scan.indigo,0,false);}
    return g;
  }
  function piano(p:T.Object3D,backWall:number){
    const g=group(p,[-.24,0,backWall+.54]);
    box(g,[0,1.11,0],[2.95,1.98,.78],s.walnut,.064);
    box(g,[0,1.56,.40],[2.76,.81,.085],s.wood,.025);
    box(g,[0,1.05,.56],[2.92,.16,.55],s.walnut,.025);
    for(let k=0;k<36;k++){
      const x=-1.25+k*.071;box(g,[x,1.16,.57],[.068,.055,.42],milk,.007);
      if(![2,6].includes(k%7)&&k<35)box(g,[x+.036,1.202,.48],[.039,.061,.258],ink,.006);
    }
    for(const side of [-1,1]){box(g,[side*1.33,.56,.63],[.105,.94,.13],s.walnut,.02);
      box(g,[side*.22,.11,.48],[.074,.052,.22],scan.brass,.018);}
    const music=group(g,[0,1.53,.47]);music.rotation.x=-.15;
    for(const side of [-1,1]){box(music,[side*.203,0,0],[.40,.47,.022],milk,.012);
      for(let line=0;line<15;line++)box(music,[side*.204,.165-line*.023,.017],[.31,.004,.003],ink);
      for(let n=0;n<9;n++)ball(music,[side*.205-.115+(n%3)*.10,.123-Math.floor(n/3)*.112+.015*(n%3),.021],[.014,.009,.005],ink,8);}
    const seat=table(g,[0,0,1.39],1.29,.61,.58,s.walnut);cushion(seat,[0,.638,0],[1.25,.14,.60],scan.upholstery[2],scan.natural);
  }
  return (p:T.Group,w:number,d:number,upper:boolean,style:number)=>{
    const north=-d/2+.20;
    if(style===0&&!upper){
      rug(p,[-1.6,.035,-.13],4.89,4.21,waves);familySofa(p);teaTable(p,[-1.65,.06,.61],2.35,1.12,.53);
      frame(p,-1.76,2.50,north,1.65,1.38,0);frame(p,-3.30,2.42,north,.91,.84,1);frame(p,-.29,2.64,north,.80,.88,2);
      const b=shelves(p,[-1.68,0,north+.38],3.1);books(b,-1.35,.32,8);teddy(b,[.71,.96,.04],.71);
      deco.clock(p,3.90,2.78,north+.07);deco.basket(p,-3.89,.34);
      kitchen(p,0,w/2-.79,-1.34,-Math.PI/2);teddy(p,[-.45,.06,.87],.69);
      for(let i=0;i<4;i++)box(p,[-.55+(i%2)*.25,.15+.21*Math.floor(i/2),1.37],[.21,.21,.21],[mint,rose,honey,aqua][i],.023);
      plant(p,2.82,0,north+.68,1.31);
    }else if(style===0){
      bunk(p);divider(p,[2.48,0,-1.49],2.25,2.62,-Math.PI/2);
      deco.flags(p,-.26,3.24,north+.08,3.80);frame(p,-1.42,2.55,north,1.29,.91,1);deco.basket(p,1.91,.39);
      rug(p,[.05,.038,.92],3.31,1.54,scan.quilts[1]);readingLight(writingDesk(group(p,[w/2-.8,0,-.79],-Math.PI/2),m));
      const b=shelves(p,[2.56,0,north+.44],1.95);books(b,-.82,.32,6);teddy(b,[.39,1.60,0],.65);
    }else if(style===1&&!upper){
      atelier(p);divider(p,[-w/2+1.45,0,-2.32],2.45,2.28);
      kitchen(p,1,w/2-.87,-1.34,-Math.PI/2);const b=shelves(p,[-w/2+.52,0,.30],2.52,Math.PI/2);
      books(b,-.98,.32,7);for(let j=0;j<4;j++)mesh(b,new T.LatheGeometry([[.07,0],[.16,.06],[.18,.18],[.13,.29],[.09,.33]].map(([r,y])=>new T.Vector2(r,y)),24),[mint,clay,milk,aqua][j],[j*.46-.7,.96,.01]);
      frame(p,-w/2+.18,2.64,.31,1.47,1.48,2,Math.PI/2);plant(p,-3.85,0,2.95,1.05);
    }else if(style===1){
      const deck=tatami(p,-1.56,.47,5.13,4.37,0);futon(group(deck,[0,.197,0]),-.07,.01,1,-Math.PI/2);
      divider(p,[1.29,0,.07],3.29,2.72,-Math.PI/2);
      frame(p,-w/2+.22,2.40,-1.81,1.30,1.20,5,Math.PI/2);
      const bedside=table(p,[-3.91,0,-1.68],1.04,.64,.47,s.wood);
      for(let j=0;j<2;j++)box(bedside,[-.12,.506+.076*j,.04],[.56,.070,.36],j?mint:rose,.013).rotation.y=.11*j;
      const glasses=group(bedside,[-.12,.612,.08],.11);
      for(const k of [-1,1]){const lens=mesh(glasses,new T.TorusGeometry(.063,.007,6,18),ink,[.07*k,.012,0]);
        lens.rotation.x=-Math.PI/2;lens.scale.y=.7;beam(glasses,[k*.126,.012,0],[k*.109,.022,-.107],.005,ink);}
      beam(glasses,[-.02,.012,0],[.02,.012,0],.006,ink);
      const b=shelves(p,[3.24,0,2.38],2.44);books(b,-1.04,.32,8);
      plant(p,-3.80,0,3.33,1.25);
    }else if(!upper){
      const deck=tatami(p,-1.50,-.53,5.43,4.24,0);
      const k=table(deck,[0,.21,0],2.27,1.55,.64,s.walnut);
      kotatsuCover(k,picnic,scan.natural);
      box(k,[0,.734,0],[2.35,.11,1.67],s.wood,.05);teaService(k,0,.79,0,scan,true);
      for(const x of [-1.77,1.77])cushion(deck,[x,.29,0],[.84,.15,.90],scan.upholstery[2],scan.natural);
      const alcove=deco.tokonoma(p,-w/2+.12,-2.16,north+.61);
      frame(alcove,-1.71,2.01,-.389,1.10,1.53,5);
      kitchen(p,2,1.09,north+.62,0);plant(p,-w/2+.66,0,2.54,1.0);
      deco.clock(group(p,[-w/2+.20,0,-1.49],Math.PI/2),0,2.50,0);diningShelf(p,-w/2+.16,.17);
    }else{
      piano(p,north);futon(p,-3.46,.47,2,-Math.PI/2);divider(p,[-1.90,0,-.91],2.45,2.46,-Math.PI/2);
      frame(p,-.31,2.94,north,1.29,1.28,2);frame(p,1.20,2.72,north,.95,.83,0);
      const b=shelves(p,[2.26,0,north+.37],1.65);books(b,-.68,.32,7);teddy(b,[.31,.96,0],.63);
      rug(p,[.21,.04,-.78],3.13,1.68,waves);
    }
  };
}
