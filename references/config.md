# 自己的设置 `brief.config.json`

不写也能用，默认是 UNSW BuilderSpace 的设置。想改的话，在**自己的工作文件夹**里放一个 `brief.config.json`（和 `issues/`、`out/` 同级），不用动 skill 目录，以后 `git pull` 更新模板也不会冲突。

```json
{
  "timezone": "Australia/Melbourne",
  "issues": ["~/OneDrive/AI日报/issues"],
  "sources": {
    "off": ["UNSW 学生页：作业里怎么用 AI", "UNSW 教学页：考核里的 AI"],
    "add": {
      "rss": [{ "name": "本校新闻", "url": "https://example.edu/news/rss.xml", "tag": "政策", "filter": "\\bAI\\b", "max": 5 }],
      "watch": [{ "name": "本校 AI 规定", "url": "https://example.edu/ai-policy" }]
    }
  }
}
```

| 字段 | 说明 |
|---|---|
| `timezone` | 日期、时间窗口和早报 / 晚报都按这个时区算，默认 `Australia/Sydney` |
| `issues` | 另外的往期文件夹，可以写几个。**几个人轮流做时**，把共用文件夹（OneDrive、iCloud、Google Drive 都行）写在这里，别人用过的新闻也会标〔已用〕。每期发完把 JSON 放进去 |
| `sources.off` | 不要的源，名字照抄 `scripts/sources.json` 里的 `name` |
| `sources.add` | 加自己的源，格式和 `scripts/sources.json` 一样，可以写 `rss`、`sitemap`、`list`、`watch`、`ghLatest` |

`rss` 最省事，先找网站有没有 RSS。没有的话：`sitemap` 看网站地图里最近更新的页面，`watch` 盯一个没有日期的规定页，正文变了才提醒。

Product Hunt 的 token 不写在这里，设成环境变量 `PRODUCT_HUNT_TOKEN`，免得不小心发出去。

别的社团用：关掉 UNSW 和澳洲的源，换成自己的；`template/assets/` 里的 logo 和吉祥物不在 MIT 许可内，要换成自己的，页脚网址在 `scripts/render.mjs` 里改。
