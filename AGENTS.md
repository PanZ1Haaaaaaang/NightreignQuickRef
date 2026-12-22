# AGENTS.md

本文件约定 NightreignQuickRef 的开发方式。站点面向《艾尔登法环：黑夜君临》玩家，文案使用简体中文，游戏术语沿用官方中文译名。

本文件适用于贡献者和编码代理。若本地存在仓库根目录下的 `.codex/AGENTS.local.md`，开始前读取它，补充本机工具和核验材料。公共约定适用于每个检出环境。按任务查阅仓库共享的技能入口。 [Codex 工作入口](.codex/README.md) · [共享技能](.codex/README.md#共享技能)

## 项目约束

- 本仓库是 [PanZ1Haaaaaaang/NightreignQuickRef](https://github.com/PanZ1Haaaaaaang/NightreignQuickRef) fork，由 `self-deploy` 构建线上版本。 [GitHub Pages 站点](https://PanZ1Haaaaaaang.github.io/NightreignQuickRef/) · [部署指南](docs/deploy_record.md)
- 上游原作者为 Cecilia（xxiixi）。必须保留 `SITE_CONFIG.original` 的署名与链接。 [原仓库](https://github.com/xxiixi/NightreignQuickRef) · [站点配置](src/config/siteConfig.ts)
- `main` 用于同步上游并关联上游 PR，禁止对它执行 checkout、commit、merge、rebase、push 等操作。`self-deploy` 是主开发分支，常规贡献以此为基线并向它提交 PR。特性分支沿用 `<type>/<scope>`。 [上游 PR](https://github.com/xxiixi/NightreignQuickRef/pull/11)
- Agent 的分支与提交操作限于本地，交付时汇报分支及提交摘要。远程推送和 `pnpm run deploy`（包含发布分支推送）由用户执行。
- 根 `AGENTS.md`、`.codex/README.md` 和 `.codex/skills/` 随仓库共享。`docs/` 跟踪提交规范、部署指南和术语对照。本机补充与核验材料按忽略规则管理。 [忽略规则](.gitignore)

## 版本管理

- 项目遵循 [语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。[package.json](package.json) 的 `version` 使用 `X.Y.Z`，Git 标签使用 `vX.Y.Z`。游戏版本由 [versionConfig.ts](src/config/versionConfig.ts) 独立维护。
- 已发布的页面链接及页内定位是公开接口。修复缺陷或数据勘误递增修订号，兼容新增功能或标记接口弃用递增次版本号，不兼容变更递增主版本号。内部重构按实际对外影响判断。
- 日常开发将影响玩家的变化记入 [更新日志](CHANGELOG.md) 的「未发布」部分。准备发行时再更新项目版本号，并将对应日志归入同一版本。已发布的标签保持不变。
- 维护者从 `self-deploy` 的发行提交创建标签和 GitHub Release。发布发行版与部署网站分别执行，详见[版本管理与发行流程](docs/deploy_record.md#版本管理)。

## 技术栈与命令

Node.js 使用 [.nvmrc](.nvmrc) 指定的版本，pnpm 使用 [package.json](package.json) 的 `packageManager` 版本。React、TypeScript、Vite 和 Ant Design 的版本以依赖声明和 [pnpm 锁文件](pnpm-lock.yaml) 为准。

```bash
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm run lint
pnpm run fmt:check
pnpm run preview
```

- `dev` 默认访问 `http://localhost:5173/NightreignQuickRef/`。`build` 先运行 `tsc -b`，再打包到 `dist/`。`VERCEL` 控制根路径部署，GitHub Pages 使用 `/NightreignQuickRef/`。资源引用须兼容现有基路径。 [Vite 配置](vite.config.ts)
- 提交使用 `<type>(<scope>): <subject>`，scope 可选。组件和独立 CSS 的视觉改动归 `ui`，纯格式改动归 `style`。Husky 调用 commitlint，lint-staged 对暂存文件执行对应的 lint 和格式化。 [提交规范](docs/commit_convention.md)
- [oxlint](.oxlintrc.json) 将 `react/rules-of-hooks` 设为 error，`react/exhaustive-deps` 设为 warn。

## 导航、目录与加载

- 顶部五组导航固定使用以下 11 项，按这个顺序展示：游戏机制、角色数据、遗物词条、夜王数据、强敌与事件、局内词条、掉落池、商人数据、机制、武器面板、战技与魔法祷告。
- 顶部按钮、页面标题和功能菜单共享 `navigationConfig.ts` 的展示名称。维持已有内部 key、页内 Tab、步骤和锚点契约。调整入口时同时检查 `App.tsx` 的视图选择、懒加载和 `TAB_DATA_GROUPS`。 [导航配置](src/config/navigationConfig.ts) · [应用入口](src/App.tsx)
- 公开链接使用 `?page=<slug>&section=<anchorId>`。新增页签时登记锚点，改名或迁移时保留原链接。武器图鉴用 `weapon` 定位武器家族 ID，[庇佑效果](src/pages/weapons/skills-and-spells/WeaponSkillMagicView.tsx)用 `blessing` 指定筛选关键词。
- 保留旧链接 `page=legendary-weapons` 的两条映射。带 `section=weapon-blessing-effects` 时进入「战技与魔法祷告」的庇佑效果，其余进入「武器面板」。调整[链接解析](src/utils/navigationUrl.ts)后直接打开新旧链接，核对定位和筛选结果。
- 页面专用组件、样式和逻辑随页面归属。跨功能复用的 UI 放 `src/components/common/`，跨页领域逻辑放对应 `src/features/` 模块。
- 公共数据类型统一从 `src/types/index.ts` 导出。优先复用现有的加载和派生逻辑，保留 `DataManager` 与 `DataGate` 已有分组。大 JSON 和图表按页面或功能延迟加载。站内链接、版本与来源统一放在 `src/config/`。 [数据分组](src/utils/dataManager.ts)
- Giscus 使用当前 fork 的 Discussions。仓库变更后按 Giscus 配置重新取得对应仓库和分类 ID。 [评论配置](src/config/siteConfig.ts)

## 公共 UI 与 Ant Design

| 使用场景                           | 优先复用的[公共组件](src/components/common/)                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------- |
| 页面布局、内层面板、筛选条         | `PageShell`、`Panel`、`FilterBar`                                                     |
| 渡夜者圆形头像、能力点与能力值标签 | `CharacterAvatar`、`CharacterStatLabel`                                               |
| 武器名称与图鉴跳转、庇佑文本       | `WeaponName`、`BlessingText`                                                          |
| 战技、魔法与祷告、隐士混合魔法     | [`WeaponArtName`、`SpellName`、`MixedMagicName`](src/components/common/SkillName.tsx) |
| 物品、护符、词条图标               | `GoodsLabel`、`TalismanName`、`EntryStatusIcon`                                       |
| 伤害类别、异常状态、渡夜者技能     | `DamageTypeIcon`、`StatusIcon`、`AbilityIcon`                                         |
| 特殊地形、补正曲线                 | `SpecialTerrainTag`、`ScalingCurveButton`                                             |
| 分页表格                           | [`PagedTable`](src/components/common/PagedTable.tsx)                                  |

- 渡夜者头像以「角色数据 → 基础属性与等级成长」为基线，复用[渡夜者资源映射](src/assets/icons/characters.ts)。
- 冲击力数值用 `ImpulseBadge`，正文用 [`renderImpulseText`](src/components/common/renderImpulseText.tsx)。推荐写成 `冲击力7`、`7号冲击力`、`4/7/10 号冲击力`、`7号微硬直`、`7 冲`。避免 `冲击力：7`、`冲击力为7`、`冲击力 7/10`。4/7/10 的高亮徽章仅用于冲击力表。
- 页面负责筛选、结果数和操作按钮。向 `PagedTable` 传入完整筛选结果，先全量排序再分页。筛选条件纳入 `contextKey`，筛选或页长变化时回到第一页。宽表仅在表格容器内横向滚动。
- 需合并单元格时，调用方先完成全量筛选和排序，再用 `columns(pageRows)` 按当页实际行计算 `rowSpan`。卡片或按组分页的列表可直接组合 [`usePagination`](src/hooks/usePagination.ts) 与 [`CustomPagination`](src/components/CustomPagination.tsx)。
- 主题用 `App.tsx` 的 `ConfigProvider` 和现有 token。全局 antd 覆写放 `src/styles/antd-overrides.css`，局部样式用 CSS Module。反馈消息使用 `src/utils/feedback.ts` 提供的实例，由 `MessageBridge` 注入。
- 编写 antd 组件前读取[仓库的 antd 技能](.codex/skills/antd/SKILL.md)。用 `node -p "require('antd/package.json').version"` 获取项目安装的版本，替换下列命令的 `<版本>`。
- 按组件查询 API，例如 `antd info Table --version <版本> --format json`。`Alert` 标题用 `title`，说明用 `description`。修改后运行 `antd lint ./src --version <版本> --format json`，确认弃用项为 0。
- 未安装全局 CLI 时，可将命令开头的 `antd` 换成 `pnpm dlx @ant-design/cli`。若 CLI 仍不可用，查阅已安装的类型声明及对应版本的官方文档，并在交付时注明未执行的检查。

## 静态资源与图标

- 新增图片先查 [`src/assets/icons/`](src/assets/icons/) 和目标目录的资源映射，复用已有图片。新图入库前优先压缩并保留透明通道，有 `iconId` 时优先命名为 `s<iconId>.webp`。
- 遵循现有加载器的格式和大小写约定。例如 [`GoodsLabel`](src/components/common/GoodsLabel.tsx) 只匹配 `src/assets/Goods/*.png`。调整格式时同步更新映射及 Vite glob。
- 列表和表格中的图片优先使用 `loading="lazy"`，预留宽高。图标旁保留标准中文名称，缺图时仍显示文字。

## 数据命名与来源

- `src/data/zh-CN/` 的新文件采用小写连字符命名。`src/data/character-info/` 用渡夜者英文名的小写形式，公告保留 `src/data/news/` 的公告 ID。改名或移动时同步更新导入、Vite glob 和仍使用该路径的脚本，保持原 JSON 内容一致。
- [宝箱数据](src/data/zh-CN/chest-drop-pools.json)的 `summary` 按实际奖池列出石剑钥匙、紫色武器、锻造石【２】、金色武器、护符、细绳及野外墓碑白点的召咒魂铃。其余资源放在详情中。
- [宝箱卡片](src/pages/in-run/drop-pools/ChestDropPools.tsx)按模式和观察力计算摘要概率。深夜模式下，有机会掉落红色武器时自动追加其概率。`summary` 中不重复登记红色武器，也不写固定概率。
- 站内表头、筛选和说明使用术语对照表中的标准名。原始 JSON 键、官方词条和资料引用保留原文。 [站内术语对照](docs/name_correspondence.md)
- 以[游戏版本配置](src/config/versionConfig.ts)中的 Reg Ver. 为参数基线，优先核对同版本的 Smithbox 导出。社区实测用于核对词条效果和触发条件，维护公告查阅[官方站点](https://nightreign.eldenring.jp/news.html)。
- 区分解包确认、社区实测、推算和待实测。参数与实测不一致时记录各自的版本、条件和差异。保留 [`DATA_SOURCE_CONFIG`](src/config/dataSourceConfig.ts) 中对应的来源链接。

## JSON 与计算公式验收

- [oxlint](.oxlintrc.json) 和 [oxfmt](.oxfmtrc.json) 均跳过 `src/data/**`。逐个解析改动的 JSON，核对顶层结构、必填字段及字段类型。按数据表的实际主键检查唯一性，确认跨文件引用能定位到目标记录。
- 加载时核对数据与类型定义，避免用类型断言掩盖缺失字段或类型不符。修改公式时选取有依据的代表性样例，记录输入、预期值和实际值，涉及阈值或取整时补验边界。

## 分阶段验收

- 每批记录涉及的入口、代表性数据和行为基线。改动 UI、加载或数据路径时运行 `pnpm run lint`、`pnpm run build`，并按改动范围检查格式及 antd API。页面迁移和游戏数值修订分别验收。
- 用可用的浏览器工具验证 UI，按受影响范围检查页签、筛选、分页、键盘操作、浅色与暗色以及 390px 窄屏。
- 在开发服务器核对 UI 时，组件与配置改动使用 HMR，静态 JSON 更新可刷新页面。涉及懒加载或资源路径时，用生产预览复核 GitHub Pages 子路径。

## 代码审查规范

- PR 说明改动、受影响页面、实际完成的验收与未验证项。涉及数值时附游戏版本、可复查的资料和样例结果。
- 文件迁移列出新旧路径。审查时检查导入、数据引用或公开链接是否仍依赖旧路径，并确认原作者署名保留。
