import { useState } from 'react';
import { Server, AlertTriangle } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, DraftBanner, Empty } from '../ui';

const KIND_STYLES = {
  amp: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  network: 'border-sky-500/30 bg-sky-500/10 text-sky-200',
  rf: 'border-purple-500/30 bg-purple-500/10 text-purple-200',
  iem: 'border-brand-500/30 bg-brand-500/10 text-brand-300',
  mixrack: 'border-red-500/30 bg-red-500/10 text-red-200',
};

export default function RackViewer() {
  const { profile } = useStore();
  const racks = profile.rackPack?.racks || [];
  const [rackIdx, setRackIdx] = useState(0);

  if (!racks.length) return <Empty>No rack pack data in this equipment profile.</Empty>;

  const rack = racks[Math.min(rackIdx, racks.length - 1)];
  const toCheckCount = (rack.wiring || []).filter((w) => (w.toCheck || []).length || w.reviewerNote).length;

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Rack Pack Visualizer ({profile.rackPack?.source || 'PATCHFLOW'})</h3>
          <p className="text-sm text-slate-400">Inspect physical rack units and wiring. Items marked “to check” in the draft PDF are flagged.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-ink-800 p-1">
          {racks.map((r, i) => (
            <button key={r.id} onClick={() => setRackIdx(i)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${rackIdx === i ? 'bg-ink-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
              <Server className="h-3.5 w-3.5" />{r.name} ({r.heightU}U)
            </button>
          ))}
        </div>
      </div>

      {toCheckCount > 0 && (
        <DraftBanner title="Draft — pending admin update">
          {toCheckCount} of {rack.wiring.length} wiring entries in {rack.name} have connector genders, lengths, or notes flagged “to check” in the PATCHFLOW PDF.
        </DraftBanner>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Visual Rack Front */}
        <div className="space-y-1.5 rounded-2xl border-2 border-slate-700 bg-ink-950 p-3 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase">{rack.name} · Front</span>
            <span>{rack.weightKg ? `${rack.weightKg} kg` : ''} {rack.power ? `· ${rack.power}` : ''}</span>
          </div>
          {(rack.devices || []).map((d, i) => (
            <div key={i} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${KIND_STYLES[d.kind] || 'border-white/10 bg-ink-800'}`}>
              <div>
                <div className="font-semibold">{d.model}</div>
                <div className="text-[11px] opacity-75">{d.pos} · {d.heightU}U{d.powerW ? ` · ${d.powerW}W` : ''}</div>
              </div>
              <Badge>{d.kind}</Badge>
            </div>
          ))}
          {rack.partialTotalsNote && <p className="pt-2 text-[11px] text-slate-500">{rack.partialTotalsNote}</p>}
        </div>

        {/* Wiring Table */}
        <div className="max-h-[420px] overflow-auto rounded-xl border border-white/5 bg-ink-950/60 lg:col-span-3">
          <table className="tbl">
            <thead><tr><th>#</th><th>Type</th><th>From</th><th>To</th><th>Status</th></tr></thead>
            <tbody>
              {(rack.wiring || []).map((w) => {
                const flagged = (w.toCheck || []).length > 0 || !!w.reviewerNote;
                return (
                  <tr key={w.no} className="hover:bg-white/5">
                    <td className="font-mono text-xs">{w.no}</td>
                    <td className="text-xs">{w.type}{w.qty > 1 ? ` ×${w.qty}` : ''}</td>
                    <td className="text-xs">{w.from} <span className="font-mono text-slate-400">{w.fromPort}</span></td>
                    <td className="text-xs">{w.to} {w.toPort && <span className="font-mono text-slate-400">{w.toPort}</span>}</td>
                    <td className="text-xs">
                      {flagged ? (
                        <span className="inline-flex items-center gap-1 text-amber-300" title={[...(w.toCheck || []), w.reviewerNote].filter(Boolean).join(' · ')}>
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />To check
                        </span>
                      ) : (
                        <Badge className="!text-brand-400">verified</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
