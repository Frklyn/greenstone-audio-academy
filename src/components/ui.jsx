import { AlertTriangle, Info, FileWarning } from 'lucide-react';
import { Waves, SlidersHorizontal, Cable, Radio, Drum, Network, Music, ShieldAlert, BookOpen, Power, Wrench, Ear, Mic, Speaker } from 'lucide-react';

export const ICONS = { Waves, SlidersHorizontal, Cable, Radio, Drum, Network, Music, ShieldAlert, BookOpen, Power, Wrench, Ear, Mic, Speaker };

export function DraftBanner({ children, title = 'Draft — pending admin update' }) {
  return (
    <div className="flex gap-3 rounded-none border border-amber-400/50 bg-amber-500/10 p-4 text-sm text-amber-200">
      <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em]">{title}</div>
        {children && <div className="mt-1 text-amber-200/80">{children}</div>}
      </div>
    </div>
  );
}

export function Note({ children, tone = 'info' }) {
  const styles = {
    info: 'border-white/20 bg-[#121212] text-neutral-200',
    warn: 'border-amber-400/50 bg-amber-500/10 text-amber-200',
    ok: 'border-white bg-white text-black',
  };
  const Icon = tone === 'warn' ? AlertTriangle : Info;
  return (
    <div className={`flex gap-3 rounded-none border p-4 text-sm ${styles[tone]}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function Badge({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-none border border-white/20 bg-[#121212] px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-300 ${className}`}>
      {children}
    </span>
  );
}

export function ColorChip({ legend, color, className = '' }) {
  const hex = legend?.[color]?.hex || '#737373';
  return <span title={legend?.[color]?.label} className={`inline-block h-3 w-3 shrink-0 rounded-none border border-white/20 ${className}`} style={{ background: hex }} />;
}

export function Empty({ children }) {
  return <div className="rounded-none border border-dashed border-white/20 bg-[#0a0a0a] p-8 text-center text-sm text-neutral-400">{children}</div>;
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-0 overflow-x-auto border-b border-white/15 bg-black">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-[11px] font-medium uppercase tracking-[0.2em] transition ${
            value === t.id ? 'border-white text-white' : 'border-transparent text-neutral-500 hover:text-white'
          }`}
        >
          {t.icon && <t.icon className="h-3.5 w-3.5" />}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function pctColor(p) {
  if (p === null || p === undefined) return 'bg-[#1c1c1c] text-neutral-500';
  if (p >= 0.8) return 'bg-white text-black';
  if (p >= 0.6) return 'bg-amber-400/85 text-black';
  return 'bg-red-500/80 text-white';
}
