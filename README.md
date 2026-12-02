# 新年倒计时 · 生日祝福

Vue 3 + Vite 实现的跨年倒计时与生日祝福页面，支持烟花、弹幕、姓名分享与 GSAP 动画。

| 页面             | 地址                                                      |
| ---------------- | --------------------------------------------------------- |
| 跨年倒计时       | https://komorebi94.github.io/myTools/                     |
| 生日祝福         | https://komorebi94.github.io/myTools/birthday             |
| 健身存钱罐       | https://komorebi94.github.io/myTools/fitness              |
| LUJX 训练计划    | https://komorebi94.github.io/myTools/lujx                 |
| 复利收益计算     | https://komorebi94.github.io/myTools/return               |
| 租房买房比较     | https://komorebi94.github.io/myTools/housing              |
| 卖房还是继续持有 | https://komorebi94.github.io/myTools/housing/sell-or-hold |

## 快速开始

```bash
npm install
npm run dev
```

本地访问：

- 跨年：http://localhost:5173/
- 生日：http://localhost:5173/birthday
- 健身存钱罐：http://localhost:5173/fitness
- LUJX 训练：http://localhost:5173/lujx
- 复利收益：http://localhost:5173/return
- 租房买房比较：http://localhost:5173/housing
- 已购房卖出与持有测算：http://localhost:5173/housing/sell-or-hold

生产构建与本地预览：

```bash
npm run build
npm run preview
```

质量检查：

```bash
npm run lint
npm test
```

## 部署到 GitHub Pages

本仓库已配置 [GitHub Actions](.github/workflows/deploy.yml)，推送到 **`main`** 分支后会自动构建并发布（远程已统一使用 `main`，不再使用 `master`）。

### 首次启用（只需做一次）

1. 将代码推送到 GitHub 仓库（例如 `Komorebi94/myTools`）。
2. 打开仓库 **Settings → Pages**。
3. **Build and deployment → Source** 选择 **GitHub Actions**。
4. 等待 Actions 工作流 `Deploy to GitHub Pages` 跑绿。
5. 访问：**https://\<你的用户名\>.github.io/myTools/**

### 日常发布

```bash
git add .
git commit -m "your message"
git push origin main
```

推送后可在 **Actions** 页查看 **Deploy to GitHub Pages** 工作流（含 `build` + `deploy` 两个 job）；约 1–2 分钟后站点更新。

### 子路径说明（重要）

GitHub 项目页地址为 `https://<user>.github.io/<仓库名>/`，构建时必须设置：

```bash
VITE_BASE=/myTools/
```

- CI / Deploy 工作流里已写死上述变量，**推送即可**，无需本地再配。
- 若仓库名变更，请同时修改：
    - `.github/workflows/deploy.yml` 中的 `VITE_BASE`
    - `.env.example` 中的 `VITE_BASE` 示例

### 本地模拟 GitHub Pages 构建

```bash
# 复制环境变量示例（仓库名一致时可直接用）
cp .env.example .env

# 确保 .env 含：VITE_BASE=/myTools/
npm run build
npm run preview
```

预览地址一般为 http://localhost:4173/myTools/

### 部署到自己的域名（可选）

若使用自定义域名并部署在站点根路径，构建时设 `VITE_BASE=/`，并在 `public/` 下添加 `CNAME` 文件；Pages 设置里填写自定义域名。详见 [GitHub Pages 文档](https://docs.github.com/zh/pages)。

### 部署后黑屏？

1. 确认访问地址带仓库名：`https://<用户名>.github.io/myTools/`（不是站点根 `/`）。
2. 必须使用 **Deploy to GitHub Pages** 工作流（带 `VITE_BASE=/myTools/`），不要只跑 CI。
3. 强刷缓存（Ctrl+Shift+R）或无痕窗口；Network 里应能看到主 JS 请求成功且页面有倒计时 DOM。

### Fork 后部署

1. Fork 本仓库到你账号下。
2. 若仓库名变化，按上一节修改 `VITE_BASE` 与工作流。
3. 在 Fork 仓库中同样启用 **Pages → GitHub Actions**。
4. 你的地址为：`https://<你的用户名>.github.io/<仓库名>/`

## 页面说明

### 跨年倒计时 `/`

| 参数                     | 说明                       |
| ------------------------ | -------------------------- |
| `onlyShowFireWorks=true` | 仅展示烟花，不显示倒计时   |
| `testEffect=true`        | 15 秒测试倒计时            |
| `target`                 | 自定义目标时间（ISO 8601） |
| `messages`               | 自定义弹幕，逗号分隔       |
| `name`                   | 姓名，显示在祝福语与弹幕中 |

| 场景       | 链接                                                              |
| ---------- | ----------------------------------------------------------------- |
| 首页       | `https://komorebi94.github.io/myTools/`                           |
| 测试倒计时 | `https://komorebi94.github.io/myTools/?testEffect=true`           |
| 带姓名     | `https://komorebi94.github.io/myTools/?name=小明&testEffect=true` |

### 生日祝福 `/birthday`

霓虹渐变标题、飘气球、点燃蜡烛、粉金烟花、彩纸、弹幕与背景音乐（点燃蜡烛后播放，右下角可开关）。

| 参数          | 说明                            |
| ------------- | ------------------------------- |
| `name`        | 寿星姓名（标题与弹幕个性化）    |
| `age`         | 年龄（1–119），显示在祝福语中   |
| `messages`    | 自定义弹幕，逗号分隔            |
| `auto=false`  | 关闭进入页面约 1.4 秒后自动庆祝 |
| `music=false` | 关闭背景音乐与右下角音乐按钮    |

| 场景      | 链接                                                             |
| --------- | ---------------------------------------------------------------- |
| 生日页    | `https://komorebi94.github.io/myTools/birthday`                  |
| 带姓名    | `https://komorebi94.github.io/myTools/birthday?name=小红`        |
| 姓名+年龄 | `https://komorebi94.github.io/myTools/birthday?name=小红&age=18` |
| 手动庆祝  | `?auto=false`，进入后点「点燃蜡烛」                              |

右上角悬停 **分享链接** 可复制带 `name` 的当前页链接。两页通过地址路径区分（`/` 与 `/birthday`）。

### 健身存钱罐 `/fitness`

虚拟激励金 + 周期化自重训练打卡。支持 `?day=N` 预览第 N 课次计划（不写库）。

| 功能 | 说明                                     |
| ---- | ---------------------------------------- |
| 打卡 | 完成 / 未达标 / 缺席，影响余额与连续天数 |
| 台账 | 记录与兑换                               |
| 设置 | 规则说明、JSON 导出/导入、重置           |

### LUJX 训练计划 `/lujx`

四阶段自重进阶计划（周一二四六练），本地打卡与日历记录。

| 参数      | 说明                          |
| --------- | ----------------------------- |
| `tab`     | `today` / `plan` / `records`  |
| `mockDay` | 预览第 N 天计划（不写入打卡） |

「训练记录」页支持 JSON 备份导出/导入。数据仅存本机 `localStorage`。

### 复利收益计算 `/return`

按年复利估算终值：终值 = 初始资金 × (1 + 年收益率)^年数。输入单位为万、%、年；年收益率范围 -50%～50%；结果保留 1 位小数。不含追加投入与税费。

### 租房买房比较 `/housing`

用同一笔存款比较租房和买房的期末净资产，并反解房价跌到哪里两边打平。输入保存在本机 `localStorage`，不会上传。

默认示例按居住 7 年、房屋总价 55 万元、首付 100% 测算。装修费用为 2 万元，每月持有成本为 100 元，租房月租为 1600 元。贷款年利率预填 2.6%，全款时房贷利息为零。理财年化收益率为 1.5%，房价年涨跌为 0%。点「恢复示例」可回到这组数字。

### 卖房还是继续持有 `/housing/sell-or-hold`

比较「现在卖房后租住」与「保留房屋继续自住」在同一年末的净资产。转租方案从今天卖房的净回款开始，逐月扣除租金及相关费用，期末收回押金。自住方案逐月扣除月供和持有费用，期末净资产等于资金余额加上房屋净值（当时市值减去剩余贷款）。房价滑块表示整个比较期相对今天的累计涨跌。参数独立保存在本机。电脑访问时加上 `?preview=mobile` 可查看手机布局。

默认按市价 75 万元、剩余房贷 60 万元测算 7 年。贷款剩余 200 期，年利率 2.6%，等额本息。首年月租 2150 元，此后每年上涨 1%。每月持有成本 249 元，现在卖房费率为 3%，提前结清费为 0。点「恢复示例」可重新载入这组参数。

剩余房贷可填写银行账单余额，也可从买入总价中减去首付及累计已还本金。补填已付利息后可查看累计还款总额。结果页列出下期月供的本金和利息。可选的组合贷、主贷调息与提前还本会更新逐月还款计划。

现在卖房的中介费、税费等可按总费率估算，也可按报价分项录入。租房佣金和押金单独计算，额外收支可一次性、按月或按年录入。默认比较住房相关净资产。勾选「计入家庭现金和每月结余」后，两种方案均纳入今天已有的可用资金及支付住房费用前的每月结余，同时可查看期间的资金缺口。

环境变量见 [.env.example](.env.example)（`VITE_DEFAULT_TARGET`、`VITE_BASE`）。

生日页背景音乐来自 [Mixkit](https://mixkit.co/) 免版税曲库（`public/audio/happy-birthday.mp3`），可替换为自有音频文件。

## 项目结构

```
.github/workflows/   # CI 与 GitHub Pages 部署
public/              # 静态资源、manifest
src/
├── components/      # Barrage、CountdownDisplay、ShareButton 等
├── composables/     # 倒计时、烟花、路由参数等 hooks
├── constants/
├── styles/
├── utils/
└── views/
    ├── HappyNewYear/
    ├── Birthday/
    ├── FitnessDiscipline/
    ├── LujxPlan/
    ├── ReturnCalculator/
    └── HousingCompare/
```

## 多端适配

| 设备 | 断点       | 特性                                           |
| ---- | ---------- | ---------------------------------------------- |
| 手机 | &lt; 768px | 卡片倒计时、较少烟花粒子、轻触放烟花、震动反馈 |
| 平板 | 768–1023px | 中等字号与弹幕密度                             |
| 桌面 | ≥ 1024px   | 固定根字号、鼠标点击/移动触发烟花              |

其他：`100dvh`、safe-area、最后 10 秒全屏倒数、减弱动效降级、标签页重新可见时校准倒计时、Web App Manifest 支持添加到主屏幕。

## 说明

- 默认目标时间为下一个元旦 0 点（本地时区，`YYYY-01-01T00:00:00`，兼容 Safari）。
- 若打开页面时新年已过，会自动播放烟花、弹幕与「新年快乐」动画。

## License

MIT
