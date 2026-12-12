/* Logic of the team draw (tv/, teamsettings/). Pure functions: each returns a new state or throws an Error whose
   message is shown to the operator. Tests: node tests/teamdraw-logic.test.js */
import { nameKey } from './checkin-logic.js';

export const CATS = ['Low Int Men', 'Low Int Women', 'High Int Men', 'High Int Women', 'Advanced', 'Legends Women'];
export const SHORT = { 'Low Int Men': 'LI Men', 'Low Int Women': 'LI Women', 'High Int Men': 'HI Men', 'High Int Women': 'HI Women', Advanced: 'Advanced', 'Legends Women': 'Legends' };
export const COLOR = { 'Low Int Men': '#4A90E2', 'Low Int Women': '#E86A9A', 'High Int Men': '#2FB37A', 'High Int Women': '#B67BE0', Advanced: '#F0973A', 'Legends Women': '#E3C04A' };
export const SPIN_MS = 4000;

export const emptyState = () => ({ pool: {}, file: '', uploadedAtMs: 0, teams: [], spin: null, show: 'draw', sound: true });

/** rows: sheet as arrays, header row first (Category, Number, Name in any order). Returns { pool: {cat: [names]}, problems }. */
export function parsePlayers(rows) {
  const head = (rows[0] || []).map(h => String(h ?? '').trim().toLowerCase());
  const ci = head.indexOf('category'), ni = head.indexOf('name');
  if (ci < 0 || ni < 0) return { pool: {}, problems: ['The first row needs the columns Category and Name.'] };
  const pool = Object.fromEntries(CATS.map(c => [c, []])), problems = [], seen = new Map();
  rows.slice(1).forEach((r, i) => {
    const cat = String(r?.[ci] ?? '').trim(), name = String(r?.[ni] ?? '').trim().replace(/\s+/g, ' ');
    if (!cat && !name) return;
    const where = `Row ${i + 2}`;
    const real = CATS.find(c => c.toLowerCase() === cat.toLowerCase());
    if (!real) return problems.push(`${where}: unknown category “${cat}”`);
    if (!name) return problems.push(`${where}: no name`);
    const k = real + '|' + nameKey(name);
    if (seen.has(k)) return problems.push(`${where}: ${name} is already in ${real} (row ${seen.get(k)})`);
    seen.set(k, i + 2);
    pool[real].push(name);
  });
  return { pool, problems };
}

const clone = s => JSON.parse(JSON.stringify(s));
const usedKeys = s => new Set(s.teams.flatMap(t => Object.values(t.slots)).filter(Boolean).map(nameKey));

/** Names of a category that are in no team yet, minus `exclude`. */
export function eligible(state, cat, exclude = []) {
  const used = usedKeys(state), ex = new Set(exclude.map(nameKey));
  return (state.pool[cat] || []).filter(n => !used.has(nameKey(n)) && !ex.has(nameKey(n)));
}

export const currentTeam = s => s.teams.length - 1;
export const nextCat = team => CATS.find(c => !team.slots[c]) || null;
export const maxTeams = s => Math.min(...CATS.map(c => (s.pool[c] || []).length));

export function canStartTeam(s) {
  if (!CATS.some(c => (s.pool[c] || []).length)) return { ok: false, why: 'Upload the player list first.' };
  const last = s.teams[currentTeam(s)];
  if (last && nextCat(last)) return { ok: false, why: `Finish Team ${s.teams.length} first.` };
  const empty = CATS.find(c => !eligible(s, c).length);
  if (empty) return { ok: false, why: `No players left in ${empty}.` };
  return { ok: true, why: '' };
}

export function startTeam(s) {
  const can = canStartTeam(s);
  if (!can.ok) throw new Error(can.why.startsWith('Finish') ? `Team ${s.teams.length} is not full yet.` : can.why);
  const n = clone(s);
  n.teams.push({ slots: Object.fromEntries(CATS.map(c => [c, null])) });
  n.spin = null; n.show = 'draw';
  return n;
}

const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

/** Fills the next empty slot of the current team. rand() -> [0,1). */
export function drawNext(s, rand, id) {
  const t = currentTeam(s);
  if (t < 0) throw new Error('Start a team first.');
  const cat = nextCat(s.teams[t]);
  if (!cat) throw new Error(`Team ${t + 1} is full. Start the next team.`);
  const list = eligible(s, cat);
  if (!list.length) throw new Error(`No players left in ${cat}.`);
  const n = clone(s), name = pick(list, rand);
  n.teams[t].slots[cat] = name;
  n.spin = { id, team: t, cat, name, replace: false };
  n.show = 'draw';
  return n;
}

/** Removes a team (full or not). Its players go back to the pool; later teams move up one number. */
export function deleteTeam(s, team) {
  if (!s.teams[team]) throw new Error(`There is no Team ${team + 1}.`);
  const n = clone(s);
  n.teams.splice(team, 1);
  n.spin = null;
  if (!n.teams.length) n.show = 'draw';
  return n;
}

/** New pick for one filled slot, never the same person; the old one goes back to the pool. */
export function replacePick(s, team, cat, rand, id) {
  const old = s.teams[team]?.slots[cat];
  if (!old) throw new Error('That slot has no player yet.');
  const list = eligible(s, cat, [old]);
  if (!list.length) throw new Error(`No other ${cat} player is left to draw.`);
  const n = clone(s), name = pick(list, rand);
  n.teams[team].slots[cat] = name;
  n.spin = { id, team, cat, name, replace: true };
  n.show = 'draw';
  return n;
}
