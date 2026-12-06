// Dimensions in world metres, shared by the models, paving and planting.
export const HOUSES = [
  {x:-23.5,z:3.5,width:12.65,depth:9.50},
  {x:-19,z:-10.5,width:11.65,depth:9.80},
  {x:-13.6,z:-24.4,width:11.40,depth:9.10},
];
export const DOOR_OFFSET = 1.28;
export const SIDEWALK_EDGE = -6.815;
export const CARPORT = {x:-10.62,z:.85,width:5.18,depth:6.66};
export const TREES = [[10.7,13.5],[17.1,19.3]] as const;
export const BENCH = {x:14,z:22.6};

export function frontWalk(house:typeof HOUSES[number]) {
  const front=house.z+house.depth/2;
  return {left:house.x+DOOR_OFFSET-1.30,right:SIDEWALK_EDGE,
    centerZ:front+1.42,halfWidth:.91};
}
