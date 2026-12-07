/* Read public Firestore docs of any ATMOS instance over REST (no SDK, no login).
   Used by the event page (picklemanage.app/events/<slug>) and by the scheduler to find an event
   on the other instances. Plain ES module: the main site copies it as-is, Vite bundles it for atmos. */

/** Firestore REST value -> plain JS value */
export function fromValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return fromFields(v.mapValue.fields);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  return null; // nullValue, and types the event page never stores
}
export function fromFields(fields) {
  const o = {};
  for (const k in fields || {}) o[k] = fromValue(fields[k]);
  return o;
}

/** inst = { projectId, apiKey }. Returns the doc's data, or null when it does not exist. Throws on other errors. */
export async function getDocRest(inst, path) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(inst.projectId)}/databases/(default)/documents/${path}?key=${encodeURIComponent(inst.apiKey)}`;
  const r = await fetch(url);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${inst.projectId}: HTTP ${r.status}`);
  return fromFields((await r.json()).fields);
}

/** Every doc of a small public collection (one page, up to 300) -> { [docId]: data }. Throws on errors. */
export async function listDocsRest(inst, coll) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(inst.projectId)}/databases/(default)/documents/${coll}?pageSize=300&key=${encodeURIComponent(inst.apiKey)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${inst.projectId}: HTTP ${r.status}`);
  const out = {};
  for (const d of (await r.json()).documents || []) out[d.name.split('/').pop()] = fromFields(d.fields);
  return out;
}

/** "VG Cup 2026!" -> "vg-cup-2026" (what an event link may contain) */
export function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

/** Days of one event gathered from every instance -> one list, by date then by when it was added. */
export function mergeDays(found) {
  const days = [];
  for (const f of found) for (const d of (f.data.days || [])) days.push({ ...d, instance: f.name });
  return days.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.addedAtMs || 0) - (b.addedAtMs || 0));
}

/** The setup to show: from the most recently updated instance doc. */
export function newest(found) {
  return found.reduce((best, f) => (!best || (f.data.updatedAtMs || 0) > (best.data.updatedAtMs || 0)) ? f : best, null);
}

/** Which day tab opens first: #day-N in the link, else today's day, else the last day before today, else Day 1. */
export function pickDay(days, today, hash) {
  const m = /^#day-(\d+)$/.exec(hash || '');
  if (m && days[m[1] - 1]) return m[1] - 1;
  const t = days.findIndex(d => d.date === today);
  if (t >= 0) return t;
  let last = 0;
  days.forEach((d, i) => { if (d.date && d.date < today) last = i; });
  return last;
}
