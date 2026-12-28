# 树冠、雪松与小镇的机制回归

从历史研究 e0c92aba 提取三组可独立复跑的模型与测试。树冠和小镇共享当前 beech-nest 的 Three.js。没有接入旧展厅、旧控件或旧音轨，原页面的资源检查随页面留在历史分支。

在仓库根目录执行以下命令，任一断言失败时停止。

```sh
for test in experiments/nest-wild/*/verify.mjs; do node "$test" || exit 1; done
```

- [树冠](beechlight-nest/verify.mjs) 检查叶片透射、遮挡后雾的边缘、暖光和翅膀相交。
- [雪松](paper-spruce/verify.mjs) 检查笔触和枝条稳定性、积雪插值上限与装饰物抛落。
- [小镇](nocturne-turntable/verify.mjs) 检查反射点、墙面补光、房屋升起次序和循环连续性。

这些断言覆盖几何、时序与数值行为，未验证实际着色器编译、帧率或最终画面。
