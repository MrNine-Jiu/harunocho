import { expect, test } from "@playwright/test";

test.use({hasTouch:true,isMobile:true,viewport:{width:844,height:390},reducedMotion:"reduce"});
test.describe.configure({timeout:120000});

test("手动横屏后可以进入和退出全屏，也能识别系统退出",async({page})=>{
  await page.goto("./");
  const enter=page.getByRole("button",{name:"全屏",exact:true});
  const leave=page.getByRole("button",{name:"退出全屏",exact:true});
  await enter.tap();
  await expect(leave).toBeVisible();
  expect(await page.evaluate(()=>document.fullscreenElement===document.documentElement)).toBe(true);
  await leave.tap();
  await expect(enter).toBeVisible();
  await enter.tap();
  await expect(leave).toBeVisible();
  await page.evaluate(()=>document.exitFullscreen());
  await expect(enter).toBeVisible();
});

test("方向锁定被拒绝时仍然保持全屏并可手动转动手机",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    screen.orientation.lock=()=>Promise.reject(new DOMException("Unsupported","NotSupportedError"));
  });
  await page.goto("./");
  await page.getByRole("button",{name:"横屏游玩"}).tap();
  await expect(page.getByText("请将手机横过来游玩")).toBeVisible();
  expect(await page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(true);
  await page.setViewportSize({width:844,height:390});
  await page.getByRole("button",{name:"退出全屏"}).tap();
  await expect(page.getByRole("button",{name:"全屏",exact:true})).toBeVisible();
});

test("微信内即使暴露全屏接口也只提示手动旋转及外部浏览器入口",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"userAgent",{value:navigator.userAgent+" MicroMessenger/8.0"});
    window.nativeDisplayCalls=0;
    Element.prototype.requestFullscreen=async()=>{window.nativeDisplayCalls++;};
    screen.orientation.lock=async()=>{window.nativeDisplayCalls++;};
  });
  await page.goto("./");
  await expect(page.getByText("请将手机横过来游玩")).toBeVisible();
  await expect(page.getByRole("button",{name:"横屏游玩"})).toHaveCount(0);
  await page.getByRole("button",{name:"全屏说明"}).tap();
  await expect(page.getByText(/点微信右上角/)).toBeVisible();
  await page.getByRole("button",{name:"关闭全屏提示"}).tap();
  await page.getByRole("button",{name:"继续竖屏"}).tap();
  await page.setViewportSize({width:844,height:390});
  await page.getByRole("button",{name:"全屏说明"}).tap();
  await expect(page.getByText(/点微信右上角/)).toBeVisible();
  await page.getByRole("button",{name:"关闭全屏提示"}).tap();
  await expect(page.getByText(/点微信右上角/)).toHaveCount(0);
  await expect(page.locator(".town-stage")).toHaveAttribute("data-assembled","true",{timeout:45000});
  expect(await page.evaluate(()=>window.nativeDisplayCalls)).toBe(0);
});
