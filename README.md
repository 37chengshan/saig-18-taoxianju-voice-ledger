# 陶仙居语音账本

[打开账本](https://taoxianju.citygenius.top/?tab=ledger) · [15 条记账示例](fixtures/voice_cases_15.json)

## 语音记账

店主对着手机说“卖了十碗招牌鱼籽炸酱面，进货买面粉花了一百二十元”。浏览器将语音转成文字，账本分别列出收入和支出，店主可修改后确认入账。转写文本样例中，15 条的金额和收支方向都与预期一致。现场可口述 10 句，目标是至少 9 句记录正确。

## 日报和周报

按每碗 18 元计算，这笔销售收入 180 元，扣除面粉支出后净收入 60 元。日报按天汇总，周报统计所选日期及前 6 天。账目按店主账户分开保存。

## 次日备料

示例账本含 30 天模拟流水。系统根据近期销量和每碗用料估算需求，再按天气、周末客流和剩余库存调整采购量。选择明天天气后，可逐项查看建议理由并复制采购单。

## 操作截图

[收支总览](docs/screenshots/01.png) · [语音拆账](docs/screenshots/02.png) · [账户切换](docs/screenshots/03.png) · [备料建议](docs/screenshots/04.png) · [手机账本](docs/screenshots/05.png)

## 本地运行

使用 Python 3.12，在仓库根目录执行：

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
bash start.sh
```

打开[本地页面](http://127.0.0.1:4191/?tab=ledger)。运行单元测试用 `pytest`，检查代码用 `ruff check .`。

[架构图](docs/architecture.png) · [网页](web/) · [接口](server/) · [业务规则](engine/) · [测试](tests/)
