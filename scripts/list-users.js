import 'dotenv/config';
import { LinearClient } from '@linear/sdk';

/**
 * Prints your Linear teams, users, and workflow states so you can fill in
 * LINEAR_TEAM_ID, LINEAR_DEFAULT_STATE_ID, and ASSIGNEES_JSON in .env.
 *
 *   LINEAR_API_KEY=lin_api_xxx npm run list-users
 */

const apiKey = process.env.LINEAR_API_KEY;
if (!apiKey) {
  console.error('Set LINEAR_API_KEY first (in .env or inline).');
  process.exit(1);
}

const client = new LinearClient({ apiKey });

const teams = await client.teams();
console.log('\n=== TEAMS (pick one for LINEAR_TEAM_ID) ===');
for (const t of teams.nodes) {
  console.log(`  ${t.name.padEnd(24)} ${t.id}`);
}

const users = await client.users();
console.log('\n=== USERS (use ids in ASSIGNEES_JSON) ===');
for (const u of users.nodes) {
  if (!u.active) continue;
  console.log(`  ${(u.displayName || u.name).padEnd(24)} ${u.id}   ${u.email || ''}`);
}

console.log('\n=== WORKFLOW STATES per team (optional LINEAR_DEFAULT_STATE_ID) ===');
for (const t of teams.nodes) {
  const states = await t.states();
  console.log(`  [${t.name}]`);
  for (const s of states.nodes) {
    console.log(`    ${s.name.padEnd(20)} (${s.type}) ${s.id}`);
  }
}

console.log('\nTip: build ASSIGNEES_JSON like:');
console.log(
  JSON.stringify(
    [
      { label: 'Me', linearUserId: '<your-id>', aliases: ['me', 'myself'], default: true },
      { label: 'My sister', linearUserId: '<sister-id>', aliases: ['sister', 'sis'] },
    ],
    null,
    0,
  ),
);
console.log();
