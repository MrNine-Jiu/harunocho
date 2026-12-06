import * as T from "three";
import { ball, batch, beam, box, CROSSING, flat, group, HALF, line, mesh, paint,
  random, surface, type Spot, type V } from "./kit";

import { buildGardens } from "./gardens";
import { groundFinish, layGardenPath } from "./paving";
import { BENCH, CARPORT, frontWalk, HOUSES, SIDEWALK_EDGE } from "./plots";

export const BASIN = { x: 10.1, z: -11.7 };
export const GARDEN = [[24, 32], [25, 25], [21.3, 19], [22, 13], [25, 6.4], [24.6, 1.5], [21.9, -4.1], [21.1, -8]] as const;
export const SHRINE = { x: 21.1, z: -25.3 };

type Site = ReturnType<typeof makeSite>;

export function makeSite(scene: T.Scene) {
  const terrain = group(scene, [0, 0, 0]);
  const fixed = group(scene, [0, 0, 0]);
  const gateLayer = group(scene, [0, 0, 0]);
  const rng = random(1621);
  const stone = surface("#b8ad9b", "gravel");
  const plaster = surface("#ded0b9", "plaster");
  const clay = surface("#7c6a59", "gravel");
  const grass = groundFinish("lawn");
  const gray = groundFinish("road");
  const mortar = paint("#a89d8d");
  const timber = surface("#825d45", "wood");
  const brown = surface("#624b3b", "wood");
  const trim = paint("#514745");
  const roof = ["#565b67", "#646b76", "#55545c", "#72737d"].map((color) => paint(color, .61, .12));
  const lamp = paint("#fff0cb", .55);
  lamp.emissive.set("#ffc06c");
  const path = ["#c7bbaa", "#c5b9a7", "#beb3a2", "#d0c3af", "#c3b7a6"].map((color) => surface(color, "gravel"));
  const cream = paint("#ece0bd");
  const white = paint("#eee8d7");
  const red = paint("#ae4832", .67);
  const spots: Spot[] = [];
  const pickMaterial = new T.MeshBasicMaterial({ visible: false });

  box(terrain, [0, -.61, 0], [63.92, 1.20, 63.92], clay, .16);
  flat(terrain, [0, .018, 0], 63.9, 63.9, grass);
  for (let i = 0; i < 30; i++) {
    const n = -HALF + (i + .5) * 64 / 30;
    const stonePaint = path[i % path.length];
    for (const side of [-1, 1]) {
      box(terrain, [n, -.49, side * 31.88], [2.095, 1.15, .27], stonePaint, .09, false);
      box(terrain, [side * 31.88, -.49, n], [.27, 1.15, 2.095], stonePaint, .09, false);
    }
  }
  flat(terrain, [0, .052, 0], 9, 64, gray);

  function tiles(x: number, z: number, width: number, depth: number, size = 1.55) {
    flat(terrain, [x, .045, z], width, depth, mortar);
    const columns = Math.ceil(width / size), rows = Math.ceil(depth / size);
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const w = width / columns, d = depth / rows;
      box(terrain, [x - width / 2 + w * (col + .5), .062, z - depth / 2 + d * (row + .5)],
        [w - .039, .046, d - .037], path[Math.floor(rng() * path.length)], .014, false);
    }
  }

  tiles(-5.67, 0, 2.29, 64, 1.28);
  tiles(5.55, 0, 2.06, 64, 1.3);
  tiles(-19.1, 22.95, 24.62, 17.35);
  const walks=HOUSES.map(frontWalk);
  for (const w of walks)
    tiles((w.left+w.right)/2,w.centerZ,w.right-w.left,w.halfWidth*2,1.12);
  // Low block walls retain the house gardens. Each driveway and footpath meets
  // the sidewalk in a gap; cap stones have their own drip edges.
  const driveSouth=CARPORT.z+CARPORT.width/2+.28;
  const driveNorth=CARPORT.z-CARPORT.width/2-.28;
  const apronStart=CARPORT.x+CARPORT.depth/2;
  tiles((apronStart+SIDEWALK_EDGE)/2,CARPORT.z,SIDEWALK_EDGE-apronStart,CARPORT.width,1.1);
  const gaps=walks.map(w=>[w.centerZ-w.halfWidth-.43,w.centerZ+w.halfWidth+.43]);
  gaps.push([driveNorth,driveSouth]);
  gaps.sort((a,b)=>a[0]-b[0]);
  const ends=[-30.4,...gaps.flat(),13.25];
  for(let i=0;i<ends.length;i+=2) {
    const from=ends[i],to=ends[i+1];
    const segments=Math.ceil((to-from)/1.23), length=(to-from)/segments, x=-7.19;
    box(fixed,[x,.14,(from+to)*.5],[.54,.28,to-from],stone,.026);
    for(let j=0;j<segments;j++){
      const z=from+(j+.5)*length;
      for(let row=0;row<3;row++)box(fixed,[x,.42+row*.37,z],[.38,.357,length-.024],path[(j+row)%5],.025);
      box(fixed,[x,1.36,z],[.49,.125,length-.025],stone,.026);
    }
    for(const z of [from,to]) {
      box(fixed,[x,.76,z],[.55,1.52,.55],stone,.04);
      box(fixed,[x,1.57,z],[.63,.12,.61],path[2],.028);
    }
  }
  tiles(18.1, -11.65, 23.5, 11.24);
  for (const curb of [-4.58, 4.58]) for (let i = 0; i < 42; i++) {
    const z=-32+(i+.5)*64/42;
    const driveway=curb<0 && z>driveNorth && z<driveSouth;
    box(terrain, [curb, driveway?.055:.079, z], [.171, driveway?.052:.13, 64 / 42 - .025], stone, .018, false);
  }
  for (let i = 0; i < 8; i++) flat(terrain, [-3.88 + i * 1.1, .057, CROSSING], .55, 2.82, white);
  for (const side of [-1,1]) flat(terrain,[side*2.2,.058,CROSSING+side*2.36],4.22,.115,white);
  const drain = paint("#585756", .74, .22);
  mesh(terrain, new T.CylinderGeometry(.38, .38, .026, 22), drain, [-3.43, .061, 26.4], false);
  for (let i = 0; i < 8; i++) box(terrain, [-4.23, .062, 26.36 + i * .11], [.39, .015, .034], drain, 0, false);
  for(const x of [-4.26,4.26])for(const z of [-24.5,-2.2,19.26]) {
    box(terrain,[x,.063,z],[.35,.018,1.15],drain,.02,false);
    for(let i=0;i<9;i++)box(terrain,[x,.079,z-.48+i*.12],[.28,.015,.032],path[2],0,false);
  }

  const parkCurve = new T.CatmullRomCurve3(GARDEN.map(([x, z]) => new T.Vector3(x, .082, z)));
  layGardenPath(terrain, parkCurve, path);

  function roofGable(parent: T.Object3D, w: number, d: number, eave: number, rise: number, shrineRoof = false) {
    const span = w / 2 + .62, angle = Math.atan2(rise, span), length = Math.hypot(span, rise);
    for (const side of [-1, 1]) {
      const slab = group(parent, [side * span / 2, eave + rise / 2, 0], 0);
      slab.rotation.z = -side * angle;
      box(slab, [0, 0, 0], [length + .08, .32, d + 1.38], roof[0], .083);
      for (let i = 0; i < Math.ceil(length / .49); i++) {
        box(slab, [-length / 2 + .20 + i * .49, .185, 0], [.082, .09, d + 1.35], roof[shrineRoof ? i % 4 : 2], .027);
      }
      for (const z of [-d / 2 - .68, d / 2 + .68]) box(slab, [0, -.065, z], [length + .17, .24, .22], brown, .036);
    }
    beam(parent, [0, eave + rise + .22, -d / 2 - .75], [0, eave + rise + .22, d / 2 + .75], .19, roof[2], .19, 14);
    for (const z of [-d / 2, d / 2]) {
      const shape = new T.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(0, rise).closePath();
      const part = mesh(parent, new T.ShapeGeometry(shape), z > 0 ? plaster : brown, [0, eave - .16, z]);
      if (z < 0) part.rotation.y = Math.PI;
    }
  }

  function lantern(parent: T.Object3D, x: number, z: number) {
    box(parent, [x, .19, z], [1.58, .32, 1.58], stone, .09);
    beam(parent, [x, .36, z], [x, 1.57, z], .31, stone, .19, 6);
    box(parent, [x, 1.65, z], [.89, .23, .92], stone, .06);
    box(parent, [x, 1.97, z], [.59, .51, .60], lamp, .048);
    for (const dx of [-.32, .32]) for (const dz of [-.32, .32]) box(parent, [x + dx, 1.96, z + dz], [.12, .56, .12], stone, .031);
    const cap = mesh(parent, new T.CylinderGeometry(.22, .66, .48, 4), stone, [x, 2.42, z]);
    cap.rotation.y = Math.PI / 4;
    ball(parent, [x, 2.72, z], [.19, .20, .19], stone, 8);
  }

  const gate = group(gateLayer, [SHRINE.x, 0, -12.25]);
  gate.scale.set(1.21,1.24,1.12);
  for (const side of [-1, 1]) {
    beam(gate, [side * 2.85, .23, 0], [side * 2.73, 6.66, 0], .45, red, .39, 16);
    mesh(gate, new T.CylinderGeometry(.49, .51, .62, 16), trim, [side * 2.85, .41, 0]);
  }
  box(gate, [0, 4.96, 0], [7.70, .46, .53], red, .10);
  // The kasagi has a broad, dark upturned cap over a thinner vermilion shimaki.
  function curvedLintel(half:number, base:number, height:number, depth:number, material:T.Material) {
    const shape = new T.Shape();
    for(let i=0;i<=32;i++) {
      const u=i/16-1, y=base+.37*u**4;
      if(i)shape.lineTo(u*half,y); else shape.moveTo(u*half,y);
    }
    for(let i=32;i>=0;i--){const u=i/16-1;shape.lineTo(u*half,base+height+.47*u**4);}
    shape.closePath();
    mesh(gate,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.024,bevelSegments:1}),material,[0,0,-depth/2]);
  }
  curvedLintel(4.32,6.12,.33,.58,red);
  curvedLintel(4.64,6.46,.27,.82,roof[2]);
  box(gate,[0,5.57,0],[.42,1.14,.38],red,.035);
  const cord = surface("#bd9e61","wood");
  const coil = new T.CatmullRomCurve3([new T.Vector3(-2.66,5.51,.44),new T.Vector3(0,4.68,.56),new T.Vector3(2.66,5.51,.44)]);
  const twist:V[][]=[[],[],[]];
  for(let i=0;i<=65;i++) {
    const p=coil.getPointAt(i/65);
    for(let s=0;s<3;s++) {
      const a=i*.72+s*Math.PI*2/3;
      twist[s].push([p.x,p.y+.047*Math.cos(a),p.z+.047*Math.sin(a)]);
    }
  }
  for(const strand of twist)line(gate,strand,.055,cord);
  const paper=new T.Shape().moveTo(-.07,0).lineTo(.14,0).lineTo(.09,-.19).lineTo(.20,-.22).lineTo(.14,-.44)
    .lineTo(.23,-.49).lineTo(.10,-.75).lineTo(-.065,-.70).lineTo(.003,-.49).lineTo(-.12,-.46).lineTo(-.04,-.25).lineTo(-.12,-.19).closePath();
  for(const u of [.17,.38,.62,.83]) {
    const p=coil.getPointAt(u);
    mesh(gate,new T.ExtrudeGeometry(paper,{depth:.022,bevelEnabled:false}),white,[p.x,p.y-.06,p.z+.025]);
  }
  lantern(gateLayer, 16.75, -11.4); lantern(gateLayer, 25.51, -11.4);

  const wash = group(gateLayer, [BASIN.x, 0, BASIN.z]);
  box(wash, [0, .18, 0], [4.56, .33, 4.03], stone, .07);
  for (const x of [-1.65, 1.65]) for (const z of [-1.36, 1.36]) box(wash, [x, 1.91, z], [.27, 3.48, .28], timber, .049);
  roofGable(wash, 4.12, 3.40, 3.67, .74, true);
  box(wash, [0, .64, .06], [2.31, .66, 1.34], stone, .08);
  for (const x of [-1.02, 1.02]) box(wash, [x, 1.043, .06], [.21, .25, 1.38], path[0], .05);
  for (const z of [-.52, .64]) box(wash, [0, 1.043, z], [2.25, .25, .20], path[0], .05);
  beam(wash, [-.72, 1.37, .32], [.56, 1.32, .32], .053, timber);
  const bamboo=surface("#9a9c6f","wood");
  beam(wash,[.83,.33,-.55],[.83,1.82,-.55],.10,bamboo,.09,10);
  beam(wash,[.83,1.75,-.55],[.40,1.67,-.14],.091,bamboo,.08,10);
  for(const x of [-.72,-.34,.16]) {
    const z=.34+(x+.72)*.10;
    beam(wash,[x,1.09,z-.52],[x+.11,1.25,z+.29],.023,cream,.022,7);
    mesh(wash,new T.CylinderGeometry(.11,.075,.14,10,1,true),bamboo,[x+.12,1.27,z+.31]);
  }
  const ema = group(gateLayer, [28.6, 0, -13.15], -.44);
  for (const x of [-1.62, 1.62]) box(ema, [x, 1.7, 0], [.17, 3.4, .19], brown, .025);
  box(ema, [0, 2.01, 0], [3.33, 1.78, .12], timber, .047);
  const emaPlaque = new T.Shape().moveTo(-.143,-.145).lineTo(.143,-.145).lineTo(.143,.059).lineTo(0,.155).lineTo(-.143,.059).closePath();
  const emaWood=surface("#cfa568","wood"), ink=paint("#77604c");
  for (let i = 0; i < 24; i++) {
    const x=-1.4+i%8*.39,y=1.35+Math.floor(i/8)*.55;
    const plaque=group(ema,[x,y,.15]);
    plaque.rotation.z=(rng()-.5)*.21;
    mesh(plaque,new T.ExtrudeGeometry(emaPlaque,{depth:.047,bevelEnabled:false}),emaWood,[0,0,0],false);
    for(const dx of [-.045,.045])beam(plaque,[dx,.11,.029],[0,.248,.012],.009,red,.007,5);
    for(let m=0;m<4;m++) box(plaque,[-.06+m*.038,-.023,.049],[.010,.034+.041*rng(),.005],ink,0,false);
  }
  roofGable(ema, 3.64, .90, 3.21, .45, true);

  const seat = group(fixed, [BENCH.x, .08, BENCH.z], -.08);
  for (const x of [-1.18, 1.18]) {
    box(seat, [x, .37, 0], [.19, .69, .68], trim, .058);
    box(seat, [x, .87, -.34], [.09, 1.66, .09], trim, .025);
  }
  for (let i = 0; i < 4; i++) {
    box(seat, [0, .69, -.33 + i * .197], [2.99, .092, .153], timber, .031);
    box(seat, [0, 1.04 + i * .16, -.36], [2.99, .118, .10], timber, .031);
  }
  for(const x of [-1.31,1.31]) {
    line(seat,[[x,.43,.24],[x,.84,.30],[x,1.08,.28],[x,1.13,.14],[x,1.11,-.20],[x,1.26,-.33]],.037,trim);
    beam(seat,[x,.31,-.32],[x,.13,-.48],.055,trim,.063,8);
    for(const y of [1.04,1.36,1.51])mesh(seat,new T.SphereGeometry(.033,7,5),trim,[x,y,-.298],false);
  }
  for(const x of [-1.18,1.18]){
    for(let row=0;row<4;row++){
      mesh(seat,new T.CylinderGeometry(.027,.028,.014,8),trim,[x,.742,-.33+row*.197],false);
      mesh(seat,new T.CylinderGeometry(.027,.028,.015,8).rotateX(Math.PI/2),trim,[x,1.04+row*.16,-.302],false);
    }
  }

  const pole = paint("#7a7062", .66, .10);
  const cable = paint("#3d3a3a");
  const bandCanvas=document.createElement("canvas");
  bandCanvas.width=bandCanvas.height=128;
  const g=bandCanvas.getContext("2d")!;
  g.fillStyle="#c2ae58";g.fillRect(0,0,128,128);
  g.fillStyle="#393c3b";
  for(let i=-2;i<5;i++){
    g.beginPath();g.moveTo(i*38,0);g.lineTo(i*38+16,0);g.lineTo(i*38-23,128);g.lineTo(i*38-39,128);g.fill();
  }
  const bandMap=new T.CanvasTexture(bandCanvas);bandMap.colorSpace=T.SRGBColorSpace;
  const band=new T.MeshStandardMaterial({map:bandMap,roughness:.82});
  for (const z of [29.3, -16.55]) {
    beam(fixed, [6.8, .10, z], [6.8, 10.87, z], .199, pole, .144, 15);
    box(fixed, [6.8, .12, z], [.81, .22, .81], stone, .063);
    box(fixed, [6.8, 10.32, z], [1.70, .185, .18], trim, .028);
    for (const dx of [-.63, .63]) {
      beam(fixed, [6.8 + dx, 10.36, z], [6.8 + dx, 10.66, z], .096, cream);
      for(const y of [10.44,10.54,10.64])beam(fixed,[6.8+dx,y,z],[6.8+dx,y+.049,z],.13,cream,.11,10);
    }
    beam(fixed,[6.8,.91,z],[6.8,2.15,z],.206,band,.203,18);
    for(const y of [3.24,6.60,9.83])beam(fixed,[6.8,y,z],[6.8,y+.072,z],.205,trim,.203,16);
  }
  for (const x of [6.17, 7.43]) line(fixed, [[x, 10.65, 29.3], [x, 9.49, 18], [x, 8.96, 6.4], [x, 9.47, -5.12], [x, 10.65, -16.55]], .038, cable);
  line(fixed, [[6.79, 7.62, 29.3], [6.16, 8.09, 29.3], [5.20, 8.03, 29.3], [4.79, 7.52, 29.3]], .082, pole);
  mesh(fixed, new T.CylinderGeometry(.16, .44, .27, 15), trim, [4.79, 7.49, 29.3]);
  mesh(fixed, new T.CylinderGeometry(.37, .37, .06, 15), lamp, [4.79, 7.34, 29.3]);


  const gardens = buildGardens(scene, terrain, parkCurve, pickMaterial);
  batch(terrain); batch(fixed); batch(gateLayer);
  return { fixed, spots, ...gardens, lamp, gray, grass,
    layers: [{node: terrain, delay: 0, lift: 1.4}, {node: fixed, delay: .38, lift: 2.2},
      {node: gateLayer, delay: 1.0, lift: 3.6}, ...gardens.layers] };
}

export function blossomSpots(site: Site, release: (point: T.Vector3) => void) {
  site.treeSpots.forEach(([point, hit, visuals], i) => site.spots.push({ id: `sakura-${i}`, label: `樱花树 ${i + 1}`, point, hit, visuals, use: () => {
    release(point);
    return "樱花正随风落下";
  } }));
}
