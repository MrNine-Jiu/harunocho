import { expect, test } from "@playwright/test";
import { OrthographicCamera, Vector3 } from "three";

test.use({ reducedMotion:"reduce" });
test.describe.configure({timeout:120000});
const scene=page=>page.locator(".town-stage");
const settings=page=>page.getByRole("button",{name:/场景设置/});
async function open(page,query="") {
  await page.goto("./"+query);
  await expect(scene(page)).toHaveAttribute("data-assembled","true",{timeout:35000});
}

test("四季按序轮换，三个环境设置可分别固定和恢复",async({page})=>{
  await page.setViewportSize({width:640,height:560});
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(t=>fn(t*40));
  });
  await open(page,"?time=night&weather=fog");
  const town=scene(page);
  await settings(page).click();
  await expect(page.getByRole("combobox",{name:"天气",exact:true})).toHaveValue("fog");
  await page.getByRole("combobox",{name:"季节",exact:true}).selectOption("winter");
  await expect(town).toHaveAttribute("data-season","winter");
  await expect(town).toHaveAttribute("data-season-blend","1.00");
  await page.getByRole("slider",{name:"当地时刻"}).press("End");
  await expect(town).toHaveAttribute("data-hours","23.750");
  await page.getByRole("combobox",{name:"天气",exact:true}).selectOption("rain");
  await expect(town).toHaveAttribute("data-weather","rain");
  await page.getByRole("combobox",{name:"季节",exact:true}).selectOption("auto");
  for(const s of ["spring","summer","autumn","winter"])await expect(town).toHaveAttribute("data-season",s,{timeout:30000});
  await expect(town).toHaveAttribute("data-hours","23.750");
  await expect(town).toHaveAttribute("data-weather","rain");
  await page.getByRole("combobox",{name:"时间",exact:true}).selectOption("auto");
  await expect(town).not.toHaveAttribute("data-hours","23.750");
  await page.getByRole("combobox",{name:"天气",exact:true}).selectOption("auto");
  await expect(town).not.toHaveAttribute("data-weather","rain",{timeout:30000});
});

test("从五座建筑的屋顶进入室内行走并返回原始全景",async({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error" && /shader|webgl/i.test(m.text()))errors.push(m.text());});
  await open(page,"?time=day&weather=clear");
  const {width,height}=page.viewportSize(),aspect=width/height,half=Math.max(27.4,38.35/aspect);
  const camera=new OrthographicCamera(-half*aspect,half*aspect,half,-half,.3,255);
  camera.position.set(22,67.7,99);camera.lookAt(0,3.7,0);camera.updateMatrixWorld();
  const town=scene(page),home=await town.getAttribute("data-pose");
  for(const [id,x,y,z] of [["house-0",-23.5,12.1,3.5],["house-1",-19,10.2,-10.5],["house-2",-13.6,11.25,-24.4],["store",-16,6.7,21],["shrine",21.1,10,-22.6]]){
    const screen=new Vector3(x,y,z).project(camera),px=(screen.x+1)*width/2,py=(1-screen.y)*height/2;
    await page.mouse.move(px,py);
    await expect(town).toHaveAttribute("data-hovered",id);
    await page.mouse.click(px,py);
    await expect(town).toHaveAttribute("data-building",id);
    await expect(town).toHaveAttribute("data-floor","1");
    await expect(town).toHaveAttribute("data-projection","perspective");
    const pose=(await town.getAttribute("data-pose")).split(",").map(Number);
    expect(Math.abs(pose[4])).toBeLessThan(.2);
    if(id.startsWith("house")){
      const name={"house-0":"亲子客厅","house-1":"家庭画室","house-2":"暖桌茶间"}[id];
      await expect(page.getByText("一楼 · "+name,{exact:true})).toBeVisible();
      expect(pose[1]).toBeCloseTo(2.205,3);
    }
    await expect(page.getByRole("button",{name:/二楼/})).toHaveCount(0);
    await expect.poll(()=>page.evaluate(()=>document.pointerLockElement?.tagName)).toBe("CANVAS");
    await page.keyboard.press("Alt");
    await expect(town).toHaveAttribute("data-pointer","free");
    await page.getByRole("button",{name:"返回全景"}).click();
    await expect(town).toHaveAttribute("data-projection","orthographic");
    await expect(town).toHaveAttribute("data-pose",home);
  }
  expect(errors).toEqual([]);
});

test("手机从竖屏转入横屏，拇指摇杆与环顾可同时操作，室内视野固定",async({page,context})=>{
  await page.setViewportSize({width:390,height:844});
  const cdp=await context.newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:3});
  const touch=(type,points)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const center=async locator=>{const r=await locator.boundingBox();return [r.x+r.width/2,r.y+r.height/2];};
  await open(page,"?season=autumn");
  const rotation=page.getByRole("complementary",{name:"屏幕方向"});
  await expect(rotation).toBeVisible();
  await page.setViewportSize({width:844,height:390});
  await expect(rotation).toBeHidden();
  await touch("touchStart",[await center(settings(page))]);await touch("touchEnd",[]);
  await page.getByRole("combobox",{name:"建筑内部"}).selectOption("house-1");
  await expect(scene(page)).toHaveAttribute("data-pointer","touch");
  const pose=async()=>(await scene(page).getAttribute("data-pose")).split(",").map(Number);
  const before=await pose(),stick=page.getByRole("group",{name:"移动摇杆"});
  const [x,y]=await center(stick);
  const bounds=await stick.boundingBox();
  expect(bounds.width).toBeGreaterThanOrEqual(128);
  expect(bounds.x).toBeGreaterThanOrEqual(50);
  expect(390-bounds.y-bounds.height).toBeGreaterThanOrEqual(22);
  expect(x).toBeLessThan(844/3);
  expect(before[6]).toBe(62);
  await touch("touchStart",[[x,y]]);
  await touch("touchMove",[[x+13,y-22]]);
  await expect.poll(async()=>(await pose()).slice(0,3)).not.toEqual(before.slice(0,3));
  await touch("touchStart",[[x+13,y-22],[580,205]]);
  await touch("touchMove",[[x+13,y-22],[650,210]]);
  const yaw=p=>Math.atan2(-p[3],-p[5]);
  await expect.poll(async()=>{
    const delta=yaw(await pose())-yaw(before);
    return Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI;
  }).toBeCloseTo(-70*80/390,1);
  await touch("touchCancel",[]);
  await expect(stick).not.toHaveAttribute("style",/--stick-[xy]:/);
  await touch("touchStart",[[x,y]]);
  await touch("touchMove",[[x-17,y+17]]);
  await touch("touchEnd",[]);
  await expect(stick).not.toHaveAttribute("style",/--stick-[xy]:/);
  const look=(await pose()).slice(3);
  await touch("touchStart",[[480,240],[610,240]]);
  for(const fingers of [[[435,240],[655,240]],[[520,240],[570,240]]]){
    await touch("touchMove",fingers);
    const sample=await scene(page).getAttribute("data-hours");
    await expect(scene(page)).not.toHaveAttribute("data-hours",sample);
    expect((await pose()).slice(3)).toEqual(look);
  }
  await touch("touchEnd",[]);
  await page.getByRole("button",{name:"返回全景"}).click();
  await expect(stick).toHaveCount(0);
});

test("触屏首次轻点预览，拖动取消，再点同一扇门才开合",async({page,context})=>{
  await page.setViewportSize({width:844,height:390});
  const cdp=await context.newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:3});
  const touch=(type,points)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const point=[[422,195]],town=scene(page);
  const tap=async()=>{await touch("touchStart",point);await touch("touchEnd",[]);};
  await open(page,"?view=shop-door&time=day&weather=clear");
  await expect.poll(async()=>Number((await town.getAttribute("data-camera")).split(",")[1])).toBeGreaterThan(3.98);
  await tap();
  await expect(town).toHaveAttribute("data-hovered","shop-door");
  await expect(page.getByText(/再点一次操作/)).toBeVisible();
  await expect(town).not.toHaveAttribute("data-interacted","shop-door");
  await touch("touchStart",point);await touch("touchMove",[[448,195]]);await touch("touchMove",point);await touch("touchEnd",[]);
  await expect(town).not.toHaveAttribute("data-hovered","shop-door");
  await expect(town).not.toHaveAttribute("data-interacted","shop-door");
  await tap();await expect(town).toHaveAttribute("data-hovered","shop-door");
  await tap();await expect(town).toHaveAttribute("data-motion","open");
});

test("自动换季分别触发降雪积雪、秋风扬叶及暴雨溢流，手动晴天雨雪消退",async({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error" && /shader|webgl/i.test(m.text()))errors.push(m.text());});
  await page.setViewportSize({width:710,height:540});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(t=>fn(t*6));
  });
  await open(page,"?season=spring&time=day");
  const town=scene(page);
  const read=key=>town.evaluate((el,field)=>Number(el.dataset[field]),key);
  await settings(page).click();
  const season=page.getByRole("combobox",{name:"季节",exact:true});
  const weather=page.getByRole("combobox",{name:"天气",exact:true});
  await season.selectOption("winter");
  await expect(town).toHaveAttribute("data-weather","snow");
  await expect.poll(()=>read("snowCover"),{timeout:25000}).toBeGreaterThan(.70);
  await season.selectOption("autumn");
  await expect(town).toHaveAttribute("data-weather","gale");
  await expect.poll(()=>read("airborneLeaves")).toBeGreaterThan(5);
  await expect.poll(()=>read("snowCover"),{timeout:20000}).toBeLessThan(.16);
  await season.selectOption("summer");
  await expect(town).toHaveAttribute("data-weather","downpour");
  await expect.poll(()=>read("runoff"),{timeout:20000}).toBeGreaterThan(.77);
  await weather.selectOption("clear");
  await expect.poll(()=>read("runoff"),{timeout:20000}).toBeLessThan(.07);
  await season.selectOption("winter");
  await expect(town).toHaveAttribute("data-weather","clear");
  expect(errors).toEqual([]);
});

test("季节限定天气在菜单、旧链接与自动换季时遵循同一规则",async({page})=>{
  await page.setViewportSize({width:640,height:520});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(t=>fn(t*30));
  });
  await open(page,"?season=winter&weather=downpour&time=day");
  const town=scene(page);
  await settings(page).click();
  const season=page.getByRole("combobox",{name:"季节",exact:true});
  const weather=page.getByRole("combobox",{name:"天气",exact:true});
  await expect(weather).toHaveValue("auto");
  const specials=["snow","downpour","gale"];
  for(const [s,w] of [["winter","snow"],["summer","downpour"],["autumn","gale"],["spring",""]]){
    await season.selectOption(s);
    const options=await weather.locator("option").evaluateAll(nodes=>nodes.map(o=>o.value));
    expect(options.filter(value=>specials.includes(value))).toEqual(w?[w]:[]);
    await expect(weather).toHaveValue("auto");
    if(w){await weather.selectOption(w);await expect(town).toHaveAttribute("data-weather",w);}
  }
  await season.selectOption("winter");await weather.selectOption("snow");await season.selectOption("auto");
  await expect(town).toHaveAttribute("data-season","spring",{timeout:35000});
  await expect(weather).toHaveValue("auto");
  await expect(weather.locator('option[value="snow"]')).toHaveCount(0);
  await expect(town).not.toHaveAttribute("data-weather","snow");
});

test("室内捕获鼠标、WASD 行走、Alt 暂停与点击恢复",async({page})=>{
  await page.setViewportSize({width:680,height:600});
  await open(page,"?weather=clear&time=day");
  const town=scene(page);await settings(page).click();
  await page.getByRole("combobox",{name:"建筑内部",exact:true}).selectOption("house-1");
  await expect(town).toHaveAttribute("data-pointer","locked");
  const read=async()=>(await town.getAttribute("data-pose")).split(",").map(Number);
  const initial=await read();
  await page.mouse.move(290,210);await page.mouse.move(339,225);
  await expect.poll(async()=>(await read()).slice(3,6)).not.toEqual(initial.slice(3,6));
  expect((await read()).slice(0,3)).toEqual(initial.slice(0,3));
  await page.keyboard.down("KeyW");
  await expect.poll(async()=>(await read()).slice(0,3)).not.toEqual(initial.slice(0,3));
  await page.keyboard.press("Alt");await page.keyboard.up("KeyW");
  await expect(town).toHaveAttribute("data-pointer","free");
  await expect.poll(()=>page.evaluate(()=>document.pointerLockElement)).toBeNull();
  await page.waitForTimeout(400);const paused=await read();
  await page.mouse.move(90,150);await page.keyboard.down("KeyA");await page.waitForTimeout(500);await page.keyboard.up("KeyA");
  expect(await read()).toEqual(paused);
  await town.locator("canvas").click({position:{x:220,y:153}});
  await expect(town).toHaveAttribute("data-pointer","locked");
  const sendMotion=(dx,dy)=>page.evaluate(([movementX,movementY])=>
    document.dispatchEvent(new MouseEvent("mousemove",{movementX,movementY})),[dx,dy]);
  // A recenter packet and a later isolated spike must not change the player's heading.
  await sendMotion(950,-670);await sendMotion(-800,540);
  await page.waitForTimeout(450);
  expect((await read()).slice(3,6)).toEqual(paused.slice(3,6));
  await sendMotion(24,0);
  const heading=p=>Math.atan2(-p[3],-p[5]);
  await expect.poll(async()=>{
    const delta=heading(await read())-heading(paused);
    return Math.atan2(Math.sin(delta),Math.cos(delta));
  }).toBeCloseTo(-24*.0023,3);
  const beforeBurst=heading(await read());
  await page.evaluate(()=>{
    for(let i=0;i<12;i++)document.dispatchEvent(new MouseEvent("mousemove",{movementX:45}));
  });
  const burstAngle=async()=>{
    const d=heading(await read())-beforeBurst;
    return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));
  };
  await expect.poll(burstAngle).toBeGreaterThan(.08);
  expect(await burstAngle()).toBeLessThan(.39);
  const settled=await read();await page.waitForTimeout(400);
  expect((await read()).slice(3,6)).toEqual(settled.slice(3,6));
  await page.mouse.wheel(0,100);
  await expect.poll(async()=>(await read())[6]).toBeGreaterThan(initial[6]);
  await page.keyboard.press("Home");await expect(town).toHaveAttribute("data-projection","orthographic");
  await expect.poll(()=>page.evaluate(()=>document.pointerLockElement)).toBeNull();
});


test("浏览器拒绝锁定时可点击重试，随后仍可拖动并行走",async({page})=>{
  await page.addInitScript(()=>{
    HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new DOMException("not allowed","NotAllowedError"));
  });
  await page.setViewportSize({width:650,height:520});
  await open(page,"?time=day");await settings(page).click();
  await page.getByRole("combobox",{name:"建筑内部"}).selectOption("house-0");
  const town=scene(page);await expect(town).toHaveAttribute("data-pointer","free");
  await town.locator("canvas").click({position:{x:215,y:150}});
  await expect(town).toHaveAttribute("data-pointer","drag");
  const pose=async()=>(await town.getAttribute("data-pose")).split(",").map(Number),initial=await pose();
  await page.mouse.move(215,150);await page.mouse.down();await page.mouse.move(270,170,{steps:4});await page.mouse.up();
  await expect.poll(async()=>(await pose()).slice(3,6)).not.toEqual(initial.slice(3,6));
  await page.keyboard.down("KeyD");await expect.poll(async()=>(await pose())[0]).not.toBe(initial[0]);await page.keyboard.up("KeyD");
  await page.keyboard.press("Home");await expect(town).toHaveAttribute("data-projection","orthographic");
});
