# 原初点云匣 · 3D Gaussian Splatting（Original MIT Synthetic .splat + WebGL2）

[本仓技术复评 · 资产测试与模拟 WebGL](../../docs/PRACTICE.md#coastal-cairn-splat)

![原初点云匣 · 3D Gaussian Splatting 实机渲染预览](./preview.jpg)

零依赖纯 WebGL2 3D Gaussian Splatting 检视器与 100% 原创 MIT 合成 `.splat` 二进制资产（海湾石冢 16,300 个面片对齐建筑感高斯体），支持平滑与 Bayer 像素风渲染切换。

- **编号与定位**：`D12`（Wave 2 · 精选）
- **技术栈**：WebGL2 3DGS 光栅化 · 16,300 合成高斯体 · Python 生成脚本
- **许可证**：MIT（本目录源码、原创美术素材与合成音频均为 100% 原创 MIT；若含第三方本地依赖则在 `vendor/LICENSE` 单独保留）

## 来源与署名

- 灵感来源：X 平台 3DGS 网页展示启发；学术基准点云集非 MIT/CC0，故本仓使用自研 `generate_splat.py` 合成 100% 原创 MIT `.splat` 场景（诚实标注为程序合成资产）。
- 本仓库不包含任何第三方原帖视频、受限角色或原版对照截图；上方 `preview.jpg` 为本实现实机渲染画面。

## 本地运行与测试

在仓库根目录启动本地静态服务（支持 `.mjs` 与 `.splat` MIME）：

```bash
./serve.sh
# 浏览器打开 http://127.0.0.1:8788/demos/coastal-cairn-splat/index.html
```

运行自动化自检：

```bash
node demos/coastal-cairn-splat/tests/splat-core.test.mjs
node --experimental-vm-modules demos/coastal-cairn-splat/tests/viewer.test.mjs
```

## 交互说明

- 拖拽旋转轨道 · 滚轮缩放 · 切换柔和光栅 / Bayer 像素点云模式

## 核心机制与可复用做法

- 零第三方库 WebGL2 3D Gaussian Splatting 排序与协方差投影着色器
- 可复现的 MIT 合成 `.splat` 二进制生成器 `generate_splat.py`（521,600 B / 16,300 Gaussians）

## 实测验收与未证明边界

- **参数回退待核对**。2026-12-15 在 `f3e7d69` 上复跑核心测试为 9/9。本地工作区的 [parseQueryParams](splat-core.mjs) 在省略模式或传 `?mode=bad` 时都返回 `pixel`，[核心测试](tests/splat-core.test.mjs) 对非法值仍预期 `smooth`，结果 8/9。[查看器测试](tests/viewer.test.mjs) 单独执行通过。请分开判断默认值和非法值回退。
- **既有画面记录**。此前 Chrome 桌面与移动视口未见报错。本次只复跑 Node 检查，试用方法见[原初点云匣核对页](../../docs/mechanisms/coastal-cairn-splat.md)。
- **未证明边界**：所有验收均在桌面无头/实机 Chrome（含 4× CPU 限频与 390×844 移动视口模拟）下完成；**尚未**进行真实物理手机触屏/温控实测、人类盲测主观评分或系统级 VoiceOver 读屏实测。
