# Telegram → Linear task capture

Speak or type a task into Telegram the moment it hits you — it lands on your
Linear board, routed to the right person. Built to feed the same command-center
boards you already run (yours, your sister's, whoever you add next).

```
  You (Telegram)                     This bot                    Linear
 ─────────────────      ───────────────────────────────     ───────────────
 "call the plumber   →   transcribe (if voice)           →   new issue on
  for my sister"          parse assignee + priority            Firesafe-au board
                          create issue via Linear API          assigned to sister
                     ←   ✅ FIR-123 with reassign buttons  ←   syncs everywhere
```

## What it does

- **Voice or text** — send a voice note or type it; both become tasks.
- **Auto-routing** — say a name and it assigns the right person:
  - `call the plumber for my sister` → sister
  - `@me review the quote` → you
  - `order supplies` → the default person
- **Priority from plain words** — `urgent`, `high priority`, `low priority`.
- **One-tap fix-ups** — every confirmation has inline buttons to reassign or
  re-prioritize without leaving Telegram.
- **Private** — locked to the Telegram user ids you allow.

Because it writes to Linear, it flows through whatever you've already wired on
top of Linear — your command center, and the automation that mirrors assigned
tasks onto your sister's board.

## Setup (about 10 minutes)

### 1. Create the Telegram bot
Message [@BotFather](https://t.me/BotFather) → `/newbot` → copy the token.
Get your own numeric id from [@userinfobot](https://t.me/userinfobot).

### 2. Get a Linear API key
Linear → Settings → Security & access → **New API key**.

### 3. Install and discover your ids
```bash
npm install
cp .env.example .env
# put LINEAR_API_KEY in .env, then:
npm run list-users
```
That prints your **team id**, every **user id**, and the **workflow states**.
Paste them into `.env`.

### 4. Fill in `.env`
```env
TELEGRAM_BOT_TOKEN=123456:ABC...
TELEGRAM_ALLOWED_USER_IDS=<your-telegram-id>
LINEAR_API_KEY=lin_api_...
LINEAR_TEAM_ID=<from list-users>
ASSIGNEES_JSON=[{"label":"Me","linearUserId":"<you>","aliases":["me","myself"],"default":true},{"label":"My sister","linearUserId":"<sister>","aliases":["sister","sis","<her name>"]}]
```

Voice is optional — add `TRANSCRIBE_API_KEY` (any OpenAI-compatible Whisper
endpoint) to turn it on. Without it, the bot politely asks you to type.

### 5. Run it
```bash
npm start
```
Open Telegram, message your bot, send it a task. Done.

## Commands
- `/start` — how to use it
- `/who` — show who tasks can be routed to and the words that trigger each

## Deploy so it's always on

It uses long-polling, so **no public URL or webhook is needed** — it runs
anywhere a Node process can live.

- **Docker:** `docker build -t task-bot . && docker run --env-file .env task-bot`
- **Railway / Render / Fly.io:** point at this repo, add the env vars, deploy.
- **A small always-on box / Raspberry Pi:** `npm start` under `pm2` or systemd.

## Adding your sister's own bot later

When you want her to capture her own tasks, run a second copy with her own
`TELEGRAM_BOT_TOKEN` and a `default` assignee of herself. Same code, different
`.env`. The routing table already supports as many people as you add.

## Project layout
```
src/
  index.js       Telegram bot: intake, buttons, wiring
  config.js      env + the assignee routing table
  parse.js       "for my sister … urgent" → {assignee, priority, title}
  linear.js      create / reassign / re-prioritize issues
  transcribe.js  voice note → text (optional)
scripts/
  list-users.js  prints your Linear team/user/state ids for .env
```

## Note on a no-code alternative
You could also wire this with Zapier (Telegram trigger → Linear "Create Issue").
It's quicker to stand up but harder to give the natural-language routing and
one-tap reassignment above, and it runs on Zapier's task quota. This bot is
yours to run, free of per-task limits, and easy to extend.
