'use client';
import React from 'react';
import { cx } from './ui';
export const Bar = ({ v, tone = '', w }: { v: number; tone?: string; w?: number }) => (
  <div className={cx('bar', tone)} style={w ? { width: w } : undefined}><i style={{ width: Math.min(100, Math.max(0, v)) + '%' }} /></div>
);
export const barTone = (u: number) => (u > 100 ? 'bad' : u > 90 ? 'warn' : u < 50 ? 'info' : '');
export const Card = ({ children, className, flat }: { children: React.ReactNode; className?: string; flat?: boolean }) => <div className={cx(flat ? 'card-flat' : 'card', className)}>{children}</div>;
export const statusTone = (s: string) => (s === 'Published' ? 'ok' : s === 'Draft' ? '' : 'info') as any;
export const Dots = ({ n }: { n: number }) => <span aria-label={n + ' of 3'}>{'●'.repeat(n)}{'○'.repeat(3 - n)}</span>;
export const SubChip = ({ s }: { s: any }) => <span className="chip" style={{ background: `hsl(${s.hue} var(--cs) var(--cl))` }}>{s.name}</span>;
/** Dropdown with type-to-search. Used automatically for 8+ options, or when `search` is set (teachers, classes, sections). */
export function Select({ value, onChange, options, label, className, search, block }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string; className?: string; search?: boolean; block?: boolean }) {
  if (!(search || options.length >= 8)) return (
    <select aria-label={label} className={cx('field', block ? '' : '!w-auto', className)} value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
  );
  return <SearchSelect value={value} onChange={onChange} options={options} label={label} className={className} block={block} />;
}
export function SearchSelect({ value, onChange, options, label, className, block, disabled }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string; className?: string; block?: boolean; disabled?: boolean }) {
  const [open, setOpen] = React.useState(false); const [q, setQ] = React.useState(''); const [act, setAct] = React.useState(0);
  const [pos, setPos] = React.useState<{ l: number; w: number; t?: number; b?: number }>({ l: 0, w: 200 });
  const ref = React.useRef<HTMLInputElement>(null); const box = React.useRef<HTMLDivElement>(null);
  const cur = options.find(([k]) => String(k) === String(value));
  const list = options.filter(([, l]) => !q.trim() || l.toLowerCase().includes(q.trim().toLowerCase()));
  const place = () => { const r = ref.current!.getBoundingClientRect(), below = window.innerHeight - r.bottom; setPos({ l: r.left, w: Math.max(r.width, 220), ...(below < 240 && r.top > below ? { b: window.innerHeight - r.top + 2 } : { t: r.bottom + 2 }) }); };
  const show = () => { if (disabled) return; place(); setQ(''); setAct(Math.max(0, options.findIndex(([k]) => String(k) === String(value)))); setOpen(true); };
  const pick = (k: string) => { setOpen(false); if (String(k) !== String(value)) onChange(k); };
  React.useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e.type === 'scroll' && (e.target as HTMLElement)?.closest?.('[data-sslist]')) return; setOpen(false); };
    window.addEventListener('scroll', close, true); window.addEventListener('resize', close);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [open]);
  React.useEffect(() => { if (open) { const el = document.querySelector('[data-sslist] [data-act="1"]'); el?.scrollIntoView({ block: 'nearest' }); } }, [act, open, q]);
  return (
    <div ref={box} className={cx('relative', block ? 'block w-full' : 'inline-block min-w-[160px] max-w-full')}>
      <input ref={ref} role="combobox" aria-expanded={open} aria-label={label + ' (type to search)'} autoComplete="off" spellCheck={false} disabled={disabled}
        className={cx('field cursor-pointer !pr-8', block ? '' : '', className)} placeholder="Type to search"
        value={open ? q : cur ? cur[1] : ''} onFocus={(e) => { show(); e.currentTarget.select(); }} onClick={() => { if (!open) show(); }}
        onChange={(e) => { if (!open) show(); setQ(e.target.value); setAct(0); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) show(); else setAct((a) => Math.max(0, Math.min(list.length - 1, a + (e.key === 'ArrowDown' ? 1 : -1)))); }
          else if (e.key === 'Enter') { if (open) { e.preventDefault(); if (list[act]) pick(list[act][0]); } }
          else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); }
        }} />
      <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"><path d="M6 9l6 6 6-6" /></svg>
      {open && (
        <div data-sslist role="listbox" style={{ position: 'fixed', left: pos.l, width: pos.w, top: pos.t, bottom: pos.b }} className="z-[300] max-h-64 overflow-auto rounded-lg border border-line bg-surface p-1 shadow-card">
          {list.length ? list.map(([k, l], i) => (
            <div key={k} role="option" aria-selected={String(k) === String(value)} data-act={i === act ? '1' : undefined} onMouseDown={(e) => { e.preventDefault(); pick(k); }} onMouseEnter={() => setAct(i)}
              className={cx('cursor-pointer rounded px-2.5 py-1.5 text-[13.5px]', i === act && 'bg-surface2', String(k) === String(value) && 'font-bold')}>{l}</div>
          )) : <div className="px-2.5 py-1.5 text-sm text-muted">No match</div>}
        </div>
      )}
    </div>
  );
}
