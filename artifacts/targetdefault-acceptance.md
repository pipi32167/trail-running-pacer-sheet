# 目标完赛时间默认 12:00（feat/target-default-12h）验收报告

## 验收环境

| 项目 | 值 |
| --- | --- |
| Worktree | `/Volumes/WD_BLACK_2T/projects/trail-running-targetdefault` |
| 分支 | `feat/target-default-12h` |
| 静态服务 | `python3 -m http.server 8797 --bind 127.0.0.1 --directory web`（`http://127.0.0.1:8797/`，验收后已停止） |
| 浏览器 | Ego Lite（Chromium 158，macOS） |
| 桌面视口 | 1440 × 900，DPR 1（`Emulation.setDeviceMetricsOverride`） |
| 移动视口 | 390 × 844，DPR 2，`mobile: true`，触摸模拟开启 |
| 测试 GPX | `/Volumes/WD_BLACK_2T/projects/trail-running/且听风吟60K.gpx`（SHA-256 `59281dcc31fd56b4b81172b1cb682ec14fbb948c9c5a89f63df58ae9afb3bd15`） |
| 资源版本 | `frontend-v41` / 缓存 `trail-pacer-static-v41` |
| Console 监听 | `egoAutomated.disable` + `Runtime.enable` + `Log.enable`，收集 `Runtime.consoleAPICalled`、`Runtime.exceptionThrown`、`Log.entryAdded`；先用 `console.error('probe-monitor-live')` 探针确认已捕到 `Runtime.consoleAPICalled:error`，清空事件缓冲区后跑完整流程 |

> 截图右下角浮层为 Ego Lite 浏览器自身 UI，不属于页面内容。

## 结论汇总

| # | 必查项 | 结果 |
| --- | --- | --- |
| 1 | 首页 zh / en：`#target-hour` 默认 `12`、`#target-minute` 默认 `00`（显示「12 : 00」），`#start-hour`=07、`#start-minute`=00 | 通过 |
| 2 | 目标时间两个下拉均无占位 option（无 `value=""`、无「—」）；小时 00–48 共 49 项，分钟 00–59 共 60 项，各恰好 1 个选中项 | 通过 |
| 3 | 页面无 `input[type=number]` 与 `input[type=time]` | 通过（各 0 个） |
| 4 | 上传 55.31 km / 1906 m 有效 GPX 后目标自动变为 `08` / `30`（08:30） | 通过 |
| 5 | 直接按 08:30 与默认发枪 07:00 生成：五列 `07:30 / 08:00 / 08:30（高亮）/ 09:00 / 09:30` | 通过 |
| 6 | 无效文件（`.txt`）重置目标为 `12` / `00` 且不保留旧结果 | 通过 |
| 7 | 1440px 与 390px 无页面横向溢出；移动端表格容器内横向滚动（既有设计） | 通过（桌面 1425 ≤ 1440，移动 390 = 390） |
| 8 | 全流程 console error / warning / exception | 0 |

## 逐项实测数据

### 1. 首页（桌面 1440 × 900）

| 项目 | 中文（zh） | 英文（en） |
| --- | --- | --- |
| `document.documentElement.lang` | `zh-CN` | `en` |
| `#target-label` | `02 目标完赛时间` | `02 Target finish time` |
| `#start-label` | `03 发枪时间 必填` | `03 Start time required` |
| `#target-hour` / `#target-minute` 选中值 | `12` / `00`，显示「12 : 00」 | `12` / `00`，显示「12 : 00」 |
| `#start-hour` / `#start-minute` 选中值 | `07` / `00` | `07` / `00` |
| 目标下拉占位 option | 0 | 0 |
| `input[type=number]` / `input[type=time]` | 0 / 0 | 0 / 0 |
| `documentElement.scrollWidth` / `innerWidth` | 1425 / 1440 | 1425 / 1440 |

选项范围（DOM 实测）：

| 下拉 | 选项数 | 首项 | 末项 | 选中项 |
| --- | --- | --- | --- | --- |
| `#target-hour` | 49（00–48） | `00` | `48` | `["12"]` |
| `#target-minute` | 60（00–59） | `00` | `59` | `["00"]` |
| `#start-hour` | 24（00–23） | `00` | `23` | `["07"]` |
| `#start-minute` | 60（00–59） | `00` | `59` | `["00"]` |

桌面矩形（CSS px，`[x, y, width, height]`）：`#target-hour` `[827.41, 648.27, 69, 51]`、`#target-minute` `[932.70, 648.27, 69, 51]`；`#start-hour` `[827.41, 830.05, 69.5, 46.5]`、`#start-minute` `[918.31, 830.05, 69.5, 46.5]`。

### 2. 上传 GPX 识别（桌面）

| 项目 | 实测 |
| --- | --- |
| 识别状态 | `路线已就绪：55.31 km，爬升 1906 m。 已自动补齐 217 个缺失高程点。 已沿用这条路线的 CP10 第一次经过位置。`（`status success`） |
| `#file-title` / `#file-hint` | `且听风吟60K.gpx` / `3399 KB · 点击可更换路线` |
| `#file-state` | `55.31 km · 爬升 1906 m` |
| `#target-hour` / `#target-minute` | `08` / `30`（估算 30600 s = 08:30，显示「08 : 30」） |
| `#start-hour` / `#start-minute` | `07` / `00` |
| `#target-note` | `五档参考方案 · 相邻间隔 30 分钟` |
| `input[type=number]` / `input[type=time]` | 0 / 0 |
| `scrollWidth` / `innerWidth` | 1425 / 1440 |

### 3. 默认 08:30、发枪 07:00 生成结果（桌面）

表头（`#pace-table thead th`，共 9 列）：

`站点 / 累计里程` | `分段距离 km` | `爬升 / 下降 m` | `下一段水量 ml · 比较值` | `参考方案 07:30` | `参考方案 08:00` | `目标方案 08:30`（`chosen` 高亮） | `参考方案 09:00` | `参考方案 09:30`

- 行数：7（起点 + 5 个途中站点 + 终点）；高亮列：`目标方案 08:30`。
- 图例：`发枪 07:00 · 主数字：到站钟点（当地时间） · 括号：累计耗时`。
- 状态：`配速表已生成，时间与停站计算已核对。`
- 页面 `scrollWidth` / `innerWidth`：1425 / 1440；表格容器 `scrollWidth` / `clientWidth`：1113 / 1113（桌面不滚动）。

末行（`起终点-奥体中心（终点）`，55.31 km）：

| 07:30 | 08:00 | 08:30（高亮） | 09:00 | 09:30 |
| --- | --- | --- | --- | --- |
| `14:30 (07:30)` | `15:00 (08:00)` | `15:30 (08:30)` | `16:00 (09:00)` | `16:30 (09:30)` |

高亮列（08:30）逐站到站钟点（括号为累计耗时）：

| 站点 | 累计里程 | 08:30 高亮列 |
| --- | --- | --- |
| 起终点-奥体中心（起点） | 0.00 km | 07:00 (00:00) |
| CP1上凡村 | 10.45 km | 08:14 (01:14) |
| CP2大雷头村 | 19.00 km | 09:44 (02:44) |
| CP3岳鑫村 | 31.22 km | 11:47 (04:47) |
| CP4水桶岙村 | 37.34 km | 12:41 (05:41) |
| CP10龟山道院 | 47.77 km | 14:23 (07:23) |
| 起终点-奥体中心（终点） | 55.31 km | 15:30 (08:30) |

### 4. 无效文件重置（桌面 / 移动流程页面）

上传 `targetdefault-bad.txt` 后：

| 项目 | 实测 |
| --- | --- |
| `#status` | `请选择 .gpx 格式的路线文件。`（`status error`） |
| `#target-hour` / `#target-minute` | `12` / `00`（显示「12 : 00」） |
| `#start-hour` / `#start-minute` | `07` / `00` |
| `#file-title` / `#file-hint` | 恢复 `拖入 GPX 路线文件` / `或点击选择 · GPX 格式，最大 12 MB` |
| `#results` | 隐藏 |

### 5. 移动端 390 × 844

| 状态 | 语言 | `scrollWidth` / `innerWidth` | 关键值 / 控件 | 溢出 / 裁切 |
| --- | --- | --- | --- | --- |
| 首页（顶部） | zh | 390 / 390 | 目标 `12`/`00`（「12 : 00」），发枪 `07`/`00`；目标下拉 49/60 项，占位 0；`#target-hour` [42, 660, 64, 46.5]，`#target-minute` [135.88, 660, 64, 46.5] | 无 |
| 首页（滚动到表单） | zh | 390 / 390 | 目标 `12`/`00`，发枪 `07`/`00`；`#target-hour` [42, 363.48, 64, 46.5]，`#target-minute` [135.88, 363.48, 64, 46.5]，`#start-hour` [42, 534.87, 69.5, 46.5]，`#start-minute` [132.91, 534.87, 69.5, 46.5] | 无 |
| 首页 | en | 390 / 390 | `Target finish time` / `Start time required`，目标 `12`/`00`，发枪 `07`/`00` | 无 |
| 上传后（08:30） | zh | 390 / 390 | 目标 `08`/`30`（「08 : 30」），发枪 `07`/`00`；`#target-hour` [42, 354.17, 64, 46.5]，`#target-minute` [135.88, 354.17, 64, 46.5] | 无 |
| 生成结果（08:30，发枪 07:00） | zh | 390 / 390 | 五列 `07:30 / 08:00 / 08:30（高亮）/ 09:00 / 09:30`；末行同桌面；表格容器内部横向滚动 `1104 / 347`（既有移动端滑动设计） | 页面无横向溢出 |

### 6. Console

| 步骤 | console error / warning / exception |
| --- | --- |
| 探针 `console.error('probe-monitor-live')` | 已捕获 1 条 `Runtime.consoleAPICalled:error`，随后清空缓冲区 |
| 桌面首页（zh → en → zh） | 0 |
| 桌面上传 / 08:30 生成 | 0 |
| 移动端首页（zh → en）/ 上传 / 生成 | 0 |
| 无效 `.txt` 文件重置 | 0 |

## 截图清单

| 文件 | 说明 | 尺寸 |
| --- | --- | --- |
| `artifacts/targetdefault-home-desktop.png` | 中文首页：目标默认「12 : 00」、发枪默认「07 : 00」 | 1440 × 900 |
| `artifacts/targetdefault-uploaded-desktop.png` | 上传后表单：目标自动填「08 : 30」、发枪「07 : 00」、识别状态 | 1440 × 900 |
| `artifacts/targetdefault-result-table-desktop.png` | 结果表格：五列 `07:30 / 08:00 / 08:30（高亮）/ 09:00 / 09:30` | 1440 × 900 |
| `artifacts/targetdefault-home-mobile.png` | 移动端中文首页：目标「12 : 00」、发枪「07 : 00」 | 390 × 844 |
| `artifacts/targetdefault-uploaded-mobile.png` | 移动端上传后：目标「08 : 30」、发枪「07 : 00」 | 390 × 844 |
| `artifacts/targetdefault-home-en-desktop.png` | 补充：英文首页默认值 | 1440 × 900 |
| `artifacts/targetdefault-home-en-mobile.png` | 补充：移动端英文首页默认值 | 390 × 844 |
| `artifacts/targetdefault-result-mobile.png` | 补充：移动端结果表格（页面无横向溢出，表格容器内滑动） | 390 × 844 |

## 发现问题

未发现阻塞性功能、布局或控制台问题。

实现说明（非验收缺陷）：

- `web/i18n.js` 中旧的 `form.targetPlaceholder` 键保留未删（当前界面不再引用），八种语言键集一致性测试仍通过。
- 历史验收文档 `artifacts/timeselect-acceptance.md` 保留旧资源版本的记录未改；当前 `web/` 与 `tests/` 中已无旧版本号残留。
