import { withState, publicState } from '@/lib/state';
import type { Session } from '@/lib/auth';
import { ttActions, ActionError } from './tt';
import { crudActions } from './crud';
import { flowActions } from './flow';

const ALL: Record<string, (S: any, p: any, user: any) => any> = { ...ttActions, ...crudActions, ...flowActions };
const COORD = new Set(['tt.move', 'tt.set', 'tt.addpar', 'tt.rmpar', 'tt.lock', 'tt.locksec', 'tt.clear', 'tt.fill', 'tt.autofill', 'tt.restore', 'tt.suggest', 'clash.alts', 'clash.auto']);
const READ_ONLY = new Set(['tt.suggest', 'clash.alts', 'version.compare']);
const MGMT = new Set(['approval.advance', 'version.compare', 'version.restore']);

function allowed(type: string, p: any, me: Session) {
  if (me.role === 'admin') return true;
  if (me.role === 'coord') {
    if (!COORD.has(type)) return false;
    const secs = type === 'tt.restore' ? Object.keys(p.snaps || {}) : type === 'tt.fill' ? [] : type === 'tt.autofill' ? (p.secs || []) : type === 'clash.alts' || type === 'clash.auto' ? null : [p.sec];
    if (secs && me.coordSections.length && !secs.every((s: string) => me.coordSections.includes(s))) return false;
    return true;
  }
  if (me.role === 'mgmt') return MGMT.has(type) && type !== 'version.restore';
  return false;
}

export async function runAction(type: string, p: any, me: Session) {
  const fn = ALL[type];
  if (!fn) return { status: 400, body: { ok: false, error: 'Unknown action.' } };
  if (!allowed(type, p || {}, me)) return { status: 403, body: { ok: false, error: 'Your role cannot do this.' } };
  try {
    let out: any;
    const user = { name: me.name, role: me.role };
    const r = await withState(async (S) => {
      // coordinators may only touch their own sections when filling a requirement
      if (me.role === 'coord' && type === 'tt.fill') { const q = S.reqs.find((x: any) => x.id === p.req); if (!q || (me.coordSections.length && !me.coordSections.includes(q.sec))) throw new ActionError('Your role cannot do this.'); }
      out = await fn(S, p || {}, user);
    }, { save: !READ_ONLY.has(type) });
    // crud actions write straight to the database, so reload for the response
    // timetable actions already hold the saved state in memory, so only crud/flow actions need a reload
    const fresh = READ_ONLY.has(type) || type in ttActions ? r.S : (await withState(() => null, { save: false })).S;
    return { status: 200, body: { ok: true, ...(out || {}), state: publicState(fresh) } };
  } catch (e: any) {
    if (e instanceof ActionError) return { status: 422, body: { ok: false, error: e.message } };
    console.error('[action]', type, e);
    return { status: 500, body: { ok: false, error: 'Something went wrong on the server.' } };
  }
}
