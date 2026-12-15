# 搜索与收入验证

截至 2026-12-14，使用 [需求清单](demand.csv)、[商业机会库](opportunities.csv) 与 [来源表](sources.csv) 交叉核对。状态仅表示公开资料核验，未注册或获批商业账户。没有广告、联盟链接或广告点击监测。0 元是本次新增支出，任何未接入的收入及历史账单项仍是未知。

## 为什么先试缓存核算

英文社区问题 [Stack Overflow 79451488](https://stackoverflow.com/questions/79451488) 直接询问缓存输入是否从总量扣除，Stack Exchange API 当日返回 2,625 次累计浏览。另有[近期开发者报告](https://github.com/NousResearch/hermes-agent/issues/169520)讨论写入被算成普通输入造成误差。[官方示例](https://developers.openai.com/api/docs/guides/prompt-caching/)展示互斥的读取和写入类别。[LLM Price Check](https://llmpricecheck.com/calculator/)可见界面侧重模型、输入输出与调用量。这组证据支持一个可复算的任务。不能据此断言英文搜索量高、排名容易、存在付费转化或其他工具都没有同类功能。

原 /api-token-cost/ 内加入计算缓存读写和回本次数的开关，保留普通估算。使用总输入包含读取及写入的口径。若账单有多种写入价格，应分开算或用按写入数量加权的价格。未新增相似落地页。其余工具的候选关键词按竞品覆盖和使用场景作定性筛选，暂无搜索控制台样本、地域拆分、月搜索量、点击单价或可信的关键词难度数据。不能将社区流量或平台广告文案当成本站需求。

首次获得完整搜索周后，记录查询中 cache、cached input、write、break even 等词的曝光、点击和对应页面。按来源和国家分开，连续观察四个完整周。无曝光先查验证、规范网址与收录，有曝光无点击再改标题和例题。有访客后才考虑匹配服务。商业归因只接受获批平台去重后的有效点击、合格订单、可提现余额及实际结算凭据。不得以自动请求、排名抓取、自己点击或自购测试变现。

## 验证与收录

- Google 用网址前缀 `https://utility-atlas.linshb0512.workers.dev/`。将控制台发给本人的公开 HTML meta 标记 content 值填入 ops/public.json 的 googleVerification，经 PR 发布，核对线上首页后由本人点验证。保留该值。站点地图地址为 `https://utility-atlas.linshb0512.workers.dev/sitemap.xml`。已通过 robots 声明，不能代替后台提交回执。
- Bing 可以在 My Sites 从已验证的 Search Console 导入站点及地图。若不愿向 Bing 共享验证列表，另取 Bing 的 msvalidate.01 公开值填入 bingVerification 并单独验证。不要填入任何账户密钥。
- IndexNow 在根目录提供独立公开证明文件。首次通知针对同日全面改版的页面。之后仅对比 main 推送前后的站点地图和 HTML 变化，忽略纯页脚版本和统计控件变化。只在首轮生产推送检查后执行，校验同源、证明与线上正文，每批一次提交至 Bing。PR、定时检查、重跑均不提交。HTTP 200 仅表示收到，202 需等待密钥验证。失败先排查版本、状态码与限流。若前一版本不在浅克隆中，停止通知并检查日志。改动仅涉及 JS 或 CSS 时不提交。禁止反复通知没有更新的页面。
- 私有环境可给已授权账户提供短期 GSC_ACCESS_TOKEN 与 BING_WEBMASTER_KEY。执行 `npm run report -- --submit-sitemaps` 只向已配置的平台提交固定地图。Google 需要已验证站点与 webmasters 写入范围，平时查询只需 webmasters.readonly。若已手动提交或导入则不要重复提交。不使用 Google Indexing API 推送计算器。

## 真实访问与隐私

Cloudflare 的托管请求包括机器人和运维检查，不能代表访问人数。可选的免费 Web Analytics 采用手动安装。2026-12-15 站点所有者已为完整的 workers.dev 主机名取得公开站点标识。只填 cloudflareWebAnalytics 公开站点标识，不得填写账户 API 令牌。保持自动注入关闭。启用前复核隐私声明、数据处理及跨境适用条件；不满足则保持空值。构建在空值时不发布测量脚本，也不放开外部连接。

仅生产域名中明确点击页脚分享按钮的单次页面才会加载官方脚本，不记忆选择。带查询或片段、DNT、GPC、自动化浏览器及预览域跳过。禁用时清空值并重新发布。用测试拦截检查第三方调用，切勿在生产点击制造数据。启用后按站点与来源筛选并开启 Exclude Bots，排除内部测试、广告参数和疑似推广流量。将付费来源无法分离的访问保留为未知。选择性参与会低估访问，访问、浏览量、搜索点击不能互换。

生产检查比对 /measure.mjs、隐私页和安全策略，发现自动注入时报告异常。技术检查无法证明后台收到访问。只在 Cloudflare Web Analytics 中看到对应主机名、统计时间与真实访问后确认收数。访客在页脚自愿分享当前页面，无法据此计算全站访客或转化率。不要将所有搜索引擎来源直接认定为自然流量。缺少可区分付费的证据时省略 organicVisits。

## 周报

公开 Actions 的 Site checks 每周四 UTC 03:23（北京时间 11:23）在每日检查中输出上一个完整周一至周日的摘要，生产发布和手动运行也会生成快照。运行时间可能延迟。在 Actions 的 Summary 查阅。公开环境强制跳过个人平台凭据和账本，只有技术数据自动填充。定时任务依赖 GitHub 启用，长期无活动可能暂停。健康状态是检查时点的匹配数，不是历史可用率。

授权后在可信私有环境执行 `npm run build` 和 `node ops/report.mjs`。需要时可在本人已有的私有定时环境定期运行。仅当七个日期完整时汇总曝光和搜索点击，Google 只取网页最终数据，Bing 含其他垂直渠道。Google 索引数以本次清单 URL Inspection 结果为准，最多检查 50 条，缺报时不推算。Bing 使用最近一次 InIndex 及日期。不同引擎有重叠，不求和。接口配置和凭据由本人私下管理，禁发到聊天、日志、仓库、站点或前端。

可通过 ATLAS_PRIVATE_WEEK 指向仓库外私有 JSON 文件。必须含 start 与 end（YYYY-MM-DD）、source（账单或统计来源说明）。可选聚合字段为 views（Page views）、visits（Visits）、organicVisits、validClicks、withdrawableCny、receivedCny、costCny。没有凭证则省略，明确核实为零才填 0。外币保留原始凭证并记录实际汇率，余额不得与到账累加。不要写入访客标识、账户信息或税务材料。
