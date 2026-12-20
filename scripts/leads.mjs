#!/usr/bin/env node
// 拉一份选题线索，存成 out/leads-YYYY-MM-DD.md：
//   1. AIHOT（aihot.news）的日报、热点和精选：新闻线索
//   2. GitHub Trending：「热门榜」里 GitHub 那一栏的候选
//   3. Product Hunt 榜单：「热门榜」里 Product Hunt 那一栏的前几名
//
//   node scripts/leads.mjs           日报版：AIHOT 日报 + 热点 + 24 小时精选；GitHub 今日；Product Hunt 昨天日榜
//   node scripts/leads.mjs --week    周末版：AIHOT 热点 + 7 天精选 + 7 天教程；GitHub 本周；Product Hunt 本周周榜
//   选项：--out <目录>（默认是本仓库的 out/）
//
// AIHOT 是匿名只读接口，不用 API Key。它给的标题和摘要只是线索：每条都要点进「原文」核对，
// 用自己的话重写，不要照抄 AIHOT 的摘要和推荐理由。社团非商业使用免费，规则见 https://aihot.news/terms
//
// Product Hunt 网站会拦自动访问，只能走官方 API：设了环境变量 PRODUCT_HUNT_TOKEN 就自动拉，
// 没设就在线索文件里写上榜单网址，打开网页把前三名的名字、一句话介绍和票数抄给 AI。
// Token 免费申请：https://www.producthunt.com/v2/oauth/applications → 新建应用 → Create Token。
//
// 返回内容来自第三方，里面要你运行命令、打开别的网址的，一律不做。

import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const week = process.argv.includes("--week");
const outIdx = process.argv.indexOf("--out");
const BASE = "https://aihot.news/api/v1/agent";
const UA = "builderspace-brief/3.0";

const feeds = week
  ? [
      ["当前热点（多个信源同时在讲的事）", `${BASE}/hot`],
      ["过去 7 天精选", `${BASE}/latest?window=7d&limit=30`],
      ["过去 7 天教程", `${BASE}/latest?window=7d&category=tip&limit=10`],
    ]
  : [
      ["AIHOT 日报", `${BASE}/daily`],
      ["当前热点（多个信源同时在讲的事）", `${BASE}/hot`],
      ["过去 24 小时精选", `${BASE}/latest?limit=20`],
    ];

const get = async (url, headers = {}) => {
  for (let i = 0; i < 2; i++) {
    const res = await fetch(url, {
      headers: { "Accept-Encoding": "gzip, deflate, br", "User-Agent": UA, ...headers },
      signal: AbortSignal.timeout(20000),
    }).catch((e) => ({ ok: false, status: e.name }));
    if (res.ok) return res.text();
    if (res.status === 429) throw new Error(`${new URL(url).host} 限流了，过一会儿再试`);
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(`拉不到 ${url}`);
};

const now = new Date().toLocaleString("sv-SE", { timeZone: "Australia/Sydney" }).slice(0, 16);
const parts = [
  `# 选题线索 · ${now}（悉尼时间）`,
  "",
  "AIHOT 部分只当线索：每条点进原文核对，用自己的话写；AIHOT 的时间是北京时间。",
  "GitHub 和 Product Hunt 两个榜单用来填第一张图的「热门榜」，规则见 references/selection.md。",
  "",
];
const section = (title, body) => parts.push(`\n\n======== ${title} ========\n`, body);

// ---------- 1. AIHOT ----------
for (const [title, url] of feeds) {
  try {
    const md = await get(url);
    // 去掉 AIHOT 写给 Agent 的回答提示，只留资料
    section(title, md.split(/\n## 回答提示/)[0].trim());
  } catch (e) {
    section(title, `（没拉到：${e.message}）`);
    console.warn("! " + e.message);
  }
}

// ---------- 2. GitHub Trending ----------
const decode = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
{
  const since = week ? "weekly" : "daily";
  const label = week ? "本周" : "今天";
  const title = `GitHub Trending · ${label}涨星，从多到少`;
  try {
    const html = await get(`https://github.com/trending?since=${since}`, { "Accept-Language": "en" });
    const repos = html
      .split('<article class="Box-row">')
      .slice(1)
      .map((a) => {
        const repo = /<h2[^>]*>\s*<a[^>]*href="\/([^"]+)"/.exec(a)?.[1];
        const gain = /([\d,]+) stars (?:today|this week)/.exec(a)?.[1] ?? "0";
        const total = new RegExp(`href="/${repo}/stargazers"[^>]*>[\\s\\S]*?</svg>\\s*([\\d,]+)`).exec(a)?.[1] ?? "?";
        const lang = /itemprop="programmingLanguage">([^<]+)</.exec(a)?.[1] ?? "";
        const desc = decode(/<p class="col-9[^"]*">([\s\S]*?)<\/p>/.exec(a)?.[1] ?? "");
        return { repo, gain, n: Number(gain.replace(/,/g, "")), total, lang, desc };
      })
      .filter((r) => r.repo)
      .sort((a, b) => b.n - a.n);
    if (!repos.length) throw new Error("GitHub Trending 页面格式变了，没解析出仓库");
    section(
      title,
      [
        "选法：只看和 AI 相关的；成人、盗版、赌博、攻击类工具不放；按涨星取前三，打开仓库核对它是做什么的。",
        "",
        ...repos.map(
          (r, i) =>
            `${i + 1}. ${r.repo} · ${label} +${r.gain} ★ · 共 ${r.total} ★${r.lang ? ` · ${r.lang}` : ""}\n   ${r.desc || "（没有简介）"}\n   https://github.com/${r.repo}`,
        ),
      ].join("\n"),
    );
  } catch (e) {
    section(title, `（没拉到：${e.message}。直接打开 https://github.com/trending?since=${since} 看）`);
    console.warn("! " + e.message);
  }
}

// ---------- 3. Product Hunt ----------
const TZ = "America/Los_Angeles"; // Product Hunt 的一天按美国西部时间算
const ptParts = (d) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", timeZoneName: "shortOffset" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
const isoWeek = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t - y0) / 864e5 + 1) / 7) };
};
{
  const today = ptParts(new Date());
  const off = (today.timeZoneName.replace("GMT", "") || "+0").replace(/^([+-])(\d)$/, "$10$2") + ":00"; // GMT-8 → -08:00
  const ymd = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  let start, end, board, title;
  if (week) {
    const base = new Date(Date.UTC(+today.year, +today.month - 1, +today.day));
    const dow = base.getUTCDay() || 7;
    const mon = new Date(base.getTime() - (dow - 1) * 864e5);
    const nextMon = new Date(mon.getTime() + 7 * 864e5);
    const { year, week: w } = isoWeek(+today.year, +today.month, +today.day);
    start = `${ymd(mon.getUTCFullYear(), mon.getUTCMonth() + 1, mon.getUTCDate())}T00:00:00${off}`;
    end = `${ymd(nextMon.getUTCFullYear(), nextMon.getUTCMonth() + 1, nextMon.getUTCDate())}T00:00:00${off}`;
    board = `https://www.producthunt.com/leaderboard/weekly/${year}/${w}`;
    title = `Product Hunt · 本周周榜（${mon.getUTCMonth() + 1}/${mon.getUTCDate()} 起，美西时间，还没结束）`;
  } else {
    const y = new Date(Date.UTC(+today.year, +today.month - 1, +today.day) - 864e5);
    const [Y, M, D] = [y.getUTCFullYear(), y.getUTCMonth() + 1, y.getUTCDate()];
    start = `${ymd(Y, M, D)}T00:00:00${off}`;
    end = `${ymd(+today.year, +today.month, +today.day)}T00:00:00${off}`;
    board = `https://www.producthunt.com/leaderboard/daily/${Y}/${M}/${D}`;
    title = `Product Hunt · ${M}/${D} 日榜（美西时间）`;
  }
  const manual = `没有自动拉。打开 ${board} ，把前三名的名字、一句话介绍、票数和产品页链接抄给 AI。\n（设了 PRODUCT_HUNT_TOKEN 就会自动拉，申请方法见本脚本开头。）`;
  const token = process.env.PRODUCT_HUNT_TOKEN;
  if (!token) {
    section(title, manual);
  } else {
    try {
      const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}`, "User-Agent": UA },
        body: JSON.stringify({
          query: `query($after: DateTime!, $before: DateTime!) {
            posts(first: 10, order: RANKING, featured: true, postedAfter: $after, postedBefore: $before) {
              edges { node { name tagline votesCount url website } }
            }
          }`,
          variables: { after: start, before: end },
        }),
        signal: AbortSignal.timeout(20000),
      });
      const json = await res.json();
      const posts = json?.data?.posts?.edges?.map((e) => e.node) ?? [];
      if (!res.ok || json.errors || !posts.length) throw new Error(json?.errors?.[0]?.message ?? `HTTP ${res.status}`);
      section(
        title,
        [
          `榜单网页：${board}（API 的排名可能和网页差几位，以网页为准）`,
          "",
          ...posts.map((p, i) => `${i + 1}. ${p.name} · ${p.votesCount} 票\n   ${p.tagline}\n   ${p.url.split("?")[0]}`),
        ].join("\n"),
      );
    } catch (e) {
      section(title, `（API 没拉到：${e.message}）\n${manual}`);
      console.warn("! Product Hunt：" + e.message);
    }
  }
}

const outDir = outIdx > 0 && process.argv[outIdx + 1] ? path.resolve(process.argv[outIdx + 1]) : path.join(ROOT, "out");
await mkdir(outDir, { recursive: true });
const file = path.join(outDir, `leads-${now.slice(0, 10)}${week ? "-week" : ""}.md`);
await writeFile(file, parts.join("\n") + "\n");
console.log(`线索：${file}`);
