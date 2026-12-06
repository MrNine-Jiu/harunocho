import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const root=fileURLToPath(new URL("../",import.meta.url));
const reel=process.argv[2] || "town";
const output=resolve(process.env.FRAMES_DIR || join(root,"film","frames",reel));
const reels=["town","almanac","interactions","house-0","house-1","house-2","store","shrine"];
if(!reels.includes(reel))throw Error("Choose a reel: "+reels.join(", "));
const width=Number(process.env.WIDTH || (reel==="town"?1280:960));
const height=Number(process.env.HEIGHT || (reel==="town"?720:540));
const fps=Number(process.env.FPS || (reel==="interactions"?15:reel==="almanac"?18:24));
if(![width,height,fps].every(n=>Number.isInteger(n) && n>0))throw Error("Positive integer dimensions and FPS required");
const server=await createServer({root,server:{host:"127.0.0.1",port:0,hmr:false,watch:null},logLevel:"error"});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || undefined,
    args:["--enable-webgl","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:"no-preference"});
  const pageFailure=new Promise((_,reject)=>page.once("pageerror",reject));
  // Attach before navigation, including errors raised by module initialisation.
  void pageFailure.catch(()=>{});
  await page.goto(server.resolvedUrls.local[0]+"film/studio.html?reel="+encodeURIComponent(reel),{timeout:180000});
  await Promise.race([page.waitForFunction(()=>typeof window.shoot==="function",null,{timeout:180000}),pageFailure]);
  await mkdir(output,{recursive:true});
  const duration=await page.evaluate(()=>window.duration);
  const count=Math.round(duration*fps);
  const start=performance.now();
  for(let i=0;i<count;i++){
    const jpg=await page.evaluate(t=>window.shoot(t),i/fps);
    await writeFile(join(output,String(i).padStart(5,"0")+".jpg"),Buffer.from(jpg,"base64"));
    if(i % (fps*2)===0) console.log(`Frame ${i}/${count}, ${((performance.now()-start)/1000).toFixed(1)}s elapsed`);
  }
} finally {
  await browser?.close();await server.close();
}
