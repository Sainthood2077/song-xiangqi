# 河谷军阵 · 美术与实现记录

本版先设计战场，再把现代象棋的九路十行映射到地形。设定为受宋代江防战争启发的虚构河谷，不是采石之战的复原地图。朱、青两军不对应特定历史政权。

## 历史依据与设计取舍

| 参考与交叉核对 | 可支持的视觉线索 | 本作的艺术设计 |
| --- | --- | --- |
| [《宋史》卷383，虞允文传](https://zh.wikisource.org/zh-hans/宋史/卷383)与[香港电台：采石之战](https://gbcode.rthk.hk/TuniS/www.rthk.hk/chiculture/fivethousandyears/comics/comics_sung_052.htm) | 1161年采石江防、水陆协同；传记记载分置舟船、旗鼓与山后部队 | 蛇曲河谷、岸边列阵、两翼烟火。没有照搬史籍中的兵力或伤亡数字，也不把狭窄支流当成长江实际宽度 |
| [故宫：《清明上河图》卷](https://www.dpm.org.cn/collection/paint/228226.html)与[香港教育局：清明上河图与宋代城市](https://www.edb.gov.hk/attachment/sc/curriculum-development/kla/pshe/references-and-resources/chinese-history/ancient_artifacts/Chapter11_sc.pdf) | 河运、木桥、货船、乡郊、车马运输 | 木桥、靠泊粮船、曲折辎重道路与后营；军用布置为原创，不把市井画面当成战场实录 |
| [中国军网：《武经总要》的兵学思想与学术价值](https://www.81.mil.cn/yd_208600/16374702.html)与[中科院自然科学史研究所：《武经总要前集》简介](https://www.ihns.cas.cn/yjcg/xszz/zztj/202212/t20221207_6570689.html) | 兵书涵盖行军下营、地形、阵法、攻守和器具，军阵之外还有组织与后勤 | 主帅帐、参军卫帐、木栅、望楼、草垛、粮袋、辎重车；不是按一张史料营图等比复制 |
| [国家博物馆：《中兴四将图卷》](https://www.chnmuseum.cn/zp/zpml/csp/202012/t20201216_248516.shtml)与[《南宋院画录》卷四](https://ctext.org/wiki.pl?chapter=949169&if=en&remap=gb) | 将领与侍从的形象及层级关系 | 帅帐内主将与外围亲卫。不能由肖像画推导具体营帐形制；甲胄、人数、帐篷均为游戏造型 |

## 画面构成

- 远景：起伏山坡、树林、寨墙与望楼。烟柱沿风向偏移。
- 中景：弯曲且宽窄变化的河道、浅滩、芦苇、木桥、舟船。
- 近景：军阵、可检阅的将帐与地图桌、帆布褶皱、绳索、桩钉、辎重、粮草。
- 战火：六处两翼残骸燃烧，含动态火舌、烟粒、余烬；中央保持能辨认部队与落点。
- 地面：约21万片细草，原生高低地形，草土混合表面。90处踩踏空地直接写入地形颜色，提示仅在地面淡显，不设置实体棋盘方块。

## 部队设计

| 棋型 | 当前编成 | 轮廓重点 |
| --- | --- | --- |
| 兵/卒 | 36人，12盾兵与24枪手 | 六列军阵、盾墙和枪林 |
| 马 | 12名骑兵与12匹披甲马 | 四列三排、马具与骑手 |
| 帅/将 | 大军帐、主将、8名亲卫、双旗 | 敞开帐门、舆图桌、灯笼、护卫 |
| 士/仕 | 小军帐、8名亲卫 | 缩小营帐和帐外守军 |
| 砲 | 2具牵引投石机、12名操作兵 | 木架、投臂、操作队 |
| 车 | 2辆战车、2名御手、12名护兵 | 辐条轮与车队 |
| 相/象 | 2头象形战兽、4名卫士 | 沿用棋种象征；不属于宋军常规编制复原 |

上述人数是视觉编成，不声称是宋代正式编制。所有成员共同代表一个棋子，没有独立血量。全局共594个顶层成员对象，其中象、投石机、战车等也计入对象数，因此594不等于士兵人数。

选中部队略微浮起；指向合法落点时显示金色方向箭头。普通移动升起、行进、落地；吃子有接近、交锋、溃退与占位，投石机额外抛射石弹。帐营整体移动是为棋子调遣服务的表现手法，不模拟现实拆帐过程。

## Ink Studio 的实际接入

上游：[siliconjungle/shapeshift-labs-ink-studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio)，固定修订 `6e3d319ca8f7ddd90959fb5875eab384d961f0dc`，MIT许可。

1. `tools/bake-ink.cjs` 与 `tools/bake-ink-extended.cjs` 使用上游真实的 `makeBuilder`、`makeSculpt`、`K.sculpt`、`K.grow.rock`、`S.tree`、`S.rock`、`S.ball`、`S.box`、`S.lathe`、`S.join` 与 `S.bake`，烘焙18种原创资产（`oak`、`willow`、`shrub`、`stone`、`grain`、`hay`、`bamboo`、`pine`、`maple`、`lotus`、`reed`、`log`、`cairn`、`cliff`、`stele`、`beacon`、`brush`、`crate`）。
2. `assets/ink-*.bin` 保留原始16浮点的splat布局和协方差，清单包含各资产点数与上游修订。
3. `ink.js` 变换协方差并投影为屏幕椭圆，同时支持静态/风动/水波浮沉/自发光地形splat（`makeInkLandscape`）与河谷薄雾、飘叶、余烬大气粒子层（`makeInkAtmosphere`）。
4. `vendor/ink-studio/airflow.js` 与 `vendor/ink-studio/ripple-field.js` 是上游实际源码，仅添加ES模块导出；树冠、竹林、芦苇、飘叶、烟火使用 `Airflow` 风场公式，河道水面使用 `RippleField` 行波内核响应船只、桥桩、礁石与交战冲击。
5. 静态树林、竹林、崖石、莲叶、芦苇、界碑、烽燧等共有百余万个splats；人物仍为可动画的实例化网格。没有将概念图贴到屏幕后充当三维场景。

复现烘焙：克隆上游、检出上述修订，在本项目目录运行 `node tools/bake-ink.cjs <上游目录>`。运行游戏只需已提交的资产，不需要下载整套Ink Studio或运行Node构建。上游许可见 `vendor/ink-studio/LICENSE`；不能用本项目的非商业许可取消上游MIT授权。

## 原创图像与当前限制

[战场与兵种设定图](./art/river-frontier-concept.png)由内置imagegen生成，是设计目标图，**不是游戏截图**。[地表材质](./assets/grass-albedo.png)同样由内置工具生成，实际混合到三维地形中。完整提示词见[图像提示记录](./art/PROMPTS.md)。未下载或复用博物馆图片、Evensong资产或其他游戏模型。

当前是可运行的程序化军阵与像素splat混合风格。人物有甲片、兵器与关节动画，但仍有重复脸型与造型，帐篷、村屋也使用程序模型；尚未达到概念图或AAA写实资产的精度。树林使用烘焙照明，不接收网格的实时投影。移动端保留触屏操作与完整画面，但性能验证不等于真实手机硬件测试。
