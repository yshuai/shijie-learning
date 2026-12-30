# 拾阶 1.13.0 · 高峰改造实验

[安卓安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.13.0/shijie-1.13.0-android.apk) · [Mac 家庭主机](https://github.com/yshuai/shijie-learning/releases/download/v1.13.0/shijie-1.13.0-family-mac.zip) · [离线网页](https://github.com/yshuai/shijie-learning/releases/download/v1.13.0/shijie-1.13.0-web.zip) · [微信开发包](https://github.com/yshuai/shijie-learning/releases/download/v1.13.0/shijie-1.13.0-wechat.zip) · [校验值](https://github.com/yshuai/shijie-learning/releases/download/v1.13.0/SHA256SUMS.txt)

[在线体验](https://yshuai.github.io/shijie-learning/#academy/town) · [打印风车塔工单](https://yshuai.github.io/shijie-learning/docs/windmill.pdf) · [操作和验收指南](https://github.com/yshuai/shijie-learning/blob/v1.13.0/docs/TOWN.md)

安卓或网页进入「溪湾镇 → 管网台」。新镇建议选示范小镇。两部手机和家庭主机请一起升级，微信开发包暂不提供管网编辑器。

1. 选「高峰 ×2」，每户的车数、用电和用水需求从 1 变成 2。首次切换记录原图，也可以点「记录改造前」。两人共享需求和基准，切换需求时两张图都按相同条件重新计算。「更新基准」会替换原图。
2. 一人选「测量」点线路，预测扩建能帮到哪些住户，再展开单格试算。另一人选择「扩建」点线路，或铺一条分流支线。每层有六个扩建名额，重复点可回收。扩建管容量，加固防灾。
3. 观察每户的改造前后读数。道路每步 1 分钟，每段超过 4 辆后每超一辆多等 2 分钟。普通电线上限 4 kW，水泵优先取 1 kW，再按 G1、G4、G7 分配。每段普通水管损失 2 加该段流量的千帕数，经过住户节点损失 1 kPa。出塔 100 kPa，入户至少 40 kPa。扩建使道路、电线容量翻倍，水管压降减半向上取整。
4. 每户按当时负担选路，随后按总负担结算。道路准时、水压达标的户数决定设施可用比例，足额供电每户得 1 镇币。高峰每项达标再加 1 镇币。模型用于学习，简化了实际交通、电路和水力计算。

家庭实验建议：沿电网第二行铺 B2 到 F2，比较 G7 的供电量。再试试只扩一格电线，为什么两种方法的效果不同？
