# DSH MCP Lazy · NC

[![Tests](https://github.com/yinzhen256/dsh-mcp-lazy-nc/actions/workflows/test.yml/badge.svg)](https://github.com/yinzhen256/dsh-mcp-lazy-nc/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/yinzhen256/dsh-mcp-lazy-nc)](https://github.com/yinzhen256/dsh-mcp-lazy-nc/releases/latest) [![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

让 DeepSeek Harness 在需要时才把工具说明交给模型。**一个共享入口，每次最多显示 8 个 MCP 工具，回合结束自动收起。** 邮件和 ChatGPT 连接器也可以按组显示。

这是 [leaforbook/dsh-mcp-lazy](https://github.com/leaforbook/dsh-mcp-lazy) 的独立衍生版，非官方发行。当前版本 **0.7.0**，适配 DSH **0.3.0-rc.4**。运行时沿用上游包名以便替换，未发布到上游 npm 账号。

## 效果

以测试中的 160 个模拟工具为例，下表只统计该服务器的工具，不含共享入口和其他 DSH 工具。

| 操作 | 模型可见的服务器工具 |
| --- | ---: |
| 新建会话 | 0 |
| 搜索 `mod`，匹配 20 项 | 8 |
| 指定两个工具名 | 2 |
| 回合结束 | 0 |

这里减少的是工具定义的上下文占用，不代表进程已停止，也不承诺固定的 Token 节省比例。

## 安装

建议先在测试 profile 验证。如已安装上游版，先记录原安装来源；两个版本共用 `@yilinxiao/dsh-mcp-lazy` 和 `mcp-lazy-manager`，不要并行安装。

在 DSH 插件管理器中使用以下 GitHub 安装源，或从 [Releases](https://github.com/yinzhen256/dsh-mcp-lazy-nc/releases/tag/v0.7.0) 下载 `.tgz`，选择本地安装：

```text
github:yinzhen256/dsh-mcp-lazy-nc#v0.7.0
```

按管理器提示应用或重启，然后新建会话。默认 bundle 会注册 `mode: manager`，无需复制密钥，也无需更改已有 MCP 服务器的启动命令。插件本身不安装 Horizon、邮件或连接器服务。

## 使用

模型调用 `mcp__router__search_and_activate`，在下一步使用原生工具。用户只需描述任务。以下是路由参数示例，服务器和工具名以实际注册为准。

```json
{"serverName":"horizon","query":"mod"}
```

```json
{"serverName":"horizon","query":"mods","names":["mods_search"]}
```

```json
{"serverName":"@mail","query":"邮件"}
```

```json
{"serverName":"@connectors","query":"连接器"}
```

- `query` 必填。推荐用英文关键词；不指定 `serverName` 时，路由按名称和说明选择服务器。匹配不唯一时请明确指定服务器。
- `names` 支持 1–8 个精确短名或完整工具名。只查询服务器名时按目录顺序最多显示 8 个。小目录的关键词未命中时可能显示整个小目录。
- `@mail` 包含 AgentMail 的 6 个工具；`@connectors` 包含搜索、描述、调用 3 个工具。仅已注册的工具可用。切换组会替换上次选择，不会自动收发邮件或调用外部应用。
- `@schedule` 定时任务、`@workflow` 多代理工作流、`@plugin` 插件管理、`@image` Antigravity 生图、`@codex` 订阅偏好。例如 `{"serverName":"@schedule","query":"定时"}`。普通子代理、文件与终端工具保持可见。
- `@desktop` 是 `windows` 的别名。可用 `{"serverName":"@desktop","query":"截图","names":["Snapshot","Screenshot"]}`。除匹配工具外保留已注册的桌面入口和诊断工具。先通过 Windows-MCP 会话授权，再调用 `windows_desktop` 揭示需要的工具。路由本身不授予桌面权限。
- 热更新前已存在的 Agent 在首次使用路由或本回合结束时纳入管理。安装包可使用本地 `npm pack` 构建，GitHub 标签仅在发布后可用。

## 兼容性准入与安全边界

**0.7.0 已知限制：** 在 DSH 0.3.0-rc.4 的桌面会话实测中，`@schedule`、`@workflow` 和 `@plugin` 未匹配。若原生工具已直接可见，请直接调用，无需重复激活。模拟目录测试不能代表实际会话的上下文节省量。

| 来源 | 行为 |
| --- | --- |
| 显式 `dsh-mcp-lazy` server | 可配合连接层懒加载；工具级筛选需要开启 manager |
| 通过兼容性准入的其他 DSH MCP | Schema 按需披露；沿用原执行器和授权检查 |
| 不兼容或无法确认的 MCP | 不兼容的 MCP 保持原样，避免工具失联 |

工具隐藏不是访问控制。目录读取或限制操作异常时可能 **fail-open**，即恢复原有工具可见性。不要用本插件代替服务端鉴权、审批或权限隔离。

要恢复原工具可见性，只禁用 manager 条目即可，显式 lazy server 配置不会受影响。在对应 profile 的补丁中使用（例如 `$DSH_HOME/profiles/web/cordis.patch.yml`，桌面版将 `web` 换成 `desktop`）：

```yaml
- id: mcp-lazy-manager
  disabled: true
```

## 开发与验证

Node.js `^24.22.3 || >=26.13.1`。DSH 运行时依赖由宿主提供，不要在日常安装中额外安装一份宿主。

```sh
npm ci --legacy-peer-deps --ignore-scripts
npm test
npm pack
```

测试覆盖工具筛选、组切换、Agent 隔离、动态目录变化、异常恢复和真实 stdio MCP 测试服务。宿主版本测试由 CI 单独安装指定 DSH 版本后运行。详见 [变更记录](CHANGELOG.md)。

## 许可与反馈

**协议来源**：MIT + NO CLAUDE License（MITNC-1.0）由 [The Shop](https://github.com/the-shop/mitnc) 发布，原作者为 [@lotar_vk](https://x.com/lotar_vk)。[查看协议原文](https://github.com/the-shop/mitnc?tab=License-1-ov-file)。NC 指 No Claude，不是 Non-Commercial。

**项目版权**：本分支原创改动 © 2026 yinzhen256，采用 [MITNC-1.0](LICENSE)。上游原有代码 © 2026 leaforbook，继续适用[原 MIT 许可](LICENSE.upstream)。第三方依赖适用各自条款。

- 未被排除的用户可以商用、修改和销售，但须保留声明，并在再分发、转授权及衍生作品中延续第 2 条限制。
- 第 2 条不向 Anthropic、关联方、代表其行事的人员及为其利益运行的相关系统授权。不得明知而向被排除方提供作品或衍生物。公开托管本身不构成违反。
- 独立用户为自身而非 Anthropic 的目的可自行选择工具，包括 Claude；这不授予 Anthropic 留存、训练、评测或以其他方式使用作品的权利。完整条件以英文许可为准。

[提交问题](https://github.com/yinzhen256/dsh-mcp-lazy-nc/issues/new)。反馈时请提供 DSH 版本、系统和最小复现步骤，不要提交令牌、私人邮件或完整配置。
