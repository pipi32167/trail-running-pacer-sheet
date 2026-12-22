# 下拉控件与默认值验收报告（feat/select-controls-defaults）

## 验收环境

| 项目 | 值 |
| --- | --- |
| Worktree | `/Volumes/WD_BLACK_2T/projects/trail-running-selects` |
| 分支 | `feat/select-controls-defaults` |
| 静态服务 | `python3 -m http.server 8793 --bind 127.0.0.1 --directory web`（`http://127.0.0.1:8793/`） |
| 浏览器 | Ego Lite（Chromium，`Chrome/158.0.0.0`，macOS，UA `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36`） |
| 桌面视口 | 1440 × 900，DPR 1 |
| 移动视口 | 390 × 844，DPR 2，`mobile: true`、触摸模拟开启（截图为 390 × 844 CSS 像素） |
| 测试 GPX | `/Volumes/WD_BLACK_2T/projects/trail-running/且听风吟60K.gpx`（SHA-256 `59281dcc31fd56b4b81172b1cb682ec14fbb948c9c5a89f63df58ae9afb3bd15`，与 worktree 内副本一致） |
| 默认语言 | 浏览器语言为 en，首次加载页面为英文；中文验收均通过 `#lang-select` 切到 `zh` 后进行 |
| Console 监听 | 每个步骤前 `Runtime.enable` + `Log.enable`，读取 `Runtime.exceptionThrown`、`Runtime.consoleAPICalled`（error/warning）、`Log.entryAdded`（error/warning） |

> 截图右下角“本页未拦截 AI / 扫描中…”浮层为 Ego Lite 浏览器自身 UI，不属于页面内容。

## 结论汇总

| # | 必查项 | 结果 |
| --- | --- | --- |
| 1 | 无数字输入框，`#target` 为 select | 通过 |
| 2 | 发枪时间默认 `07:00`、可见可编辑 | 通过 |
| 3 | 目标时间占位与中英文切换 | 通过 |
| 4 | 按 GPX 估算默认完赛时间 | 通过（实测 55.31 km / 1906 m，选中 08:40，9 个选项 06:40–10:40，步长 30 分钟） |
| 5 | 档位间隔联动 + 生成结果高亮 | 通过（联动与高亮通过；表格为 5 列目标方案，复测表头见“问题 1：已修复”） |
| 6 | 站点停留下拉 + 结果出现停留/出发 | 通过 |
| 7 | 高级 5 个下拉与默认值 | 通过 |
| 8 | 壁纸 4 个下拉、禁用逻辑与自定义尺寸 | 通过 |
| 9 | 移动端 390px 中英文首页与上传后表单无横向溢出 | 通过 |
| 10 | 全流程 console error 为 0，桌面无横向溢出 | 通过 |

## 逐项实测数据

### 1. 无数字输入框

| 状态 | `input[type="number"]` 数量 | `#target` 标签/类型 |
| --- | --- | --- |
| 首页（zh） | 0 | `SELECT` / `select-one` |
| 首页（en） | 0 | `SELECT` / `select-one` |
| 上传 GPX 识别完成（高级收起，6 个站点已渲染） | 0 | `SELECT` / `select-one` |
| 上传 GPX 并展开高级选项（6 行 `.cp-row`） | 0 | `SELECT` / `select-one` |
| 移动端上传 GPX 并展开高级选项 | 0 | `SELECT` / `select-one` |

### 2. 发枪时间默认

| 字段 | 实测 |
| --- | --- |
| `#start-time` 类型 | `input type="time"`，`required` |
| `value` | `07:00` |
| 可见性 | `display: block`、`visibility: visible`、`opacity: 1` |
| 可编辑 | `disabled: false`、`readOnly: false` |
| 桌面位置/尺寸 | 240 × 48.09 px，矩形 `[827.4, 791.0, 1067.4, 839.1]` |
| 移动位置/尺寸 | 240 px 宽，矩形 `[42, 833, 282, 881]`，在视口内 |

### 3. 目标时间占位与多语言

| 语言状态 | `#target` option 数 | 可见文案 | 控制台错误 |
| --- | --- | --- | --- |
| zh（初始切至中文） | 1（`value=""`，选中） | `上传 GPX 后自动估算` | 0 |
| en | 1（`value=""`，选中） | `Estimated after GPX upload` | 0 |
| 切回 zh | 1（`value=""`，选中） | `上传 GPX 后自动估算` | 0 |

`#target-note` 同步为 `五档参考方案 · 相邻间隔 30 分钟` / `Five options · 30 min apart`。移动端 zh / en 首页占位文案分别为 `上传 GPX 后自动估算` / `Estimated after GPX upload`，`scrollWidth = innerWidth = 390`。

### 4. 按 GPX 估算默认完赛时间

| 项目 | 实测 |
| --- | --- |
| 识别状态 | `路线已就绪：55.31 km，爬升 1906 m。已自动补齐 217 个缺失高程点。已沿用这条路线的 CP10 第一次经过位置。` |
| `#file-state` | `55.31 km · 爬升 1906 m` |
| 估算中心值 | `08:40`（`estimateTarget(55310, 1906) = 31200 s`） |
| `#target` 选项（9 个） | `06:40`, `07:10`, `07:40`, `08:10`, `08:40`（选中）, `09:10`, `09:40`, `10:10`, `10:40` |
| 选中值 | `08:40` |
| 步长 | 30 分钟 |
| 备注 | 与预期完全一致 |

### 5. 档位间隔联动与结果高亮

| 操作 | `#target-step` | `#target` 选项 | 选中值 | `#target-note` |
| --- | --- | --- | --- | --- |
| 上传后初始 | 30 | `06:40`–`10:40`（9 项，步长 30） | `08:40` | 五档参考方案 · 相邻间隔 30 分钟 |
| 改为 60 | 60 | `04:40`, `05:40`, `06:40`, `07:40`, `08:40`, `09:40`, `10:40`, `11:40`, `12:40`（9 项） | `08:40`（保持不变） | 五档参考方案 · 相邻间隔 60 分钟 |
| 改回 30 | 30 | `06:40`–`10:40`（9 项，步长 30） | `08:40`（保持不变） | 五档参考方案 · 相邻间隔 30 分钟 |
| 改选目标 | 30 | 同上 | `09:40` | 同上 |

生成结果（发枪 `07:00`，停留均为 0，修复后复测）：

- 目标 `08:40`（默认）：表头目标列 **5 列** `参考方案 07:40`、`参考方案 08:10`、`目标方案 08:40`（`chosen` 高亮）、`参考方案 09:10`、`参考方案 09:40`；高亮列到站钟点：起点 `07:00 (00:00)`、CP1 `08:15 (01:15)`、CP2 `09:48 (02:48)`、CP3 `11:52 (04:52)`、CP4 `12:48 (05:48)`、CP10 `14:32 (07:32)`、终点 `15:40 (08:40)`。
- 目标 `09:40`：表头目标列 **5 列** `参考方案 08:40`、`参考方案 09:10`、`目标方案 09:40`（`chosen` 高亮）、`参考方案 10:10`、`参考方案 10:40`；高亮列到站钟点：起点 `07:00 (00:00)`、CP1 `08:24 (01:24)`、CP2 `10:07 (03:07)`、CP3 `12:26 (05:26)`、CP4 `13:28 (06:28)`、CP10 `15:24 (08:24)`、终点 `16:40 (09:40)`。
- 高亮列 = 所选目标（表头及每行该列均带 `chosen`）。
- 表格图例：`发枪 07:00 · 主数字：到站钟点（当地时间） · 括号：累计耗时`。
- 统计：线路距离 55.31 km、累计爬升 1906 m、累计下降 1905 m、等效距离 74.37 km。

### 6. 站点停留下拉

| 项目 | 实测 |
| --- | --- |
| 站点行数 | 6（CP1上凡村、CP2大雷头村、CP3岳鑫村、CP4水桶岙村、CP10龟山道院、起终点-奥体中心） |
| `.cp-rest` 标签 | 全部为 `SELECT`；终点行的下拉 `disabled: true` |
| `.cp-rest` 选项 | `0, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120` |
| 操作 | CP1上凡村停留改为 `5`，结果区立即清空并提示“设置已修改，点击‘生成配速表’更新结果。” |
| 重新生成后备注 | `停站：共 5 分钟，已包含在完赛时间中。` |
| CP1 行（目标列） | `08:24 (01:24) 停留 5 分 出站 08:29` |
| 其他站点变化 | CP2 10:07 → 10:10；CP3 12:26 → 12:28；CP4 13:28 → 13:30；CP10 15:24 → 15:25；终点保持 16:40 |
| 状态 | `配速表已生成，时间与停站计算已核对。` |

### 7. 高级 5 个下拉

| id | 标签 | 默认值 | 选项 |
| --- | --- | --- | --- |
| `ascent-window` | SELECT | `100` | 0, 50, 100, 200, 300, 500, 1000 |
| `ascent-threshold` | SELECT | `10` | 0, 5, 10, 20, 30, 50 |
| `ascent-factor` | SELECT | `1` | 0, 0.5, 1, 1.5, 2 |
| `fatigue` | SELECT | `8` | 0, 2, 4, 6, 8, 10, 12, 15 |
| `target-step` | SELECT | `30` | 10, 15, 20, 30, 45, 60 |

（其余高级下拉 `secondary-display` 为 `arrival_time`、`target-count` 为 `five`，均为 SELECT。）

### 8. 壁纸 4 个下拉

| 状态 | `wallpaper-top` | `wallpaper-bottom` | `wallpaper-width` | `wallpaper-height` | 预览/备注 |
| --- | --- | --- | --- | --- | --- |
| 初始（默认 iPhone 6.1 英寸 `1179×2556`） | SELECT，`27` | SELECT，`9` | SELECT，`1179`，`disabled: true` | SELECT，`2556`，`disabled: true` | SVG 正常渲染（HTML 463739 字符），错误提示隐藏，备注“横版 · 1179 × 2556 px。表格占屏高 64%……” |
| 顶部留白改 30 | SELECT，`30` | SELECT，`9` | SELECT，`1179`，仍 `disabled: true` | SELECT，`2556`，仍 `disabled: true` | SVG 仍正常渲染，错误隐藏，备注“横版 · 1179 × 2556 px。表格占屏高 61%……” |
| 机型改“自定义尺寸”（`custom`） | SELECT，`30` | SELECT，`9` | SELECT，`1179`，`disabled: false`（可编辑） | SELECT，`2556`，`disabled: false`（可编辑） | 预览仍正常渲染，下载按钮可用 |

另外 `wallpaper-device`、`wallpaper-rotation` 也为 SELECT；机型下拉选项包含“自定义尺寸”。

### 9. 移动端 390px

| 状态 | 语言 | `documentElement.scrollWidth` | `innerWidth` | 横向溢出 | 越界元素 |
| --- | --- | --- | --- | --- | --- |
| 首页 | zh | 390 | 390 | 否 | 无 |
| 首页 | en | 390 | 390 | 否 | 无 |
| 上传 GPX 后表单 | zh | 390 | 390 | 否 | 无 |
| 展开高级选项（6 站点） | zh | 390 | 390 | 否 | 无 |

- 首页占位：`#target` 14px 正文字体，`上传 GPX 后自动估算` / `Estimated after GPX upload` 完整显示、未裁切。
- 上传后：`#target` 字号 `38px`（JetBrains Mono），值 `08:40`，控件宽 170 px，矩形 `[42, 663]–[212, 710]`，位于 `.duration-wrap`（`[42, 348]`）内，未裁切、未撑破。
- `#start-time` 宽 240 px，矩形 `[42, 833]–[282, 881]`，在视口内。
- 截图中移动端的 `08:40`、箭头、发枪时间均显示正常。

### 10. 控制台与桌面溢出

| 步骤 | console error / warning 数 |
| --- | --- |
| 首屏加载（1440×900） | 0 |
| 语言 zh → en → zh 切换 | 0 |
| 上传 GPX / 识别 / 展开高级 | 0 |
| 间隔 30 → 60 → 30、选 09:40、生成结果 | 0 |
| 站点停留改 5 并重新生成 | 0 |
| 壁纸留白改 30、机型改自定义尺寸 | 0 |
| 移动端重新加载、zh/en 切换、上传、展开高级 | 0 |

桌面 1440 横向溢出检查：首页 `scrollWidth 1425 ≤ 1440`；上传后 `1425 ≤ 1440`；结果页 `1425 ≤ 1440`；壁纸操作后 `1425 ≤ 1440`（1425 为竖向滚动条占位后的视口宽度）。修复前结果表格因 9 列出现内部横向滚动条；修复为 5 列后表格 `scrollWidth = 容器 clientWidth = 1113`（有停留时为 `1173`），不再出现横向滚动条。

## 截图清单

| 文件 | 说明 | 尺寸 |
| --- | --- | --- |
| `artifacts/selects-home-desktop.png` | 中文首页（桌面 1440×900），占位与默认发枪时间 | 1440×900 |
| `artifacts/selects-en-desktop.png` | 英文首页（桌面），占位为 `Estimated after GPX upload` | 1440×900 |
| `artifacts/selects-target-options-desktop.png` | 上传 GPX 后目标时间选中 `08:40`（表单与高级选项） | 1440×900 |
| `artifacts/selects-result-default-desktop.png` | 默认目标 `08:40` 生成后的结果页（五档表头 `07:40 / 08:10 / 08:40 / 09:10 / 09:40`） | 1440×900 |
| `artifacts/selects-result-table-default-desktop.png` | 默认目标 `08:40` 的结果表格（5 列，高亮 `08:40`） | 1440×900 |
| `artifacts/selects-result-desktop.png` | 目标 `09:40` 生成后的结果页（标题、统计、曲线、说明、五档表头 `08:40 / 09:10 / 09:40 / 10:10 / 10:40`） | 1440×900 |
| `artifacts/selects-result-table-desktop.png` | 目标 `09:40` 的结果表格（5 列，高亮 `09:40`，无横向滚动条） | 1440×900 |
| `artifacts/selects-result-rest-desktop.png` | 目标 `09:40` + CP1 停留 5 分钟后重新生成的结果表格（5 列，停留/出站行） | 1440×900 |
| `artifacts/selects-advanced-desktop.png` | 桌面上传后展开的高级选项（设置 + 站点与停留） | 1440×900 |
| `artifacts/selects-checkpoints-desktop.png` | 桌面站点与停留区域（6 行 `.cp-rest` 下拉） | 1440×900 |
| `artifacts/selects-wallpaper-desktop.png` | 壁纸面板（顶部留白 30，宽高 1179/2556 禁用） | 1440×900 |
| `artifacts/selects-wallpaper-custom-desktop.png` | 壁纸面板（机型“自定义尺寸”，宽高可编辑） | 1440×900 |
| `artifacts/selects-home-mobile.png` | 移动端中文首页（390×844） | 390×844 |
| `artifacts/selects-en-mobile.png` | 移动端英文首页（390×844） | 390×844 |
| `artifacts/selects-uploaded-mobile.png` | 移动端上传后表单（目标 08:40 大字、发枪 07:00） | 390×844 |
| `artifacts/selects-advanced-mobile.png` | 移动端展开高级选项（无横向溢出） | 390×844 |

## 发现的问题

### 问题 1：结果表格生成 9 列目标方案，与“五档方案”不符（已修复）

- **区域**：生成结果 `#pace-table` 表头 / `web/app.js` 的 `options(true)`，与高级选项「目标方案：五档方案」、`#target-note`「五档参考方案」、README「默认生成五档方案，相邻间隔 30 分钟」不一致。
- **期望**：目标 `09:40`、间隔 30 分钟时生成五档，表头为目标及左右各两档，例如 `08:40 / 09:10 / 09:40（高亮）/ 10:10 / 10:40`，共 5 个目标列。
- **修复前实际**：`options()` 用 `TrailTime.targetChoices(parseTarget(), o.target_step_minutes)`（默认 `span = 4`）向引擎传了 9 个目标，结果表头为 `07:40 / 08:10 / 08:40 / 09:10 / 09:40（高亮）/ 10:10 / 10:40 / 11:10 / 11:40` 共 9 列（8 个“参考方案”+1 个“目标方案”），桌面 1440 下表格出现横向滚动条才能看全。
- **修复**：`web/app.js` 的 `options()` 改为 `TrailTime.targetChoices(parseTarget(), o.target_step_minutes, 2)`，只向引擎传目标 ±2 间隔；`fillTargetOptions()` 仍用默认 `span = 4`，`#target` 下拉保持 9 个可选档位。小路线非正项仍由 `targetChoices` 过滤。`tests/controls.test.cjs` 新增断言（先失败后通过），`tests/pace-time.test.cjs` 中 `targetChoices` 默认 `span = 4` 的测试保留。
- **修复后复测**（worktree 静态服务 8794，Chromium 1440 × 900 DPR 1，语言 zh，GPX `且听风吟60K.gpx`，发枪 `07:00`，间隔 30）：

| 步骤 | `#target` 下拉 | `#target` 选中 | 表格目标列表头（实测） | 表格目标列数 |
| --- | --- | --- | --- | --- |
| 上传后直接生成 | 9 个：`06:40` `07:10` `07:40` `08:10` `08:40` `09:10` `09:40` `10:10` `10:40` | `08:40` | `参考方案 07:40` / `参考方案 08:10` / `目标方案 08:40`（高亮）/ `参考方案 09:10` / `参考方案 09:40` | 5 |
| 改选 `09:40` 再生成 | 同上（9 个） | `09:40` | `参考方案 08:40` / `参考方案 09:10` / `目标方案 09:40`（高亮）/ `参考方案 10:10` / `参考方案 10:40` | 5 |

- 行数：两次均 7 行（起点 + 5 个途中站点 + 终点）；`#target-note` 保持 `五档参考方案 · 相邻间隔 30 分钟`；`status` 为 `配速表已生成，时间与停站计算已核对。`
- 默认 `08:40` 生成的高亮列到站钟点：起点 `07:00 (00:00)`、CP1 `08:15 (01:15)`、CP2 `09:48 (02:48)`、CP3 `11:52 (04:52)`、CP4 `12:48 (05:48)`、CP10 `14:32 (07:32)`、终点 `15:40 (08:40)`。
- `09:40` 生成的高亮列到站钟点：起点 `07:00 (00:00)`、CP1 `08:24 (01:24)`、CP2 `10:07 (03:07)`、CP3 `12:26 (05:26)`、CP4 `13:28 (06:28)`、CP10 `15:24 (08:24)`、终点 `16:40 (09:40)`。
- `target-count = one` 时仍只传 `[target]`（仅目标方案）。
- 表格宽度：`scrollWidth = 容器 clientWidth = 1113`（停留 0）/ `1173`（CP1 停留 5 分），无内部横向滚动条；页面 `scrollWidth 1425 ≤ 1440`。
- Console：复测流程（加载、切 zh、上传、默认生成、改 `09:40` 生成、CP1 停留 5 分再生成）`Runtime.exceptionThrown` / console error·warning / `Log.entryAdded` error·warning 均为 0（监听有效性已用一条探针 console.error 验证可被捕获）。
- **证据**：`artifacts/selects-result-default-desktop.png`、`artifacts/selects-result-table-default-desktop.png`（默认 `08:40`）、`artifacts/selects-result-desktop.png`、`artifacts/selects-result-table-desktop.png`（`09:40`）、`artifacts/selects-result-rest-desktop.png`（`09:40` + CP1 停留 5 分），均为修复后 5 列重拍。

### 未发现其他问题

其余必查项均与要求一致；全流程 console error 数为 0；桌面与移动端文档均无横向溢出。验收当轮未改业务代码，问题 1 在验收后修复（见上）。
