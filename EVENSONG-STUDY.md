# Evensong 制作方式与本项目重构

核验日期：2026-11-17。直接查看运行页面及其公开下发的 JavaScript；没有取得作者的完整开发仓库，也无法凭页面确认它由哪个 AI 模型完成、耗时多久。以下把可验证实现和本项目的设计取舍分开。

## 从实际源码确认的实现

| 层 | Evensong 的做法 | 一手证据 |
| --- | --- | --- |
| 入口与调度 | 原生 ES 模块、Three.js；Game 组装模块；固定步长逻辑与逐帧渲染分开 | [入口](https://evensong-phi.vercel.app/src/main.js)、[Game](https://evensong-phi.vercel.app/src/game.js) |
| 建筑场景 | 源码说明用 Blender 脚本建模，导出 bay、east、organ、west、props、statues 等 GLB 模块，再在浏览器拼装 | [arena.js](https://evensong-phi.vercel.app/src/world/arena.js) |
| 角色 | 独立角色 GLB、动画片段 GLB、运动 GLB；输入、战斗、角色和镜头独立组织 | [player.js](https://evensong-phi.vercel.app/src/chars/player.js)、[Game](https://evensong-phi.vercel.app/src/game.js) |
| 光照与画质 | 环境、灯光、材质、后期分层；质量预设控制分辨率、阴影、AO、光束及 bloom 等成本 | [renderer.js](https://evensong-phi.vercel.app/src/gfx/renderer.js) |
| 水 | 镜面反射、涟漪和水面着色独立实现；渲染钩子在场景绘制前更新反射 | [water.js](https://evensong-phi.vercel.app/src/gfx/water.js) |
| 演出 | 标题、开场、战斗、阶段转换、胜利等状态，电影镜头与游玩镜头分开 | [Game](https://evensong-phi.vercel.app/src/game.js) |

交叉核对：Three.js 的 [glTF 加载文档](https://threejs.org/docs/#GLTFLoader)、[动画系统](https://threejs.org/manual/en/animation-system.html)描述了上述模型与动画工作流；[MDN WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API)说明浏览器通过 GPU 绘制三维图形的基础。官方文档可核实技术机制，不能独立证明这个作品的作者、AI 型号或生产过程。这些未知项不作推断。

## 对象棋的具体应用

Evensong 的主要启发是把场景、资产、材质、光照、镜头和反馈一起设计。它是第三人称动作游戏，追尾镜头与强烈战斗后期不直接适合需要看清 90 个棋位的象棋。

本版用原创程序几何重建宋风微缩地形：地形网格有真实高度，河道有水面，背景山峦、城墙、楼阁、瓦屋、桥梁、船坞、田垄和林木均为立体网格。建筑表面使用程序生成的颗粒与砖缝纹理。没有复用 Evensong 的模型、贴图、音乐或源码。

- `world.js`：确定性地形与景观、实例化批次、河面动画、90 个石坪棋位。
- `models.js`：七类兵种微缩模型，按材质合并几何，降低细节带来的绘制调用数。
- `scene.js`：透视镜头、OrbitControls 环视缩放、方向光阴影、雾、色调映射、实体射线拾取与行棋动画。
- `rules.js` / `ai.js`：继续使用独立规则与 Worker 对手；地形不改变规则。
- 棋位是贴地铺石，九宫为方形铺地，河岸为不同材质的渡口石坪；合法落点只改变原地材质，不绘制浮点或悬浮环。

## 当前边界

这是完整三维的风格化场景，不宣称达到 Evensong 的写实资产精度。水面采用顶点波动与材质高光，没有它的镜面反射系统；氛围使用距离雾，没有体积光或 AO 后期。棋子是原创程序造型，未使用 Blender 骨骼角色或动作捕捉。真人联网和正式比赛长将、长捉规则仍未实现。
