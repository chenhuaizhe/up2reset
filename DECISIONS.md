# 决策

## 2026-12-30 页脚打通既有竞品替代页（抓取深度 1）

### 改动前

英文首页、教程、FAQ、支持、隐私的 `<footer class="foot">` 没有 Stretchly / Time Out 入口。中文这 5 页同样没有。

两篇英文子页页脚只互链对方，没有 `/guide/`。两篇中文子页页脚只互链对方，没有 `/zh/guide/`。子页不自链。

`sitemap.xml` 已收录这 4 个 URL，且没有 `lastmod`。

### 改动后

14 个有页脚的中英文页面都补上对应语言的入口。锚文本沿用子页原来的互链，不另起一套：

- `/stretchly-cannot-be-opened/` 与 `/zh/stretchly-cannot-be-opened/`：`Stretchly Gatekeeper`
- `/time-out-requires-macos-26/` 与 `/zh/time-out-requires-macos-26/`：`Time Out / macOS 26`

子页仍不自链，只链另一篇，并补上本语言教程（英文 `Guide` → `/guide/`，中文 `教程` → `/zh/guide/`）。

版权行、GitHub、BigBeeFit、Mac App Store（含 `ct=seo-stretchly` / `ct=seo-timeout`）和 NativeShelf 徽章都保持原样。

`sitemap.xml` 已有这 4 条，本次不改、不刷时间戳。

`.foot nav` 原来就有 `flex-wrap`。链接变多之后补了 `min-width: 0`、`max-width: 100%`，并在 840px 以下让导航单独占一行，避免两项新链接把页脚撑出横向滚动。

没有新建任何文章页。

### 为什么是零新建、深度 1

这两页已经上线，分别回答 Stretchly 被 Gatekeeper 拦截，以及 Time Out 要求 macOS 26。改之前，除了 sitemap 和两页互链，首页、教程、FAQ、支持、隐私都到不了它们，抓取要多跳。

页脚是全站模板。挂上之后，任意已索引页到这两篇都是一步，抓取深度为 1。

不新建文章：没有新的查询证据。再加页只会拆这两篇已经写好的高意图页，也扩大静态站点的维护面。这次只把现成的 2 篇（中英共 4 个 URL）接到现有页面上。

### 观察窗口

- 起点：2026-12-30。若实际上线晚于这一天，从实际上线日起算满 28 天。
- 终点 / Kill Date：`2027-01-27`。
- 数据源：Google Search Console，资源 `https://up2reset.com/`，页面报告。对比段是上线前 28 天。
- 只看这 4 个 URL：
  - `https://up2reset.com/stretchly-cannot-be-opened/`
  - `https://up2reset.com/time-out-requires-macos-26/`
  - `https://up2reset.com/zh/stretchly-cannot-be-opened/`
  - `https://up2reset.com/zh/time-out-requires-macos-26/`

### 达标

观察窗结束时同时满足：

1. 4 个 URL 在 GSC 页面报告里都出现过展示。
2. 4 个 URL 合计展示高于上线前 28 天的合计。上线前合计为 0 时，观察窗内 4 个 URL 都必须有展示。

点击只记录，不单独当作否决条件。任一 URL 在窗口结束时仍无展示，即未达标。

### 未达标默认动作

到 Kill Date 仍未达标：

- 从全站页脚撤下本次加上的这两条入口。
- 两篇子页页脚恢复到本次之前：只保留对方互链，不保留这次补上的教程入口。
- 不删除这 4 个页面，不改 sitemap，不改 Mac App Store campaign。
- 不新建更多竞品页，也不把页脚扩成词库。
- 先把数字写入下面的回填栏，再决定要不要换一个入口位置重做。默认动作是撤页脚链接，不是加页面。

### 实际结果回填

| 项 | 上线前 28 天 | 观察窗（至 2027-01-27） |
| --- | --- | --- |
| `/stretchly-cannot-be-opened/` 展示 / 点击 | 待填 | 待填 |
| `/time-out-requires-macos-26/` 展示 / 点击 | 待填 | 待填 |
| `/zh/stretchly-cannot-be-opened/` 展示 / 点击 | 待填 | 待填 |
| `/zh/time-out-requires-macos-26/` 展示 / 点击 | 待填 | 待填 |
| 四页合计展示 / 点击 | 待填 | 待填 |
| 四页是否都有展示 | 待填 | 待填 |
| 是否达标 |  | 待填 |
| 实际动作 |  | 待填。未达标时的默认动作是撤下全站页脚入口，保留页面 |
| 回填日期 |  |  |
