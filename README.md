# Volition

A demo of an AI app builder: describe an app in one sentence and the assistant, Mira, plans it, writes the code, checks it and shows a running preview. It also has a personal-assistant mode, projects, a Vault for secrets and connected services.

Rename the product and the assistant in `src/brand.ts`.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints. Sign-in is a demo: any name and email work, and the six-digit code is shown on screen.

## What works

- **Landing, About, Privacy and Terms pages.** Edit Privacy and Terms before launching a real service.
- **Sign-in** with an email code (demo: the code is shown on screen, no email is sent).
- **Workspace, Build mode:** chat, step log on the Computer tab, live preview, code view, open in a new tab, download as one HTML file. Every build is run in a hidden sandboxed frame first, and script errors fail the check.
- **Workspace, Personal mode:** chat for everyday tasks.
- **Projects:** list, status, open, delete.
- **Vault:** add, show, copy and delete passwords, keys, cards and notes.
- **Connections:** Google Workspace, Slack, Notion, Linear, Telegram, GitHub (demo: marked as connected, no real account is linked).
- **Account:** log out, export or delete all data.

All data is kept in the browser's localStorage. Nothing is sent to a server in demo mode.

## Demo AI vs live AI

Without configuration the assistant runs in **demo mode**: it picks a ready-made app (booking site, online store, browser game or landing page) from keywords in the prompt and gives scripted replies. It costs nothing.

For **live AI** (real Claude replies that write any app and apply your changes):

1. Get an Anthropic API key at https://console.anthropic.com (each message costs money).
2. Install the Supabase CLI and link a project: `supabase link --project-ref YOUR-REF`.
3. Store the key and deploy the function:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-... ALLOWED_ORIGIN=https://YOUR-SITE
   supabase functions deploy assistant --no-verify-jwt
   ```
4. Copy `.env.example` to `.env` and fill in `VITE_ASSISTANT_URL` and `VITE_SUPABASE_ANON_KEY`, then restart `npm run dev`.

The key stays on the server (`supabase/functions/assistant/index.ts`) and never reaches the browser. Anyone who can reach the function can spend your credits, so set `ALLOWED_ORIGIN` to your site and keep an eye on usage in the Anthropic Console.

## Deploy

`npm run build` writes a static site to `dist/`. It uses hash routes (`#/workspace`), so it works on any static host, including GitHub Pages.
