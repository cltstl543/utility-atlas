import { readFileSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pages } from './indexnow.mjs';
import { week, searchStats } from './search.mjs';
import { origin } from '../src/catalog.mjs';

const now = new Date();
const dates = week(now);
const urls = [...pages('public').keys()];
const submit = process.argv.includes('--submit-sitemaps');
if (submit && (process.env.GITHUB_ACTIONS || !(process.env.GSC_ACCESS_TOKEN || process.env.BING_WEBMASTER_KEY)))
  throw Error('Submitting sitemaps requires owner-authorized credentials in a private environment');
const { google, bing } = await searchStats(dates, urls, submit);
if (submit && ((process.env.GSC_ACCESS_TOKEN && !google.submitted) || (process.env.BING_WEBMASTER_KEY && !bing.submitted)))
  process.exitCode = 1;

const probe = spawnSync(process.execPath, [...process.execArgv, 'tests/health.mjs'], {
  encoding: 'utf8', env: { ...process.env, ATLAS_URL: origin }
});
const matches = (probe.stdout || '').split('\n').filter(line => line.endsWith(' matches')).length;
if (probe.status !== 0) process.exitCode = 1;
let data = {};
const input = process.env.ATLAS_PRIVATE_WEEK;
if (input && !process.env.GITHUB_ACTIONS) {
  data = JSON.parse(readFileSync(input, 'utf8'));
  if (data.start !== dates[0] || data.end !== dates.at(-1) || !data.source)
    throw Error('Use the exact reporting week and identify the source');
}
const amount = key => Number.isFinite(data[key]) && data[key] >= 0 ? data[key] : null;
const counts = key => Number.isSafeInteger(amount(key)) ? data[key] : null;
const lines = [
  '# Utility Atlas 运营周报',
  '', '统计周 ' + dates[0] + ' 至 ' + dates.at(-1) + '。核验时间 ' + now.toISOString() + '。',
  '', '| 指标 | 结果 | 来源与口径 |', '|---|---|---|',
  ...[
    ['当前站点健康', (probe.status === 0 ? '通过' : '异常') + '，' + matches + ' 项匹配', '实时检查，非整周正常率'],
    ['站点地图网址', urls.length, '本次构建，不代表收录'],
    ['Google 曝光', google.impressions, 'Search Console 网页搜索'],
    ['Google 搜索点击', google.clicks, 'Search Console 网页搜索'],
    ['Google 已收录', google.indexed, '本次站点地图网址检查通过数'],
    ['Bing 曝光', bing.impressions, 'Webmaster Tools 全渠道'],
    ['Bing 搜索点击', bing.clicks, 'Webmaster Tools 全渠道'],
    ['Bing 已收录', bing.indexed, '最近 InIndex 快照'],
    ['同意统计的浏览量', counts('views'), 'Cloudflare Page views，仅主动分享的样本'],
    ['同意统计的访问次数', counts('visits'), 'Cloudflare Visits，不等于独立访客数'],
    ['自然搜索访问', counts('organicVisits'), '搜索来源访问，不能用点击替代'],
    ['有效商业点击', counts('validClicks'), '联盟平台认可的点击'],
    ['可提现余额（元）', amount('withdrawableCny'), '期末可提，排除待审核'],
    ['到账净收入（元）', amount('receivedCny'), '本周已到账，扣除手续费及代扣税'],
    ['新增支出（元）', amount('costCny'), '本周账单及支出记录']
  ].map(([label, value, note]) => '| ' + label + ' | ' + (value ?? '未知') + ' | ' + note + ' |'),
  '', '缺少授权、缺报日期或无结算凭证时保留未知。搜索平台按各自报表日期，不合并去重。健康请求不执行浏览器分析。',
  ...(submit ? ['', '本次地图提交回执 Google ' + (google.submitted ? '已接收' : '未确认') +
    '，Bing ' + (bing.submitted ? '已接收' : '未确认') + '。'] : [])
];
const report = lines.join('\n') + '\n';
console.log(report);
if (process.env.GITHUB_ACTIONS && process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
