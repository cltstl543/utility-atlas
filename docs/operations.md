# 发布与运维

## 基线与边界

首次核验时，远端 main 为 `eb92ebd68814928362aef97b21236a119a78335b`，只有 README.md 和 index.html。线上首页与该提交的 index.html 逐字节相同，SHA-256 为 `d4f2d1b4480326207774a8bae9ecd15c49b22fc9beb40c148339dabd897a1770`。该提交没有可见的 push 工作流或提交状态。文件相同不能证明 Git 推送会触发发布。

本项目只使用 Workers 静态资源。无需数据库、函数、付费 API、域名或广告预算。只使用免费方案及标准公开仓库运行器。达到免费额度时暂停构建并排查，不开启付费升级。仓库中的配置不代表 Cloudflare 账户已连接，也不能证明当前套餐或账单状态。

## 本地验证

1. 使用 Node 24 执行 `npm test`。每次构建会重建 public/，文件不提交 Git。
2. 用 `npx --yes wrangler@4.173.1 deploy --dry-run` 验证打包，命令不会发布。使用 `npx --yes wrangler@4.173.1 dev --local --port 8799` 启动本地 Workers 模拟。
3. 在另一终端执行 `ATLAS_URL=http://127.0.0.1:8799 npm run health`。普通静态服务器不模拟 Workers 的 404 页与响应头。
4. 可选浏览器回归需要 Python 3.9+、Playwright 和 Chromium。运行 `python3 tests/browser.py`。如有 axe-core，另跑 `AXE_PATH=/path/to/axe.min.js python3 tests/browser.py`。第二次仅为注入本地扫描器而在测试页面放宽 CSP，生产策略不变。自动扫描不能替代键盘、读屏和真实设备验证。

## 连接已存在的 Worker

- 在 Cloudflare 的 Workers & Pages 选择现有 `utility-atlas`，核对 workers.dev 地址、免费计划、最新可用部署版本和回滚入口。记录旧版本 ID。确认没有需保留的动态脚本、绑定或路由。查看 Settings → Builds 的 Git 连接，避免创建同名服务或重复发布流程。
- 如未连接，由账户持有人授权 Cloudflare 仅访问目标仓库。根目录为仓库根，生产分支为 main，Node 24。Wrangler 配置内的 build.command 会执行 `node build.mjs`。可留空 Workers Builds 独立构建命令，部署命令用 `npx --yes wrangler@4.173.1 deploy`。不要追加 `--assets .`。部署演练已覆盖 Wrangler 自定义构建。若控制台另有构建命令，先核对冲突。不要在 GitHub 存放个人密钥。
- 分支预览命令使用 `npx wrangler preview`。保留 wrangler.toml 中空的 `[previews]`，让非交互式预览复用顶层静态资源配置，无需生产绑定。先检查 Cloudflare Workers Builds 和 GitHub Actions 两项结果，确认预览不会覆盖生产。合并后在 Workers Builds 确认触发来源、main 提交 SHA、构建日志和发布版本。再运行 `npm run health` 比对线上页面和资源。最后实际操作一个计算器，检查浏览器控制台、robots.txt 与 sitemap.xml。只有提交、构建、线上三者对应才记录自动部署成功。若没有预览权限，不向不明地址发布。

## 自动检查与版本

`.github/workflows/checks.yml` 只在公开仓库运行，使用只读令牌，无部署权限。PR 和 main 推送运行单元与链接检查。main 推送后最多检查五次，间隔依次为 30、45、60、90 和 120 秒，成功即停止。首发遇到近两分钟排队，最后一次检查要留出实际部署时间。每天 03:23 UTC（北京时间 11:23）和手动运行也检查生产。定时任务在默认分支生效，运行时间可能延迟，公开仓库长期不活跃时 GitHub 可能停用定时任务。失败见 Actions → Site checks。健康检查只读取页面与文件，不执行页面脚本。HTML 核对正文，JS、CSS 和站点地图核对内容，robots 允许 Cloudflare 添加额外规则。

- 核对 GitHub 的运行记录和 Cloudflare 的部署记录。若站点可用但内容过旧，检查是否连接了正确分支、构建排队、缓存和部署根目录。较慢的构建可在完成后手动重跑检查。不要用重复触发发布来排查。
- 以 package.json 的版本和 Git 提交共同标识发布。功能、修复和不兼容变化分别调整次版本、补丁版本和主版本。生产验证通过后再给对应提交打 vX.Y.Z 标签，并记录 Cloudflare 版本、日期、验证结果。
- 若新版本异常，优先从 Workers 的 Deployments 回滚到上一次已验证版本，随后对引入问题的提交开 revert PR。回到初始单文件版时该版本没有 Wrangler 配置，不能直接依赖相同构建流程。保留上次已部署的静态版本，必要时从旧提交只导出 index.html 恢复。用旧版预期验证，避免新代码自动覆盖旧版。勿强推 main。

## 生产验证记录

2026-12-14 UTC，PR #1 的合并提交 `bcef3b3` 触发了 Workers Builds。Cloudflare 在 17:43:27 报告生产版本 `93eb80fc-b471-4660-a872-fbae83fd1552` 部署成功。12 个页面逐字节匹配构建结果，线上 8 项健康检查和移动端 API 计算器交互通过。首次 Actions 检查在 17:43:24 结束，仍读到旧站。上线后复查时应同时核对 Cloudflare 版本和线上内容。

回滚基线为 `eb92ebd`，Cloudflare 版本 `a54998b8-d103-4592-abb6-b327f83610cc`。后续发布以控制台中实际保留的可用版本为准。

## 待办

1. 完成 GitHub PR、Cloudflare 自动发布和线上验证，再提交 sitemap 到已验证的搜索控制台。核对抓取、规范网址与实际收录，不能以提交成功替代收录。
2. 检查真实移动设备、键盘与读屏使用体验，根据实际搜索查询改进示例。按需求选择首个翻译语言。
3. 定期核对免费额度、Action 固定版本和 Wrangler 兼容性。若引入第三方代码，重新审查隐私、CSP、同意管理和测试。

参考 [Cloudflare 构建设置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)、[静态资源路由](https://developers.cloudflare.com/workers/static-assets/routing/)、[GitHub 定时任务](https://docs.github.com/actions/using-workflows/events-that-trigger-workflows#schedule)。
