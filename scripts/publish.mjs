#!/usr/bin/env node
// 把一期放上官网：在官网仓库开一个 PR，审核人合并就上线。
//
// 用法：node scripts/publish.mjs issues/2026-12-21.json
//         --slot am|pm（默认读 JSON 的 slot，没写就看 out/ 里出过哪一版的图）
//         --out <目录>（图在哪，默认当前文件夹的 out/）
//         --no-images（只放文字，不放三张图）
//         --dry-run（照样复制、压图、检查、提交到临时副本，但不推送、不开 PR）
//         --config <文件>（默认当前文件夹的 brief.config.json）
//
// 官网仓库写在 brief.config.json 的 site 里，见 references/config.md。
// 不动官网仓库里你正在用的那份代码：每次从远端主分支新开一个临时副本（git worktree），做完就删。
// 本地只跑官网自己的早报测试；完整检查（lint、类型、构建）交给 PR 上的 CI。

import { execFile, spawn } from "node:child_process";
import { copyFile, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { config, expand } from "./config.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const valued = ["--slot", "--out", "--config"];
const file = args.find((a, i) => !a.startsWith("--") && !valued.includes(args[i - 1]));
const dry = flag("--dry-run");

const fail = (msg) => {
  console.error("✗ " + msg);
  process.exit(1);
};
const run = promisify(execFile);
const git = (cwd, ...a) => run("git", ["-C", cwd, ...a], { maxBuffer: 64 << 20 }).then((r) => r.stdout.trim());
// 长步骤把输出直接给用户看
const live = (cmd, a, opts = {}) =>
  new Promise((ok, no) => {
    const p = spawn(cmd, a, { stdio: "inherit", ...opts });
    p.on("error", no);
    p.on("close", (code) => (code ? no(new Error(`${cmd} ${a.join(" ")} 退出码 ${code}`)) : ok()));
  });

if (!file) fail("要说明发哪一期，例如：node scripts/publish.mjs issues/2026-12-21.json");
if (/-test\.json$/.test(file)) fail("这是测试稿（-test.json），不发到官网");

// ---------- 设置 ----------
const site = config.site;
if (!site?.repo)
  fail(
    "还没设官网仓库。在工作文件夹的 brief.config.json 里写：\n" +
      '  "site": { "repo": "~/Developer/Bulidspace" }\n' +
      "  说明见 references/config.md。不发官网的话不用管这一步。",
  );
const repo = expand(site.repo);
const dir = site.dir ?? "src/content/briefs";
const base = site.branch ?? "main";
const remote = site.remote ?? "origin";
if (!(await stat(path.join(repo, ".git")).catch(() => null))) fail(`${repo} 不是 git 仓库，检查 brief.config.json 的 site.repo`);

// ---------- 这一期 ----------
const data = JSON.parse(await readFile(file, "utf8").catch((e) => fail(`读不了 ${file}：${e.message}`)));
if (!/^\d{4}-\d\d-\d\d$/.test(data.date ?? "")) fail(`${file} 里没有 date，或者不是 2026-12-21 这种格式`);
if (data.build && !data.build.tested)
  fail("「动手」还没人实测（build 里没有 tested）。照着做一遍、把实测用时填进去再发；这期不放动手就删掉 build。");

const outDir = path.resolve(opt("--out", "out"));
const shots = (await readdir(outDir).catch(() => [])).filter((f) => f.startsWith(`ai-brief-${data.date}-`) && f.endsWith(".png"));
const slotsWithImages = [...new Set(shots.map((f) => f.slice(`ai-brief-${data.date}-`.length, -4).split("-")[0]))].filter((s) => s === "am" || s === "pm");
const slot = opt("--slot") ?? data.slot ?? (slotsWithImages.length === 1 ? slotsWithImages[0] : null);
if (slot !== "am" && slot !== "pm")
  fail(
    slotsWithImages.length > 1
      ? "out/ 里早报晚报的图都有，加 --slot am 或 --slot pm 说明发哪一版"
      : `out/ 里没有 ${data.date} 的图，不知道是早报还是晚报。先出图，或者加 --slot am / --slot pm`,
  );
if (data.slot && data.slot !== slot) fail(`JSON 里写的是 ${data.slot}，命令里是 ${slot}，两个要一致`);
const id = `${data.date}-${slot}`;
const label = `${data.date.slice(5).replace("-", "/")} ${slot === "am" ? "早报" : "晚报"}`;

// 先按模板的规矩检查一遍，有 ✗ 就停
console.log(`检查 ${file} …`);
await live(process.execPath, [path.join(ROOT, "scripts", "render.mjs"), file, "--check", "--slot", slot]).catch(() =>
  fail("上面有 ✗，改完再发"),
);

// 三张图：要么三张都有、而且比稿子新，要么不放
let images = [];
if (!flag("--no-images")) {
  images = shots.filter((f) => f.startsWith(`ai-brief-${id}-`)).sort();
  const jsonTime = (await stat(file)).mtimeMs;
  if (images.length !== 3)
    fail(`out/ 里 ${id} 的图有 ${images.length} 张，官网要三张。先出图：node ${path.join(ROOT, "scripts", "render.mjs")} ${file} --slot ${slot}；只发文字就加 --no-images`);
  for (const f of images)
    if ((await stat(path.join(outDir, f))).mtimeMs < jsonTime) fail(`${f} 比稿子旧，稿子改过之后还没重出图。先重出一遍再发`);
}

// ---------- 官网仓库的临时副本 ----------
console.log(`\n从 ${remote}/${base} 拉最新的官网代码 …`);
await git(repo, "fetch", "--quiet", remote, base).catch((e) => fail(`拉不下来官网仓库：${e.stderr || e.message}`));
const tmp = await mkdtemp(path.join(os.tmpdir(), "brief-publish-"));
const branch = `brief/${id}-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;
await git(repo, "worktree", "add", "--quiet", "-b", branch, tmp, `${remote}/${base}`);
const cleanup = async () => {
  await git(repo, "worktree", "remove", "--force", tmp).catch(() => {});
  await git(repo, "branch", "-D", branch).catch(() => {}); // 推上去的分支在远端，本地这条不用留
};

try {
  const dest = path.join(tmp, dir);
  if (!(await stat(dest).catch(() => null))) throw new Error(`官网仓库里没有 ${dir}，检查 brief.config.json 的 site.dir`);
  // 换一版图时，旧图先删掉（比如这期改成只发文字）
  for (const f of await readdir(dest)) if (f.startsWith(`ai-brief-${id}-`) && f.endsWith(".png")) await rm(path.join(dest, f));
  await copyFile(file, path.join(dest, `${id}.json`));

  if (images.length) {
    let sharp;
    try {
      ({ default: sharp } = await import("sharp"));
    } catch {
      throw new Error(`压图要用 sharp。到 ${ROOT} 运行 npm install`);
    }
    // 和官网现有的图一样：8 位调色板 PNG，一张两三百 KB
    for (const f of images) {
      const to = path.join(dest, f);
      await sharp(path.join(outDir, f)).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toFile(to);
      const [a, b] = [(await stat(path.join(outDir, f))).size, (await stat(to)).size];
      console.log(`  ${f}：${Math.round(a / 1024)} KB → ${Math.round(b / 1024)} KB`);
    }
  }

  await git(tmp, "add", "-A", dir);
  const changed = (await git(tmp, "diff", "--cached", "--name-status")).split("\n").filter(Boolean);
  if (!changed.length) {
    console.log(`\n官网上的 ${id} 已经是这一版，不用再发。`);
    await cleanup();
    process.exit(0);
  }
  const isNew = changed.some((l) => l.startsWith("A") && l.endsWith(`${id}.json`));
  console.log(`\n${isNew ? "新的一期" : "更新已经上线的一期"}：\n${changed.map((l) => "  " + l.replace("\t", " ")).join("\n")}`);

  // 官网自己的早报测试：文件名、日期、链接、编号、三张图
  console.log("\n跑官网的早报测试 …");
  try {
    await live("pnpm", ["install", "--frozen-lockfile", "--prefer-offline", "--silent"], { cwd: tmp });
  } catch (e) {
    throw new Error(`官网的依赖装不上（${e.code === "ENOENT" ? "没装 pnpm" : e.message}）。装好 pnpm 再试`);
  }
  await live("pnpm", ["exec", "vitest", "run", "src/lib/briefs.test.ts"], { cwd: tmp }).catch(() => {
    throw new Error("官网的早报测试没过，看上面哪一条失败");
  });

  const what = isNew ? "加一期" : "更新";
  await git(tmp, "commit", "--quiet", "-m", `AI 早报：${what} ${label}`);
  if (dry) {
    console.log(`\n试跑完成：检查都过了，没有推送，也没开 PR。去掉 --dry-run 就会正式开 PR。`);
    await cleanup();
    process.exit(0);
  }

  console.log(`\n推送 ${branch} …`);
  await live("git", ["-C", tmp, "push", "--quiet", "-u", remote, branch]).catch(() => {
    throw new Error("推送失败。确认你对官网仓库有写权限，没有就找技术负责人");
  });

  const env = { ...process.env };
  if (site.gh_user) {
    const t = await run("gh", ["auth", "token", "--user", site.gh_user]).catch(() => null);
    if (t) env.GH_TOKEN = t.stdout.trim();
    else console.warn(`! gh 里没有登录 ${site.gh_user}，用 gh 当前的账号开 PR`);
  }
  const counts = ["product", "model", "policy", "other"].map((k) => (data[k] ?? []).length);
  const body = [
    `${isNew ? "新的一期" : "更新"}：${label}${data.edition === "weekend" ? `（周末版 ${data.range ?? ""}）` : ""}`,
    "",
    `- 新闻 ${counts.reduce((a, b) => a + b, 0)} 条：产品 ${counts[0]}、模型 ${counts[1]}、政策 ${counts[2]}、其他 ${counts[3]}`,
    `- 三张图：${images.length ? "有，已压缩" : "没放"}`,
    `- 动手：${data.build ? `有，实测 ${data.build.tested}` : "没有"}`,
    "",
    "发布前已过：早报模板的检查、官网的早报测试。lint、类型和构建看 CI。",
    "",
    `合并后上线：/learn/ai-brief/${id}`,
    "",
    "由 builderspace-brief 的 scripts/publish.mjs 生成。",
  ].join("\n");
  const bodyFile = path.join(os.tmpdir(), `brief-pr-${id}.md`);
  await writeFile(bodyFile, body);
  const pr = await run("gh", ["pr", "create", "--base", base, "--head", branch, "--title", `AI 早报：${what} ${label}`, "--body-file", bodyFile], { cwd: tmp, env }).catch((e) => {
    throw new Error(`分支推上去了，但 PR 没开成：${(e.stderr || e.message).trim()}\n  可以到 GitHub 上手动给 ${branch} 开 PR`);
  });
  console.log(`\nPR：${pr.stdout.trim()}\n审核人看过、合并之后，官网就上线这一期。`);
  await cleanup();
} catch (e) {
  await cleanup();
  fail(e.message);
}
