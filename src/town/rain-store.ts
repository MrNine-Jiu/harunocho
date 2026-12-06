import type {paintedFinishes} from "./painted-surfaces";
import type {artPrints} from "./family-homes";
import * as T from "three";
import {furnitureBounds} from "./room-walk";
import type { IndoorSurfaces } from "./interior-surfaces";
import { acousticTile, bottleLabels } from "./shop-print";
import { ball, batch, beam, box, flat, group, line, mesh, paint, random, surface, type V } from "./kit";

export const SHOP_FRONT = .65;
export const SHOP_RIGHT = 2.37;
export const DRIP_POINTS: V[] = [[-8.78, 3.38, 1.48], [-7.20, 3.38, 1.48], [-5.23, 3.38, 1.48],
  [-2.06, 3.38, 1.48], [.58, 3.38, 1.48], [2.86, 3.34, -.1], [2.86, 3.34, -2.3], [2.86, 3.34, -4.2]];

export function printed(text: string, background: string, ink: string, options: { small?: string; light?: boolean; ratio?: number } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = Math.round(512 / (options.ratio ?? 2.8));
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, width, 4); ctx.fillRect(0, height - 4, width, 4);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `bold ${height * (options.small ? .45 : .68)}px Meiryo, "Yu Gothic", sans-serif`;
  const food = ["おにぎり","BENTO","SNACK","珈琲"].indexOf(text);
  if (food >= 0) {
    // Block printed food vignette on the wrapper; keep type legible at shelf scale.
    ctx.fillStyle = ["#547d69","#ad5747","#d7aa49","#785749"][food];
    ctx.fillRect(0,height*.77,width,height*.23);
    ctx.fillStyle = "#f8edd1";
    ctx.beginPath(); ctx.ellipse(width*.23,height*.43,width*.15,height*.28,-.12,0,Math.PI*2); ctx.fill();
    ctx.save(); ctx.translate(width*.23,height*.42);ctx.scale(height/200,height/200);
    if (food === 0) {
      ctx.beginPath();ctx.moveTo(-31,25);ctx.quadraticCurveTo(-42,23,-14,-20);
      ctx.quadraticCurveTo(0,-43,14,-19);ctx.quadraticCurveTo(43,28,26,28);ctx.closePath();
      ctx.fillStyle="#fffaf0";ctx.strokeStyle="#988c74";ctx.lineWidth=2;ctx.fill();ctx.stroke();
      ctx.fillStyle="#344c41";ctx.fillRect(-13,5,25,23);
    } else if(food===1) {
      ctx.fillStyle="#854b3f";ctx.fillRect(-32,-18,65,40);
      for(let n=0;n<6;n++) {ctx.beginPath();ctx.fillStyle=["#edba61","#b46d55","#9baf79","#ebe0b5"][n%4];ctx.arc(-21+(n%3)*21,-7+Math.floor(n/3)*16,7,0,Math.PI*2);ctx.fill();}
    } else {
      for(let n=0;n<3;n++){ctx.beginPath();ctx.fillStyle=food===2?"#df984f":"#815846";ctx.ellipse(-21+n*18,Math.sin(n*2)*13,9,16,-.65+n*.42,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#ae865b";ctx.stroke();}
    }
    ctx.restore();
    ctx.fillStyle=ink;ctx.font='bold '+height*.235+'px Meiryo, sans-serif';
    ctx.fillText(text,width*.69,height*.40,width*.53);
    ctx.font='bold '+height*.071+'px Arial';ctx.fillText("HARU  •  SELECT",width*.69,height*.61);
  } else ctx.fillText(text, width / 2, height * (options.small ? .41 : .54), width * .88);
  if (options.small) {
    ctx.font = `bold ${height * .17}px Arial, sans-serif`;
    ctx.fillText(options.small, width / 2, height * .77, width * .83);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return options.light ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map, roughness: .76 });
}

function face(parent: T.Object3D, at: V, w: number, h: number, material: T.Material, angle = 0) {
  const sign = mesh(parent, new T.PlaneGeometry(w, h), material, at, false);
  sign.rotation.y = angle;
  return sign;
}

export function makeStore(scene: T.Scene, scans:IndoorSurfaces, finishes:ReturnType<typeof paintedFinishes>, print:ReturnType<typeof artPrints>,heightScale:number) {
  const foundation = group(scene, [0, 0, 0]);
  const interior = group(scene, [0, 0, 0]);
  const facade = group(scene, [0, 0, 0]);
  const dynamic = group(scene, [0, 0, 0]);
  const roof = group(scene, [0, 0, 0]);
  const street = group(scene, [0, 0, 0]);
  const rng = random(91277);
  const cement = surface("#b6afa5", "plaster"), ivory = surface("#e5d9ba", "plaster");
  const dark = paint("#283541", .60, .20), seal = paint("#465358", .63, .23);
  const teal = paint("#477987", .47, .09), gum = paint("#d4caf3", .65);
  const brass = paint("#ac8f61", .52, .45);
  const oak = surface("#896752", "wood"), paleWood = surface("#c2a688", "wood");

  const lightCenters:V[]=[];
  const lit = new T.MeshStandardMaterial({color:"#fff9e9",emissive:"#fff1d6",emissiveIntensity:2.2,roughness:.28});
  const warm = new T.MeshBasicMaterial({ color: "#d8ad86" });
  const frost = new T.MeshBasicMaterial({ color: "#badbe4" });

  const yellow = paint("#c4ad64", .73);
  const glass = new T.MeshPhysicalMaterial({ color: "#b8e1ef", transparent: true, opacity: .119, depthWrite: false,
    metalness: .15, roughness: .22, clearcoat: .6, clearcoatRoughness: .22, side: T.DoubleSide });
  const label = printed("コンビニ", "#e9daba", "#275868", { light: true, small: "SAKURA MART", ratio: 3.4 });
  const sideLabel = printed("24H", "#8cbdcb", "#243d57", { light: true, small: "OPEN", ratio: 1.3 });

  box(foundation, [-3.39, .33, -3.65], [11.62, .54, 8.67], cement, .085);
  for (let i = 0; i < 18; i++) for (let j = 0; j < 13; j++) {
    box(foundation, [-8.86 + i * .64, .608, -7.62 + j * .63], [.635, .033, .625], finishes.tiles[i===1||j===2?2:((i+2*j)%7===0?1:0)], .003, false);
  }
  box(foundation, [-3.55, .526, 1.01], [2.82, .262, .80], cement, .062);
  box(foundation, [-3.55, .665, .94], [1.74, .034, .57], dark, .025);
  for (let x = -4.31; x < -2.8; x += .098) box(foundation, [x, .686, .93], [.028, .011, .49], seal, .006, false);

  // Shelving, chilled displays and individual packages are real geometry behind the glazing.
  const cartons = ["#c86150", "#edb768", "#69a8b0", "#8b91bf", "#e5c48c", "#83ac78", "#e09d9b", "#dbbc65"].map((color) => paint(color));
  const wrappers = [printed("おにぎり", "#e5dcc1", "#3c554b", { ratio: 1.65 }), printed("BENTO", "#d2b08b", "#695455", { ratio: 1.65 }),
    printed("SNACK", "#c98f7f", "#f2e7c3", { ratio: 1.65 }), printed("珈琲", "#c0ada1", "#51423f", { ratio: 1.65 })];
  const rice=paint("#f1e6ce"),seaweed=paint("#3e5348"),salmon=paint("#c78562"),peas=paint("#8f9c60");
  const riceOutline=new T.Shape().moveTo(-.124,0).quadraticCurveTo(-.175,.015,-.146,.086)
    .lineTo(-.047,.264).quadraticCurveTo(0,.327,.047,.264).lineTo(.146,.086).quadraticCurveTo(.175,.015,.124,0).closePath();
  const triangle=new T.ExtrudeGeometry(riceOutline,{depth:.14,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:1,curveSegments:4});
  const pouchProfile=new T.Shape().moveTo(-.128,.012).lineTo(.128,.012).lineTo(.151,.065).lineTo(.129,.285)
    .lineTo(.135,.327).lineTo(-.135,.327).lineTo(-.129,.285).lineTo(-.151,.065).closePath();
  const pouch=new T.ExtrudeGeometry(pouchProfile,{depth:.116,bevelEnabled:true,bevelSize:.009,bevelThickness:.014,bevelSegments:1});
  const bottle=new T.LatheGeometry([[.066,0],[.083,.021],[.083,.188],[.077,.222],[.042,.262],[.037,.289]].map(([x,y])=>new T.Vector2(x,y)),12);
  const tea=["#838b3f","#ad743a","#9fbec3"].map(c=>new T.MeshPhysicalMaterial({color:c,roughness:.20,clearcoat:.65,clearcoatRoughness:.12}));
  const capColors=[peas,ivory,teal],labels=bottleLabels();
  const prices=["¥138","¥298","¥168","¥108"].map((p,i)=>printed(p,"#f4eaca","#453f35",{small:["おむすび","弁当","菓子","お茶"][i],ratio:2.2}));
  const steelShelf=new T.MeshStandardMaterial({color:"#d6d4bc",metalness:.46,roughness:.47});
  const categories=["おむすび","お弁当","おやつ","お茶"].map((name,i)=>printed(name,["#41645a","#9e5d49","#b88743","#47656d"][i],"#fff2da",{small:["RICE","BENTO","SNACK","TEA"][i],ratio:3.2}));
  function pack(parent:T.Object3D,x:number,y:number,z:number,variant:number,flavour=0){
    const n=flavour%3;
    switch(variant){
      case 0:
        mesh(parent,triangle,rice,[x,y+.012,z-.075],false);
        box(parent,[x,y+.066,z+.077],[.123,.117,.018],seaweed,.008,false);
        face(parent,[x+.025,y+.161,z+.081],.143,.091,wrappers[0]);
        box(parent,[x,y+.116,z+.084],[.010,.181,.006],salmon,0,false);break;
      case 1:
        box(parent,[x,y+.047,z],[.310,.089,.24],dark,.022,false);
        box(parent,[x-.056,y+.095,z],[.148,.050,.194],rice,.021,false);
        box(parent,[x+.064,y+.104,z-.040],[.092,.057,.084],salmon,.018,false);
        ball(parent,[x+.074,y+.109,z+.056],[.048,.028,.059],peas,8);
        box(parent,[x,y+.144,z],[.314,.021,.242],glass,.008,false);
        face(parent,[x,y+.046,z+.123],.223,.043,wrappers[1]);break;
      case 2:
        mesh(parent,pouch,[salmon,peas,yellow][n],[x,y,z-.053],false);
        face(parent,[x,y+.165,z+.079],.231,.177,wrappers[2]);
        box(parent,[x,y+.302,z+.065],[.249,.017,.019],ivory,0,false);break;
      default:
        mesh(parent,bottle,tea[n],[x,y,z],false);
        mesh(parent,new T.CylinderGeometry(.085,.085,.143,16,1,true),labels[n],[x,y+.137,z],false);
        mesh(parent,new T.CylinderGeometry(.045,.045,.041,12),capColors[n],[x,y+.302,z],false);
    }
  }
  for (const [index, center] of [[0, -4.96], [1, -2.92]] as const) {
    const shelf = group(interior, [-1.96, .646, center]);
    box(shelf, [0, 1.08, -.25], [5.76, 2.14, .11], steelShelf, .034);
    for(const x of [-2.7,-1.35,0,1.35,2.7]){
      box(shelf,[x,1.10,-.171],[.048,2.07,.053],seal,.006);
      for(let i=0;i<14;i++)box(shelf,[x,.16+i*.14,-.142],[.019,.046,.008],dark,0,false);
    }
    box(shelf,[0,2.36,-.20],[5.68,.31,.085],scans.darkOak,.027);
    for(let i=0;i<3;i++)face(shelf,[-1.83+i*1.83,2.36,-.151],1.69,.26,categories[(i+index)%4]);
    for (const x of [-2.80, 2.80]) box(shelf, [x, 1.11, .02], [.10, 2.17, .79], seal, .027);
    for (let level = 0; level < 5; level++) {
      const y = .19 + level * .42;
      box(shelf, [0, y, .095], [5.60, .082, .74], ivory, .030);
      box(shelf, [0, y, .486], [5.64, .093, .055], index ? teal : brass, .014);
      for (let slot = 0; slot < 16; slot++) {
        if (rng() < .07) continue;
        const type=(level+index)%4, px=-2.61+.348*slot;
        pack(shelf,px,y+.054,.30,type,Math.floor(slot/4));
        if(slot%5!==1)pack(shelf,px,y+.054,.018,type,Math.floor(slot/4));
        if (slot % 3 === 0) face(shelf,[px,y,.517],.177,.073,prices[type]);
      }
    }
    // The feature faces the open rear aisle. The new-arrivals sign sits on the end panel.
    const poster=index?group(shelf,[.92,1.32,-.323],Math.PI):group(shelf,[2.86,1.32,.02],Math.PI/2);
    box(poster,[0,0,0],[.70,.83,.025],paleWood,.012);
    if(index)print(poster,[0,0,.015],.65,.77,4);
    else face(poster,[0,0,.015],.65,.77,printed("新商品","#e9d9b6","#536c65",{small:"SAKURA MART",ratio:.85}));
    if(index===1){
      for(let i=0;i<7;i++){
        const flag=new T.Shape().moveTo(-.11,0).lineTo(.11,0).lineTo(0,-.17).closePath();
        mesh(shelf,new T.ExtrudeGeometry(flag,{depth:.008,bevelEnabled:false}),cartons[[3,6,0,4][i%4]],[-2.22+i*.43,2.20-.065*Math.sin(i*.51),.031],false);
      }
    }
    const endcap=group(shelf,[-2.87,0,.04],-Math.PI/2);
    const sign=printed(index?"おやつ":"新商品","#efdfb9",index?"#9e594e":"#46695b",{ratio:2.5});
    face(endcap,[0,1.96,.018],.65,.26,sign);
    for(let tier=0;tier<3;tier++){
      const y=.30+tier*.46;
      box(endcap,[0,y,.11],[.68,.042,.24],ivory);
      for(const side of [-1,1])pack(endcap,side*.155,y+.032,.12,index?2:0,tier+index);
    }
  }
  for (let cooler = 0; cooler < 3; cooler++) {
    // The insulated cabinet back ends at z = -7.57. The wall's inner face is -7.66.
    const unit = group(interior, [-7.66 + cooler * 2.82, .635, -6.94]);
    box(unit, [0, 1.20, -.28], [2.67, 2.4, .70], teal, .09);
    box(unit, [0, 1.20, .10], [2.48, 2.2, .044], seal, .018);
    box(unit, [0, 2.27, .23], [2.49, .13, .11], frost, .025, false);
    for (let row = 0; row < 5; row++) {
      const y = .28 + row * .394;
      box(unit, [0, y, .22], [2.42, .055, .42], ivory, .016, false);
      for (let col = 0; col < 8; col++) pack(unit,-1.055+col*.30,y+.029,.26,3,cooler+Math.floor(col/4));
    }
    for (const x of [-1.248, 0, 1.248]) box(unit, [x, 1.18, .447], [.081, 2.23, .10], dark, .021);
    for (const x of [-.15, .15]) box(unit, [x, 1.31, .513], [.031, .30, .053], brass, .014);
    box(unit, [0, 1.16, .459], [2.41, 2.15, .018], glass, 0, false);
  }

  // The shop shell is stretched vertically. Set service surfaces in world metres
  // from the finished tile and seat the separate appliance groups on those surfaces.
  const floorY=.608+.033/2;
  const checkout = group(interior, [-7.17, floorY, -1.28]);
  const counterBase=group(checkout,[0,0,0]);
  const counterTop=.92/heightScale;
  counterBase.scale.y=counterTop/1.285;
  box(counterBase, [0, .59, 0], [3.36, 1.17, .83], teal, .086);
  box(counterBase, [0, 1.21, 0], [3.56, .15, 1.06], paleWood, .071);
  for (let n = 0; n < 9; n++) box(counterBase, [-1.46 + n * .36, .58, .437], [.223, .85, .047], ivory, .029);
  const equipment=group(checkout,[0,counterTop-1.285/heightScale,0]);
  equipment.scale.y=1/heightScale;
  box(equipment,[-.33,1.316,-.12],[.24,.064,.14],seal,.015);
  box(equipment, [-.33, 1.52, -.12], [.58, .41, .105], dark, .065).rotation.x = -.23;
  box(equipment, [-.33, 1.53, -.057], [.45, .29, .018], frost, .035, false).rotation.x = -.23;
  box(equipment, [1.12, 1.59, -.08], [.60, .64, .57], seal, .06);
  box(equipment, [1.12, 1.58, .224], [.45, .33, .023], dark, .028);
  box(equipment, [1.12, 1.79, .221], [.32, .074, .032], warm, .017);
  box(equipment,[1.12,1.65,.30],[.27,.047,.17],brass,.01);
  mesh(equipment,new T.CylinderGeometry(.082,.067,.135,12),ivory,[1.12,1.3525,.325]);
  box(equipment,[-.92,1.325,.26],[.36,.08,.25],dark,.028);
  box(equipment,[-.92,1.373,.26],[.24,.016,.13],frost,.006,false);
  for(let i=0;i<12;i++)box(equipment,[-1.04+i%4*.063,1.3885,.224+Math.floor(i/4)*.04],[.042,.015,.025],seal,.004,false);
  const till=printed("お会計","#344945","#d8dfaa",{small:"SAKURA MART  /  REGISTER 01",ratio:2.8});
  face(equipment,[-.33,1.53,-.034],.448,.257,till);
  for (let i = 0; i < 4; i++) mesh(equipment, new T.CylinderGeometry(.071, .060, .19, 9), ivory, [.19 + i * .16, 1.38, .18], false);
  const oden = group(interior, [-7.05, floorY, -2.40]);
  const odenBase=group(oden,[0,0,0]);
  const odenTop=.88/heightScale;
  odenBase.scale.y=odenTop/1.32;
  box(odenBase, [0, .59, 0], [1.75, 1.18, .79], paleWood, .055);
  box(odenBase, [0, 1.22, 0], [1.59, .20, .71], brass, .037);
  const foodTray=group(oden,[0,odenTop-1.32/heightScale,0]);
  foodTray.scale.y=1/heightScale;
  for(let i=0;i<6;i++){
    const x=-.51+(i%3)*.50,z=i<3?-.18:.12;
    ball(foodTray,[x,1.34,z],[.163,.087,.129],[rice,salmon,cartons[1]][i%3],10);
    if(i>2)beam(foodTray,[x-.08,1.36,z],[x+.16,1.46,z+.07],.013,paleWood,.010,6);
  }
  for(const x of [-.26,.26])box(foodTray,[x,1.34,0],[.025,.11,.66],seal);
  box(foodTray,[0,1.34,0],[1.52,.11,.022],seal);
  box(foodTray, [0, 1.48, .30], [1.57, .28, .021], glass, 0, false);
  const freezer = group(interior, [1.23, .64, -1.93]);
  box(freezer, [0, .48, 0], [1.20, .96, 2], ivory, .072);
  box(freezer, [0, .971, 0], [1.11, .046, 1.83], frost, .027);
  for (let i = 0; i < 8; i++) box(freezer, [i % 2 ? -.24 : .24, 1.006, -.74 + Math.floor(i / 2) * .38], [.34, .067, .28], cartons[i], .032, false);
  box(freezer, [0, 1.057, 0], [1.13, .032, 1.88], glass, .023, false);
  const magazine = group(interior, [1.35, .64, -.09], -Math.PI / 2);
  for (const sign of [-1, 1]) box(magazine, [sign * .65, .56, 0], [.12, 1.12, .33], paleWood, .041);
  for (const y of [.33,.74]) box(magazine, [0, y, .16], [1.33, .063, .28], paleWood, .027);
  const covers=[printed("春の散歩","#b4cab9","#39524a",{small:"TOWN JOURNAL",ratio:.77}),
    printed("暮らし","#e3bb97","#784c47",{small:"LIVING",ratio:.77}),printed("旅日和","#acb9ce","#45516b",{small:"TRAVEL",ratio:.77})];
  for (let i = 0; i < 6; i++) {
    const y = i < 3 ? .33 : .74;
    box(magazine,[-.43+i%3*.43,y+.229,.089],[.35,.49,.044],ivory).rotation.x=-.13;
    face(magazine, [-.43 + i % 3 * .43, y + .229, .116], .35, .49, covers[i%3]).rotation.x = -.13;
  }
  // Low bakery table behind the street window. The door aisle stays open
  // to its left, with the refrigerated chest in the next bay to its right.
  const bakery=group(interior,[-.91,.64,-.55]),crust=paint("#c79a69"),toast=paint("#d7b482");
  box(bakery,[0,.63,0],[1.60,.12,.77],paleWood,.032);
  for(const x of [-.68,.68])for(const z of [-.28,.28])box(bakery,[x,.30,z],[.074,.61,.074],seal);
  for(const side of [-1,1]){
    const tray=group(bakery,[side*.39,.70,0]);
    box(tray,[0,.026,0],[.73,.054,.66],oak,.019);
    for(const x of [-.35,.35])box(tray,[x,.084,0],[.036,.109,.66],paleWood);
    for(const z of [-.31,.31])box(tray,[0,.084,z],[.69,.109,.037],paleWood);
    for(let j=0;j<6;j++){
      const x=(j%2-.5)*.30,z=(Math.floor(j/2)-1)*.199;
      ball(tray,[x,.138,z],[.135,.086,.085],side<0?crust:toast,10);
      for(const dx of [-.048,.025])box(tray,[x+dx,.211,z],[.012,.013,.065],ivory,.003,false).rotation.y=-.49;
    }
  }
  const bakeryTag=printed("焼きたて","#efddb3","#795038",{small:"BAKERY",ratio:2.3});
  face(bakery,[.46,.78,.368],.42,.19,bakeryTag);
  for (let num = 0; num < 4; num++) box(interior, [-1.72, .665, -.42 - num * .34], [.12, .009, .19], yellow, .008, false);
  box(interior, [1.3, 1.54, -7.36], [1.34, 2.04, .15], paleWood, .04);
  box(interior, [1.77, 1.56, -7.256], [.105, .24, .087], brass, .025);
  for (const x of [-8.0, -2.2, 1.03]) {
    face(interior, [x, 3.28, -7.08], 1.0, .47, printed(x < -4 ? "お弁当" : "ドリンク", "#e1b68e", "#5c4940", { light: true }));
  }

  // Shell, tall glass fronts, frames, awning and channel letters.
  box(facade, [-3.40, 2.38, -7.77], [11.63, 3.56, .22], ivory, .057);
  // The southern shopfront is a continuous display facing the viewer across the forecourt.
  const showWindow = group(facade, [-9.14, 0, -3.54], -Math.PI / 2);
  box(showWindow, [0, .88, 0], [8.46, .61, .17], ivory, .035);
  box(showWindow, [0, 3.72, 0], [8.46, .43, .17], ivory, .035);
  for (let index = 0; index <= 6; index++)
    box(showWindow, [-4.21 + index * 1.40, 2.35, .02], [.10, 2.39, .17], dark, .018);
  box(showWindow, [0, 2.35, 0], [8.36, 2.32, .027], glass, 0, false);
  const display = group(interior, [-8.69, .63, -4.76], -Math.PI / 2);
  for (let level = 0; level < 3; level++) {
    const y = .61 + level * .57;
    box(display, [0, y, -.01], [4.64, .09, .50], paleWood, .025);
    box(display, [0, y, .25], [4.66, .12, .04], brass);
    for (let i = 0; i < 12; i++) pack(display,-2.10+i*.38,y+.06,.02,(Math.floor(i/3)+level)%4,Math.floor(i/3));
  }
  for (const x of [-8.97, -6.95, -4.82, -2.23, -.24, 2.31]) {
    box(facade, [x, 2.28, SHOP_FRONT], [.114, 3.41, .188], dark, .03);
  }
  for (const x of [-7.96, -5.87, -1.23, 1.03]) {
    box(facade, [x, 2.32, SHOP_FRONT], [x < 0 ? 2.08 : 2.42, 3.16, .031], glass, 0, false);
    box(facade, [x, .746, SHOP_FRONT], [2.02, .142, .226], seal, .029);
  }
  for (const z of [-7.61, -5.47, -3.33, -1.22, SHOP_FRONT]) box(facade, [SHOP_RIGHT, 2.27, z], [.186, 3.41, .108], dark, .026);
  for (const z of [-6.54, -4.40, -2.27, -.25]) {
    box(facade, [SHOP_RIGHT, 2.34, z], [.033, 3.18, 2.12], glass, 0, false);
    box(facade, [SHOP_RIGHT, .764, z], [.22, .17, 2.07], seal, .034);
  }
  for (const y of [1.24, 3.72]) {
    for (const [x,width] of [[-6.95, 4.20], [.04, 4.48]]) box(facade, [x, y, SHOP_FRONT + .092], [width, .093, .105], seal, .020);
    box(facade, [SHOP_RIGHT + .073, y, -3.49], [.124, .096, 8.36], seal, .020);
  }
  const doors = [-1, 1].map((side) => {
    const panel = group(dynamic, [-3.52 + side * .596, .66, SHOP_FRONT + .03]);
    box(panel, [0, 1.45, 0], [1.14, 2.89, .027], glass, 0, false);
    for (const x of [-.56, .56]) box(panel, [x, 1.46, .014], [.064, 2.92, .084], dark, .019);
    for (const y of [.058, 2.86]) box(panel, [0, y, .016], [1.15, .084, .07], dark, .018);
    box(panel, [-side * .42, 1.33, .07], [.063, .37, .074], brass, .026);
    return { panel, side, origin: panel.position.x };
  });
  box(facade, [-3.52, 3.67, .73], [2.67, .17, .30], dark, .041);
  box(facade, [-3.52, 3.55, .866], [.19, .066, .078], seal, .018);
  const hit = box(dynamic, [-3.52, 2.14, .76], [2.44, 2.97, .18], new T.MeshBasicMaterial({ visible: false }), 0, false);
  const roofing = surface("#a49a91", "gravel", 3);
  box(roof, [-3.43, 4.23, -3.57], [11.98, .45, 8.83], roofing, .11);
  box(roof, [-3.44, 4.01, -3.55], [12.04, .40, 8.92], teal, .08);
  box(roof, [-3.44, 3.812, -3.55], [12.09, .079, 8.94], gum, .036);
  box(roof,[-3.40,3.755,-3.55],[11.52,.045,8.10],acousticTile());
  for(const x of [-7.5,-3.9,.1]){
    for(const z of [-5.27,-1.81]){
      box(roof,[x,3.586,z],[.40,.099,3.44],steelShelf,.025);
      for(const u of [-.137,.137])box(roof,[x+u,3.535,z],[.060,.07,3.36],ivory,.012);
      for(const end of [-1,1])box(roof,[x,3.48,z+end*1.61],[.36,.14,.11],seal,.019);
      for(const dx of [-.082,.082])beam(roof,[x+dx,3.47,z-1.59],[x+dx,3.47,z+1.59],.041,lit,.041,18);
      for(const end of [-1,1])beam(roof,[x,3.73,z+end*1.34],[x,3.61,z+end*1.34],.029,seal);
    }
    lightCenters.push([x,3.47,-3.54]);
  }
  for (const z of [-7.89, .747]) box(roof, [-3.43, 4.58, z], [11.9, .28, .17], ivory, .057);
  for (const x of [-9.30, 2.43]) box(roof, [x, 4.58, -3.57], [.19, .28, 8.73], ivory, .057);
  for (let i = 0; i < 7; i++) box(roof, [-9.04 + i * 1.72, 4.467, -3.57], [.024, .011, 8.43], seal, .006, false);
  for (let i = 0; i < 5; i++) box(roof, [-3.44, 4.468, -7.67 + i * 1.80], [11.41, .011, .023], seal, .008, false);
  const canopy = box(roof, [-3.45, 3.55, 1.19], [11.89, .17, 1.03], teal, .057);
  canopy.rotation.x = .11;
  box(roof, [2.64, 3.57, -3.62], [.72, .17, 8.4], teal, .057).rotation.z = -.08;
  for (let i = 0; i < 20; i++) box(roof, [-9.13 + i * .586, 3.645, 1.23], [.032, .021, .88], seal, .006, false);
  box(roof, [-3.49, 4.015, 1.0], [4.44, 1.02, .23], ivory, .060);
  face(roof, [-3.49, 4.015, 1.121], 4.29, .88, label);
  face(roof, [2.504, 4.01, -2.89], 2.25, .54, label, Math.PI / 2);
  face(facade, [1.56, 2.99, .684], .93, .69, sideLabel);
  for (const x of [-8.55, -6.29, -4.15, -2.0, .28, 2.06]) box(roof, [x, 3.462, 1.24], [.45, .04, .22], warm, .022, false);
  const enamel=paint("#cecfc5",.55,.17), alloy=paint("#849095",.47,.47);
  const blade=new T.Shape().moveTo(0,.04);
  blade.bezierCurveTo(-.15,.11,-.23,.26,-.16,.30);
  blade.quadraticCurveTo(.04,.37,.19,.23);blade.quadraticCurveTo(.035,.18,.04,.055);blade.closePath();
  const impeller=new T.ShapeGeometry(blade);
  for (const [x,z] of [[-7.48,-6.0],[.98,-6.27]]) {
    const ac=group(roof,[x,4.458,z],-Math.PI/2);
    // Counter the shop footprint's anisotropic scale so the impeller stays circular.
    ac.scale.set(1.54/2.12,1,1.54/1.22);
    for(const foot of [-.58,.58]) {
      box(ac,[foot,.041,0],[.24,.082,.91],seal,.018);
      box(ac,[foot,.114,0],[.19,.064,.85],alloy,.015);
    }
    box(ac,[0,.666,0],[1.89,1.04,.71],enamel,.045);
    box(ac,[0,1.203,0],[1.93,.055,.75],enamel,.02);
    const fan=group(ac,[-.36,.68,.362]);
    mesh(fan,new T.CircleGeometry(.43,40),dark,[0,0,0],false);
    for(let i=0;i<5;i++) mesh(fan,impeller,alloy,[0,0,.008],false).rotation.z=i*Math.PI*2/5;
    mesh(fan,new T.SphereGeometry(.075,12,8),seal,[0,0,.023],false).scale.z=.48;
    for(const rad of [.105,.18,.255,.33,.41]) mesh(fan,new T.TorusGeometry(rad,.008,5,40),enamel,[0,0,.049],false);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      beam(fan,[.072*Math.cos(a),.072*Math.sin(a),.057],[.412*Math.cos(a),.412*Math.sin(a),.057],.007,alloy);
    }
    box(ac,[.57,.70,.366],[.58,.86,.021],alloy,.013);
    box(ac,[.57,.70,.383],[.55,.83,.019],enamel,.011);
    for(let i=0;i<8;i++) box(ac,[.56,.41+i*.045,.399],[.39,.016,.023],seal,.005,false);
    box(ac,[.56,.987,.402],[.24,.062,.012],teal,.007);
    for(let i=0;i<13;i++) box(ac,[.949,.32+i*.06,-.025],[.022,.028,.50],alloy,.005,false);
    for(const dz of [-.13,.10]) {
      const tubeX=.69+dz;
      line(ac,[[tubeX,.41,-.355],[tubeX,.40,-.51],[tubeX,.13,-.63],[tubeX,.09,-.85]],.042,seal);
    }
    box(ac,[.68,.085,-.86],[.54,.17,.22],enamel,.035);
  }

  // Pavers finish at world y=.085; convert to the model's local coordinates.
  const pavementY=(.085+.29)/1.54;
  const vending = group(street, [-9.83, pavementY, -7.08], -Math.PI / 2);
  box(vending, [0, 1.14, 0], [1.06, 2.24, .66], ivory, .086);
  box(vending, [0, 1.32, .34], [.92, 1.48, .067], frost, .056, false);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 5; i++) {
    box(vending, [-.349 + i * .173, .766 + row * .259, .389], [.089, .157, .052], cartons[(row * 2 + i) % cartons.length], .022, false);
    box(vending, [-.349 + i * .173, .663 + row * .259, .392], [.10, .021, .017], seal, .006, false);
  }
  box(vending, [0, .33, .364], [.58, .17, .059], dark, .035);
  face(vending, [0, 2.097, .389], .84, .158, printed("飲料", "#81a9bf", "#23384c", { light: true }));

  const bicycle = group(street, [-10.02, pavementY+.032, -4.96], -Math.PI / 2);
  bicycle.scale.set(1.54/2.12,1,1.54/1.22);
  for (const x of [-.68, .68]) {
    mesh(bicycle, new T.TorusGeometry(.41, .042, 7, 22), dark, [x, .42, 0]);
    mesh(bicycle, new T.TorusGeometry(.366, .015, 6, 22), brass, [x, .42, 0]);
    for (let i = 0; i < 8; i++) beam(bicycle, [x, .42, 0], [x + Math.sin(i * Math.PI / 4) * .36, .42 + Math.cos(i * Math.PI / 4) * .36, 0], .008, seal);
  }
  for (const [a, b] of [[[-.68, .42, 0], [-.28, .88, 0]], [[-.68, .42, 0], [.04, .42, 0]], [[-.28, .88, 0], [.04, .42, 0]],
    [[-.28, .88, 0], [.39, .85, 0]], [[.04, .42, 0], [.39, .85, 0]], [[.68, .42, 0], [.37, 1.16, 0]]] as [V, V][]) beam(bicycle, a, b, .033, teal);
  box(bicycle, [-.31, .95, 0], [.27, .082, .15], oak, .037);
  beam(bicycle,[-.28,.88,0],[-.31,.938,0],.026,alloy);
  const crank:V=[.04,.42,.065];
  mesh(bicycle,new T.TorusGeometry(.115,.018,6,20),alloy,crank);
  line(bicycle,[[-.68,.475,.065],[-.28,.516,.065],[.06,.534,.065],[.156,.42,.065],
    [.04,.31,.065],[-.31,.337,.065],[-.68,.363,.065],[-.737,.42,.065],[-.68,.475,.065]],.009,dark);
  for(const side of [-1,1]) {
    const pedal:V=[.04+side*.106,.42-side*.085,side*.087];
    beam(bicycle,[.04,.42,side*.067],pedal,.015,alloy);
    box(bicycle,[pedal[0],pedal[1],side*.13],[.115,.031,.11],dark,.012);
  }
  beam(bicycle, [.37, 1.16, -.19], [.37, 1.16, .19], .026, dark);
  box(bicycle,[.61,.94,0],[.38,.026,.32],seal,.011);
  for(const side of [-1,1]) {
    line(bicycle,[[.42,.94,side*.15],[.39,1.16,side*.18],[.82,1.16,side*.18],[.80,.94,side*.15]],.014,seal);
    for(let n=0;n<3;n++) beam(bicycle,[.49+.10*n,.94,side*.15],[.48+.11*n,1.16,side*.18],.009,seal);
    beam(bicycle,[side*.20+.61,1.16,-.18],[side*.20+.61,1.16,.18],.014,seal);
    beam(bicycle,[.68,.42,side*.04],[.60,.94,side*.12],.016,alloy);
  }
  beam(bicycle,[-.09,.44,.04],[-.20,-.026,.23],.019,seal);


  const umbrella = group(street, [-1.48, .32, 1.00]);
  box(umbrella, [0, .07, 0], [.61, .127, .48], dark, .057);
  for (const x of [-.255, .255]) for (const z of [-.18, .18]) box(umbrella, [x, .54, z], [.052, 1.0, .050], seal, .022);
  for (const y of [.27, .92]) for (const z of [-.18, .18]) box(umbrella, [0, y, z], [.55, .044, .044], seal, .013);
  for (const [x, color] of [[-.17, teal], [.03, gum], [.18, dark]] as const) {
    beam(umbrella, [x, .13, 0], [x + .05, 1.23, 0], .042, color, .021);
    line(umbrella, [[x + .05, 1.15, 0], [x + .05, 1.32, 0], [x + .17, 1.36, 0], [x + .22, 1.27, 0]], .020, seal);
  }
  for (const [x, z] of [[3.59, -4.22], [3.57,-5.03]]) {
    box(street, [x, .57, z], [.62, .96, .69], teal, .057);
    box(street, [x, 1.04, z], [.68, .12, .75], seal, .055);
    box(street, [x + .316, .79, z], [.05, .115, .31], dark, .020);
  }

  const board = group(street, [-5.91, .33, 1.10], -.09);
  for (const x of [-.38, .38]) box(board, [x, .68, 0], [.059, 1.34, .055], dark, .014);
  box(board, [0, .88, -.01], [.83, .68, .13], teal, .048);
  face(board, [0, .88, .061], .73, .60, printed("春の新作", "#d7a394", "#4a4a60", { small: "SAKURA SEASON", ratio: 1.28 }));

  const furniture=furnitureBounds(interior,.64,heightScale);
  for (const layer of [foundation, interior, facade, roof, street]) batch(layer);
  return { foundation, interior, facade, dynamic, roof, street, doors, hit, label, sideLabel, lightCenters, furniture };
}
