import { useState } from 'react';
import { Plus, Save, Trash2, Upload, ExternalLink } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Note } from '../ui';

export default function VideoRulesEditor() {
  const store = useStore();
  const { video } = store.state;

  const [title, setTitle] = useState(video.title || '');
  const [icloudUrl, setIcloudUrl] = useState(video.icloudUrl || '');
  const [embedUrl, setEmbedUrl] = useState(video.embedUrl || '');
  const [notes, setNotes] = useState(video.notes || '');
  const [transcript, setTranscript] = useState(video.transcript || '');
  const [rules, setRules] = useState(video.rules || []);
  const [saved, setSaved] = useState(false);

  const addRule = () => {
    setRules((r) => [...r, { id: `rule-${Date.now().toString(36)}`, action: '', why: '', doInstead: '', severity: 'critical' }]);
    setSaved(false);
  };

  const updateRule = (id, patch) => {
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setSaved(false);
  };

  const removeRule = (id) => {
    setRules((rs) => rs.filter((r) => r.id !== id));
    setSaved(false);
  };

  const uploadTranscript = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setTranscript(String(reader.result)); setSaved(false); };
    reader.readAsText(file);
  };

  const save = () => {
    store.setVideo({ title, icloudUrl, embedUrl, notes, transcript, rules: rules.filter((r) => r.action.trim()), published: true });
    setSaved(true);
  };

  return (
    <div className="space-y-5">
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Module 8 — Training Video & Transcript</h2>
            <p className="text-xs text-slate-400">iCloud links are never scraped. Paste the URL, optional embed, and upload or paste notes/transcript.</p>
          </div>
          {icloudUrl && (
            <a href={icloudUrl} target="_blank" rel="noreferrer" className="btn-ghost !py-1.5 text-xs">
              <ExternalLink className="h-3.5 w-3.5" />Test Link
            </a>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div><label className="label">Module Video Title</label><input className="input" value={title} onChange={(e) => { setTitle(e.target.value); setSaved(false); }} /></div>
          <div><label className="label">iCloud Shared Album / Video URL</label><input className="input" value={icloudUrl} onChange={(e) => { setIcloudUrl(e.target.value); setSaved(false); }} placeholder="https://photos.icloud.com/..." /></div>
          <div className="md:col-span-2"><label className="label">Optional Embed URL (YouTube / Vimeo / Stream if mirrored)</label><input className="input" value={embedUrl} onChange={(e) => { setEmbedUrl(e.target.value); setSaved(false); }} placeholder="Leave blank if using iCloud link only" /></div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Admin Summary Notes</label>
            <textarea className="input h-36" value={notes} onChange={(e) => { setNotes(e.target.value); setSaved(false); }} placeholder="Key takeaways from the video…" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="label !mb-0">Transcript</label>
              <label className="btn-ghost cursor-pointer !px-2 !py-0.5 text-xs">
                <Upload className="h-3 w-3" />Upload .txt / .md
                <input type="file" accept=".txt,.md,text/plain" className="hidden" onChange={uploadTranscript} />
              </label>
            </div>
            <textarea className="input h-36" value={transcript} onChange={(e) => { setTranscript(e.target.value); setSaved(false); }} placeholder="Paste or upload video transcript…" />
          </div>
        </div>
      </div>

      {/* Structured What Not To Do Checklist Editor */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">“What Not To Do” Checklist Editor</h2>
            <p className="text-xs text-slate-400">Every rule you add here appears in Module 8 and automatically generates Module 8 quiz questions.</p>
          </div>
          <button className="btn-ghost" onClick={addRule}><Plus className="h-4 w-4" />Add Rule</button>
        </div>

        <div className="space-y-3">
          {rules.map((r, i) => (
            <div key={r.id} className="rounded-xl border border-white/10 bg-ink-950/60 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Rule #{i + 1}</span>
                <div className="flex items-center gap-2">
                  <select className="input !w-28 !py-1 text-xs" value={r.severity || 'critical'} onChange={(e) => updateRule(r.id, { severity: e.target.value })}>
                    <option value="critical">Critical</option>
                    <option value="warning">Warning</option>
                    <option value="tip">Best practice</option>
                  </select>
                  <button className="btn-danger !p-1.5" onClick={() => removeRule(r.id)} title="Delete rule"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <input className="input" placeholder="DO NOT… (e.g. Never unplug a condenser mic while +48V is on)" value={r.action} onChange={(e) => updateRule(r.id, { action: e.target.value })} />
              <div className="grid gap-2 md:grid-cols-2">
                <input className="input" placeholder="Why? (consequence)" value={r.why || ''} onChange={(e) => updateRule(r.id, { why: e.target.value })} />
                <input className="input" placeholder="Do instead… (correct procedure)" value={r.doInstead || ''} onChange={(e) => updateRule(r.id, { doInstead: e.target.value })} />
              </div>
            </div>
          ))}
        </div>

        {saved && <Note tone="ok">Saved! Volunteers now see the updated video info, rules, and generated Module 8 quiz questions.</Note>}

        <div className="flex justify-end">
          <button className="btn-primary" onClick={save}><Save className="h-4 w-4" />Save Video & Rules</button>
        </div>
      </div>
    </div>
  );
}
