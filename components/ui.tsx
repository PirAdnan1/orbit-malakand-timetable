'use client';
import React, { useEffect } from 'react';
import { Icon } from './icons';
import { SearchSelect } from './bits';

export const cx = (...a: any[]) => a.filter(Boolean).join(' ');

export function Chip({ children, tone = '', title }: { children: React.ReactNode; tone?: '' | 'ok' | 'bad' | 'warn' | 'info'; title?: string }) {
  return <span title={title} className={cx('chip', tone && 'chip-' + tone)}>{children}</span>;
}
export function Btn({ children, variant = '', sm, icon, className, ...rest }: any) {
  return (
    <button type="button" className={cx('btn', variant === 'pri' && 'btn-pri', variant === 'bad' && 'btn-bad', variant === 'ghost' && 'btn-ghost', variant === 'del' && 'btn-del', sm && 'btn-sm', className)} {...rest}>
      {icon && <Icon n={icon} size={sm ? 14 : 16} />}
      {children}
    </button>
  );
}
export function PageHead({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-[26px]">{title}</h1>
        {desc && <p className="mt-0.5 text-muted">{desc}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
export function Tabs({ items, value, onChange }: { items: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="no-print mb-3.5 flex flex-wrap gap-0.5 border-b border-line" role="tablist">
      {items.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={cx('-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium', value === k ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink')}>{l}</button>
      ))}
    </div>
  );
}
export function Segmented({ items, value, onChange, label }: { items: [string, string][]; value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-line" role="group" aria-label={label}>
      {items.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={cx('px-3.5 py-2 text-[13px] font-medium', value === k ? 'bg-accent text-accent-ink' : 'bg-surface hover:bg-surface2')}>{l}</button>
      ))}
    </div>
  );
}
export function Modal({ title, children, onClose, wide, footer }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean; footer?: React.ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', f); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="no-print fixed inset-0 z-50 grid place-items-center bg-black/55 p-3 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('flex max-h-[92vh] w-full flex-col rounded-xl bg-surface shadow-card', wide ? 'max-w-3xl' : 'max-w-md')}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button className="rounded-md p-2 text-muted hover:bg-surface2 hover:text-ink" onClick={onClose} aria-label="Close"><Icon n="x" /></button>
        </div>
        <div className="overflow-auto px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>
  );
}
export function Confirm({ title, children, ok = 'Confirm', danger, onOk, onClose, busy }: { title: string; children: React.ReactNode; ok?: string; danger?: boolean; onOk: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant={danger ? 'bad' : 'pri'} disabled={busy} onClick={onOk}>{ok}</Btn></>}>
      <div className="text-sm">{children}</div>
    </Modal>
  );
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="label">{label}{children}{hint && <span className="text-xs font-normal text-muted">{hint}</span>}</label>;
}
export function Checks({ options, value, onChange }: { options: [string, string][]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 font-normal">
      {options.map(([k, l]) => (
        <label key={k} className="flex items-center gap-2 text-sm font-normal">
          <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={value.includes(k)} onChange={(e) => onChange(e.target.checked ? [...value, k] : value.filter((x) => x !== k))} />{l}
        </label>
      ))}
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) { return <div className="p-6 text-center text-sm text-muted">{children}</div>; }

/** Table on wide screens, stacked cards on phones. Row actions are always visible. */
export type Col<T> = { key: string; label: string; render: (r: T) => React.ReactNode; num?: boolean; primary?: boolean; hideOnCard?: boolean };
export function DataList<T>({ rows, cols, actions, rowKey, empty }: { rows: T[]; cols: Col<T>[]; actions?: (r: T) => React.ReactNode; rowKey: (r: T) => string; empty?: string }) {
  if (!rows.length) return <Empty>{empty || 'Nothing here yet.'}</Empty>;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="tbl">
          <thead><tr>{cols.map((c) => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}{actions && <th className="text-right">Actions</th>}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={rowKey(r)}>
              {cols.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.render(r)}</td>)}
              {actions && <td><div className="flex flex-wrap justify-end gap-1.5">{actions(r)}</div></td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="divide-y divide-line md:hidden">
        {rows.map((r) => {
          const p = cols.find((c) => c.primary) || cols[0];
          return (
            <div key={rowKey(r)} className="space-y-2 p-3.5">
              <div className="font-semibold">{p.render(r)}</div>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[13px]">
                {cols.filter((c) => c !== p && !c.hideOnCard).map((c) => (<React.Fragment key={c.key}><dt className="text-muted">{c.label}</dt><dd className="min-w-0 break-words">{c.render(r)}</dd></React.Fragment>))}
              </dl>
              {actions && <div className="flex flex-wrap gap-2 pt-1">{actions(r)}</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}
export const EditBtn = ({ onClick, label = 'Edit' }: { onClick: () => void; label?: string }) => <Btn sm icon="edit" onClick={onClick} aria-label={label}>{label}</Btn>;
export const DelBtn = ({ onClick, label = 'Delete' }: { onClick: () => void; label?: string }) => <Btn sm variant="del" icon="trash" onClick={onClick} aria-label={label}>{label}</Btn>;

/* ---------- generic form dialog: fields -> state -> action ---------- */
export type FieldDef = { id: string; label: string; type?: 'text' | 'number' | 'select' | 'checks' | 'time' | 'area'; options?: [any, string][]; hint?: string; wide?: boolean; search?: boolean; show?: (v: any) => boolean };
export function FormDialog({ title, fields, init, onSave, onClose, ok = 'Save', note }: { title: string; fields: FieldDef[]; init: any; onSave: (v: any) => Promise<string | null | void>; onClose: () => void; ok?: string; note?: React.ReactNode }) {
  const [v, setV] = React.useState<any>(init);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const set = (k: string, x: any) => setV((o: any) => ({ ...o, [k]: x }));
  async function submit(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true); setErr('');
    const m = await onSave(v); setBusy(false);
    if (m) setErr(m); else onClose();
  }
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="pri" disabled={busy} onClick={() => submit()}>{busy ? 'Saving…' : ok}</Btn></>}>
      <form onSubmit={submit} className="grid gap-3.5 sm:grid-cols-2">
        {note && <div className="text-sm text-muted sm:col-span-2">{note}</div>}
        {fields.filter((f) => !f.show || f.show(v)).map((f) => {
          const span = f.type === 'checks' || f.type === 'area' || f.wide ? 'sm:col-span-2' : '';
          return (
            <div key={f.id} className={span}>
              {f.type === 'checks' ? (
                <div className="label">{f.label}<Checks options={f.options as any} value={v[f.id] || []} onChange={(x) => set(f.id, x)} /></div>
              ) : f.type === 'area' ? (
                <Field label={f.label} hint={f.hint}><textarea className="field min-h-[140px] font-mono text-sm" value={v[f.id] ?? ''} onChange={(e) => set(f.id, e.target.value)} /></Field>
              ) : f.type === 'select' ? (
                <Field label={f.label} hint={f.hint}>{f.search || (f.options || []).length >= 8
                  ? <SearchSelect block label={f.label} value={String(v[f.id] ?? '')} onChange={(x) => set(f.id, x)} options={(f.options || []).map(([k, l]) => [String(k), l] as [string, string])} />
                  : <select className="field" value={v[f.id] ?? ''} onChange={(e) => set(f.id, e.target.value)}>{(f.options || []).map(([k, l]) => <option key={String(k)} value={k}>{l}</option>)}</select>}</Field>
              ) : (
                <Field label={f.label} hint={f.hint}><input className="field" type={f.type === 'number' ? 'number' : f.type === 'time' ? 'time' : 'text'} value={v[f.id] ?? ''} onChange={(e) => set(f.id, f.type === 'number' ? (e.target.value === '' ? '' : +e.target.value) : e.target.value)} /></Field>
              )}
            </div>
          );
        })}
        {err && <p role="alert" className="text-sm text-bad sm:col-span-2">{err}</p>}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
