# Bookmark Cleanup · 书签清理

[English](README.md) · **简体中文**

> 像刷短视频一样，清理你的浏览器书签。

**v1.1.0** · Manifest V3 · Chrome 116+ / Edge 116+ · MIT · [官网](https://bookmark-cleanup.mynav.top/zh/) · [版本历史](https://github.com/amujack/Bookmark-cleanup/releases)

---

## 下载

| | |
|---|---|
| **直接下载** | [bookmark-cleanup-1.1.0.zip](https://bookmark-cleanup.mynav.top/download/bookmark-cleanup-1.1.0.zip)（解压后「加载已解压的扩展程序」） |
| **Chrome 应用商店** | _审核中_ |
| **Edge 加载项** | _审核中_ |
| **所有版本** | [Releases](https://github.com/amujack/Bookmark-cleanup/releases) |
| **官网** | [bookmark-cleanup.mynav.top](https://bookmark-cleanup.mynav.top/zh/) |

从 zip 安装：打开 `chrome://extensions`（或 `edge://extensions`）→ 打开右上角「开发者模式」→「加载已解压的扩展程序」→ 选中解压出来的文件夹。选中的目录里必须能直接看到 `manifest.json`。

直接下载走 Cloudflare，国内访问通常比 GitHub 快；两个地址是同一个构建产物。

---

## 它做什么

| | |
|---|---|
| **读取** | 当前浏览器书签，或任意浏览器导出的 `.html`（Netscape 书签格式，UTF-8 / GBK 自动识别） |
| **体检** | 书签总数、分类数、重复组、域名 TOP（带占比条）、空分类 |
| **逐张清理** | 随机顺序，一次一张卡片，带页面实时预览。删除 / 保留 / 改分类，30 步撤销，支持滚轮、键盘、触屏。任何时候都能「保留进度，进入下一步」，剩下的保持原样 |
| **写回** | 覆盖「书签栏 + 其他书签」（「移动端书签」为可选开关，默认关闭），写回前自动备份并要求手动输入 `DELETE` |
| **导出** | 标准 `.html`，Chrome、Edge、Firefox、Safari 均可导入 |

全部在本地运行。没有账号，没有服务器，没有统计埋点。

---

## 三个关键实现

下面三处是这个项目真正值得看的地方。

**预览是「海报优先，iframe 其次」。** 跨域站点的 `X-Frame-Options` 会让大量网站拒绝被嵌入，而父页面**没有任何可靠办法**判断「被拒绝了」——错误页同样会触发 `load` 事件。所以卡片先显示抓取到的封面图，只有响应头证明允许嵌入时才挂 iframe：

```js
const csp = headers.get('content-security-policy') || '';
const blocked =
  /deny|sameorigin/i.test(headers.get('x-frame-options') || '') ||
  /frame-ancestors\s+(?:'none'|'self')/i.test(csp);
```

拿不到响应头（未授予域名权限）时，退回内置的「常见拒帧域名表」加超时判断。卡片不会停在白屏上。

**写回是原子操作。** 新书签树先完整写进一个临时目录，校验节点数量通过后，才替换原目录。任何一步失败只删临时目录，真实书签一字未动。`extension/tests/writer.html` 专门断言了这条，包括「写到第 4 条时抛错」的模拟。

**语言切换没用 `chrome.i18n`。** `chrome.i18n` 跟随浏览器 UI 语言、切换要重启，满足不了「用户可切换」这个需求。界面文案放在 `extension/src/i18n/{en,zh}.json`，选择存在 `chrome.storage`，即时生效；`chrome.i18n` 只留给商店展示的名称与描述。

---

## 隐私

书签只在浏览器 profile 内处理与存储。没有服务器，安装时不发起任何网络请求，没有统计。卸载扩展即清除其数据。

完整说明：[隐私政策](https://bookmark-cleanup.mynav.top/zh/privacy/)

## 权限

| 权限 | 用途 |
|---|---|
| `bookmarks` | 读取书签树；仅在用户明确确认后写回 |
| `storage`、`unlimitedStorage` | 设置、清理会话、快照、有上限的预览缓存 |
| `favicon` | 每个书签的站点图标，由浏览器本地解析 |
| `http://*/*`、`https://*/*`（可选） | 仅用于页面预览：读取标题、描述、封面图，避免卡片空白。默认不授予 |

安装时**不申请任何主机权限**。可选的域名权限只在你打开「页面预览」的那一刻才询问；拒绝也照常能用，只是卡片显示为域名首字母占位。

---

## 本地开发

```bash
npm test        # 核心逻辑断言（URL 归一化、去重、队列、决策）
npm run build   # 从 tools/content/*.mjs 渲染 site/
npm run check   # 爬站自检：内链、canonical、hreflang、JSON-LD、标题/描述宽度
npm run zip     # 重新打包 site/download/bookmark-cleanup-1.1.0.zip
npm run assets  # 重新生成图标与 OG 图（需 Python + Pillow）
npm run preview # 重新生成 extension/tests/preview.html 的测试数据
```

扩展本身没有构建步骤：纯 ES 模块 + CSS。改完文件在扩展页点刷新即可。

浏览器测试页（先起静态服务：`python -m http.server 8766 --directory extension`）：

- `/tests/index.html` — HTML 导入导出往返
- `/tests/writer.html` — 用 stub 的 `chrome.bookmarks` 跑写回与失败回滚
- `/tests/preview.html?screen=report|swipe|write` — 真实界面 + 假书签树，用来核对视觉

## 目录结构

```
extension/            可直接加载的扩展，零构建
  manifest.json
  _locales/           商店展示的名称与描述（chrome.i18n）
  src/
    i18n/             en.json、zh.json —— 界面文案唯一来源
    shared/           url、bookmarks、html-io、writer、store、preview、i18n
    background/       service worker（首次安装写入默认设置）
    popup/            工具栏弹窗
    app/              全屏清理界面
    options/          设置页
  tests/              浏览器里跑的测试页
site/                 构建后的静态站（Cloudflare Pages 的站根，原样部署）
tools/                构建与测试脚本、内容源
PLAN.md               产品与技术方案
DEPLOY.md             部署与上线手册
CHANGELOG.md          版本记录
```

## 部署站点

站点是纯 HTML/CSS/JS，没有框架、没有打包器。构建产物已提交到仓库，所以 Cloudflare Pages 只负责发文件、不跑构建。

Cloudflare Pages → *Connect to Git* → 选本仓库，配置：

| 字段 | 值 |
|---|---|
| Framework preset | None |
| Build command | （留空） |
| Build output directory | `site` |

之后每次 push 到 `main` 自动重新部署。域名、TLS、尾斜杠行为、搜索引擎提交、商店审核的完整步骤见 `DEPLOY.md`。

**尾斜杠**：Cloudflare Pages 对目录型页面会补尾斜杠（`/terms` → 301 → `/terms/`）。站内所有 canonical、hreflang、sitemap 条目和链接都已带尾斜杠。新增页面时请保持这条规则，见 `tools/site.config.mjs` 与 `tools/build-site.mjs`。

## 商店链接

`tools/site.config.mjs` 里的 `chromeStore` / `edgeStore` 为空时，官网所有安装按钮自动降级为 zip 下载并在文案里说明。审核通过后填入真实链接，跑一次 `npm run build`，按钮会自动切回商店。

## 参与贡献

欢迎提 issue 和 PR。涉及 `extension/src/shared/writer.js` 的改动，请附一个能证明「失败后原书签树仍然完好」的测试。

**不要提交真实的书签导出文件。** 测试用的 `.html` / `.json` 备份里包含完整的浏览记录，`.gitignore` 已挡住常见的命名（`bookmarks-*.html`、`*-backup-*.json`），但改名之后就挡不住了。提交前用 `git status` 看一眼。

安全问题请看 [SECURITY.md](SECURITY.md)，不要开公开 issue。

## 许可

MIT © 2026 mynav · support@mynav.top
