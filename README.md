<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png" />
  <img alt="browser-recipewright — Explore once. Replay forever." src="assets/hero-dark.png" width="100%" />
</picture>

<br />
<br />

<p>
  <a href="https://github.com/fo9c/browser-recipewright/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/fo9c/browser-recipewright/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI" alt="CI Status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-4F46E5?style=flat-square" alt="Apache-2.0 License" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Node-%3E%3D18.17-10B981?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 18.17" /></a>
  <a href="skills/browser-recipewright/SKILL.md"><img src="https://img.shields.io/badge/Agent_Skill-Claude_Code_%7C_Codex_%7C_Cursor-F59E0B?style=flat-square" alt="AI Agent Skill" /></a>
  <a href="https://github.com/fo9c/browser-recipewright/releases"><img src="https://img.shields.io/github/v/release/fo9c/browser-recipewright?style=flat-square&color=0284C7&label=Release" alt="Latest Release" /></a>
</p>

<p>
  <strong>English</strong> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a> &nbsp;|&nbsp;
  <a href="#-live-demo">Live Demo</a> &nbsp;·&nbsp;
  <a href="#-60-second-quickstart">Quickstart</a> &nbsp;·&nbsp;
  <a href="#-how-it-works">How It Works</a> &nbsp;·&nbsp;
  <a href="skills/browser-recipewright/SKILL.md">Agent Skill</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

</div>

---

> **Stop burning LLM tokens on every click.** Let your AI agent explore a website once, save the repeatable mechanics as a validated JSON **recipe**, and replay it in your real Chrome at **zero model cost** — pausing at **`ask` breakpoints** only when human-level judgment is actually needed.

## 🎬 Live Demo

<div align="center">
  <img src="assets/demo-live.gif" alt="browser-recipewright live offline demo — real Chrome replay with bezier mouse path, ask breakpoint, and structured JSON output" width="100%" />
  <p><sub>Actual capture of <code>browser-recipewright demo</code> against the bundled offline feed: real Chrome via Patchright CDP · Bezier mouse click at <code>(582, 613)</code> · structured extraction in <b>5.6s</b> · <b>0 LLM calls</b> during replay.</sub></p>
</div>

---

## ⚡ Why browser-recipewright?

Pure LLM browser agents re-read screenshots and DOM trees on every single step — burning tokens, latency, and reliability on workflows that barely change day to day. Traditional RPA and hand-coded Playwright scripts run cheaply, but break silently on UI tweaks and cannot make semantic judgments mid-run.

**`browser-recipewright` splits deterministic mechanics from AI reasoning:**

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/comparison-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/comparison-light.svg" />
    <img alt="Token cost and paradigm comparison: LLM Agents vs Traditional RPA vs Playwright vs browser-recipewright" src="assets/comparison-dark.svg" width="100%" />
  </picture>
</div>

---

## 🧠 How It Works

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/architecture-light.svg" />
    <img alt="browser-recipewright architecture and execution lifecycle" src="assets/architecture-dark.svg" width="100%" />
  </picture>
</div>

1. **Explore once** — Your agent (Claude Code, Codex, Cursor, or any shell-capable agent) inspects the page via `snapshot` and `act`, then drafts a clean JSON recipe (`task draft`).
2. **Validate before launch** — 21 browser actions + `if` / `forEach` / `while` / `group` / `recipe` composition, checked statically by Zod schema, domain rules, and script SHA-256 allowlists.
3. **Replay at zero token cost** — Runs on your own system Chrome through [patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright) over CDP with isolated `<site>/<account>` profiles, bezier pointer trajectories, and varied typing rhythm.
4. **Pause only for judgment** — Put an `ask` breakpoint anywhere in a recipe. Execution pauses (`exit 4`) with Chrome open on the live page, hands structured data to your agent, and resumes the exact same run once answered. **The executor itself never calls an LLM and needs no API key.**

---

## ✨ Built for Real-World Agent Workflows

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⏸ AI Breakpoints (<code>ask</code> · Exit Code 4)</h3>
      <p>Keep brittle heuristics out of your scripts. Pause mid-run to let your agent pick relevant posts, classify items, or decide the next branch — then resume seamlessly.</p>
      <p>Supports typed answers: <code>text</code>, <code>number</code>, <code>boolean</code>, <code>choice</code>, <code>pick</code>, <code>json</code> (with <code>default</code> fallback for unattended batches).</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧬 Real Chrome, Human-like Input</h3>
      <p>Launches your installed Google Chrome cleanly (no <code>--enable-automation</code>) with isolated profiles per <code>&lt;site&gt;/&lt;account&gt;</code> — completely separate from your personal browser.</p>
      <p>Bezier mouse paths, re-aim before click, jittered keystrokes, and full speed even when minimized. Logins &amp; captchas pause and hand off to a human.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🩹 Surgical Self-Healing (<code>heal</code> + <code>patch</code>)</h3>
      <p>When a site updates its DOM, failures automatically capture a dossier (screenshot, page snapshot, last-good trace). Your agent patches <b>only the failed step ID</b>, reviews the diff, and runs <code>--resume</code> without redoing completed work.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📦 Standalone 180KB Export &amp; Parallel Batches</h3>
      <p><code>export</code> compiles any fixed recipe + engine core into a self-contained ~180KB folder you can drop straight into another Agent Skill. Need scale? <code>batch --parallel N</code> runs isolated browsers concurrently and merges results into <code>merged.csv</code>.</p>
    </td>
  </tr>
</table>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/bento-features-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/bento-features-light.svg" />
    <img alt="Surgical self-healing diff and 180KB standalone export structure" src="assets/bento-features-dark.svg" width="100%" />
  </picture>
</div>

### Breakpoints in 8 Lines of JSON

```json
{
  "id": "pick-relevant",
  "action": "ask",
  "question": "Which of these posts actually discuss {{inputs.topic}}?",
  "data": "{{vars.posts}}",
  "answer": { "type": "pick", "max": 10 },
  "default": [],
  "saveAs": "relevant"
}
```

When execution hits `pick-relevant`, it exits with code `4` while keeping Chrome right on the page. Your agent inspects the data and replies:

```bash
browser-recipewright answer <runDir> --value "[0, 3]"
```

The exact same run picks up from the next step — zero wasted work, zero API keys in the runner.

---

## 🚀 60-Second Quickstart

**Prerequisites:** Google Chrome + Node.js `>= 18.17`

### 1. Install & try the offline demo (no account, no network needed)

```bash
git clone https://github.com/fo9c/browser-recipewright.git
cd browser-recipewright
npm install && npm link

browser-recipewright doctor      # Check Node, Chrome & stealth basics
browser-recipewright selfcheck   # Verify all 19 core browser checks locally
browser-recipewright demo        # Run the bundled offline social-feed demo
```

### 2. Give it to Claude Code (or any shell-capable Agent)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/browser-recipewright" ~/.claude/skills/browser-recipewright
```

Then just ask in plain English:
> *"Open this site, search for `agent workflow`, filter the top posts, and save a reusable recipe so we can run it daily."*

For Codex, Cursor, Windsurf, or custom agents, point your system prompt or rules file to [`skills/browser-recipewright/SKILL.md`](skills/browser-recipewright/SKILL.md).

### Verified on Your Machine in Seconds

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/selfcheck-proof-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/selfcheck-proof-light.png" />
    <img alt="Actual browser-recipewright selfcheck output and real Chrome fingerprint verification" src="assets/selfcheck-proof-dark.png" width="100%" />
  </picture>
</div>

---

## 👀 Observable Run Stream & Viewer Plugins

Every run writes a clean, documented event stream to `runs/<id>/`:
- `events.jsonl` — steps, loop iterations, extracted records, navigation, mouse paths, breakpoints, and human handoffs
- `run.json` & `output.json` — run metadata and schema-validated output

Visualization is **decoupled by design** as read-only plugins (`events --follow` streams live runs; `check-run` validates format). Try the bundled zero-dependency [terminal timeline viewer](examples/viewer-plugin-minimal) or read the [Run Data Format Spec](docs/run-data-format.md).

---

## 📖 Reference & Architecture

<details>
<summary><b>CLI Command Reference &amp; Exit Codes</b> (click to expand)</summary>

<br />

All commands emit machine-readable **JSON on `stdout`** and human progress on `stderr`. Run `browser-recipewright <cmd> --help` for full flags.

| Category | Commands |
|---|---|
| **Setup & Check** | `doctor` · `selfcheck` · `demo` · `demo-server` |
| **Browsers & Profiles** | `launch` · `close` · `sessions` · `login` · `import-login` *(optional)* · `accounts` |
| **Live Exploration** | `snapshot` *(outline + stable `[ref=…]` + ready locators)* · `act` · `screenshot` |
| **Recipes & Export** | `validate` · `run` · `list` · `show` · `save` · `schema` · `export` |
| **AI Breakpoints** | `answer` · `pending` |
| **Task Recording** | `task start` / `note` / `show` / `list` / `end` / `draft` |
| **Parallel Batches** | `batch` (`--parallel`, `--resume`, `--dry-run`) |
| **Trace & Self-Heal** | `runs` · `inspect` · `events` · `check-run` · `heal` · `patch` |

**Exit codes:** `0` success · `1` recipe/step error *(AI repairable)* · `2` invalid input/recipe · `3` environment *(login/captcha/browser → human)* · `4` paused at `ask` breakpoint *(waiting for Agent)*

</details>

<details>
<summary><b>Built-in Self-Check Coverage (19 Checks)</b></summary>

<br />

`browser-recipewright selfcheck` starts a local test page (no internet, no credentials) and runs `selfcheck/basic`:

| Area | Verified Behavior |
|---|---|
| **Navigation** | Open URL, follow link to page 2, browser `back` |
| **Forms & Keyboard** | Human-paced typing, `<select>`, checkbox, `Enter` submit |
| **Pointer** | Bezier path move → click, hover-triggered tooltip |
| **Async Wait** | Wait for delayed DOM element appearing after `1.5s` |
| **Scroll & Collect** | Lazy-loaded infinite list scrolled to collect all `40/40` rows |
| **AI Breakpoint** | `ask` step pauses cleanly (falls back to `default` in unattended check) |
| **Human-like Trust** | All events `isTrusted`, pointer path recorded before click, varied key gaps, `navigator.webdriver` hidden |

</details>

<details>
<summary><b>Repository Layout</b></summary>

```text
src/            TypeScript core: browser, locator, human, engine, ask, flow,
                task, validate, records, events, heal, batch, export, cli
export-kit/     Stand-alone export entrypoints (run.mjs / login.mjs) & shims
templates/      Built-in offline recipes (selfcheck/basic, demo/local-feed)
demo-site/      Bundled local self-check page & generated offline demo feed
skills/         Agent Skill bundle (SKILL.md + template & batch references)
schema/         JSON Schemas for recipes (v0) and run events (v1)
scripts/        Allowlisted page scripts + SHA-256 & domain manifest
examples/       Batch config, step patch sample, minimal terminal viewer
python/         Lightweight Python helpers (CLI wrapper, run reader, CSV)
tests/          Unit tests + real-Chrome E2E tests (run on every CI push)
```

</details>

---

## 📚 Documentation

| Guide | Description |
|---|---|
| [Agent Skill (`SKILL.md`)](skills/browser-recipewright/SKILL.md) | System instructions teaching AI agents the full explore → recipe → heal loop |
| [Recipe Format Reference](skills/browser-recipewright/references/template-format.md) | All 21 actions, locators, conditions, `ask` breakpoints, flows, and error codes |
| [Multi-Account Batches](skills/browser-recipewright/references/batch.md) | Parallel browsers, spacing, expired-login skipping, usage reminders & CSV merge |
| [Architecture Overview](docs/architecture.md) | CDP design choices, isolated worlds, failure dossiers, and plugin architecture |
| [Run Data Format Spec](docs/run-data-format.md) | `events.jsonl` v1 specification for building custom replay & visualization plugins |
| [Python Helpers](python/README.md) | Call recipes from Python, parse run logs, and export CSVs |
| [Mac Getting Started (中文)](docs/getting-started.zh.md) | Step-by-step installation, self-check, demo, and first recipe walkthrough |

---

## 🗺️ Roadmap

- [x] Declarative JSON recipes, static Zod validator, humanized CDP executor & failure dossiers
- [x] Step-scoped `heal` / `patch` + `--resume`, multi-account batches & Agent Skill packaging
- [x] `ask` AI breakpoints, composable flows & `task draft` from live sessions
- [x] Unified profile resolution, parallel batch browsers, merged CSV, optional `import-login` & 180KB `export`
- [ ] Standalone graphical viewer plugin (live browser view, event timeline & replay)
- [ ] npm package release (`npx browser-recipewright`)

---

## 🛡️ Responsible Use & Contributing

- **Boundaries:** Use only with accounts and data you are authorized to access, and respect site terms and rate limits. `browser-recipewright` never bypasses captchas, harvests passwords, or automates spam. See [Responsible Use](docs/responsible-use.md).
- **Contributing:** Issues and PRs are warmly welcome — please check [CONTRIBUTING.md](CONTRIBUTING.md) and [MAINTAINING.md](docs/MAINTAINING.md). Report security vulnerabilities privately via [SECURITY.md](SECURITY.md).

## ⭐ Star History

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
  <sub>Licensed under <a href="LICENSE">Apache-2.0</a> · Built on <a href="https://github.com/Kaliiiiiiiiii-Vinyzu/patchright">patchright</a> / Playwright · Clean-room independent implementation.</sub>
</div>
