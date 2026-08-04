# LMCODE Desktop

**LMcode AI Agent 的 Windows 桌面客户端** — 基于 Electron 构建的 AI 编程助手界面。

[![Latest Release](https://img.shields.io/github/v/release/Lyin01/LMcode-desktop)](https://github.com/Lyin01/LMcode-desktop/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> The Windows desktop client for LMcode AI Agent, built with Electron + React.
> Download the latest installer from [Releases](https://github.com/Lyin01/LMcode-desktop/releases/latest).

## ✨ 特性

- 🤖 完整的 LMcode AI Agent 桌面体验：对话、代码修改、命令执行、文件操作一站式完成
- 🖥️ 现代化界面：React 19 + Radix UI + Tailwind CSS，支持 Markdown 渲染与代码高亮
- 🔄 **自动更新**：内置 electron-updater，启动时自动检查并升级到新版本
- 🧠 记忆系统：跨会话记住项目约定与你的开发习惯
- 🧩 技能扩展：支持可插拔的 Skills 工作流

## 📥 安装

前往 [**Releases 页面**](https://github.com/Lyin01/LMcode-desktop/releases/latest) 下载最新版本的 Windows 安装包：

```
LMCODE-Setup-x.x.x.exe
```

双击安装后即可使用，无需安装 Node.js 等额外环境。应用更新通过 GitHub Releases 自动分发，无需手动重装。

> 目前仅提供 Windows 版本。

## 🛠️ 技术栈

| 层 | 技术 |
| --- | --- |
| 桌面框架 | Electron |
| 前端 | React 19 · Radix UI · Tailwind CSS · Zustand |
| Agent 核心 | `@lmcode-cli/lmcode-sdk` · `@lmcode/memory` |
| 自动更新 | electron-updater（GitHub Releases） |

## 📦 关于本仓库

本仓库用于托管 LMCODE Desktop 的 **Release 构建产物与自动更新分发**。安装包、增量更新包及版本历史均发布在 [Releases](https://github.com/Lyin01/LMcode-desktop/releases) 中。

## 📄 许可

[MIT](LICENSE) © Liumir (Lyin01)
