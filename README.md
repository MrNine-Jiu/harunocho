<p align="center"><a href="https://mrnine-jiu.github.io/harunocho/"><img src="docs/media/harunocho-cover.jpg" width="100%" alt="进入春野町在线游玩。樱花、神社、住宅和便利店围着一条小街。"></a></p>
<h1 align="center">春野町 · 四时街景</h1>
<p align="center"><strong>一座可以从屋顶看到茶杯、从春晨逛到雪夜的日式微缩小镇</strong><br><em>Harunochō · Four Seasons</em></p>
<p align="center"><strong><a href="https://mrnine-jiu.github.io/harunocho/">进入春野町 · 在线游玩</a></strong> · <a href="https://mrnine-jiu.github.io/harunocho/?time=night&amp;weather=rain&amp;view=shop-door">从雨夜便利店门口出发</a><br>电脑键鼠 · 手机横屏全屏 · 打开链接即可游玩</p>
<p align="center">
  <img src="docs/media/engine.svg" alt="Three.js r187"> <img src="docs/media/language.svg" alt="TypeScript 5.9"> <img src="docs/media/graphics.svg" alt="WebGL 2"> <img src="docs/media/scene.svg" alt="5 座建筑、8 处室内楼层空间"> <img src="docs/media/test.svg" alt="Playwright 测试">
</p>
<p align="center"><a href="#play">游玩指南</a> · <a href="#film">一条街的四季</a> · <a href="#atlas">逛小镇</a> · <a href="#weather">四季气象志</a> · <a href="#interact">交互图鉴</a> · <a href="#run">本地运行</a> · <a href="#architecture">系统架构</a> · <a href="#develop">开发与验收</a></p>

---

春野町是一座 64 × 64 米的日式微缩街区。一条街把五栋建筑串在一起。便利店守着街角，三户人家沿路排开；过了斑马线，石板小径绕过樱花和长椅，一直通到神社的鸟居。你可以把整座小镇托在眼前旋转，也可以走进某户人家，顺着楼梯找到楼上的琴房。

<a id="play"></a>

## 第一次进镇

用支持 WebGL 2 的浏览器点开上方封面，等街景组装完成，就可以出发。第一次来，可以先去便利店看看货架，再回到街上，挑一户住宅上楼。

- **电脑**　拖动鼠标环绕小镇，滚轮拉近。指向屋顶，等白色轮廓亮起，单击就能进屋。用 `WASD` 行走，移动鼠标环顾，按 `Alt` 释放鼠标，按 `Home` 回到全景。
- **手机**　把手机横过来，在支持网页全屏的浏览器里点右上角「全屏」。单指拖动环绕，双指张合看远近。轻点屋顶一次查看白边，再点一次进屋。室内左手推摇杆、右手滑动环顾，视野固定，想看细节就走近。离开时点「返回全景」。

从微信打开也可以手动横屏游玩。想收起微信工具栏时，点右上角「···」选择「在浏览器打开」，再点游戏里的「全屏」。

<a id="film"></a>

## 一条街的四季

[下载《春野町·四时漫游》精剪版（MP4）](https://github.com/MrNine-Jiu/harunocho/raw/refs/heads/main/film/harunocho-promo.mp4) · 3 分 16 秒 · 1080p 横屏 · 全片静音。沿街走过便利店、三户住宅和神社，再看夏夜的橱窗、秋风里的落叶与冬日的屋顶。

下方街景与各节导览以 **1.5 倍速**静音循环。展开每节的「播放原片」可以按原速观看、暂停或拖动进度；主片带有音乐和风雨声。

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/harunocho-cover.jpg">
    <img src="docs/media/autoplay/four-seasons.webp" alt="小镇从春晨组装、夏夜雨街、秋风参道到冬雪破晓" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（有声主片 · 2 分 05 秒）</summary>

https://github.com/user-attachments/assets/62991de7-236e-428b-8287-8f01208172f1

</details>

**春天，一条街从晨光里醒来。** 公园里最先显出颜色的是樱花。树下有一张朝向小径的长椅，走近树冠，花瓣会掠过椅背落下来。街对面，阳台住宅的大窗后是一间放着矮茶桌的客厅；再往里看，墙上的画挂得有高有低。

**夏天，最亮的是雨夜的便利店。** 从街口望过去，先看到檐下的冷色招牌，再看到玻璃后暖亮的货架。普通雨会在窗面留下水痕；暴雨来时，柏油路接住灯光，积水沿底座石边流成薄薄的水帘。天快亮的时候，可以看清车棚弯起的顶板和棚下小车的前灯。

**秋天，风会改变这条街的样子。** 经过蓝灰住宅的画室，走到斑马线边，阵风会把落叶从树下卷进路中。风势一大，抬头就能看见整片树冠倾斜。雾起之后，手水舍还看得清，参道尽头的社殿已经淡入背景。

**冬天，室内外的距离变得格外分明。** 坡顶住宅的屋瓦渐白，楼上的谱架还立在琴键前。沿参道望去，雪落在鸟居后面的屋檐，格门里两盏灯仍照着供台。雪停后，屋面和草地要过一会儿才褪去白色，街道慢慢回到下一轮春晨。

<a id="atlas"></a>

## 逛小镇

沿街走，三户住宅各有一套生活空间；走进便利店和神社，又是两种不同的尺度。点建筑屋顶或从场景设置选中建筑，就能从沙盘进入第一人称。三户人家的上下层都由可行走的楼梯相连。

### 阳台住宅 · 有孩子的一家

家庭画挂在客厅沙发后，矮茶桌和地毯围成一家人坐在一起的地方，旁边就是厨房。楼梯贴着左侧，登上二楼会先遇到上下铺，绕到床的另一边才能看见彩旗、书桌和台灯。从楼梯口往下望，一楼的沙发又回到视野里。

<p><img src="docs/media/house-0.jpg" width="100%" alt="亲子客厅、左侧楼梯和儿童房"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/house-0.jpg">
    <img src="docs/media/autoplay/house-0.webp" alt="阳台住宅的客厅、楼梯与儿童房" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（阳台住宅 · 39 秒）</summary>

https://github.com/user-attachments/assets/29fbbc4c-baa5-4ce3-9eb8-2f4bd7453362

</details>

### 蓝灰住宅 · 楼下画画，楼上休息

一楼把临窗的空间留给画架。桌上摊着画稿和一排颜料碗，凳子摆在伸手够得到画板的地方。楼梯沿后墙横着向上，通往安静的榻榻米卧房。寝席一旁的小几上叠着书，眼镜就搁在最上面。

<p><img src="docs/media/house-1.jpg" width="100%" alt="画架与工作台、后墙楼梯和榻榻米寝席"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/house-1.jpg">
    <img src="docs/media/autoplay/house-1.webp" alt="从一楼画架沿后墙楼梯走到榻榻米卧房" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（蓝灰住宅 · 39 秒）</summary>

https://github.com/user-attachments/assets/ba494ea3-e2fc-4249-b9df-443274c26f29

</details>

### 坡顶住宅 · 茶与钢琴

一楼的中心是一张盖着格纹被的暖桌。坐垫围在低桌边，壁龛里，一幅挂画和一瓶花把房间衬得很安静。沿右侧楼梯上去，先见琴凳，再见钢琴和摊开的乐谱；卧间就在隔断另一面。

<p><img src="docs/media/house-2.jpg" width="100%" alt="茶间的暖桌、壁龛与二楼钢琴"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/house-2.jpg">
    <img src="docs/media/autoplay/house-2.webp" alt="从茶间与暖桌沿楼梯走到二楼琴房" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（坡顶住宅 · 39 秒）</summary>

https://github.com/user-attachments/assets/7680746f-5410-4ec0-ac99-08f201b7e407

</details>

### 住宅街的车棚

车棚有自己的车道，住宅的入户小径从旁边经过。六排半透明弧板搭在金属横梁上，从街道一侧能看见浅色轻型厢车的车灯、轮毂和挡风玻璃，透过车窗还能辨认座椅与方向盘。

<p><img src="docs/media/carport.jpg" width="100%" alt="从街道斜望弧顶车棚和停在棚下的轻型厢车"></p>

### 春樱便利店 · 夜里的街角

自动门边停着自行车，旁边是贩卖机。进门一侧是收银台、咖啡机和关东煮；穿过中岛，饭团、便当、饮料和各自的价签排在不同高度。冷柜沿后墙排开。从街上看进去，成排灯管把货架照得通透；站在货架之间，也能隔着橱窗看雨。

<p><img src="docs/media/store.jpg" width="100%" alt="收银区、卖场中岛与后墙冷柜"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/store.jpg">
    <img src="docs/media/autoplay/store.webp" alt="沿收银台、便当货架和冷柜穿行便利店" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（春樱便利店 · 25 秒）</summary>

https://github.com/user-attachments/assets/c6fe483e-1471-4dec-b6a3-f3ba659b8108

</details>

### 神社正殿 · 参道尽头

穿过鸟居，沿石阶登上木平台。正殿的格门后，神镜立在供台中央，两侧有供盘、白瓷花瓶和供枝，金地松屏排在更深处。柜台两旁的灯从侧面照亮瓶肩与镜缘。转身是透光的纸窗，抬头能看到一格一格的天井。

<p><img src="docs/media/shrine.jpg" width="100%" alt="纸窗木格、神镜、供台与金地松屏"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/shrine.jpg">
    <img src="docs/media/autoplay/shrine.webp" alt="沿木格纸窗进入正殿，转向神镜、白瓷花瓶与供台" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（神社正殿 · 25 秒）</summary>

https://github.com/user-attachments/assets/6ec62710-a5b9-420d-8a40-fc4105e06621

</details>

<a id="weather"></a>

## 四季气象志

季节、天气与时钟可以各自保持自动，也可以在右上角单独固定。把时间定在下午两点，适合比较同一棵树在四季里的颜色；固定春季和晴天，则能看清从日出到亮灯时，屋顶、橱窗与街面怎样接住不同方向的光。自然流转时，约 **75 秒换一季，210 秒走完一天**。

<p><img src="docs/media/almanac.jpg" width="100%" alt="同一条街的八个时刻：上排比较晨午暮夜，下排比较同一时刻的四季"></p>

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/almanac.jpg">
    <img src="docs/media/autoplay/almanac.webp" alt="同一机位观察春夏秋冬、昼夜与天气的连续变化" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（四季气象 · 36 秒）</summary>

https://github.com/user-attachments/assets/47594628-a930-4ed3-ac8a-b34edfad9d17

</details>

| 时节 | 去哪里看 | 在小镇里会遇见什么 |
| --- | --- | --- |
| 春 · 花开 | 公园的三棵樱花树 | 粉色树冠随风轻摆。轻点其中一棵，会从那棵树的位置多落下一阵花瓣。 |
| 夏 · 暴雨 | 便利店玻璃、街沿排水处 | 雨线和檐口滴水先出现；地面逐渐变湿，路沿溢流随积水增强。放晴之后，湿亮的路面还会留一阵。 |
| 秋 · 大风落叶 | 住宅街与鸟居前的树丛 | 树冠换上秋色。阵风到来时，枝叶摆幅增大，空中的落叶顺着风向横越街道。 |
| 冬 · 降雪 | 神社屋瓦、车棚与公园草地 | 空中的雪与表面的积雪分开变化。雪越积越厚；停雪后，屋顶和地面的白色逐渐消退。 |
| 昼夜 | 橱窗、路灯与社殿 | 清晨屋面先受光，午后阴影转向。入夜后，便利店的灯管、路灯和供台边的灯成为街上的光源。 |

<p>
  <picture>
    <source media="(prefers-reduced-motion: no-preference)" srcset="docs/media/summer-runoff.gif">
    <img src="docs/media/autoplay/summer-runoff-still.jpg" width="100%" alt="夏季暴雨时，积水从路缘流下，在石壁前形成水帘">
  </picture>
</p>

四季都可能遇到晴、阴、风、雨和雾。**暴雨属于夏季，大风落叶属于秋季，降雪属于冬季**。春季的特色是樱花和落瓣，天气使用常规选项。

<a id="interact"></a>

## 交互图鉴

街上有 **26 个可以单独点选的物件**。把指针停在物件上，白色轮廓和轻微抬升会标出能动的部分。拉近到窗边，打开一扇窗，再转过街角回来，它仍然保持你留下的状态。

<p>
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/autoplay/interactions-still.jpg">
    <img src="docs/media/autoplay/interactions.webp" alt="三户住宅、便利店、神社与樱花公园中二十六处物件的交互" width="100%">
  </picture>
</p>

<details>
<summary>播放原片（交互图鉴 · 1 分 23 秒）</summary>

https://github.com/user-attachments/assets/9576fc9d-8ea5-4da6-9c1f-28d7670fdc09

</details>

| 在哪里 | 可以做什么 |
| --- | --- |
| 三户住宅 | 每户各有一扇玄关门和六扇可开的窗。门绕铰链转动，窗扇沿框滑开，同一户各扇窗可以分别操作。 |
| 便利店与神社 | 便利店双扇玻璃门从中间向两侧滑开，也会自行开合。神社前的两扇木格门可以拉开，从门外就能望见供台。 |
| 樱花公园 | 三棵樱花树分别响应点击。站在长椅边或换到树冠另一面，都能看到花瓣从刚点的那棵树上飘下来。 |
| 五栋建筑 | 从全镇进入室内，以人的眼高穿过真实动线。家具、墙壁和楼板开口有碰撞边界，楼梯连续连接上下两层。 |

<p>
  <picture>
    <source media="(prefers-reduced-motion: no-preference)" srcset="docs/media/indoor-walk.gif">
    <img src="docs/media/autoplay/indoor-walk-still.jpg" width="100%" alt="玩家沿住宅楼梯上楼并进入二层空间">
  </picture>
</p>

| 操作场合 | 桌面 | 触屏或替代入口 |
| --- | --- | --- |
| 全镇取景 | 拖动环绕，右键拖动平移，滚轮缩放。拉到最远或按 `Home` 恢复经典机位，`R` 重播组装。 | 横过手机，点右上角「全屏」可收起浏览器工具栏，点「退出全屏」可恢复。微信内请手动旋转手机，需要全屏时从右上角「···」选择「在浏览器打开」。单指旋转，双指缩放，收回至最远即可恢复全景。 |
| 找可操作物件 | 悬停时出现白色轮廓与轻微抬升。点击门、窗或树冠。画布聚焦后也可用 `[`、`]` 轮选，`Enter` 执行。 | 轻点一次查看白边与物件名称，再点同一物件可进屋、开窗或摇落樱花。点空地、拖动或双指缩放可取消预览。开启减少动效后保留白边，省去抬升。 |
| 室内环顾与行走 | `WASD` 行走，鼠标锁定后直接环顾，`Alt` 释放指针。滚轮改变视场角，方向键可微调视线。 | 左拇指推摇杆，轻推慢走、推到底全速，松手停步。右手单指滑动环顾，室内垂直视场角固定为 62°。想看清货架或摆件时，用摇杆走近即可。 |
| 上下楼与离开 | 走到楼梯入口，顺着踏步前进。镜头高度随位置连续变化。按“返回全景”或 `Home` 离开。 | 同样沿楼梯行走，点击“返回全景”离开。 |

<a id="run"></a>
<a id="快速开始"></a>

## 本地运行

准备 Node.js 20 或更新版本、npm 和支持 WebGL 2 的浏览器。全镇在浏览器本地运行，克隆后无需配置账号、API Key 或数据库。

```sh
git clone https://github.com/MrNine-Jiu/harunocho.git
cd harunocho
npm ci
npm run dev
```

打开终端显示的本地地址。要从特定场景开始，把对应的查询串复制到地址末尾。

**夏夜暴雨**

```text
?season=summer&weather=downpour&time=night
```

**白天的冬雪**

```text
?season=winter&weather=snow&time=day
```

**秋风落叶**

```text
?season=autumn&weather=gale&time=day
```

**雨夜便利店门口**

```text
?time=night&weather=rain&view=shop-door
```

<a id="architecture"></a>

## 系统架构

React 管理设置面板、室内信息和错误提示。Three.js 持有场景、材质、碰撞体与摄影机。场景只组装一次，季节和天气作用于同一批对象，因而打开的窗扇、移动中的树枝、屋外降水与视角切换能保持空间连续。

```mermaid
flowchart TD
    UI["React 场景设置 / 触屏摇杆"] --> RT["runtime · 挂载与逐帧调度"]
    RT --> WORLD["site + architecture · 地块与建筑"]
    RT --> SKY["weather · 时刻、季节、天气"]
    WORLD --> WALK["picking / room-walk · 拾取与碰撞"]
    WORLD --> ROOF["屋顶高度与可承雪表面"]
    ROOF --> FX["雨线、积水、飘雪与积雪"]
    SKY --> FX
    SKY --> LIGHT["环境光与室内实景灯"]
    WALK --> CAM["环绕 / 第一人称相机"]
    CAM --> FIN["finish · 深度、轮廓、折射与输出"]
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
<a id="develop"></a>

## 开发与验收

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
场景展示的分镜与导出命令另存于[导演手记](film/direction.md)。[素材来源](docs/assets.md) · [进度与验收](docs/progress.md)
