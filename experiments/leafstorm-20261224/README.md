# 汀岸晚班车的可复跑实验

各版独立验证一种表现方法。代码和输入素材入库，生成的打包文件、帧缓存与评审截图留在本地。以下命令从本目录执行。

## F · 落叶触水

在 `demos/leafstorm-tram-f` 运行 `python3 build.py`，打开生成的 `index.html`。暂停并拖动时间，跟踪一片叶子从树梢脱落到水面产生波纹。使用项目自有的夜景、船、电车、叶片和中性水纹，画面无音轨。

## G12 · 树枝、风与遮挡

运行 `python3 -m http.server 8788 --bind 127.0.0.1`，访问 [G12](http://127.0.0.1:8788/demos/leafstorm-tram-g12/)。调整风力后重新播放，观察低枝和落叶的相对位置。Three.js 的 MIT 许可见 [LICENSE](demos/leafstorm-tram-g12/vendor/LICENSE)。

在 `demos/leafstorm-tram-g12` 下执行以下命令。导出使用 Node，几何探针需要 Pillow。

```sh
python3 qa/g12-cpu/export_g12.py
python3 qa/g12-cpu/hero_visibility_probe.py
```

导出覆盖 0 至 3.5 秒，共 106 帧、666 片叶子。几何探针只估计遮挡，不能替代实际画面验收。Blender 脚本可单独读取导出的状态。

## 其他方法

[H2](demos/leafstorm-tram-h2/README.md) 对照叶片尺度和车旁流量。[I1](demos/leafstorm-tram-i1/README.md) 使用独立三维几何与 CPU 渲染。
