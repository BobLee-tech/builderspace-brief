# BuilderSpace AI 早报 / 晚报

UNSW BuilderSpace Society 的 AI 新闻图模板：一套选题和写作规范，加两个脚本（拉选题线索、把 JSON 变成三张手机图）。谁来做都能出一样水准的图。

| AI 产品 | AI 模型 | 政策和其他 |
|---|---|---|
| ![](examples/ai-brief-2026-12-20-am-1-product.png) | ![](examples/ai-brief-2026-12-20-am-2-model.png) | ![](examples/ai-brief-2026-12-20-am-3-policy.png) |

悉尼时间 14:00 前出的是浅色「AI 早报」（上图），之后出的是深色「AI 晚报」（[晚报样刊](examples/ai-brief-2026-12-20-pm-1-product.png)）。设计取自官网 builderspace.dev 的视觉系统，见 [references/design.md](references/design.md)。

## 每期产出

三张 1500px 宽的图，每张大约一屏，每张一个榜：

1. **AI 产品**：能直接用的 app、功能和工具。下面是「热门榜」：Product Hunt 前三 + GitHub 热门前三
2. **AI 模型**：新模型、价格、开源权重、下线日期。底部是「动手」：一个信息员亲手做过的小练习，命令放在配文里方便复制
3. **政策和其他**：上半是政策（法规、公司使用规则、学校规定），下半是其他（安全事件、研究、行业动态）

每张图里，榜首一条写成大卡片（标题、两三行事实、一句「对你」），其余一行一条。需要提防的条目带一个提醒胶囊，写清是「下线」「安全」「新规」还是「截止」，有日期的挂在旁边。每张 2–5 条，全期最多 15 条。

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

1. 拉线索：`node scripts/leads.mjs`（周末版加 `--week`），打开 `out/leads-日期.md` 挑新闻，原文已经抓在 `out/src-日期/` 里，链接后面写着对应文件；没抓到的点进去核对。里面还有 GitHub 热门；Product Hunt 要设 `PRODUCT_HUNT_TOKEN` 才能自动拉，不然照里面给的网址打开榜单看
2. 复制 [examples/2026-12-20.json](examples/2026-12-20.json) 到 `issues/` 下，改成当天的日期
3. 按 [references/writing.md](references/writing.md) 填内容，字段说明见 [references/schema.md](references/schema.md)
4. 出图：

```bash
npm install && npx playwright install chromium   # 第一次
node scripts/render.mjs issues/2026-12-21.json
```

图和配文在 `out/` 里。每条要附 `proof`（原文原句），脚本会对照原文核对数字、日期和用词，见 [references/schema.md](references/schema.md)。脚本还会检查缺字段、每张条数、字数、加粗、禁用词，出图后还会检查有没有一段话最后一行只剩一两个字。`✗` 必须改，`!` 尽量改。

早报还是晚报按出图时的悉尼时间自动定；要指定就加 `--slot am` 或 `--slot pm`。

时区、信息源、几个人共用往期，都能在工作文件夹的 `brief.config.json` 里改，不写就用默认，见 [references/config.md](references/config.md)。

发到官网：`node scripts/publish.mjs issues/2026-12-21.json`（先加 `--dry-run` 试一遍），设置见 [references/config.md](references/config.md)。

只想检查不出图：`node scripts/render.mjs issues/2026-12-21.json --check`

## 文件

| 路径 | 内容 |
|---|---|
| `信息员上手.md` | 给信息员的安装和每期做法 |
| `SKILL.md` | 给 AI 的完整流程 |
| `references/selection.md` | 选哪几条：读者、四类怎么分、打分、配比、不选什么 |
| `references/writing.md` | 怎么写：榜首大卡片、一行条、动手、改写示例、禁用词 |
| `references/sources.md` | 去哪找、怎么核对，AIHOT 怎么用 |
| `references/schema.md` | JSON 字段 |
| `references/design.md` | 设计规范：字体、字号、颜色和对比度、四个主题 |
| `template/` | 图的 CSS（`brand.css` 是晚报，`themes/paper.css` 把它变成早报）、logo、字体、抖动材质 |
| `scripts/leads.mjs` | 并行拉选题线索：AIHOT、官方博客和 release、澳洲科技媒体、HN、Hugging Face、GitHub 热门（附 README）、Product Hunt、澳洲政府和 UNSW 的规定页；标出往期已用，把候选原文预抓到 `out/src-日期/` |
| `scripts/sources.json` | 默认的信息源清单 |
| `references/config.md` | 自己的设置：时区、加减信息源、几个人共用往期。写在工作文件夹里，不用改代码 |
| `scripts/render.mjs` | 检查 + 出图 + 生成配文 |
| `scripts/verify.mjs` | 原文依据核对：每条的 `proof` 原句在不在原文里，图上的数字、日期、「开源」「免费」这类词有没有依据，媒体报道写没写「据」 |
| `scripts/review.mjs` | 独立 AI 评审：生成评审提示词，给评审记录签上稿子指纹；设了 `auto_review`，评审通过就自动上线 |
| `scripts/page.mjs` | 抓网页、取正文，拉线索和核对共用 |
| `scripts/publish.mjs` | 把一期发到官网：在官网仓库开 PR，合并就上线。要先在设置里写 `site` |
| `examples/` | 一期完整样刊 |

## 规矩

- 每个数字都要能在一手来源里找到。AIHOT 和别人家的早报只当线索，自己找原文、自己写。
- 每张 2–5 条，全期最多 15 条。哪类凑不够就少发一张，不凑数。
- 不写成员名字，署名只写职能。
- 不放 emoji 和炒作词。

## 版式

取自官网 builderspace.dev：近黑和米白加中性灰，界面不用彩色；Unbounded 宽体大字、Geist / Geist Mono、Noto Sans SC、霞鹜文楷，全部打包在 `template/assets/`，任何电脑出图一样；Dither 抖动网点、描边字、标尺和胶囊标签。早报浅色、晚报深色。细节见 [references/design.md](references/design.md)。

## 许可

代码和文档用 MIT 许可，欢迎别的社团拿去改。两个例外：

- `template/assets/` 里的 logo 和吉祥物属于 UNSW BuilderSpace Society，不在 MIT 范围内。拿去用的请换成自己的。
- Unbounded、Geist、Geist Mono、Noto Sans SC、霞鹜文楷都是 SIL OFL 1.1，来源和许可证全文见 `template/assets/FONTS.md`。

改模板、补信息源、修脚本，直接提 issue 或 PR。
