import 'dotenv/config';

/**
 * Central config, loaded from environment variables.
 *
 * The assignee "routing table" is the heart of the bot: it maps the words you
 * say in Telegram ("for my sister", "sarah", "me") to a Linear user id. Fill it
 * in .env with ASSIGNEES_JSON — run `npm run list-users` to discover the ids.
 */

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required env var ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

function parseJson(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Env var ${name} is not valid JSON: ${err.message}`);
  }
}

/**
 * ASSIGNEES_JSON shape — a list of routes. `aliases` are the words that match
 * this person when you speak/type; `linearUserId` is who the issue goes to.
 * The first entry with `default: true` is used when no alias matches.
 *
 *   [
 *     { "label": "Me",       "linearUserId": "abc-123", "aliases": ["me", "myself", "david"], "default": true },
 *     { "label": "My sister","linearUserId": "def-456", "aliases": ["sister", "sis", "sarah"] }
 *   ]
 */
const assignees = parseJson('ASSIGNEES_JSON', []);

const defaultAssignee =
  assignees.find((a) => a.default) || assignees[0] || null;

export const config = {
  telegram: {
    token: required('TELEGRAM_BOT_TOKEN'),
    // Comma-separated Telegram numeric user ids allowed to use the bot.
    // Leave empty to allow anyone (not recommended). Find your id via @userinfobot.
    allowedUserIds: (process.env.TELEGRAM_ALLOWED_USER_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },

  linear: {
    apiKey: required('LINEAR_API_KEY'),
    teamId: required('LINEAR_TEAM_ID'),
    // Optional: the workflow state new tasks land in (e.g. a state id for
    // "Todo" / "Triage" / "Backlog"). If unset, Linear uses the team default.
    defaultStateId: process.env.LINEAR_DEFAULT_STATE_ID || null,
  },

  // Optional voice transcription. If unset, voice notes get a polite nudge to
  // type instead. Any OpenAI-compatible Whisper endpoint works.
  transcription: {
    apiKey: process.env.TRANSCRIBE_API_KEY || null,
    baseUrl:
      process.env.TRANSCRIBE_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.TRANSCRIBE_MODEL || 'whisper-1',
    language: process.env.TRANSCRIBE_LANGUAGE || undefined, // e.g. "en"
  },

  assignees,
  defaultAssignee,
};

export function assertConfig() {
  if (config.assignees.length === 0) {
    throw new Error(
      'ASSIGNEES_JSON is empty. Run `npm run list-users` and add at least one assignee.',
    );
  }
  if (!config.defaultAssignee) {
    throw new Error('No default assignee. Mark one route with "default": true.');
  }
}
