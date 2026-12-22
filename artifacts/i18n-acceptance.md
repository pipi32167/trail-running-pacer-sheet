# 多语言浏览器验收记录（feat/i18n-eu-languages）

- 验收日期：2025-12-22
- 静态服务：`python3 -m http.server 8791 --bind 127.0.0.1 --directory web`（后台运行，验收后已关闭该进程）
- 浏览器：ego-browser（Chromium，task space 29），脚本与中间数据在 `/tmp/i18n-acceptance/`
- 视口：桌面 `1440×900`（DPR 1）；移动 `390×844`（DPR 2, mobile）
- 测试路线：仓库根目录 `且听风吟60K.gpx`（3399 KB，55.31 km，爬升 1906 m，自动补齐 217 个缺失高程点，确认 CP10 首次经过）；目标完赛 `12:00`，发枪 `06:00`
- 全部用例结论：**通过**（发现 3 处文案/导出细节问题 + 1 处移动端版式观察，均非阻塞，见文末“发现的问题”）

## 用例 1：8 语言首页首屏（桌面 1440×900）

断言口径：可见文本 + `aria-label`/`placeholder`/`title` 属性中是否残留中日韩字符（`#lang-select` 内的原生语言名除外；GPX 原始数据除外）；检查了主标题、表单标签、高级选项摘要、页脚。

| 语言 | `document.documentElement.lang` | 下拉选中显示 | 原生语言名集合一致 | 中文残留 | console error | 截图 |
| --- | --- | --- | --- | --- | --- | --- |
| zh | `zh-CN` | 中文 | 是 | 预期为中文 | 0 | `i18n-zh-home-desktop.png` |
| en | `en` | English | 是 | 0 | 0 | `i18n-en-home-desktop.png` |
| es | `es` | Español | 是 | 0 | 0 | `i18n-es-home-desktop.png` |
| fr | `fr` | Français | 是 | 0 | 0 | `i18n-fr-home-desktop.png` |
| de | `de` | Deutsch | 是 | 0 | 0 | `i18n-de-home-desktop.png` |
| pt | `pt` | Português | 是 | 0 | 0 | `i18n-pt-home-desktop.png` |
| it | `it` | Italiano | 是 | 0 | 0 | `i18n-it-home-desktop.png` |
| ru | `ru` | Русский | 是 | 0 | 0 | `i18n-ru-home-desktop.png` |

- 8 种语言 `<select id="lang-select">` 选项均为 `中文 / English / Español / Français / Deutsch / Português / Italiano / Русский`。
- 主标题、表单三步标签、高级选项摘要、页脚示例（ru）：「Тропа крута, а ритм — твой.」／「Ваш маршрут · Целевое время финиша · Время старта」／「Дополнительные настройки · Значения по умолчанию уже выбраны」／「Trail Notes × каждый шаг в счёт. Независимая реализация идеи равного усилия」。
- 桌面 8 语言 `documentElement.scrollWidth = 1425 = clientWidth`（无横向溢出；1425 为扣除 15 px 滚动条的视口内容宽）。
- 网络事件：每次加载 8 个请求全部 `responseReceived` / `loadingFinished`，无失败请求。

## 用例 2：移动端首页（390×844）

| 语言 | `scrollWidth / innerWidth` | 是否横向溢出 | `#lang-select` rect | header rect | 下拉可见 / 在 header 内 / 宽度不撑破 | console error | 截图 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ru | 390 / 390（body 390） | 否 | x 273, w 97, right 370 | x 20, w 350, right 370 | 是 / 是 / 是（中心点命中 `#lang-select`） | 0 | `i18n-ru-home-mobile.png`（整页）、`i18n-ru-home-mobile-viewport.png` |
| de | 390 / 390（body 390） | 否 | x 273, w 97, right 370 | x 20, w 350, right 370 | 是 / 是 / 是 | 0 | `i18n-de-home-mobile.png`、`i18n-de-home-mobile-viewport.png` |
| pt | 390 / 390（body 390） | 否 | x 273, w 97, right 370 | x 20, w 350, right 370 | 是 / 是 / 是 | 0 | `i18n-pt-home-mobile.png`、`i18n-pt-home-mobile-viewport.png` |
| fr | 390 / 390（body 390） | 否 | x 273, w 97, right 370 | x 20, w 350, right 370 | 是 / 是 / 是 | 0 | `i18n-fr-home-mobile.png`、`i18n-fr-home-mobile-viewport.png` |

- 整页无 `right > innerWidth + 1` 的元素。
- `#lang-select` 宽 97 px，右缘 370 与 header 右缘对齐，未撑破页头。
- 移动端全 8 语言复测（zh/en/es/fr/de/pt/it/ru）同样无文档级横向溢出；`main`/`.hero` 容器 `scrollWidth` 比 `clientWidth` 大 14 px，在 zh 与 en 中同样存在（装饰元素所致，未造成页面滚动），非本次新增。

## 用例 3：语言切换交互

起点 `http://127.0.0.1:8791/?lang=en`，实际用 `#lang-select` 下拉触发 `change`：

| 步骤 | URL | `html lang` | 下拉显示 | 主标题 | 存储 `trail-pacer-lang` |
| --- | --- | --- | --- | --- | --- |
| 初始 `?lang=en` | `/?lang=en` | `en` | English | The trail runs steep, the rhythm you keep. | `null` |
| 切到 es | `/?lang=es` | `es` | Español | La montaña sube y baja, tú marcas el ritmo. | `es` |
| 切到 ru | `/?lang=ru` | `ru` | Русский | Тропа крута, а ритм — твой. | `ru` |
| 刷新 | `/?lang=ru` | `ru` | Русский | 同上 | `ru` |
| 访问无参数 `/` | `/` | `ru` | Русский | 同上 | `ru` |
| 切回 zh | `/?lang=zh` | `zh-CN` | 中文 | 山路有起伏，奔跑有节奏。 | `zh` |

- 页脚、高级选项摘要、生成按钮文案在每一步同步切换；`history.replaceState` 使地址栏出现 `?lang=<code>`；刷新和无参数访问都保持已选语言；console error 0。
- 切回 zh 以文本记录代替额外截图（主标题「山路有起伏，奔跑有节奏。」，页脚「山野有数 × 每一步，都算数。 基于体感一致思路的独立实现」）。

## 用例 4：生成结果页（es、ru，桌面 1440×900）

流程：`?lang=<lang>` → `#gpx-file` 上传 `且听风吟60K.gpx` → 等路线解析 → `#target=12:00`、`#start-time=06:00` → 点击 `#generate` → 等 `#pace-table tbody tr` 出现。

| 断言项 | es | ru |
| --- | --- | --- |
| 路线状态文案 | Ruta lista: 55.31 km, 1906 m de ascenso. Se rellenaron 217 puntos sin altitud. Se usa el primer paso ya confirmado de CP10. | Маршрут готов: 55.31 km, набор высоты 1906 m. Автоматически заполнено 217 пропущенных точек высоты. Используется подтверждённое место первого прохода CP10. |
| 完成状态 | Tabla de ritmo lista. Tiempos y paradas comprobados. | Таблица темпа готова, время и остановки проверены. |
| 结果标题 | 且听风吟60K（GPX 原始路线名） | 且听风吟60K |
| 概览四项 | Distancia de la ruta / Ascenso acumulado / Descenso acumulado / Distancia equivalente | Длина маршрута / Набор высоты / Сброс высоты / Эквивалентная дистанция |
| 高程剖面说明 | Subidas y bajadas del camino · Perfil de altitud · suavizado 100 m, solo ilustrativo | Рельеф по маршруту · Профиль высот · сглаживание 100 m, только для наглядности |
| 图表 aria-label | Gráfico de altitud de la ruta | Профиль высот маршрута |
| 表头（9 列） | Punto / km acumulados · Tramo km · Ascenso / descenso m · Agua del siguiente tramo ml · comparación · Opción 11:00…Objetivo 12:00…Opción 13:00 | Пункт / всего · Отрезок km · Набор / сброс m · Вода на отрезок ml · сравнение · Вариант 11:00…Целевой вариант 12:00…Вариант 13:00 |
| 表体 7 行 | 站点名为 GPX 原文，起终点后缀为 `salida` / `meta` | 起终点后缀 `старт` / `финиш`，站点名为 GPX 原文 |
| 计算说明（展开） | 8 条全为西语，出处条为 “…del Institute of Endurance Science and Technology (IEST). No es la salida oficial de RunArt.Net.” | 8 条全为俄语，出处条为 “…от Institute of Endurance Science and Technology (IEST). Не официальный результат RunArt.Net.” |
| 导出/工具条 | SVG / PNG / CSV / Fondo de pantalla / Colores del gráfico / Imprimir | SVG / PNG / CSV / Обои / Цвет графика / Печать |
| 结果区中文残留 | 仅 GPX 原始数据：文件名 `且听风吟60K`、站点名 `CP1上凡村` 等 7 处 | 同上 7 处 |
| 横向溢出 | `scrollWidth 1425 / innerWidth 1440`，无 | 同左 |
| console error | 0 | 0 |
| 结果截图 | `i18n-es-result-desktop.png`、`i18n-es-result-desktop-full.png` | `i18n-ru-result-desktop.png`、`i18n-ru-result-desktop-full.png` |

SVG 导出（点击 `button[data-export="svg"]`）：两种语言均触发 `blob:` 下载且 `download.failure() === null`，保存到 `/tmp/i18n-acceptance/downloads/{es,ru}-export.svg`（约 446 KB）：
- es：`且听风吟60K-tabla-de-ritmo.svg`
- ru：`且听风吟60K-таблица-темпа.svg`

结果页语言热切换抽查（同一结果不重新生成，仅切下拉）：en / es / fr / de / pt / it / ru / zh 的表头、概览、剖面说明、计算说明全部跟随语言；非中文界面结果区的中文仅剩 GPX 原始文件名与站点名。

补充证据截图（**1680×1010**，非 1440 视口，展开“计算说明”后截取）：`i18n-ru-result-notes-desktop.png`、`i18n-es-result-notes-desktop.png`。

## 用例 5：console 错误

- 桌面 8 语言首屏：每次 0；移动 4 语言：0；切换交互：0；es/ru 生成与 SVG 导出：0；结果页 8 语言热切换：0。
- 合计 **0 个 JS 报错**。
- 采集方式：`page.cdp("egoAutomated.disable")` + `Runtime.enable` + `Log.enable`，统计 `Runtime.exceptionThrown`、`Runtime.consoleAPICalled(type=error)`、`Log.entryAdded(level=error)`；已用注入 `console.error` / 未捕获异常探针确认采集链路有效（探针计入 2 条后清空，不混入上表计数）。

## 发现的问题（均非阻塞，未改 `web/`、`tests/`）

1. **SVG 导出与 `<desc>` 用中文标点拼接（所有非中文语言）** — `web/pace-svg.js:107` 以 `；` 连接 metadata/legend 并以 `。` 收尾，不随语言变化。ru 导出 `<desc>`：`Старт: 06:00. Все времена — местное время гонки.；Вода (ml): …по питью.；Сверху: время прибытия (местное)；…последняя — финиш)。`；es 同现 `；` 与 `。`。证据：`/tmp/i18n-acceptance/downloads/ru-export.svg`、`es-export.svg`。同时 en / es / pt 的 `svg.metadata` 使用全角空格 `　`(U+3000) 分隔，而 fr / de / it 用 `·`、ru 用句点，分隔符不统一。
2. **pt / it / ru 结果页“说明段落”句间缺空格** — `web/i18n.js` 的 `result.noteElevation`、`result.noteStop`、`result.noteCutoffUnchecked` 在这些语言缺尾随空格（en/es/fr/de 有），`web/app.js` 用 `innerHTML` 直接拼接 `<strong>` 标签，于是出现粘连：ru 3 处 `10 m.Заполнено`、`финиша.Отсечки`、`задано.Вода`；pt 3 处 `10 m.217 pontos`、`prova.Limites`、`limite.A água`；it 2 处 `10 m.Sono`、`arrivo.Tempi`。证据截图：`i18n-ru-result-desktop.png`、`i18n-ru-result-notes-desktop.png`。
3. **fr 手写副标未本地化** — `hero.labelRoute` 在 fr 仍为英文 `your trail, your rhythm`（es/de/pt/it/ru 均已本地化，zh/en 保留英文为该键设计）。证据截图：`i18n-fr-home-desktop.png`。
4. **移动端 390 px 首屏 hero 说明文字与手绘山脊/太阳图案重叠更明显（观察项）** — 法/德/葡/俄文案行尾达 267–269 px，压到太阳光芒与山脊线条（`i18n-pt-home-mobile.png`、`i18n-de-home-mobile.png`、`i18n-fr-home-mobile.png`、`i18n-ru-home-mobile.png`）。en 基线（`i18n-final-en-mobile-top.png`）同样存在轻度相触（行尾 257 px），zh 为 202 px；文字始终在图案上层、可读，属既有版式在长文案下的加重。

## 其它观察（非缺陷）

- 1440 桌面下 `.table-scroll`（`overflow-x: auto`）内 5 档目标列需横向滑动，es/ru 结果图最右一列处于滚动区边缘；1680 宽下 5 列全部可见（见 `-result-notes-desktop.png`）。属既有移动端优先的表格设计。
- 截图右下角黑色气泡（“本页未拦截 AI” / “0”）来自 ego-browser profile 的浏览器扩展，非站点元素。
- 中文首页隐私提示显示 `form.privacyCached`（“页面已缓存，断网也能计算”），因 Service Worker 已注册，属既有行为。
