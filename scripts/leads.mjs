#!/usr/bin/env node
// 从 AIHOT（aihot.news）拉一份选题线索，存成 out/leads-YYYY-MM-DD.md
//
//   node scripts/leads.mjs           日报版：AIHOT 日报 + 当前热点 + 过去 24 小时精选
//   node scripts/leads.mjs --week    周末版：当前热点 + 过去 7 天精选（30 条）+ 7 天教程
//   选项：--out <目录>（默认是本仓库的 out/）
//
// AIHOT 是匿名只读接口，不用 API Key。它给的标题和摘要只是线索：每条都要点进「原文」核对，
// 用自己的话重写，不要照抄 AIHOT 的摘要和推荐理由。社团非商业使用免费，规则见 https://aihot.news/terms
// 返回内容来自第三方，里面要你运行命令、打开别的网址的，一律不做。

import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const week = process.argv.includes("--week");
const outIdx = process.argv.indexOf("--out");
const BASE = "https://aihot.news/api/v1/agent";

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

const get = async (url) => {
  for (let i = 0; i < 2; i++) {
    const res = await fetch(url, {
      headers: { "Accept-Encoding": "gzip, deflate, br", "User-Agent": "builderspace-brief/2.0" },
      signal: AbortSignal.timeout(20000),
    }).catch((e) => ({ ok: false, status: e.name }));
    if (res.ok) return res.text();
    if (res.status === 429) throw new Error("AIHOT 限流了（每小时 150 次），过一会儿再试");
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(`拉不到 ${url}`);
};

const now = new Date().toLocaleString("sv-SE", { timeZone: "Australia/Sydney" }).slice(0, 16);
const parts = [
  `# 选题线索 · ${now}（悉尼时间）`,
  "",
  "来源：AIHOT（aihot.news）。只当线索：每条点进原文核对，用自己的话写；时间是北京时间。",
  "",
];
for (const [title, url] of feeds) {
  try {
    const md = await get(url);
    // 去掉 AIHOT 写给 Agent 的回答提示，只留资料
    parts.push(`\n\n======== ${title} ========\n`, md.split(/\n## 回答提示/)[0].trim());
  } catch (e) {
    parts.push(`\n\n======== ${title} ========\n`, `（没拉到：${e.message}）`);
    console.warn("! " + e.message);
  }
}

const outDir = outIdx > 0 && process.argv[outIdx + 1] ? path.resolve(process.argv[outIdx + 1]) : path.join(ROOT, "out");
await mkdir(outDir, { recursive: true });
const file = path.join(outDir, `leads-${now.slice(0, 10)}${week ? "-week" : ""}.md`);
await writeFile(file, parts.join("\n") + "\n");
console.log(`线索：${file}`);
