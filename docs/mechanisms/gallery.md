# 展厅与作品入口

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

先从选中的作品追踪到实际打开的目录。预览图、来源说明和可交互页面各有用途。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 展厅 | 由启动脚本提供本地静态资源。入口 HTML 和样式负责画廊布局，页面按钮由脚本接管。 | [serve.sh](../../serve.sh) · [index.html](../../index.html) · [gallery.css](../../gallery.css) |
| 选中与关闭 | `DEMOS` 记录作品和 slug。`renderGrid` 按筛选条件重绘，`openLightbox` 按 slug 定位，`closeModals` 收起浮层。 | [gallery.js](../../gallery.js) · [作品目录](../../demos) |
| 出处 | 核对各项目的 README 和 MODEL-LOG，再核对来源表。灵感链接不能证明第三方素材可再分发。 | [DEMO-SOURCES.md](../../DEMO-SOURCES.md) · [LICENSE](../../LICENSE) |

## 怎样核对

- [ ] 分别在全部和筛选结果中预览同一作品，核对标题、缩略图、说明和实际打开的目录一致。
- [ ] 关闭预览后换另一组筛选，用键盘找到新卡片。直接访问作品页时也要能独立进入。
