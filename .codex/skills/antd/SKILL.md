---
name: antd
description: 在 NightreignQuickRef 中使用、审查或迁移 Ant Design 组件时使用。涵盖组件 API、主题、弃用项和仓库内的共用 UI。
---

# Ant Design

在仓库根目录执行以下命令。PowerShell 和 Bash 都可以直接运行，`--version` 会读取项目实际安装的 `antd` 版本。

## 查询组件

将 `Table` 换成要使用的组件名，核对属性、语义化样式和弃用项。

```sh
antd info Table --version $(node -p "require('antd/package.json').version") --format json
```

用 `antd --cli-version` 查看 CLI 自身版本。若未安装 CLI，或其内置数据未覆盖项目版本，将查询和检查命令开头的 `antd` 换成 `pnpm dlx @ant-design/cli`，保留 `--version` 参数。若仍不可用，查阅已安装的类型声明和对应版本的官方文档，并注明未执行的检查。

## 实现与验收

按 [AGENTS.md](../../../AGENTS.md) 复用页面壳层、筛选条、分页、主题 token 和反馈实例。表格先对完整的筛选结果排序，再分页。`Alert` 的标题使用 `title`，正文使用 `description`。

修改组件或升级 `antd` 后运行以下检查，确认 `summary.deprecated` 为 0，并按改动范围运行项目的 lint、build 和浏览器验收。

```sh
antd lint ./src --version $(node -p "require('antd/package.json').version") --format json
```

[Ant Design 技能](https://github.com/ant-design/antd-skill/blob/main/skills/antd/SKILL.md) · [CLI](https://github.com/ant-design/ant-design-cli) · [官方文档索引](https://ant.design/llms.txt)
