# Magpie Translator for Zotero · 喜鹊翻译

[**下载最新版安装包（.xpi）**](https://github.com/MaiM1ng/zotero-magpie-translator/releases/latest/download/zotero-magpie-translator.xpi) · [最新版本与更新说明](https://github.com/MaiM1ng/zotero-magpie-translator/releases/latest) · [反馈问题](https://github.com/MaiM1ng/zotero-magpie-translator/issues)

A lightweight AI translation and explanation plugin for Zotero, supporting Magpie and OpenAI-compatible APIs.

在 Zotero 11 的 PDF 阅读器里选中一段文字，点击 **翻译** 或 **解释**，就能在阅读器右下角查看结果。翻译和解释可以分别选择模型、编辑提示词。生成过程中可以停止，也可以复制结果。

## 安装与更新

适用于 **Zotero 11 桌面版**。安装插件无需 Node.js。

1. 打开 [最新发布页](https://github.com/MaiM1ng/zotero-magpie-translator/releases/latest)，在 **Assets** 中下载以 `.xpi` 结尾的文件，保留原文件，无需解压。
2. 在 Zotero 中打开 **工具 → 插件**，点击右上角齿轮，选择 **从文件安装插件**。
3. 选中下载的 `.xpi` 文件并确认安装。安装后打开 **设置 → Magpie Translator** 配置模型。

**从 v0.1.3 或更早版本升级**，请手动覆盖安装一次 v0.1.4 或更新版本。无需卸载旧版，原有设置会保留。

**从 v0.1.4 起**，Zotero 会按插件更新设置从 GitHub Releases 检查新版。也可以在插件管理器的齿轮菜单中手动检查更新。只需安装 `.xpi`，同一发布页的 `update.json` 供 Zotero 读取。

## 配置模型

两种服务任选其一。已有 OpenAI 兼容 API 的用户可以直接配置，无需安装 Magpie。

| 服务 | 配置方法 |
| --- | --- |
| 本机 [Magpie](https://github.com/yetone/magpie) | 启动 Magpie，确认网关端口（默认 `3425`）。插件会自动获取模型，也可以点击「获取模型」刷新。 |
| 自定义 API | 使用支持 OpenAI Chat Completions 的服务。填写包含 API 路径的 Base URL，例如 `https://api.example.com/v1`，按需填写 API Key。远程服务须使用 HTTPS。 |

分别选择**翻译模型**和**解释模型**，点击 **保存并使用此服务**。服务不支持列出模型时，可直接填写模型 ID。打开一篇能选中文字的 PDF 即可试用。

## 在阅读器中切换模型

点击结果弹窗顶部的模型名，选择当前服务的另一个模型，再点 **重新翻译** 或 **重新解释**。无需重新选中文字。切换时会停止当前生成，保留已有内容，等新结果开始返回后再替换。翻译和解释分别记住上次选用的模型。

首次使用时，如果没有设置模型，弹窗会自动显示模型列表。选择后点击 **翻译** 或 **解释** 才会发送选区。自定义服务若不提供模型列表，仍可在设置中手填模型 ID。

## 数据与隐私

- 打开本机 Magpie 设置页或展开模型菜单时会查询模型列表。只有点击翻译或解释时才会发送选区和提示词。
- 本机网关可能将选区转发给云端模型。处理未公开文献前，请确认所选服务和路由。请求失败时插件不会自动切换后端。
- 自定义 API Key 按 Base URL 保存在 Zotero 登录管理器中，可以在设置页删除。

## 从源码构建

准备 Node.js 24 或 26、npm 和 `unzip`。在项目根目录执行以下命令。

```sh
npm ci --ignore-scripts
npm test
npm run build
```

安装包位于 `.scaffold/build/zotero-magpie-translator.xpi`。在 macOS 的文件选择窗口按 `⌘ ⇧ G` 可以直接输入目录路径。

项目使用 TypeScript 和 [zotero-plugin-scaffold](https://github.com/zotero-plugin-dev/zotero-plugin-scaffold)。`npm test` 使用模拟响应，无需真实密钥。`npm run build` 执行类型检查、打包并模拟插件启动与卸载。开发调试时建议使用独立的 Zotero 配置。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。Copyright © 2027 MaiM1ng.
