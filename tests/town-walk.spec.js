import {test,expect} from "@playwright/test";
import {Vector3} from "three";
import {HOUSES} from "../src/town/plots";
import {bounds,eyeHeight,levelHeight,moveInside,stairLayout,storeyRise} from "../src/town/room-walk";

for(const [i,h] of HOUSES.entries()){
  test("住宅 "+(i+1)+" 的楼梯连续通向上下层，扶手与楼板洞口阻挡横穿",()=>{
    const stair=stairLayout(h.width,h.depth,i);
    const space={bounds:bounds(0,0,h.width-.36,h.depth-.36),base:levelHeight,obstacles:[[],[]],stair};
    const point=(across,along,y)=>new Vector3(stair.x+(stair.horizontal?along:across),y,stair.z+(stair.horizontal?across:along));
    const travel=(p,across,along)=>moveInside(space,p,stair.horizontal?along:across,stair.horizontal?across:along);
    const y=levelHeight+eyeHeight,p=point(0,stair.run/2+.45,y);
    for(let step=0;step<66;step++){
      const last=p.y;travel(p,0,-.1);expect(p.y-last).toBeGreaterThanOrEqual(-.0001);expect(p.y-last).toBeLessThan(.09);
    }
    expect(p.y).toBeCloseTo(y+storeyRise,5);
    travel(p,0,6.6);expect(p.y).toBeCloseTo(y,5);
    for(const feet of [y,y+storeyRise]){
      const sign=i===2?-1:1;
      const side=point(sign*1.25,0,feet);
      travel(side,-sign*2,0);
      expect(side.y).toBeCloseTo(feet,5);
      expect(Math.abs(stair.horizontal?side.z-stair.z:side.x-stair.x)).toBeGreaterThan(.75);
    }
  });
}

test("身体半径挡住家具和外墙，斜走可沿墙滑动",()=>{
  const space={bounds:bounds(0,0,6,6),base:.67,obstacles:[[bounds(0,0,1,1)]]};
  const p=new Vector3(0,.67+eyeHeight,2);
  moveInside(space,p,0,-3);expect(p.z).toBeGreaterThan(.73);expect(p.z).toBeLessThan(.83);
  moveInside(space,p,5,-.4);expect(p.x).toBeGreaterThan(2.65);expect(p.x).toBeLessThanOrEqual(2.76);
});
