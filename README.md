# BuilderSpace AI 日报

UNSW BuilderSpace Society 的 AI 日报模板：一套选题和写作规范，加两个脚本（拉选题线索、把 JSON 变成三张手机图）。谁来做都能出一样水准的图。

| AI 产品 | AI 模型 | 政策和其他 |
|---|---|---|
| ![](examples/ai-brief-2026-12-20-1-product.png) | ![](examples/ai-brief-2026-12-20-2-model.png) | ![](examples/ai-brief-2026-12-20-3-policy.png) |

## 每期产出

三张 1500px 宽的图，每张大约一屏，每张一个榜：

1. **AI 产品**：能直接用的 app、功能和工具。下面是「热门榜」：Product Hunt 前三 + GitHub 热门前三。底部是「本周动手」：一个 5–15 分钟的小练习，做完发群里
2. **AI 模型**：新模型、价格、开源权重、下线日期
3. **政策和其他**：上半是政策（法规、公司使用规则、学校规定），下半是其他（安全事件、研究、行业动态）

每张图里，榜首一条写成大卡片（标题、两三行事实、一句「对你」），其余一行一条。需要提防的条目带黑色「要当心」标记和截止日期。每张 2–5 条，全期最多 15 条。

另有一段群配文，按编号列出每条的原文链接。**发群时三张按 1、2、3 连着发，紧接着贴配文。**

信息员第一次用，先看 [信息员上手.md](信息员上手.md)。

## 用法一：让 AI 来做（推荐）

适用于 Claude Code、Codex 等支持 skill 的工具。

```bash
# Claude Code
git clone https://github.com/EdwinjJ1/builderspace-brief ~/.claude/skills/builderspace-brief
cd ~/.claude/skills/builderspace-brief && npm install && npx playwright install chromium
```

Codex 用户把路径换成 `~/.agents/skills/builderspace-brief`（旧版 Codex 是 `~/.codex/skills/`）。

装好后新开一个对话，在你的工作文件夹里说「做今天的 AI 日报」或「做这周的 AI 日报」，图和配文会存在那个文件夹的 `out/` 里。AI 会按 [SKILL.md](SKILL.md) 拉线索、核对原文、挑选、写稿、出图、自查，最后把图和配文的路径给你。**发群之前自己再看一遍。**

## 用法二：自己写

1. 拉线索：`node scripts/leads.mjs`（周末版加 `--week`），打开 `out/leads-日期.md` 挑新闻，每条点进原文核对。里面还有 GitHub 热门；Product Hunt 要设 `PRODUCT_HUNT_TOKEN` 才能自动拉，不然照里面给的网址打开榜单看
2. 复制 [examples/2026-12-20.json](examples/2026-12-20.json) 到 `issues/` 下，改成当天的日期
3. 按 [references/writing.md](references/writing.md) 填内容，字段说明见 [references/schema.md](references/schema.md)
4. 出图：

```bash
npm install && npx playwright install chromium   # 第一次
node scripts/render.mjs issues/2026-12-21.json
```

图和配文在 `out/` 里。脚本会检查缺字段、每张条数、字数、加粗、禁用词，出图后还会检查有没有一段话最后一行只剩一两个字。`✗` 必须改，`!` 尽量改。

只想检查不出图：`node scripts/render.mjs issues/2026-12-21.json --check`

## 文件

| 路径 | 内容 |
|---|---|
| `信息员上手.md` | 给信息员的安装和每期做法 |
| `SKILL.md` | 给 AI 的完整流程 |
| `references/selection.md` | 选哪几条：读者、四类怎么分、打分、配比、不选什么 |
| `references/writing.md` | 怎么写：榜首大卡片、一行条、本周动手、改写示例、禁用词 |
| `references/sources.md` | 去哪找、怎么核对，AIHOT 怎么用 |
| `references/schema.md` | JSON 字段 |
| `template/` | 图的 CSS、logo、字体 |
| `scripts/leads.mjs` | 拉选题线索：AIHOT、GitHub 热门、Product Hunt 榜单 |
| `scripts/render.mjs` | 检查 + 出图 + 生成配文 |
| `examples/` | 一期完整样刊 |

## 规矩

- 每个数字都要能在一手来源里找到。AIHOT 和别人家的早报只当线索，自己找原文、自己写。
- 每张 2–5 条，全期最多 15 条。哪类凑不够就少发一张，不凑数。
- 不写成员名字，署名只写职能。
- 不放 emoji 和炒作词。

## 版式

黑、白、银，吉祥物的琥珀色是唯一的彩色，和官网一致。中文字体用系统自带的苹方（Mac）或微软雅黑（Windows），英文用 Outfit，等宽字用 Geist Mono，两款都是 SIL OFL 许可，可免费商用。

## 许可

代码和文档用 MIT 许可，欢迎别的社团拿去改。两个例外：

- `template/assets/` 里的 logo 和吉祥物属于 UNSW BuilderSpace Society，不在 MIT 范围内。拿去用的请换成自己的。
- Outfit 和 Geist Mono 两款字体是 SIL OFL 1.1，许可证全文在 `template/assets/` 里。

改模板、补信息源、修脚本，直接提 issue 或 PR。
