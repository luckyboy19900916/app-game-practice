# 汀岸晚班车 M8 · 12秒真实电影候选
艺术合同与冻结来源：M7生产宽景（源码 wide_production.js SHA ed3b3bc4145b1d3379953c7258cd48359f4ca36d9c12bff1081a4bc52cec0e03），M7b实际近水湿叶（脚本 near_M7b_production.py SHA e51ef1c47a3ccc59427359363dd6b5a7fc9c131d360361483e607862b86110f9），M4同一时间线/原背景/灯光/双局部坐标光材保持。
## 运行
Node + @napi-rs/canvas、Python numpy/scipy/Pillow、FFmpeg。解压后执行：

    mkdir -p qa/wide-frames qa/near-frames
    node m8_wide.cjs 780 state
    python3 m8_near.py
    node m8_wide.cjs 780 range=0:24
    node m8_wide.cjs 780 range=24:48
    node m8_wide.cjs 780 range=48:72
    node m8_wide.cjs 780 range=72:96
    node m8_wide.cjs 780 range=96:120
    node m8_wide.cjs 780 range=120:144
    node m8_wide.cjs 780 range=240:264
    node m8_wide.cjs 780 range=264:288
    python3 compose_m8.py

每个范围可并行使用、实际从初始世界时间积分至自身范围。逐帧完整世界SHA必须等同于连续0至12秒的唯一 canonical 记录；因此渲染不播放截屏、不重生状态、不消费先前MP4，切镜也不暂停不可见宽世界。M7b局部近景从6秒起真实运行到全片末时，6–10可见，10–12使用实际叶网格映射（在原水域裁切，画外不删除），与宽景928身份独立。影像由新出的实际帧统一编码，无音轨。
输出 qa/M8-production-780.mp4、qa/M8-production-390.mp4（同原生780渲染Lanczos缩放）、各288帧24fps 12秒；qa/M8-world-witness.json 是实际状态与构图证据。M4桥段为数字重框、两镜独立美术的同一叙事风阵，不冒称单一统一3D真实相机。本次离线完整影片非Web端口或iPhone实体测试，未经用户认可不再扩展；不承诺十分或超越原版。
