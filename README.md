<p align="center"><img src="docs/icon.svg" width="64" alt=""></p>
<h1 align="center">陶仙居语音账本</h1>

收摊时说出今天卖了几碗面、进了多少货，核对收支后就能看明天要备哪些料。

[▶ 在线体验](https://taoxianju.citygenius.top/?tab=ledger) · [🏠 数命平台总站](https://hub.citygenius.top/) · 演示视频：待补

## 对照赛题

### #18 · 要做什么

| 要求 | 实现方式 | 状态 |
| --- | --- | :---: |
| 店主用语音说当天卖了什么、进了什么货 | 浏览器语音识别把口述转成文字，可修改或直接键入；服务端拆分销售和进货。 | ✅ |
| 自动记账、出日报和周报 | 确认写入后按日期汇总收入、支出和净额，周报覆盖目标日及此前 6 天。 | ✅ |
| 按销量和天气给第二天备料建议 | 按有销售记录的日均销量和菜品用料表换算原料，叠加所选天气及周末因素。 | ✅ |

### 验收标准

| 标准 | 分值 | 实测证据 |
| --- | ---: | --- |
| 10 句语音记账准确 ≥9 句 | 40 | `python tests/test_acceptance.py --only 18`：15/15 条转写文本的金额和方向正确。⚠️ 未测 10 条真实录音。 |
| 日报周报正确 | 25 | 样例收入 180 元，支出 120 元，净额 60 元；周收入等于 7 天收入之和。 |
| 备料建议说得出理由 | 20 | 测试比较降温周末和小雨工作日，至少 5 项建议均含理由和库存提示。 |
| 说明完整 | 15 | 测试包含 30 天模拟流水、不同店主隔离与跨账户删除拦截。 |

### 试记一笔

登录演示店主账户，说「今天卖了 10 碗招牌鱼籽炸酱面，进货买面粉花了 120 元」。核对两条明细后入账，再切换明日天气，查看采购单。浏览器不支持麦克风时可直接输入这句话。

## 架构

![陶仙居语音账本架构图](docs/architecture.png)

- 前端：`web/app.js` 调用浏览器的 `SpeechRecognition` 或 `webkitSpeechRecognition`，没有绑定特定语音模型。
- 后端：FastAPI 的 `/api/bookkeeping/voice` 接收文本，`engine/voice_bookkeeping.py` 解析、汇总并计算备料。
- 存储：SQLite 文件 `data/taoxianju.db`，账目归属由服务端身份确定。
- 模型：共用服务可用 OpenDesign 的 `deepseek-v4.1-flash-eco` 写点餐推荐；本页算账和备料使用本地规则。

[下载交互架构图](docs/architecture.html)（保存后用浏览器打开）

## 快速开始

使用 Python 3.12，在仓库根目录执行：

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python tests/test_acceptance.py --only 18
bash start.sh
```

打开 [本地工作台](http://127.0.0.1:4191/?tab=ledger)。端口可用 `PORT` 调整。

配置项见 [.env.example](.env.example)。可在运行脚本前设置 `HOST`、`PORT`、`OPENDESIGN_API_KEY`、`OPENDESIGN_BASE_URL`、`SAIG_OFFLINE`。不配置在线模型也能运行门店业务。

## 目录结构

<details>
<summary>展开两层源码目录（省略依赖、缓存和构建产物）</summary>

```text
.
├── .env.example
├── .gitignore
├── README.md
├── docs/
│   ├── architecture.html
│   ├── architecture.png
│   └── icon.svg
├── engine/
│   ├── __init__.py
│   ├── db.py
│   ├── membership.py
│   ├── ordering_agent.py
│   └── voice_bookkeeping.py
├── env.example
├── fixtures/
│   └── voice_cases_15.json
├── hub-plugin/
│   └── agents/
├── requirements.txt
├── server/
│   └── app.py
├── shared/
│   └── taoxianju.schema.json
├── start.sh
├── tests/
│   └── test_acceptance.py
└── web/
    ├── app.js
    ├── index.html
    ├── photos/
    └── styles.css
```

</details>

## 合规与红线

- **账目数据只存在店主自己的账户**：记账、报表、备料和删除均检查 `X-Owner-Token`，按 `owner_id` 读写。测试中另一账户查不到收入、不能删除该笔流水。浏览器转写服务由设备决定。

## 截图

当前仓库未收录演示截图。可按上面的步骤在本地工作台复现。
