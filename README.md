# 山河棋志 · 像素河谷军阵

以宋代江防战争与山水画卷为参考的像素风（sprite-stack / NIUM 风格）三维象棋。整个战场以低分辨率渲染后最近邻放大，呈现 16-bit 像素美术，同时保持完整 3D 镜头与物理。整片窗口就是战场：蜿蜒河道、自然草地与踩踏空地、树林山坡、木桥粮船、营帐辎重、两翼烟火。兵为36人枪盾阵，马为12骑；帅居大军帐，士居带守卫的小军帐。部队可近距离检阅，移动时浮起并指示方向，吃子包含接战与溃退演出。

[美术设计与历史核对](./ART-DIRECTION.md) · [史料与规则](./HISTORY.md) · [原创设定图](./art/river-frontier-concept.png) · [第三方许可](./THIRD-PARTY.md)

## 运行与操作

需要Node.js 18或更新版本；预览不需要安装依赖：

```powershell
node preview.mjs
```

访问 `http://127.0.0.1:4173`，结束时按 Ctrl+C。浏览器需要WebGL 2，Three.js固定为r180，通过jsDelivr加载，首次打开需要联网。

- 点击部队，再点亮起的自然空地行棋；鼠标指向合法落点可预览方向。
- 左键拖动环视，右键拖动平移，滚轮/双指缩放。双击或按F检阅，按R归阵。
- 棋盘聚焦后可用方向键选择位置，Enter落子。
- 右上方军令菜单切换AI/同屏双人、难度、动画和阵地提示。UI位于画面四周。
- 可悔棋、重开、查看着法、切换俯视、进入屏幕全屏。交战中可以撤回本手或略过演出。

逻辑保留现代9×10象棋。将死、困毙判负；三次重复统一判和，未实现正式赛事的长将长捉细分。地形高低、军阵人数与动画不改变规则。地图和角色是宋风艺术转译，未声称精确复原某次战役。

## 渲染与资产

- `world.js`：非线性河岸与阵地坐标、自然地形、草地、营寨、粒子烟火。
- `models.js`、`camp.js`：可动画的军阵、帐幕、桌案、灯笼、辎重。
- `ink.js`：Ink Studio协方差splats到Three.js的适配器（地形实体 `makeInkLandscape` 与薄雾/飘叶/余烬大气层 `makeInkAtmosphere`），同相机、同深度缓冲。
- `tools/bake-ink.cjs`、`tools/bake-ink-extended.cjs`：用Ink Studio真实SDF与程序化造型接口烘焙18种原创资产；修订固定在清单中。
- `vendor/ink-studio/airflow.js`、`vendor/ink-studio/ripple-field.js`：实际使用的上游风动公式与水波行波场；保留MIT许可。
- `scene.js`、`combat.js`：全屏场景、检阅、拾取、浮起与方向、接战镜头。
- `rules.js`、`ai.js`、`app.js`：规则、Worker对手、对局与界面。

游戏运行直接读取 `assets/`，无需在浏览器下载整套Ink Studio。开发者重新烘焙资产时，克隆上游并检出 `6e3d319ca8f7ddd90959fb5875eab384d961f0dc`，运行：

```powershell
node tools/bake-ink.cjs C:/path/to/shapeshift-labs-ink-studio
```

生成的概念图用于设计参考，草土图像用于地形材质。当前游戏为程序化军阵与像素splat混合风格，仍有重复人物造型；它与概念图、AAA写实资产之间仍有明显差距。

## 验证

2026-11-19在Chrome中验证1600×1000桌面与390×844触屏仿真：完整窗口、无页面滚动、部队检阅、AI响应、移动/吃子、跳过、普通及动画中悔棋、俯视拾取、拖拽防误触、菜单与全屏、手机触屏选择，未发现控制台错误或警告。仿真不代表真实手机性能；大规模军阵需要GPU加速。临时测试脚本和服务在交付时清理、关闭。

## 部署与许可

本目录可直接部署到静态网站，必须完整保留 `assets/` 和 `vendor/` 等子目录。GitHub Pages可使用仓库根目录部署；`.nojekyll`已提供。公开仓库为 [Sainthood2077/song-xiangqi](https://github.com/Sainthood2077/song-xiangqi)，本地更新不等于远端已发布，部署状态需单独确认。

原创代码和美术按 [PolyForm Noncommercial 1.0.0](./LICENSE) 公开，允许按条款为非商业目的使用、修改和分享。禁止商业使用意味着本项目不属于OSI定义的开源软件。Three.js与Ink Studio继续按各自MIT许可授权，详见[第三方说明](./THIRD-PARTY.md)。
