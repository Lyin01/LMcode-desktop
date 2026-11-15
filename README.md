<h1 align="center">LMCODE Desktop</h1>

<p align="center">
  LMCODE 的 Electron 桌面客户端：把 CLI/TUI 里的 Agent 能力搬进窗口。
</p>

<p align="center">
  项目、会话、审批、代码审查、终端、定时任务和长期记忆与 CLI/TUI 共用同一套核心（<code>@lmcode-cli/lmcode-sdk</code>）。
</p>

<p align="center">
  <a href="https://github.com/Lyin01/LMcode-desktop/releases/latest"><img src="https://img.shields.io/github/v/release/Lyin01/LMcode-desktop?style=flat-square&label=release" alt="latest release"></a>
  <a href="https://github.com/Lyin01/LMcode-desktop/releases"><img src="https://img.shields.io/github/downloads/Lyin01/LMcode-desktop/total?style=flat-square" alt="downloads"></a>
  <img src="https://img.shields.io/badge/platform-Windows%20x64-lightgrey?style=flat-square" alt="platform">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="license"></a>
</p>

<p align="center">
  当前版本 <b>0.9.15</b>（2026-11-15）
</p>

本仓库是桌面端的发布线：安装包、自动更新清单 `latest.yml`，以及桌面端源码快照。桌面端的开发在 monorepo [LMcode-cli](https://github.com/Lyin01/LMcode-cli) 的 `apps/lmcode-desktop` 中进行，源码以那里为准。

## 下载与安装

1. 打开 [Releases](https://github.com/Lyin01/LMcode-desktop/releases/latest)，下载 `LMCODE-Setup-0.9.15.exe`。
2. 运行安装向导（NSIS）：可以修改安装目录，会创建桌面与开始菜单快捷方式，默认按用户安装、不需要管理员权限。
3. 首次启动后进入 **设置 → 模型设置**，添加或选择模型服务、填写 API Key，再选默认模型与思考等级。

- 平台：Windows 10 / 11 x64。安装包自带 Electron 运行时，不需要 Node.js。
- 自动更新：**帮助 → 检查更新…** 从本仓库的 latest release 读取版本；检查只拉取更新信息，下载与安装需要你另行确认，装完需重启应用。
- 数据目录：Electron `userData`，Windows 下为 `%APPDATA%\@liumir\lmcode-desktop`（开发模式带 `-development` 后缀）。卸载应用不会清理该目录。

## 本版（0.9.15）改了什么

界面按 Claude 桌面端（2026 现行版）重做。配色、字号、圆角来自逆向 Claude 5.11492.5.0 的 `app.asar`（它自己的 `--bg-000..500`、`--text-*`、`--border-300`、`--cds-radius-composer`），不是凭感觉调的。功能与 0.9.14 等价，只改呈现。

- **配色**：暖纸底 `#FAF9F5` / 侧栏 `#F5F4EE` / hover `#EFEDE6` / active `#E5E2D9`，文字 `#141413` / `#3D3D3A` / `#6F6D66`，边框 `hsl(30 3.3% 11.8% / .15)`；深色 `#262624` / `#1F1E1D` / `#30302E`。强调色由蓝改为 `#D87754`，只用于状态与主操作。
- **排版**：助手正文 15px / 1.72 行高 + 衬线字族（拉丁 Georgia，中文回落系统无衬线）；输入框 16px；面板标题 14px / 500；修复 markdown 列表符号被 preflight 清掉的问题。
- **外壳**：52px 工具条 → 44px 极简 header，九个常驻按钮收进「更多」菜单；侧栏常驻展开、240–360px 可拖宽并持久化，行高 36 → 32px。
- **会话流**：正文列 736px，用户消息为 16px 圆角暖色气泡，工具调用默认折叠成一行；输入卡 12px 圆角、34px 圆形发送键、上方渐隐。
- **面板**：遮罩去掉模糊、改为 `rgba(20,20,19,.18)`；新增方向性抽屉投影；抽屉宽度 ≤ 45% 窗口时主列预留空间（正文重新居中，不再被裁切），超宽抽屉保持覆盖。
- **验证工具**：`apps/lmcode-desktop/scripts/ui-audit/` 新增 CDP 审计与面板截图脚本。

### 0.9.14

在 0.9.13 的基础上修资源泄漏、长会话卡顿和记忆误删，并新增「清洗」面板。0.9.13 之后被撤回的 Rust 核心接入不在本版本内，桌面端仍运行在 TypeScript 核心上。

**修复**

- **MCP 子进程不再泄漏**：stdio MCP 服务器多由 `uv` / `npm` / `cmd` 这类启动器拉起，真正的服务进程是孙进程。关闭会话时现在会先结束整棵进程树（Windows）。
- **闲置会话自动回收**：闲置 30 分钟的会话会被关闭，下次打开时自动恢复；有进行中的回合、待审批、定时任务或后台任务的会话不回收，最近使用的那个会话始终保留。
- **记忆整理不再误删**：「未完成」「部分完成」不再因为包含「完成」被当成已完成；清理只针对待续项，任务经验不会因为「旧」被清掉。
- **项目终端中文乱码**：PowerShell 以 UTF-8 代码页启动。
- **远程地址排序**：WSL / Hyper-V / Docker / VMware 等虚拟网卡不再排在真实局域网地址前面，手机扫码能直连。

**性能**

- 长会话按文本量窗口化：超过 12 万字符即只挂载尾部，不再只看行数。
- 工具输出裁剪结果加了有上限的缓存，切换会话和列表重绘不重复扫描同一段输出。
- 重开会话复用上一次的历史快照，不再把整份记录（含 base64 图片）重新跨进程序列化；图片懒加载。

**新增**

- **清洗（Purge）面板**：维护 `~/.lmcode/AGENTS.md` 里的一段标记块（提示词 + 规则库），块外内容不动，每次改动前自动备份；同时可导入、删除用户技能。不改审批、沙箱和工具权限。

完整更新日志见 [Releases](https://github.com/Lyin01/LMcode-desktop/releases)。

## 当前能力

### 会话与项目

- 项目优先：用系统目录选择器打开项目，会话按工作目录分组，不会凭空创建没有项目的空会话。
- 完整会话流：创建、恢复、重命名、删除、导出（任务 ZIP / Markdown / JSON）、历史重放；切换模型、思考等级与权限模式。
- 闲置会话自动回收，重开时恢复到原状态。

### 对话

- 消息排队、队列编辑与排序、运行中转向、取消生成。
- 审批与结构化提问以队列形式逐条应答，并行子 Agent 同时提问不会互相覆盖。
- 输入框草稿按会话保存，切走再切回不丢；长会话滚动不再闪烁回弹。

### 附件

- 选择、拖放或直接粘贴截图与文件；Excel（`.xlsx` / `.xlsm`）、Word（`.docx`）、PDF 在主进程提取为文本后随消息发送——Excel 按工作表还原为 TSV，Word 保留段落与表格，PDF 逐页提取（含中文 CMap）。
- PNG / JPEG / GIF / WebP 走模型多模态输入；工具返回的截图直接渲染在对话里，点击可放大。
- 旧版 `.doc` / `.xls` 会提示另存为新格式，扫描件 PDF 会明确提示没有可提取文字，而不是静默附加空内容。

### Agent 工作流

- `/goal`、`/plan`、`/compact`、`/revoke` 等斜杠命令；压缩会显示真实用时与压缩量，失败与取消分开报。
- 子 Agent 实时状态、停止与转向；后台任务在恢复会话后接回。
- 新会话首次发言会带上最近几条会话的活动摘要；没做完的工作记成「待续」，下次一句「继续」能接上，完成即销账。

### 项目工具

- Codex 式代码审查：未暂存 / 已暂存范围、双侧行号、逐文件与逐 hunk 暂存与撤销、行内评论回填对话。
- Git 提交、worktree 创建与接力（只接受 Git 已登记的路径）。
- 项目终端：会话级持久 PowerShell（UTF-8 代码页），适合项目命令与连续工作流。

### 自动化

- 在当前会话创建、查看、删除 Cron 任务；应用启动时自动恢复仍带定时任务的会话，错过的触发合并为一次补发。
- 依赖应用正在运行（可最小化到托盘），完全退出后不会在系统后台独立触发。

### 计算机操作（Computer Use）

- 设置 → **通用设置** 开启后，模型可以观察并操作真实桌面；提供方是 Cua Driver（stdio MCP），卡片会显示驱动是否已安装、版本、连接状态与当前工具数量，并提供带二次确认的一键安装（不注册随登录自启的计划任务）。
- 驱动在启动时固定权限模式（standard / bounded / unrestricted）；每一次点击、键入仍然走 LMCODE 的常规工具审批。
- 一个会话同时只能有一个提供方（独占注册）；桌面输入不可回滚，取消也不会撤回已经投递的输入；手机 / 局域网远程不能开启该能力。

### 手机扫码远程

- 顶栏二维码按钮（或 **文件 → 远程连接（手机扫码）…**）弹出配对二维码，服务未开启时可在弹窗里一步启用。
- 扫描后打开的是桌面端自己托管的页面（`http://<局域网IP>:37991/#token=…`），打开即自动配对，无需安装任何 App。
- 手机端可浏览会话、查看流式输出、发送消息与运行中转向、停止生成、审批工具调用、回答结构化提问；断线自动重连并重新同步会话与对话。
- 外网可用 Tailscale / ngrok / frp 映射端口。端口、令牌轮换与开关在 **设置 → 局域网远程** 管理；新装机若被 Windows 防火墙拦截，弹窗里提供「一键放行（需要管理员）」。

### 生态

- Skills、MCP（安装 / 启停 / 卸载）、长期记忆库（全部 / 偏好 / 待续 / 经验 四个筛选片，可按内容搜索）。
- 顶栏清洗（Purge）面板：维护 `~/.lmcode/AGENTS.md` 的标记块，导入与删除用户技能。
- 状态栏额度面板（按已配置 provider 显示余额 / 订阅窗口）、系统托盘、桌面通知、快捷键面板。
- 秒退：退出时跳过逐会话的退出记忆提取（LLM 调用，单次最多 30s），关闭即时完成；记忆仍由压缩时提取与闲置 15 分钟提取保留。

## 关键边界

- 渲染进程启用 Chromium sandbox 与 `contextIsolation`，不直接访问 Node.js；所有系统能力经类型化 preload API 进入主进程。
- 生产构建的 CSP 不允许网络连接、内联脚本、对象、表单或 iframe；外部链接只交给系统浏览器打开（仅 HTTPS）。
- Git 命令使用参数数组执行，不经过 shell 拼接；worktree 接力只接受 Git 已登记的路径。
- 附件上限：文本 256 KiB；图片单个 10 MiB；文档单个 32 MiB 且提取文本按 256 KiB 截断；每条消息最多 8 个附件。凭据文件、未知二进制和非法 UTF-8 内容会被拒绝。
- 项目终端是会话级持久 PowerShell 进程，不是完整 PTY 终端模拟器。
- 计算机操作不预留桌面：多个会话与其他应用共享同一台机器，观察 / 操作 / 验证流程由调用方自己协调。
- 远程服务默认关闭，仅在设置中手动开启；令牌 32 字节随机，重新生成后旧令牌立即失效；手机页面是纯静态资源，令牌只经 URL fragment / 本地存储传递，静态响应带 `no-store` 与 CSP。远程暴露面刻意收窄：无文件读写、无项目终端、无 Git 写操作、无应用退出。
- 配置与会话隔离：桌面端只读写自己的 `userData`，不会回退到 CLI 的 `~/.lmcode` 配置。

## 技术栈

- Electron 43（43.2.0）
- React 19、TypeScript 6、Tailwind CSS v4
- Zustand 5
- esbuild（主进程与 preload）+ Vite（渲染进程）
- Vitest 4
- 核心：`@lmcode-cli/lmcode-sdk`（与 CLI/TUI 同源）

## 目录结构

```text
LMcode-desktop/
├── src/
│   ├── main/                # 窗口、托盘、SDK 生命周期、IPC 与系统能力
│   │   └── ipc/handler.ts   # 类型化 IPC 处理器
│   ├── preload/             # contextBridge 安全桥
│   ├── renderer/            # React UI、hooks 与 Zustand stores
│   └── shared/              # 主进程 / 渲染进程共享协议类型
├── test/                    # IPC、状态转换与安全边界测试
├── scripts/                 # 构建、密钥扫描与发布脚本
├── resources/               # 图标等打包资源
├── electron-builder.yml     # NSIS 打包与 GitHub 发布配置
└── vite.renderer.config.ts
```

## 开发与验证

桌面端在 monorepo [LMcode-cli](https://github.com/Lyin01/LMcode-cli) 中开发，需要 Git、Node.js `>= 22` 与 pnpm `>= 11.7 < 12`：

```bash
git clone https://github.com/Lyin01/LMcode-cli.git
cd LMcode-cli
corepack enable
pnpm install
pnpm run build:packages
pnpm --dir apps/lmcode-desktop run build
pnpm --dir apps/lmcode-desktop run start
```

集中验证：

```bash
pnpm --dir apps/lmcode-desktop run typecheck
pnpm --dir apps/lmcode-desktop run test
pnpm --dir apps/lmcode-desktop run build
```

只打安装包、不发布：

```bash
pnpm --dir apps/lmcode-desktop run build:win
```

`build` 会生成主进程、preload、渲染进程与内置手机页面（`out/remote-app`）产物，并把运行时需要的 workspace 包复制到 `out/vendor`；`out/` 是生成目录，不要手改，源码修改始终发生在 `src/` 或 workspace 包中。

## 发布

在 Windows 上双击 `apps/lmcode-desktop/发布.bat`（交互式输入 GitHub Token，token 不落盘），或执行：

```bash
pnpm -C apps/lmcode-desktop run release
```

一条命令串起：发布门禁（密钥扫描、生产依赖审计、类型检查、Lint、工作区一致性、全量测试与构建）→ `electron-builder --win --publish never` 打包并强制代码签名 → `scripts/complete-release.mjs` 从本次安装包重算 sha512 / size 生成 `latest.yml`，创建或复用 Release，上传安装包、blockmap 与 feed（feed 最后传），最后校验资产、签名摘要与 `releases/latest` 指向。

- 发布目标固定为本仓库，与 CLI 发布线隔离，auto-updater 从这里取更新。
- 中途失败可用 `pnpm -C apps/lmcode-desktop run release:complete` 幂等续跑，`--verify-only` 只做校验。
- Release 正文默认取 monorepo 里 `apps/lmcode-desktop/README.md` 的 `## <version>` 段落，写成空段落会让发布直接失败。

## 架构

```text
React renderer
      │ 类型化 contextBridge API
      ▼
Electron main ── @lmcode-cli/lmcode-sdk ── agent-core
      │                                      │
      ├─ Git / worktree / 项目终端            ├─ 会话 / 目标 / 压缩
      ├─ 远程服务 / 托盘 / 通知               ├─ 工具 / MCP / 记忆 / 定时任务
      └─ 计算机操作 / 更新检查                └─ 子 Agent / 后台任务
```

主进程持有 `LmcodeHarness` 与活动 `Session`；核心事件经 IPC 投影到 Zustand，再由 React 渲染。恢复会话和切换项目会重新同步状态、历史、后台任务与子 Agent，而不是依赖渲染进程的临时缓存。

## License

[MIT](LICENSE)
