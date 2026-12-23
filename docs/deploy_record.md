# 版本管理与 GitHub Pages 部署指南

本 fork 从 `self-deploy` 构建，在 `gh-pages` 分支发布静态产物。部署命令由维护者在本地执行。 [当前 fork](https://github.com/PanZ1Haaaaaaang/NightreignQuickRef) · [线上速查手册](https://PanZ1Haaaaaaang.github.io/NightreignQuickRef/)

## 版本管理

项目采用 [语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。[package.json](../package.json) 的 `version` 记录项目版本，例如 `1.0.0`。对应的 Git 标签为 `v1.0.0`。游戏的 App Ver. 和 Reg Ver. 由 [versionConfig.ts](../src/config/versionConfig.ts) 维护，发布项目时无需同步更改。

从 `1.0.0` 开始，站点将已分享的页面链接和页内定位作为公开接口，包括 `?page=<slug>&section=<anchorId>` 和武器图鉴的 `weapon` 参数。调整导航或目录时，优先保留旧链接到原内容的映射。参见[链接解析逻辑](../src/utils/navigationUrl.ts)。

| 变更范围 | 从 1.0.0 升至 | 示例 |
| --- | --- | --- |
| 修订号，兼容性修复 | `1.0.1` | 修正掉落概率、修复武器图鉴定位错误 |
| 次版本号，兼容新增或标记弃用 | `1.1.0` | 增加查询页签，或宣布旧参数将弃用并保留兼容 |
| 主版本号，不兼容变更 | `2.0.0` | 移除旧链接支持，导致已有收藏无法定位到原内容 |

一次发行包含多种改动时，按影响最大的变更递增版本号，较低位归零。内部重构不影响公开接口时，无需因此递增主版本号。

### 准备发行

1. 日常开发时，在 [CHANGELOG.md](../CHANGELOG.md) 的「未发布」下记录玩家可感知的变化。按需分为新增、改进、修复和不兼容变更。涉及不兼容变更时写明替代入口或迁移方法。
2. 发行前确定版本号，更新 `package.json` 的 `version`，将本次内容移到「未发布」下方同名版本的小节中，保留「未发布」供下次使用。发布日期以 GitHub Releases 为准。
3. 运行 `pnpm run lint`、`pnpm run fmt:check`，按下文完成[构建与本地预览](#环境与本地预览)。确认版本号与日志一致后，将两者一并提交到 `self-deploy`，由维护者推送。示例提交标题为 `chore(release): 将项目版本更新为 1.0.0`。

### 发布 GitHub Release

1. 在 GitHub 确认 `self-deploy` 最新提交就是已验证的发行提交。打开[新建发行版](https://github.com/PanZ1Haaaaaaang/NightreignQuickRef/releases/new)，创建对应标签（如 `v1.0.0`），目标选择 `self-deploy`。若分支已有后续提交，先为原发行提交创建标签，再选择该标签。
2. 标题包含标签名，例如「v1.0.0 - 首个正式版本」。将更新日志中对应版本的内容复制到发行说明。正式版不勾选预发行选项，核对后发布。
3. 在[发行版列表](https://github.com/PanZ1Haaaaaaang/NightreignQuickRef/releases)确认标签指向预期提交。已发布的标签不移动、不复用。后续修正随新版本发行。参见 [GitHub 发行版管理指南](https://docs.github.com/zh/repositories/releasing-projects-on-github/managing-releases-in-a-repository)。

GitHub Release 记录源码版本。更新线上站点需另行执行下方的 [Pages 发布步骤](#发布更新)。如需让站点与某个发行版一致，部署前确认本地工作区干净且当前提交与该标签指向同一提交。

## 环境与本地预览

使用 [.nvmrc](../.nvmrc) 指定的 Node.js 26 版本和 [package.json](../package.json) 中 `packageManager` 指定的 pnpm 版本。使用 nvm-windows 时，可按[环境要求](../README.md#环境要求)只在当前终端切换版本。按锁文件安装依赖时会一并安装 `gh-pages`。

```bash
pnpm install --frozen-lockfile
pnpm run build
pnpm run preview
```

使用预览命令给出的端口访问 `/NightreignQuickRef/`，检查首页、页面切换及静态资源。面向 GitHub Pages 构建时，Vite 使用 `/NightreignQuickRef/` 作为资源基路径。 [Vite 配置](../vite.config.ts)

## 首次配置 GitHub Pages

在 fork 的仓库设置中打开 **Settings → Pages → Build and deployment**，将 **Source** 设为 **Deploy from a branch**，选择 `gh-pages` 分支及 `/ (root)` 后保存。首次部署时若分支列表里还没有 `gh-pages`，先按下一节发布一次，再回到设置选择。 [GitHub Pages 发布源文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 发布更新

1. 在 `self-deploy` 上确认当前内容属于本次发布。用 `git status --short --branch` 查看分支及本地改动，用 `git remote get-url origin` 确认 `origin` 指向当前 fork。
2. 运行 `pnpm run deploy`。脚本先执行生产构建，成功后将 `dist/` 发布到 `origin` 的 `gh-pages` 分支。脚本包含远程推送。 [部署脚本](../package.json)
3. 在 GitHub **Actions** 查看 Pages 部署状态。发布成功后打开线上站点，检查首页、页面切换和静态资源。如果资源出现 404，检查 Pages 发布分支、根目录与 Vite 基路径。 [线上速查手册](https://PanZ1Haaaaaaang.github.io/NightreignQuickRef/)

## Windows 部署报错 `spawn ENAMETOOLONG`

如果构建成功后错误栈指向 `Git.rm`，通常是旧资源路径合在一起超出了 [Windows 命令行长度限制](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-createprocessw)。项目通过 [pnpm 配置](../pnpm-workspace.yaml) 为 `gh-pages` 应用[分批清理补丁](../patches/gh-pages@6.3.0.patch)，每批最多处理 50 条路径。

拉取补丁后运行 `pnpm install --frozen-lockfile`。已有最新的 `dist/` 时，可用 `pnpm exec gh-pages -d dist --no-push` 验证清理和复制流程。该命令会读取远端分支并在本地缓存中生成提交，不会推送。正式部署仍执行 `pnpm run deploy`。

升级 `gh-pages` 时先确认新版本能分批清理旧文件。验证通过后再移除补丁及对应的 `patchedDependencies` 配置，并更新锁文件。

原项目由 Cecilia（xxiixi）创建和维护。 [原仓库](https://github.com/xxiixi/NightreignQuickRef) · [原站点](https://xxiixi.github.io/NightreignQuickRef/) · [站点署名配置](../src/config/siteConfig.ts)
