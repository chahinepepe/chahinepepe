import { config } from './config.js';

const PRIORITY_WORDS = [
  { level: 1, words: ['urgent', 'asap', 'critical', 'emergency', 'now'] },
  { level: 2, words: ['high priority', 'important', 'high'] },
  { level: 3, words: ['medium priority', 'normal'] },
  { level: 4, words: ['low priority', 'whenever', 'someday', 'low'] },
];

/**
 * Turn a raw spoken/typed task into structured fields.
 *
 * Assignee routing understands natural phrasing:
 *   "call the plumber for my sister"      -> sister
 *   "@sarah review the quote"             -> sarah
 *   "order supplies -> me"                -> me
 *   "book the inspection"                 -> default assignee
 *
 * It strips the routing/priority hints out of the title so the board stays clean.
 */
export function parseTask(rawText) {
  let text = rawText.trim();

  const assignee = matchAssignee(text);
  if (assignee.matchedPhrase) {
    text = stripPhrase(text, assignee.matchedPhrase);
  }

  const priority = matchPriority(text);
  if (priority.matchedPhrase) {
    text = stripPhrase(text, priority.matchedPhrase);
  }

  const cleaned = tidy(text);
  const { title, description } = splitTitleDescription(cleaned);

  return {
    title,
    description,
    assignee: assignee.route,
    assigneeExplicit: assignee.explicit,
    priority: priority.level, // undefined = leave unset
  };
}

function matchAssignee(text) {
  const lower = text.toLowerCase();
  let best = null;

  for (const route of config.assignees) {
    for (const alias of route.aliases || []) {
      const a = alias.toLowerCase().trim();
      if (!a) continue;
      // "for [my/the/our] <alias>", "-> <alias>", "@<alias>", or the bare word.
      const patterns = [
        new RegExp(`\\bfor\\s+(?:my\\s+|the\\s+|our\\s+)?${escape(a)}\\b`, 'i'),
        new RegExp(`(?:->|=>|>>)\\s*${escape(a)}\\b`, 'i'),
        new RegExp(`@${escape(a)}\\b`, 'i'),
        new RegExp(`\\b${escape(a)}\\b`, 'i'),
      ];
      for (let i = 0; i < patterns.length; i++) {
        const m = lower.match(patterns[i]);
        if (m) {
          // Prefer explicit routing markers (for/->/@) over a bare word.
          const explicit = i < 3;
          const specificity = explicit ? 100 : 1;
          if (!best || specificity > best.specificity) {
            best = { route, matchedPhrase: m[0], explicit, specificity };
          }
        }
      }
    }
  }

  if (best) {
    return {
      route: best.route,
      matchedPhrase: best.matchedPhrase,
      explicit: best.explicit,
    };
  }
  return { route: config.defaultAssignee, matchedPhrase: null, explicit: false };
}

function matchPriority(text) {
  const lower = text.toLowerCase();
  for (const group of PRIORITY_WORDS) {
    for (const word of group.words) {
      const re = new RegExp(`\\b${escape(word)}\\b`, 'i');
      const m = lower.match(re);
      if (m) return { level: group.level, matchedPhrase: m[0] };
    }
  }
  return { level: undefined, matchedPhrase: null };
}

function splitTitleDescription(text) {
  // First line/sentence becomes the title; the rest (if any) the description.
  const nl = text.indexOf('\n');
  if (nl !== -1) {
    return {
      title: text.slice(0, nl).trim(),
      description: text.slice(nl + 1).trim() || undefined,
    };
  }
  if (text.length > 120) {
    const cut = text.slice(0, 120).lastIndexOf(' ');
    const at = cut > 60 ? cut : 120;
    return { title: text.slice(0, at).trim(), description: text.trim() };
  }
  return { title: text, description: undefined };
}

function stripPhrase(text, phrase) {
  return text.replace(new RegExp(escape(phrase), 'i'), ' ');
}

function tidy(text) {
  return text
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, '')
    .trim();
}

function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
