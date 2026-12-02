# 部署与上线手册

> 适用版本：v1.1.1 · 2026-12-02
> 项目：Bookmark Cleanup 浏览器扩展 + 官网
> 域名：`bookmark-cleanup.mynav.top` · 托管：Cloudflare Pages · 代码：GitHub `amujack/Bookmark-cleanup`

---

## 0. 当前状态

| 项 | 状态 |
|---|---|
| 本地仓库 | `main` 分支，`core.autocrlf=false` + `.gitattributes`（LF 统一） |
| 远端 | `origin` → `ssh://git@ssh.github.com:443/amujack/Bookmark-cleanup.git`（443 端口，绕开 22 封锁） |
| GitHub 仓库 | ✅ public，已推送；`v1.0.0`、`v1.1.1` 已打 tag |
| 本机网络 | `github.com:443` 直连被阻断；本机代理可用；`ssh.github.com:443` 可达 |
| Cloudflare Pages | ✅ 已连接 Git 并部署，`https://bookmark-cleanup.mynav.top` 返回 200 |
| 商店 | 未提交，`site.config.mjs` 里 `chromeStore` / `edgeStore` 仍为空 → 官网按钮降级为 zip 下载（这是刻意设计，避免死链） |

**已完成**：代码推送（§1）、Pages 部署与域名绑定（§2–§4）。**剩余**：搜索引擎收录（§6）、商店提交（§7）、商店链接回填（§7.4）。

---

## 1. 推送代码

> **状态：已完成（2026-12-02）**，走的是 SSH over 443。下面两种方式保留作「换机器 / 换账号」时的参考。
>
> 实际执行的三条命令：
>
> ```bash
> ssh -T -p 443 git@ssh.github.com   # → Hi amujack! You've successfully authenticated
> git push -u origin main            # 远端为空树，用 --force-with-lease 覆盖了网页建库留下的 Initial commit
> git ls-remote origin | head -3     # → 5d1aeb7，与本地 HEAD 一致
> ```
>
> 网页建库时产生的 `Initial commit` + `Delete README.md` 两条历史已被覆盖。覆盖前用 `git ls-tree -r origin/main` 确认过远端**没有任何文件**，所以不存在内容丢失。

### 1.1 方式 A：PAT + HTTPS（最快）

`github.com:443` 直连不通，必须走代理。token 不要写进 `.git/config`（会明文留痕），用一次性环境变量：

```bash
# 1) 设置代理（仅本次会话）
export https_proxy=http://127.0.0.1:<port>   # 本机代理端口
export http_proxy=http://127.0.0.1:<port>

# 2) 读入 token，不进 shell history
read -rsp "GitHub token: " GH_TOKEN; echo

# 3) 建仓库（若网页已建好可跳过）
curl -s -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $GH_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -d '{"name":"Bookmark-cleanup","private":false,"description":"Clean up browser bookmarks like scrolling short videos"}'

# 4) 推送
git push "https://x-access-token:$GH_TOKEN@github.com/amujack/Bookmark-cleanup.git" main:main

# 5) 清掉变量
unset GH_TOKEN
```

token 权限：Fine-grained 选 `Contents: Read and write` + `Administration: Read and write`（建库需要后者）；或 classic 勾 `repo`。**用完立刻吊销。**

### 1.2 方式 B：SSH over 443（本次采用）

密钥用本机已有的那对 ed25519：

```bash
cat ~/.ssh/id_ed25519.pub      # 把整行贴到 GitHub
```

> 这里**故意不写公钥原文**。公钥本身可以公开，但 `ssh-keygen` 默认把「用户名@主机名」写进注释，等于顺手把本机标识也发了出去。私有密钥永远留在 `~/.ssh/`，不进仓库、不进备份。

1. 打开 <https://github.com/settings/ssh/new> → Title 随意 → Key 粘贴上面整行 → Add SSH key
2. 建空仓库（不要勾 README / .gitignore / license；若已勾了会在首推时冲突，见下方「远端已有历史怎么办」）
3. `git push -u origin main`

远端已被 `insteadOf` 改写成 `ssh.github.com:443`，无需再改配置。验证连通：

```bash
ssh -T -p 443 git@ssh.github.com    # 期望：Hi amujack! You've successfully authenticated...
```

**为什么是 443 而不是 22**：当前网络对 `github.com:443` 与 `github.com:22` 都不通，但 `ssh.github.com:443` 可达。这条 `insteadOf` 让 git 自动改写远端地址，日常 `git push` 不用带任何参数。

**远端已有历史怎么办**（本次就撞上了）：网页建库时勾了 README，会是 `unrelated histories`，普通 push 被 rejected。处理顺序：

```bash
git fetch origin
git ls-tree -r --name-only origin/main    # 先确认远端树是否为空
# 空 → 安全覆盖
git push --force-with-lease=main:origin/main -u origin main
# 非空 → 别覆盖，改成合流
git pull --rebase --allow-unrelated-histories origin main
```

`--force-with-lease` 比 `--force` 安全：远端若在此期间被别人推过，它会拒绝而不是盲覆盖。

### 1.3 推送后自检

```bash
git ls-remote origin | head -3          # 应看到 main 的 commit
git log --oneline -3
git status                              # clean
```

> 注意：仓库里 `site/download/bookmark-cleanup-1.1.1.zip`（约 40 KB）是**要提交**的 —— 官网的「本地下载」按钮直接指向它。`.gitignore` 没有排除它。

---

## 2. Cloudflare Pages 连接 Git

### 2.1 操作路径

1. 登录 <https://dash.cloudflare.com> → 左侧 **Workers & Pages**
2. **Create application** → 切到 **Pages** 标签 → **Connect to Git**
3. 授权 GitHub：安装 Cloudflare Pages GitHub App，仓库范围选 **Only select repositories** → 勾 `Bookmark-cleanup`
4. 回到 Cloudflare，选中该仓库 → **Begin setup**
5. 按下表填写：

| 字段 | 填什么 | 说明 |
|---|---|---|
| Project name | `bookmark-cleanup` | **决定 `<name>.pages.dev`，建完不能改名** |
| Production branch | `main` | |
| Framework preset | `None` | 我们零构建 |
| Build command | 留空 | 留空即可；若表单强制要求，填 `exit 0` |
| Build output directory | `site` | **只写 `site`**，不要 `/site`、不要 `dist` |
| Root directory | 留空 | 仓库根就是项目根 |
| Environment variables | 不加 | 没有任何编译期变量 |

6. **Save and Deploy**。首次构建约 20–60 秒（无依赖安装，只是上传 20 个文件）。

### 2.2 三个必踩的坑

**坑 1：Build output directory 填错。**
填成 `./site`、`/site`、`public`、`dist` 都会「部署成功但全站 404」。Pages 把该目录的**内容**当站根。我们的站根就是 `site/`，所以填 `site`。

**坑 2：Git 集成与 Direct Upload 不可互换。**
项目创建时二选一，建完不能改。选了 Git 就一直是 Git。将来若要换成直传，只能新建项目再迁移自定义域名。

**坑 3：仓库根目录有 `package.json`，但 `npm run build` 不是给我们用的。**
Pages 若自动检测到 `package.json`，某些预设会尝试装依赖。因为 Framework preset 选了 `None` 且 Build command 留空，它不会执行任何 npm 命令，所以不受影响。**不要**把 Build command 填成 `npm run build` —— 那会调用 `tools/build-site.mjs`，虽然能跑（仓库里已经有产物），但会让每次部署多花 20 秒且引入 Node 版本不确定性。**构建在本地做，Pages 只负责发文件。**

### 2.3 免费额度（够不够）

| 项 | Free | 我们的用量 |
|---|---|---|
| 构建次数 | 500 次/月，同时 1 个 | 每次 push 1 次，够用 |
| 文件数 | 20,000 / 站 | 约 25 个 |
| 单文件 | 25 MiB | 最大 og 图 ~120 KB |
| 自定义域名 | 100 / 项目 | 1 |
| 静态请求 / 带宽 | 无限，不计费 | — |

**关于 Pages 的现状（需要知道，但不影响使用）**：Cloudflare 从 2025 年起把新功能都投向 Workers，官方建议新项目直接用 Workers 静态资源；Pages 进入维护状态，不会下线，但也不加新功能。本项目是纯静态、零 Functions，继续用 Pages 完全够；哪天真要迁，见 §10。

---

## 3. 首次部署验收

部署完成会给你一个 `https://bookmark-cleanup.pages.dev`。

### 3.1 先看部署日志

日志末尾应是 `Success: Your site was deployed!`。若出现 `Error: Output directory "site" not found`，说明 §2.1 第 5 步填错了，改 Settings → Build → Build output directory 后重新部署（Deployments → Retry）。

### 3.2 逐项验收

在本地终端跑（`BASE` 换成一个变量，先测 pages.dev，绑域名后再测正式域名）：

```bash
BASE=https://bookmark-cleanup.pages.dev

# 状态码一览
for p in / /zh/ /terms/ /privacy/ /guide/ \
         /guide/how-to-clean-up-chrome-bookmarks/ /guide/remove-duplicate-bookmarks/ \
         /guide/bookmark-organization-methods/ /guide/import-export-bookmarks/ \
         /robots.txt /sitemap.xml /llms.txt /assets/css/style.css; do
  printf "%-52s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE$p")"
done

# 尾斜杠与 .html 的 301（_redirects 是否生效）
curl -sI "$BASE/zh"                 | head -3   # 301 → /zh/
curl -sI "$BASE/index.html"         | head -3   # 301 → /
curl -sI "$BASE/terms.html"         | head -3   # 301 → /terms/

# _headers 是否生效：assets 应带 immutable
curl -sI "$BASE/assets/css/style.css" | grep -i cache-control

# zip 是否能下载且类型正确
curl -sI "$BASE/download/bookmark-cleanup-1.1.1.zip" | grep -iE "content-type|content-length"

# 404 兜底（Pages 自动用输出目录根部的 404.html）
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/no-such-page"
```

期望结果对照：

| 检查 | 期望 |
|---|---|
| 全部页面 | `200` |
| `/zh`、`/index.html`、`/terms.html` | `301`（不是 200，也不是 404） |
| `style.css` 的 cache-control | `public, max-age=31536000, immutable` |
| zip | `content-type: application/zip`，大小与本地一致 |
| 不存在的路径 | `404`，且页面是我们自己的样式（不是 Cloudflare 默认页） |

### 3.3 一个必须知道的现象

现在访问的是 `*.pages.dev`，但页面源码里的 `canonical`、`og:url`、`sitemap.xml` 里写的都是 `https://bookmark-cleanup.mynav.top/`（`tools/site.config.mjs` 的 `origin`）。

**这是刻意的**：等 §4 绑好域名，两边就一致了。在绑域名之前**不要**把 pages.dev 提交给搜索引擎 —— 否则会先收录一个 canonical 指向别处的镜像站，后期要花几周清理。所以顺序是：**先绑域名，再提交 sitemap**。

---

## 4. 绑定自定义域名

### 4.1 添加域名

Pages 项目 → **Custom domains** → **Set up a custom domain** → 输入 `bookmark-cleanup.mynav.top` → Continue。

- **`mynav.top` 的 DNS 在同一个 Cloudflare 账号**（最常见）：Cloudflare 自动建 CNAME（`bookmark-cleanup` → `bookmark-cleanup.pages.dev`），几十秒后状态变 **Active**，证书自动签发。你不用手点任何 DNS。
- **DNS 不在 Cloudflare**：去域名服务商加一条 CNAME：
  - 主机记录 `bookmark-cleanup`
  - 记录值 `bookmark-cleanup.pages.dev`（**不要**带 `https://`、不要带结尾斜杠）
  - 不要用 A 记录指向某个 IP
  - 然后回 Cloudflare 点 **Check DNS**，等证书签发（通常 1–15 分钟）

> 只绑子域，不绑 apex。`mynav.top` 本身是你另一个站（导航站），别混。

### 4.2 Zone 级设置（在 `mynav.top` 这个 zone 下）

| 位置 | 设置 | 值 |
|---|---|---|
| SSL/TLS → Overview | Encryption mode | **Full (strict)** |
| SSL/TLS → Edge Certificates | Always Use HTTPS | **On** |
| SSL/TLS → Edge Certificates | Automatic HTTPS Rewrites | **On** |
| SSL/TLS → Edge Certificates | Minimum TLS Version | TLS 1.2 |
| SSL/TLS → Edge Certificates | HSTS | 可开，`max-age=15552000`，先别加 `includeSubDomains` 和 `preload` |

### 4.3 尾斜杠这件事（Cloudflare Pages 会加 `/`）

Pages 的目录结构天然是「目录 → 索引文件」，所以：

- 请求 `/terms` → Pages 内部 302/301 到 `/terms/`；
- 请求 `/terms/index.html` → 命中我们 `_redirects` 里的 `301` 到 `/terms/`。

我们的 canonical、hreflang、sitemap、站内链接**全部带尾斜杠**，因此不会出现「A→B→C」的重定向链。验证：

```bash
curl -sI https://bookmark-cleanup.mynav.top/zh | grep -iE "^HTTP|^location"
# 期望：HTTP/2 301，location: https://bookmark-cleanup.mynav.top/zh/
```

若想彻底禁止别人用无斜杠访问（可选），不要在 Cloudflare 加 Redirect Rule —— 会和 Pages 自身的重定向打架，形成循环。保持现状即可。

---

## 5. 上线后 15 分钟检查清单

```bash
D=https://bookmark-cleanup.mynav.top
curl -sI $D | grep -iE "^HTTP|strict-transport|content-type"
curl -sI http://$D | head -3                      # 必须 301 到 https
curl -s $D | grep -o 'rel="canonical" href="[^"]*"' | head -1
curl -s $D | grep -o 'hreflang="[^"]*" href="[^"]*"'
curl -s $D/zh/ | grep -o '<html[^>]*lang="[^"]*"'
curl -s $D/sitemap.xml | grep -c "<url>"
```

| 检查项 | 期望 |
|---|---|
| `https://bookmark-cleanup.mynav.top/` | 200，证书有效，锁标正常 |
| `http://` 访问 | 301 → `https://` |
| canonical | `https://bookmark-cleanup.mynav.top/`（**不是 pages.dev**） |
| hreflang | `en` / `zh-Hans` / `x-default` 三条，互相指向 |
| `<html lang>` | 英文页 `en`，中文页 `zh-CN` |
| sitemap 条数 | 16（与页面数一致） |
| 移动端 | 真机打开首页，导航不换行、卡片不溢出 |
| 语言切换 | 首页点「中文」→ `/zh/`，再点回 → `/` |
| zip 下载 | 点击后浏览器确实下载到 `bookmark-cleanup-1.1.1.zip` |

顺手做一次 `<head>` 抽查：浏览器打开页面 → 查看源代码，确认 `og:image` 是绝对地址 `https://bookmark-cleanup.mynav.top/assets/img/og-en.png`（相对地址在社交平台抓取时会失败）。

---

## 6. 搜索引擎收录

### 6.1 Google Search Console

1. <https://search.google.com/search-console> → Add property → **Domain**（不是 URL prefix）
2. 输入 `mynav.top`（Domain 属性覆盖所有子域，一条 TXT 搞定）
3. 复制给出的 TXT 值 → Cloudflare DNS → Add record：`TXT` / `@` / 粘贴值 / TTL Auto
4. 回 GSC 点 Verify（DNS 生效通常 1–5 分钟）
5. **Sitemaps** → 提交 `https://bookmark-cleanup.mynav.top/sitemap.xml`
6. **URL Inspection** → 输入首页 → Request indexing（手动催一次，别对 16 个页面全点，浪费时间）

### 6.2 Bing / IndexNow

- <https://www.bing.com/webmasters> → 支持从 GSC 一键导入（省掉重新验证）
- 可选：Cloudflare 控制台 → **Caching → Crawler Hints** 打开，Cloudflare 会自动向支持 IndexNow 的引擎推送变更。对静态站几乎是零成本收益。

### 6.3 重复内容处理（重要）

Pages 每次 push 非生产分支 / PR 都会生成一个预览 URL（`<hash>.bookmark-cleanup.pages.dev`），这些地址默认是**公开可访问**的。虽然 canonical 指向正式域名，搜索引擎仍可能先抓到它们。两道防线：

1. 生产 `pages.dev` 域名：canonical 已正确指向正式域名，Google 会自行合并。
2. 预览部署：Pages → Settings → **Preview deployments** → 若不需要协作预览，选 *None (disable)*；需要的话，用 Cloudflare Access 加一层登录保护，或在此设置里限制访问。

**别做的**：不要在 `_headers` 里给 `/*` 加 `X-Robots-Tag: noindex` —— 那是全站 noindex，会直接毁掉 SEO。要针对单页再加。

### 6.4 中文引擎

百度 / 搜狗 / 360 对 `*.pages.dev` 和境外 IP 抓取不稳定。策略是「先让英文站跑 Google/Bing，中文站等有流量再考虑国内镜像」，不要一开始就为百度做分线路，投入产出比太低。

---

## 7. 商店上线（Chrome / Edge）

扩展代码在 `extension/`，零构建，`manifest.json` 已是 MV3。

### 7.1 打包

```bash
npm run zip
```

一次生成两个包，用途不同：

| 文件 | 结构 | 用处 |
|---|---|---|
| `site/download/bookmark-cleanup-<版本>.zip` | 顶层多一层 `bookmark-cleanup-<版本>/` | 官网「下载 zip 文件」给人手动解压加载 |
| `dist/bookmark-cleanup-<版本>-store.zip` | `manifest.json` 直接在 zip 根部 | **商店后台只传这个** |

商店两个后台都是把 zip 解开看根目录，多一层文件夹会被判成「清单文件缺失或不可读」，所以提交必须用 `dist/` 里那个。`dist/` 已在 `.gitignore` 里，不进仓库，也不上官网。

两个包都会排除 `tests/`（商店不接受测试文件混在里面）。

上传前自检：

```bash
python -c "
import zipfile, json
v=json.load(open('extension/manifest.json'))['version']
for p in [f'site/download/bookmark-cleanup-{v}.zip', f'dist/bookmark-cleanup-{v}-store.zip']:
    z=zipfile.ZipFile(p); n=z.namelist()
    print(p, len(n),'files', 'manifest at root:', 'manifest.json' in n, 'tests:', [x for x in n if 'test' in x] or 'none')"
```

### 7.2 Chrome Web Store

1. <https://chromewebstore.google.com/devconsole> → 注册开发者账号，**一次性 5 美元**（需信用卡，国内双币卡可用）
2. New item → 上传 `dist/bookmark-cleanup-<版本>-store.zip`
3. 逐项填写：

| 字段 | 内容 |
|---|---|
| Name | Bookmark Cleanup |
| Summary（132 字符内） | 见 `extension/_locales/en/messages.json` 的 `extDesc` |
| Description | 见 `_locales/*/messages.json`，可再扩写使用场景 |
| Category | Productivity |
| Language | English（再补 Chinese (Simplified) 本地化） |
| Store icon | 128×128（`assets/icons/icon-128.png`） |
| Screenshots | 1280×800 ×5，直接上传 `store-shots/` 下的 `report-en` / `swipe-en` / `move-en` / `write-en` / `resume-en`（中文版同名 `-zh`） |
| Small promo tile | 440×280 |
| Marquee promo tile | 1400×560（可选，用于首页推荐位） |
| Homepage URL | `https://bookmark-cleanup.mynav.top/` |
| Privacy policy URL | `https://bookmark-cleanup.mynav.top/privacy/` |
| Support URL | `https://github.com/amujack/Bookmark-cleanup/issues` |

3.1 截图不用自己拍：`npm run shots` 会用无头 Chrome 打开 `extension/tests/store.html`，
把真实界面套进 1280×800 的版式里，一次生成中英各 5 张（`store-shots/<screen>-<lang>.png`）。
界面是真的 DOM，不是拼的图；改完界面重跑一次即可。

4. **权限理由**（每一项都必须写，写不清一定被打回）：

| 权限 | 理由（可直接用） |
|---|---|
| `bookmarks` | 读取用户书签以展示重复项与分类统计，并在用户确认后写回清理结果。这是扩展的唯一核心功能。 |
| `storage` | 在本地保存语言、去重策略、预览开关，以及最近 30 步撤销记录。数据不离开设备。 |
| `favicon` | 使用浏览器原生 `_favicon` 接口显示站点图标，避免申请任何主机权限。 |
| `optional_host_permissions: https://*/*` | **可选**权限。仅当用户主动开启「页面预览」时才申请，用于抓取页面标题/主图并判断该站是否允许 iframe 嵌入。不开启则完全不访问任何网站。 |

5. **数据使用声明**：勾「不收集用户数据」；单项说明写「书签数据仅在本地内存与 IndexedDB 中处理，不上传、不共享、不出售」。
6. 提交审核。首次审核通常 1–3 个工作日，敏感权限（哪怕只是 optional 的主机权限）可能延长到 1–2 周。

**最常见的四个打回理由**，提前规避：
- 单一用途不清晰 → Summary 第一句就写「像刷短视频一样清理书签」
- 权限理由模板化 → 上面表格逐条对应具体功能
- 隐私政策不匹配 → 隐私页必须明确写出「不收集」的每一项，且页面能直接打开
- 截图与实际界面不符 → 用真实界面截图，别做概念图

### 7.3 Microsoft Edge Add-ons

1. <https://partner.microsoft.com/dashboard/microsoftedge> → 免费注册（无需付费）
2. New extension → 上传**同一个 `dist/bookmark-cleanup-<版本>-store.zip`**（MV3 通用，不用改代码）
3. 资料字段与 Chrome 基本一致，截图可复用
4. 审核通常 1–3 个工作日

> Edge 的审核比 Chrome 宽松，但同样会看权限理由。建议**先提 Edge**（当天可能就过），拿到一个可用的商店链接后再提 Chrome —— 官网至少不会长时间停留在只有 zip 下载的状态。

### 7.4 拿到链接后回填（关键一步）

`tools/site.config.mjs`：

```js
chromeStore: 'https://chromewebstore.google.com/detail/xxxxxxxx',
edgeStore:   'https://microsoftedge.microsoft.com/addons/detail/xxxxxxxx',
```

然后：

```bash
npm run build     # 重新生成 16 个页面，按钮从 zip 降级切回商店链接
npm run check     # SEO/内链自检，应为 0 问题
git add -A && git commit -m "chore: add store listing URLs" && git push
```

Pages 会自动重建。**这一步之前，三个安装按钮全是「Download for Chrome / Edge / .zip」，不算真正上线。**

---

## 8. 日常发布流程

### 8.1 改官网

```bash
# 1) 改文案：tools/content/en.mjs 与 tools/content/zh.mjs（唯一源）
# 2) 改结构/样式：tools/build-site.mjs、site/assets/css/style.css
npm run build      # 输出到 site/（纯静态 HTML）
npm run check      # 标题宽度、描述宽度、canonical、hreflang、内链、JSON-LD
git add -A && git commit -m "..." && git push
```

构建产物**要提交**（Pages 不跑构建）。改完 `tools/` 却忘了 `npm run build`，线上不会变 —— 这是最容易犯的错。

### 8.2 改扩展

```bash
# 1) 改 extension/**
# 2) 同步升版本：extension/manifest.json 的 version
# 3) 三处版本号对齐：manifest.json / tools/site.config.mjs 的 version / zip 文件名
npm run zip
git add -A && git commit && git push
# 4) 到 Chrome / Edge 后台 New version → 上传新 zip
```

### 8.3 版本号对齐检查

```bash
node -e "const m=require('./extension/manifest.json');console.log('manifest',m.version)"
node -e "import('./tools/site.config.mjs').then(m=>console.log('site',m.SITE.version, m.SITE.zip))"
ls site/download/
```

---

## 9. 回滚与应急

| 场景 | 操作 |
|---|---|
| 新版本页面有问题 | Pages → **Deployments** → 找到上一个正常的 → 右侧 `⋯` → **Rollback**（秒级生效，不改代码） |
| 想从代码层回退 | `git revert <sha>` → push，触发重新构建 |
| 改了 HTML 但用户还看到旧版 | Cloudflare → Caching → **Purge Everything**（一般不需要：`_headers` 已给 HTML 设 `must-revalidate`） |
| 证书异常 / 一直 Pending | 确认 CNAME 没有开橙云（Cloudflare 代理）与 Pages 冲突；Custom domains 里点 **Retry**；或删除域名重新添加 |
| 站点证书报 526 | SSL/TLS 模式被改成了 Full(strict) 但源站证书未就绪 → 改回 **Full**，等 Pages 证书签发后再切 strict |
| 部署报 "Output directory not found" | Settings → Build → Build output directory 改成 `site` |

**紧急下线**（比如发现严重内容问题）：Pages → Settings → 先改 Production branch 到一个空分支，或直接在 Custom domains 里移除域名；最彻底是 Deployments → 回滚到一个占位部署。

---

## 10. 未来迁移到 Workers 静态资源（可选）

Cloudflare 已把新功能全部投向 Workers，Pages 只做维护。当前项目无 Functions、无 SSR，**没有任何理由现在就迁**。触发条件：需要 Cron、需要 Workers 的分析/日志、或 Pages 停止接受新部署（目前无此计划）。

迁移骨架（`wrangler.jsonc`）：

```jsonc
{
  "name": "bookmark-cleanup",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./site",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page"
  }
}
```

- `html_handling: auto-trailing-slash` 复刻 Pages 的尾斜杠行为；
- `not_found_handling: 404-page` 复刻我们用 `404.html` 兜底的逻辑；
- `_headers` / `_redirects` 在 Workers 静态资源下**同样生效**，这两份文件不用改；
- 迁完后把自定义域名从 Pages 项目挪到 Worker 上。

---

## 11. 故障排查速查

| 现象 | 最可能的原因 | 处理 |
|---|---|---|
| 全站 404，但部署显示成功 | Build output directory 不是 `site` | §2.1 第 5 步改正后 Retry |
| 首页正常，CSS/图片 404 | 站点部署在了 `site` 的父目录，路径变成 `/site/assets/...` | 同上，output dir 必须是 `site` |
| `/zh` 报 404 而不是跳转 | `_redirects` 未生效或语法错（每行必须是 `源 目标 301`，空格分隔） | `curl -sI` 看是否 301；检查文件是否在 `site/` 根部 |
| 中文乱码 | 文件被存成 GBK / 缺 `<meta charset="utf-8">` | 构建脚本已固定 UTF-8，检查是否手改了生成产物 |
| canonical 还是 pages.dev | 忘了改 `site.config.mjs` 的 `origin` 或没重新 build | `npm run build` 后 grep 一下 |
| 商店按钮点了没反应 | `chromeStore`/`edgeStore` 为空但页面被缓存 | 已做降级为 zip；改完 config 后强制刷新 |
| 扩展装上后空白 | 打开的是 `src/app/index.html` 之外的文件，或 manifest 路径错 | `chrome://extensions` → 该扩展 → 点「错误」与「Service Worker」看报错 |
| 推送报 `Connection timed out` | 直连 `github.com:443` 被阻断 | 走 §1.1 的代理，或 §1.2 的 SSH 443 |

---

## 12. 一次性上线清单（照着打勾）

```
[ ] GitHub 仓库已建（public），代码已推送，main 分支有提交
[ ] Cloudflare Pages 项目 bookmark-cleanup 已连接仓库
[ ] Framework preset = None，Build command 空，Output dir = site
[ ] 首次部署成功，pages.dev 可访问
[ ] §3.2 的 curl 验收全绿（16 页 200、三处 301、_headers 生效、404 正常）
[ ] 自定义域名 bookmark-cleanup.mynav.top 状态 Active
[ ] SSL 模式 Full (strict)，Always Use HTTPS 开启
[ ] http → https 跳转正常，HSTS 已开
[ ] canonical / hreflang / sitemap 全部指向正式域名
[ ] 移动端真机验收（导航不换行、卡片不溢出）
[ ] 预览部署已关闭或加访问保护
[ ] GSC Domain 属性已验证，sitemap 已提交
[ ] Bing Webmaster 已导入，Crawler Hints 已开
[ ] 扩展 zip 已上传 Edge（先）与 Chrome（后）
[ ] 商店链接已回填 site.config.mjs，并重新 build + push
[ ] 官网三个安装按钮不再是「Download .zip」
[ ] 隐私政策 URL 在商店后台可正常打开
[ ] 记录首版发布日期，方便后续对照审核时长
```

---

## 附：关键节点

| 事件 | 日期 |
|---|---|
| 代码完成 | 2026-12-02 |
| 推送 GitHub（SSH over 443） | 2026-12-02 |
| Pages 项目创建并首次部署 | 2026-12-02 |
| 自定义域名生效 | 2026-12-02 |
| 商店提交 / 过审 | 待填 |
