# 武器图鉴图片

将透明背景的正方形 WebP 或 PNG 放在本目录，建议边长 256 像素以上。文件扩展名使用小写。

- 文件名使用小写 `s` 加 [weapon-panel.json](../../data/zh-CN/weapon-panel.json) 中的 `iconId`。例如匕首为 `s10000.webp`，指纹石盾为 `s12091.png`。
- 强化、质变与诅咒版共用基础武器的图片。每个编号只需一张，WebP 优先。缺图时，图鉴显示武器类别。
- 「大盾与防御强度」通过 [greatshields.json](../../data/zh-CN/greatshields.json) 中的 `iconId` 复用同一份图片。

图片由 Vite 自动收集，无需逐张注册。新增图片后重新构建即可。
