# Learna Pal: deploy guide

Learna Pal is an AI study companion (tutor, whiteboard teacher, flashcards, mind maps, practice papers, quizzes, advisor, friends, focus timer, many languages) powered by **Claude**.

The app itself is a single web page. One small **server function** keeps your Claude API key private and forwards the AI requests, so the key never reaches a student's browser.

## READ THIS FIRST: avoiding the 404 error

A 404 almost always means the host cannot find `index.html` at the **top** of your repository.

1. **Unzip the file first.** Do not upload the `.zip` itself to GitHub.
2. Open the unzipped folder and upload **everything inside it** (not the folder around it). When you open your repository on GitHub, the first thing you must see in the file list is `index.html`, next to `api`, `lib`, `package.json` and so on. If you see only one folder (for example `learna-pal`), your files are one level too deep: either move them up, or in Vercel/Netlify set the **Root Directory** to that folder.
3. Don't forget the hidden files (`.gitignore`, `.nojekyll`, `.env.example`). Never upload a real `.env`.

## What's in the folder

```
index.html            the app
config.js             where AI requests go (leave empty except for GitHub Pages)
claude-shim.js        connects the app to your server function
manifest.webmanifest, icon-*.png, icon.svg, 404.html, .nojekyll
api/claude.js         Vercel function          (holds your key)
netlify/functions/    Netlify function         (holds your key)
lib/handler.js        shared server code (limits, validation)
server.js             zero-dependency Node server (any host / your laptop)
```

## What you need

1. A **Claude API key**: https://console.anthropic.com → API keys. In the console, set a **monthly spend limit** before sharing the app.
2. A free **Vercel** or **Netlify** account (or any host that runs Node 18+).

## Option A: Vercel (recommended, everything works)

1. Put the files in a GitHub repository (see the 404 section above).
2. Vercel → **Add New → Project** → import the repository.
3. **Framework Preset: Other.** Leave *Build Command* and *Output Directory* empty. *Root Directory* = `./`.
4. Open **Environment Variables** and add `ANTHROPIC_API_KEY` (and `ACCESS_CODE`, see below). Click **Deploy**.
5. Open the address Vercel gives you. You should see Learna Pal's start screen, not a 404.

If you change environment variables later, click **Redeploy**.

## Option B: Netlify (everything works)

1. Put the files in a GitHub repository.
2. Netlify → **Add new site → Import an existing project**. Leave *Build command* empty. *Publish directory* is `.` (already set in `netlify.toml`).
3. **Site configuration → Environment variables**: add `ANTHROPIC_API_KEY`.
4. Deploy (then redeploy after adding variables).

## Option C: GitHub Pages (the page only; needs a backend elsewhere)

GitHub Pages can show the app but **cannot run the server function**, so the AI features need a backend on Vercel or Netlify.

1. Deploy this same folder on Vercel (Option A). Add the environment variable `ALLOWED_ORIGIN` = your Pages address, for example `https://yourname.github.io`.
2. In your GitHub repo open `config.js` and set `window.MGE_API = "https://your-vercel-app.vercel.app/api/claude";`
3. GitHub → **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**. Wait 1–2 minutes.
4. Your site is at `https://yourname.github.io/your-repo/`. The address must end with the repository name.

## Option D: any Node host, or your laptop

```bash
cp .env.example .env     # paste your key into .env
node server.js           # Node 18 or newer → http://localhost:3000
```
On Render, Railway or Fly.io: start command `npm start`, and set the environment variables.

## Environment variables

| Name | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Your Claude API key (server only) |
| `ACCESS_CODE` | recommended for public sites | Visitors type it once. Stops strangers spending your credit |
| `ANTHROPIC_MODEL` | no | Default `claude-sonnet-5-5`. Change it if your account uses another model |
| `RATE_LIMIT_PER_10MIN` | no | AI requests per visitor per 10 minutes (default 60) |
| `ALLOWED_ORIGIN` | only for Option C | The address of the site that is allowed to call your backend |
| `ANTHROPIC_API_URL` | no | Only if you use a proxy |

## Quick test (5 minutes)

1. The start screen shows **Learna Pal** and the characters/doodles are off by default (clean look).
2. Choose a country, level and subjects, then finish "About you".
3. **Tutor**: ask a question. If you see *"The server has no ANTHROPIC_API_KEY set"*, add the variable and redeploy.
4. **Subjects** → open a subject → the topic list appears.
5. **Quiz**: get a question wrong twice → Teacher Reindeer teaches on the whiteboard.
6. **Flashcards**: tap to flip. **Mind map**: drag the bubbles.
7. **Settings → Translation**: pick Hindi.
8. On a phone: *Share → Add to Home Screen*.

## Troubleshooting

| What you see | Fix |
|---|---|
| **404 on the home page** | `index.html` is not at the top of the repo. See "avoiding the 404" above. On Vercel check Framework = *Other* and Output Directory is empty |
| **GitHub Pages 404** | Settings → Pages → source `main` / `(root)`, wait a few minutes, and use the address that ends with your repo name |
| App opens but the AI says "AI server was not found (404)" | You are on GitHub Pages without a backend: follow Option C, or deploy on Vercel/Netlify |
| "The server has no ANTHROPIC_API_KEY set" | Add the variable in the host's settings, then redeploy |
| "Access code required" | Type the code you set in `ACCESS_CODE` |
| Microphone does nothing | It needs **https** (or localhost) and Chrome, Edge or Safari |

## Things to know

- AI answers arrive as one block (no word-by-word typing).
- Student progress, notes, ages and emails stay in the student's own browser. Nothing is stored on your server. What a student types to the AI goes to Claude through your server and is not logged by this code.
- Emails only prefill the student's own email app ("Email exam dates", "Ask for help"). The app cannot send email by itself.
- Friends are link-based cards (name, buddy, streak, XP as of when shared), not live scores.
- Under-14 students must save a parent or guardian email before using Friends. If real children will use your site, check your country's child-privacy rules and add a privacy policy.
- AI can be wrong. Tell students to double-check important facts.

## Updating

Replace `index.html` with the new version and redeploy.
