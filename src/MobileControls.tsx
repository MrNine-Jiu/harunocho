import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

export function MobileDisplayControls({showPrompt, panelOpen}:{showPrompt:boolean;panelOpen:boolean}) {
  const [dismissed, setDismissed] = useState(false);
  const [manual, setManual] = useState(false);
  const [hint, setHint] = useState("");
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const busy = useRef(false);
  const inWeChat = /MicroMessenger/i.test(navigator.userAgent);
  const canFullscreen = !inWeChat && document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function";
  const orientation = screen.orientation as (ScreenOrientation & {lock?(mode:"landscape"):Promise<void>}) | undefined;

  useEffect(()=>{
    const sync = ()=>{setFullscreen(Boolean(document.fullscreenElement));setHint("");};
    document.addEventListener("fullscreenchange",sync);
    return ()=>document.removeEventListener("fullscreenchange",sync);
  },[]);

  async function changeDisplay(rotate:boolean) {
    if (busy.current) return;
    if (!canFullscreen) {
      setHint(inWeChat ? "要全屏，请点微信右上角「···」，选择「在浏览器打开」。" : "当前浏览器未开放网页全屏，可在支持全屏的浏览器中打开。");
      return;
    }
    busy.current = true;
    setHint("");
    try {
      if (document.fullscreenElement && !rotate) {
        await document.exitFullscreen();
        return;
      }
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({navigationUI:"hide"});
      }
      if (rotate && matchMedia("(orientation: portrait)").matches) {
        try { await orientation?.lock?.("landscape"); }
        catch { /* A denied orientation lock still leaves a usable fullscreen scene. */ }
        setManual(true);
      }
    } catch {
      setManual(true);
      setHint(document.fullscreenElement ? "请使用系统返回键退出全屏。" : "浏览器未允许全屏，你仍可横过手机游玩。");
    } finally {
      busy.current = false;
    }
  }

  if (panelOpen) return null;
  return <>
    <button type="button" className={"town-settings-trigger town-fullscreen"+(fullscreen || !canFullscreen?" visible-portrait":"")}
      onClick={()=>void changeDisplay(false)}>
      {fullscreen ? "退出全屏" : canFullscreen ? "全屏" : "全屏说明"}
    </button>
    {showPrompt && !dismissed && !hint && <aside className="town-orientation" aria-label="屏幕方向">
      {canFullscreen && orientation?.lock && !manual && !fullscreen
        ? <button type="button" onClick={()=>void changeDisplay(true)}>横屏游玩</button>
        : <span>请将手机横过来游玩</span>}
      <button type="button" onClick={()=>setDismissed(true)}>继续竖屏</button>
    </aside>}
    {hint && <div className="town-display-hint" role="status">
      <span>{hint}</span><button type="button" aria-label="关闭全屏提示" onClick={()=>setHint("")}>×</button>
    </div>}
  </>;
}

export function WalkStick({onMove}:{onMove:(right:number, forward:number)=>void}) {
  const base = useRef<HTMLDivElement>(null);
  const active = useRef<number|null>(null);
  const reset = useCallback(()=>{
    const id = active.current;
    active.current = null;
    if (id !== null && base.current?.hasPointerCapture(id)) base.current.releasePointerCapture(id);
    base.current?.style.removeProperty("--stick-x");
    base.current?.style.removeProperty("--stick-y");
    onMove(0,0);
  },[onMove]);

  useEffect(()=>{
    const hidden = ()=>{if(document.hidden) reset();};
    window.addEventListener("blur",reset);
    window.addEventListener("resize",reset);
    document.addEventListener("visibilitychange",hidden);
    return ()=>{
      window.removeEventListener("blur",reset);
      window.removeEventListener("resize",reset);
      document.removeEventListener("visibilitychange",hidden);
      reset();
    };
  },[reset]);

  function drag(e:PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== active.current) return;
    const el = e.currentTarget, rect = el.getBoundingClientRect();
    const travel = (rect.width-el.firstElementChild!.getBoundingClientRect().width)/2;
    const x = e.clientX-rect.left-rect.width/2, y = e.clientY-rect.top-rect.height/2;
    const distance = Math.hypot(x,y), fraction = Math.min(distance/travel,1);
    const ux = distance ? x/distance : 0, uy = distance ? y/distance : 0;
    el.style.setProperty("--stick-x", (ux*fraction*travel)+"px");
    el.style.setProperty("--stick-y", (uy*fraction*travel)+"px");
    const speed = Math.max(0,(fraction-.10)/.90);
    onMove(ux*speed,-uy*speed);
  }
  function end(e:PointerEvent<HTMLDivElement>){if(e.pointerId===active.current)reset();}
  return <div ref={base} className="town-joystick" role="group" aria-label="移动摇杆"
    onPointerDown={e=>{
      if(active.current!==null || e.button!==0)return;
      e.preventDefault();active.current=e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);drag(e);
    }} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <span aria-hidden="true"/>
  </div>;
}
