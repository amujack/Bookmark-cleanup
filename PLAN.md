# Bookmark Cleanup — 产品与技术方案

> 一句话定位：**像刷短视频一样清理浏览器书签。**
> 一次只看一个书签，上滑删除、下滑保留，把"清理 2000 个书签"从一件拖延半年的事，变成 3 分钟刷完的事。

- 产品名：**Bookmark Cleanup**（中文名：书签清理）
- 仓库：https://github.com/amujack/Bookmark-cleanup
- 官网：https://bookmark-cleanup.mynav.top/ （全部小写 + 结尾斜杠）
- 形态：Chrome / Edge 扩展（Manifest V3，一套代码）+ 纯静态官网（Cloudflare Pages）
- 语言：中英双语，**默认英文**，用户可切换
- 开发者：**mynav** · 联系：**support@mynav.top**

> **决策已定稿（v1.1）**：Chrome + Edge 双端（Firefox 不做）；预览为**海报图 + 自动载入 iframe**，无需点击；写入范围默认「书签栏 + 其他书签」，「移动端书签」为可选开关，默认关闭；官网除三个基础页外，增加指南长文矩阵（4 篇 × 2 语），承担 SEO/GEO 的长尾流量。

---

## 1. 卖点与定位

### 1.1 用户真实痛点

浏览器书签的真实状态不是"整理得很整齐"，而是：

1. **不敢清** —— 打开书签管理器，看到几千条平铺列表，无从下手，关掉。
2. **重复多** —— 同一个页面被收藏 3~5 次，散落在不同文件夹，自己不知道。
3. **整理成本高** —— 内置管理器要"右键 → 剪切 → 找文件夹 → 粘贴"，一条 15 秒，1000 条 = 4 小时。
4. **决策疲劳** —— 列表式界面天然要求"看完全部再决定"，而人一次只能做一个决策。

### 1.2 我们的解法（核心洞察）

> **不要给用户一个"列表"，要给用户一个"动作流"。**

内置管理器把用户放在**管理者**位置（我要规划分类体系），短视频把用户放在**反应者**位置（这个我要 / 这个我不要）。后者的认知负荷低一个数量级。

| 维度 | 浏览器内置管理器 | Bookmark Cleanup |
|---|---|---|
| 呈现 | 树形/列表，一次看到 N 条 | 全屏单卡片，一次 1 条 |
| 操作 | 右键菜单 → 剪切 → 粘贴 | 上滑删除 / 下滑保留 |
| 节奏 | 用户自己找下一条 | 自动推进，滚轮即下一篇 |
| 分类 | 拖拽进文件夹 | 卡片内一键改分类 / 新建分类 |
| 重复项 | 无感知 | 自动识别并聚合，一键去重 |
| 完成感 | 无 | 进度条 + 已清理计数 + 结束页统计 |

### 1.3 三个不可替代的卖点（用于官网 Hero 与商店描述）

1. **Swipe to clean** —— 唯一一个把书签清理做成"信息流"的工具。滚轮向下 = 下一个，向上滑 = 删除。
2. **Duplicate radar** —— 智能 URL 归一化（忽略 utm 参数、www、锚点、参数顺序）自动找重复，不只是字符串相等。
3. **Safe write-back** —— 写回浏览器前自动生成 HTML+JSON 双份备份，写入采用"暂存目录原子替换"，中断可一键还原。**（这条是转化关键：用户最大的恐惧是"把我书签搞没了"）**

补充承诺：**书签数据 100% 留在本地，不上传任何服务器。**

---

## 2. 竞品与差异

| 类型 | 代表 | 弱点 |
|---|---|---|
| 内置管理器 | Chrome Bookmark Manager | 无去重、无批量、交互重 |
| 死链检查类 | 各类 Bookmark Checker | 只查死链，不解决"舍不得删" |
| 整理类 | Raindrop / Pocket | 是"再存一遍"，不是"清掉旧的" |
| 标签页类 | Session managers | 不碰书签树 |

**空位**：没有人做"决策流"形态的书签清理。这就是我们要占的位。

---

## 3. 技术选型与硬约束

### 3.1 扩展技术栈

| 项 | 选择 | 理由 |
|---|---|---|
| 规范 | Manifest V3 | Chrome Web Store 唯一可选 |
| 语言 | 原生 ES Modules + JSCSS，**零构建** | 仓库可直接 clone 加载，降低贡献门槛；无 node_modules |
| 状态 | `chrome.storage.local` + IndexedDB（大缓存） | 会话状态要跨页面保留；预览图缓存走 IndexedDB |
| UI | 手写 CSS（Grid/Flex + CSS 变量）+ 原生 DOM | 单卡片动效需要精细控制，框架反而添乱 |
| 动画 | CSS transform + `requestAnimationFrame`，**不用动画库** | 60fps 滑动，包体积 <100KB |
| 图标 | 内联 SVG symbol sprite | 无网络请求、无图标字体 |

> 不用 React/Vue 是刻意决定：这个产品的界面只有 4 个屏，最大性能压力在"5000 条书签的列表渲染"和"滑动动画"，这两件事框架都帮不上忙。

### 3.2 关键平台约束（必须在设计阶段就吃下）

**A. `chrome.bookmarks` 只能操作"当前浏览器"，不能操作其他浏览器。** 所以"导入 HTML 书签"是跨浏览器的唯一通道 —— 这就是需求里那条必须做扎实。

**B. 根目录不可删。** `1` = 书签栏，`2` = 其他书签，`3` = 移动端书签。只能删/移动它们的子节点。写入方案必须绕开这一点（见 §6）。

**C. iframe 会被大量站点拒绝。** `X-Frame-Options: DENY/SAMEORIGIN`、`frame-ancestors` CSP 会让 iframe 白屏。**没有任何 API 能可靠检测"被拒绝"**（跨域下 `load` 事件照样触发，内容不可读）。因此必须做降级体系，不能赌 iframe（见 §5.3）。

**D. `chrome.i18n` 不支持运行时切语言。** 它按浏览器 UI 语言在启动时锁定，切语言要重启浏览器。**所以不能用 `chrome.i18n` 做产品内语言切换**，必须自建词典（见 §8）。

**E. 覆盖写入是破坏性操作。** 数千条书签的重建涉及数千次异步 API 调用，中途失败会留下半成品树。必须做事务化（见 §6）。

**F. Cloudflare Pages 强制尾斜杠。** 目录式页面 `/terms/index.html` 会被 301 到 `/terms/`。所有 canonical、hreflang、内链、sitemap 必须统一带尾斜杠，否则会产生大量"重复 URL"和 Search Console 里的重定向报告（见 §10.5）。

---

## 4. 产品结构（4 个屏）

```
[0] 欢迎 / 数据源
     ├─ 读取当前浏览器书签（默认）
     └─ 导入 HTML 书签文件（拖拽 or 选择）
            ↓
[1] 体检报告（Insights）
     总数 / 分类数 / 重复组数（可一键去重）/ 域名 Top N / 空文件夹
     主 CTA：开始清理（随机洗牌）
            ↓
[2] 滑动清理（Swipe）  ← 核心屏，占 80% 开发量
     单卡片 + 四个动作 + 进度条 + 撤销
            ↓
[3] 写回 / 导出
     覆盖写入浏览器（含备份提示）/ 导出 HTML
            ↓
[4] 完成页（可选）
     删了 X 条、合并 Y 组重复、剩余 Z 条 → 引导去 mynav.top
```

### 4.1 屏 [1] 体检报告的信息设计

不只是"显示数字"，每个数字都要**可行动**：

| 指标 | 展示 | 可行动作 |
|---|---|---|
| 书签总数 | 2,431 | — |
| 分类数（文件夹） | 87（其中空文件夹 12） | 一键清理空文件夹 |
| 重复链接 | 214 条，分布在 96 组 | 查看重复组 → 一键去重（可选保留策略） |
| 独立域名 | 612 | Top 10 域名条形图 → 点进去按域名批量清理 |
| 从未访问/最老 | 可选，需额外权限 | 暂不做，V2 候选 |

**"同域名链接信息"** 就落在这里：Top 域名 + 每个域名的条数 + 占比条。点某个域名 → 进入该域名的子集滑动流（这个二次入口体验极好，用户会想"我把某乎的收藏清一清"）。

### 4.2 屏 [2] 滑动清理的交互规格

| 输入 | 行为 |
|---|---|
| 滚轮向下 / `↓` / `Space` / 下滑手势 | 下一个（**保留**） |
| 滚轮向上 / `↑` | 上一个（回看，不改变已做的决定） |
| `Delete` / `Backspace` / 上滑手势 | 删除（进回收站，可撤销） |
| `C` / 点"分类"按钮 | 打开分类抽屉：现有文件夹树 + 搜索 + "＋新建分类" |
| `O` / `Enter` | 在新标签打开该链接（不计为决定） |
| `Z` / `Ctrl+Z` | 撤销上一步（栈深 30） |
| `Esc` | 退出，回到报告页（保留进度） |
| 触控板横滑 | 左滑删除 / 右滑保留（可关） |

**卡片构成（自上而下）**：
```
┌──────────────────────────────┐
│ ●●●○○○○○  进度  │ 12 已清理  │  ← 顶部：进度 + 计数
├──────────────────────────────┤
│                              │
│        [ 站点预览区 ]         │  ← 60% 高度：见 §5.3 三层降级
│                              │
├──────────────────────────────┤
│ Example Article Title        │  ← 标题（2 行截断）
│ example.com · 3 天前 · 科技  │  ← 域名 / 加入时间 / 当前分类
│ 同域名还有 4 个 ›            │  ← 域名聚合入口
├──────────────────────────────┤
│  [删除]   [分类]   [下一个]   │  ← 三个主按钮
└──────────────────────────────┘
```

**视觉语言**：深色卡片 + 浅色文字（即使浅色主题下也保持卡片区深色，这是"短视频"仪式感的来源）；删除按钮红色、保留按钮绿色（符合中文用户涨红跌绿的直觉，同时英文站也用 danger/success 语义色）；圆角 20px；卡片切换用 `translateY + scale(0.96→1) + opacity`，280ms `cubic-bezier(.22,1,.36,1)`。

**节奏感设计（决定成败的细节）**：
- 决定后卡片立即飞出，下一张从底部 12px 处淡入 —— 间隔固定 180ms，**不要等网络**。预览图异步补位。
- 连续删除时顶部计数做数字滚动动画，制造"爽感"。
- 每 50 条插入一个"里程碑"轻提示（"已清理 50 条 🎉"），避免长流程疲劳。
- 全部刷完 → 结束页展示前后对比："2,431 → 2,218"。

---

## 5. 数据层与核心算法

### 5.1 领域模型

```js
// 统一的内部表示，书签树 / 导入的 HTML 都归一化成这个
Node = {
  id: string,              // 浏览器 id 或本地生成 "imp_<n>"
  type: 'folder' | 'bookmark',
  title: string,
  url?: string,            // bookmark 才有
  parentPath: string[],    // ['书签栏','技术','前端']，用于写回时重建
  dateAdded?: number,      // ms
  source: 'browser' | 'import'
}

Session = {
  id, startedAt, seed,               // 洗牌种子，可"重开本轮"
  queue: string[],                   // 洗牌后的 node id 顺序
  cursor: number,
  decisions: { [nodeId]: 'keep' | 'delete' | { moveTo: path[] } },
  undoStack: Action[],
  stats: { total, decided, deleted, moved, deduped }
}
```

`Session` 存 `chrome.storage.local`，每 10 次决定落盘一次（防浏览器崩溃丢进度），`beforeunload` 再flush一次。

### 5.2 URL 归一化（去重的核心）

不做"字符串包含"，做**语义相等**：

```js
function normalizeUrl(raw, opts) {
  const u = new URL(raw);
  u.hash = '';                                     // 丢锚点
  if (opts.ignoreWww) u.hostname = u.hostname.replace(/^www\./, '');
  u.hostname = u.hostname.toLowerCase();
  u.protocol = opts.httpEqualsHttps ? 'https:' : u.protocol;
  // 丢追踪参数
  const TRACKING = /^(utm_|fbclid|gclid|msclkid|spm|scm|ref_?$|ref_src|share_?source|from$|source$|_hsenc|vero_id|mc_cid|mc_eid|igshid|si$|feature$)/i;
  const params = [...u.searchParams].filter(([k]) => !TRACKING.test(k)).sort(([a],[b]) => a < b ? -1 : 1);
  u.search = new URLSearchParams(params).toString();
  // 结尾斜杠：根路径保留，其余去掉
  u.pathname = u.pathname.replace(/\/+$/, '') || '/';
  return u.toString();
}
```

再叠一层**站点级等价**（用户可开）：
- `youtube.com/watch?v=ID` 忽略 `&t=`、`&list=`
- `bilibili.com/video/BVxxx` 忽略 `?p=`、`&spm_id_from=`
- `github.com/x/y` 忽略 `/tree/main` 之后的 `#readme`、`?tab=`
- 通例：`?p=`、`?page=` 不计入等价（分页不同内容）

**保留哪一条**（"去重"不能随机杀）：
| 策略 | 规则 | 默认 |
|---|---|---|
| 最早收藏 | `dateAdded` 最小 | ✓ |
| 分类最深 | `parentPath.length` 最大（更有信息量） | |
| 标题最完整 | `title.length` 最大 | |

**呈现方式**：不静默删除。报告页显示"96 组重复，可合并 118 条"，点开可看每组的前后对比，确认后执行。滑动流里对重复项显示"⚠ 重复 · 同组还有 2 条"，让用户自己判断。

### 5.3 预览区的三层降级（技术难点，必须写清）

因为 iframe 不可靠，采用**海报图 + iframe 叠加**方案：

| 层级 | 触发条件 | 实现 | 覆盖率 |
|---|---|---|---|
| L0 静态卡 | 默认 | 大号域名首字母块 + 渐变底色 + favicon + 标题 | 100% |
| L1 海报图 | 授予可选域名权限后自动 | Service Worker `fetch(url)` → 正则取 `og:image` / `og:description` / `<title>` / `theme-color`，图存 IndexedDB | ~85% |
| L2 实时页 | **卡片激活后自动挂载**（延迟 200ms） | `<iframe sandbox="allow-scripts allow-same-origin allow-forms allow-popups">`，海报图垫底；判定为不可框架时不挂 | ~40% |

favicon 用 MV3 原生能力，无需任何主机权限：
```js
chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=64`)
```

**自动 iframe 的前提：先探测，再决定是否挂载**

不能靠猜（跨域无法读 iframe 内容，`load` 事件对错误页也会触发）。做法是授予可选域名权限后，由 Service Worker `fetch(url)` 读响应头 —— 扩展页持有主机权限时不受 CORS 限制：

```js
const csp = h.get('content-security-policy') || '';
const blocked =
  /deny|sameorigin/i.test(h.get('x-frame-options') || '') ||
  /frame-ancestors\s+(?:'none'|'self')/i.test(csp);
```

- 命中 → **不挂 iframe**，直接定格海报图。跳过白屏等待，体感反而更快。
- 未命中 → 自动挂 iframe，海报图垫在下面，加载完成后淡出。
- 未授权 → 用内置「常见拒帧域名表」（google / youtube / x / github / taobao / zhihu / bilibili…）+ 2.5s 超时启发式，超时退回海报。

保留「在新标签打开」按钮作为兜底出口（卡片内无法完成登录/支付等交互时用），但这是旁路，不是主路径。

### 5.4 洗牌

Fisher–Yates + 可复现种子（`seed` 存 Session），保证"退出再进来是同一轮"。洗牌策略可选：
- **纯随机**（默认，符合"刷"的心智）
- **同域名不连续**：避免连续 10 张都是某乎，破坏惊喜感 → 实现为"同 host 间隔 ≥ 3"
- **按域名聚类**（部分用户想集中清某站）

### 5.5 性能预算

| 场景 | 目标 |
|---|---|
| 读取 5000 条书签并建索引 | < 800ms |
| 解析 5MB HTML 书签文件 | < 1.2s（`DOMParser` + DocumentFragment） |
| 滑动切换一帧 | < 16ms（只改 transform/opacity，DOM 复用 3 张卡） |
| 去重 5000 条 | < 200ms（Map 分桶，O(n)） |
| 写回 2000 条 | < 20s，带进度条与取消 |

---

## 6. 写回浏览器（最高风险模块）

### 6.1 用户心智防线：先备份，后写入

写入前必须经过一个**不可跳过的确认屏**：

```
⚠ 即将覆盖你的书签
这会把当前浏览器的书签栏和其他书签，替换为本次整理后的结果。
封面数量：2,218 条 / 312 个分类

[x] 已自动备份到本机（bookmarks-backup-20261202-1938.html）
    [打开备份文件夹]  [重新备份]

我现在要输入 DELETE 才能继续：____________
```

- 自动备份 = `chrome.bookmarks.getTree()` → 生成 **Netscape Bookmark HTML**（可被任何浏览器导入）+ **JSON 快照**（可无损还原），两者都用 `chrome.downloads` 落到默认下载目录（或 `showSaveFilePicker`）。
- 快照同时存一份到 `chrome.storage.local`（滚动保留最近 3 份），支持"从快照一键还原"。
- 输入确认词（`DELETE` / `删除`）是为了打断"手快点确定"的行为。这条看着反体验，实际是**降低差评率的关键**。

### 6.2 原子替换流程

```
1. 生成 plan：目标树（folder 层级 + bookmark 顺序）
2. 建暂存根：chrome.bookmarks.create({ parentId:'1', title:'__BC_STAGING__' }) → stagingId
3. 递归写暂存：按 plan 建文件夹与书签（并发 8，队列节流）
        → 全部成功后校验：staging 子树节点数 === plan 节点数
4. 清空目标：对 '1' 和 '2' 的每个子节点 removeTree（保留 '3' 移动端书签，可配置）
5. 搬移：把 staging 的直接子节点 move 到 '1'
6. 删除 staging
7. journal 标记完成，清理快照保留最新 1 份
```

**关键点**：
- 第 3 步失败 → 直接 `removeTree(stagingId)`，**原书签树完全未被触碰**，用户零损失。这是"暂存区"的全部价值。
- 第 4~5 步之间若崩溃（浏览器被杀）→ 靠 `journal`（存在 storage，每步写状态）在下次启动时提示："检测到未完成的写入，是否从备份还原？"
- 顺序保留：Chrome 的 `index` 参数可指定插入位置，保证顺序与整理结果一致。
- 移动端书签（`3`）默认**不动**（那通常来自手机同步，覆盖会造成跨设备混乱）。
- 空文件夹：默认不写回（顺带完成一次清理），可开关。

### 6.3 导出

导出即生成标准 Netscape HTML：
```html
<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><H3>Tech</H3>
  <DL><p>
    <DT><A HREF="https://..." ADD_DATE="1700000000">Title</A>
  </DL><p>
</DL><p>
```
必须严格符合这个格式 —— Firefox/Safari/Edge 全部认这个"事实标准"。

### 6.4 导入解析

`DOMParser` 解析 → 递归 `<DL>/<DT>`。要处理的坑：
- 属性大小写不统一（`ADD_DATE` / `add_date`）、`ICON` 里可能有 base64 大图（丢弃，避免膨胀）
- 嵌套 `<DL>` 缺失闭合（宽容解析：遇 `<DT>` 就 pop 到合适层级）
- 编码：文件是 UTF-8 但声明可能缺失；中文标题乱码时按 GBK 兜底重试（`TextDecoder('gbk')`）
- 超大文件：`FileReader` + 分块，避免主线程卡死（>20MB 时用 Worker）

---

## 7. 权限与隐私（决定过审与口碑）

```json
{
  "manifest_version": 3,
  "name": "__MSG_extName__",
  "description": "__MSG_extDesc__",
  "default_locale": "en",
  "version": "0.1.0",
  "permissions": ["bookmarks", "storage", "unlimitedStorage", "favicon"],
  "optional_host_permissions": ["https://*/*", "http://*/*"],
  "action": { "default_popup": "src/popup/index.html" },
  "options_page": "src/options/index.html",
  "background": { "service_worker": "src/background/sw.js", "type": "module" },
  "icons": { "16": "...", "32": "...", "48": "...", "128": "..." },
  "minimum_chrome_version": "116"
}
```

**设计原则：默认零网络能力。**
- 不申请 `<all_urls>`，改为 `optional_host_permissions`，在用户第一次想看"真实预览"时才申请，并明确文案："仅用于读取页面标题/封面图，数据存本地，不上传。"
- 无 `chrome.identity`、无 `tabs`（书签 API 自带 url，不需要读标签页）、无 `history`。
- 无自建统计：商店后台数据足够；官网用 Cloudflare Web Analytics（无 Cookie、无跨站追踪）。
- 隐私政策里逐条对应权限写清用途（Chrome 审核会逐个权限点开看）。

---

## 8. 双语方案（扩展 + 官网统一）

### 8.1 为什么不用 `chrome.i18n`

`chrome.i18n` 依据浏览器 UI 语言，**运行时无法切换**（需重启）。需求明确要"用户可切换"，所以：

- **自己实现 i18n**：JSON 词典 + `storage.locale`（`'en' | 'zh'`），默认 `en`。
- `chrome.i18n` 只保留给**商店列表**（扩展名/描述），即 `_locales/en/messages.json` 与 `_locales/zh_CN/messages.json`，保持商店展示正确。

### 8.2 词典结构（扁平 key，便于 diff）

```json
{
  "app.name": "Bookmark Cleanup",
  "nav.start": "Start cleaning",
  "swipe.delete": "Delete",
  "swipe.keep": "Keep",
  "report.duplicates": "{n} duplicate bookmarks in {g} groups",
  "write.confirm.hint": "Type DELETE to continue"
}
```
- 只支持 `{n}` 单变量插值，够用且不会引入 ICU 复杂度。
- key 用点号分组，**扩展与官网共用同一份源**（`shared/i18n/en.json` / `zh.json`，官网构建时直接内联，保证文案永不漂移）。
- 缺 key 时回落英文并 `console.warn`，开发期用脚本 `npm run check-i18n` 对比两语 key 集合（纯 node，无依赖）。

### 8.3 语言切换的持久化

- 扩展：`storage.locale`，所有页面启动时读一次，切换后广播 `BroadcastChannel('bc-locale')` 让其他界面即时更新。
- 官网：不用 JS 切换，用**独立 URL**（`/` 英文，`/zh/` 中文），见 §10.1。这是 SEO 唯一正确做法。

---

## 9. 目录结构

```
Bookmark-cleanup/
├─ extension/                     # 可直接"加载已解压的扩展程序"
│  ├─ manifest.json
│  ├─ _locales/{en,zh_CN}/messages.json
│  ├─ src/
│  │  ├─ shared/
│  │  │  ├─ i18n.js               # 词典加载 + t() + 语言切换
│  │  │  ├─ bookmarks.js          # 读树 / 归一化 / 去重 / 域名聚合
│  │  │  ├─ html-io.js            # Netscape HTML 导入导出
│  │  │  ├─ writer.js             # 原子写入 + journal + 回滚
│  │  │  ├─ store.js              # storage/IndexedDB 封装
│  │  │  └─ ui.js                 # 组件：抽屉/Toast/进度条
│  │  ├─ background/sw.js         # 预览抓取、下载、消息路由
│  │  ├─ popup/                   # 小弹窗：统计摘要 + 进入清理
│  │  ├─ app/                     # 主界面（tab 页，全屏）
│  │  │  ├─ index.html
│  │  │  ├─ app.css
│  │  │  └─ screens/{welcome,report,swipe,write,done}.js
│  │  └─ options/                 # 设置：语言/去重策略/预览开关
│  ├─ assets/icons/
│  └─ tests/                      # 纯浏览器测试页（无框架）
├─ site/                          # Cloudflare Pages 根目录
│  ├─ index.html                  # 英文首页
│  ├─ terms/index.html
│  ├─ privacy/index.html
│  ├─ zh/index.html
│  ├─ zh/terms/index.html
│  ├─ zh/privacy/index.html
│  ├─ 404.html
│  ├─ assets/{css,js,img}/
│  ├─ robots.txt
│  ├─ sitemap.xml
│  ├─ llms.txt
│  ├─ _headers
│  └─ _redirects
├─ shared/i18n/{en.json,zh.json}  # 扩展与官网共用词条
├─ docs/screenshots/
├─ PLAN.md                        # 本文件
├─ README.md                      # 双语 README（英文在前）
└─ LICENSE                        # MIT
```

---

## 10. 官网方案

### 10.1 URL 与语言架构（SEO 地基）

| 页面 | 英文 | 中文 |
|---|---|---|
| 首页 | `/` | `/zh/` |
| 用户协议 | `/terms/` | `/zh/terms/` |
| 隐私政策 | `/privacy/` | `/zh/privacy/` |

规则：
1. **默认英文在根路径**，中文在 `/zh/` 子目录 —— 与"默认英文"的产品设定一致，且英文 URL 最短最利于分享。
2. **每个页面互相 hreflang**，并设 `x-default` → 英文。
3. **语言切换是 `<a href>`，不是 JS**，爬虫可跟随、用户可收藏。
4. **不做自动跳转**。仅在 `navigator.language` 以 `zh` 开头且用户首次访问时，顶部显示一条可关闭的提示条："有中文版 →"，点击才跳 `/zh/`。自动 302 会让 Google 只索引一个语言版本，也破坏可分享性。
5. 中文页 URL 用英文 slug（`/zh/terms/`），不用拼音 —— 保持一致性与可读性。

### 10.2 首页信息架构（英文版，中文同构）

```
0. Header：Logo · Features · How it works · FAQ · [中文] · [Add to Chrome]
1. Hero
   H1: Clean up your bookmarks like scrolling short videos.
   Sub: One bookmark at a time. Swipe down to keep, swipe up to delete.
        2,000 bookmarks in 3 minutes — with automatic duplicate detection
        and a safe, reversible write-back.
   [Add to Chrome — Free]  [See how it works ↓]
   右侧/下方：卡片式产品截图（就是滑动清理界面）
2. Problem（三段短文案，命中搜索意图）
   "Your bookmark bar is a graveyard." / 三个数据点
3. Features（6 个卡片，图标 + 一句话 + 一句补充）
   ① Swipe to clean ② Duplicate radar ③ Same-domain view
   ④ One-tap re-categorize ⑤ Reversible write-back ⑥ 100% local
4. How it works（3 步 + 截图）
5. Comparison table：vs Chrome's built-in Bookmark Manager
6. FAQ（8 条，FAQPage 结构化）
7. Install（三种安装方式并列）
   [Chrome Web Store]  [Edge Add-ons]  [Download .zip]
   小字：v1.0.0 · Manifest V3 · Chrome 116+ / Edge 116+
8. Companion：mynav.top 联合推荐位
9. Footer：Terms · Privacy · Guides · GitHub · support@mynav.top · © 2026 mynav
```

### 10.3 关键文案（英文，供直接落稿）

- **H1**：`Clean up your bookmarks like scrolling short videos.`
- **Sub**：`Bookmark Cleanup shows you one bookmark at a time. Swipe down to keep it, swipe up to delete it. Duplicates get flagged automatically, and every change can be undone.`
- **CTA**：`Add to Chrome — Free`（不要写 "Download"，扩展没有下载动作）
- **Trust line（Hero 下方小字）**：`No account. No upload. Your bookmarks never leave your browser.`

中文对应（意译而非直译，"刷"是核心动词）：
- **H1**：`像刷短视频一样，清理你的浏览器书签。`
- **Sub**：`一次只看一个书签，下滑保留、上滑删除。重复链接自动识别，所有改动都能撤回。2000 个书签，3 分钟清完。`

### 10.4 SEO 清单（逐项可验收）

| 项 | 规格 |
|---|---|
| `<title>` | 首页 EN：`Bookmark Cleanup — Swipe to Clean Your Chrome Bookmarks` （58 字符）<br>首页 ZH：`书签清理 — 像刷短视频一样清理浏览器书签`（23 字） |
| `meta description` | EN 152 字符内含 "duplicate bookmarks" + "short videos" + "free"；ZH 78 字内 |
| `canonical` | 每页自指，**带尾斜杠** |
| `hreflang` | `en` / `zh-Hans` / `x-default`，三向闭环 |
| OG / Twitter | `og:title` `og:description` `og:image`(1200×630) `og:url` `og:locale`+`og:locale:alternate`，`twitter:card=summary_large_image` |
| 结构化数据 | 首页 `SoftwareApplication`（含 `offers` price 0、`aggregateRating` 仅在有真实评分后加）+ `FAQPage` + `WebSite`；协议页 `WebPage` + `BreadcrumbList` |
| 语义 HTML | 一个 `<h1>`，`<main>/<section>/<nav>/<footer>`，`<details>` 做 FAQ（无需 JS 也可展开，利于抓取） |
| 性能 | 单页 CSS < 20KB、JS < 10KB、无外链字体（`system-ui` 栈）、Lighthouse ≥ 95 |
| 抓取 | `robots.txt` 放开全部 + 声明 sitemap；`sitemap.xml` 6 条 URL（`<lastmod>` 真实维护） |
| 内容 | 每页 ≥ 400 词实质内容；首页含"定义句"（`Bookmark Cleanup is a browser extension that...`）便于 AI 引用 |
| 图片 | 全部 `loading="lazy"` + 明确 `width/height` + `alt` 描述功能而非"截图1" |

**关键词落点**（自然分布，不堆砌）：
- EN：`bookmark cleanup`, `clean up bookmarks`, `duplicate bookmarks`, `chrome bookmark manager`, `bookmark organizer extension`, `delete bookmarks fast`
- ZH：`书签清理`, `浏览器书签去重`, `Chrome 书签整理`, `书签批量删除`, `书签管理插件`

### 10.5 GEO 清单（面向 AI 搜索/生成式引擎）

GEO 的核心是"让模型能准确摘取并愿意引用"，与 SEO 有交集但重点不同：

1. **答案先行**：每个 `<section>` 第一段就是结论句，例：
   > "Bookmark Cleanup is a free Chrome extension that removes duplicate bookmarks and lets you review saved links one at a time, in a swipeable, short-video-style feed."
   模型抓取时优先取段落首句。
2. **可引用的事实块**：明确写"支持 Chrome 116+ / Edge / 支持导入导出 Netscape HTML / 数据不上传"，用短句陈述，不用营销形容词。
3. **对比表**：`<table>` 结构化对比内置管理器，AI 摘要极爱引用表格。
4. **FAQ 用真实问句**做 `<summary>`，覆盖长尾：
   - "How do I delete all duplicate bookmarks in Chrome?"
   - "Does cleaning bookmarks delete them permanently?"
   - "Will this work with Edge / Brave / Firefox?"
   - "Can I undo a bookmark cleanup?"
   - "How do I import bookmarks from another browser?"
5. **`llms.txt`**（放站点根）：纯文本给出产品定义、能力清单、页面链接、许可与联系方式 —— 目前主流做法，成本极低。
6. **实体一致性**：全站统一自称 `Bookmark Cleanup`，并明确其与 `mynav.top` 的关系（同一开发者/同一生态），帮助模型建立实体关联。
7. **标注更新时间**：`<time datetime="2026-12-02">Last updated: December 2, 2026</time>`，提升时效可信度。
8. **不写无法验证的数字**（如"被 10 万人使用"），一旦不实会污染实体信号；用可验证的机制描述代替。

### 10.6 Cloudflare Pages 部署细节（尾斜杠专项）

**目录式路由**：`terms/index.html` → 访问 `/terms` 会被 **308** 到 `/terms/`。所以：

```nginx
# site/_redirects
/index.html          /                 301
/zh/index.html       /zh/              301
/terms.html          /terms/           301
/privacy.html        /privacy/         301
/zh/terms.html       /zh/terms/        301
/zh/privacy.html     /zh/privacy/      301
/zh                  /zh/              301
```

**必须全站一致带尾斜杠的地方**（否则 Search Console 会报"重复网页/已重定向"）：
- `canonical`、`og:url`、`hreflang` 的 `href`
- 所有站内 `<a href>`（`/terms/` 不是 `/terms`）
- `sitemap.xml` 的 `<loc>`
- JSON-LD 里的 `url` / `@id`
- `llms.txt` 里的链接
- 外链推广（GitHub README、商店描述）里的官网地址

**`_headers`**：
```nginx
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/*.html
  Cache-Control: public, max-age=0, must-revalidate
```

**构建/发布命令**（无构建步骤，纯上传）：
```bash
npx wrangler pages deploy site --project-name=bookmark-cleanup
```
自定义域：Pages → Custom domains → `bookmark-cleanup.mynav.top`，DNS 加 CNAME 指向 `<project>.pages.dev`，开启 Always Use HTTPS。`mynav.top` 为根域，子域不受影响。

### 10.7 三页内容要点

**用户协议（Terms）**：as-is 无担保、**明确"覆盖写入可能导致数据丢失，用户须自行备份"**（这条是免责核心）、不提供云服务因而无 SLA、可随时修改条款、MIT 许可、准据法、联系方式。
**隐私政策（Privacy）**：逐权限对应（`bookmarks` 读什么、`storage` 存什么、可选域名权限抓什么）、**默认不联网**、可选功能抓取到的页面元数据仅存本地 IndexedDB、无账号无追踪、官网使用 Cloudflare Web Analytics（无 Cookie）、数据删除方式（卸载即清除）、儿童条款、变更通知。
**首页**：见 §10.2。

### 10.8 mynav.top 联合推荐位（放在 FAQ 之后、Footer 之前）

```html
<section id="companion">
  <h2>Clean it up, then give it a better home.</h2>
  <p>Bookmark Cleanup clears the clutter. <strong>mynav.top</strong> is a
     customizable start page and search hub — put the bookmarks you kept
     where you'll actually use them.</p>
  <a href="https://mynav.top/" rel="noopener">Try mynav.top →</a>
</section>
```
设计意图：先"清"后"用"，形成完整链路；对 SEO 是相关外链（同主体，正常 dofollow，不必 nofollow）。

---

## 11. 里程碑

| 阶段 | 范围 | 验收标准 |
|---|---|---|
| **M0 骨架** | 仓库结构、manifest、i18n 词典与切换、设置页 | 可加载扩展；中英切换即时生效且重启后保留 |
| **M1 数据** | 读树、HTML 导入、归一化去重、域名聚合、报告页 | 5000 条 < 1s；重复识别准确（人工构造 20 组样本全通过） |
| **M2 滑动** | 卡片 UI、四个动作、手势+键盘、撤销、结果预览 | 60fps；纯键盘可完成全流程；刷新后进度不丢 |
| **M3 写回** | 备份、原子写入、journal 恢复、导出 HTML | 2000 条写入 < 20s；中途 kill 浏览器后可还原且原树完整 |
| **M4 打磨** | 空状态/错误态/里程碑动效/无障碍（焦点环、`prefers-reduced-motion`） | 全键盘可用；对比度 ≥ 4.5:1 |
| **M5 官网** | 6 页 + 资源 + SEO/GEO 全套 + 部署 | Lighthouse 四项 ≥ 95；Rich Results 测试 0 错误；hreflang 无遗漏 |
| **M6 上线** | 商店素材（5 张截图 + 1 张 440×280 促销图 + 1280×800 大图）、隐私政策 URL 关联、README 双语 | 提交审核通过 |

**建议首批交付顺序**：M1 → M2（能演示就能验证卖点）→ M5（官网可与 M3 并行）→ M3 → M4/M6。

---

## 12. 风险与对策

| # | 风险 | 影响 | 对策 |
|---|---|---|---|
| 1 | iframe 被 `X-Frame-Options` 拒绝，白屏 | 核心屏体验崩塌 | 响应头探测 + 拒帧域名表，不可框架则不挂 iframe，直接定格海报图（§5.3） |
| 2 | 覆盖写入中途失败/被杀 | **用户书签丢失 → 差评/一星** | 暂存目录原子替换 + 双份备份 + journal 恢复 + 二次确认词 |
| 3 | 商店以"过度权限"打回 | 无法上线 | `optional_host_permissions`；权限逐条在隐私政策说明；首次使用才申请 |
| 4 | `chrome.i18n` 不能运行时切换 | 需求无法满足 | 自建词典（§8.1） |
| 5 | 超大书签量卡顿 | 用户以为坏了 | 分片渲染 + DOM 复用 3 张卡 + Worker 解析大 HTML |
| 6 | CF Pages 尾斜杠导致重复 URL | SEO 分散权重 | 全站统一尾斜杠（§10.6），上线后 Search Console 监控"网页已编入索引" |
| 7 | 移动端书签被误覆盖 | 跨设备混乱 | 默认保留 `root 3`；设置里显式开关，开启时二次确认 |
| 8 | 中文标题在导入时乱码 | 数据错乱 | 检测替换字符 `�` 后按 GBK 重解码 |

---

## 13. 决策记录（已定稿 v1.1）

| # | 决策 | 结论 | 落地位置 |
|---|---|---|---|
| 1 | 浏览器范围 | **仅 Chrome + Edge**（同一份 MV3 代码）。官网首页并列三个入口：Chrome 商店 / Edge 商店 / 本地 zip 下载 | `site` 首页 Hero + `#install` 区块 |
| 2 | 预览策略 | **海报图 + 自动载入 iframe**，用户无需点击。自动载入前用响应头探测是否可框架，命中则直接定格海报 | `§5.3`、`src/shared/preview.js` |
| 3 | 覆盖范围 | 默认「书签栏 + 其他书签」；「移动端书签」为独立开关，**默认关闭**，开启时二次确认 | `writer.js` 的 `scope` 参数、设置页 |
| 4 | 内容矩阵 | 4 篇长文 × 2 语，覆盖"清理 / 去重 / 整理方法 / 跨浏览器迁移"四类搜索意图 | `site/guide/*` |
| 5 | 主体信息 | 开发者 **mynav**，联系 **support@mynav.top**，版权 `© 2026 mynav` | 协议、隐私、Footer、`manifest.json` |

**关于"没上架时的链接"**：商店地址在未发布前是死链，直接写会伤害信任与 SEO。因此站点配置项 `storeChrome` / `storeEdge` 留空时，按钮自动降级为「下载 zip（v1.0.0）」并附一行 "Store listing coming soon"；填上真实 URL 后重新构建即可切换。zip 由 `site/download/` 提供，始终可用。

### 13.1 文章矩阵（SEO/GEO 主体）

| 路径 | 目标查询 | 类型 |
|---|---|---|
| `/guide/how-to-clean-up-chrome-bookmarks/` | how to clean up chrome bookmarks / 书签清理 | 主教程（支柱页） |
| `/guide/remove-duplicate-bookmarks/` | remove duplicate bookmarks / 书签去重 | 高意图工具页 |
| `/guide/bookmark-organization-methods/` | how to organize bookmarks / 书签整理方法 | 方法论（易被 AI 引用） |
| `/guide/import-export-bookmarks/` | import export bookmarks html / 书签导入导出 | 迁移场景（接跨浏览器流量） |

每篇固定结构：`回答先行段（40–60 词）→ 目录 → 3–5 个 H2（含步骤/表格）→ FAQ 3 条 → 相关阅读 → 工具 CTA`，并挂 `Article` + `BreadcrumbList` + `FAQPage` 结构化数据。

---

## 14. 交付物清单

- `extension/` — 可加载的 MV3 扩展（零构建，Chrome/Edge 通用）
- `site/` — 双语静态站：3 个基础页 + 指南索引 + 4 篇文章（共 8 个语言版本 × 2）+ 404 + `robots.txt` / `sitemap.xml` / `llms.txt` / `_headers` / `_redirects`
- `extension/_locales/` + `site` 共用文案源 `shared/i18n/`
- `README.md` — 双语说明（本地加载、构建、部署）
- `site/download/bookmark-cleanup-1.0.0.zip` — 本地安装包
- `LICENSE` — MIT

---

## 15. 实施记录（v1.0 已落地）

### 15.1 实际交付

```
extension/                    26 个文件，零构建，可直接"加载已解压"
  manifest.json               MV3，权限最小化，optional_host_permissions
  _locales/{en,zh_CN}/        商店展示名与描述
  src/i18n/{en,zh}.json       ~110 条 UI 文案（唯一源）
  src/shared/                 url · bookmarks · html-io · writer · store · preview · i18n
  src/background/sw.js        首次安装写入默认设置并打开主界面
  src/app/                    主界面：欢迎 / 体检 / 滑动 / 写回 / 完成
  src/popup/                  工具栏弹窗（实时统计 + 入口）
  src/options/                设置（语言、去重策略、预览授权、写回范围）
  tests/                      preview.html · index.html · writer.html

site/                         16 个页面 + 404 + 资源 + download/
tools/                        build-site · check-site · test-core · gen-preview · make-* · pack-extension
```

### 15.2 与方案的三处落地偏差

| 项 | 方案 | 实际实现 | 原因 |
|---|---|---|---|
| 预览权限 | 授予后抓取 og:image | 同样，但**探测结果也用于决定是否挂 iframe** | 响应头的 `X-Frame-Options` / `frame-ancestors` 是唯一可靠的拒帧信号 |
| 未上架时的安装按钮 | 未写 | `chromeStore` / `edgeStore` 为空 → 按钮自动降级为 zip 下载，文案同步改成 "Download for …" | 避免死链伤害信任与 SEO |
| 新增页面 | 三页 + 4 篇长文 | 增加 `/guide/` 索引页 | 长文需要聚合入口，否则内链是断头路 |

### 15.3 验证结果

| 检查 | 命令 | 结果 |
|---|---|---|
| 核心逻辑（URL 归一化/去重/队列/决策） | `npm test` | 20 项断言通过 |
| HTML 书签导入导出往返 | `extension/tests/index.html` | 12 项通过（含 Chrome 导出格式、实体转义、根目录识别） |
| 写回与回滚 | `extension/tests/writer.html` | 10 项通过（含"写入中途失败后原树完好"） |
| 站点 SEO / 链接 | `npm run check` | 16 页 / 336 条内链，0 问题 |
| 视觉 | headless 截图 1440 / 390 两档 | 首屏、文章页、法律页、卡片界面均通过；期间修复 `[hidden]` 被 `display:flex` 覆盖的遮罩常驻缺陷 |

### 15.4 上线前必做（3 件）

1. **填商店链接**：`tools/site.config.mjs` 的 `chromeStore` / `edgeStore`，然后 `npm run build`；`manifest.json` 的 `homepage_url` 已指向正式域名。
2. **绑定域名**：Cloudflare Pages 项目 `bookmark-cleanup` → Custom domain → `bookmark-cleanup.mynav.top`；DNS 加 CNAME 指向 `<project>.pages.dev`。
3. **商店素材**：5 张截图（建议 1280×800）+ 促销图 440×280 + 1280×800 大图；描述可直接取 `_locales/en/messages.json` 的 `extDesc`；隐私政策填 `https://bookmark-cleanup.mynav.top/privacy/`。

### 15.5 已知限制

- **无法识别 iframe 内的错误页**：探测基于响应头，若站点用 JS 动态跳转或返回 200 的拦截页，卡片会显示白底。兜底永远是海报图 + "在新标签打开"。
- **移动端书签（root 3）**：默认不写回；开启后按同一套原子流程重建，仍可能造成跨设备顺序变化（界面有明确警告）。
- **超大书签量**：5000 条以内流畅；超过 1 万条时写回是逐条串行 API 调用，耗时随数量线性增长（界面有进度条，可中途关闭——但关闭会留下 journal，下次打开提示还原）。

### 15.6 1.1.2 / 1.1.3 补记（写入静默失败的收口）

线上反馈：点了「覆盖写入书签」，界面弹一句「要覆盖的分类」，书签一条没变。

**根因（1.1.3 定位）**：写回按硬编码的 `1 / 2 / 3` 找书签栏、其他书签、移动端书签。但这个配置里的书签树是从同步/导入恢复出来的，根节点 id 实际是 `1203 / 1204`——一个都匹配不上，`writeBack` 直接抛 `scope-missing`，根本没走到写入。证据是写入前自动存下的 snapshot：根节点 id 就是 1203/1204。Chrome 只保证根的**顺序**（书签栏 → 其他书签 → 移动端），id 只能是辅助判断，现在按顺序解析，`restoreSnapshot` 和写入页默认勾选也一起改了。

**1.1.2 同时修掉的相邻隐患**（它们都会表现为“点了却什么都没发生”）：

- 三个分类都没勾时，把面板标题当错误提示弹出来，然后 `return`；现在有明确文案。
- 暂存区只核对 bucket 数量、不核对书签条数，写进去 0 条也会清空根节点并报成功；现在条数不符就中止，空列表 / 全部在范围外直接拒绝。
- 扩展重载后旧标签页的 `chrome.*` 已失效，现在提示重新打开。
- 完成页回读 `chrome.bookmarks`，显示「浏览器当前共 N 条」，让“有没有写进去”有可核对的事实。

**1.1.3 附带**：滑卡页把可用按键列出来（空格/↓ 保留、↑/Del 删除、C 分类、O 打开、Z 撤销、Esc 返回），写入页支持回车提交；本机没有移动端根节点时不再显示这个选项。

`tools/run-ext-test.mjs`（真实 Chrome 跑扩展测试页，30 项）与 `tools/probe-ui-write.mjs`（导入→刷→写全流程 + 回读书签树）补齐了这条链路的自动化验证。

### 15.7 商店提交的两个包

商店后台把 zip 解开看**根目录**，官网那个「解压后加载」的包顶层多一层 `bookmark-cleanup-<版本>/`，直接上传会被判成「清单文件缺失」。`tools/pack-extension.py` 现在一次产出两个：

- `site/download/bookmark-cleanup-<版本>.zip` —— 给人解压用（带顶层文件夹）
- `dist/bookmark-cleanup-<版本>-store.zip` —— 给商店后台上传（`manifest.json` 在根部），已加入 `.gitignore`

两个包都排除 `tests/`，版本号都从 `manifest.json` 读。官网下载按钮文案改成「下载 zip 文件 / Download ZIP」，不再把版本号写死在按钮上（之前停在了 v1.0.0，和实际包对不上）。

### 15.8 商店截图

商店要求 1280×800 截图，手拍会跟真实界面对不上。`tools/make-store-shots.mjs` 起本地静态服务 + 无头 Chrome，打开 `extension/tests/store.html`（左侧卖点文案 + 右侧真实界面 iframe），等界面切到目标屏幕后整屏截图，一次出中英各 5 张：`report` / `swipe` / `move` / `write` / `resume`。界面是真实 DOM，改版后 `npm run shots` 重跑即可。产物在 `store-shots/`。
