import { Bot, InlineKeyboard } from 'grammy';
import { config, assertConfig } from './config.js';
import { parseTask } from './parse.js';
import { createIssue, reassignIssue, setPriority } from './linear.js';
import { transcribeVoice, transcriptionEnabled } from './transcribe.js';

assertConfig();

const bot = new Bot(config.telegram.token);

// ---- Access control -------------------------------------------------------
bot.use(async (ctx, next) => {
  const allow = config.telegram.allowedUserIds;
  if (allow.length > 0) {
    const id = String(ctx.from?.id || '');
    if (!allow.includes(id)) {
      await ctx.reply('Not authorized. Ask the owner to add your Telegram id.');
      return;
    }
  }
  await next();
});

// ---- Commands -------------------------------------------------------------
bot.command('start', (ctx) =>
  ctx.reply(
    [
      '📝 *Task capture is live.*',
      '',
      'Just send me a task — typed or as a voice note — and I drop it on your Linear board.',
      '',
      'Route it by adding a name:',
      '• "call the plumber *for my sister*"',
      '• "*@me* review the quote"',
      '• "order supplies" → goes to the default person',
      '',
      'Add urgency with words like *urgent* or *low priority*.',
    ].join('\n'),
    { parse_mode: 'Markdown' },
  ),
);

bot.command('who', (ctx) => {
  const lines = config.assignees.map(
    (a) =>
      `• *${a.label}*${a.default ? ' (default)' : ''} — say: ${(a.aliases || [])
        .map((x) => `"${x}"`)
        .join(', ')}`,
  );
  return ctx.reply(['I can route tasks to:', '', ...lines].join('\n'), {
    parse_mode: 'Markdown',
  });
});

// ---- Text tasks -----------------------------------------------------------
bot.on('message:text', async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith('/')) return; // command handled elsewhere
  await handleTask(ctx, text);
});

// ---- Voice tasks ----------------------------------------------------------
bot.on(['message:voice', 'message:audio'], async (ctx) => {
  if (!transcriptionEnabled()) {
    await ctx.reply(
      "🎙️ Voice capture isn't switched on yet (no transcription key set). Type the task and I'll file it right away.",
    );
    return;
  }
  const status = await ctx.reply('🎧 Listening…');
  try {
    const file = await ctx.getFile();
    const url = `https://api.telegram.org/file/bot${config.telegram.token}/${file.file_path}`;
    const audio = Buffer.from(await (await fetch(url)).arrayBuffer());
    const text = await transcribeVoice(audio, file.file_path.split('/').pop());
    if (!text) {
      await ctx.api.editMessageText(ctx.chat.id, status.message_id, "Couldn't hear a task in that. Try again?");
      return;
    }
    await ctx.api.deleteMessage(ctx.chat.id, status.message_id).catch(() => {});
    await handleTask(ctx, text, { heard: text });
  } catch (err) {
    await ctx.api
      .editMessageText(ctx.chat.id, status.message_id, `⚠️ ${err.message}`)
      .catch(() => ctx.reply(`⚠️ ${err.message}`));
  }
});

// ---- Core: task -> Linear issue ------------------------------------------
async function handleTask(ctx, rawText, opts = {}) {
  const parsed = parseTask(rawText);
  if (!parsed.title) {
    await ctx.reply("I didn't catch a task there — what should I add?");
    return;
  }

  try {
    const issue = await createIssue({
      title: parsed.title,
      description: parsed.description,
      assigneeId: parsed.assignee?.linearUserId,
      priority: parsed.priority,
    });

    const heardLine = opts.heard ? `\n_heard:_ “${opts.heard}”` : '';
    const who = parsed.assignee?.label || 'the default person';
    await ctx.reply(
      `✅ [${issue.identifier}](${issue.url}) *${issue.title}*\n👤 ${who}${heardLine}`,
      {
        parse_mode: 'Markdown',
        reply_markup: buildActionKeyboard(issue.id),
        link_preview_options: { is_disabled: true },
      },
    );
  } catch (err) {
    await ctx.reply(`⚠️ Couldn't create the task: ${err.message}`);
  }
}

// ---- Inline buttons: reassign + priority ---------------------------------
function buildActionKeyboard(issueId) {
  const kb = new InlineKeyboard();
  config.assignees.forEach((a, i) => {
    kb.text(`→ ${a.label}`, `assign:${issueId}:${i}`);
    if (i % 2 === 1) kb.row();
  });
  kb.row();
  kb.text('🔴 Urgent', `prio:${issueId}:1`)
    .text('🟠 High', `prio:${issueId}:2`)
    .text('⚪ Low', `prio:${issueId}:4`);
  return kb;
}

bot.callbackQuery(/^assign:(.+):(\d+)$/, async (ctx) => {
  const [, issueId, idx] = ctx.match;
  const route = config.assignees[Number(idx)];
  if (!route) return ctx.answerCallbackQuery('Unknown assignee.');
  const ok = await reassignIssue(issueId, route.linearUserId);
  await ctx.answerCallbackQuery(ok ? `Reassigned to ${route.label}` : 'Failed');
  if (ok) await appendStatus(ctx, `👤 now: ${route.label}`);
});

bot.callbackQuery(/^prio:(.+):(\d+)$/, async (ctx) => {
  const [, issueId, level] = ctx.match;
  const names = { 1: 'Urgent', 2: 'High', 3: 'Medium', 4: 'Low' };
  const ok = await setPriority(issueId, Number(level));
  await ctx.answerCallbackQuery(ok ? `Priority: ${names[level]}` : 'Failed');
  if (ok) await appendStatus(ctx, `⚡ priority: ${names[level]}`);
});

async function appendStatus(ctx, note) {
  const base = ctx.callbackQuery.message?.text || '';
  const withoutOld = base.replace(/\n?(👤 now:|⚡ priority:).*$/gm, '').trimEnd();
  await ctx.editMessageText(`${withoutOld}\n${note}`, {
    reply_markup: ctx.callbackQuery.message.reply_markup,
    link_preview_options: { is_disabled: true },
  }).catch(() => {});
}

// ---- Lifecycle ------------------------------------------------------------
bot.catch((err) => console.error('Bot error:', err.error?.message || err));

bot.start({
  onStart: (info) =>
    console.log(`✅ @${info.username} is up. Send it a task in Telegram.`),
});
