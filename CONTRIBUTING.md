# Contributing to ResumeAI

Thanks for considering a contribution! This is a small project — the bar is
"make the first run smoother or the output better", not process.

## Quick start

```bash
npm install
cp .env.example .env   # optional; add your DeepSeek key if you want to test AI calls
npm run dev            # frontend on :5173, backend on :3002
```

- `npm run build` — type-check + production build (must pass).
- `npm run typecheck` — type-check frontend **and** server.
- `npm run lint` — ESLint (must pass; `any` is a warning, not an error).

## What to work on

- Better resume parsing (PDF/DOCX edge cases), better prompts, better
  templates, better Word export, i18n.
- Bug reports: include the file type (PDF/DOCX/TXT), the failing step,
  and the server log lines starting with `[parse]` / `[generate]`.

## Ground rules

- **Never commit secrets.** API keys go in `.env` (gitignored) or in the
  app's settings panel (stored in the browser only). The prompts in
  `server/prompts/` are the product's core — don't change their semantics
  without discussing it in an issue first.
- **Don't fabricate resume content.** The generator must only use facts
  from the uploaded resume; the prompts enforce this, and so should any
  new prompt you add.
- **Keep the demo working.** If you change the flow, make sure
  "试试示例数据" (Try demo data) still runs end to end without a real resume.
- Small, focused PRs. One feature or one fix per PR, with a short
  description of what changed and how you tested it.
