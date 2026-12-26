<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png" />
  <img alt="browser-recipewright — AI 写配方，浏览器照着做" src="assets/hero-dark.png" width="100%" />
</picture>

<br />
<br />

<p>
  <a href="https://github.com/fo9c/browser-recipewright/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/fo9c/browser-recipewright/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI" alt="CI 状态" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-4F46E5?style=flat-square" alt="Apache-2.0 许可证" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Node-%3E%3D18.17-10B981?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 18.17" /></a>
  <a href="skills/browser-recipewright/SKILL.md"><img src="https://img.shields.io/badge/Agent_Skill-Claude_Code_%7C_Codex_%7C_Cursor-F59E0B?style=flat-square" alt="AI Agent Skill" /></a>
  <a href="https://github.com/fo9c/browser-recipewright/releases"><img src="https://img.shields.io/github/v/release/fo9c/browser-recipewright?style=flat-square&color=0284C7&label=Release" alt="最新版本" /></a>
</p>

<p>
  <a href="README.md">English</a> &nbsp;·&nbsp;
  <strong>简体中文</strong> &nbsp;|&nbsp;
  <a href="#-实时演示">实时演示</a> &nbsp;·&nbsp;
  <a href="#-60-秒快速开始">快速开始</a> &nbsp;·&nbsp;
  <a href="#-工作原理">工作原理</a> &nbsp;·&nbsp;
  <a href="docs/getting-started.zh.md">Mac 上手指南</a> &nbsp;·&nbsp;
  <a href="skills/browser-recipewright/SKILL.md">Skill 说明</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">更新日志</a>
</p>

</div>

---

> **别再为每一次点击燃烧大模型 Token。** 让 AI Agent 摸索网页一次，把重复操作沉淀成可校验的 JSON **配方**，之后由你电脑上的真实 Chrome **零模型成本复跑**——只在真正需要语义判断的地方，通过 **`ask` 断点**停下来问 AI。

## 🎬 实时演示

<div align="center">
  <img src="assets/demo-live.gif" alt="browser-recipewright 离线演示实录 — 真实 Chrome 拟人化轨迹、断点暂停与结构化结果提取" width="100%" />
  <p><sub>本机实跑 <code>browser-recipewright demo</code> 录制（自带离线演示站）：Patchright CDP 驱动真实 Chrome · 贝塞尔鼠标轨迹点击 <code>(582, 613)</code> · <b>5.6 秒</b>完成结构化抓取 · 复跑阶段 <b>0 次模型调用</b>。</sub></p>
</div>

---

## ⚡ 为什么选择 browser-recipewright？

纯大模型浏览器 Agent 每点击一次都要截屏看 DOM，重复跑日常任务又慢、又贵、还不稳定；传统 RPA 和手写 Playwright 脚本虽然省钱，但页面一改版就全崩，且中途无法做语义筛选。

**`browser-recipewright` 把“固定机械操作”与“AI 语义判断”彻底解耦：**

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/comparison-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/comparison-light.svg" />
    <img alt="browser-recipewright 与纯 LLM Agent、传统 RPA、Playwright 的调用成本与能力对比" src="assets/comparison-dark.svg" width="100%" />
  </picture>
</div>

---

## 🧠 工作原理

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/architecture-light.svg" />
    <img alt="browser-recipewright 架构与执行闭环示意图" src="assets/architecture-dark.svg" width="100%" />
  </picture>
</div>

1. **AI 摸索一次** — Claude Code / Codex / Cursor 等 Agent 通过 `snapshot` 和 `act` 现场探索网页，用 `task draft` 将稳定步骤整理成可复用 JSON 配方或 flow。
2. **运行前静态校验** — 内置 21 个原子动作 + `if` / `forEach` / `while` / `group` / `recipe` 组合控制，运行前即可用 Zod Schema、站点域名和脚本 SHA-256 白名单完成静态检查。
3. **真实 Chrome 零成本复跑** — 通过 [patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright) 走 CDP 驱动本机 Chrome，独立 `<站点>/<账号>` profile，自带贝塞尔鼠标轨迹与变节奏输入，**复跑全程不消耗任何 Token**。
4. **需要判断再停下来问 AI** — 在配方任意位置放入 `ask` 断点：运行到这里自动暂停（退出码 `4`）并保持页面打开，把结构化数据交给 Agent；Agent 回复后同一次运行无缝续跑。**执行器本身从不调用模型，也不需要配置 API Key。**

---

## ✨ 四大核心能力

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⏸ <code>ask</code> AI 断点（退出码 4）</h3>
      <p>把模糊判断留给 AI，把确定操作交给浏览器。配方中途暂停并交出采集数据（例如「这 30 条帖子哪些真正相关？」），Agent 回答后浏览器原地继续。</p>
      <p>支持 <code>text</code> / <code>number</code> / <code>boolean</code> / <code>choice</code> / <code>pick</code> / <code>json</code> 六种答案类型，无人值守批量跑时自动回落到 <code>default</code>。</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧬 真实 Chrome 与拟人化输入</h3>
      <p>干净参数启动本机 Google Chrome（无 <code>--enable-automation</code>），每个 <code>&lt;站点&gt;/&lt;账号&gt;</code> 独占用户目录，和你平时用的浏览器完全隔离。</p>
      <p>鼠标沿贝塞尔轨迹移动并二次瞄准、打字节奏有快有慢、窗口被遮挡或最小化照常跑。遇到登录或验证码自动暂停交给人处理，绝不绕过验证码。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🩹 手术式自愈（<code>heal</code> + <code>patch</code>）</h3>
      <p>网站改版不再从头重写。失败时自动打包现场档案（截图、页面快照、上次成功记录），AI <b>只针对失败的步骤 ID 生成局部补丁</b>，确认 diff 后 <code>--resume</code> 从断点续跑验证。</p>
    </td>
    <td width="50%" valign="top">
      <h3>📦 一键导出 180KB 独立项目与并行批量</h3>
      <p><code>export</code> 把固定配方和执行内核打包成约 180KB 的独立文件夹，直接塞进任何其他 Skill 就能用。多账号场景下，<code>batch --parallel N</code> 支持多浏览器并行并自动合并输出 <code>merged.csv</code>。</p>
    </td>
  </tr>
</table>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/bento-features-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/bento-features-light.svg" />
    <img alt="手术式局部修复 diff 与 180KB 独立项目导出结构" src="assets/bento-features-dark.svg" width="100%" />
  </picture>
</div>

### 8 行 JSON 给配方加上 AI 断点

```json
{
  "id": "pick-relevant",
  "action": "ask",
  "question": "这些帖子里哪些真正在讲 {{inputs.topic}}？",
  "data": "{{vars.posts}}",
  "answer": { "type": "pick", "max": 10 },
  "default": [],
  "saveAs": "relevant"
}
```

运行到 `pick-relevant` 会返回退出码 `4` 并将浏览器停在当前页，Agent 看完数据后只需执行：

```bash
browser-recipewright answer <运行目录> --value "[0, 3]"
```

同一次运行立即从下一步继续——既不重跑前面步骤，也不需要给执行器配任何模型 API Key。

---

## 🚀 60 秒快速开始

**环境要求：** 已安装 Google Chrome + Node.js `>= 18.17`（首次使用推荐配合 **[Mac 上手指南](docs/getting-started.zh.md)**）

### 1. 安装并运行离线演示（无需联网、无需账号）

```bash
git clone https://github.com/fo9c/browser-recipewright.git
cd browser-recipewright
npm install && npm link

browser-recipewright doctor      # 检查 Node、Chrome 与基础环境
browser-recipewright selfcheck   # 在自带本地测试页上跑通全部 19 项核心检查
browser-recipewright demo        # 离线演示：自动搜索本地信息流并提取帖子与评论
```

### 2. 接入 Claude Code（或任意支持命令行的 AI Agent）

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/browser-recipewright" ~/.claude/skills/browser-recipewright
```

随后直接用自然语言下指令即可：
> *「打开这个网站，搜一下 `agent workflow`，把高赞且真正相关的帖子整理成表格，顺手存成配方以后每天复用。」*

其他支持命令行的 Agent（Codex、Cursor 等），将 [`skills/browser-recipewright/SKILL.md`](skills/browser-recipewright/SKILL.md) 放进系统提示或规则文件即可使用。

### 眼见为实：本机 19 项全量自检验证

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/selfcheck-proof-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/selfcheck-proof-light.png" />
    <img alt="browser-recipewright selfcheck 真实终端与页面指纹检测结果" src="assets/selfcheck-proof-dark.png" width="100%" />
  </picture>
</div>

---

## 👀 运行数据流与只读可视化插件

每次运行都会在 `runs/<id>/` 写下统一格式的数据文件：
- `events.jsonl` — 完整事件流（步骤、循环进度、提取数据、页面跳转、鼠标轨迹、断点、人工接管等）
- `run.json` 与 `output.json` — 运行元信息与经过 Schema 校验的最终输出

可视化界面**刻意与执行器解耦**，由单独下载的只读插件消费事件流（`events --follow` 实时追踪，`check-run` 校验格式）。仓库内置了一个零依赖的[终端时间线示例](examples/viewer-plugin-minimal)，完整说明见[可视化插件入门](docs/viewer-plugins.zh.md)与[事件格式规范](docs/run-data-format.md)。

---

## 📖 命令一览与目录结构

<details>
<summary><b>完整 CLI 命令表与退出码协议</b>（点击展开）</summary>

<br />

所有命令在 `stdout` 输出结构化 JSON（便于 AI 直接解析），进度提示走 `stderr`。完整参数见 `browser-recipewright <命令> --help`。

| 用途 | 命令 |
|---|---|
| **环境与自检** | `doctor` · `selfcheck` · `demo` · `demo-server` |
| **浏览器与账号** | `launch` · `close` · `sessions` · `login` · `import-login` *(可选)* · `accounts` |
| **现场探索** | `snapshot` *(页面大纲 + 稳定 `[ref=…]` + 现成定位器)* · `act` · `screenshot` |
| **配方与导出** | `validate` · `run` · `list` · `show` · `save` · `schema` · `export` |
| **AI 断点** | `answer` · `pending` |
| **任务记录** | `task start` / `note` / `show` / `list` / `end` / `draft` |
| **多账号批量** | `batch` (`--parallel`, `--resume`, `--dry-run`) |
| **记录与修复** | `runs` · `inspect` · `events` · `check-run` · `heal` · `patch` |

**退出码：** `0` 成功 · `1` 配方或步骤问题 *(AI 可自动修)* · `2` 输入或配方无效 · `3` 环境问题 *(登录 / 验证码 / 浏览器，交给人)* · `4` 停在 `ask` 断点，等 Agent 回答

</details>

<details>
<summary><b>内置自检覆盖项（19 项本地检查）</b></summary>

<br />

`browser-recipewright selfcheck` 在本机启动自带测试页（不联网、不需账号），用 `selfcheck/basic` 逐项验证：

| 类别 | 检查项 |
|---|---|
| **导航** | 打开页面、点击链接跳转第二页、浏览器返回 |
| **表单与键盘** | 逐字输入、下拉选择、勾选、按回车提交 |
| **鼠标** | 沿贝塞尔轨迹移动后点击、悬停触发提示 |
| **异步等待** | 等待 1.5 秒后动态出现的元素 |
| **滚动与提取** | 滚动分批加载的懒加载列表并完整提取 40 条 |
| **AI 断点** | `ask` 步骤暂停与无人值守默认答案回退 |
| **拟人化特征** | 全部输入 `isTrusted`、点击前存在鼠标轨迹、按键节奏有快有慢、`navigator.webdriver` 未暴露 |

</details>

<details>
<summary><b>仓库目录结构</b></summary>

```text
src/            TypeScript 内核：browser / locator / human / engine / ask /
                flow / task / validate / records / events / heal / batch /
                import-login / export / cli
export-kit/     导出独立小项目的入口（run.mjs / login.mjs）与精简模块
templates/      内置离线配方：selfcheck/basic、demo/local-feed
demo-site/      本地测试页：自检页 + 自动生成的离线信息流演示站
skills/         Agent Skill 分发目录（SKILL.md + 格式与批量参考文档）
schema/         配方（v0）与运行事件（v1）的 JSON Schema
scripts/        白名单页面脚本 + manifest（SHA-256 与域名限制）
examples/       批量示例、补丁示例、零依赖终端时间线插件
python/         Python 小工具（调用 CLI、读运行记录、导出 CSV）
tests/          单元测试 + 真实 Chrome 端到端测试（每次提交由 CI 运行）
```

</details>

---

## 📚 文档导航

| 文档 | 说明 |
|---|---|
| [Mac 上手指南](docs/getting-started.zh.md) | 从安装、自检、离线演示到写出第一个配方的完整教程 |
| [Skill 说明（给 AI 看的）](skills/browser-recipewright/SKILL.md) | 教 AI Agent 掌握探索 → 写配方 → 校验 → 局部修复全流程 |
| [配方格式参考](skills/browser-recipewright/references/template-format.md) | 21 个动作、定位器、条件、断点、flow 与错误码完整参考 |
| [多账号批量指南](skills/browser-recipewright/references/batch.md) | 多浏览器并行、间隔控制、登录失效跳过、用量提醒与结果合并 |
| [架构说明](docs/architecture.md) · [事件格式规范](docs/run-data-format.md) | CDP 隔离架构、失败现场档案与只读可视化事件协议 |
| [可视化插件入门](docs/viewer-plugins.zh.md) · [Python 小工具](python/README.md) | 消费事件流构建回放器，以及 Python 侧调用与 CSV 导出 |

---

## 🗺️ 路线图

- [x] 声明式 JSON 配方、静态校验、拟人化 CDP 执行器、运行记录与失败现场档案
- [x] 按步骤局部补丁 + 续跑、多账号批量、Agent Skill 分发
- [x] `ask` AI 断点、片段编排与 flow、从任务记录生成配方草稿
- [x] 统一默认 profile、多浏览器并行批量、合并表、可选登录导入与 180KB 独立导出
- [ ] 单独下载的图形化可视化插件：实时展示网页、事件流和数据流，支持回放
- [ ] 发布到 npm，`npx browser-recipewright` 一键体验

---

## 🛡️ 使用边界与参与贡献

- **负责任使用：** 仅用于你有权访问的账号与数据，遵守目标网站条款与访问频率。不破解验证码、不收集密码、不做群发，详见[负责任使用说明](docs/responsible-use.md)。
- **参与贡献：** 欢迎提交 Issue 与 PR，请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 和[维护手册](docs/MAINTAINING.md)；安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

## ⭐ Star 趋势

<div align="center">
  <a href="https://star-history.com/#fo9c/browser-recipewright&Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=fo9c/browser-recipewright&type=Date&theme=dark" />
      <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=fo9c/browser-recipewright&type=Date" />
      <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=fo9c/browser-recipewright&type=Date" width="100%" />
    </picture>
  </a>
</div>

---

<div align="center">
  <sub>基于 <a href="LICENSE">Apache-2.0</a> 开源 · 依赖 <a href="https://github.com/Kaliiiiiiiiii-Vinyzu/patchright">patchright</a> / Playwright · 独立洁净实现，不包含任何闭源 RPA 代码。</sub>
</div>
