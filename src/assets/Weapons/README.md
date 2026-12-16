# 武器图鉴图片

当前图鉴的 391 把武器共用 389 张图。图片取自游戏图集，保留 160 × 160 像素的原始尺寸、透明背景和留白。

- 文件名使用小写 `s` 加 [weapon-panel.json](../../data/zh-CN/weapon-panel.json) 中的 `iconId`。例如匕首为 `s10000.png`，指纹石盾为 `s12091.png`。
- 强化、质变与诅咒版共用基础武器的图片。每个编号只需一张，WebP 优先。缺图时，图鉴显示武器类别。
- 「大盾与防御强度」通过 [greatshields.json](../../data/zh-CN/greatshields.json) 中的 `iconId` 复用同一份图片。

新增图片时使用小写扩展名 `.png` 或 `.webp`。Vite 自动收集图片地址，图鉴、搜索结果和大盾表按需加载图片。
