# 生成成功后自动滚动到页面底部（feat/scroll-bottom-after-generate）验收报告

## 验收环境

| 项目 | 值 |
| --- | --- |
| Worktree | `/Volumes/WD_BLACK_2T/projects/trail-running-scrollbottom` |
| 分支 | `feat/scroll-bottom-after-generate` |
| 静态服务 | `python3 -m http.server 8798 --bind 127.0.0.1 --directory web`（`http://127.0.0.1:8798/?lang=zh`，验收后已停止） |
| 浏览器 | Ego Lite（Chromium，macOS） |
| 桌面视口 | 1440 × 900，DPR 1（`Emulation.setDeviceMetricsOverride`） |
| 移动视口 | 390 × 844，DPR 2，`mobile: true`，触摸模拟开启 |
| 测试 GPX | `/Volumes/WD_BLACK_2T/projects/trail-running/且听风吟60K.gpx`（SHA-256 `59281dcc31fd56b4b81172b1cb682ec14fbb948c9c5a89f63df58ae9afb3bd15`，3.4 MB） |
| 界面语言 | 中文（`?lang=zh`），直译文案「生成配速表」「配速表已生成，时间与停站计算已核对。」 |
| 资源版本 | `frontend-v42` / 缓存 `trail-pacer-static-v42` |
| Console 监听 | `egoAutomated.disable` + `Runtime.enable` + `Log.enable`，收集 `Runtime.consoleAPICalled`、`Runtime.exceptionThrown`、`Log.entryAdded`；每次会话先 `console.error('probe-monitor-live')` 探针确认监听生效（桌面探针命中 2 条、移动命中 1 条），清空事件缓冲区后跑完整流程 |

> 截图右下角浮层（如「本页未拦截 AI」/ 圆点）为 Ego Lite 浏览器自身 UI，不属于页面内容。

## 改动摘要

- `web/app.js`：生成成功分支删除 `$('results').scrollIntoView({..., block:'start'})`，改为在 `renderResult`、`drawWallpaper`、`setStatus` 完成后执行：
  `const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;`
  `window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? 'instant' : 'smooth' });`
- 壁纸按钮的 `panel.scrollIntoView({..., block:'center'})` 未改动。
- 静态资源版本 `frontend-v41` → `frontend-v42`、缓存 `trail-pacer-static-v41` → `trail-pacer-static-v42`：`web/index.html`、`web/app.js`、`web/pace-worker.js`、`web/service-worker.js`、`tests/i18n.test.cjs`。`web/` 与 `tests/` 中无 `v41` 残留（历史验收记录 `artifacts/targetdefault-acceptance.md` 与旧 PNG 二进制文件中的 `v41` 字节属于历史存档，未改动）。
- `tests/controls.test.cjs`：新增「生成成功后自动滚动到页面底部查看壁纸与页脚」，断言生成分支无 `scrollIntoView`，且 `renderResult → drawWallpaper → setStatus → scrollTo(scrollHeight)` 顺序正确。先红后绿。
- README 未提到生成后的滚动位置，无需修改。

## 结论汇总

| # | 必查项 | 结果 |
| --- | --- | --- |
| 1 | 生成后调用 `window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })` | 通过（桌面请求 `top: 3378` = 当次 `scrollHeight`，移动请求 `top: 4147` = 当次 `scrollHeight`） |
| 2 | 滚动动画结束后到达页面最底部（`scrollY + innerHeight >= scrollHeight - 2`） | 通过（桌面差 -0.5 px，移动差 -0.5 px） |
| 3 | 底部可见壁纸面板与页脚 | 通过（见截图） |
| 4 | 视口 1440 × 900 与 390 × 844 均无横向溢出 | 通过（1425 ≤ 1440；390 = 390） |
| 5 | 保留 `prefers-reduced-motion` 降级为 `instant` | 通过（代码与单元测试覆盖；验收环境为默认 `no-preference`，走 smooth） |
| 6 | 再次点击「壁纸」按钮原有面板滚动仍正常（`block:'center'`） | 通过（桌面面板中心 465 vs 视口中心 450；移动面板高于视口，居中偏移在合理范围） |
| 7 | Console error / warning / exception | 0（探针确认监听生效后，全流程真实错误 0） |
| 8 | 重启静态资源缓存版本 | 通过（`frontend-v42` / `trail-pacer-static-v42`，无 `v41` 残留） |
| 9 | 生成前后状态与数据 | 识别：55.31 km / 爬升 1906 m，自动估算目标 `08:30`，发枪 `07:00`；生成后结果标题 `且听风吟60K` |

## 实测数据

### 桌面 1440 × 900

| 阶段 | `window.scrollY` | `scrollHeight` | `innerHeight` | `scrollY + innerHeight` | 说明 |
| --- | --- | --- | --- | --- | --- |
| 首页初始 | 0 | 1280 | 900 | 900 | 尚未上传 |
| 上传并识别完成（生成前） | 0 | 1346 | 900 | 900 | 状态：路线已就绪：55.31 km，爬升 1906 m… |
| 点击「生成配速表」、`scrollTo` 调用瞬间 | 446.5 | 3378 | 900 | 1346.5 | smooth 动画进行中；拦截到 `scrollTo({top: 3378, behavior: "smooth"})`，调用时 `scrollHeight` 即 3378 |
| 稳定后（约 1.5 s 后） | 2478.5 | 3378 | 900 | 3378.5 | 到达页面底部，`scrollHeight - (scrollY + innerHeight) = -0.5` |

Smooth 动画采样（每 250 ms，`scrollY`）：`446.5 → 1148.5 → 2146 → 2403 → 2476 → 2478.5 → 2478.5 → 2478.5 → 2478.5`。

横向：`documentElement.scrollWidth = 1425`，`window.innerWidth = 1440`，无横向溢出。

壁纸按钮复测：

| 操作 | `#wallpaper-panel.hidden` | `aria-expanded` | `scrollY` | `scrollHeight` | 备注 |
| --- | --- | --- | --- | --- | --- |
| 点击「壁纸」（收起） | true | false | 864 | 2689 | 布局收缩后浏览器自动夹取 |
| 再次点击「壁纸」（展开） | false | true | 2442 | 3378 | 面板中心 465 vs 视口中心 450（`scrollIntoView block:'center'` 生效） |

### 移动 390 × 844（DPR 2）

| 阶段 | `window.scrollY` | `scrollHeight` | `innerHeight` | `scrollY + innerHeight` | 说明 |
| --- | --- | --- | --- | --- | --- |
| 首页初始 | 0 | 1289 | 844 | 844 | 尚未上传 |
| 上传并识别完成（生成前） | 0 | 1396 | 844 | 844 | 目标 `08:30`，发枪 `07:00` |
| 点击「生成配速表」、`scrollTo` 调用瞬间 | 511.5 | 4147 | 844 | 1355.5 | smooth 动画进行中；拦截到 `scrollTo({top: 4147, behavior: "smooth"})` |
| 稳定后（约 1.5 s 后） | 3303.5 | 4147 | 844 | 4147.5 | 到达页面底部，`scrollHeight - (scrollY + innerHeight) = -0.5` |

Smooth 动画采样（每 250 ms，`scrollY`）：`511.5 → 1088.5 → 2641.5 → 3108.5 → 3267 → 3303.5 → 3303.5 → 3303.5 → 3303.5`。

横向：`documentElement.scrollWidth = 390`，`window.innerWidth = 390`，无横向溢出。

壁纸按钮复测：

| 操作 | `#wallpaper-panel.hidden` | `aria-expanded` | `scrollY` | `scrollHeight` | 备注 |
| --- | --- | --- | --- | --- | --- |
| 点击「壁纸」（收起） | true | false | 928.5 | 2870 | 布局收缩后浏览器自动夹取 |
| 再次点击「壁纸」（展开） | false | true | 2934.5 | 4147 | 面板中心 458 vs 视口中心 422；移动端面板高于视口，`block:'center'` 仍将面板主体滚入视口 |

## 截图清单

| 文件 | 尺寸 | 内容 |
| --- | --- | --- |
| `artifacts/scrollbottom-desktop.png` | 1440 × 900 | 桌面生成后滚动结束的视口：壁纸面板与页脚位于视口内，页面已到底部 |
| `artifacts/scrollbottom-desktop-bottom.png` | 1425 × 3378 | 桌面完整页面长图（`fullPage`），可核对页面底部与页脚位置 |
| `artifacts/scrollbottom-mobile.png` | 390 × 844 | 移动生成后滚动结束的视口：壁纸面板控件与页脚可见，无横向溢出 |

## 自动化检查

- `make check`：通过（Python compileall 与全部 JS `node --check`）。
- `make test`：通过（Python unittest + Node test 共 82 项，0 失败；新增滚动断言先红后绿）。

## 问题与备注

- 无阻断问题。
- `prefers-reduced-motion: reduce` 分支由代码与单元测试断言覆盖，浏览器验收在默认 `no-preference` 下进行，实际走 smooth 动画。
- 截图右下角的黑色小徽标/圆点为 Ego Lite 浏览器自身浮层，不是页面元素。
- 历史报告 `artifacts/targetdefault-acceptance.md` 与旧截图二进制中的 `v41` 属于历史存档，未改动；当前 `web/` 与 `tests/` 中已无 `v41` 残留。
