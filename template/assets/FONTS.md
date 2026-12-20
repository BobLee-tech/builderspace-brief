# 字体和图片

- `logo-dark.png` / `logo-light.png` / `mark.png`，以及去掉副标题的 `logo-*-plain.png`（出图用）：UNSW BuilderSpace Society 的 logo 和吉祥物，保留所有权利，不在仓库的 MIT 许可范围内，只用于社团自己的物料。fork 去用的请换成自己的。

模板用下面这些打包好的字体，和官网 builderspace.dev 一致，任何电脑出图都一样：

- `Unbounded-Variable.woff2`：Unbounded，来自 npm `@fontsource-variable/unbounded`，SIL OFL 1.1，见 `Unbounded-OFL.txt`。
- `Geist-Variable.woff2` / `GeistMono-Variable.woff2`：Geist 和 Geist Mono（Vercel），来自 npm `geist`，SIL OFL 1.1，见 `Geist-OFL.txt`。
- `NotoSansSC-400/700/900.woff2`：Noto Sans SC，来自 npm `@expo-google-fonts/noto-sans-sc`，SIL OFL 1.1，见 `NotoSansSC-OFL.txt`。按 GB2312 常用字 6763 个加标点裁剪过，GB2312 以外的字会退回系统字体。
- `LXGWWenKai-Regular.woff2`：霞鹜文楷，来自 GitHub lxgw/LxgwWenKai v1.510，SIL OFL 1.1，见 `LXGWWenKai-OFL.txt`。同样按 GB2312 裁剪；它的许可额外允许裁剪成 WOFF2 当网页字体用，不能当桌面字体分发。
- `dither-light.png` / `dither-dark.png` / `dither-band.png`：抖动半色调材质，用 8×8 Bayer 有序抖动生成，社团自有，随仓库 MIT。
