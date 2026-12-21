import { useMemo, useState } from 'react';
import { Zap, CheckCircle2, Search } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, ColorChip, Empty, Note } from '../ui';

export default function ConsoleSurfaceDiagram() {
  const store = useStore();
  const { profile } = store;
  const inputs = profile.channelList?.inputs || [];
  const legend = profile.channelList?.colorLegend || {};
  const [bank, setBank] = useState(0);
  const [selected, setSelected] = useState(inputs[0] || null);
  const [query, setQuery] = useState('');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [solved, setSolved] = useState({});

  const challenges = useMemo(() => {
    const picks = [];
    const byName = (n) => inputs.find((i) => i.name?.toLowerCase() === n.toLowerCase());
    if (byName('Kick')) picks.push({ ch: byName('Kick').ch, prompt: `Find Kick on the console surface (hint: red drums bank).` });
    if (byName('Vox 1')) picks.push({ ch: byName('Vox 1').ch, prompt: `Select Vox 1 and check whether it uses +48V phantom power.` });
    if (byName('KEREN')) picks.push({ ch: byName('KEREN').ch, prompt: `Locate KEREN's wireless mic channel strip.` });
    if (byName('Click')) picks.push({ ch: byName('Click').ch, prompt: `Find the Click channel arriving via Dante (IO Port 1).` });
    if (!picks.length && inputs.length) picks.push({ ch: inputs[0].ch, prompt: `Select ${inputs[0].name} on Channel ${inputs[0].ch}.` });
    return picks;
  }, [inputs]);

  if (!inputs.length) return <Empty>No input channels in this equipment profile to display on the surface.</Empty>;

  const filtered = query
    ? inputs.filter((i) => `${i.ch} ${i.name} ${i.device} ${i.type || ''}`.toLowerCase().includes(query.toLowerCase()))
    : inputs;

  const pageSize = 12;
  const totalBanks = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safeBank = Math.min(bank, totalBanks - 1);
  const visible = filtered.slice(safeBank * pageSize, safeBank * pageSize + pageSize);

  const activeChallenge = challenges[challengeIdx];
  const handleSelect = (chObj) => {
    setSelected(chObj);
    if (activeChallenge && chObj.ch === activeChallenge.ch) {
      const next = { ...solved, [activeChallenge.ch]: true };
      setSolved(next);
      if (Object.keys(next).length >= challenges.length) store.recordExercise('surfaceMap', 1);
    }
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Interactive Console Surface — {profile.console || profile.shortName}</h3>
          <p className="text-sm text-slate-400">
            Click any channel strip to inspect its MixRack / Surface / Dante socket, signal type, and +48V phantom status.
          </p>
        </div>
        <div className="relative w-full sm:w-56">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input className="input !py-1.5 pl-8" placeholder="Find channel or name…" value={query} onChange={(e) => { setQuery(e.target.value); setBank(0); }} />
        </div>
      </div>

      {activeChallenge && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-500/30 bg-brand-500/10 p-3 text-sm">
          <div className="flex items-center gap-2">
            {solved[activeChallenge.ch] ? <CheckCircle2 className="h-4 w-4 text-brand-400" /> : <Badge>Task {challengeIdx + 1}/{challenges.length}</Badge>}
            <span className="text-slate-100">{activeChallenge.prompt}</span>
          </div>
          <div className="flex gap-1">
            {challenges.map((c, idx) => (
              <button key={c.ch} onClick={() => setChallengeIdx(idx)}
                className={`h-6 w-6 rounded-md text-xs font-semibold ${idx === challengeIdx ? 'bg-brand-500 text-ink-950' : solved[c.ch] ? 'bg-brand-500/30 text-brand-300' : 'bg-ink-800 text-slate-400'}`}>
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bank switcher */}
      <div className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: totalBanks }, (_, i) => {
          const slice = filtered.slice(i * pageSize, i * pageSize + pageSize);
          const label = slice.length ? `Ch ${slice[0].ch}–${slice[slice.length - 1].ch}` : `Bank ${i + 1}`;
          return (
            <button key={i} onClick={() => setBank(i)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${safeBank === i ? 'bg-brand-500 text-ink-950' : 'bg-ink-800 text-slate-400 hover:text-slate-200'}`}>
              {label}
            </button>
          );
        })}
      </div>

      {/* Console fader bank */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12">
        {visible.map((ch) => {
          const hex = legend[ch.color]?.hex || '#64748b';
          const isSel = selected?.ch === ch.ch;
          return (
            <button key={ch.ch} onClick={() => handleSelect(ch)}
              className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${isSel ? 'border-brand-400 bg-ink-700 ring-1 ring-brand-400' : 'border-white/5 bg-ink-950/80 hover:border-white/20'}`}>
              <div className="w-full rounded-md px-1 py-1 text-[11px] font-bold text-ink-950 truncate" style={{ backgroundColor: hex }}>
                {ch.name}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">Ch {ch.ch}</div>
              <div className="my-2 flex h-16 w-2.5 flex-col justify-end rounded-full bg-ink-800 p-0.5">
                <div className="h-9 w-full rounded-full bg-slate-500/60" />
              </div>
              <div className="flex items-center gap-1 text-[10px]">
                {ch.phantom ? <span className="flex items-center text-red-400 font-semibold"><Zap className="h-3 w-3" />48V</span> : <span className="text-slate-600">—</span>}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected channel inspector */}
      {selected && (
        <div className="grid gap-4 rounded-xl border border-white/10 bg-ink-950/70 p-4 md:grid-cols-3">
          <div>
            <div className="text-xs uppercase text-slate-500">Selected Strip</div>
            <div className="mt-1 flex items-center gap-2 text-lg font-bold">
              <ColorChip legend={legend} color={selected.color} className="h-4 w-4" />
              Ch {selected.ch} · {selected.name}
            </div>
            <div className="mt-1 text-xs text-slate-400">{legend[selected.color]?.label || selected.color}</div>
          </div>
          <div className="space-y-1 text-sm">
            <div><span className="text-slate-500">Rack / Device:</span> <span className="font-medium text-slate-100">{selected.device}</span></div>
            <div><span className="text-slate-500">Socket(s):</span> <span className="font-mono text-brand-400">{(selected.sockets || []).join(' & ')}</span> ({selected.mode})</div>
            <div><span className="text-slate-500">Signal Type:</span> <span className="text-slate-200">{selected.type || 'Not specified'}</span></div>
          </div>
          <div className="text-sm">
            <div className="text-xs uppercase text-slate-500">Phantom Power (+48V)</div>
            <div className={`mt-1 font-semibold ${selected.phantom ? 'text-red-400' : 'text-slate-300'}`}>
              {selected.phantom ? 'ON (Required)' : 'OFF (Not required)'}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {selected.phantom
                ? 'Active DI or condenser mic — requires +48V from the preamp.'
                : /wireless/i.test(selected.type || '')
                  ? 'Wireless receiver outputs are self-powered line level — do not enable +48V.'
                  : /dante/i.test(selected.type || '')
                    ? 'Digital Dante stream over Ethernet — phantom power does not apply.'
                    : 'Dynamic mic or line-level source — phantom stays off.'}
            </p>
          </div>
        </div>
      )}

      {profile.mixrack && (
        <Note tone="info">
          Remember: the <strong>{profile.console}</strong> surface is the control desk at FOH, while the <strong>{profile.mixrack}</strong> MixRack in the rack holds the preamps and DSP. Console channel numbers do not always match MixRack socket numbers!
        </Note>
      )}
    </div>
  );
}
