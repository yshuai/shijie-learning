# 拾阶 1.12.0 · 小镇管网台

[安卓安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.12.0/shijie-1.12.0-android.apk) · [Mac 家庭主机](https://github.com/yshuai/shijie-learning/releases/download/v1.12.0/shijie-1.12.0-family-mac.zip) · [离线网页](https://github.com/yshuai/shijie-learning/releases/download/v1.12.0/shijie-1.12.0-web.zip) · [微信开发包](https://github.com/yshuai/shijie-learning/releases/download/v1.12.0/shijie-1.12.0-wechat.zip) · [校验值](https://github.com/yshuai/shijie-learning/releases/download/v1.12.0/SHA256SUMS.txt)

[在线体验](https://yshuai.github.io/shijie-learning/#academy/town) · [打印风车塔工单](https://yshuai.github.io/shijie-learning/docs/windmill.pdf) · [操作和验收指南](https://github.com/yshuai/shijie-learning/blob/v1.12.0/docs/TOWN.md)

安卓或网页打开「溪湾镇 → 打开管网台」。首次选择空地自建或示范小镇，之后可以逐格拆改。旧镇在开启前沿用原有结算。家庭镇请先备份，更新 Mac 主机和两台安卓手机。微信开发包没有管网编辑器。

1. 一号修路，从 A4 工厂经 D4 货桥前往 G1、G4、G7。二号从 A1 给住户和 A7 水塔接电，再铺水管。三层线路独立，点格子施工，只认上下左右。两台手机可在不同格同时施工，同格冲突保留先到的操作。
2. 试着拆掉示范电网的 A2。为什么水管没破，三家却都停水？先从 A1 绕到 B1、B2、B3 再回到 A3，观察水泵和水流。修回 A2 后再拆 B2，看结果有何不同。
3. 模拟洪水、雷击或冻裂。点故障标签切换图层，选抢修再点红标。每层可加固三格。管网台会逐格模拟断线，计算损失的到户服务数。每第三单结算后，有可受损的在用线路时触发一次灾害。
4. 每通电一户增加 1 镇币。道路和供水分别按通达户数占三户的比例计算可用容量，向上取整，再以实际订单货量和场地面积为限。没有自建货桥或水塔时使用容量 1 的临时设施。

动画沿当前最短通路演示，发货时结算。模型简化了水压、交通拥堵和电力负载，线路铺设与抢修免费。
