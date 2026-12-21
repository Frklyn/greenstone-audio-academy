import { useMemo, useState } from 'react';
import { Copy, Plus, Save, Trash2, Upload, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { findDataIssues } from '../../lib/validation';
import { GREENSTONE_PROFILE_ID } from '../../data/defaultProfiles';
import { Badge, Note } from '../ui';

export default function ProfileEditor() {
  const store = useStore();
  const { profiles, defaultProfileId } = store.state;
  const [selectedId, setSelectedId] = useState(store.profile.id);
  const current = profiles.find((p) => p.id === selectedId) || profiles[0];

  const [name, setName] = useState(current.name);
  const [shortName, setShortName] = useState(current.shortName || '');
  const [consoleModel, setConsoleModel] = useState(current.console || '');
  const [mixrack, setMixrack] = useState(current.mixrack || '');
  const [description, setDescription] = useState(current.description || '');
  const [drummerIem, setDrummerIem] = useState(current.roles?.drummerIem || '');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(current.channelList, null, 2));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadIntoForm = (p) => {
    setSelectedId(p.id);
    setName(p.name);
    setShortName(p.shortName || '');
    setConsoleModel(p.console || '');
    setMixrack(p.mixrack || '');
    setDescription(p.description || '');
    setDrummerIem(p.roles?.drummerIem || '');
    setJsonText(JSON.stringify(p.channelList, null, 2));
    setMsg('');
    setErr('');
  };

  const issues = useMemo(() => findDataIssues(current), [current]);

  const save = () => {
    setErr('');
    setMsg('');
    try {
      const parsed = JSON.parse(jsonText);
      store.saveProfile({
        ...current,
        name: name.trim() || current.name,
        shortName: shortName.trim() || name.trim(),
        console: consoleModel.trim(),
        mixrack: mixrack.trim(),
        description,
        roles: { ...current.roles, drummerIem: drummerIem.trim() || null },
        channelList: parsed,
      });
      setMsg('Profile saved! Quizzes and exercises now use this updated data.');
    } catch (e) {
      setErr(`Invalid JSON in Channel List / Patch Sheet: ${e.message}`);
    }
  };

  const handleUploadJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result));
        setJsonText(JSON.stringify(obj, null, 2));
        setMsg(`Loaded ${file.name} into editor — click Save Profile to apply.`);
        setErr('');
      } catch (ex) {
        setErr(`Uploaded file is not valid JSON: ${ex.message}`);
      }
    };
    reader.readAsText(file);
  };

  const createNew = () => {
    const id = `profile-${Date.now().toString(36)}`;
    const blank = {
      id,
      name: 'New Equipment Profile',
      shortName: 'New Rig',
      kind: 'custom',
      console: '',
      mixrack: '',
      description: 'Custom console / equipment profile.',
      sourceDocs: [],
      channelList: { source: 'Admin upload', console: '', mixrack: '', colorLegend: current.channelList.colorLegend, inputs: [], outputs: [], directOuts: [], tieLines: [], patchSheet: { title: 'Patch sheet', status: 'draft', rows: [] } },
      rackPack: { source: null, status: 'draft', racks: [], gearToPull: [], cablesNeeded: [] },
      roles: { drummerIem: null, clickBlockedBuses: ['MAIN PA', 'SUBS'] },
      reviewerNotes: [],
    };
    store.saveProfile(blank);
    loadIntoForm(blank);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Left list of profiles */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Equipment Profiles</h2>
          <button className="btn-primary !px-2.5 !py-1 text-xs" onClick={createNew}><Plus className="h-3.5 w-3.5" />New</button>
        </div>
        <div className="space-y-2">
          {profiles.map((p) => (
            <button key={p.id} onClick={() => loadIntoForm(p)}
              className={`w-full rounded-xl border p-3 text-left transition ${p.id === current.id ? 'border-brand-500 bg-brand-500/10' : 'border-white/10 bg-ink-800 hover:border-white/20'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">{p.shortName || p.name}</span>
                {p.id === defaultProfileId && <Badge className="!text-brand-400">Default</Badge>}
              </div>
              <div className="mt-1 text-xs text-slate-400 truncate">{p.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Right editor */}
      <div className="card space-y-4 p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Edit: {current.shortName || current.name}</h2>
          <div className="flex flex-wrap gap-2">
            {current.id !== defaultProfileId && (
              <button className="btn-ghost !py-1.5 text-xs" onClick={() => store.setDefaultProfile(current.id)}>Set Default</button>
            )}
            <button className="btn-ghost !py-1.5 text-xs" onClick={() => { const nid = store.cloneProfile(current.id); const found = store.state.profiles.find((x) => x.id === nid); if (found) loadIntoForm(found); }}>
              <Copy className="h-3.5 w-3.5" />Clone
            </button>
            {current.id === GREENSTONE_PROFILE_ID && (
              <button className="btn-ghost !py-1.5 text-xs" onClick={() => { store.resetProfileToPdf(current.id); setMsg('Reset to original PDF transcription.'); }}>
                <RotateCcw className="h-3.5 w-3.5" />Reset to PDF
              </button>
            )}
            {current.id !== defaultProfileId && (
              <button className="btn-danger !py-1.5 text-xs" onClick={() => { store.deleteProfile(current.id); loadIntoForm(profiles[0]); }}>
                <Trash2 className="h-3.5 w-3.5" />Delete
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Profile Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label">Short Name</label><input className="input" value={shortName} onChange={(e) => setShortName(e.target.value)} /></div>
          <div><label className="label">Console Model</label><input className="input" value={consoleModel} onChange={(e) => setConsoleModel(e.target.value)} placeholder="e.g. C3500" /></div>
          <div><label className="label">MixRack / Stagebox</label><input className="input" value={mixrack} onChange={(e) => setMixrack(e.target.value)} placeholder="e.g. CDM64" /></div>
          <div className="sm:col-span-2"><label className="label">Description</label><input className="input" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="sm:col-span-2">
            <label className="label">Drummer IEM Bus (used in Module 7 Click exercise)</label>
            <input className="input" value={drummerIem} onChange={(e) => setDrummerIem(e.target.value)} placeholder="e.g. IEM 5 (leave blank to allow any single IEM)" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="label !mb-0">Channel List, Outputs, TIE Lines & Patch Sheet (JSON)</label>
            <label className="btn-ghost cursor-pointer !py-1 text-xs">
              <Upload className="h-3.5 w-3.5" />Upload Updated JSON
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleUploadJson} />
            </label>
          </div>
          <textarea className="input h-64 font-mono text-xs" value={jsonText} onChange={(e) => setJsonText(e.target.value)} spellCheck={false} />
        </div>

        {err && <Note tone="warn">{err}</Note>}
        {msg && <Note tone="ok">{msg}</Note>}

        <div className="flex justify-end">
          <button className="btn-primary" onClick={save}><Save className="h-4 w-4" />Save Profile</button>
        </div>

        {/* Data issues & reviewer notes */}
        {(issues.length > 0 || (current.reviewerNotes || []).length > 0) && (
          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="text-sm font-semibold text-slate-300">Automated Data Checks & PDF Notes</h3>
            <ul className="space-y-1 text-xs text-slate-400">
              {issues.map((it, i) => <li key={`i-${i}`}>• <strong>[{it.area}]</strong> {it.text}</li>)}
              {(current.reviewerNotes || []).map((n, i) => <li key={`r-${i}`}>• <strong>[Note]</strong> {n}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
