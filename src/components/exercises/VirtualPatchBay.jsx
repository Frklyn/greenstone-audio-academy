import { useMemo, useState } from 'react';
import { Cable, CheckCircle2, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { ColorChip, Empty, Note, Badge } from '../ui';

export default function VirtualPatchBay() {
  const store = useStore();
  const { profile } = store;
  const legend = profile.channelList?.colorLegend || {};

  // Pick up to 6 distinct MixRack channels from the active profile
  const items = useMemo(() => {
    const mixrack = (profile.channelList?.inputs || []).filter(
      (i) => /^mixrack$/i.test(i.device) && i.name && i.name !== '-' && !/^\d+$/.test(i.name),
    );
    const preferred = ['Kick', 'Snare', 'Bass', 'Vox 1', 'KEREN', 'HS', 'PIANO', 'Keys'];
    const picked = [];
    preferred.forEach((n) => {
      const found = mixrack.find((i) => i.name.toLowerCase() === n.toLowerCase());
      if (found && !picked.some((p) => p.ch === found.ch)) picked.push(found);
    });
    for (const row of mixrack) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.ch === row.ch)) picked.push(row);
    }
    return picked.slice(0, 6);
  }, [profile]);

  const socketsShuffled = useMemo(() => [...items].sort((a, b) => (a.sockets[0] * 17 % 29) - (b.sockets[0] * 17 % 29)), [items]);

  const [selectedSource, setSelectedSource] = useState(null);
  const [patches, setPatches] = useState({}); // channelCh -> socketKey
  const [checked, setChecked] = useState(false);

  if (!items.length) return <Empty>No MixRack inputs in this equipment profile to patch.</Empty>;

  const sockKey = (i) => `${i.device} ${(i.sockets || []).join('&')}`;

  const assign = (ch, key) => {
    setPatches((prev) => ({ ...prev, [ch]: key }));
    setSelectedSource(null);
    setChecked(false);
  };

  const correctCount = items.filter((i) => patches[i.ch] === sockKey(i)).length;
  const allCorrect = correctCount === items.length;

  const verify = () => {
    setChecked(true);
    store.recordExercise('patchBay', correctCount / items.length);
  };

  const reset = () => { setPatches({}); setSelectedSource(null); setChecked(false); };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Virtual Patch Bay — {profile.mixrack || 'MixRack'} → {profile.console || 'Console'}</h3>
          <p className="text-sm text-slate-400">
            Drag a MixRack socket onto its console channel (or click a socket, then click a channel). Validated against the active channel list.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Clear</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Verify Patch</button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left: MixRack Sockets */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">1. {profile.mixrack || 'MixRack'} Stage Sockets</div>
          {socketsShuffled.map((item) => {
            const key = sockKey(item);
            const usedBy = Object.entries(patches).find(([, v]) => v === key)?.[0];
            const isSel = selectedSource === key;
            return (
              <div
                key={key}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', key)}
                onClick={() => setSelectedSource(isSel ? null : key)}
                className={`flex cursor-grab items-center justify-between rounded-xl border p-3 transition ${
                  isSel ? 'border-brand-400 bg-brand-500/15' : usedBy ? 'border-white/5 bg-ink-950/40 opacity-60' : 'border-white/10 bg-ink-800 hover:border-brand-500/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Cable className="h-4 w-4 text-brand-400" />
                  <span className="font-mono text-sm font-semibold">{key}</span>
                  <Badge>{item.mode}</Badge>
                </div>
                <span className="text-xs text-slate-400">{usedBy ? `Patched → Ch ${usedBy}` : 'Drag or click'}</span>
              </div>
            );
          })}
        </div>

        {/* Right: Console Channels */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">2. {profile.console || 'Console'} Channels</div>
          {items.map((item) => {
            const assigned = patches[item.ch];
            const ok = checked && assigned === sockKey(item);
            const bad = checked && assigned !== sockKey(item);
            return (
              <div
                key={item.ch}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const k = e.dataTransfer.getData('text/plain'); if (k) assign(item.ch, k); }}
                onClick={() => { if (selectedSource) assign(item.ch, selectedSource); }}
                className={`flex items-center justify-between rounded-xl border p-3 transition ${
                  ok ? 'border-brand-500/60 bg-brand-500/10' : bad ? 'border-red-500/50 bg-red-500/10' : selectedSource ? 'cursor-pointer border-brand-500/40 bg-ink-800' : 'border-white/10 bg-ink-800/70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ColorChip legend={legend} color={item.color} />
                  <span className="font-mono text-xs text-slate-400">Ch {item.ch}</span>
                  <span className="font-semibold">{item.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {assigned ? (
                    <Badge className={ok ? '!border-brand-500/50 !text-brand-400' : bad ? '!border-red-500/50 !text-red-300' : ''}>{assigned}</Badge>
                  ) : (
                    <span className="text-xs text-slate-500">Drop socket here</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {checked && (
        <Note tone={allCorrect ? 'ok' : 'warn'}>
          {allCorrect
            ? `All ${items.length} channels patched accurately!`
            : `${correctCount}/${items.length} correct. Check the Inputs table in the Reference tab — remember channel numbers and MixRack sockets don't always match (e.g. vocals).`}
        </Note>
      )}
    </div>
  );
}
