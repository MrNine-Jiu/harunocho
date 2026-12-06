<p align="center"><img src="docs/media/harunocho-cover.jpg" width="100%" alt="春野町四时街景。樱花、木造社殿、现代住宅和便利店围着一条小街。"></p>
<h1 align="center">春野町 · 四时街景</h1>
<p align="center"><strong>一座可以从屋顶看到茶杯、从春晨逛到雪夜的日式微缩小镇</strong><br><em>Harunochō · Four Seasons</em></p>
<p align="center">
  <img src="docs/media/engine.svg" alt="Three.js r187"> <img src="docs/media/language.svg" alt="TypeScript 5.9"> <img src="docs/media/graphics.svg" alt="WebGL 2"> <img src="docs/media/scene.svg" alt="5 座建筑、8 处室内楼层空间"> <img src="docs/media/test.svg" alt="Playwright 测试">
</p>
<p align="center"><a href="#film">主片与分镜</a> · <a href="#atlas">五栋室内导览</a> · <a href="#weather">四季气象志</a> · <a href="#interact">交互图鉴</a> · <a href="#run">快速开始</a> · <a href="#architecture">系统架构</a> · <a href="#develop">开发与验收</a></p>

---

春野町从一张桌面沙盘的构图出发。64 × 64 米的底座上，一侧是便利店和三户人家，另一侧是樱花公园、手水舍、绘马架与神社。远看时可以顺着一条马路读懂整个街区；走近后，画室里调色用的小碗、卧房床边的眼镜、便利店货架上的价签，都有各自的位置。

小镇的两种观看尺度共用同一套几何和环境。转动沙盘，看得到逐层搭起的墙与屋顶；点进同一栋住宅，摄影机降到人的眼高，窗外看到的仍是刚才走过的街。想先看成品，可以从主片开始；想研究交互，可以直接看逐件图鉴；准备改代码，可以从最后的系统索引进入。

<a id="film"></a>

## 一条街的四季 · 80 秒实景短片

<p align="center"><a href="https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/four-seasons.mp4"><img src="docs/media/four-seasons.gif" width="760" alt="全镇组装后，摄影机绕过樱花，压低视线掠过雨夜橱窗，再随秋风转向冬雪中的神社。"></a></p>
<p align="center"><strong><a href="https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/four-seasons.mp4">▶ 完整有声主片 · 1:20 · 720p</a></strong>　｜　<a href="film/direction.md">完整导演提示词与复拍方法</a>　｜　<a href="film/camera.ts">机位、时间与天气轨迹</a></p>

| 片中时间 | 天色与天气 | 留意镜头里的变化 |
| --- | --- | --- |
| **00:00–00:14　春晨搭街** | 从约七点的晨光推到上午，晴转微风。 | 俯拍时先出现底座、道路和室内陈设，然后落下楼层、外墙和屋顶。镜头从东南绕向西南，右侧神社逐渐移到屋顶后方。 |
| **00:14–00:24　绕过一树春樱** | 午后风起，季节向夏天过渡，日光被云层压低。 | 在公园换到树冠附近的高度。镜头先向一侧倾斜，花叶飘落时反向压弯，长椅、树干和远处便利店以不同的速度掠过。 |
| **00:24–00:35　夏夜橱窗** | 从阴天进入普通降雨，再增强为暴雨；从傍晚走入夜色。 | 摄影机沿 S 形路线下降，先看到屋顶和招牌，再看到湿玻璃后的货架。转过店角时，收银区灯管和路面对同一束光的反应截然不同。 |
| **00:35–00:41　贴近排水口** | 暴雨延续到深夜，天色开始向黎明过渡。 | 从街面切到接近底座边缘的高度，看水从石沿向下落。近处的水片横移最快，远处橱窗成为判断距离的参照。 |
| **00:41–00:56　从斑马线转进参道** | 秋日从清晨推进到傍晚，普通风转为大风落叶，最后起雾。 | 镜头先顺街朝住宅看，在路口向另一侧回摆；手水舍先进入视野，随后才看到鸟居与社殿重叠。树冠摆动幅度随阵风变化。 |
| **00:56–01:08　雪中的格门** | 暮色中的秋雾让位于冬雪，雪从稀疏变密，室外入夜。 | 在鸟居前换向，穿向两柱之间，再沿屋檐抬升。门内的暖光仍可辨认，屋瓦和地面开始留白。 |
| **01:08–01:20　屋脊之后是春晨** | 冬夜过零点，雪停、天亮，进入下一次春季晴天。 | 越过住宅屋脊，沿大弧线把公园、住宅与整块底座带回同一画面。地上还有正在消退的残雪。 |

主片按固定步长从真实 Three.js 场景输出 **1,920 帧**。镜头位移与注视点各走一条曲线，所以绕树时能回望树冠，过店角时也能继续看橱窗。声轨由本地合成的音乐、风声和雨声组成。上方循环动图摘取了数个镜头，完整 MP4 保留七段节奏与章节信息。

<a id="atlas"></a>

## 逛小镇 · 五栋建筑的室内导览

下列每张图都能打开对应的完整短片。五条路线共用主片的场景、透视摄影机、时间步进和渲染器。室内转弯收窄倾角，镜头沿家具间隙移动。三户住宅都拍下了**从一楼上到二楼、看完房间后沿楼梯下行**的过程。每支住宅片约在 **00:04** 入室、**00:13** 上楼、**00:20** 看二楼、**00:32** 下楼。

![五栋建筑导览节选：登楼、画室、钢琴、收银区与供台](docs/media/rooms.gif)

五支导览使用编排好的机位。要对照玩家实际操作时的速度、界面和楼层提示，可以看这段[住宅楼梯实机录屏](docs/media/indoor-walk.gif)。

### 阳台住宅 · 亲子客厅和儿童房

[![亲子客厅、住宅楼梯与儿童房三个实拍机位](docs/media/house-0.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-0.mp4)

推开玄关，先看沙发、矮茶桌、地毯和墙上高低错开的家庭画，再转向厨房。沿左侧扶手上楼，床架先挡住部分视野，绕到侧面才看全上下铺、床边彩旗、书桌和台灯。回程从楼板开口向下看，可以辨认一楼那组沙发。[观看阳台住宅 · 39 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-0.mp4)

### 蓝灰住宅 · 家庭画室和榻榻米卧房

[![一楼画架、后墙楼梯和二楼寝席](docs/media/house-1.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-1.mp4)

进门看得到画架与上色工作台，走近能看清画板、凳子和桌上的颜料碗。厨房在另一侧，楼梯沿后墙横向布置。二楼用格栅把寝席与收纳区分开，床边小几上叠着书，眼镜就放在书面上。镜头沿寝具边缘转身，再回到楼梯口。[观看蓝灰住宅 · 39 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-1.mp4)

### 坡顶住宅 · 暖桌茶间和琴房

[![茶间暖桌与壁龛、右侧楼梯、二楼钢琴乐谱](docs/media/house-2.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-2.mp4)

低矮的暖桌、垂下的格纹被面和茶具占据一楼中心。坐垫、花瓶、挂画与贴墙的壁龛围出茶间，厨房靠后，楼梯靠右。二楼先绕向钢琴，看琴键、谱架和琴凳，再回看软隔断后的床铺。下楼时能从另一侧重看暖桌的位置。[观看坡顶住宅 · 39 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/house-2.mp4)

### 春樱便利店 · 从收银台走到冷柜

[![便利店货架、咖啡设备和饮料冷柜](docs/media/store.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/store.mp4)

店外有雨棚、自动贩卖机、自行车和玻璃橱窗。双扇自动门滑开后，摄影机从卖场入口转向收银台、咖啡机与关东煮托盘，再绕过中岛货架。看商品时可以同时对照货架高度、价签、饭团、便当和饮料瓶的尺度。靠后是成排冷柜，回望时能看见灯管沿通道延伸。[观看便利店 · 25 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/store.mp4)

### 神社正殿 · 从纸窗转向供台

[![正殿全景、供台细部和侧墙纸窗](docs/media/shrine.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/shrine.mp4)

从格门外对正参拜轴线，入室后先看一侧的纸窗木格，再沿供台前方缓慢横移。神镜居中，两边摆有供品、白瓷花瓶与供枝；金地松屏在更后面。两盏灯从侧面照亮器皿，让瓶肩和镜缘有不同的明暗。回身抬头还能看见格天井。[观看神社 · 25 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/shrine.mp4)

<a id="weather"></a>

## 四季气象志 · 同机位看光、风、水和雪

[![固定机位，上排是晨午暮夜，下排是固定十四点的春晴、夏雨、秋风与冬雪](docs/media/almanac.jpg)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/almanac.mp4)

想分清色调是随时间还是随季节变化，可以看这支固定机位影片。前 **12 秒** 固定春季晴天，让当地时钟从清晨五点走完一天。后 **24 秒** 把时钟固定在下午两点，每六秒换一个季节。屋顶、树冠和街沿始终在同一位置，适合前后对照。[观看四季与昼夜对照 · 36 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/almanac.mp4)

| 环境 | 观察地点 | 小镇如何变化 |
| --- | --- | --- |
| 春 · 晴与风 | 公园长椅和石板路 | 树冠呈粉色，风带动枝叶。点樱花树会额外释放一簇花瓣。 |
| 夏 · 普通雨与暴雨 | 橱窗、屋檐、沥青与底座边缘 | 雨线、水痕和滴水先出现，地面随后变湿。暴雨持续时积水扩展，边缘水片与飞沫增强；停雨后仍会暂时保留湿润。 |
| 秋 · 大风与雾 | 斑马线与鸟居之间 | 植被转为秋色，阵风使树冠偏转，落叶被吹进空中。雾逐渐压低远处的对比度。 |
| 冬 · 雪与放晴 | 住宅屋脊、神社瓦面、公园草地 | 飘雪与积雪分开更新；雪势增强后，可承雪表面逐渐发白。停雪后覆盖量缓慢消退。 |
| 一天中的灯光 | 商店正门、住宅窗、路灯、社殿 | 自然光方向、天空、地面反射与阴影随时刻变化。进入夜晚，店铺灯箱、路灯和社殿灯光更明显。 |

右上角的**场景设置**把季节、天气与时刻分成三个控制项，可以分别保持自动或手动固定。五种常规天气为晴、阴、风、雨、雾，夏季另有暴雨、秋季另有大风落叶、冬季另有降雪。换季时会重新校验所选天气。自然运行中约 **75 秒换一季、210 秒走完一天**，摄影版另行编排时间。暴雨的街沿细节也可单独查看。[排水近景动图](docs/media/summer-runoff.gif)

<a id="interact"></a>

## 交互图鉴 · 门、窗、树冠和室内视角

[![悬停描边、门窗开合和点击树冠落樱的图鉴节选](docs/media/interactions.gif)](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/interactions.mp4)

逐件图鉴按场景里登记的 **26 个可操作物件**拍摄。每个机位停留 3.2 秒，先显示悬停反馈，再触发动作。门窗会再次切回关闭，树冠会释放花瓣。每栋建筑本身还可以被选中并进入，对应的室内结果见上方五条路线。[观看完整逐件图鉴 · 1 分 23 秒](https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/interactions.mp4)

| 片中起点 | 对象 | 观察要点 |
| --- | --- | --- |
| 00:00、00:22.4、00:44.8 | 三户住宅各 7 件 | 每户依次拍玄关门、正面两扇窗、东侧两扇窗、北窗和西窗。门绕铰链旋开，窗扇沿窗框平移。 |
| 01:07.2 | 便利店双扇自动门 | 左右门扇从中缝向两侧滑开。日常运行也会周期性自动开合。 |
| 01:10.4 | 神社格门 | 两扇木格门拉开后，能从门外望见内部供台。 |
| 01:13.6 | 三棵可点选的樱花树 | 先后经过公园西侧、长椅旁和东侧。花叶从各自树冠的位置散落。 |

| 操作场合 | 桌面 | 触屏或替代入口 |
| --- | --- | --- |
| 全镇取景 | 拖动环绕，右键拖动平移，滚轮缩放。拉到最远或按 `Home` 恢复经典机位，`R` 重播组装。 | 单指旋转、双指缩放；双指收回至最远会回到全景。 |
| 找可操作物件 | 悬停时出现白色轮廓与轻微抬升。点击门、窗或树冠。画布聚焦后也可用 `[`、`]` 轮选，`Enter` 执行。 | 轻点物件；进入建筑也可从设置面板直接按名称选择。 |
| 室内环顾与行走 | `WASD` 行走，鼠标锁定后直接环顾，`Alt` 释放指针。滚轮改变视场角，方向键可微调视线。 | 屏幕方向键行走，滑动环顾，双指调焦。浏览器拒绝捕获鼠标时可重试或拖动环顾。 |
| 上下楼与离开 | 走到楼梯入口，顺着踏步前进。镜头高度随位置连续变化。按“返回全景”或 `Home` 离开。 | 同样沿楼梯行走，点击“返回全景”离开。 |

<a id="run"></a>

## 快速开始

准备 Node.js 20 或更新版本、npm 和支持 WebGL 2 的浏览器。全镇在浏览器本地运行，克隆后无需配置账号、API Key 或数据库。

```sh
git clone https://github.com/MrNine-Jiu/harunocho.git
cd harunocho
npm ci
npm run dev
```

打开终端给出的地址即可。以下查询串可直接附在该地址后，便于复现不同工况。

| 想看的场景 | 查询串 |
| --- | --- |
| 夏夜暴雨 | `?season=summer&weather=downpour&time=night` |
| 白天的冬雪 | `?season=winter&weather=snow&time=day` |
| 秋风落叶 | `?season=autumn&weather=gale&time=day` |
| 雨夜便利店门口 | `?time=night&weather=rain&view=shop-door` |

<a id="architecture"></a>

## 系统架构

React 管理设置面板、室内信息和错误提示。Three.js 持有场景、材质、碰撞体与摄影机。场景只组装一次，季节和天气作用于同一批对象，因而打开的窗扇、移动中的树枝、屋外降水与视角切换能保持空间连续。

```mermaid
flowchart TD
    UI["React 场景设置 / 触屏按键"] --> RT["runtime · 挂载与逐帧调度"]
    RT --> WORLD["site + architecture · 地块与建筑"]
    RT --> SKY["weather · 时刻、季节、天气"]
    WORLD --> WALK["picking / room-walk · 拾取与碰撞"]
    WORLD --> ROOF["屋顶高度与可承雪表面"]
    ROOF --> FX["雨线、积水、飘雪与积雪"]
    SKY --> FX
    SKY --> LIGHT["环境光与室内实景灯"]
    WALK --> CAM["环绕 / 第一人称相机"]
    FILM["film · 固定步长与分镜"] --> RT
    FILM --> CAM2["独立透视摄影机"]
    CAM --> FIN["finish · 深度、轮廓、折射与输出"]
    CAM2 --> FIN
    FX --> FIN
    LIGHT --> FIN
```

| 要研究或修改的系统 | 从哪里读 | 为什么从这里开始 |
| --- | --- | --- |
| 页面、生命周期与组装 | [TownPage](src/TownPage.tsx) · [runtime](src/town/runtime.ts) | 页面按需载入渲染器。调度器掌管组装顺序、观察中心、尺寸变化、输入监听与资源释放。 |
| 地块、植被、街道和车棚 | [plots](src/town/plots.ts) · [site](src/town/site.ts) · [gardens](src/town/gardens.ts) · [vehicle](src/town/vehicle.ts) | 地块尺寸供建筑和步道复用。种植时为门前小路、车棚、石板路和建筑轮廓留出空间，树冠保留独立摆动和选取对象。 |
| 建筑与内装 | [architecture](src/town/architecture.ts) · [family-homes](src/town/family-homes.ts) · [rain-store](src/town/rain-store.ts) · [shrine-craft](src/town/shrine-craft.ts) | 基座、室内、上层、墙与屋顶分别参与组装。三户住宅共用构件与尺寸规则，各有家具布置；便利店和社殿单独搭建。 |
| 表面、印刷品与灯具 | [interior-surfaces](src/town/interior-surfaces.ts) · [painted-surfaces](src/town/painted-surfaces.ts) · [practical-lights](src/town/practical-lights.ts) | 木皮、亚麻和榻榻米使用不同颜色、法线与粗糙度贴图。住宅按当前楼层启用灯具，便利店由灯管位置布光，神社由两侧灯具布光。 |
| 拾取、悬停与行走 | [picking](src/town/picking.ts) · [interiors](src/town/interiors.ts) · [room-walk](src/town/room-walk.ts) | 拾取检查射线与墙体遮挡；室内维护鼠标锁定与触控状态。角色按身体半径避开家具，楼梯用支持面高度连接两层。 |
| 环境模拟 | [settings](src/town/settings.ts) · [weather](src/town/weather.ts) · [rainfall](src/town/rainfall.ts) · [storms](src/town/storms.ts) · [snow](src/town/snow.ts) · [runoff](src/town/runoff.ts) | 设置层声明季节允许哪些天气。模拟层推进天光、风力、湿度、积雪和积水；雨雪参考屋顶高度，溢流取样街沿后的画面。 |
| 后期与性能 | [kit](src/town/kit.ts) · [finish](src/town/finish.ts) | 静态几何按材质合批，重复植物与粒子使用实例。后期读取深度绘制轮廓，室内增加接触暗部；只有需要表现溢流时才开启对应的额外渲染。 |
| 影片制作 | [室外摄影](film/camera.ts) · [室内摄影](film/interiors.ts) · [气象对照](film/almanac.ts) · [交互图鉴](film/interactions.ts) | 室外分镜分别控制轨迹、注视点、倾角与视场角。室内路线使用实际碰撞信息寻找通路，逐件图鉴调用网页里同一批交互对象。 |

<a id="develop"></a>

## 开发、复拍与验收

```sh
npm run check                   # 检查网页和分镜 TypeScript
npm run build                   # 生成可静态托管的 dist/
npm run preview                 # 预览生产构建
npx playwright install chromium # 首次安装浏览器
npm test                        # 在生产构建上运行回归
```

- **改建筑时**，先改地块尺寸与家具布局，再检查门窗拾取、玩家碰撞体、楼板开口和楼梯落点。动过檐口或屋面时，在夏雨与冬雪下各看一次。页面实际行走与导览镜头可以相互对照。[行走与楼梯测试](tests/town-walk.spec.js)
- **改天气时**，同时检查季节白名单、自动预报与平滑过渡。分别从菜单、启动查询串、自动换季进入同一状态，检查雨停后的积水和雪停后的覆盖量。[季节与输入测试](tests/town-seasons.spec.js)
- **改相机时**，按“拖动 → 点物件 → 再旋转 → 缩回最远”的顺序复验观察中心。桌面输入、竖屏触屏和镜头复位有独立的回归用例。[相机与物件测试](tests/town.spec.js)
- **重新拍片时**，执行 `npm run film -- town` 或指定建筑名。游戏画面、文档封面、影片和录制源码都在此仓库。输出规格、声音生成、章节与编码命令见导演手记。[导演手记与复拍步骤](film/direction.md) · [素材来源](docs/assets.md) · [进度与验收](docs/progress.md)
