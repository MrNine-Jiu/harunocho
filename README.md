<p align="center">
  <img src="docs/media/harunocho-cover.jpg" width="100%" alt="春野町 · 四时街景。印章旁是一座完整的微缩小镇，樱花、便利店和神社围绕同一条街。">
</p>

<p align="center">
  <strong>一座能捧在手心的小镇，一条能亲自走进去的街。</strong><br>
  <em>Harunochō · Four Seasons</em>
</p>

<p align="center">
  <a href="#film">看短片</a>　·　<a href="#explore">逛小镇</a>　·　<a href="#run">本地运行</a>　·　<a href="#architecture">实现与架构</a>　·　<a href="film/direction.md">导演手记</a>
</p>

<a id="film"></a>

## 一条街的四季

街角的便利店还没开灯时，正好看见屋顶一层层落下。沿着橱窗走一段，雨已经下起来了。再转过身，鸟居后面正落着这个冬天的雪。

<p align="center">
  <a href="https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/four-seasons.mp4"><img src="docs/media/four-seasons.gif" width="720" alt="加速预览：春日组装，顺时针下降进入夏夜便利店街角，转向秋季参道与冬雪神社，最后拉回全景。"></a>
</p>
<p align="center">
  <b><a href="https://raw.githubusercontent.com/MrNine-Jiu/harunocho/main/docs/media/four-seasons.mp4">▶ 完整有声短片 · 30 秒</a></b>　｜　<a href="film/direction.md">分镜与完整提示词</a>　｜　<a href="film/camera.ts">摄影机轨迹</a>
</p>

短片在网页的三维场景中逐帧拍摄。上方动图是加速预告，完整版保留了镜头在便利店和参道前停留的节奏，也能听见随夏雨渐强的环境声。

<a id="explore"></a>

## 逛小镇

春野町是一座建在 64 × 64 米方形底座上的日式微缩街区。马路一侧是春樱便利店和三栋现代住宅，对面的小公园有一条弯曲的石板路，沿它能走到神社。你可以从空中转动整座沙盘，也可以进入五栋建筑，换成站在房间里的视角。

| 住宅里的一段楼梯 | 暴雨里的街沿 |
| :---: | :---: |
| ![从住宅楼梯步行上楼](docs/media/indoor-walk.gif) | ![路面积水从两处排水口溢过沙盘边缘](docs/media/summer-runoff.gif) |
| 从客厅上楼到儿童房，扶手与楼板共同限定行走范围。 | 雨势渐大后，路面从湿润变成积水，水从底座边缘落下。 |

- **三户人家。** 阳台住宅有亲子客厅和儿童房，蓝灰住宅留出家庭画室与榻榻米卧房，坡顶住宅把暖桌茶间和琴房分设在两层。
- **一间店，一座神社。** 靠近便利店能辨认饭团、便当、价签与咖啡机。社殿里，成对的灯照亮供台、供枝与金地松屏。
- **四季与昼夜。** 春季有落樱，夏季暴雨会使积水溢流，秋风会吹动树冠和落叶，冬雪会积在屋面与地上。右上角场景设置可分别指定季节、天气和当地时刻。
- **动手探索。** 全景拖动旋转、滚轮缩放，点门窗可开合，点树冠会抖落花叶。点建筑进入室内，`WASD` 行走，移动鼠标环顾，`Alt` 释放鼠标。按 `Home` 回到初始全景，`R` 重播组装。触屏可双指缩放，室内有方向键。

<a id="run"></a>

## 本地运行

需要 Node.js 20 或更新版本、npm，以及启用 WebGL 2 的浏览器。

```sh
git clone https://github.com/MrNine-Jiu/harunocho.git
cd harunocho
npm ci
npm run dev
```

打开终端打印的本地地址即可进入小镇。想直接看某个天气，可以在地址后加 `?season=summer&weather=downpour&time=night` 或 `?season=winter&weather=snow&time=day`。

```sh
npm run build                   # 类型检查与构建，输出到 dist/
npm run preview                 # 预览生产构建
npx playwright install chromium # 首次运行浏览器测试时安装
npm test                        # 启动独立预览服务，在生产构建上验收
```

<a id="architecture"></a>

## 实现与架构

React 负责场景设置和交互提示。Three.js 持有整个小镇，保存各个门窗、屋顶和树冠的空间位置。逐帧更新在同一套坐标下完成，灯光、降水、行走碰撞和摄影机都能对准同一栋建筑。静态构建可直接放在普通 Web 服务器上。

| 层次 | 关键实现 | 作用 |
| --- | --- | --- |
| 页面与生命周期 | [TownPage.tsx](src/TownPage.tsx) · [runtime.ts](src/town/runtime.ts) | 懒加载渲染器，连接设置面板、输入、组装时序与逐帧绘制，退出时释放图形资源。 |
| 建筑与布景 | [architecture.ts](src/town/architecture.ts) · [site.ts](src/town/site.ts) | 按地基、内装、楼层、墙体和屋顶分层组装。住宅平面、便利店陈列和神社木作由各自模块搭建。 |
| 环境模拟 | [weather.ts](src/town/weather.ts) · [snow.ts](src/town/snow.ts) · [runoff.ts](src/town/runoff.ts) | 由季节与时刻计算光照、风、湿润度和积雪。降水使用屋顶高度判断遮蔽，暴雨驱动街沿溢流。 |
| 选取与行走 | [picking.ts](src/town/picking.ts) · [interiors.ts](src/town/interiors.ts) · [room-walk.ts](src/town/room-walk.ts) | 射线拾取与悬停描边，室外环绕相机，室内第一人称视角、家具碰撞和连续楼梯。 |
| 渲染与摄影 | [finish.ts](src/town/finish.ts) · [camera.ts](film/camera.ts) | 通过深度纹理绘制轮廓和接触暗部。拍片时用独立透视摄影机和固定步长时钟重走同一场景。 |

开发工具使用 TypeScript、Vite、React 和 Three.js。Playwright 用于浏览器回归与短片逐帧导出，FFmpeg 用于声音封装和预览编码。[素材与署名](docs/assets.md) · [发布与验收记录](docs/progress.md)
