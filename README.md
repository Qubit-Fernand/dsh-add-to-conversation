# dsh-add-to-conversation

> **收录状态 / Market status（2026-12-29）**：尚未被 [DSH Market 精选列表](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 收录；上架 PR [#23302](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/23302) 已通过 CI，正在等待维护者合并。  
> **代码来源 / Code commit**：v0.2.0 的代码提交为 GitHub [`baff97c`](https://github.com/Qubit-Fernand/dsh-add-to-conversation/commit/baff97c7ed69b520ef9dea0564f734670128996a)，兼容 DSH `0.4.0-rc.1`。本仓库 `main` 之后可能包含仅文档更新；实际安装的 commit 记录在 DSH profile 的 `pnpm-lock.yaml` 中。

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的 Web GUI 里划词追问：选中助手回答里的一段文字，把它作为引用加进输入框，再接着问下去。

Select text in a DSH answer, add the excerpt to the composer as an inline quote, and follow up on it. A collapsed quote bar sits above the composer.

## 功能

- 在助手回答里划选文字，浮出「添加到对话」胶囊按钮。
- 点击后，原文以**原子 QuoteNode** 的形式进入输入框；不是往草稿里硬塞一段 Markdown。
- 输入框上方有一条吸附的注释栏：默认折叠，只显示 `N 条注释` 和 `随消息发送`；点一下展开逐条引文（每条最多两行，悬停看全文）。
- 草稿清空、引用归零后，注释栏回到折叠状态。
- 发送时就是普通的 Markdown blockquote；模型看到的仍是 `> 原文`，你可以正常接着写问题。
- 暗色 / 亮色主题跟随 DSH 的主题 token。
- 纯客户端，无 Host 逻辑、无额外依赖、无存储、无网络请求；输入框草稿是唯一事实来源。

## 安装

要求 DSH 0.4.0-rc.1 或同一 minor 线（`engines.dsh: ^0.4.0-rc.1`）。在 DSH 的插件页用 **添加插件** 添加 GitHub 仓库，或使用 CLI：

```sh
dsh plugin --profile <your-profile> add github:Qubit-Fernand/dsh-add-to-conversation
```

装好后刷新窗口 / 重启 DSH 即可。

这个插件接管 DSH 的 `quote` 文本交互位，并通过 bundle patch 停用内置的 `@deepseek-ai/dsh-message-quotes`，避免两边同时注册同一个 key。想回到官方原版划词引用，卸载本插件即可。

## 使用

1. 在一条助手回答里划选文字。
2. 点「添加到对话」，引文会作为原子引用进入输入框。
3. 在引用下面接着写你的问题。
4. 输入框上方的「N 条注释」栏可展开查看所有引文；折叠与否不影响发送。
5. 发送后，引用会以左侧带品牌色竖线的引文块显示在用户消息里。

想删除一条注释：删掉输入框里对应的引用块（用引用块自带的移除按钮，或在块边按 `Backspace`），条数会自动更新。

## 行为与边界

- 只会调用 `inputActions.insertQuote(text)` 这个原子引用入口。输入框当前不在 plain 阶段、被 composer block 挡住、或 Session 不可写时，它会拒绝；插件就收起按钮，不会降级成文本改写去绕过守卫。
- 可写 Session 的判断与官方一致：普通会话和 `continuable` 的 subagent 可用，已移除 / 非 continuable 的 subagent 不出现。
- 注释栏是对草稿 blockquote 的只读投影，不保存额外状态；手工输入的 `>` 引用块也会被计入。
- 没有做原文原位高亮、编号锚点或跨消息引用存储。编号只出现在展开的注释栏里。
- 目前以 DSH Desktop 的 `0.4.0-rc.1` 为运行环境开发并验证；只声明兼容 `0.4.x`，不包含 0.3.x。

## 更新记录

- **0.2.0** — 适配 DSH `0.4.0-rc.1`：`engines.dsh` 更新为 `^0.4.0-rc.1`，并对齐客户端清单的加载依赖。已安装旧版时，重新执行安装命令或在插件页更新即可。

## 文件

- `client.js` — 全部能力：划词准入、悬浮按钮、引用渲染、注释栏。无构建步骤，手写 `React.createElement`。
- `index.js` — Host 空壳，只给 Loader 一个可挂载的 row。
- `cordis.patch.yml` — 停用内置 `message-quotes`，并插入本插件。
- `locale/{zh,en}.json` — 插件页标题和描述。
- `icon.svg` — 插件图标。

## 开发

源码就是运行时代码：没有构建产物。当前工作副本可以通过 DSH profile 的 `node_modules` 软链安装，改动后刷新窗口即可。

## License

[MIT](./LICENSE)

本插件与 DeepSeek 官方无直接关联。
