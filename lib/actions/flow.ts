/* eslint-disable */
import * as E from '@/lib/engine';
import * as H from '@/lib/helpers';
import { fail } from './tt';
const { SEC, SUB, secLabel, ents, ukName } = E as any;

export const flowActions: Record<string, (S: any, p: any, user: any) => any> = {
  'gen.run': (S, p, u) => {
    const uk = E.gUK(p.scope, p.wing);
    if (!E.UKS.includes(uk)) fail('Choose a section to generate.');
    const ids = E.secsOf(uk).filter((s: any) => (p.ids || []).includes(s.id)).map((s: any) => s.id);
    if (!ids.length) fail('Select at least one section.');
    const t0 = Date.now(), mode = p.mode; const res: any = { mode, nsec: ids.length };
    if (S.status[uk] === 'Approved' || S.status[uk] === 'Published') { if (!p.confirm) fail('CONFIRM'); S.status[uk] = 'Under Review'; }
    if (mode === 'opt') {
      const r = E.optimize(ids, 3000); Object.assign(res, { before: r.before, after: r.after, moves: r.moves });
      E.notify('ok', 'Timetable optimized', `${ukName(uk)} timetable improved from ${r.before} to ${r.after}.`);
    } else {
      const r = E.solve(ids); res.placed = r.placed;
      if (r.failed.length) {
        const seen: any = {}; res.failed = r.failed.filter((x: any) => { const k = x.sec + x.r.sub; return seen[k] ? false : (seen[k] = 1); }).map((x: any) => ({ sec: secLabel(SEC(x.sec)), sub: SUB(x.r.sub).name, why: E.why(x.sec, x.r) }));
        res.unplaced = r.failed.length; S.status[uk] = 'Draft';
        E.notify('clash', 'Generation incomplete', `${r.failed.length} periods could not be placed for ${ukName(uk)}.`);
      } else { S.status[uk] = 'Generated'; E.notify('ok', 'Timetable generated', `${ukName(uk)} timetable generated for ${ids.length} sections.`); }
    }
    res.ms = Date.now() - t0;
    const v = E.validateAll(); res.hard = v.hard.length; res.soft = v.soft.length;
    E.snapshot(uk, mode === 'opt' ? 'Optimized' : mode === 'regen' ? 'Regenerated sections' : 'Complete generation', u.name);
    S.changes.unshift({ at: E.now(), by: u.name, msg: `${ukName(uk)} timetable ${mode === 'opt' ? 'optimized' : 'generated'}.` });
    return { result: res };
  },
  'approval.advance': (S, p, u) => {
    const uk = p.uk; if (!S.status[uk]) fail('Unknown timetable.');
    const st = S.status[uk], nx = ({ Generated: 'Under Review', 'Under Review': 'Approved', Approved: 'Published', Published: 'Archived' } as any)[st];
    if (!nx) fail('This timetable cannot move forward from ' + st + '.');
    const V = E.validateAll();
    if ((nx === 'Approved' || nx === 'Published') && (H.hardIn(V, uk) || H.completion(uk) < 100)) fail('A timetable with hard conflicts or missing periods cannot be approved.');
    S.status[uk] = nx;
    if (nx === 'Published') { S.pubAt[uk] = E.now(); E.notify('ok', 'New timetable published', `The ${ukName(uk)} timetable is now live. Check your schedule.`); }
    E.snapshot(uk, nx, u.name);
    S.changes.unshift({ at: E.now(), by: u.name, msg: `${ukName(uk)} timetable set to ${nx}.` });
    return { msg: `${ukName(uk)} timetable is now ${nx}.` };
  },
  'version.compare': (S, p) => {
    const v = S.versions.find((x: any) => x.id === +p.id); if (!v) fail('Version not found.');
    const d = JSON.parse(v.data); let n = 0;
    const rows = Object.keys(d).filter((id) => SEC(id)).map((id) => {
      let c = 0;
      d[id].forEach((r: any[], di: number) => r.forEach((e: any, pp: number) => {
        const f = S.tt[id] && S.tt[id][di][pp];
        if (JSON.stringify(ents(e).map((x: any) => [x.sub, x.t, x.room])) !== JSON.stringify(ents(f).map((x: any) => [x.sub, x.t, x.room]))) c++;
      }));
      n += c; return { sec: secLabel(SEC(id)), changed: c };
    });
    return { compare: { id: v.id, total: n, rows } };
  },
  'version.restore': (S, p, u) => {
    const v = S.versions.find((x: any) => x.id === +p.id); if (!v) fail('Version not found.');
    E.snapshot(v.uk, 'Before restore of v' + v.id, u.name);
    const d = JSON.parse(v.data); for (const id in d) if (S.tt[id]) S.tt[id] = d[id];
    S.status[v.uk] = 'Under Review';
    E.snapshot(v.uk, 'Restored v' + v.id, u.name);
    E.notify('change', 'Timetable restored', 'Version ' + v.id + ' was restored for ' + ukName(v.uk) + '.');
    return { msg: `Version ${v.id} restored.` };
  },
};
