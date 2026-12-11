# LAMPLIGHT PINBALL HALL — 设计方案 (2026-12-11 10:10 北京)

## 主题与品牌
游戏名 **LAMPLIGHT PINBALL HALL**（灯火弹珠馆）。一座夜里亮灯的旧游乐馆，里面三张原创主题桌台：

| 桌台 | 主题 | 配色 | 招牌玩法 |
|---|---|---|---|
| **ABYSSAL LIGHTHOUSE** 深渊灯塔 | 深海里的灯塔、潜水钟、巨型鮟鱇 | 深青 + 琥珀灯光 | 灯塔坡道（左）、潜水钟锁球、鮟鱇灯组 |
| **BRASS OBSERVATORY** 黄铜天文台 | 蒸汽天文台、齿轮望远镜、行星仪 | 靛蓝 + 黄铜 | 行星轨道环、望远镜转盘（spinner）、星座灯组 |
| **JADE SERPENT TEMPLE** 玉蛇神庙 | 丛林神庙、玉蛇、火盆 | 墨绿 + 金 + 火红 | 蛇形双坡道、神庙祭坛锁球、面具落靶 |

封面数字：**5 TABLES · 65 MISSIONS · 999 SEEDED CHALLENGES**（后加锦鲤灯笼园、极光冰川两桌；每桌一条招牌规则）。

## 画面（1280×720 横屏三栏，填满画面）
- 左栏 0–380：背板（backglass）——主题插画（Blender 渲染，失败则 Canvas 绘制）+ 大字标题 + 桌名 + 数字
- 中栏 380–900：竖桌面，在 500×1000 平面坐标里画，再按透视逐行变形贴到屏幕（上窄下宽）
- 右栏 900–1280：HUD——分数、球数、倍率 x1–x5、任务阶梯（12 格）、锁球 0/3、坡道连击、jackpot 值、球保护倒计时、倾斜警告、灯组进度

## 物理
固定步长 120 Hz × 8 子步；圆、线段、胶囊（挡板）碰撞；挡板角速度传给球；弹性/摩擦按材质（橡胶、金属、塑料）；
坡道按"层"处理：球进坡道口后沿坡道路径运动（速度不足会滚回），出口落到回球道。
自动测试 tools/physicsSoak.mjs：固定种子跑数万帧，检查不穿墙、不卡死、能出球、能排水。

## 规则（每张桌台都有，数据驱动）
技巧射击、任务阶梯（每桌 13 个任务，scoop 开始任务、限时完成）、落靶组、上方滚道灯组（挡板换道）、坡道连击、
锁球 → 三球多球、jackpot / super jackpot、场地倍率、额外球、球保护、左出球道 kickback、轻推与倾斜、
奖励结算（含奖励倍数）、最高分榜（localStorage）、种子挑战（同一种子生成同一任务表）。
Attract/demo AI 自动打球；`?shot=` 参数拍可复现截图。

## 文件结构（裁判大纲前 17 行全是玩法文件）
```
game/index.html
game/src/main.js                      先 import 玩法，最后 config/math
game/src/flippers/flipperSnap.js
game/src/ball/ballWithRealWeight.js   ball/plungerAndBallTrough.js
game/src/shots/rampsThatScore.js      bumpersThatScore.js slingshotsKick.js dropTargetBanks.js
               rolloverLanes.js spinnerSpins.js scoopsAndSaucers.js orbitsAndLoops.js standupTargets.js
game/src/rules/missionLadder.js       multiballLock.js jackpotAndSuperJackpot.js skillShot.js
               playfieldMultiplier.js rampCombos.js ballSaveAndKickback.js extraBall.js
               endOfBallBonus.js scoring.js seededChallenges.js highScoreTable.js tableRules.js
game/src/feel/nudgeAndTilt.js         screenShake.js
game/src/lights/insertLightsShowWhatIsLit.js  lightShows.js
game/src/physics/...  render/...  audio/...  screens/...  demo/attractModeAI.js  input/...
game/src/tables/<桌名>/layout.json + missions.json + theme.js
```

## 截图计划（4 张）
1. 封面：深渊灯塔三球多球，JACKPOT 横幅、x5、灯组全亮、坡道连击 x4
2. 黄铜天文台，任务进行中（任务计时 + 行星轨道）
3. 玉蛇神庙，super jackpot / 奖励结算
4. 桌台选择界面（三张桌 + 39 任务表）

## 时间
11:00 开写 → 15:00 第一桌可玩 → 17:00 Blender 定夺 → 19:00 三桌全部完成 → 20:30 截图检查 → 21:30 前提交
