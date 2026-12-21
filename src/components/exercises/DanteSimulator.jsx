import { useMemo, useState } from 'react';
import { Network, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const DEFAULT_DEVICES = [
  { id: 'cdm64', name: 'dLive CDM64 (IO Port 1)', rate: 48, latencyMs: 1.0, leader: true },
  { id: 'ableton', name: 'Ableton Tracks Rig', rate: 48, latencyMs: 1.0, leader: false },
  { id: 'rec', name: 'Multitrack Recorder (DVS)', rate: 96, latencyMs: 0.25, leader: true },
];

export default function DanteSimulator() {
  const store = useStore();
  const { profile } = store;

  // Build TX/RX pairs from active profile's Dante inputs
  const danteInputs = useMemo(() => {
    const list = (profile.channelList?.inputs || []).filter((i) => /io port|dante/i.test(`${i.device} ${i.type || ''}`));
    const wanted = ['TPerc L', 'TPad L', 'Click', 'Cues', 'T Bass'];
    const picked = wanted.map((n) => list.find((i) => i.name?.toLowerCase() === n.toLowerCase())).filter(Boolean);
    return picked.length ? picked : list.slice(0, 5);
  }, [profile]);

  const [devices, setDevices] = useState(DEFAULT_DEVICES);
  const [hops, setHops] = useState(2);
  const [subs, setSubs] = useState({}); // rxName -> txSocket
  const [checked, setChecked] = useState(false);

  const toggleSub = (rxName, txSock) => {
    setSubs((s) => ({ ...s, [rxName]: s[rxName] === txSock ? null : txSock }));
    setChecked(false);
  };

  const updateDevice = (id, patch) => {
    setDevices((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    setChecked(false);
  };

  const leaders = devices.filter((d) => d.leader);
  const ratesMatch = new Set(devices.map((d) => d.rate)).size === 1;
  const minLatency = hops >= 3 ? 2.0 : hops === 2 ? 1.0 : 0.5;
  const latencyOk = devices.every((d) => d.latencyMs >= minLatency);
  const networkHealthy = leaders.length === 1 && ratesMatch && latencyOk;

  const subsCorrect = danteInputs.every((i) => subs[i.name] === i.sockets[0]);
  const allOk = networkHealthy && subsCorrect;

  const verify = () => {
    setChecked(true);
    const score = ((leaders.length === 1 ? 1 : 0) + (ratesMatch ? 1 : 0) + (latencyOk ? 1 : 0) + (subsCorrect ? 1 : 0)) / 4;
    store.recordExercise('dante', score);
  };

  const reset = () => { setDevices(DEFAULT_DEVICES); setHops(2); setSubs({}); setChecked(false); };

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Dante Network Simulator</h3>
          <p className="text-sm text-slate-400">
            1) Fix the clocking, sample rate, and latency settings across devices. 2) Subscribe each console channel to its matching IO Port 1 transmitter.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Reset</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Validate Network</button>
        </div>
      </div>

      {/* Clocking & Latency panel */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-ink-950/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold"><Network className="h-4 w-4 text-brand-400" />Clocking & Switch Topology</div>
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Switch hops:
            <select className="input !w-24 !py-1" value={hops} onChange={(e) => setHops(Number(e.target.value))}>
              <option value={1}>1 hop</option>
              <option value={2}>2 hops</option>
              <option value={3}>3+ hops</option>
            </select>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {devices.map((d) => (
            <div key={d.id} className="rounded-xl border border-white/10 bg-ink-800 p-3 space-y-2">
              <div className="font-semibold text-sm">{d.name}</div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Clock Leader</span>
                <input type="checkbox" checked={d.leader} onChange={(e) => updateDevice(d.id, { leader: e.target.checked })} className="h-4 w-4 accent-brand-500" />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Sample Rate</span>
                <select className="input !w-24 !py-1" value={d.rate} onChange={(e) => updateDevice(d.id, { rate: Number(e.target.value) })}>
                  <option value={48}>48 kHz</option>
                  <option value={96}>96 kHz</option>
                </select>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Latency</span>
                <select className="input !w-24 !py-1" value={d.latencyMs} onChange={(e) => updateDevice(d.id, { latencyMs: Number(e.target.value) })}>
                  {[0.25, 0.5, 1.0, 2.0, 5.0].map((ms) => <option key={ms} value={ms}>{ms} ms</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Badge className={leaders.length === 1 ? '!text-brand-400' : '!text-red-300'}>
            {leaders.length === 1 ? 'Clock leader: 1 (OK)' : `Clock leaders: ${leaders.length} (must be 1)`}
          </Badge>
          <Badge className={ratesMatch ? '!text-brand-400' : '!text-red-300'}>
            {ratesMatch ? 'Sample rates matched' : 'Sample rate mismatch'}
          </Badge>
          <Badge className={latencyOk ? '!text-brand-400' : '!text-amber-300'}>
            {latencyOk ? `Latency ≥ ${minLatency} ms (OK for ${hops} hops)` : `Need ≥ ${minLatency} ms for ${hops} switch hops`}
          </Badge>
        </div>
      </div>

      {/* Dante Controller Subscription Grid */}
      {danteInputs.length > 0 && (
        <div className="overflow-auto rounded-xl border border-white/10 bg-ink-950/60 p-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Dante Controller — Subscribe Receivers (Console Ch) to Transmitters (Mixrack IO Port 1)
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Receiver (Console)</th>
                {danteInputs.map((tx) => <th key={tx.ch} className="text-center font-mono">TX {tx.sockets[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {danteInputs.map((rx) => (
                <tr key={rx.ch}>
                  <td className="font-medium">Ch {rx.ch} · {rx.name}</td>
                  {danteInputs.map((tx) => {
                    const active = subs[rx.name] === tx.sockets[0];
                    const isRight = rx.sockets[0] === tx.sockets[0];
                    return (
                      <td key={tx.ch} className="text-center">
                        <button type="button" onClick={() => toggleSub(rx.name, tx.sockets[0])}
                          className={`h-7 w-7 rounded-md border text-xs font-bold transition ${
                            active
                              ? checked
                                ? isRight ? 'border-brand-400 bg-brand-500 text-ink-950' : 'border-red-400 bg-red-500 text-white'
                                : 'border-brand-400 bg-brand-500/30 text-brand-300'
                              : 'border-white/10 bg-ink-800 text-slate-600 hover:border-white/30'
                          }`}>
                          {active ? '✓' : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {checked && (
        <Note tone={allOk ? 'ok' : 'warn'}>
          {allOk ? (
            'Clean Dante network! Single clock leader, matching sample rates, safe latency for the switch hops, and every subscription matches the channel list.'
          ) : (
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Check the red/amber badges above and verify each channel’s IO Port 1 socket in the Inputs table.
            </span>
          )}
        </Note>
      )}
    </div>
  );
}
