import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const root=fileURLToPath(new URL("../",import.meta.url));
const output=resolve(process.env.FRAMES_DIR || join(root,"film","frames"));
const width=Number(process.env.WIDTH || 1280), height=Number(process.env.HEIGHT || 720);
const fps=Number(process.env.FPS || 24);
const server=await createServer({root,server:{host:"127.0.0.1",port:0},logLevel:"error"});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || undefined,
    args:["--enable-webgl","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:"no-preference"});
  page.on("pageerror",err=>console.error(err.message));
  await page.goto(server.resolvedUrls.local[0]+"film/studio.html",{timeout:180000});
  await page.waitForFunction(()=>typeof window.shoot==="function",null,{timeout:180000});
  await mkdir(output,{recursive:true});
  const start=performance.now();
  for(let i=0;i<30*fps;i++){
    const jpg=await page.evaluate(t=>window.shoot(t),i/fps);
    await writeFile(join(output,String(i).padStart(5,"0")+".jpg"),Buffer.from(jpg,"base64"));
    if(i % (fps*2)===0) console.log(`Frame ${i}/${30*fps}, ${((performance.now()-start)/1000).toFixed(1)}s elapsed`);
  }
} finally {
  await browser?.close();await server.close();
}
