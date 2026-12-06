import { expect, test } from "@playwright/test";
import { OrthographicCamera, Vector3 } from "three";

test.describe.configure({ timeout: 90000 });
const stage = page => page.locator(".town-stage");
async function ready(page) {
  await expect(stage(page)).toHaveAttribute("data-assembled","true",{timeout:35000});
}
const zoom = async page => Number((await stage(page).getAttribute("data-camera"))?.split(",")[1]);

test("打开春野町，默认收起设置，旋转、缩放、重播并点击树冠落樱",async ({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error" && /shader|webgl/i.test(m.text())) errors.push(m.text());});
  await page.goto("/");
  await ready(page);
  await expect(page.getByRole("button",{name:/场景设置/})).toHaveAttribute("aria-expanded","false");
  await expect(page.locator(".town-settings")).toHaveCount(0);
  const start=await stage(page).getAttribute("data-camera");
  await page.mouse.move(680,550);
  await page.mouse.down();await page.mouse.move(830,504,{steps:8});await page.mouse.up();
  await expect.poll(()=>stage(page).getAttribute("data-camera")).not.toBe(start);
  await page.mouse.wheel(0,-450);
  await expect.poll(()=>zoom(page)).toBeGreaterThan(1.15);
  await page.locator(".town-stage canvas").focus();
  await page.keyboard.press("r");
  await expect(stage(page)).toHaveAttribute("data-assembled","false");
  await ready(page);
  await expect(stage(page)).toHaveAttribute("data-camera",start);
  const {width,height}=page.viewportSize();
  const aspect=width/height,half=Math.max(27.4,38.35/aspect);
  const camera=new OrthographicCamera(-half*aspect,half*aspect,half,-half,.3,255);
  camera.position.set(22,67.7,99);camera.lookAt(0,3.7,0);camera.updateMatrixWorld();
  const screen=new Vector3(17.1,7.8*.71,19.3).project(camera);
  await page.mouse.move((1+screen.x)*width/2,(1-screen.y)*height/2);
  await expect(stage(page)).toHaveAttribute("data-hovered","sakura-1");
  await page.mouse.click((1+screen.x)*width/2,(1-screen.y)*height/2);
  await expect(stage(page)).toHaveAttribute("data-interacted","sakura-1");
  await expect.poll(async()=>Number(await stage(page).getAttribute("data-petals"))).toBeGreaterThan(30);
  expect(errors).toEqual([]);
  await expect(page).toHaveTitle("春野町 · 四时街景");
});

for(const id of ["window-0","home-1","shop-door","shrine-door"]) {
  test("雨夜近景点选两次开合："+id,async ({page})=>{
    await page.goto("/?time=night&weather=rain&view="+id);
    await ready(page);
    await expect.poll(()=>zoom(page),{timeout:14000}).toBeGreaterThan(3.98);
    const {width,height}=page.viewportSize();
    await page.mouse.move(width/2,height/2);
    await expect(stage(page)).toHaveAttribute("data-hovered",id);
    await page.mouse.click(width/2,height/2);
    await expect(stage(page)).toHaveAttribute("data-interacted",id);
    await expect(stage(page)).toHaveAttribute("data-motion","open");
    await page.mouse.click(width/2,height/2);
    await expect(stage(page)).toHaveAttribute("data-motion","closed");
    await expect(stage(page)).toHaveAttribute("data-weather","rain");
    await expect.poll(async()=>Number(await stage(page).getAttribute("data-wet"))).toBeGreaterThan(.5);
  });
}
test("多次点选、旋转和平移后，异处滚轮拉远能精确恢复初始相机与观察中心",async({page})=>{
  await page.goto("/?time=day&weather=clear");
  await ready(page);
  const town=stage(page),canvas=town.locator("canvas");
  const initial=await town.getAttribute("data-pose");
  const {width,height}=page.viewportSize(),half=Math.max(27.4,38.35*height/width);
  const camera=new OrthographicCamera(-half*width/height,half*width/height,half,-half,.3,255);
  camera.position.set(22,67.7,99);camera.lookAt(0,3.7,0);camera.updateMatrixWorld();
  const tree=new Vector3(17.1,7.8*.71,19.3).project(camera);
  for(let cycle=0;cycle<3;cycle++){
    await page.mouse.click((1+tree.x)*width/2,(1-tree.y)*height/2);
    await expect.poll(()=>zoom(page)).toBeGreaterThan(2.3);
    await page.mouse.move(700,435);
    await page.mouse.down();await page.mouse.move(1180,495,{steps:5});await page.mouse.up();
    await page.mouse.down({button:"right"});await page.mouse.move(990,525,{steps:3});await page.mouse.up({button:"right"});
    await page.mouse.move(160+cycle*400,210);
    await page.mouse.wheel(0,4900);
    await expect(town).toHaveAttribute("data-pose",initial,{timeout:10000});
  }
  // Already at the wide stop: orbit once and ask for a further zoom-out.
  await page.mouse.down();await page.mouse.move(500,550,{steps:5});await page.mouse.up();
  await expect(town).not.toHaveAttribute("data-pose",initial);
  await page.mouse.wheel(0,120);
  await expect(town).toHaveAttribute("data-pose",initial);
  await page.mouse.wheel(0,-500);
  await expect.poll(()=>zoom(page)).toBeGreaterThan(1.2);
  await canvas.press("Home");
  await expect(town).toHaveAttribute("data-pose",initial);
});

test("竖屏自动时间与天气可运行",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await ready(page);
  const first=await stage(page).getAttribute("data-hours");
  await expect.poll(()=>stage(page).getAttribute("data-hours")).not.toBe(first);
  await expect(stage(page)).not.toHaveAttribute("data-weather","clear",{timeout:66000});
  const box=await page.locator(".town-stage canvas").boundingBox();
  expect(box.width).toBe(390);expect(box.height).toBe(844);
});

test("触屏双指收拢到最远会同时恢复朝向和中心",async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
    const page=await context.newPage(), input=await context.newCDPSession(page);
    await page.goto("/?time=day&weather=clear");
    await ready(page);
    const initial=await stage(page).getAttribute("data-pose");
    const touch=(type,points)=>input.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))});
    const end=()=>touch("touchEnd",[]);
    await touch("touchStart",[[120,470]]);
    await touch("touchMove",[[210,445]]);await end();
    await expect(stage(page)).not.toHaveAttribute("data-pose",initial);
    await touch("touchStart",[[125,400],[225,405]]);
    await touch("touchMove",[[50,400],[300,405]]);
    await expect.poll(()=>zoom(page)).toBeGreaterThan(1.25);
    await touch("touchMove",[[162,420],[192,425]]);await end();
    await expect(stage(page)).toHaveAttribute("data-pose",initial,{timeout:9000});
  }finally{await context.close();}
});
