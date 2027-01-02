# 海上的大个子 · Godot V5 初见候选

[技术复审](../../docs/M5-BATCH-5.md) · [V4 基线](../2026-12-28/sea-giant-godot/) · [分级台账](../../docs/WORKS.md#native-sea-giant-godot)

正式评级仍为 M3。V5 改变了巨人的视线和掌向，也延后了提示。保留八步、四个章节、键盘与低动态选项。V4 的引擎工程和美术保留原样，构建时只替换场景入口与巨人的脚本引用。

## 从仓库根目录组装

使用 Node.js 24 和 Godot 4.8。在仓库外选择两个全新目录。离线试用包已完成这一步，直接在含 A、B 两个文件夹的解压目录运行下列四条 godot 命令。

```sh
node native-engine-checkpoints/sea-giant-v5/build.cjs ../sea-test/A --control
node native-engine-checkpoints/sea-giant-v5/build.cjs ../sea-test/B
cd ../sea-test
godot --headless --path A --import
godot --headless --path B --import
godot --headless --path A -- --verify
godot --headless --path B -- --verify
```

由组织者在自己的测试机运行下列其中一行。若 Godot 未配置在 PATH 中，用本机的引擎程序路径代替 godot。A 为带同一计时器的 V4，B 为 V5。每人使用新文件名，第二位换成 02，依次到 05。正式样本禁止加 `--auto`、`--capture` 或 `--verify`。

```sh
godot --path A --log-file user://A01.log -- --trial
godot --path B --log-file user://B01.log -- --trial
```

## 主持人记录

- 旧版和新版各找 5 名不同的首次体验者，固定设备、输入方式和窗口大小，交错安排两个版本。开始前说明只在本机记录阶段、操作方式、用时与结果。经本人同意再开始。不要收集姓名或录屏。
- 只说“请独立把故事玩到结束”。不要讲步骤、指方向、代操作，或让参与者看到本说明的下半部分。记录第一轮，未完成、求助、分章跳过和重新开始都要保留。口头帮助或跳章后的成功不计入首轮无帮助完成。
- 在 Godot 的项目用户数据目录中找相应的日志，只摘录 `TRIAL ` 行。完整引擎日志可能含机器路径，无需上传。日志记录从可操作到下一次有效输入的墙钟时间，含停在菜单中的时间。超过 5000 ms 的等待段记一次 `pause`。`hint` 表示 V5 的画面提示出现，不代表口头帮助。
- `start=0 run=1` 到 `end run=1 count=8 ... home=true` 是完整首轮的客观证据。结合现场记录确认首次、无口头帮助、无代操作。助理脚本与引擎注入事件一律排除。缺失记录写“未采集”，不得写成零次停顿。

| 版本与匿名编号 | 首次 | 设备与输入 | 超过 5 秒的阶段与时长 | 求助与口头帮助 | 第一轮返桩 | 备注 |
|---|---|---|---|---|---|---|
| A01–05、B01–05 每人一行 | 待记 | 待记 | 待记 | 待记 | 待记 | 待记 |

## 判定与回退

汇总两组的有效人数、独立完成数、停顿次数与所在阶段。重点检查第七阶段玩家会看向归途还是天上。新版至少 4/5 名初见者无口头帮助返桩后，再连同双评记录复核 M4。M5 另验画面、声音、操作和实机性能。可随时退回 A 或未插桩的 V4 目录，无需迁移存档。
