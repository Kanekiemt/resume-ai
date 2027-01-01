# ResumeAI — AI Resume Tailor

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**Upload your resume, paste a job description, get a resume tailored to that job.**

ResumeAI rewrites your resume for a specific posting — same facts, sharper
framing — then scores it against the job description, fixes the gaps, and
exports a clean Word document. Built for the Chinese job market (中文简历),
powered by DeepSeek.

> **中文说明在下方** 👇 [中文版](#中文说明)

---

## Why this exists

Generic resumes lose to ATS filters and busy recruiters. Tailoring a resume
by hand for every application takes 30+ minutes; most people send the same
file everywhere. ResumeAI does the tailoring in about a minute — and, unlike
a blind rewrite, it **never invents facts**: names, companies, schools and
project names are extracted locally and locked in before the AI ever sees them.

## Features

- **Multi-format resume parsing** — PDF (3 extractors run in parallel and the
  best-scoring text wins: pdf.js + OCR + pdf-parse), Word (.docx), TXT, or
  paste-as-text. Scanned PDFs fall back to OCR automatically.
- **JD-aware rewriting** — DeepSeek restructures experience bullets into
  STAR form and aligns phrasing with the job description, without changing
  any fact.
- **Keyword coverage check** — an ATS-style self-check scores the tailored
  resume against the JD and lists what's missing.
- **One-click fix** — apply the check's findings section by section, or
  refine a single section with a free-text instruction ("make this sound
  more senior").
- **Reference resumes** — pull real examples from 牛客网 (Nowcoder) for the
  target role, or use the built-in case library.
- **3 templates, Word export** — classic / modern / compact, one-click
  `.docx` download, plus print-to-PDF.
- **Privacy-first** — your DeepSeek key lives in your browser's
  localStorage and is sent only to DeepSeek. No account, no tracking, no
  resume ever stored on a server.

## Demo

No live demo yet — the frontend is deployed on Vercel and the backend
(Express) needs a host; see [Deploy](#deploy).

**Try it without a resume:** click **"试试示例数据"** (Try demo data) on the
upload page — it fills in a fictional resume + job description so you can
walk the whole flow. (You still need a DeepSeek API key for the AI step;
[free to get](https://platform.deepseek.com/api_keys).)

<!-- Screenshots — TODO: add real screenshots to docs/screenshots/ -->
<!-- ![Upload](docs/screenshots/upload.png) -->
<!-- ![Preview](docs/screenshots/preview.png) -->

## Quick start

Requirements: Node.js >= 20, npm.

```bash
git clone https://github.com/Kanekiemt/resume-ai.git
cd resume-ai
npm install
npm run dev        # frontend http://localhost:5173, backend http://localhost:3002
```

Open http://localhost:5173, click the ⚙️ (top right) and paste your
[DeepSeek API key](https://platform.deepseek.com/api_keys). Then:

1. **Upload** a resume (PDF / .docx / .txt) or paste the text — or try the
   demo data.
2. **Paste the job description** — or paste a job link and let the server
   fetch it (Boss 直聘 / 智联 / 拉勾 links usually need manual paste: they
   block server-side fetching).
3. **Generate** — AI tailors the resume. Edit any line by double-clicking it.
4. **Self-check** — see the match score and issues, then **一键修复**.
5. **Export** — download `.docx` or print to PDF.

Other commands:

```bash
npm run build      # type-check + production build (tsc + vite)
npm run typecheck  # type-check frontend AND server
npm run lint       # ESLint (must pass; `any` is a warning)
npm start          # run the backend only (after a build, serves dist/ too)
```

## How it works

```
resume.pdf/.docx/.txt ─┐
                        ├─► /api/parse-resume ──► plain text (scored: pdf.js vs OCR vs pdf-parse)
job link or pasted JD ──┘
                        ├─► /api/generate-resume ──► tailored JSON (DeepSeek)
                        │   local rules lock name/phone/email/school first;
                        │   AI only restructures, never invents
                        ├─► /api/self-check ──► match score + issues
                        ├─► /api/fix-resume ──► applies the fixes
                        └─► preview → .docx export (client-side)
```

Key design decisions:

- **Facts are extracted locally, not by the AI.** Phone, email, name and
  education are pulled with regex + a surname whitelist before the prompt
  is built; the AI is instructed to reuse them verbatim.
- **The server never holds an API key.** Every AI call uses the key the
  user pasted in settings. A previous server-side fallback was deliberately
  removed so a public demo can't burn the host's quota.
- **Parsing is scored, not single-source.** Three PDF extractors run in
  parallel and the best-scoring text is kept, so one bad extractor can't
  silently ruin a resume.

## Deploy

The repo ships as two parts: a Vite SPA (`src/`) and an Express backend
(`server/`). They can live on different hosts.

**Frontend (Vercel)** — import the repo; build command `npm run build`,
output `dist`.

**Backend (Railway / Render / any VPS)** — any Node host:

```bash
npm install --omit=dev
npm run build
PORT=3002 npm start     # also serves dist/ if it exists
```

Then point the frontend at it: set `VITE_API_URL` to the backend origin
(e.g. `https://resume-ai-xxx.railway.app`) in the Vercel environment
variables, and update the placeholder in `vercel.json` — the `/api/*`
rewrite currently points at `https://YOUR_RAILWAY_APP.railway.app` and
**must be replaced with your real backend URL** before the deployed demo
works.

## Project structure

```
src/
  components/steps/     Upload → Job → Generate → Preview (the 4-step flow)
  components/resume/    ResumePreview, EditableText (double-click to edit)
  components/ui/        Header, modals, reference panel, background
  templates/            classic / modern / compact resume templates
  store/                zustand: session (resume+job) & settings (API key)
  utils/                Word export, diff, api base URL
  data/                 built-in reference cases + demo resume/JD
server/
  routes/               parse-resume, fetch-job, generate-resume,
                        self-check, fix-resume, refine-section,
                        search-reference, search-section-refs, debug-pdf
  prompts/              system prompts (the product's core — see CONTRIBUTING)
  utils/                shared DeepSeek client, PDF extraction, SSRF guard
```

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · Zustand · Express 5 ·
DeepSeek (`deepseek-chat`) · pdf.js · Tesseract.js (OCR) · mammoth (.docx) ·
docx (.docx export) · Vercel + Railway

> Note: `package.json` pins `pdfjs-dist` to a single version via
> `overrides`. The app uses pdf.js directly **and** pdf-parse bundles its
> own copy — two different pdf.js versions in one process fight over the
> worker and the second one fails with a version-mismatch error. The
> override forces one version everywhere; don't remove it without re-testing
> PDF parsing.

## Privacy

- Your resume text is sent to DeepSeek only when you click generate /
  self-check / fix — and only with your own API key.
- Your API key is stored in your browser's localStorage (`resume_settings`).
  It never touches this repo, and the backend never logs it.
- Nothing is uploaded to any ResumeAI server: there isn't one. The backend
  is stateless; it holds the last parsed text in memory only for the
  `/api/debug-last-parse` debug endpoint.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports should include the file
type (PDF/DOCX/TXT), the failing step, and the server log lines.

## License

[MIT](LICENSE) © 2026 Kanekiemt

---

## 中文说明

**ResumeAI — 智能简历定制工具：上传简历 + 粘贴岗位描述，AI 按岗位要求重写简历，检测关键词匹配度并一键修复，导出 Word。**

### 它解决什么问题

同一份简历海投，ATS 和 HR 一眼就能看出不对口；每投一家手工改简历要半小时以上。ResumeAI 一分钟做完定制——而且**绝不编造事实**：姓名、公司、学校、项目名先在本地用规则提取并锁定，AI 只负责重组表达。

### 核心功能

- **多格式解析**：PDF（三路并行提取取最优：pdf.js + OCR + pdf-parse，扫描件自动走 OCR）、Word（.docx）、TXT、直接粘贴。
- **按 JD 改写**：DeepSeek 把经历改写成 STAR 结构、贴合岗位措辞，不改任何事实。
- **匹配度自查**：按 ATS 思路打分，列出缺失关键词和问题。
- **一键修复**：按自查报告逐段修复，或对单个模块用一句话指令精调。
- **参考简历**：从牛客网抓目标岗位的真实简历参考，或用内置案例库。
- **三套模板 + Word 导出**：经典 / 现代 / 紧凑，一键下载 `.docx`，也可打印成 PDF。
- **隐私优先**：DeepSeek Key 只存在你自己浏览器的 localStorage，只发给 DeepSeek；无账号、无埋点、简历不存服务器。

### 快速开始

```bash
git clone https://github.com/Kanekiemt/resume-ai.git
cd resume-ai
npm install
npm run dev        # 前端 http://localhost:5173，后端 http://localhost:3002
```

打开页面后点右上角 ⚙️ 填入 [DeepSeek API Key](https://platform.deepseek.com/api_keys)
（免费申请）。没有简历也可以试：点上传页的 **"试试示例数据"**，会填入一套虚拟简历 + 岗位描述，走完整个流程。

> 注意：招聘链接抓取对 Boss 直聘 / 智联等站经常失败（对方反爬），失败时直接粘贴岗位描述即可。

### 部署

前端 Vercel，后端（Express）放 Railway / Render / 任意 VPS。部署前务必做两件事：
1. 把 `vercel.json` 里 `/api/*` 的 rewrite 目标 `https://YOUR_RAILWAY_APP.railway.app` 换成你真实的后端地址；
2. 在 Vercel 环境变量里设置 `VITE_API_URL` 为同一后端地址。

否则线上版所有接口都会 404。

### 许可证

[MIT](LICENSE)
