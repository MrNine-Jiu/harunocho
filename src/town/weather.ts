import * as T from "three";
import { makeDaylightSky } from "./daylight";
import { ball, beam, between, box, flat, group, paint, random } from "./kit";
import { BASIN } from "./site";
import { rainStreams, wetPavement, type WeatherAnchors } from "./rainfall";
import { edgeRunoff, type RefractionSource } from "./runoff";
import { airborneLeaves } from "./storms";
import { snowfall, type roofHeights } from "./snow";
import { allowedWeather, seasons, type Season, type Settings, type Weather } from "./settings";


const profiles: Record<Weather, readonly [number, number, number, number]> = {
  clear: [1, .16, 0, 0], clouds: [.47, .31, 0, .0013], wind: [.86, .95, 0, .0009],
  rain: [.27, .58, 1, .0031], fog: [.49, .12, 0, .0082],
  snow: [.54,.30,0,.0023], gale: [.74,1,0,.0012], downpour: [.14,.91,1,.0042],
};
const signature:Record<Season,Weather> = {spring:"clear",summer:"downpour",autumn:"gale",winter:"snow"};
const forecasts:Record<Season,Weather[]> = {
  spring:["clear","clouds","wind","rain","fog"], summer:["clear","clouds","rain","downpour","downpour"],
  autumn:["clear","wind","gale","gale","fog","clouds"], winter:["clear","clouds","fog","snow","snow"],
};

function water(fixedSurface: boolean) {
  return new T.ShaderMaterial({
    uniforms: { tick: { value: 0 }, sunlight: { value: 1 }, rain: { value: 0 }, wet: { value: fixedSurface ? 1 : 0 }, basin: { value: fixedSurface ? 1 : 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 at;
      uniform float tick, sunlight, rain, wet, basin;
      float ripple(vec2 center, float delay) {
        float progress = fract(tick * .65 + delay);
        float ring = abs(length(at - center) - progress * .63);
        return (1.0 - smoothstep(.006, .025, ring)) * (1.0 - progress);
      }
      void main() {
        vec2 p = at - .5;
        float waves = sin((p.x + p.y * .38) * 66.0 - tick * 3.2) * cos(p.y * 55.0 + tick * 2.9);
        float rings = ripple(vec2(.27,.31), .0) * max(.15, rain) + ripple(vec2(.67,.62), .43);
        vec3 night = vec3(.07,.14,.20);
        vec3 day = mix(vec3(.26,.38,.44),vec3(.22,.45,.48),basin);
        vec3 shade = mix(night, day, sunlight);
        shade += vec3(.28,.32,.34) * (max(0.0, waves) * .24 + rings * .29) * (.28 + sunlight * .72);
        float alpha = mix((1.0 - smoothstep(.39,.50,length(p))) * wet * .54, .94, basin);
        gl_FragColor = vec4(shade,alpha);
        #include <colorspace_fragment>
      }`,
  });
}

function crossingSignal(scene: T.Scene) {
  const signal = group(scene, [6.8,6.8,-16.55]);
  const metal = paint("#384742",.68,.17);
  beam(signal,[0,0,0],[-1.54,0,0],.065,metal);
  box(signal,[-1.8,.02,0],[1.08,.51,.36],metal,.085);
  const lenses = ["#7fe2bd","#f9bc6b","#ea7365"].map((tone,i) => {
    const light = paint(tone,.25,.1); light.emissive.set(tone); light.color.multiplyScalar(.18);
    ball(signal,[-2.14+.34*i,.017,.185],[.125,.133,.07],light,10);
    box(signal,[-2.14+.34*i,.181,.19],[.29,.036,.24],metal,.014);
    return light;
  });
  return (time:number, reveal:number) => {
    signal.visible = reveal>.76;
    const phase = time%26;
    const active = phase<13 ? 0 : phase<15 ? 1 : 2;
    lenses.forEach((lamp,i) => { lamp.emissiveIntensity = i===active ? 1.6 : .055; });
  };
}

export function atmosphere(scene: T.Scene, shadows: boolean, anchors: WeatherAnchors, heights:ReturnType<typeof roofHeights>, crowns:T.Vector3[], refraction:RefractionSource) {
  const sky = makeDaylightSky();
  scene.environment = sky;
  scene.environmentIntensity = .49;
  const backdrop = new T.Color("#c8d3dc");
  scene.background = backdrop;
  const fog = new T.FogExp2(backdrop, 0);
  scene.fog = fog;
  const ambient = new T.HemisphereLight("#e3eaf8", "#b49f88", 1.23);
  scene.add(ambient);
  const sun = new T.DirectionalLight("#fff0d9", 2.65);
  sun.castShadow = shadows;
  sun.target.position.set(0, 0, 0);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -51;
  sun.shadow.camera.right = 51;
  sun.shadow.camera.top = 49;
  sun.shadow.camera.bottom = -49;
  sun.shadow.camera.far = 160;
  sun.shadow.normalBias = .038;
  sun.shadow.bias = -.00020;
  sun.shadow.radius = 2.05;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun, sun.target);
  const entry = anchors?.shopPoint ?? new T.Vector3(-7,3,20.6);
  const nightLights = [[entry.x+.95,entry.y+.6,entry.z,78], [21.1,4.48,-17.1,55], [4.79,7.26,29.3,98]].map(([x,y,z,power]) => {
    const light = new T.PointLight("#ffc58c",0,22,2);
    light.position.set(x,y,z); scene.add(light);
    return { light, power };
  });
  const rng = random(Math.floor(Math.random()*0xffffffff));
  const streams = rainStreams(scene,anchors,heights.at);
  const flakes = snowfall(scene,heights), runoff = edgeRunoff(scene,refraction), leaves = airborneLeaves(scene,crowns,heights.at);
  const pavement = wetPavement(scene);
  const signal = crossingSignal(scene);
  const basin = water(true), puddle = water(false);
  const bowl = flat(scene, [BASIN.x, 1.047, BASIN.z + .06], 1.84, .96, basin);
  const pools = [[12.33,-8,2.9,1.16],[25.3,-8.8,2.8,1.4]].map(([x,z,w,d]) => flat(scene,[x,.099,z],w,d,puddle));

  const petalPaint = new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide, toneMapped: true });
  const petals = new T.InstancedMesh(new T.CircleGeometry(1, 5), petalPaint, 280);
  const falling: { p: T.Vector3; speed: number; dx: number; dz: number; age: number; size: number; spin: number }[] = [];
  const tool = new T.Object3D();
  const tint = new T.Color();
  petals.count = 0; petals.frustumCulled = false; scene.add(petals);
  let weatherChoice: Settings["weather"] = "auto", timeChoice: Settings["hour"] = "auto", condition: Weather = "clear";
  let seasonChoice: Settings["season"]="auto", season:Season="spring", prior:Season="spring", blend=1, nextSeason=75;
  function changeSeason(next:Season,now:number) {
    if(next===season)return;
    prior=blend<.5?prior:season;season=next;blend=0;
    weatherChoice=allowedWeather(weatherChoice,season);
    if(weatherChoice==="auto"){condition=signature[next];nextWeather=now+32;}
  }
  let nextWeather = 28, nextShadow = -1, nextPetal = 1.8;
  let daylight = 1, cloud = 1, wind = .26, rain = 0, mist = 0, wet = 0;
  let hours = 10.6;
  let snow=0, cover=0, gale=0, storm=0, flood=0, leafCount=0;
  const dayColor = new T.Color("#b9c6d5"), nightColor = new T.Color("#303b55"), stormColor = new T.Color("#9caebe");
  const daySky = new T.Color("#e0eafa"), nightSky = new T.Color("#a2b9ea");
  const dayEarth = new T.Color("#bda58b"), nightEarth = new T.Color("#7e758e");
  const evening = new T.Color("#ddbcac"), bright = new T.Color("#ffebcc"), moon = new T.Color("#8eabef");
  const sunlight={spring:new T.Color("#ffebcc"),summer:new T.Color("#fff0d1"),autumn:new T.Color("#ffd0a4"),winter:new T.Color("#dce9ff")};
  const debris={spring:["#f2bfcb","#ffe2df"],summer:["#99ae63","#bec678"],autumn:["#c67738","#e9ac55"],winter:["#f1f6fa","#d7e4ec"]};

  function addPetals(at: T.Vector3, count: number) {
    for (let i = 0; i < count && falling.length < 280; i++) {
      falling.push({ p: at.clone().add(new T.Vector3(between(rng, -2.6, 2.6), between(rng, -.4, 2.0), between(rng, -2.1, 2.1))),
        speed: between(rng, .61, 1.43), dx: between(rng, -.67, .74), dz: between(rng, -.49, .58), age: 0,
        size: between(rng, .075, .18), spin: rng() * 6.28 });
    }
  }

  function update(dt: number, time: number, trees: T.Vector3[], progress = 1, indoors = false) {
    if(seasonChoice==="auto" && time>=nextSeason) {
      changeSeason(seasons[(seasons.indexOf(season)+1)%seasons.length],time); nextSeason=time+75;
    }
    if (weatherChoice === "auto" && time > nextWeather) {
      const next = forecasts[season].filter((value) => value !== condition);
      condition = next[Math.floor(rng() * next.length)];
      nextWeather = time + between(rng, 29, 55);
    }
    blend=Math.min(1,blend+dt/2.4);
    if(blend===1)prior=season;
    bright.lerpColors(sunlight[prior],sunlight[season],blend);
    hours = timeChoice === "auto" ? (hours + dt * 24 / 210) % 24 : timeChoice;
    const angle = (hours - 6) / 24 * Math.PI * 2;
    const altitude = Math.sin(angle);
    const ease = 1 - Math.exp(-dt * 1.7);
    const targetLight = T.MathUtils.smoothstep(altitude, -.12, .44);
    daylight += (targetLight - daylight) * ease;
    const [nextCloud, nextWind, nextRain, nextMist] = profiles[condition];
    cloud += (nextCloud - cloud) * ease;
    wind += (nextWind - wind) * ease;
    rain += (nextRain - rain) * ease;
    mist += (nextMist - mist) * ease;
    wet += (rain - wet) * (1 - Math.exp(-dt * (rain>wet ? .38 : .065)));
    const damp=T.MathUtils.damp;
    snow=damp(snow,Number(condition==="snow"),1.1,dt);
    gale=damp(gale,Number(condition==="gale"),.84,dt);
    storm=damp(storm,Number(condition==="downpour"),.8,dt);
    cover=damp(cover,snow,snow>cover?.135:season==="winter"?.032:.16,dt);
    flood=damp(flood,storm*T.MathUtils.smoothstep(wet,.35,.94),storm>flood?.48:.23,dt);
    const twilight = Math.exp(-((altitude - .066) ** 2) * 19) * .47;
    backdrop.copy(nightColor).lerp(dayColor, daylight).lerp(evening, twilight).lerp(stormColor, (1 - cloud) * daylight * .56);
    fog.color.copy(backdrop);
    fog.density = mist;
    ambient.color.copy(nightSky).lerp(daySky,daylight);
    ambient.groundColor.copy(nightEarth).lerp(dayEarth,daylight);
    ambient.intensity = indoors ? .32+daylight*.65 : .95 + daylight * (.42 + (1 - cloud) * .38);
    scene.environmentIntensity = indoors ? .13+daylight*.16 : .30 + daylight * .22;
    sun.color.copy(moon).lerp(bright, daylight).lerp(evening, twilight);
    sun.intensity = .95*(1-daylight) + daylight*(.30+2.46*cloud);
    if (time > nextShadow || progress<1) {
      sun.position.set(-35 + Math.cos(angle) * 15, 29 + Math.max(altitude, .09) * 28, 32 - Math.cos(angle) * 19);
      sun.shadow.needsUpdate = true;
      nextShadow = time + .75;
    }
    for (const {light,power} of nightLights) light.intensity = indoors ? 0 : power * (1-daylight) * progress;

    for (const material of [basin, puddle]) {
      material.uniforms.tick.value = time;
      material.uniforms.sunlight.value = daylight;
      material.uniforms.rain.value = rain;
    }
    puddle.uniforms.wet.value = wet;
    bowl.visible = progress>=1;
    for (const pool of pools) {pool.visible = wet>.016 && progress>=1;pool.scale.set(1+.72*flood,1+.72*flood,1);}
    pavement.update(time,progress>=1 ? wet : 0,rain,flood);
    streams(dt,time,progress>=1 ? rain : 0,wind,1-daylight,storm);
    flakes.update(dt,time,progress>=1?snow:0,1-daylight,progress>=1?cover:0);
    runoff(time,progress>=1?flood:0,daylight);
    leafCount=leaves(dt,time,progress>=1?gale:0);
    signal(time,progress);
    if (time > nextPetal && trees.length && progress>=1) {
      if(season!=="winter" && condition!=="gale" && condition!=="snow") addPetals(trees[Math.floor(rng() * trees.length)], condition === "wind" ? 13 : season==="summer"?1:4);
      nextPetal = time + between(rng, 1.5, 3.1);
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      const petal = falling[i];
      petal.age += dt;
      petal.p.y -= petal.speed * dt;
      petal.p.x += (petal.dx + wind * .71 + Math.sin(petal.age * 3.3 + petal.spin) * .3) * dt;
      petal.p.z += petal.dz * dt;
      if (petal.p.y < heights.at(petal.p.x,petal.p.z)+.12 || Math.abs(petal.p.x)>32 || Math.abs(petal.p.z)>32) falling.splice(i, 1);
    }
    falling.forEach((petal, i) => {
      tool.position.copy(petal.p);
      tool.rotation.set(petal.spin + petal.age * 2.4, petal.spin, petal.age * .83);
      tool.scale.set(petal.size, petal.size * 1.28, petal.size);
      tool.updateMatrix();
      petals.setMatrixAt(i, tool.matrix);
      petals.setColorAt(i,tint.set(debris[season][i%4?0:1]));
    });
    petals.count = falling.length;
    petals.instanceMatrix.needsUpdate = true;
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  }

  return { update, addPetals, get night() { return 1 - daylight; }, get wind() { return wind; },
    get wet() { return wet; }, status: () => ({ weather: condition, weatherChoice, season, prior, blend, hours, rain, cover, gale, flood, leafCount, petals: falling.length }),
    setSeason(value: Settings["season"],now:number){seasonChoice=value;if(value!=="auto")changeSeason(value,now);nextSeason=now+75;},
    setWeather(value: Settings["weather"], now: number) {
      weatherChoice = allowedWeather(value,season);
      condition = weatherChoice==="auto"?signature[season]:weatherChoice;
      nextWeather = now + 20;
    },
    setTime(value: Settings["hour"]) { timeChoice = value; }, dispose() { flakes.dispose();pavement.dispose(); sky.dispose(); sun.dispose(); } };
}
