import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const HALF = 32;
export const CROSSING = -8;
export type V = readonly [number, number, number];
export type Spot = { id: string; label: string; point: T.Vector3; hit: T.Object3D; visuals: T.Object3D[]; use: () => string };

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const between = (rng: () => number, a: number, b: number) => a + rng() * (b - a);

export function paint(color: string, roughness = .8, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

const maps = import.meta.glob<string>("./materials/*.jpg", { eager: true, query: "?url", import: "default" });
const textures = new Map<string, T.Texture>();
export function clearSurfaceCache() { textures.clear(); }

export function surface(color: string, kind: "grass" | "gravel" | "plaster" | "wood", repeat = 1) {
  const key = kind + repeat;
  let map = textures.get(key);
  if (!map) {
    map = new T.TextureLoader().load(maps["./materials/" + kind + ".jpg"]);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    map.repeat.set(repeat, repeat);
    map.anisotropy = 4;
    textures.set(key, map);
  }
  const material = paint(color, kind === "wood" ? .69 : .89);
  const tint = kind === "grass" ? "#c1d291" : kind === "wood" ? "#e2ba86" : kind === "gravel" ? "#cbbfaf" : "#eadfc6";
  const mean = new T.Color(tint);
  material.color.r /= mean.r;
  material.color.g /= mean.g;
  material.color.b /= mean.b;
  material.map = map;
  material.bumpMap = map;
  material.bumpScale = kind === "plaster" ? .022 : .045;
  return material;
}
export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: V, shadow = true) {
  const part = new T.Mesh(geometry, material);
  part.position.set(...at);
  part.castShadow = shadow;
  part.receiveShadow = true;
  parent.add(part);
  return part;
}

export function box(parent: T.Object3D, at: V, size: V, material: T.Material, bevel = 0, shadow = true) {
  const geometry = bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new T.BoxGeometry(...size);
  const meters=material.userData.tileMeters;
  if(meters)metricUvs(geometry,meters,at);
  return mesh(parent, geometry, material, at, shadow);
}

// Project scanned materials at a consistent scale across contiguous floorboards and wall panels.
export function metricUvs(geometry:T.BufferGeometry,meters:number,offset:V=[0,0,0]){
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)+offset[0],y=position.getY(i)+offset[1],z=position.getZ(i)+offset[2];
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
    const top=ny>=nx && ny>=nz;
    uv.setXY(i,(top || nz>=nx?x:z)/meters,(top?z:y)/meters);
  }
}
export function ball(parent: T.Object3D, at: V, size: V, material: T.Material, segments = 10) {
  const part = mesh(parent, new T.SphereGeometry(1, segments, 6), material, at);
  part.scale.set(...size);
  return part;
}

export function beam(parent: T.Object3D, from: V, to: V, radius: number, material: T.Material, tip = radius, sides = 8) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), vector = b.clone().sub(a);
  const part = mesh(parent, new T.CylinderGeometry(tip, radius, vector.length(), sides), material, a.clone().lerp(b, .5).toArray());
  part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector.normalize());
  return part;
}

export function group(parent: T.Object3D, at: V, yaw = 0) {
  const node = new T.Group();
  node.position.set(...at); node.rotation.y = yaw; parent.add(node);
  return node;
}

export function line(parent: T.Object3D, points: V[], radius: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map((point) => new T.Vector3(...point)));
  return mesh(parent, new T.TubeGeometry(curve, Math.max(8, points.length * 5), radius, 5, false), material, [0, 0, 0]);
}

export function flat(parent: T.Object3D, at: V, width: number, depth: number, material: T.Material) {
  const part = mesh(parent, new T.PlaneGeometry(width, depth), material, at, false);
  part.rotation.x = -Math.PI / 2;
  return part;
}

export function batch(parent: T.Group) {
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert(), transform = new T.Matrix4();
  const batches = new Map<string, { material: T.Material; geometries: T.BufferGeometry[]; shadow: boolean }>();
  parent.traverse((object) => {
    if (!(object instanceof T.Mesh) || object instanceof T.InstancedMesh || Array.isArray(object.material)) return;
    const key = `${object.material.id}-${object.castShadow}`;
    const entry = batches.get(key) ?? { material: object.material as T.Material, geometries: [] as T.BufferGeometry[], shadow: object.castShadow };
    const source = object.geometry;
    entry.geometries.push((source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(transform.multiplyMatrices(inverse,object.matrixWorld)));
    source.dispose();
    batches.set(key, entry);
  });
  parent.clear();
  for (const { material, geometries, shadow } of batches.values()) {
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    if (geometry) mesh(parent, geometry, material, [0, 0, 0], shadow);
  }
}
