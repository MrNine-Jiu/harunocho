import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

export function LandscapePrompt({show}:{show:boolean}) {
  const [dismissed, setDismissed] = useState(false);
  const [manual, setManual] = useState(false);
  const orientation = screen.orientation as (ScreenOrientation & {lock?(mode:"landscape"):Promise<void>}) | undefined;
  const canLock = Boolean(document.fullscreenEnabled && orientation?.lock);

  async function landscape() {
    let entered = false;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        entered = true;
      }
      await orientation!.lock!("landscape");
    } catch {
      setManual(true);
      if (entered && document.fullscreenElement) await document.exitFullscreen().catch(()=>{});
    }
  }

  if (!show || dismissed) return null;
  return <aside className="town-orientation" aria-label="屏幕方向">
    {canLock && !manual
      ? <button type="button" onClick={landscape}>横屏游玩</button>
      : <span role="status">请将手机横过来游玩</span>}
    <button type="button" onClick={()=>setDismissed(true)}>继续竖屏</button>
  </aside>;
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
