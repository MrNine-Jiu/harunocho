import { useCallback, useEffect, useRef, useState } from "react";
import { MobileDisplayControls, WalkStick } from "./MobileControls";
import type {RoomPointer} from "./town/interiors";
import type { mountTown } from "./town/runtime";
import { allowedWeather, buildings, clockLabel, initialSettings, seasonNames, seasonWeather, seasons, weatherNames, type Interior, type Season, type Settings, type Weather } from "./town/settings";
import "./town.css";

export default function TownPage({ search }: { search: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const town=useRef<ReturnType<typeof mountTown>|null>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [error, setError] = useState(false);
  const [panel,setPanel]=useState(false),[ready,setReady]=useState(false);
  const [settings,setSettings]=useState(()=>initialSettings(new URLSearchParams(search)));
  const chosen=useRef(settings);
  const [view,setView]=useState<Interior|null>(null);
  const [sky,setSky]=useState<{season:Season;weather:Weather;hour:number}>({season:"spring",weather:"clear",hour:10.6});
  const [pointer,setPointer]=useState<RoomPointer>("free");
  const [preview,setPreview]=useState<string|null>(null);
  const walk=useCallback((right:number,forward:number)=>town.current?.touchMove(right,forward),[]);
  const selected=buildings.find(b=>b.id===view?.building);

  function change(patch:Partial<Settings>) {
    const next={...chosen.current,...patch};
    next.weather=allowedWeather(next.weather,next.season==="auto"?sky.season:next.season);
    chosen.current=next;setSettings(next);town.current?.configure(next);
  }
  function returnToTown(){town.current?.home();stage.current?.querySelector("canvas")?.focus({preventScroll:true});}

  useEffect(() => {
    const previous = document.title;
    document.title = "春野町 · 四时街景";
    let cancelled = false;
    setReady(false);setError(false);setView(null);setPanel(false);setPreview(null);
    chosen.current=initialSettings(new URLSearchParams(search));setSettings(chosen.current);
    void import("./town/runtime").then(({ mountTown }) => {
      if (cancelled || !stage.current) return;
      town.current = mountTown(stage.current, new URLSearchParams(search), () => setError(true),{
        ready:setReady,interior:setView,pointer:setPointer,preview:setPreview,environment:(season,weather,hour,choice)=>{
          setSky({season,weather,hour});
          if(chosen.current.weather!==choice){
            chosen.current={...chosen.current,weather:choice};setSettings(chosen.current);
          }
        }
      });
      town.current.configure(chosen.current);
    }).catch((problem: unknown) => {
      if (cancelled) return;
      console.error(problem);
      setError(true);
    });
    return () => { cancelled = true; town.current?.dispose();town.current=null;document.title = previous; };
  }, [search]);

  return <main id="main" tabIndex={-1} className="town-page" aria-label="春野町微缩景观" onKeyDown={event=>{
    if(event.key==="Home" && view && !panel && event.target instanceof HTMLButtonElement){
      event.preventDefault();event.stopPropagation();returnToTown();return;
    }
    if(event.key!=="Escape")return;
    if(panel){event.stopPropagation();setPanel(false);trigger.current?.focus();}
    else if(view){event.stopPropagation();returnToTown();}
  }}>
    <div ref={stage} className="town-stage" />
    {!error && !panel && ready && (preview || !view) &&
      <small className={preview?"town-touch-guide selected":"town-touch-guide"} role="status">
        {preview ? preview+" · 再点一次操作" : "轻点物件预览 · 再点一次操作"}
      </small>}
    {!error && <aside className="town-controls">
      <div className="town-control-actions">
        <MobileDisplayControls showPrompt={!view} panelOpen={panel}/>
        <button ref={trigger} type="button" className="town-settings-trigger" aria-controls="town-settings" aria-expanded={panel}
          onClick={()=>{town.current?.releasePointer();setPanel(!panel);}}><span aria-hidden="true" className="town-seal">{seasonNames[sky.season]}</span>场景设置</button>
      </div>
      {panel && <section className="town-settings" id="town-settings" aria-label="场景设置">
        <div className="town-settings-head"><h2>四时街景</h2><span>{weatherNames[sky.weather]} · {clockLabel(sky.hour)}</span></div>
        <label>季节<select value={settings.season} onChange={e=>change({season:e.target.value as Settings["season"]})}>
          <option value="auto">自动轮换</option>{seasons.map(s=><option key={s} value={s}>{seasonNames[s]}季</option>)}
        </select></label>
        <label>天气<select value={settings.weather} onChange={e=>change({weather:e.target.value as Settings["weather"]})}>
          <option value="auto">自动变化</option>{seasonWeather[settings.season==="auto"?sky.season:settings.season].map(w=><option key={w} value={w}>{weatherNames[w]}</option>)}
        </select></label>
        <label>时间<select value={settings.hour==="auto"?"auto":"manual"} onChange={e=>change({hour:e.target.value==="auto"?"auto":Math.floor(sky.hour*4)/4})}>
          <option value="auto">昼夜流转</option><option value="manual">指定时刻</option></select></label>
        {settings.hour!=="auto" && <label className="town-clock"><span>当地时刻 <output>{clockLabel(settings.hour)}</output></span>
          <input type="range" min="0" max="23.75" step=".25" value={settings.hour} aria-label="当地时刻" aria-valuetext={clockLabel(settings.hour)}
            onChange={e=>change({hour:Number(e.target.value)})}/></label>}
        <label className="town-building-picker">建筑内部<select disabled={!ready} value={view?.building??""} onChange={e=>{
          if(e.target.value)town.current?.inspect(e.target.value);else returnToTown();
          setPanel(false);stage.current?.querySelector("canvas")?.focus({preventScroll:true});
        }}><option value="">{ready?"小镇全景":"正在组装…"}</option>
          {buildings.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      </section>}
    </aside>}
    {!error && selected && view && <section className={"town-interior"+(pointer==="touch"?" touch":"")} aria-label="建筑室内">
      <div className="town-room-head"><h2>{selected.name}</h2><button type="button" onClick={returnToTown}>返回全景</button></div>
      <p>{selected.rooms ? (view.floor===1?"一楼 · ":"二楼 · ")+selected.rooms[view.floor-1]
        : selected.id==="store"?"一楼 · 卖场与收银区":"一层 · 拜殿与供台"}</p>
      <small>{pointer==="touch"?"左手摇杆行走 · 右手滑动环顾":pointer==="free"?"点击场景继续探索":pointer==="drag"?"WASD 行走 · 拖动环顾 · Alt 释放鼠标":"WASD 行走 · 移动鼠标环顾 · Alt 释放鼠标"}</small>
    </section>}
    {view && !error && pointer==="locked" && <span className="town-aim" aria-hidden="true" />}
    {view && !error && !panel && pointer==="touch" && <WalkStick key={view.building} onMove={walk}/>}
    {error && <p role="status" className="town-error">当前浏览器无法渲染三维场景。</p>}
  </main>;
}
