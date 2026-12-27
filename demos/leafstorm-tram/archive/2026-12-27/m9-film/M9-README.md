# 汀岸晚班车 M9｜12 秒动态摄影候选（非实时网页）
本版接续用户对 M8 落叶“不自然”的重新验收。0–4s 以经过两次独立运动审片的 M9b 宽景为准：实际相连枝梢先动，关键两枚不同方向和形态，一枚下掠，一枚切侧风后翻展。下面是原湿路和局部擦过，未重用整群漂起的路叶。4–6s 从同一持续世界数字重框至近岸；6–10s 真实右岸 C2 枝叶脱落、入水后随水漂移；10–12s 映回原水域同一湿叶。水面的光学响应只改变现有反射对局部波面朝向和表面粗糙度的敏感度；几何、叶姿态、冲量、镜头、灯位不改。没有画圆或为触水加一个特效层，也没有直接拷贝旧 MP4/帧。
- 松动的真实宽景属于 202 个不重生身份。有少量原枝叉上的独立叶以三级距离合成；19枚远端剪影直接取自原树与邻近天空（其中不必都解释成植物学上的单叶），部分在风中始终附着。有限的路面积叶擦动，绝大多数原背景湿叶粘在路上，不作全画面逐叶模拟。近水那一枚是独立镜位和独立场景坐标，不声称同一枚宽景叶跨切，也不声称真正的全3D推轨。
- 真实介质：程序驱动的 12s / 288帧 / 24fps 780×440 原生合成；同帧换采样390×220。无音轨。视频不是 iPhone 性能测试、网页移植、与未持有的原版定量比较或十分承诺。
- 脚本/资产：wide-b.js 是冻结、经独立美术通过的开场；full.cjs 守住其哈希，仅将 M8 既有近水网格映射接回末段；art 的 optics.py 为近水光学 C，以 SHA 确保只在冻结基线上工作。真实背景、前景遮罩、树枝、湿叶、灯和车源在 base/source。原 M8 源 SHA256 8439ef97824481310871ec7d9461ff09e362279063a2909cd690a0d303ac8402。
## 在解压目录从零运行
依赖：Node.js、@napi-rs/canvas，Python 3 + NumPy/SciPy/Pillow，ffmpeg/ffprobe。所有命令只写 output-final；可用 --geometry 或 range 独立审视轨迹节省渲染时间。完整脚本不发起外部请求，不需要 API key。
```sh
node full.cjs state range=0:288
OPENBLAS_NUM_THREADS=1 python3 near-full.py --geometry
node full.cjs range=0:96
node full.cjs range=96:144
node full.cjs range=240:288
OPENBLAS_NUM_THREADS=1 python3 near-full.py --frames 144:192
OPENBLAS_NUM_THREADS=1 python3 near-full.py --frames 192:240
python3 compose.py
```
- 可并行渲染可见范围，但不得在完整世界摘要、近景身份数据就绪前预渲。重新复核序列：在新目录执行 `node wide-b.js range=0:96`，然后 `python3 compose.py` 会把全片开头96帧逐个与通过的宽景原始PNG比较。
- `output-final/M9-world-witness.json` 逐帧记录实际完整状态摘要、车辆深度、进入水的网格顶点、光压对照、首96图像摘要和回宽景同一枚湿叶。源码不附任何输入/输出影片或帧组。
