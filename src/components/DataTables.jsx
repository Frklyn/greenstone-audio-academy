import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ColorChip, DraftBanner, Empty, Badge } from './ui';
import { patchRowComplete, patchSheetStats } from '../lib/validation';

function useFilter(rows, q, keys) {
  return useMemo(() => {
    if (!q) return rows;
    const s = q.toLowerCase();
    return rows.filter((r) => keys.some((k) => String(r[k] ?? '').toLowerCase().includes(s)));
  }, [rows, q, keys]);
}

function Shell({ title, children, q, setQ, count }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 p-3">
        <div className="font-semibold">{title}</div>
        <Badge>{count} rows</Badge>
        <div className="relative ml-auto w-full sm:w-56">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input className="input !py-1.5 pl-8" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <div className="max-h-[420px] overflow-auto">{children}</div>
    </div>
  );
}

export function InputsTable({ profile }) {
  const [q, setQ] = useState('');
  const legend = profile.channelList.colorLegend;
  const rows = useFilter(profile.channelList.inputs || [], q, ['ch', 'name', 'device', 'type']);
  if (!(profile.channelList.inputs || []).length) return <Empty>No inputs in this profile yet.</Empty>;
  return (
    <Shell title="Inputs" q={q} setQ={setQ} count={rows.length}>
      <table className="tbl">
        <thead><tr><th>Ch</th><th>Name</th><th>Rack/Device</th><th>Socket</th><th>Mode</th><th>Type</th><th>48V</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.ch} className="hover:bg-white/5">
            <td className="font-mono">{r.ch}</td>
            <td><span className="flex items-center gap-2"><ColorChip legend={legend} color={r.color} />{r.name}</span></td>
            <td className="text-slate-300">{r.device}</td>
            <td className="font-mono">{(r.sockets || []).join(' & ')}</td>
            <td className="text-slate-400">{r.mode}</td>
            <td className="text-slate-300">{r.type || <span className="text-slate-600">—</span>}</td>
            <td>{r.phantom ? <span className="font-semibold text-red-300">Yes</span> : <span className="text-slate-600">-</span>}</td>
          </tr>))}</tbody>
      </table>
    </Shell>
  );
}

export function OutputsTable({ profile }) {
  const [q, setQ] = useState('');
  const legend = profile.channelList.colorLegend;
  const rows = useFilter(profile.channelList.outputs || [], q, ['device', 'socket', 'destType', 'bus']);
  if (!(profile.channelList.outputs || []).length) return <Empty>No outputs in this profile yet.</Empty>;
  return (
    <Shell title="Outputs" q={q} setQ={setQ} count={rows.length}>
      <table className="tbl">
        <thead><tr><th>Rack/Device</th><th>Socket</th><th>Destination type</th><th>Bus name</th><th>Side</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.device + r.socket} className="hover:bg-white/5">
            <td><span className="flex items-center gap-2"><ColorChip legend={legend} color={r.color} />{r.device}</span></td>
            <td className="font-mono">{r.socket}</td><td>{r.destType}</td><td className="font-medium">{r.bus}</td><td className="text-slate-400">{r.side || ''}</td>
          </tr>))}</tbody>
      </table>
    </Shell>
  );
}

export function TieLinesTable({ profile }) {
  const [q, setQ] = useState('');
  const legend = profile.channelList.colorLegend;
  const rows = useFilter(profile.channelList.tieLines || [], q, ['from', 'fromCh', 'name', 'toCh']);
  if (!(profile.channelList.tieLines || []).length) return <Empty>No TIE lines in this profile yet.</Empty>;
  return (
    <Shell title="TIE Lines (Recording)" q={q} setQ={setQ} count={rows.length}>
      <table className="tbl">
        <thead><tr><th>From</th><th>Ch</th><th>Name</th><th>To device</th><th>Name</th><th>Channel</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i} className="hover:bg-white/5">
            <td><span className="flex items-center gap-2"><ColorChip legend={legend} color={r.color} />{r.from}</span></td>
            <td className="font-mono">{r.fromCh}</td><td>{r.name || <span className="text-slate-600">—</span>}</td><td className="text-slate-300">{r.to}</td><td>{r.toName || ''}</td><td className="font-mono">{r.toCh}</td>
          </tr>))}</tbody>
      </table>
    </Shell>
  );
}

export function DirectOutsTable({ profile }) {
  const [q, setQ] = useState('');
  const legend = profile.channelList.colorLegend;
  const rows = useFilter(profile.channelList.directOuts || [], q, ['name', 'type', 'socket']);
  if (!(profile.channelList.directOuts || []).length) return <Empty>No direct outs in this profile yet.</Empty>;
  return (
    <Shell title="MEu Direct Outs" q={q} setQ={setQ} count={rows.length}>
      <table className="tbl">
        <thead><tr><th>#</th><th>Name</th><th>Type</th><th>Rack/Device</th><th>Socket</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.n} className="hover:bg-white/5">
            <td className="font-mono">{r.n}</td><td><span className="flex items-center gap-2"><ColorChip legend={legend} color={r.color} />{r.name}</span></td><td>{r.type}</td><td className="text-slate-300">{r.device}</td><td className="font-mono">{r.socket}</td>
          </tr>))}</tbody>
      </table>
    </Shell>
  );
}

export function PatchSheetTable({ profile }) {
  const sheet = profile.channelList.patchSheet;
  const stats = patchSheetStats(profile);
  if (!sheet?.rows?.length) return <DraftBanner>No patch sheet uploaded for this profile.</DraftBanner>;
  return (
    <div className="space-y-3">
      {stats.complete < stats.total && <DraftBanner>Only {stats.complete} of {stats.total} rows are complete. Greyed rows are excluded from exercises and quizzes until the admin uploads the final version.</DraftBanner>}
      <div className="card max-h-[420px] overflow-auto">
        <table className="tbl">
          <thead><tr><th>Patch</th><th>Track</th><th>Name</th><th>Mic</th><th>DI/Mic</th><th>Phantom</th><th>Stand</th><th>Status</th></tr></thead>
          <tbody>{sheet.rows.map((r) => {
            const ok = patchRowComplete(r);
            const partial = !ok && (r.name || r.mic || r.diMic);
            return (
              <tr key={r.patch} className={ok ? '' : 'text-slate-600'}>
                <td className="font-mono">{r.patch}</td><td className="font-mono">{r.track}</td><td>{r.name || '—'}</td><td>{r.mic || ''}</td><td>{r.diMic || ''}</td><td>{r.phantom || ''}</td><td>{r.stand || ''}</td>
                <td>{ok ? <Badge className="!text-brand-400">complete</Badge> : partial ? <Badge className="!text-amber-300">partial</Badge> : <Badge>draft</Badge>}</td>
              </tr>);
          })}</tbody>
        </table>
      </div>
    </div>
  );
}

export function DataView({ view, profile }) {
  const map = { inputs: InputsTable, outputs: OutputsTable, tieLines: TieLinesTable, directOuts: DirectOutsTable, patchSheet: PatchSheetTable };
  const C = map[view];
  return C ? <C profile={profile} /> : null;
}
